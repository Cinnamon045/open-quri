"""Store quizzes, answers and confidence in quiz.sqlite

The tables are created in infrastructure/quiz_db.py. Calls are short and share one connection,
so a lock keeps them apart.
"""

import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager
from dataclasses import dataclass
from datetime import UTC, datetime
from threading import Lock
from uuid import UUID, uuid4

from py_models import (
    QuizAnswerResult,
    QuizSessionListItem,
    RecordedQuizAnswer,
    TopicConfidence,
)

from src.domain.quiz import (
    QUIZ_LENGTH,
    AnswerHistory,
    LocalizedQuestion,
    PageRef,
    Question,
    QuestionText,
    Topic,
)


@dataclass(frozen=True)
class QuestionReport:
    question_id: str
    course: str
    lecture: str
    reason: str
    statement: str


_QUESTION_COLUMNS = """
    q.id, q.correct_answer, q.source_locale, q.material_id, q.page_number,
    t.slug AS topic_slug, t.name_en, t.name_ja, o.text, o.explanation
"""
_QUESTION_TABLES = """
    questions q
    JOIN topics t ON t.course_slug = q.course_slug AND t.slug = q.topic_slug
    JOIN question_texts o ON o.question_id = q.id AND o.locale = q.source_locale
"""


def _to_question(row: sqlite3.Row) -> Question:
    return Question(
        statement=row["text"],
        answer=row["correct_answer"],
        explanation=row["explanation"],
        topic=Topic(row["topic_slug"], row["name_en"], row["name_ja"]),
        source=PageRef(row["material_id"], row["page_number"]),
    )


