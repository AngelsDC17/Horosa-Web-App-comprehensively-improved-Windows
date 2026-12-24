"""The requests of the golden matrix. verify_golden.py sends them; after a change here the baseline has to be captured again."""

CHART_BODY = {
    "date": "2028/04/06", "time": "09:33:00", "zone": "+00:00",
    "lat": "41n26", "lon": "174w30", "gpsLat": -41.433333, "gpsLon": 174.5,
    "hsys": 1, "tradition": False, "predictive": True, "zodiacal": 0,
    "simpleAsp": False, "strongRecption": False, "virtualPointReceiveAsp": True,
    "southchart": False, "ad": 1, "name": "Horosa Golden Probe", "pos": "Wellington",
}

KIN_BODY = {
    "year": 2026, "month": 7, "day": 3, "hour": 14, "minute": 30, "sex": "男",
    "style": 3, "tn": 0, "tenching": 0, "rotation": "固定", "timeBasis": "direct",
    "after23NewDay": 0, "lateZiHourUseNextDay": 1, "enableGameTheory": False,
    "realSunTime": "", "jiedelta": "",
}


QIMEN_DATES = [
    ("base",        2026,  5, 15,  0, 12),
    ("jqgap-am",    2026,  2, 18, 10, 30),
    ("jqgap-pm",    2026,  2, 18, 23, 30),
    ("futou-eve",   2015,  1,  2, 22, 30),
    ("futou-lz",    2015,  1,  2, 23, 30),
    ("futou-next",  2015,  1,  3,  0, 30),
    ("maoshan-eve", 2026,  6, 20, 23, 38),
    ("maoshan-t0",  2026,  6, 21,  0, 30),
    ("maoshan-t1",  2026,  6, 21,  8,  0),
    ("maoshan-t2",  2026,  6, 22,  8,  0),
    ("chaoshen",    2026,  8, 20, 10,  0),
    ("lichun-pre",  2026,  2,  4,  4, 45),
    ("lichun-post", 2026,  2,  4,  4, 47),
    ("pre1900",     1899,  3,  5, 12,  0),
    ("ke-b0",       2026,  5, 15,  6,  0),
    ("ke-b9",       2026,  5, 15,  6,  9),
    ("ke-b10",      2026,  5, 15,  6, 10),
    ("ke-b59",      2026,  5, 15,  6, 59),
    ("bc12998",   -12998, 12, 29, 12,  0),
    ("bc1",           -1,  6, 15, 12,  0),
    ("ad1",            1,  6, 15, 12,  0),
    ("ad16798",    16798,  6, 15, 12,  0),
]

QIMEN_MODES = ["hour", "minute", "golden", "year", "overall"]
QIMEN_METHODS = ["chaibu", "zhirun", "maoshan", "wurun"]
QIMEN_SCHOOLS = ["转盘", "飞盘"]
QIMEN_FLAGS = [(1, 1), (1, 0), (0, 1), (0, 0)]

QIMEN_BAD_OPTIONS = [0, 5, "", None]


def _qimen_body(y, m, d, h, mi, mode, method, school, a23, lz):
    return dict(
        KIN_BODY,
        year=y, month=m, day=d, hour=h, minute=mi,
        qimenMode=mode, qijuMethod=method, school=school,
        after23NewDay=a23, lateZiHourUseNextDay=lz,
    )


