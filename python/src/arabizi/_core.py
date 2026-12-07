"""Arabizi <-> Arabic conversion. A direct port of the JavaScript package (src/*.ts)."""
from __future__ import annotations

import json
import re
from dataclasses import dataclass
from functools import lru_cache
from importlib import resources
from typing import Dict, List, Optional, Tuple

DIALECTS = ("levantine", "gulf", "egyptian", "msa")

# ---------------------------------------------------------------- lexicon

def _load_data() -> dict:
    with resources.files("arabizi").joinpath("lexicon.json").open(encoding="utf-8") as f:
        return json.load(f)


_DATA = _load_data()
COMMON: List[List[str]] = _DATA["common"]
LEBANESE: List[List[str]] = _DATA["lebanese"]
NAMES: List[List[str]] = _DATA["names"]
GULF: List[List[str]] = _DATA["gulf"]
EGYPTIAN: List[List[str]] = _DATA["egyptian"]


def normalize_arabic_key(s: str) -> str:
    """Strip diacritics and tatweel; unify alef/yaa/taa-marbuta forms for lookups."""
    s = re.sub("[ً-ْٰـ]", "", s)
    s = re.sub("[أإآٱ]", "ا", s)
    return s.replace("ى", "ي").replace("ة", "ه")


@dataclass(frozen=True)
class _Lexicon:
    to_arabic: Dict[str, str]
    to_arabizi: Dict[str, str]
    max_phrase_words: int


def _order(dialect: str):
    # The chosen dialect's list comes first, so it wins when a spelling appears in several lists.
    if dialect == "gulf":
        return [GULF, COMMON, NAMES, LEBANESE, EGYPTIAN]
    if dialect == "egyptian":
        return [EGYPTIAN, COMMON, NAMES, LEBANESE, GULF]
    if dialect == "msa":
        return [COMMON, NAMES, LEBANESE, GULF, EGYPTIAN]
    return [LEBANESE, COMMON, NAMES, GULF, EGYPTIAN]


@lru_cache(maxsize=None)
def _lexicon(dialect: str) -> _Lexicon:
    to_ar: Dict[str, str] = {}
    to_az: Dict[str, str] = {}
    max_words = 1
    for lst in _order(dialect):
        for ar, *variants in lst:
            for v in variants:
                to_ar.setdefault(v.lower(), ar)
            to_az.setdefault(normalize_arabic_key(ar), variants[0])
            max_words = max(max_words, len(ar.split(" ")))
    return _Lexicon(to_ar, to_az, max_words)

# ---------------------------------------------------------------- english

ENGLISH_WORDS = frozenset(
    """
a an the and or but so if then than not no yes yeah yep nope ok okay k kk lol lmao omg btw idk tbh brb pls plz thx thanks thank you u ur
i me my mine we us our you your he him his she her it its they them their this that these those there here
is am are was were be been being do does did done have has had will would can could should shall may might must
what why how who whom which when where
to of in on at for with from by about into over under up down out off again just really very too also only
all any some every each more most less many much few other another same such own
go goes going went gone come comes coming came get gets got getting make made take took see saw seen look know knew
think thought want wanted need needed like liked love loved hate feel felt say said tell told call called text texted
good bad nice cool great fine sure maybe right wrong best better worse happy sad tired busy free late early
time day today tomorrow yesterday tonight now later soon week weekend month year morning night evening
home work office school uni university meeting class exam party birthday dinner lunch breakfast coffee
phone email link file photo pic video voice message msg chat group
bro dude guys man girl boy friend friends babe baby
wow yay oops hey hi hello bye goodbye welcome sorry please
check send sent done wait ready already still next last first deal plan idea project team boss client meeting
whatsapp google instagram insta facebook fb tiktok snap snapchat youtube netflix uber zoom teams
""".split()
)
_ENGLISH_SUFFIXES = re.compile(r"(tion|sion|ment|ness|ing|ed|ly|ful|less|able|ible)$")