class SqliteQuizRepository:
    def __init__(self, conn: sqlite3.Connection):
        self._conn = conn
        self._lock = Lock()

    @contextmanager
    def _transaction(self) -> Iterator[sqlite3.Connection]:
        with self._lock, self._conn:
            yield self._conn

    # Questions (QuizStore)

    def active_questions(self, course: str, lecture: str) -> dict[str, Question]:
        with self._transaction() as conn:
            rows = conn.execute(
                f"SELECT {_QUESTION_COLUMNS} FROM {_QUESTION_TABLES} "
                "WHERE q.course_slug = ? AND q.lecture_slug = ? AND q.retired = 0 "
                "ORDER BY q.rowid",
                (course, lecture),
            ).fetchall()
        return {row["id"]: _to_question(row) for row in rows}

    def retired_statements(self, course: str, lecture: str) -> list[str]:
        with self._transaction() as conn:
            rows = conn.execute(
                f"SELECT o.text FROM {_QUESTION_TABLES} "
                "WHERE q.course_slug = ? AND q.lecture_slug = ? AND q.retired = 1",
                (course, lecture),
            ).fetchall()
        return [row["text"] for row in rows]

    def add_question(self, course: str, lecture: str, question: Question, locale: str) -> str:
        question_id = str(uuid4())
        topic = question.topic
        with self._transaction() as conn:
            # The first lecture that uses a topic decides its name
            conn.execute(
                "INSERT OR IGNORE INTO topics VALUES (?, ?, ?, ?)",
                (course, topic.slug, topic.name_en, topic.name_ja),
            )
            conn.execute(
                "INSERT INTO questions (id, course_slug, lecture_slug, topic_slug, "
                "correct_answer, source_locale, material_id, page_number) "
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                (
                    question_id,
                    course,
                    lecture,
                    topic.slug,
                    question.answer,
                    locale,
                    question.source.material_id,
                    question.source.number,
                ),
            )
            conn.execute(
                "INSERT INTO question_texts VALUES (?, ?, ?, ?)",
                (question_id, locale, question.statement, question.explanation),
            )
        return question_id

    def untranslated(self, course: str, lecture: str, locale: str) -> dict[str, QuestionText]:
        with self._transaction() as conn:
            rows = conn.execute(
                f"SELECT q.id, o.text, o.explanation FROM {_QUESTION_TABLES} "
                "WHERE q.course_slug = ? AND q.lecture_slug = ? AND q.retired = 0 "
                "AND NOT EXISTS (SELECT 1 FROM question_texts x "
                "WHERE x.question_id = q.id AND x.locale = ?) ORDER BY q.rowid",
                (course, lecture, locale),
            ).fetchall()
        return {row["id"]: QuestionText(row["text"], row["explanation"]) for row in rows}

    def add_translation(self, question_id: str, locale: str, text: QuestionText) -> None:
        with self._transaction() as conn:
            conn.execute(
                "INSERT INTO question_texts VALUES (?, ?, ?, ?)",
                (question_id, locale, text.text, text.explanation),
            )

    # Questions as the learner sees them

    def localized_questions(
        self, course: str, lecture: str, locale: str
    ) -> dict[str, LocalizedQuestion]:
        """Every question of the lecture, retired ones too: one may retire during a quiz."""
        with self._transaction() as conn:
            rows = conn.execute(
                f"SELECT {_QUESTION_COLUMNS}, l.text AS l_text, l.explanation AS l_explanation "
                f"FROM {_QUESTION_TABLES} "
                "LEFT JOIN question_texts l ON l.question_id = q.id AND l.locale = ? "
                "WHERE q.course_slug = ? AND q.lecture_slug = ?",
                (locale, course, lecture),
            ).fetchall()
        result = {}
        for row in rows:
            question = _to_question(row)
            is_available = row["l_text"] is not None
            result[row["id"]] = LocalizedQuestion(
                id=row["id"],
                question=question,
                source_locale=row["source_locale"],
                locale=locale if is_available else row["source_locale"],
                text=QuestionText(row["l_text"], row["l_explanation"])
                if is_available
                else QuestionText(question.statement, question.explanation),
            )
        return result

    def lectures_with_quiz(self, course: str) -> set[str]:
        with self._transaction() as conn:
            rows = conn.execute(
                "SELECT lecture_slug FROM questions WHERE course_slug = ? AND retired = 0 "
                "GROUP BY lecture_slug HAVING COUNT(*) >= ?",
                (course, QUIZ_LENGTH),
            ).fetchall()
        return {row["lecture_slug"] for row in rows}

    def topics(self, course: str) -> list[Topic]:
        with self._transaction() as conn:
            rows = conn.execute(
                "SELECT slug, name_en, name_ja FROM topics WHERE course_slug = ? ORDER BY rowid",
                (course,),
            ).fetchall()
        return [Topic(row["slug"], row["name_en"], row["name_ja"]) for row in rows]

    # Reports

    def report_question(self, question_id: UUID, reason: str) -> bool:
        with self._transaction() as conn:
            if not conn.execute(
                "SELECT 1 FROM questions WHERE id = ?", (str(question_id),)
            ).fetchone():
                return False
            conn.execute(
                "INSERT OR REPLACE INTO question_reports VALUES (?, ?, ?)",
                (str(question_id), reason, datetime.now(UTC).isoformat()),
            )
        return True

    def open_reports(self) -> list[QuestionReport]:
        with self._transaction() as conn:
            rows = conn.execute(
                f"SELECT q.id, q.course_slug, q.lecture_slug, r.reason, o.text "
                f"FROM {_QUESTION_TABLES} JOIN question_reports r ON r.question_id = q.id "
                "WHERE q.retired = 0 ORDER BY r.reported_at"
            ).fetchall()
        return [QuestionReport(*row) for row in rows]

    def retire(self, question_id: str) -> bool:
        with self._transaction() as conn:
            cursor = conn.execute("UPDATE questions SET retired = 1 WHERE id = ?", (question_id,))
        return cursor.rowcount == 1

    # Answers

    def save_session(self, course: str, lecture: str, answers: list[QuizAnswerResult]) -> UUID:
        session_id = uuid4()
        with self._transaction() as conn:
            conn.execute(
                "INSERT INTO quiz_sessions VALUES (?, ?, ?, ?)",
                (str(session_id), course, lecture, datetime.now(UTC).isoformat()),
            )
            conn.executemany(
                "INSERT INTO quiz_answers (id, session_id, question_id, position, result_json) "
                "VALUES (?, ?, ?, ?, ?)",
                [
                    (
                        str(uuid4()),
                        str(session_id),
                        str(answer.question_id),
                        position,
                        answer.model_dump_json(),
                    )
                    for position, answer in enumerate(answers)
                ],
            )
        return session_id

    def session_answers(self, session_id: UUID) -> list[QuizAnswerResult]:
        """Empty when the session does not exist, because a session always has answers."""
        with self._transaction() as conn:
            rows = conn.execute(
                "SELECT result_json FROM quiz_answers WHERE session_id = ? ORDER BY position",
                (str(session_id),),
            ).fetchall()
        return [QuizAnswerResult.model_validate_json(row["result_json"]) for row in rows]

    def sessions(self, course: str, lecture: str) -> list[QuizSessionListItem]:
        """Newest first"""
        with self._transaction() as conn:
            rows = conn.execute(
                "SELECT s.id AS session_id, s.submitted_at AS created_at, "
                "COUNT(*) AS total_questions, "
                "SUM(json_extract(a.result_json, '$.is_correct')) AS score "
                "FROM quiz_sessions s JOIN quiz_answers a ON a.session_id = s.id "
                "WHERE s.course_slug = ? AND s.lecture_slug = ? "
                "GROUP BY s.id ORDER BY s.rowid DESC",
                (course, lecture),
            ).fetchall()
        return [QuizSessionListItem.model_validate(dict(row)) for row in rows]

    def answer_history(self, course: str, lecture: str) -> dict[str, AnswerHistory]:
        with self._transaction() as conn:
            rows = conn.execute(
                "SELECT a.question_id, a.rowid AS answer_order, "
                "json_extract(a.result_json, '$.is_correct') AS is_correct "
                "FROM quiz_answers a JOIN quiz_sessions s ON s.id = a.session_id "
                "WHERE s.course_slug = ? AND s.lecture_slug = ? ORDER BY a.rowid",
                (course, lecture),
            ).fetchall()
        # Later rows replace earlier ones, which leaves the last answer to each question
        return {
            row["question_id"]: AnswerHistory(bool(row["is_correct"]), row["answer_order"])
            for row in rows
        }

    def recorded_answers(self, course: str) -> list[RecordedQuizAnswer]:
        """Oldest first"""
        with self._transaction() as conn:
            rows = conn.execute(
                "SELECT a.id, a.session_id, a.result_json, a.has_translation_problem, "
                "s.lecture_slug, s.submitted_at "
                "FROM quiz_answers a JOIN quiz_sessions s ON s.id = a.session_id "
                "WHERE s.course_slug = ? ORDER BY s.rowid, a.position",
                (course,),
            ).fetchall()
        recorded = []
        for row in rows:
            result = QuizAnswerResult.model_validate_json(row["result_json"])
            recorded.append(
                RecordedQuizAnswer(
                    id=UUID(row["id"]),
                    session_id=UUID(row["session_id"]),
                    lecture_slug=row["lecture_slug"],
                    question_id=result.question_id,
                    question_text=result.question_text,
                    locale=result.locale,
                    translation=result.translation,
                    source=result.source,
                    topics=result.topics,
                    is_correct=result.is_correct,
                    is_skipped=result.is_skipped,
                    has_translation_problem=bool(row["has_translation_problem"]),
                    answered_at=datetime.fromisoformat(row["submitted_at"]),
                )
            )
        return recorded

    def set_translation_problem(self, answer_id: UUID, has_problem: bool) -> bool:
        with self._transaction() as conn:
            cursor = conn.execute(
                "UPDATE quiz_answers SET has_translation_problem = ? WHERE id = ?",
                (has_problem, str(answer_id)),
            )
        return cursor.rowcount == 1

    # Confidence

    def set_confidence(self, course: str, topic: str, confidence: str) -> bool:
        with self._transaction() as conn:
            if not conn.execute(
                "SELECT 1 FROM topics WHERE course_slug = ? AND slug = ?", (course, topic)
            ).fetchone():
                return False
            conn.execute(
                "INSERT OR REPLACE INTO topic_confidences VALUES (?, ?, ?)",
                (course, topic, confidence),
            )
        return True

    def confidences(self, course: str) -> list[TopicConfidence]:
        with self._transaction() as conn:
            rows = conn.execute(
                "SELECT topic_slug, confidence FROM topic_confidences WHERE course_slug = ?",
                (course,),
            ).fetchall()
        return [TopicConfidence.model_validate(dict(row)) for row in rows]