def _qimen_cases(quick):
    out = []
    modes = QIMEN_MODES
    methods = QIMEN_METHODS
    schools = ["转盘"] if quick else QIMEN_SCHOOLS
    flags = [(1, 1)] if quick else QIMEN_FLAGS
    for (slug, y, m, d, h, mi) in QIMEN_DATES:
        for mode in modes:
            for method in methods:
                for school in schools:
                    for (a23, lz) in flags:
                        cid = "qimen.%s.%s.%s.%s.%d%d" % (
                            slug, mode, method,
                            "fei" if school == "飞盘" else "zhuan", a23, lz)
                        out.append({
                            "id": cid, "group": "qimen",
                            "mount": "/qimen", "subpath": "/pan", "method": "POST",
                            "body": _qimen_body(y, m, d, h, mi, mode, method, school, a23, lz),
                        })
    for (slug, y, m, d, h, mi) in QIMEN_DATES[:2]:
        for bad in QIMEN_BAD_OPTIONS:
            body = dict(KIN_BODY, year=y, month=m, day=d, hour=h, minute=mi,
                        qimenMode="hour", school="转盘")
            body.pop("qijuMethod", None)
            body["option"] = bad
            out.append({
                "id": "qimen.%s.badoption.%s" % (slug, "none" if bad is None else (bad if bad != "" else "empty")),
                "group": "qimen",
                "mount": "/qimen", "subpath": "/pan", "method": "POST", "body": body,
            })
    return out


ASTRO_DIR = {
    "dirLat": CHART_BODY["lat"], "dirLon": CHART_BODY["lon"], "dirZone": CHART_BODY["zone"],
    "asporb": -1,
}

ASTRO_VARIANTS = [
    ("base",        {}),
    ("sidereal",    {"zodiacal": 1}),
    ("sid-ayan1",   {"zodiacal": 1, "siderealAyanamsa": 1}),
    ("sid-ayan3",   {"zodiacal": 1, "siderealAyanamsa": 3}),
    ("south",       {"southchart": True}),
    ("hsys0",       {"hsys": 0}),
    ("hsys2",       {"hsys": 2}),
    ("hsys5",       {"hsys": 5}),
    ("tradition",   {"tradition": True}),
    ("simpleasp",   {"simpleAsp": True}),
    ("strongrec",   {"strongRecption": True}),
    ("novirtual",   {"virtualPointReceiveAsp": False}),
    ("terms-eg",    {"termsVariant": 1}),
    ("leobound",    {"leoBoundFirst": True}),
    ("trip-dor",    {"triplicity": 1}),
    ("orbscale",    {"orbScale": 0.5}),
    ("ancient",     {"date": "0100/03/15"}),
    ("north-hi",    {"lat": "69n39", "lon": "18e57", "gpsLat": 69.65, "gpsLon": 18.95}),
]

ASTRO_ENDPOINTS = [
    ("chart",       "",            "/",            {}),
    ("profection",  "/predict",    "/profection",  {"pdate": "2029/04/06", "datetime": "2029/04/06 09:33:00"}),
    ("solarreturn", "/predict",    "/solarreturn", {"datetime": "2029/04/06 09:33:00"}),
    ("lunarreturn", "/predict",    "/lunarreturn", {"datetime": "2029/04/06 09:33:00"}),
    ("solararc",    "/predict",    "/solararc",    {"datetime": "2029/04/06 09:33:00"}),
    ("pd",          "/predict",    "/pd",          {"datetime": "2029/04/06 09:33:00"}),
    ("dist",        "/predict",    "/dist",        {"datetime": "2029/04/06 09:33:00"}),
    ("agepoint",    "/predict",    "/agepoint",    {"datetime": "2029/04/06 09:33:00"}),
    ("zr",          "/predict",    "/zr",          {"datetime": "2029/04/06 09:33:00"}),
    ("india",       "/india",      "/chart",       {"indiaHsys": 0}),
    ("midpoint",    "/germany",    "/midpoint",    {}),
    ("ephemeris",   "/astroextra", "/ephemeris",   {"days": 3}),
    ("qizhengkin",  "/qizhengkin", "/pan",         None),
]