FRENCH_WORDS = frozenset(
    """
je tu il elle on nous vous ils elles me te se lui leur moi toi
le la les un une des de du et ou mais pas ne que qui quoi dont
est suis es sommes etes êtes sont ai as avons avez ont
cest c'est jai j'ai
bien tres très grave demain hier aujourdhui soir matin nuit jour semaine mois annee
merci salut bonjour bonsoir coucou oui non
comme avec pour dans sur sous entre chez sans
aussi encore toujours jamais rien tout tous toute toutes
mon ma mes ton ta tes son sa ses notre votre leurs
ce cet cette ces ca ça
voir vois voit voyons allons va vas vais fait faire fais dit dire
peux peut veux veut sais sait
beaucoup peu plus moins
voiture maison travail temps chose choses
daccord d'accord
quand comment pourquoi parce
jeune vieux grand petit bon mauvais
""".split()
)


def looks_french(word: str) -> bool:
    w = word.lower()
    if w in FRENCH_WORDS:
        return True
    head = w.split("'")[0]
    return head != w and head in FRENCH_WORDS


def looks_english(word: str) -> bool:
    w = word.lower()
    if w in ENGLISH_WORDS:
        return True
    if len(w) > 3 and w.endswith("s") and w[:-1] in ENGLISH_WORDS:
        return True
    if re.search(r"[0-9]", w):
        return False
    return len(w) >= 6 and bool(_ENGLISH_SUFFIXES.search(w))

# ---------------------------------------------------------------- tokenizer

_PROTECTED = re.compile(r"^(?:https?://\S+|www\.\S+|\S+@\S+\.\S+|[@#][\w؀-ۿ]+)$", re.I)
_PIECES = re.compile(
    r"([A-Za-z0-9]+(?:'[A-Za-z0-9]*)*)|([ء-غـ-ْٰٱ-ۓ]+)|(\s+)|([\s\S])"
)


def _tokenize(text: str) -> List[Tuple[str, str]]:
    out: List[Tuple[str, str]] = []
    for chunk in re.split(r"(\s+)", text):
        if not chunk:
            continue
        if re.fullmatch(r"\s+", chunk):
            out.append(("space", chunk))
            continue
        trimmed = re.sub(r"[.,!?;:)\]]+$", "", chunk)
        if trimmed and _PROTECTED.match(trimmed):
            out.append(("protected", trimmed))
            for ch in chunk[len(trimmed):]:
                out.append(("other", ch))
            continue
        for m in _PIECES.finditer(chunk):
            if m.group(1):
                out.append(("latin", m.group(1)))
            elif m.group(2):
                out.append(("arabic", m.group(2)))
            elif m.group(3):
                out.append(("space", m.group(3)))
            else:
                out.append(("other", m.group(4)))
    return out

# ---------------------------------------------------------------- arabizi -> arabic

_VOWELS = set("aeiou")
_DIGIT_APOSTROPHE = {"3'": "غ", "7'": "خ", "9'": "ض", "6'": "ظ"}
_DIGRAPHS = {"sh": "ش", "ch": "ش", "kh": "خ", "gh": "غ", "th": "ث", "dh": "ذ"}
_EMPHATIC = {"T": "ط", "S": "ص", "D": "ض", "Z": "ظ", "H": "ح"}
_SINGLE = {
    "b": "ب", "p": "ب", "t": "ت", "d": "د", "r": "ر", "z": "ز", "s": "س", "f": "ف", "v": "ف", "q": "ق",
    "k": "ك", "c": "ك", "j": "ج", "l": "ل", "m": "م", "n": "ن", "h": "ه", "w": "و", "y": "ي", "x": "كس",
    "3": "ع", "5": "خ", "6": "ط", "7": "ح", "9": "ص",
}


def _single_consonant(ch: str, dialect: str) -> Optional[str]:
    if ch == "g":
        return "ق" if dialect == "gulf" else "ج"
    if ch == "8":
        return "غ" if dialect == "levantine" else "ق"
    return _SINGLE.get(ch)


@dataclass
class _Unit:
    kind: str  # "C" or "V"
    ar: str = ""
    src: str = ""
    run: str = ""


