"""Command line: python -m arabizi "kifak, shou 3am ta3mel?" """
import argparse
import re
import sys
from typing import Optional, Sequence

from . import to_arabic, to_arabizi


def main(argv: Optional[Sequence[str]] = None) -> int:
    p = argparse.ArgumentParser(prog="arabizi", description="Convert Arabizi to Arabic, or Arabic to Arabizi (direction is detected).")
    p.add_argument("text", nargs="*", help="text to convert (reads stdin when empty)")
    p.add_argument("-d", "--dialect", default="levantine", choices=["levantine", "gulf", "egyptian", "msa"])
    p.add_argument("-r", "--reverse", action="store_true", help="force Arabic -> Arabizi")
    p.add_argument("-a", "--arabic", action="store_true", help="force Arabizi -> Arabic")
    p.add_argument("--letters", action="store_true", help="Arabizi output with letters instead of digits")
    args = p.parse_args(argv)
    text = " ".join(args.text) or sys.stdin.read()
    if args.reverse:
        to_az = True
    elif args.arabic:
        to_az = False
    else:
        to_az = len(re.findall("[؀-ۿ]", text)) > len(re.findall("[A-Za-z]", text))
    if to_az:
        out = to_arabizi(text, dialect=args.dialect, style="letters" if args.letters else "digits")
    else:
        out = to_arabic(text, dialect=args.dialect)
    print(out.rstrip("\n"))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
