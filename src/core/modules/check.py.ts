// The Python partner of check.ts. It is also in the download.
export const pyHelper = String.raw`"""Checks for the Python lessons. Run it yourself with: echo submit | python3 main.py"""
import contextlib
import io
import math
import sys


def _tidy(value):
    return ' '.join(str(value).replace('|', '/').split())


def check(name, ok, got, advice):
    print(f"@check|{name}|{1 if ok else 0}|{_tidy(got) or 'nothing'}|{advice}")


def same(a, b, by=0.01):
    """True if two answers match. Numbers may differ slightly."""
    if isinstance(a, bool) or isinstance(b, bool) or a is None or b is None:
        return a is b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return math.isclose(a, b, abs_tol=by)
    if isinstance(a, (list, tuple)) and isinstance(b, (list, tuple)):
        return len(a) == len(b) and all(same(x, y, by) for x, y in zip(a, b))
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(same(a[k], b[k], by) for k in a)
    return a == b


def expect(name, got, want, advice, unit=''):
    check(name, same(got, want), f'{got}{unit}, expected {want}{unit}', advice)


def row(*values):
    print('@row|' + '|'.join(str(float(v)) for v in values))


def say(words):
    print('@say|' + _tidy(words))


def axes(x, y):
    print(f'@axes|{_tidy(x)}|{_tidy(y)}')


def submitting():
    return sys.stdin.readline().strip() == 'submit'


def attempt(work):
    """Runs work and returns its answer, or the error as text so other checks still run."""
    try:
        return work()
    except Exception as e:
        return f'{type(e).__name__}: {e}'


def printed(work):
    """Runs work and returns what it printed."""
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        work()
    return out.getvalue()


def load(file, **given):
    """Runs your file with the given variables already set. Returns everything it defined."""
    with open(file) as f:
        code = compile(f.read(), file, 'exec')
    space = {'__name__': 'lesson', **given}
    exec(code, space)
    return space
`