def _to_units(word: str, dialect: str) -> List[_Unit]:
    units: List[_Unit] = []
    i = 0
    while i < len(word):
        raw = word[i]
        ch = raw.lower()
        pair = word[i:i + 2].lower()
        if i > 0 and raw in _EMPHATIC and word != word.upper():
            units.append(_Unit("C", _EMPHATIC[raw], raw))
            i += 1
            continue
        if pair in _DIGIT_APOSTROPHE:
            units.append(_Unit("C", _DIGIT_APOSTROPHE[pair], pair))
            i += 2
            continue
        if pair in _DIGRAPHS:
            units.append(_Unit("C", _DIGRAPHS[pair], pair))
            i += 2
            continue
        if ch in _VOWELS:
            j = i
            while j < len(word) and word[j].lower() in _VOWELS:
                j += 1
            units.append(_Unit("V", run=word[i:j].lower()))
            i = j
            continue
        if ch == "2":
            qaf = dialect in ("levantine", "egyptian")
            units.append(_Unit("C", "ق" if qaf else ("أ" if i == 0 else "ء"), "2"))
            i += 1
            continue
        ar = _single_consonant(ch, dialect)
        if ar:
            units.append(_Unit("C", ar, ch))
        i += 1
    return units


def _initial_vowel(run: str) -> str:
    if re.match(r"^(ee|ii|ei|ey|ie)", run):
        return "اي"
    if re.match(r"^(ou|oo|uu)", run):
        return "او"
    if run == "aa":
        return "آ"
    return "ا"


def _medial_vowel(run: str) -> str:
    if len(run) == 1:
        return ""
    if run == "aa":
        return "ا"
    if re.fullmatch(r"ou|oo|uu|ua|oa", run):
        return "و"
    if re.fullmatch(r"ee|ii|ei|ai|ie|ia|ae", run):
        return "ي"
    if run.startswith("a") and len(run) > 2:
        return "ا"
    return ""


def _final_vowel(run: str, prev: Optional[_Unit], word_length: int) -> str:
    last = run[-1]
    if last == "a":
        if len(run) >= 2 and run[0] in "ie":
            return "ية"
        prev_ar = prev.ar if prev is not None and prev.kind == "C" else ""
        if word_length >= 4 and prev_ar not in ("ن", "ه", ""):
            return "ة"
        return "ا"
    if last in "ou":
        return "و"
    return "ي"


def transliterate_word(word: str, dialect: str = "levantine") -> str:
    """Rule-based transliteration of a single Arabizi word (no dictionary)."""
    units = _to_units(word, dialect)
    n = len(units)
    out = ""
    participle = (
        n == 5 and units[0].kind == "C" and units[1].kind == "V" and units[1].run == "a"
        and units[2].kind == "C" and units[3].kind == "V" and units[3].run in ("e", "i") and units[4].kind == "C"
    )

    def at(k: int) -> Optional[_Unit]:
        return units[k] if 0 <= k < n else None

    for k, u in enumerate(units):
        is_first = k == 0
        is_last = k == n - 1
        if u.kind == "C":
            prev = at(k - 1)
            if prev is not None and prev.kind == "C" and prev.ar == u.ar:
                continue
            p2 = at(k - 2)
            if (is_last and u.src == "h" and k >= 2 and n >= 3 and prev is not None and prev.kind == "V"
                    and prev.run in ("a", "e") and p2 is not None and p2.kind == "C"):
                out += "ة"
                continue
            out += u.ar
            continue
        if is_first:
            out += _initial_vowel(u.run)
            continue
        if is_last:
            out += _final_vowel(u.run, at(k - 1), len(word))
            continue
        v = "ا" if (participle and k == 1) else _medial_vowel(u.run)
        nxt = at(k + 1)
        if not v and u.run in ("i", "u", "o") and k == n - 2 and nxt is not None and nxt.kind == "C" and nxt.src != "h":
            v = "ي" if u.run == "i" else "و"
        after = at(k + 2)
        p1, p2 = at(k - 1), at(k - 2)
        if (not v and u.run == "i" and k == n - 3 and k >= 2 and nxt is not None and nxt.kind == "C"
                and after is not None and after.kind == "V" and p1 is not None and p1.kind == "C"
                and p2 is not None and p2.kind == "C"):
            v = "ي"
        out += v
    return out


