"""Quiz rules that need neither a model nor a database"""

import re
import unicodedata
from dataclasses import dataclass
from random import Random
from typing import Literal

YesNo = Literal["yes", "no"]

# The API always hands out this many questions
QUIZ_LENGTH = 10
# More than one quiz's worth, so that a second attempt is not a copy of the first
QUESTIONS_PER_LECTURE = 15
# Few topics per lecture, so that each can reach the 3 answers the dashboard needs for a result
MAX_TOPICS_PER_LECTURE = 5
# Otherwise always answering "yes" would pass
MAX_SAME_ANSWER = 9
_MAX_STATEMENT_LENGTH = 300


@dataclass(frozen=True)
class PageRef:
    material_id: str
    number: int


@dataclass(frozen=True)
class LecturePage:
    ref: PageRef
    text: str


@dataclass(frozen=True)
class Topic:
    slug: str
    name_en: str
    name_ja: str


@dataclass(frozen=True)
class DraftQuestion:
    """A question as the model wrote it. Nothing in it is trusted yet."""

    statement: str
    answer: YesNo
    explanation: str
    topic_en: str
    topic_ja: str
    page_label: str


@dataclass(frozen=True)
class Question:
    statement: str
    answer: YesNo
    explanation: str
    topic: Topic
    source: PageRef


@dataclass(frozen=True)
class QuestionText:
    """A question in one language"""

    text: str
    explanation: str


@dataclass(frozen=True)
class LocalizedQuestion:
    id: str
    question: Question
    source_locale: str
    locale: str
    """Language of `text`, which is the original when the requested language is missing"""
    text: QuestionText


RejectionReason = Literal[
    "no valid page",
    "empty text",
    "too long",
    "duplicate",
    "unusable topic",
    "too many topics",
    "too many of the same answer",
    "not supported by its page",
]


def label_pages(pages: list[LecturePage]) -> dict[str, LecturePage]:
    """Give each page a short label. Page numbers alone repeat when a lecture has several files."""
    return {f"P{index}": page for index, page in enumerate(pages, start=1)}


def topic_slug(name_en: str) -> str:
    ascii_name = unicodedata.normalize("NFKD", name_en).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", ascii_name.lower()).strip("-")


def _comparable(text: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFKC", text).casefold() if c.isalnum())


def screen_draft(
    draft: DraftQuestion,
    *,
    pages: dict[str, LecturePage],
    accepted: list[Question],
    retired: list[str],
) -> Question | RejectionReason:
    """Check everything that code can check, before asking a model to check the content.

    `retired` holds the statements of withdrawn questions, which must not come back.
    """
    page = pages.get(draft.page_label.strip().strip("[]").upper())
    if page is None:
        return "no valid page"
    statement, explanation = draft.statement.strip(), draft.explanation.strip()
    if not statement or not explanation:
        return "empty text"
    if len(statement) > _MAX_STATEMENT_LENGTH:
        return "too long"
    taken = [*(question.statement for question in accepted), *retired]
    if _comparable(statement) in {_comparable(other) for other in taken}:
        return "duplicate"

    topics = {question.topic.slug: question.topic for question in accepted}
    slug = topic_slug(draft.topic_en)
    if not slug or not draft.topic_ja.strip():
        return "unusable topic"
    if slug not in topics and len(topics) >= MAX_TOPICS_PER_LECTURE:
        return "too many topics"
    if sum(question.answer == draft.answer for question in accepted) >= MAX_SAME_ANSWER:
        return "too many of the same answer"

    topic = topics.get(slug) or Topic(slug, draft.topic_en.strip(), draft.topic_ja.strip())
    return Question(statement, draft.answer, explanation, topic, page.ref)


def lecture_language(pages: list[LecturePage]) -> Literal["ja", "en"]:
    """The course materials are in Japanese or English. Kana appear only in Japanese."""
    letters = [c for page in pages for c in page.text if c.isalpha()]
    kana = sum("\u3040" <= c <= "\u30ff" for c in letters)
    return "ja" if letters and kana / len(letters) > 0.05 else "en"


@dataclass(frozen=True)
class AnswerHistory:
    """What the learner last did with a question"""

    was_correct: bool
    order: int
    """Larger means more recent"""


def choose_questions(
    question_ids: list[str], history: dict[str, AnswerHistory], rng: Random
) -> list[str]:
    """Pick one quiz: unseen questions first, then the ones last missed, then the oldest"""

    def priority(question_id: str) -> tuple[int, int]:
        last = history.get(question_id)
        if last is None:
            return (0, 0)
        return (2 if last.was_correct else 1, last.order)

    shuffled = rng.sample(question_ids, len(question_ids))
    chosen = sorted(shuffled, key=priority)[:QUIZ_LENGTH]
    # Otherwise the order would tell the learner which ones they missed last time
    return rng.sample(chosen, len(chosen))


# Languages whose script shows whether a text was translated at all
_SCRIPTS = {
    "ja": r"[\u3040-\u30ff\u4e00-\u9fff]",
    "zh": r"[\u4e00-\u9fff]",
    "ko": r"[\uac00-\ud7a3]",
    "ar": r"[\u0600-\u06ff]",
    "hi": r"[\u0900-\u097f]",
}


def is_plausible_translation(text: str, *, original: str, locale: str) -> bool:
    """Catch a missing or untranslated text. This says nothing about how good it is."""
    if not text.strip() or _comparable(text) == _comparable(original):
        return False
    script = _SCRIPTS.get(locale)
    return script is None or re.search(script, text) is not None
