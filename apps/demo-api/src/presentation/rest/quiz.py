"""Quiz API

Quizzes are written beforehand by scripts/quizzes.py. No request here calls a model.
"""

import asyncio
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from py_models import (
    QuizProgressResponse,
    QuizQuestionItem,
    QuizSessionListItem,
    QuizSessionResponse,
    QuizSummaryResponse,
    ReportQuizQuestionRequest,
    SetTopicConfidenceRequest,
    SetTranslationProblemRequest,
    SubmitQuizRequest,
)

from src.application.quiz_taking import InvalidQuizAnswersError, QuizNotReadyError
from src.presentation.rest.dependencies import (
    CatalogServiceDep,
    QuizRepoDep,
    QuizServiceDep,
    ThreadRepoDep,
)

router = APIRouter(tags=["quiz"])

_LECTURE_QUIZ = "/v1/courses/{course_slug}/lectures/{lecture_slug}/quiz"


async def _require_course(course_slug: str, catalog: CatalogServiceDep) -> None:
    if await catalog.get_course(course_slug) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Course not found: {course_slug}")


async def _require_lecture(course_slug: str, lecture_slug: str, catalog: CatalogServiceDep) -> None:
    if await catalog.get_lecture(course_slug, lecture_slug) is None:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND, f"Lecture not found: {course_slug}/{lecture_slug}"
        )


def _or_404(found: bool, what: str) -> Response:
    if not found:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"{what} not found")
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get(
    f"{_LECTURE_QUIZ}/questions",
    dependencies=[Depends(_require_lecture)],
    response_model_exclude_none=True,
)
async def fetch_quiz_questions(
    course_slug: str,
    lecture_slug: str,
    quiz: QuizServiceDep,
    thread_repo: ThreadRepoDep,
    quiz_locale: Annotated[str | None, Query(pattern="^[a-z]{2}$")] = None,
) -> list[QuizQuestionItem]:
    locale = quiz_locale or await thread_repo.get_display_locale()
    try:
        return await asyncio.to_thread(quiz.questions, course_slug, lecture_slug, locale)
    except QuizNotReadyError as e:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, "This lecture has no quiz yet"
        ) from e


@router.post(
    f"{_LECTURE_QUIZ}/sessions",
    status_code=status.HTTP_201_CREATED,
    response_model_exclude_none=True,
    dependencies=[Depends(_require_lecture)],
)
async def submit_quiz_session(
    course_slug: str,
    lecture_slug: str,
    request: SubmitQuizRequest,
    quiz: QuizServiceDep,
    thread_repo: ThreadRepoDep,
) -> QuizSessionResponse:
    locale = (
        request.quiz_locale.root if request.quiz_locale else await thread_repo.get_display_locale()
    )
    try:
        return await asyncio.to_thread(
            quiz.submit, course_slug, lecture_slug, locale, request.answers
        )
    except InvalidQuizAnswersError as e:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, str(e)) from e


@router.get(f"{_LECTURE_QUIZ}/my-sessions", dependencies=[Depends(_require_lecture)])
async def list_my_quiz_sessions(
    course_slug: str, lecture_slug: str, repo: QuizRepoDep
) -> list[QuizSessionListItem]:
    return await asyncio.to_thread(repo.sessions, course_slug, lecture_slug)


@router.get(f"{_LECTURE_QUIZ}/summary", dependencies=[Depends(_require_lecture)])
async def get_quiz_summary(
    course_slug: str, lecture_slug: str, quiz: QuizServiceDep
) -> QuizSummaryResponse:
    return await asyncio.to_thread(quiz.summary, course_slug, lecture_slug)


@router.get("/v1/quiz/my-sessions/{session_id}", response_model_exclude_none=True)
async def get_my_quiz_session_result(session_id: UUID, quiz: QuizServiceDep) -> QuizSessionResponse:
    result = await asyncio.to_thread(quiz.session, session_id)
    if result is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Session not found: {session_id}")
    return result


@router.get(
    "/v1/courses/{course_slug}/quiz/my-progress",
    dependencies=[Depends(_require_course)],
    response_model_exclude_none=True,
)
async def get_my_quiz_progress(course_slug: str, repo: QuizRepoDep) -> QuizProgressResponse:
    """The evidence only. The dashboard works out the results from it."""
    return QuizProgressResponse(
        answers=await asyncio.to_thread(repo.recorded_answers, course_slug),
        topic_confidences=await asyncio.to_thread(repo.confidences, course_slug),
    )


@router.put("/v1/quiz/my-answers/{answer_id}/translation-problem", status_code=204)
async def set_quiz_answer_translation_problem(
    answer_id: UUID, request: SetTranslationProblemRequest, repo: QuizRepoDep
) -> Response:
    found = await asyncio.to_thread(
        repo.set_translation_problem, answer_id, request.has_translation_problem
    )
    return _or_404(found, "Answer")


@router.put("/v1/quiz/questions/{question_id}/my-report", status_code=204)
async def report_quiz_question(
    question_id: UUID, request: ReportQuizQuestionRequest, repo: QuizRepoDep
) -> Response:
    found = await asyncio.to_thread(repo.report_question, question_id, request.reason.value)
    return _or_404(found, "Question")


@router.put("/v1/courses/{course_slug}/topics/{topic_slug}/my-confidence", status_code=204)
async def set_my_topic_confidence(
    course_slug: str, topic_slug: str, request: SetTopicConfidenceRequest, repo: QuizRepoDep
) -> Response:
    found = await asyncio.to_thread(
        repo.set_confidence, course_slug, topic_slug, request.confidence.value
    )
    return _or_404(found, "Topic")