_ARTICLE = {"el", "al", "il", "l", "ll"}
_ATTACHING = {
    "w": "و", "wa": "و", "b": "ب", "bi": "ب", "f": "ف", "3al": "عال", "3a": "ع",
    "bel": "بال", "bil": "بال", "fel": "بال", "fil": "بال", "wel": "وال", "wil": "وال", "lal": "لل",
}
_AR_PREFIXES = [
    ("wel", "وال"), ("wil", "وال"), ("bel", "بال"), ("bil", "بال"), ("fel", "بال"), ("fil", "بال"),
    ("3al", "عال"), ("el", "ال"), ("al", "ال"), ("il", "ال"), ("l", "ال"),
    ("wa", "و"), ("w", "و"), ("bi", "ب"), ("b", "ب"), ("la", "ل"), ("fa", "ف"), ("f", "ف"),
]
_NUMBER_UNIT = re.compile(r"^[0-9]+(st|nd|rd|th|am|pm|k|m|h|s|x|g|gb|mb)$")


def _collapse(w: str, keep: int) -> str:
    return re.sub(r"([a-z])\1{2,}", lambda m: m.group(1) * keep, w)


def _convert_word(
    raw: str,
    dialect: str,
    keep_english: bool,
    lex: Dict[str, str],
    custom: Dict[str, str],
    keep_french: bool = True,
) -> Optional[str]:
    lower = raw.lower()
    if re.fullmatch(r"[0-9]+", lower):
        return None

    def lookup(w: str) -> Optional[str]:
        return custom.get(w) or lex.get(w)

    for cand in (lower, _collapse(lower, 2), _collapse(lower, 1)):
        hit = lookup(cand)
        if hit:
            return hit
    if _NUMBER_UNIT.match(lower):
        return None
    if keep_english and looks_english(lower):
        return None
    if keep_french and looks_french(lower):
        return None
    base = _collapse(lower, 2)
    for p, ar in _AR_PREFIXES:
        if base.startswith(p) and len(base) - len(p) >= 2:
            rest = lookup(base[len(p):])
            if rest:
                if ar.endswith("ال") and rest.startswith("ال"):
                    return ar[:-2] + rest
                return ar + rest
    return transliterate_word(_collapse(raw, 2), dialect)


_TO_AR_PUNCT = {"?": "؟", ",": "،", ";": "؛"}


def to_arabic(
    text: str,
    dialect: str = "levantine",
    keep_english: bool = True,
    keep_french: bool = True,
    arabic_punctuation: bool = True,
    words: Optional[Dict[str, str]] = None,
) -> str:
    """Convert Arabizi (Arabic chat alphabet) to Arabic script.

    >>> to_arabic("kifak, shou 3am ta3mel?")
    'كيفك، شو عم تعمل؟'
    """
    lex = _lexicon(dialect).to_arabic
    custom = {k.lower(): v for k, v in (words or {}).items()}
    tokens = _tokenize(text)
    out = ""
    last_was_arabic = False
    pending_prefix = ""
    pending_raw = ""
    i = 0
    while i < len(tokens):
        kind, value = tokens[i]
        if kind == "latin":
            lower = value.lower()
            nxt = tokens[i + 1] if i + 1 < len(tokens) else None
            after = tokens[i + 2] if i + 2 < len(tokens) else None
            joins = nxt is not None and nxt[0] == "space" and nxt[1] == " " and after is not None and after[0] == "latin"
            if joins and (lower in _ARTICLE or lower in _ATTACHING) and lower not in custom:
                pending_prefix += "ال" if lower in _ARTICLE else _ATTACHING[lower]
                pending_raw += value + nxt[1]
                i += 2
                continue
            ar = _convert_word(value, dialect, keep_english, lex, custom, keep_french)
            if ar is None:
                out += pending_raw + value
                last_was_arabic = False
            else:
                word = ar
                if pending_prefix.endswith("ال") and word.startswith("ال"):
                    word = word[2:]
                out += pending_prefix + word
                last_was_arabic = True
            pending_prefix = pending_raw = ""
            i += 1
            continue
        if pending_prefix:
            out += pending_prefix
            pending_prefix = pending_raw = ""
        if kind == "other" and arabic_punctuation and last_was_arabic and value in _TO_AR_PUNCT:
            out += _TO_AR_PUNCT[value]
            i += 1
            continue
        if kind == "arabic":
            last_was_arabic = True
        out += value
        i += 1
    return out + pending_prefix

