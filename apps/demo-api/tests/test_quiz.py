"""Quiz API"""

from uuid import uuid4

import pytest
from fastapi import FastAPI
from httpx import AsyncClient

from src.infrastructure.repositories.quiz_repository import SqliteQuizRepository
from tests.quiz_helpers import MATERIAL_ID, add_quiz

QUIZ = "/v1/courses/ml-basics/lectures/nn/quiz"
PROGRESS = "/v1/courses/ml-basics/quiz/my-progress"


@pytest.fixture
def repository(agent_app: FastAPI) -> SqliteQuizRepository:
    return agent_app.state.quiz_repo


async def take_quiz(client: AsyncClient, *, locale: str = "es", answer: str | None = "yes") -> dict:
    questions = (await client.get(f"{QUIZ}/questions", params={"quiz_locale": locale})).json()
    answers = [{"question_id": q["id"], "answer": answer, "elapsed_ms": 1000} for q in questions]
    response = await client.post(
        f"{QUIZ}/sessions", json={"answers": answers, "quiz_locale": locale}
    )
    assert response.status_code == 201
    return response.json()


class TestWithoutAQuiz:
    async def test_nothing_is_offered(self, client: AsyncClient) -> None:
        assert (await client.get(f"{QUIZ}/questions")).status_code == 422
        assert (await client.get(f"{QUIZ}/my-sessions")).json() == []
        summary = (await client.get(f"{QUIZ}/summary")).json()
        assert summary["attempt_count"] == 0
        assert summary["best_score"] is None
        assert (await client.get(PROGRESS)).json() == {"answers": [], "topic_confidences": []}

    async def test_unknown_items_are_404(self, client: AsyncClient) -> None:
        unknown = uuid4()
        assert (await client.get(f"/v1/quiz/my-sessions/{unknown}")).status_code == 404
        assert (await client.get("/v1/courses/none/quiz/my-progress")).status_code == 404
        for path in ("questions", "my-sessions", "summary"):
            url = f"/v1/courses/ml-basics/lectures/none/quiz/{path}"
            assert (await client.get(url)).status_code == 404
        for url, body in (
            (f"/v1/quiz/questions/{unknown}/my-report", {"reason": "question"}),
            (
                f"/v1/quiz/my-answers/{unknown}/translation-problem",
                {"has_translation_problem": True},
            ),
            ("/v1/courses/ml-basics/topics/none/my-confidence", {"confidence": "low"}),
        ):
            assert (await client.put(url, json=body)).status_code == 404

    async def test_nine_questions_are_not_enough(
        self, client: AsyncClient, repository: SqliteQuizRepository
    ) -> None:
        add_quiz(repository, count=9)
        assert (await client.get(f"{QUIZ}/questions")).status_code == 422
        lecture = (await client.get("/v1/courses/ml-basics/lectures/nn")).json()
        assert lecture["is_quiz_available"] is False