def _astro_cases(quick):
    out = []
    variants = ASTRO_VARIANTS[:3] if quick else ASTRO_VARIANTS
    for (name, mount, subpath, extra) in ASTRO_ENDPOINTS:
        if extra is None:
            out.append({
                "id": "astro.%s.base" % name, "group": "astro",
                "mount": mount, "subpath": subpath, "method": "POST",
                "body": dict(KIN_BODY),
            })
            continue
        for (vslug, over) in variants:
            body = dict(CHART_BODY)
            body.update(ASTRO_DIR)
            body.update(extra)
            body.update(over)
            out.append({
                "id": "astro.%s.%s" % (name, vslug), "group": "astro",
                "mount": mount, "subpath": subpath, "method": "POST", "body": body,
            })
    return out


KENTANG_DATES = [
    ("d0", 2026,  7,  3, 14, 30),
    ("d1", 1984,  2,  4,  0,  5),
    ("d2", 2000, 12, 31, 23, 59),
]

KENTANG_SPECS = {
    "/taiyi": ("/pan", [
        ("base",   {}),
        ("style1", {"style": 1}),
        ("style2", {"style": 2}),
        ("tn1",    {"tn": 1}),
        ("sexf",   {"sex": "女"}),
        ("tench1", {"tenching": 1}),
        ("rotate", {"rotation": "旋转"}),
        ("game",   {"enableGameTheory": True}),
    ]),
    "/wangji": ("/pan", [
        ("base",   {}),
        ("hist",   {"historyYear": 1644}),
    ]),
    "/wuzhao":    ("/pan", [("base", {})]),
    "/taixuan":   ("/pan", [("base", {})]),
    "/jingjue":   ("/pan", [("seeded", {"seed": 20260720})]),
    "/shenyishu": ("/pan", [("base", {})]),
    "/shaozi":    ("/pan", [("base", {}), ("sexf", {"sex": "女"})]),
    "/tieban":    ("/pan", [("base", {}), ("sexf", {"sex": "女"})]),
    "/fendjing":  ("/pan", [("base", {})]),
    "/beiji":     ("/pan", [("base", {})]),
    "/nanji":     ("/pan", [("base", {})]),
    "/chunzi":    ("/pan", [("base", {})]),
    "/xianqin":   ("/pan", [("base", {})]),
    "/jinkou":    ("/pan", [("base", {}), ("a23", {"after23NewDay": 1})]),
    "/cetian":    ("/pan", [("base", {"zone": "+08:00", "lat": "26n04", "lon": "119e19", "gender": "男"})]),
}

KENTANG_EXCLUDED = {
    "/geomancy": "随机种子起盘,响应本就不该稳定",
    "/xuanshi": "GET/summary 无参数轴;玄学史载荷改动由 Ship 3b 专用用例覆盖",
    "/planetarium": "依赖当前时刻,不可作为逐字节黄金",
    "/qizhengelection": "探针为 ping 早退路径,不代表真实计算",
}


def _kentang_cases(quick):
    out = []
    dates = KENTANG_DATES[:1] if quick else KENTANG_DATES
    for mount, (subpath, axes) in sorted(KENTANG_SPECS.items()):
        for (dslug, y, m, d, h, mi) in dates:
            for (aslug, over) in axes:
                body = dict(KIN_BODY, year=y, month=m, day=d, hour=h, minute=mi)
                body.update(over)
                out.append({
                    "id": "kentang.%s.%s.%s" % (mount.strip("/"), dslug, aslug),
                    "group": "kentang",
                    "mount": mount, "subpath": subpath, "method": "POST", "body": body,
                })
    return out


def build_cases(quick=False, groups=None):
    cases = []
    want = set(groups) if groups else {"qimen", "astro", "kentang"}
    if "qimen" in want:
        cases.extend(_qimen_cases(quick))
    if "astro" in want:
        cases.extend(_astro_cases(quick))
    if "kentang" in want:
        cases.extend(_kentang_cases(quick))
    seen = set()
    for c in cases:
        if c["id"] in seen:
            raise AssertionError("duplicate case id: %s" % c["id"])
        seen.add(c["id"])
    return cases