# ---------------------------------------------------------------- arabic -> arabizi

_FATHA, _DAMMA, _KASRA, _SUKUN, _SHADDA = "َ", "ُ", "ِ", "ْ", "ّ"
_TANWEEN = {"ً": "an", "ٌ": "un", "ٍ": "in"}
_HARAKAT = {_FATHA: "a", _DAMMA: "u", _KASRA: "i"}
_LONG = set("اويىآ")


def _consonant(ch: str, dialect: str, style: str) -> Optional[str]:
    lev = dialect == "levantine"
    egy = dialect == "egyptian"
    gulf = dialect == "gulf"
    digits = style == "digits"
    table = {
        "ب": "b", "ت": "t", "ث": "th", "ج": "g" if egy else "j", "ح": "7" if digits else "h",
        "خ": "5" if digits else "kh", "د": "d", "ذ": "z" if (lev or egy) else "dh", "ر": "r", "ز": "z",
        "س": "s", "ش": "sh", "ص": "9" if (digits and not lev and not egy) else "s", "ض": "d",
        "ط": "6" if (digits and not lev and not egy) else "t", "ظ": "z", "ع": "3",
        "غ": "3'" if (digits and gulf) else "gh", "ف": "f",
        "ق": "g" if gulf else ("q" if dialect == "msa" else ("2" if digits else "q")),
        "ك": "k", "ل": "l", "م": "m", "ن": "n", "ه": "h",
        "ء": "2" if digits else "'", "ؤ": "2" if digits else "'", "ئ": "2" if digits else "'",
    }
    return table.get(ch)


def _split_letters(word: str) -> List[List[str]]:
    letters: List[List[str]] = []
    for ch in word.replace("ـ", ""):
        if re.match("[ً-ْٰ]", ch):
            if letters:
                letters[-1][1] += ch
        else:
            letters.append([ch, ""])
    return letters


def _vowel_from(marks: str) -> str:
    for m in marks:
        if m in _TANWEEN:
            return _TANWEEN[m]
        if m in _HARAKAT:
            return _HARAKAT[m]
    return ""


def romanize_word(word: str, dialect: str = "levantine", style: str = "digits") -> str:
    """Rule-based romanization of a single Arabic word (no dictionary)."""
    lev = dialect == "levantine"
    letters = _split_letters(word)
    out = ""
    if len(letters) > 3 and letters[0][0] == "ا" and letters[1][0] == "ل":
        out += "el" if (lev or dialect == "egyptian") else "al"
        letters = letters[2:]
    n = len(letters)
    for i, (ch, marks) in enumerate(letters):
        prev = letters[i - 1] if i > 0 else None
        nxt = letters[i + 1] if i + 1 < n else None
        first = i == 0 and out == ""
        last = i == n - 1
        prev_mark = _vowel_from(prev[1]) if prev else ""
        prev_long = prev[0] in _LONG if prev else False
        if ch == "ا":
            if prev_mark != "a":
                out += "a"
        elif ch == "آ":
            out += "a" if first else ("2a" if style == "digits" else "'a")
        elif ch == "أ":
            if first:
                out += _vowel_from(marks) or "a"
                continue
            out += "2" if style == "digits" else "'"
        elif ch == "إ":
            if first:
                out += "e" if lev else "i"
                continue
            out += "2" if style == "digits" else "'"
        elif ch == "ى":
            out += "a"
        elif ch == "ة":
            out += "e" if lev else "a"
        elif ch in ("و", "ي"):
            as_cons = (first or prev_long or (nxt is not None and nxt[0] in ("ا", "ة"))
                       or _vowel_from(marks) != "" or _SHADDA in marks)
            own = "u" if ch == "و" else "i"
            if as_cons and prev_mark != own:
                out += "w" if ch == "و" else "y"
            elif prev_mark == own:
                pass
            elif ch == "و":
                out += ("o" if lev else "u") if last else ("ou" if lev else "u")
            else:
                out += ("e" if lev else "i") if last else "i"
        else:
            c = _consonant(ch, dialect, style)
            out += c if c is not None else ch
        if _SHADDA in marks:
            c = _consonant(ch, dialect, style)
            if c and len(c) == 1:
                out += c
            elif ch == "و":
                out += "w"
            elif ch == "ي":
                out += "y"
        if _SUKUN not in marks:
            out += _vowel_from(marks)
    return out


