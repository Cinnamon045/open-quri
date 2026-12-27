"""Make and maintain the lecture quizzes (data/quiz.sqlite)

From apps/demo-api:

    uv run python scripts/quizzes.py generate                  # every lecture in the index
    uv run python scripts/quizzes.py generate --lecture nn     # one lecture
    uv run python scripts/quizzes.py sample --count 30         # questions for a person to check
    uv run python scripts/quizzes.py reports                   # questions learners reported
    uv run python scripts/quizzes.py retire <question-id>      # stop asking a question

`generate` keeps finished work. Run it again after an error, a new lecture or `retire`, and it
only makes what is missing. It needs access to Amazon Bedrock (see README.md) and sends the
lecture text there. The other commands run locally.
"""

import argparse
import asyncio
import os
import random
import sqlite3
import sys
import time
from pathlib import Path

# The banner would hide the progress of each lecture
os.environ.setdefault("PYDANTIC_AI_NO_BANNER", "1")

# Lets the script run directly from scripts/
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from botocore.exceptions import BotoCoreError  # noqa: E402
from pydantic_ai.exceptions import AgentRunError, UserError  # noqa: E402
from pydantic_ai.models import Model  # noqa: E402

from src.application.quiz_generation import LectureReport, generate_lecture_quiz  # noqa: E402
from src.config import AgentSettings, QuizModelSettings  # noqa: E402
from src.domain.quiz import QUESTIONS_PER_LECTURE  # noqa: E402
from src.infrastructure.index_db import IndexNotFoundError, connect_index  # noqa: E402
from src.infrastructure.lecture_pages import list_lectures, read_pages  # noqa: E402
from src.infrastructure.locales import quiz_locales  # noqa: E402
from src.infrastructure.quiz_author import ModelQuizAuthor, create_quiz_model  # noqa: E402
from src.infrastructure.quiz_db import open_quiz_db  # noqa: E402
from src.infrastructure.repositories.quiz_repository import SqliteQuizRepository  # noqa: E402


def _describe(report: LectureReport) -> str:
    lines = [f"  {report.questions}/{QUESTIONS_PER_LECTURE} questions ({report.added} new)"]
    if report.rejected:
        reasons = ", ".join(f"{reason}: {n}" for reason, n in report.rejected.most_common())
        lines.append(f"  Rejected: {reasons}")
    if report.untranslated:
        missing = ", ".join(f"{locale}: {n}" for locale, n in report.untranslated.items())
        lines.append(f"  Still without a translation: {missing}")
    return "\n".join(lines)


async def generate(
    index: sqlite3.Connection, repository: SqliteQuizRepository, model: Model, only: str | None
) -> bool:
    """Return whether every selected lecture that has pages is complete."""
    lectures = [lecture for lecture in list_lectures(index) if only in (None, lecture.slug)]
    if not lectures:
        print(f"No lecture found: {only}" if only else "The index has no lectures")
        return False
    complete = True
    for lecture in lectures:
        print(f"{lecture.course}/{lecture.slug} {lecture.title}", flush=True)
        pages = read_pages(index, lecture.course, lecture.slug)
        if not pages:
            print("  Skipped: no text with page numbers")
            continue
        author = ModelQuizAuthor(model, course_topics=repository.topics(lecture.course))
        started = time.monotonic()
        try:
            report = await generate_lecture_quiz(
                author,
                repository,
                course=lecture.course,
                lecture=lecture.slug,
                pages=pages,
                locales=quiz_locales(),
            )
        except (AgentRunError, BotoCoreError) as e:
            print(f"  Stopped: {e}\n  Finished questions are kept. Run the command again.")
            complete = False
        else:
            print(_describe(report))
            if report.questions < QUESTIONS_PER_LECTURE or report.untranslated:
                complete = False
        usage = author.usage
        print(
            f"  {usage.requests} requests, {usage.input_tokens} input tokens, "
            f"{usage.output_tokens} output tokens, {time.monotonic() - started:.0f} s"
        )
    return complete


def print_sample(
    index: sqlite3.Connection, repository: SqliteQuizRepository, count: int, seed: int
) -> None:
    """Print random questions with their page, so that a person can check them."""
    questions = [
        (lecture, id_, question)
        for lecture in list_lectures(index)
        for id_, question in repository.active_questions(lecture.course, lecture.slug).items()
    ]
    chosen = random.Random(seed).sample(questions, min(count, len(questions)))
    titles = {row["id"]: row["title"] for row in index.execute("SELECT id, title FROM materials")}
    for number, (lecture, id_, question) in enumerate(chosen, start=1):
        material = titles.get(question.source.material_id, question.source.material_id)
        print(
            f"{number}. {question.statement}\n"
            f"   Answer: {question.answer}. {question.explanation}\n"
            f"   Check: {lecture.title}, {material}, page {question.source.number}\n"
            f"   ID: {id_}\n"
        )


def main(argv: list[str] | None = None, *, model: Model | None = None) -> int:
    parser = argparse.ArgumentParser(description="Make and maintain the lecture quizzes")
    commands = parser.add_subparsers(dest="command", required=True)
    generate_parser = commands.add_parser("generate", help="make the quizzes that are missing")
    generate_parser.add_argument("--lecture", help="slug of one lecture (default: all)")
    sample_parser = commands.add_parser("sample", help="print random questions to check")
    sample_parser.add_argument("--count", type=int, default=30)
    sample_parser.add_argument("--seed", type=int, default=0, help="same seed, same sample")
    commands.add_parser("reports", help="list the questions that learners reported")
    retire_parser = commands.add_parser("retire", help="stop asking a question")
    retire_parser.add_argument("question_id")
    args = parser.parse_args(argv)

    settings = AgentSettings()
    repository = SqliteQuizRepository(open_quiz_db(Path(settings.quiz_db_path)))

    if args.command == "reports":
        for report in repository.open_reports():
            print(
                f"{report.question_id} {report.course}/{report.lecture} "
                f"[{report.reason}] {report.statement}"
            )
        return 0
    if args.command == "retire":
        if not repository.retire(args.question_id):
            print(f"Question not found: {args.question_id}", file=sys.stderr)
            return 1
        print("Retired. Run `generate` to replace it.")
        return 0

    try:
        index = connect_index(Path(settings.index_db_path))
    except IndexNotFoundError as e:
        print(e, file=sys.stderr)
        return 1
    if args.command == "sample":
        print_sample(index, repository, args.count, args.seed)
        return 0
    try:
        model = model or create_quiz_model(QuizModelSettings())
    except (UserError, BotoCoreError) as e:
        print(f"Cannot connect to Amazon Bedrock: {e}", file=sys.stderr)
        return 1
    return 0 if asyncio.run(generate(index, repository, model, args.lecture)) else 1


if __name__ == "__main__":
    raise SystemExit(main())
