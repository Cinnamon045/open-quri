"""Make the quiz of one lecture: draft, check, save, translate

Work is saved as it is done, so running it again only fills what is missing.
"""

import asyncio
from collections import Counter
from dataclasses import dataclass, field
from typing import Literal, Protocol

from src.domain.quiz import (
    QUESTIONS_PER_LECTURE,
    DraftQuestion,
    LecturePage,
    Question,
    QuestionText,
    RejectionReason,
    YesNo,
    is_plausible_translation,
    label_pages,
    lecture_language,
    screen_draft,
)

# Nova Lite writes at most 5,000 tokens per answer, so long lists are asked for in parts
BATCH_SIZE = 8
_MAX_DRAFT_ROUNDS = 6
_MAX_PARALLEL_CHECKS = 4


class QuizAuthor(Protocol):
    """The model that writes, checks and translates questions"""

    async def draft(
        self,
        pages: dict[str, LecturePage],
        *,
        count: int,
        locale: str,
        existing: list[Question],
        retired: list[str],
    ) -> list[DraftQuestion]: ...

    async def answer_from_page(
        self, statement: str, page: LecturePage
    ) -> YesNo | Literal["not_stated"]:
        """Answer from the page alone. The expected answer is deliberately not passed in."""
        ...

    async def translate(self, texts: list[QuestionText], *, locale: str) -> list[QuestionText]:
        """Return one translation per text, in the same order."""
        ...


class QuizStore(Protocol):
    def active_questions(self, course: str, lecture: str) -> dict[str, Question]:
        """Questions being asked now, by ID"""
        ...

    def retired_statements(self, course: str, lecture: str) -> list[str]: ...

    def add_question(self, course: str, lecture: str, question: Question, locale: str) -> str: ...

    def untranslated(self, course: str, lecture: str, locale: str) -> dict[str, QuestionText]: ...

    def add_translation(self, question_id: str, locale: str, text: QuestionText) -> None: ...


@dataclass
class LectureReport:
    questions: int = 0
    added: int = 0
    rejected: Counter[RejectionReason] = field(default_factory=Counter)
    """Questions that still have no translation, by language"""
    untranslated: dict[str, int] = field(default_factory=dict)


async def generate_lecture_quiz(
    author: QuizAuthor,
    store: QuizStore,
    *,
    course: str,
    lecture: str,
    pages: list[LecturePage],
    locales: list[str],
) -> LectureReport:
    report = LectureReport()
    if pages:
        await _add_questions(author, store, course, lecture, pages, report)
    report.questions = len(store.active_questions(course, lecture))
    for locale in locales:
        await _translate(author, store, course, lecture, locale)
        if missing := len(store.untranslated(course, lecture, locale)):
            report.untranslated[locale] = missing
    return report


async def _add_questions(
    author: QuizAuthor,
    store: QuizStore,
    course: str,
    lecture: str,
    pages: list[LecturePage],
    report: LectureReport,
) -> None:
    accepted = list(store.active_questions(course, lecture).values())
    retired = store.retired_statements(course, lecture)
    labelled = label_pages(pages)
    page_by_ref = {page.ref: page for page in pages}
    locale = lecture_language(pages)
    limit = asyncio.Semaphore(_MAX_PARALLEL_CHECKS)

    async def is_supported(draft: DraftQuestion) -> bool:
        screened = screen_draft(draft, pages=labelled, accepted=accepted, retired=retired)
        if not isinstance(screened, Question):
            return True  # Rejected below with its own reason, without paying for a check
        async with limit:
            answer = await author.answer_from_page(screened.statement, page_by_ref[screened.source])
        return answer == screened.answer

    for _ in range(_MAX_DRAFT_ROUNDS):
        if len(accepted) >= QUESTIONS_PER_LECTURE:
            return
        drafts = await author.draft(
            labelled, count=BATCH_SIZE, locale=locale, existing=accepted, retired=retired
        )
        supported = await asyncio.gather(*(is_supported(draft) for draft in drafts))
        for draft, is_draft_supported in zip(drafts, supported, strict=True):
            if len(accepted) >= QUESTIONS_PER_LECTURE:
                break
            # Screened again because questions accepted in this round change what is allowed
            question = screen_draft(draft, pages=labelled, accepted=accepted, retired=retired)
            if not isinstance(question, Question):
                report.rejected[question] += 1
            elif not is_draft_supported:
                report.rejected["not supported by its page"] += 1
            else:
                store.add_question(course, lecture, question, locale)
                accepted.append(question)
                report.added += 1


async def _translate(
    author: QuizAuthor, store: QuizStore, course: str, lecture: str, locale: str
) -> None:
    missing = list(store.untranslated(course, lecture, locale).items())
    for start in range(0, len(missing), BATCH_SIZE):
        batch = missing[start : start + BATCH_SIZE]
        translations = await author.translate([text for _, text in batch], locale=locale)
        if len(translations) != len(batch):
            continue  # Which text belongs to which question is unknown, so none can be kept
        for (question_id, original), translation in zip(batch, translations, strict=True):
            if is_plausible_translation(
                translation.text, original=original.text, locale=locale
            ) and is_plausible_translation(
                translation.explanation, original=original.explanation, locale=locale
            ):
                store.add_translation(question_id, locale, translation)