_AZ_PREFIXES = [("وال", "wel"), ("بال", "bel"), ("فال", "fel"), ("ال", "el"), ("و", "w"), ("ب", "b"), ("ل", "l"), ("ف", "f")]
_TO_LAT_PUNCT = {"؟": "?", "،": ",", "؛": ";"}


def _letters_style(s: str) -> str:
    for a, b in (("3'", "gh"), ("7'", "kh"), ("7", "h"), ("5", "kh"), ("9", "s"), ("6", "t"), ("2", "'")):
        s = s.replace(a, b)
    return s


def to_arabizi(
    text: str,
    dialect: str = "levantine",
    style: str = "digits",
    latin_punctuation: bool = True,
    words: Optional[Dict[str, str]] = None,
) -> str:
    """Convert Arabic script to Arabizi.

    >>> to_arabizi("كيفك، شو عم تعمل؟")
    'kifak, shou 3am ta3mel?'
    """
    lx = _lexicon(dialect)
    custom = {normalize_arabic_key(k): v for k, v in (words or {}).items()}

    def lookup(key: str) -> Optional[str]:
        if key in custom:
            return custom[key]
        hit = lx.to_arabizi.get(key)
        if hit is None:
            return None
        return _letters_style(hit) if style == "letters" else hit

    tokens = _tokenize(text)
    out = ""
    i = 0
    while i < len(tokens):
        kind, value = tokens[i]
        if kind == "arabic":
            matched = False
            for n in range(lx.max_phrase_words, 1, -1):
                words_: List[str] = []
                j = i
                while len(words_) < n and j < len(tokens):
                    if tokens[j][0] != "arabic":
                        break
                    words_.append(normalize_arabic_key(tokens[j][1]))
                    if len(words_) < n and not (j + 1 < len(tokens) and tokens[j + 1] == ("space", " ")):
                        break
                    j += 2
                if len(words_) == n:
                    hit = lookup(" ".join(words_))
                    if hit:
                        out += hit
                        i = j - 1
                        matched = True
                        break
            if matched:
                continue
            key = normalize_arabic_key(value)
            word = lookup(key)
            if word is None:
                for p, lat in _AZ_PREFIXES:
                    if key.startswith(p) and len(key) - len(p) >= 2:
                        rest = lookup(key[len(p):])
                        if rest:
                            word = lat + rest
                            break
            out += word if word is not None else romanize_word(value, dialect, style)
            i += 1
            continue
        if kind == "other":
            if latin_punctuation and value in _TO_LAT_PUNCT:
                out += _TO_LAT_PUNCT[value]
                i += 1
                continue
            code = ord(value)
            if 0x0660 <= code <= 0x0669:
                out += str(code - 0x0660)
                i += 1
                continue
            if 0x06F0 <= code <= 0x06F9:
                out += str(code - 0x06F0)
                i += 1
                continue
        out += value
        i += 1
    return out

# ---------------------------------------------------------------- detection

_ARABIZI_DIGIT = re.compile(r"[a-z][2356789]|[2356789][a-z]", re.I)


def arabizi_score(text: str) -> dict:
    """Score how much of a text is written in Arabizi.

    Returns {"score": 0..1, "words": int, "arabizi_words": [...]}.
    """
    lex = _lexicon("levantine").to_arabic
    found: List[str] = []
    words = 0
    for kind, value in _tokenize(text):
        w = value.lower()
        if kind != "latin" or re.fullmatch(r"[0-9]+", w) or (_NUMBER_UNIT.match(w) and w not in lex):
            continue
        words += 1
        if _ARABIZI_DIGIT.search(w) or (w in lex and not looks_english(w)):
            found.append(value)
    return {"score": len(found) / words if words else 0, "words": words, "arabizi_words": found}


def is_arabizi(text: str, threshold: float = 0.3) -> bool:
    """True when a text is likely Arabizi (at least 30% of its Latin words)."""
    r = arabizi_score(text)
    return bool(r["arabizi_words"]) and r["score"] >= threshold
