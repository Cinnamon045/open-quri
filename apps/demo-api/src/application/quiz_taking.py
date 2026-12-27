"""Hand out quizzes and mark them

Marking and scoring happen here, in code, and never in a model.
"""

from random import Random
from typing import Protocol
from uuid import UUID

from py_models import (
    QuestionTopicRef,
    QuizAnswerInput,
    QuizAnswerResult,
    QuizQuestionItem,
    QuizQuestionSource,
    QuizQuestionTranslation,
    QuizSessionListItem,
    QuizSessionResponse,
    QuizSummaryResponse,
    TopicScore,
)

from src.domain.quiz import (
    QUIZ_LENGTH,
    AnswerHistory,
    LocalizedQuestion,
    Question,
    Topic,
    choose_questions,
)


class QuizRecords(Protocol):
    def active_questions(self, course: str, lecture: str) -> dict[str, Question]: ...

    def localized_questions(
        self, course: str, lecture: str, locale: str
    ) -> dict[str, LocalizedQuestion]: ...

    def answer_history(self, course: str, lecture: str) -> dict[str, AnswerHistory]: ...

    def save_session(self, course: str, lecture: str, answers: list[QuizAnswerResult]) -> UUID: ...

    def session_answers(self, session_id: UUID) -> list[QuizAnswerResult]: ...

    def sessions(self, course: str, lecture: str) -> list[QuizSessionListItem]: ...


class QuizNotReadyError(Exception):
    """The lecture does not have enough questions for a quiz"""


class InvalidQuizAnswersError(Exception):
    """The answers do not match one quiz of this lecture"""


def topic_ref(topic: Topic) -> QuestionTopicRef:
    names = [{"locale": "ja", "name": topic.name_ja}, {"locale": "en", "name": topic.name_en}]
    return QuestionTopicRef.model_validate({"slug": topic.slug, "names": names})


def _translation(question: LocalizedQuestion) -> QuizQuestionTranslation | None:
    if question.locale == question.source_locale:
        return None
    return QuizQuestionTranslation.model_validate(
        {
            "method": "machine",
            "source_locale": question.source_locale,
            "source_question_text": question.question.statement,
        }
    )


def _question_item(question: LocalizedQuestion) -> QuizQuestionItem:
    return QuizQuestionItem.model_validate(
        {
            "id": question.id,
            "question_text": question.text.text,
            "locale": question.locale,
            "translation": _translation(question),
            "question_type": "yes_no",
            "topics": [topic_ref(question.question.topic)],
        }
    )


def _mark(question: LocalizedQuestion, given: QuizAnswerInput) -> QuizAnswerResult:
    answer = given.answer.value if given.answer else None
    source = question.question.source
    return QuizAnswerResult.model_validate(
        {
            "question_id": question.id,
            "question_text": question.text.text,
            "locale": question.locale,
            "translation": _translation(question),
            "source": QuizQuestionSource(
                material_id=UUID(source.material_id), page_number=source.number
            ),
            "question_type": "yes_no",
            "is_skipped": answer is None,
            "is_correct": answer == question.question.answer,
            "answer": answer,
            "correct_answer": question.question.answer,
            "elapsed_ms": given.elapsed_ms,
            "topics": [topic_ref(question.question.topic)],
            "explanation": question.text.explanation,
        }
    )


def score_topics(answers: list[QuizAnswerResult]) -> list[TopicScore]:
    scores: dict[str, TopicScore] = {}
    for answer in answers:
        for topic in answer.topics:
            score = scores.setdefault(
                topic.slug,
                TopicScore(
                    topic_slug=topic.slug, names=topic.names, correct_count=0, total_count=0
                ),
            )
            score.total_count += 1
            score.correct_count += answer.is_correct
    return list(scores.values())


class QuizService:
    def __init__(self, repository: QuizRecords, *, rng: Random | None = None):
        self._repository = repository
        self._rng = rng or Random()

    def questions(self, course: str, lecture: str, locale: str) -> list[QuizQuestionItem]:
        active = list(self._repository.active_questions(course, lecture))
        if len(active) < QUIZ_LENGTH:
            raise QuizNotReadyError
        history = self._repository.answer_history(course, lecture)
        localized = self._repository.localized_questions(course, lecture, locale)
        return [
            _question_item(localized[id_]) for id_ in choose_questions(active, history, self._rng)
        ]

    def submit(
        self, course: str, lecture: str, locale: str, answers: list[QuizAnswerInput]
    ) -> QuizSessionResponse:
        localized = self._repository.localized_questions(course, lecture, locale)
        ids = [str(answer.question_id) for answer in answers]
        if len(set(ids)) != QUIZ_LENGTH or len(ids) != QUIZ_LENGTH:
            raise InvalidQuizAnswersError(f"Send {QUIZ_LENGTH} answers to different questions")
        if unknown := set(ids) - set(localized):
            raise InvalidQuizAnswersError(f"Not a question of this lecture: {sorted(unknown)[0]}")
        results = [_mark(localized[id_], answer) for id_, answer in zip(ids, answers, strict=True)]
        session_id = self._repository.save_session(course, lecture, results)
        return _session(session_id, results)

    def session(self, session_id: UUID) -> QuizSessionResponse | None:
        answers = self._repository.session_answers(session_id)
        return _session(session_id, answers) if answers else None

    def summary(self, course: str, lecture: str) -> QuizSummaryResponse:
        sessions = self._repository.sessions(course, lecture)
        if not sessions:
            return QuizSummaryResponse(attempt_count=0, topic_scores=[])
        latest = sessions[0]
        # max keeps the first of equal scores, which is the newest
        best = max(sessions, key=lambda session: session.score)
        return QuizSummaryResponse(
            best_score=best.score,
            best_total_questions=best.total_questions,
            latest_score=latest.score,
            latest_total_questions=latest.total_questions,
            attempt_count=len(sessions),
            topic_scores=score_topics(self._repository.session_answers(best.session_id)),
        )


def _session(session_id: UUID, answers: list[QuizAnswerResult]) -> QuizSessionResponse:
    return QuizSessionResponse(
        session_id=session_id,
        score=sum(answer.is_correct for answer in answers),
        total_questions=len(answers),
        total_elapsed_ms=sum(answer.elapsed_ms for answer in answers),
        answers=answers,
        topic_scores=score_topics(answers),
    )
