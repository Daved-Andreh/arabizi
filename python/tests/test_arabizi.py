import json
from pathlib import Path

import pytest

from arabizi import arabizi_score, is_arabizi, romanize_word, to_arabic, to_arabizi, transliterate_word

ROOT = Path(__file__).resolve().parents[2]
CASES = json.loads((ROOT / "test" / "cases.json").read_text(encoding="utf-8"))


@pytest.mark.parametrize("src,expected", CASES["toArabic"])
def test_to_arabic(src, expected):
    assert to_arabic(src) == expected


@pytest.mark.parametrize("src,expected", CASES["toArabicGulf"])
def test_to_arabic_gulf(src, expected):
    assert to_arabic(src, dialect="gulf") == expected


@pytest.mark.parametrize("src,expected", CASES["toArabizi"])
def test_to_arabizi(src, expected):
    assert to_arabizi(src) == expected


@pytest.mark.parametrize("src,expected", CASES["toArabiziGulf"])
def test_to_arabizi_gulf(src, expected):
    assert to_arabizi(src, dialect="gulf") == expected


def test_options():
    assert to_arabic("fadi ra7", words={"fadi": "فادي"}) == "فادي رح"
    assert to_arabic("kifak?", arabic_punctuation=False) == "كيفك?"
    assert to_arabizi("مرحبا حبيبي", style="letters") == "marhaba habibi"
    assert romanize_word("كِتَاب") == "kitab"


def test_keeps_french_in_latin_script():
    assert to_arabic("c'est pas grave") == "c'est pas grave"
    assert to_arabic("on se voit demain") == "on se voit demain"
    assert to_arabic("merci ktir") == "ميرسي كتير"


def test_can_transliterate_french_when_disabled():
    assert to_arabic("c'est pas grave", keep_french=False) != "c'est pas grave"


def test_rules():
    assert transliterate_word("flous") == "فلوس"
    assert transliterate_word("3arabia") == "عربية"
    assert transliterate_word("3aref") == "عارف"
    assert transliterate_word("8ali", "gulf") == "قلي"


def test_detection():
    assert is_arabizi("kifak shou 3am ta3mel")
    assert not is_arabizi("how are you today")
    assert not is_arabizi("see you at 3pm on the 2nd")
    assert arabizi_score("ana 3am ekol pizza")["arabizi_words"] == ["ana", "3am", "ekol"]
