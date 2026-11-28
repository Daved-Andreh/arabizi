"""Convert Arabizi (Arabic chat alphabet / Franco-Arabic) to Arabic script and back.

>>> from arabizi import to_arabic, to_arabizi
>>> to_arabic("kifak, shou 3am ta3mel?")
'كيفك، شو عم تعمل؟'
"""
from ._core import (
    DIALECTS,
    arabizi_score,
    is_arabizi,
    romanize_word,
    to_arabic,
    to_arabizi,
    transliterate_word,
)

__all__ = [
    "DIALECTS",
    "arabizi_score",
    "is_arabizi",
    "romanize_word",
    "to_arabic",
    "to_arabizi",
    "transliterate_word",
]
__version__ = "0.2.0"
