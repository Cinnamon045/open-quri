"""quiz.sqlite - generated quizzes and the learner's answers

Kept apart from index.sqlite, which is thrown away and rebuilt, and from chat.sqlite, so that
deleting either one never deletes a learner's progress.
"""

import sqlite3
from pathlib import Path

_SCHEMA_DDL = """
CREATE TABLE IF NOT EXISTS topics (
    course_slug TEXT NOT NULL,
    slug        TEXT NOT NULL,
    name_en     TEXT NOT NULL,
    name_ja     TEXT NOT NULL,
    PRIMARY KEY (course_slug, slug)
);

CREATE TABLE IF NOT EXISTS questions (
    id             TEXT PRIMARY KEY,
    course_slug    TEXT NOT NULL,
    lecture_slug   TEXT NOT NULL,
    topic_slug     TEXT NOT NULL,
    correct_answer TEXT NOT NULL CHECK (correct_answer IN ('yes', 'no')),
    source_locale  TEXT NOT NULL,
    material_id    TEXT NOT NULL,
    page_number    INTEGER NOT NULL CHECK (page_number >= 1),
    -- A retired question is no longer asked, but past answers to it stay readable
    retired        INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (course_slug, topic_slug) REFERENCES topics(course_slug, slug)
);
CREATE INDEX IF NOT EXISTS questions_lecture_idx ON questions(course_slug, lecture_slug);

CREATE TABLE IF NOT EXISTS question_texts (
    question_id TEXT NOT NULL REFERENCES questions(id),
    locale      TEXT NOT NULL,
    text        TEXT NOT NULL,
    explanation TEXT NOT NULL,
    PRIMARY KEY (question_id, locale)
);

CREATE TABLE IF NOT EXISTS question_reports (
    question_id TEXT PRIMARY KEY REFERENCES questions(id),
    reason      TEXT NOT NULL,
    reported_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS quiz_sessions (
    id           TEXT PRIMARY KEY,
    course_slug  TEXT NOT NULL,
    lecture_slug TEXT NOT NULL,
    submitted_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS quiz_answers (
    id                      TEXT PRIMARY KEY,
    session_id              TEXT NOT NULL REFERENCES quiz_sessions(id),
    question_id             TEXT NOT NULL REFERENCES questions(id),
    position                INTEGER NOT NULL,
    -- QuizAnswerResult as the learner saw it, so later changes to a question do not rewrite history
    result_json             TEXT NOT NULL,
    has_translation_problem INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS quiz_answers_session_idx ON quiz_answers(session_id);

CREATE TABLE IF NOT EXISTS topic_confidences (
    course_slug TEXT NOT NULL,
    topic_slug  TEXT NOT NULL,
    confidence  TEXT NOT NULL,
    PRIMARY KEY (course_slug, topic_slug),
    FOREIGN KEY (course_slug, topic_slug) REFERENCES topics(course_slug, slug)
);
"""


def open_quiz_db(path: Path) -> sqlite3.Connection:
    """Open quiz.sqlite, creating it when it does not exist yet."""
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(path), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA journal_mode = WAL")
    conn.executescript(_SCHEMA_DDL)
    return conn
