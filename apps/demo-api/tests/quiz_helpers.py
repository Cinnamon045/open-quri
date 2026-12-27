"""Made-up lecture pages and a stand-in for the quiz model"""

import json
import re
import sqlite3
from pathlib import Path
from uuid import NAMESPACE_URL, uuid5

from pydantic_ai.messages import ModelMessage, ModelResponse, ToolCallPart
from pydantic_ai.models.function import AgentInfo, FunctionModel

from src.domain.quiz import PageRef, Question, QuestionText, Topic
from src.infrastructure.repositories.quiz_repository import SqliteQuizRepository

MATERIAL_ID = str(uuid5(NAMESPACE_URL, "quiz-test-material"))


def add_pages(index_path: Path, lecture: str, texts: list[str], material_id: str) -> None:
    """Add a slide file to a test index. Text files, which the fixtures use, have no pages."""
    with sqlite3.connect(index_path) as conn:
        conn.execute(
            "INSERT INTO materials (id, course_slug, lecture_slug, title, file_name, position) "
            "VALUES (?, 'ml-basics', ?, 'Slides', 'slides.pdf', 9)",
            (material_id, lecture),
        )
        conn.executemany(
            "INSERT INTO blocks (id, material_id, block_number, content, page_number) "
            "VALUES (?, ?, ?, ?, ?)",
            [
                (f"{material_id}-{number}", material_id, number, text, number)
                for number, text in enumerate(texts, start=1)
            ],
        )
    conn.close()


def add_quiz(
    repository: SqliteQuizRepository, lecture: str = "nn", count: int = 15, *, translate: str = "es"
) -> list[str]:
    """Add questions 1..count. Odd ones are true, and topics alternate between two."""
    ids = []
    for number in range(1, count + 1):
        topic = Topic("layers", "Layers", "層") if number % 2 else Topic("loss", "Loss", "損失")
        question = Question(
            statement=f"Statement {number}",
            answer="yes" if number % 2 else "no",
            explanation=f"Explanation {number}",
            topic=topic,
            source=PageRef(MATERIAL_ID, number),
        )
        question_id = repository.add_question("ml-basics", lecture, question, "en")
        repository.add_translation(
            question_id, translate, QuestionText(f"Frase {number}", f"Explicación {number}")
        )
        ids.append(question_id)
    return ids


def scripted_model(calls: list[str] | None = None) -> FunctionModel:
    """Write numbered statements, agree with odd ones as true, and translate by adding a mark"""
    written = 0

    def respond(messages: list[ModelMessage], info: AgentInfo) -> ModelResponse:
        nonlocal written
        prompt = "".join(
            str(part.content) for part in messages[0].parts if part.part_kind == "user-prompt"
        )
        if calls is not None:
            calls.append(prompt)
        if prompt.startswith("Page:"):
            number = int(re.search(r"Statement: Idea (\d+)", prompt)[1])  # type: ignore[index]
            output: dict = {"answer": "yes" if number % 2 else "no"}
        elif prompt.startswith("Translate into"):
            items = json.loads(prompt.split("\n", 1)[1])["items"]
            # Contains every script, so that it passes for any language
            output = {"items": [{k: f"{v} あ中한عह" for k, v in item.items()} for item in items]}
        else:
            count = int(re.search(r"Write (\d+) checks", prompt)[1])  # type: ignore[index]
            output = {"questions": []}
            for _ in range(count):
                written += 1
                output["questions"].append(
                    {
                        "page": "P1",
                        "statement": f"Idea {written}",
                        "answer": "yes" if written % 2 else "no",
                        "explanation": f"Because {written}",
                        "topic_en": "Layers",
                        "topic_ja": "層",
                    }
                )
        return ModelResponse(parts=[ToolCallPart(info.output_tools[0].name, output)])

    return FunctionModel(respond)
