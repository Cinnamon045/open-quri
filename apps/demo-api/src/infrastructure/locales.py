"""Languages of the shared locale master (packages/contracts/locales/locales.json)"""

import json
from functools import cache
from pathlib import Path

_MASTER = Path(__file__).resolve().parents[4] / "packages/contracts/locales/locales.json"


@cache
def _names() -> dict[str, str]:
    entries = json.loads(_MASTER.read_text(encoding="utf-8"))
    return {entry["code"]: entry["global_label"] for entry in entries}


def quiz_locales() -> list[str]:
    """Every language of the master. A quiz language needs no interface dictionary."""
    return list(_names())


def language_name(locale: str) -> str:
    """English name of the language, for use in a prompt"""
    return _names()[locale]
