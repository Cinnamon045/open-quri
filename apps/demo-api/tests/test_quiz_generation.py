"""Making quizzes with a stand-in model and made-up pages"""

from pathlib import Path

import pytest
from pydantic_ai.exceptions import ModelHTTPError
from pydantic_ai.models.bedrock import BedrockConverseModel
from pydantic_ai.models.function import FunctionModel

from scripts.quizzes import main
from src.application.quiz_generation import LectureReport, generate_lecture_quiz
from src.config import QuizModelSettings
from src.domain.quiz import (
    QUESTIONS_PER_LECTURE,
    DraftQuestion,
    LecturePage,
    PageRef,
    QuestionText,
)
from src.infrastructure.index_db import connect_index
from src.infrastructure.lecture_pages import read_pages
from src.infrastructure.locales import quiz_locales
from src.infrastructure.quiz_author import create_quiz_model
from src.infrastructure.quiz_db import open_quiz_db
from src.infrastructure.repositories.quiz_repository import SqliteQuizRepository
from tests.quiz_helpers import MATERIAL_ID, add_pages, add_quiz, scripted_model

PAGES = [LecturePage(PageRef(MATERIAL_ID, 3), "A made-up page.")]


class FakeAuthor:
    """Writes correct questions unless told otherwise"""

    def __init__(self) -> None:
        self.written = 0
        self.checked: list[str] = []
        self.unsupported: set[str] = set()
        self.drops_a_translation = False

    async def draft(self, pages: object, *, count: int, **_: object) -> list[DraftQuestion]:  # noqa: ARG002
        drafts = []
        for _ in range(count):
            self.written += 1
            answer = "yes" if self.written % 2 else "no"
            drafts.append(DraftQuestion(f"S{self.written}", answer, "Why", "Topic", "話題", "P1"))
        return drafts

    async def answer_from_page(self, statement: str, page: LecturePage) -> str:
        assert page == PAGES[0]
        self.checked.append(statement)
        if statement in self.unsupported:
            return "not_stated"
        return "yes" if int(statement[1:]) % 2 else "no"

    async def translate(self, texts: list[QuestionText], *, locale: str) -> list[QuestionText]:
        translated = [
            QuestionText(f"{locale} {t.text}", f"{locale} {t.explanation}") for t in texts
        ]
        return translated[1:] if self.drops_a_translation else translated


@pytest.fixture
def repository(tmp_path: Path) -> SqliteQuizRepository:
    return SqliteQuizRepository(open_quiz_db(tmp_path / "quiz.sqlite"))


async def run(
    author: FakeAuthor, repository: SqliteQuizRepository, locales: list[str]
) -> LectureReport:
    return await generate_lecture_quiz(
        author,  # type: ignore[arg-type]
        repository,
        course="ml-basics",
        lecture="nn",
        pages=PAGES,
        locales=locales,
    )


class TestGenerateLectureQuiz:
    async def test_makes_a_full_translated_quiz(self, repository: SqliteQuizRepository) -> None:
        report = await run(FakeAuthor(), repository, ["en", "es"])
        questions = repository.active_questions("ml-basics", "nn")
        assert len(questions) == QUESTIONS_PER_LECTURE
        assert {q.source for q in questions.values()} == {PAGES[0].ref}
        assert report.untranslated == {}
        spanish = repository.localized_questions("ml-basics", "nn", "es")
        assert all(question.locale == "es" for question in spanish.values())

    async def test_questions_the_page_does_not_support_are_replaced(
        self, repository: SqliteQuizRepository
    ) -> None:
        author = FakeAuthor()
        author.unsupported = {"S1", "S4"}
        report = await run(author, repository, [])
        statements = {q.statement for q in repository.active_questions("ml-basics", "nn").values()}
        assert len(statements) == QUESTIONS_PER_LECTURE
        assert not statements & author.unsupported
        assert report.rejected["not supported by its page"] == 2

    async def test_gives_up_when_no_question_can_be_supported(
        self, repository: SqliteQuizRepository
    ) -> None:
        author = FakeAuthor()
        author.unsupported = {f"S{n}" for n in range(1000)}
        report = await run(author, repository, ["es"])
        assert (report.questions, report.added) == (0, 0)

    async def test_running_again_makes_nothing_new(self, repository: SqliteQuizRepository) -> None:
        await run(FakeAuthor(), repository, ["es"])
        author = FakeAuthor()
        report = await run(author, repository, ["es"])
        assert (author.written, report.added) == (0, 0)

    async def test_a_retired_question_is_replaced(self, repository: SqliteQuizRepository) -> None:
        await run(FakeAuthor(), repository, ["es"])
        retired_id, retired = next(iter(repository.active_questions("ml-basics", "nn").items()))
        repository.retire(retired_id)
        report = await run(FakeAuthor(), repository, ["es"])
        statements = {q.statement for q in repository.active_questions("ml-basics", "nn").values()}
        assert report.added == 1
        assert len(statements) == QUESTIONS_PER_LECTURE
        assert retired.statement not in statements

    async def test_translations_that_cannot_be_matched_are_reported_not_saved(
        self, repository: SqliteQuizRepository
    ) -> None:
        author = FakeAuthor()
        author.drops_a_translation = True
        report = await run(author, repository, ["es"])
        assert report.untranslated == {"es": QUESTIONS_PER_LECTURE}


