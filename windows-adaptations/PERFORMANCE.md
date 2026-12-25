# Performance

## Targets and current numbers

Windows 11, 3.17.0, measured with the packaged app.

| | Target | Now | Before |
| --- | --- | --- | --- |
| First start, ready to use | 5 s | 1.6–2.8 s | 32–48 s |
| Later start, ready to use | 2.5 s | 1.6–1.8 s | 4.1–4.6 s |
| Window visible | 0.5 s | 0.24 s | 0.5–1.8 s |
| Click until the chart is drawn, median over all pages | 250 ms | 95 ms | 167 ms |
| Click until the chart is drawn, slowest page, 95th percentile | 1000 ms | 480 ms | 1055 ms |

```powershell
node desktop_installer_bundle/scripts/verify_live.cjs startup latency
node desktop_installer_bundle/scripts/live/startup.cjs --against <old Horosa.exe>    # alternates both on this computer
```

Compare two builds only by alternating them on the same computer; numbers taken on different days differ by a third.

## What must never happen

- **A random draw is reused.** Dice, tarot, geomancy and the automatic mode of 五兆 are never cached or prefetched.
- **An old result after an update.** Every stored result carries the version of the service that computed it.
- **A redraw is skipped although the input changed.** Comparisons cover every property; `check-page-source.cjs` checks this for the split pages.
- **An error is swallowed.** An invalid option must return an error, not a chart with a default.
- **Content outside the window is missing.** Lists stay complete, because search, export and printing read them.
- **Prefetching disturbs a click.** Prefetch code catches its own errors and runs only when nothing else does.
- **"Today" is frozen.** Results that depend on the current date are not cached across days.

A change to a service has to leave all golden results identical (`windows-adaptations/golden`), with its switch on and off.

## Switches of the page

`localStorage['horosa.perf.<name>'] = '0'` turns one off.

| Name | What it does |
| --- | --- |
| `stepPrefetch` | computes the neighbouring dates in advance |
| `stepPrefetchArm` | starts that as soon as a step size is chosen |
| `stepPrefetchDepth` | how many steps in advance |
| `stepPrefetchFastFirst` | the first task starts at once instead of waiting for an idle moment |
| `stepPrefetchSkew` | looks further ahead in the direction of repeated clicks |
| `stepPrefetchPumpGap` | no pause after a task that was answered from a cache |
| `optionPrefetch` | computes the neighbouring values of recently used options |
| `speculativePrecompute` | computes while the birth form is still being filled in |
| `neighborPrefetch` | solar terms of the neighbouring years |
| `prewarmRequests` | each page names the requests it will need |
| `dataWarmTasks` | loads data for common pages after start |
| `idleWarmQueue` | the queue behind it |
| `cityDbIdlePreload` | loads the list of cities in advance |
| `techniqueResultCache` | keeps results of deterministic calculations |
| `kentangCache` | the same for the numerology services |
| `requestDedupe` | identical requests share one answer |
| `firstLoadParallel` | the history page loads its four parts at the same time |
| `freezeSubTabs` | hidden sub-tabs are not drawn |
| `subTabDeferMount` | sub-tabs are created when first opened |
| `chartSCU` | charts are redrawn only when their input changed |
| `guolaoMergedPaint` | 七政四余 draws chart and transits together |
| `planetariumRenderGating` | the planetarium draws only while something moves |
| `interactionMarks` | the measuring marks used by the latency check |

## Switches of the services

Environment variables; `0` turns one off.

| Name | What it does |
| --- | --- |
| `HOROSA_PY_EARLY_GATE` | answers as soon as the first screen's modules are loaded (the desktop app sets it) |
| `HOROSA_PY_TIERED_GATE`, `HOROSA_PY_CORE_GATE_GRACE_MS` | the shared source's own two-step start, used without the switch above |
| `HOROSA_CORE_LAZY` | mounts services without importing them |
| `HOROSA_ELECTIONSCAN_POSTGATE` | loads the date search after the app is ready |
| `HOROSA_KENTANG_MODULE_PREWARM` | loads heavy numerology modules after the app is ready |
| `HOROSA_XUANSHI_WARMUP`, `HOROSA_XUANSHI_LAZY_IMPORT` | history data: warmed after start, imported at first use |
| `HOROSA_JAVA_PREWARM`, `HOROSA_JAVA_PREWARM_PRE` | computes one chart in advance during the start of Java |
| `HOROSA_XML_VALIDATE` | `1` validates the configuration files again |
| `HOROSA_WEB_PYC_PRECOMPILE` | browser version: compiles Python files after the first start |

## Known limits

- A full chart near the poles takes about 8 s. Cutting the search for heliacal risings short loses correct results.
- `/chart` does not accept western charts before the year 1.