class TestTakingAQuiz:
    @pytest.fixture(autouse=True)
    def _quiz(self, repository: SqliteQuizRepository) -> None:
        add_quiz(repository)

    async def test_the_course_and_lecture_show_the_quiz(self, client: AsyncClient) -> None:
        assert (await client.get("/v1/courses/ml-basics")).json()["quiz_disabled"] is False
        assert (await client.get("/v1/courses/stats")).json()["quiz_disabled"] is True
        lecture = (await client.get("/v1/courses/ml-basics/lectures/nn")).json()
        assert lecture["is_quiz_available"] is True
        assert [topic["slug"] for topic in lecture["topics"]] == ["layers", "loss"]
        other = (await client.get("/v1/courses/ml-basics/lectures/cv")).json()
        assert other["is_quiz_available"] is False

    async def test_a_translation_is_labelled_and_carries_the_original(
        self, client: AsyncClient
    ) -> None:
        response = await client.get(f"{QUIZ}/questions", params={"quiz_locale": "es"})
        questions = response.json()
        assert len({question["id"] for question in questions}) == 10
        for question in questions:
            assert question["locale"] == "es"
            assert question["question_text"].startswith("Frase")
            assert question["translation"]["method"] == "machine"
            assert question["translation"]["source_locale"] == "en"
            assert question["translation"]["source_question_text"].startswith("Statement")
            assert "correct_answer" not in question

    async def test_a_missing_language_returns_the_original_and_says_so(
        self, client: AsyncClient
    ) -> None:
        questions = (await client.get(f"{QUIZ}/questions", params={"quiz_locale": "ko"})).json()
        assert {question["locale"] for question in questions} == {"en"}
        assert all("translation" not in question for question in questions)

    async def test_code_marks_the_answers(self, client: AsyncClient) -> None:
        session = await take_quiz(client)
        for answer in session["answers"]:
            number = int(answer["question_text"].split()[1])
            assert answer["is_correct"] is (number % 2 == 1)
            assert answer["explanation"] == f"Explicación {number}"
            assert answer["source"] == {"material_id": MATERIAL_ID, "page_number": number}
        scores = {
            s["topic_slug"]: (s["correct_count"], s["total_count"]) for s in session["topic_scores"]
        }
        assert scores["loss"][0] == 0
        assert scores["layers"] == (session["score"], session["score"])
        assert session["total_elapsed_ms"] == 10_000
        saved = await client.get(f"/v1/quiz/my-sessions/{session['session_id']}")
        assert saved.json() == session

    async def test_a_skipped_question_is_not_correct(self, client: AsyncClient) -> None:
        session = await take_quiz(client, answer=None)
        assert session["score"] == 0
        assert all(answer["is_skipped"] for answer in session["answers"])

    async def test_history_and_summary(self, client: AsyncClient) -> None:
        first = await take_quiz(client)
        second = await take_quiz(client, answer=None)
        sessions = (await client.get(f"{QUIZ}/my-sessions")).json()
        assert [s["session_id"] for s in sessions] == [second["session_id"], first["session_id"]]
        summary = (await client.get(f"{QUIZ}/summary")).json()
        assert summary["attempt_count"] == 2
        assert summary["best_score"] == first["score"]
        assert summary["latest_score"] == 0
        assert summary["topic_scores"] == first["topic_scores"]

    async def test_the_second_quiz_asks_what_the_first_did_not(self, client: AsyncClient) -> None:
        sessions = [await take_quiz(client), await take_quiz(client)]
        asked = {answer["question_id"] for s in sessions for answer in s["answers"]}
        assert len(asked) == 15

    async def test_answers_that_are_not_one_quiz_are_refused(self, client: AsyncClient) -> None:
        questions = (await client.get(f"{QUIZ}/questions")).json()
        answers = [{"question_id": q["id"], "answer": "yes", "elapsed_ms": 1} for q in questions]
        for wrong in (
            answers[:9],
            [*answers[:9], answers[0]],
            [*answers[:9], {**answers[9], "question_id": str(uuid4())}],
        ):
            response = await client.post(f"{QUIZ}/sessions", json={"answers": wrong})
            assert response.status_code == 422
        assert (await client.get(f"{QUIZ}/my-sessions")).json() == []


class TestProgress:
    @pytest.fixture(autouse=True)
    def _quiz(self, repository: SqliteQuizRepository) -> None:
        add_quiz(repository)

    async def test_every_answer_is_kept_with_its_language_and_page(
        self, client: AsyncClient
    ) -> None:
        await take_quiz(client, locale="es")
        await take_quiz(client, locale="en")
        answers = (await client.get(PROGRESS)).json()["answers"]
        assert [answer["locale"] for answer in answers] == ["es"] * 10 + ["en"] * 10
        assert all(answer["source"]["material_id"] == MATERIAL_ID for answer in answers)
        assert {answer["lecture_slug"] for answer in answers} == {"nn"}

    async def test_a_translation_problem_can_be_set_and_cleared(self, client: AsyncClient) -> None:
        await take_quiz(client)
        answer_id = (await client.get(PROGRESS)).json()["answers"][0]["id"]
        for value in (True, False):
            response = await client.put(
                f"/v1/quiz/my-answers/{answer_id}/translation-problem",
                json={"has_translation_problem": value},
            )
            assert response.status_code == 204
            answer = (await client.get(PROGRESS)).json()["answers"][0]
            assert answer["has_translation_problem"] is value

    async def test_the_last_confidence_counts(self, client: AsyncClient) -> None:
        for confidence in ("low", "high"):
            await client.put(
                "/v1/courses/ml-basics/topics/loss/my-confidence", json={"confidence": confidence}
            )
        progress = (await client.get(PROGRESS)).json()
        assert progress["topic_confidences"] == [{"topic_slug": "loss", "confidence": "high"}]

    async def test_retiring_a_question_keeps_the_learners_answers(
        self, client: AsyncClient, repository: SqliteQuizRepository
    ) -> None:
        session = await take_quiz(client)
        question_id = session["answers"][0]["question_id"]
        response = await client.put(
            f"/v1/quiz/questions/{question_id}/my-report", json={"reason": "question"}
        )
        assert response.status_code == 204
        repository.retire(question_id)
        assert len((await client.get(PROGRESS)).json()["answers"]) == 10
        questions = (await client.get(f"{QUIZ}/questions")).json()
        assert question_id not in {question["id"] for question in questions}