def test_read_pages_leaves_out_text_without_a_page(index_path: Path) -> None:
    add_pages(index_path, "nn", ["First", "Second"], MATERIAL_ID)
    pages = read_pages(connect_index(index_path), "ml-basics", "nn")
    assert pages == [
        LecturePage(PageRef(MATERIAL_ID, 1), "First"),
        LecturePage(PageRef(MATERIAL_ID, 2), "Second"),
    ]


def test_nova_lite_is_the_default_model() -> None:
    settings = QuizModelSettings(_env_file=None, aws_bearer_token_bedrock="fake")
    model = create_quiz_model(settings)
    assert isinstance(model, BedrockConverseModel)
    assert "nova-lite" in model.model_name


class TestCommand:
    @pytest.fixture(autouse=True)
    def _use_test_index(self, index_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        add_pages(index_path, "nn", ["A made-up page."], MATERIAL_ID)
        add_pages(index_path, "cv", ["Another made-up page."], MATERIAL_ID[:-1] + "0")
        monkeypatch.setenv("INDEX_DB_PATH", str(index_path))

    def test_generate_covers_every_lecture_with_pages_in_every_language(
        self, repository: SqliteQuizRepository, capsys: pytest.CaptureFixture[str]
    ) -> None:
        assert main(["generate"], model=scripted_model()) == 0
        # The test lecture on probability has only text without pages
        assert "Skipped" in capsys.readouterr().out.split("stats/prob")[1]
        assert repository.lectures_with_quiz("ml-basics") == {"nn", "cv"}
        for locale in quiz_locales():
            assert repository.untranslated("ml-basics", "nn", locale) == {}

    def test_the_check_is_not_told_the_expected_answer(self) -> None:
        calls: list[str] = []
        assert main(["generate", "--lecture", "nn"], model=scripted_model(calls)) == 0
        checks = [call for call in calls if call.startswith("Page:")]
        assert checks[0] == "Page:\nA made-up page.\n\nStatement: Idea 1"

    def test_an_error_from_the_model_is_explained(self, capsys: pytest.CaptureFixture[str]) -> None:
        def fail(*_: object) -> None:
            raise ModelHTTPError(429, "nova", "Too many tokens per day")

        assert main(["generate", "--lecture", "nn"], model=FunctionModel(fail)) == 1  # type: ignore[arg-type]
        assert "Too many tokens per day" in capsys.readouterr().out

    def test_sample_shows_where_to_check_a_question(
        self, repository: SqliteQuizRepository, capsys: pytest.CaptureFixture[str]
    ) -> None:
        add_quiz(repository)
        assert main(["sample", "--count", "3"]) == 0
        out = capsys.readouterr().out
        assert out.count("Answer:") == 3
        assert "Slides, page" in out

    def test_reported_questions_are_listed_until_retired(
        self, repository: SqliteQuizRepository, capsys: pytest.CaptureFixture[str]
    ) -> None:
        question_id = add_quiz(repository)[0]
        repository.report_question(question_id, "translation")  # type: ignore[arg-type]
        main(["reports"])
        assert f"{question_id} ml-basics/nn [translation] Statement 1" in capsys.readouterr().out
        assert main(["retire", question_id]) == 0
        capsys.readouterr()
        main(["reports"])
        assert capsys.readouterr().out == ""
        assert main(["retire", "missing"]) == 1
