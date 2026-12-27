"""Read the lectures and their pages from index.sqlite"""

import sqlite3
from dataclasses import dataclass

from src.domain.quiz import LecturePage, PageRef


@dataclass(frozen=True)
class LectureRef:
    course: str
    slug: str
    title: str


def list_lectures(index: sqlite3.Connection) -> list[LectureRef]:
    rows = index.execute(
        """
        SELECT l.course_slug, l.slug, l.title
        FROM lectures l JOIN courses c ON c.slug = l.course_slug
        ORDER BY c.position, l.position
        """
    )
    return [LectureRef(row["course_slug"], row["slug"], row["title"]) for row in rows]


def read_pages(index: sqlite3.Connection, course: str, lecture: str) -> list[LecturePage]:
    """Pages of the visible materials. Text without a page number cannot be cited, so it is left out."""
    rows = index.execute(
        """
        SELECT b.material_id, b.page_number, b.content
        FROM blocks b JOIN materials m ON m.id = b.material_id
        WHERE m.course_slug = ? AND m.lecture_slug = ? AND m.visible = 1 AND b.page_number >= 1
        ORDER BY m.position, m.id, b.page_number, b.block_number
        """,
        (course, lecture),
    )
    texts: dict[PageRef, list[str]] = {}
    for row in rows:
        if content := row["content"].strip():
            texts.setdefault(PageRef(row["material_id"], row["page_number"]), []).append(content)
    return [LecturePage(ref, "\n".join(parts)) for ref, parts in texts.items()]
