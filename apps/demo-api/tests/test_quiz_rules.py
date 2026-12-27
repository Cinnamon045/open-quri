"""Quiz rules that code decides on its own"""

from random import Random

import pytest

from src.domain.quiz import (
    MAX_SAME_ANSWER,
    MAX_TOPICS_PER_LECTURE,
    QUIZ_LENGTH,
    AnswerHistory,
    DraftQuestion,
    LecturePage,
    PageRef,
    Question,
    Topic,
    choose_questions,
    is_plausible_translation,
    lecture_language,
    screen_draft,
)

PAGE = LecturePage(PageRef("material", 7), "Pooling makes feature maps smaller.")


def draft(**changes: str) -> DraftQuestion:
    values = {
        "statement": "Pooling makes feature maps smaller.",
        "answer": "yes",
        "explanation": "It keeps one value per region.",
        "topic_en": "Pooling layers",
        "topic_ja": "プーリング層",
        "page_label": "P1",
    }
    return DraftQuestion(**(values | changes))  # type: ignore[arg-type]


def accepted(number: int, *, topic: str = "pooling-layers", answer: str = "yes") -> Question:
    return Question(
        f"Other {number}",
        answer,
        "Why",
        Topic(topic, topic, topic),
        PAGE.ref,  # type: ignore[arg-type]
    )


def screen(
    candidate: DraftQuestion, others: list[Question] | None = None, retired: list[str] | None = None
) -> object:
    return screen_draft(candidate, pages={"P1": PAGE}, accepted=others or [], retired=retired or [])


class TestScreenDraft:
    def test_a_good_draft_gets_the_real_page_and_a_topic_slug(self) -> None:
        question = screen(draft())
        assert isinstance(question, Question)
        assert question.source == PageRef("material", 7)
        assert question.topic == Topic("pooling-layers", "Pooling layers", "プーリング層")

    @pytest.mark.parametrize("label", ["", "P2", "7", "page 1"])
    def test_a_page_that_was_not_given_to_the_model_is_rejected(self, label: str) -> None:
        assert screen(draft(page_label=label)) == "no valid page"

    @pytest.mark.parametrize("label", ["[P1]", " p1 "])
    def test_the_label_may_be_written_a_little_differently(self, label: str) -> None:
        assert isinstance(screen(draft(page_label=label)), Question)

    def test_missing_text_is_rejected(self) -> None:
        assert screen(draft(statement=" ")) == "empty text"
        assert screen(draft(explanation="")) == "empty text"

    def test_the_same_statement_with_other_punctuation_is_a_duplicate(self) -> None:
        assert screen(draft(statement="OTHER 1!"), [accepted(1)]) == "duplicate"

    def test_a_retired_question_does_not_come_back(self) -> None:
        assert screen(draft(), retired=["pooling makes feature maps smaller"]) == "duplicate"

    def test_a_topic_needs_a_name_that_makes_a_slug(self) -> None:
        assert screen(draft(topic_en="層")) == "unusable topic"
        assert screen(draft(topic_ja="")) == "unusable topic"

    def test_a_new_topic_is_rejected_when_the_lecture_has_enough(self) -> None:
        others = [accepted(n, topic=f"topic-{n}") for n in range(MAX_TOPICS_PER_LECTURE)]
        assert screen(draft(), others) == "too many topics"
        assert isinstance(screen(draft(topic_en="Topic 1"), others), Question)

    def test_one_answer_cannot_dominate(self) -> None:
        others = [accepted(n) for n in range(MAX_SAME_ANSWER)]
        assert screen(draft(answer="yes"), others) == "too many of the same answer"
        assert isinstance(screen(draft(answer="no"), others), Question)


class TestChooseQuestions:
    IDS = [f"q{n}" for n in range(15)]

    def test_a_quiz_has_ten_different_questions(self) -> None:
        assert len(set(choose_questions(self.IDS, {}, Random(1)))) == QUIZ_LENGTH

    def test_unseen_then_missed_then_oldest_correct(self) -> None:
        # q0-q9 were answered: q0-q2 wrongly, the others correctly in this order
        history = {f"q{n}": AnswerHistory(was_correct=n > 2, order=n) for n in range(10)}
        chosen = choose_questions(self.IDS, history, Random(1))
        unseen, missed, oldest_correct = (
            {"q10", "q11", "q12", "q13", "q14"},
            {"q0", "q1", "q2"},
            {
                "q3",
                "q4",
            },
        )
        assert set(chosen) == unseen | missed | oldest_correct


class TestLanguages:
    def test_kana_decide_between_japanese_and_english(self) -> None:
        japanese = LecturePage(PageRef("m", 1), "CNN はプーリング層で特徴マップを小さくする。")
        assert lecture_language([japanese]) == "ja"
        assert lecture_language([PAGE]) == "en"

    def test_text_left_in_the_original_language_is_no_translation(self) -> None:
        def check(text: str, locale: str) -> bool:
            return is_plausible_translation(text, original="Pooling is small.", locale=locale)

        assert check("El pooling es pequeño.", "es")
        assert check("プーリングは小さい。", "ja")
        assert not check("Pooling is small", "es")
        assert not check("Pooling stays small.", "ar")
        assert not check("", "de")
