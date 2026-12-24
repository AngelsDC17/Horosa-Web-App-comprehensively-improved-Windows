# Windows changes to the shared product source

`local/workspace/Horosa-Web-…/` is the product source that every edition of 星阙 shares, plus the changes the Windows
edition needs. This folder holds those changes, so that they survive every update of the shared source:

- `BASE` — the version of the shared source that the product source is based on
- `patches/` — changes to shared files, one patch per file, at the file's own path
- `files/` — files that exist only in the Windows edition

The product source is always exactly *shared source + these changes*, byte for byte, and the release check verifies it.

```powershell
python windows-adaptations/overlay.py check             # is that still so?
python windows-adaptations/overlay.py save              # after editing the product source
python windows-adaptations/overlay.py update v3.18.0    # move to another version of the shared source
```

`update` merges the changes here into the new version and lists the files that need a decision by hand; settle those, then
run `save`. `save` also names every line of ours that is no longer in the product source — read that list, a lost line is
a lost feature. After an update run `node windows-adaptations/encl_parity.cjs <old> <new>` as well: it finds code that a
merge put inside the wrong function.

`HOROSA_SHARED_SOURCE` names the folder with a git clone of the shared source.

A new change needs a line in the table below (the release check looks for one) and, if it can be switched off, one in
[PERFORMANCE.md](PERFORMANCE.md).

## What is changed, and why

`*` stands for any name, `**` for any path.

| Change | Why | Files |
| --- | --- | --- |
| Building on Windows | The build steps are written for a POSIX shell. A small runner sets the same environment everywhere; the crypto library the build needs is included. flatlib comes from the source tree instead of pip. | `astrostudyui/package.json` `astrostudyui/scripts/umi-runner.js` `astrostudyui/scripts/loadCryptoDeps.js` `astrostudyui/scripts/vendor/**` `astrostudyui/scripts/write-build-info.js` `astropy/requirements.txt` |
| Windows wording | ⌘ becomes Ctrl, system names and fonts become the Windows ones while the page is built. Help texts name the Windows terminal, links lead to this repository. | `astrostudyui/.umirc.js` `astrostudyui/scripts/win*` `astrostudyui/src/components/aianalysis/ExternalAgentPanel.js` `astrostudyui/src/components/help/AIAnalysisHelpDoc.js` `astrostudyui/src/utils/horosaLinks.js` |
| English in narrow controls | The Windows shell has no hyphenation dictionary, so long words get soft hyphens. | `astrostudyui/src/utils/winEnglishHyphen.js` `astrostudyui/src/utils/scriptMode.js` |
| Desktop shell | Record backups go through the Electron bridge, the shell keeps the window size, incomplete imported charts no longer stop the page. | `astrostudyui/src/utils/shadowMirror.js` `astrostudyui/src/utils/windowSizePersistence.js` `astrostudyui/src/pages/index.js` |
| Start screen | The start screen stays the same from the first frame until the app is ready, and its animation no longer takes time from the page. | `astrostudyui/src/pages/document.ejs` `astrostudyui/src/components/common/BootRouteLoading.js` `astrostudyui/src/components/common/StartupGate.js` |
| Faster start of the services | Python answers as soon as the first screen's modules are loaded and warms up the rest afterwards. Java reads its configuration without schema validation and warms up in two parallel parts. Timer tasks and logs behave in a desktop app. | `astropy/websrv/webchartsrv.py` `astropy/websrv/kentang/registry.py` `astropy/astrostudy/xuanshi/__init__.py` `astrostudysrv/astrostudyboot/**` `astrostudysrv/boundless/src/main/**` |
| Classics library and history data | Databases open from any folder name, the data folder follows Windows conventions, the certificate store is loaded at the first download only. | `astropy/astrostudy/dianji/*` `astropy/astrostudy/xuanshi/db.py` |
| Prefetching the next step | Once a step size is chosen, the neighbouring dates and options are computed in advance, for every page that has a next step. Random draws are never prefetched. | `astrostudyui/src/utils/stepPrefetch.js` `astrostudyui/src/utils/stepPrefetchArm.js` `astrostudyui/src/utils/dataWarmTasks.js` `astrostudyui/src/utils/preciseCalcBridge.js` `astrostudyui/src/utils/techniqueChartFree.js` `astrostudyui/src/utils/perfFlags.js` `astrostudyui/src/models/**` `astrostudyui/src/components/direction/pdWarm.js` |
| Result caches | Caches keep what is used most and never keep errors; the random mode of 五兆 is not cached. | `astrostudyui/src/services/*` `astrostudyui/src/utils/kentangCache.js` `astrostudyui/src/utils/requestDedupe.js` `astrostudyui/src/utils/localRecordStore.js` `astrostudyui/src/utils/localcharts.js` |
| Drawing less | Hidden sub-tabs are not drawn, charts and long tables are redrawn only when their own input changed, list items keep stable keys, and every page reports when it is drawn. Some large pages are split into parts for this. | `astrostudyui/src/components/*/*.js` `astrostudyui/src/components/*/main/*.js` `astrostudyui/src/components/astro/india*/*.js` `astrostudyui/src/components/planetarium/babylon/*` |
| Font for PDF export | Chinese text in exported PDF files. | `astrostudyui/public/fonts/HorosaCJK-subset.otf` |
| Browser version | Starts and stops in Git Bash too, and ignores Java and Python settings of the computer. | `start_horosa_local.sh` `verify_horosa_local.sh` |
| Tests | Tests of the changes above. Shared tests that assume another system, repository layout, code page, timer or math library compare the same facts in a way that also holds on Windows. | `astrostudyui/src/**/__tests__/**` `astropy/tests/*` `astrostudysrv/boundless/src/test/**` |
