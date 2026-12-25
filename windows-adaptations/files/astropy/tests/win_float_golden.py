"""Compares golden tables recorded with another math library.

Floats may differ in the last digits, and rows with equal orb may swap places; everything else has to be equal.
"""
import math

REL_TOL = 1e-9
ABS_TOL = 1e-4


def _is_number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def _same(actual, golden):
    if isinstance(golden, bool) or isinstance(actual, bool):
        return type(actual) is type(golden) and actual == golden
    if _is_number(golden) and _is_number(actual):
        if isinstance(golden, int) and isinstance(actual, int):
            return actual == golden
        if math.isnan(actual) or math.isnan(golden):
            return math.isnan(actual) and math.isnan(golden)
        return math.isclose(actual, golden, rel_tol=REL_TOL, abs_tol=ABS_TOL)
    if isinstance(golden, dict):
        if not isinstance(actual, dict) or set(actual) != set(golden):
            return False
        return all(_same(actual[key], golden[key]) for key in golden)
    if isinstance(golden, (list, tuple)):
        if not isinstance(actual, (list, tuple)) or len(actual) != len(golden):
            return False
        if all(_same(a, g) for a, g in zip(actual, golden)):
            return True
        free = list(range(len(actual)))
        for item in golden:
            hit = next((index for index in free if _same(actual[index], item)), None)
            if hit is None:
                return False
            free.remove(hit)
        return True
    return type(actual) is type(golden) and actual == golden


def first_difference(actual, golden, path=''):
    if _same(actual, golden):
        return None
    if isinstance(golden, dict) and isinstance(actual, dict):
        if set(actual) != set(golden):
            return '%s: keys differ (only actual %s / only golden %s)' % (
                path or '.', sorted(set(actual) - set(golden))[:6], sorted(set(golden) - set(actual))[:6])
        for key in golden:
            found = first_difference(actual[key], golden[key], '%s.%s' % (path, key))
            if found:
                return found
    if isinstance(golden, (list, tuple)) and isinstance(actual, (list, tuple)):
        if len(actual) != len(golden):
            return '%s: length %d != golden %d' % (path or '.', len(actual), len(golden))
        for index, (a, g) in enumerate(zip(actual, golden)):
            if not any(_same(other, g) for other in actual):
                return first_difference(a, g, '%s[%d]' % (path, index)) or '%s[%d]: no item matches golden %r' % (path, index, g)
        return '%s: items match one by one but not as a one-to-one pairing' % (path or '.')
    return '%s: actual %r != golden %r' % (path or '.', actual, golden)


def golden_equal(actual, golden):
    found = first_difference(actual, golden)
    if found:
        raise AssertionError('golden mismatch beyond float tolerance: ' + found)
    return True
