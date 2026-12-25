"""The one-pass translation gives exactly what replacing character by character gave. Imports stay inside the tests: they have side effects."""


def _mod():
    from websrv.kentang import kinastro_common
    return kinastro_common


def _legacy(text, repl):
    for old, new in repl.items():
        text = text.replace(old, new)
    return text


def test_invariants_that_make_translate_equivalent():
    m = _mod()
    repl = m.DISPLAY_REPLACEMENTS
    assert all(len(k) == 1 and len(v) == 1 for k, v in repl.items()), \
        "多字符映射会让 translate 与逐项 replace 不等价 —— 加多字符项必须先改 display_text 实现"
    chain = set(repl.values()) & set(repl.keys())
    identity = {k for k, v in repl.items() if k == v}
    assert chain <= identity, \
        f"链式替换出现(值又是键):{sorted(chain - identity)} —— 顺序敏感,translate 不再等价"
    assert m._DISPLAY_TRANS is not None


def test_exhaustive_singletons_and_pairs():
    m = _mod()
    repl = m.DISPLAY_REPLACEMENTS
    alphabet = sorted(set(repl.keys()) | set(repl.values()))
    for ch in alphabet:
        assert ch.translate(m._DISPLAY_TRANS) == _legacy(ch, repl)
    for a in alphabet:
        for b in alphabet:
            s = a + b
            assert s.translate(m._DISPLAY_TRANS) == _legacy(s, repl)


def test_mixed_realistic_strings():
    m = _mod()
    repl = m.DISPLAY_REPLACEMENTS
    samples = [
        "None", "祿存在命宮,體用雙全", "abc 逆行 123", "", "剋應:大凶,宜靜不宜動",
        "翌日雞鳴,馬到功成 None 後記", "廟旺利益顯達 · 紅鸞天喜",
    ]
    for s in samples:
        assert s.translate(m._DISPLAY_TRANS) == _legacy(s, repl)
