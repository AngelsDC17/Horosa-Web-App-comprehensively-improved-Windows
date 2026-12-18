// 英文界面(显示层 UI_EN 档):与简繁同一套引擎 —— 只改看到的字、原文逐节点记住、切回逐字复原;
// 繁体 ↔ 英文都从简体原文转(不在转换结果上再转);检索口径英文档与简体档相同;古籍原文 / 逐字出图保持原文。
import {
	SCRIPT_HANS, SCRIPT_HANT, UI_EN, SCRIPT_LS_KEY, CLASSIC_SCOPE_CLASS, I18N_SCOPE_ATTR, LATIN_FONT_ATTR,
	applyScriptMode, setScriptMode, currentScriptMode, getStoredScriptMode, normalizeScriptMode, readOriginalText,
	isHantActive, scriptMatchKey, matchesUserQuery, scriptWordAttrs, toDisplayScript, bootScriptMode,
	__resetScriptModeForTest, __setConverterForTest, __setEnConverterForTest, __setEnConverterLoaderForTest,
	__setEnHelpLoaderForTest, scriptNodeOffset, scriptOriginalNodeText,
} from '../scriptMode';
import { toEn, enMisses, resetEnMisses, setHelpTable } from '../scriptConvert/enConverter';

const HANT = { '设': '設', '置': '置', '显': '顯', '示': '示', '关': '關', '于': '於', '帮': '幫', '助': '助' };
const fakeHant = (s)=>`${s}`.split('').map((c)=>HANT[c] || c).join('');
const EN = { '设置': 'Settings', '显示': 'Display', '关于': 'About', '帮助': 'Help', '子': 'Zi', '确定': 'OK', '底部': 'The bottom ', '括注': ' (note)' };
const fakeEn = (s)=>{ const t = `${s}`; const m = t.match(/^(\s*)([\s\S]*?)(\s*)$/); return Object.prototype.hasOwnProperty.call(EN, m[2]) ? `${m[1]}${EN[m[2]]}${m[3]}` : t; };
const flush = ()=>new Promise((r)=>setTimeout(r, 0));

beforeEach(()=>{
	__resetScriptModeForTest();
	__setConverterForTest(fakeHant, (s)=>s);
	__setEnConverterForTest(fakeEn);
	try{ window.localStorage.clear(); }catch(e){ /* noop */ }
	document.body.innerHTML = '';
});
afterAll(()=>{
	__resetScriptModeForTest();
	__setEnConverterForTest(null);
	__setEnConverterLoaderForTest(null);
	__setEnHelpLoaderForTest(null);
});

describe('英文档:换字与复原', ()=>{
	it('文字节点与显示属性按对照换英文,对照外的保持原文;切回简体逐字复原;lang = en', async ()=>{
		document.body.innerHTML = '<div id="a" title="帮助"><span id="s">设置</span><span id="u">未收录</span></div>';
		await applyScriptMode(UI_EN);
		expect(currentScriptMode()).toBe(UI_EN);
		expect(document.getElementById('s').textContent).toBe('Settings');
		expect(document.getElementById('u').textContent).toBe('未收录');
		expect(document.getElementById('a').getAttribute('title')).toBe('Help');
		expect(document.documentElement.getAttribute('lang')).toBe('en');
		await applyScriptMode(SCRIPT_HANS);
		expect(document.getElementById('s').textContent).toBe('设置');
		expect(document.getElementById('a').getAttribute('title')).toBe('帮助');
		expect(document.documentElement.hasAttribute('lang')).toBe(false);
	});

	it('上一段以标点收尾、下一段接着说:英文标点后空一格;后面只是数字 / 时刻的不补', async ()=>{
		__setEnConverterForTest((s)=>({ '写成一句话:': 'Put in one sentence:', '如果': 'if', '成立吗?': 'does it hold?', '时刻:': 'Time:' }[s] || s));
		document.body.innerHTML = '<p id="a">写成一句话:<b>如果</b></p><p id="b">成立吗?<b>如果</b></p><p id="c">时刻:<b>08:30</b></p>';
		await applyScriptMode(UI_EN);
		expect(document.getElementById('a').textContent).toBe('Put in one sentence: if');
		expect(document.getElementById('b').textContent).toBe('does it hold? if');
		expect(document.getElementById('c').textContent).toBe('Time:08:30');
	});

	it('一句被加粗切成几个节点:英文接缝补空格;原文带空白 / 邻居是标点或图标的不补', async ()=>{
		document.body.innerHTML = '<p id="a">设置<b>显示</b>关于</p><p id="b">设置 <b>显示</b></p><p id="c">设置<b>，</b><i></i>帮助</p>';
		await applyScriptMode(UI_EN);
		expect(document.getElementById('a').textContent).toBe('Settings Display About');
		expect(document.getElementById('b').textContent).toBe('Settings Display');
		expect(document.getElementById('c').textContent).toBe('Settings，Help');
		document.body.insertAdjacentHTML('beforeend', '<p id="d"><b>显示</b>12</p><div id="e"><div>设置</div>帮助</div>');
		await flush();
		expect(document.getElementById('d').textContent).toBe('Display 12');
		expect(document.getElementById('e').textContent).toBe('SettingsHelp');   // 块级元素之间本来就分行,不补
		// 译文自带的接缝空格:邻居是标点 / 开括号 / 没有邻居时去掉;邻居是字时留着
		document.body.insertAdjacentHTML('beforeend', '<p id="f">底部<b>：</b></p><p id="g">底部</p><p id="h">底部<b>显示</b></p><p id="i">（<b>括注</b></p><p id="j"><b>显示</b>括注</p>');
		await flush();
		expect(document.getElementById('f').textContent).toBe('The bottom：');
		expect(document.getElementById('g').textContent).toBe('The bottom');
		expect(document.getElementById('h').textContent).toBe('The bottom Display');
		expect(document.getElementById('i').textContent).toBe('（(note)');
		expect(document.getElementById('j').textContent).toBe('Display (note)');
		await applyScriptMode(SCRIPT_HANS);
		expect(document.getElementById('a').textContent).toBe('设置显示关于');
	});

	it('之后新渲染的文字跟着换', async ()=>{
		document.body.innerHTML = '<div id="a"></div>';
		await applyScriptMode(UI_EN);
		const span = document.createElement('span');
		span.textContent = '关于';
		document.getElementById('a').appendChild(span);
		await flush();
		expect(span.textContent).toBe('About');
	});

	it('繁体 ↔ 英文:都从简体原文转,切回简体逐字复原', async ()=>{
		document.body.innerHTML = '<span id="s">设置</span><span id="d">显示</span>';
		await applyScriptMode(SCRIPT_HANT);
		expect(document.getElementById('s').textContent).toBe('設置');
		await applyScriptMode(UI_EN);
		expect(document.getElementById('s').textContent).toBe('Settings');   // 不是对「設置」再查对照
		expect(document.getElementById('d').textContent).toBe('Display');
		expect(document.documentElement.getAttribute('lang')).toBe('en');
		await applyScriptMode(SCRIPT_HANT);
		expect(document.getElementById('s').textContent).toBe('設置');
		await applyScriptMode(SCRIPT_HANS);
		expect(document.getElementById('s').textContent).toBe('设置');
		expect(document.getElementById('d').textContent).toBe('显示');
	});

	it('古籍原文区与逐字出图的字保持原文(英文没法逐字对)', async ()=>{
		const attrs = scriptWordAttrs('子时', 0);
		document.body.innerHTML = `<div class="${CLASSIC_SCOPE_CLASS}"><span id="c">设置</span></div>`
			+ `<span id="w" data-hant-word="${attrs['data-hant-word']}" data-hant-idx="0">子</span><span id="x">子</span>`;
		await applyScriptMode(UI_EN);
		expect(document.getElementById('c').textContent).toBe('设置');
		expect(document.getElementById('w').textContent).toBe('子');
		expect(document.getElementById('x').textContent).toBe('Zi');
	});

	it('从页面读字做判断(readOriginalText)读到的是中文原文', async ()=>{
		document.body.innerHTML = '<div id="a"><span>设置</span></div>';
		await applyScriptMode(UI_EN);
		const root = document.getElementById('a');
		expect(root.textContent).toBe('Settings');
		expect(readOriginalText(root, (r)=>r.textContent)).toBe('设置');
		expect(root.textContent).toBe('Settings');
	});

	it('原生界面文字(toDisplayScript)跟当前档', async ()=>{
		await applyScriptMode(UI_EN);
		expect(toDisplayScript('设置')).toBe('Settings');
		await applyScriptMode(SCRIPT_HANT);
		expect(toDisplayScript('设置')).toBe('設置');
	});
});

describe('从英文换回:表格重新量高', ()=>{
	it('离开英文时标记加过、量完即撤;简繁互换不加', async ()=>{
		const seen = [];
		const mo = new MutationObserver((l)=>l.forEach((m)=>seen.push(m.attributeName)));
		mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-horosa-relayout'] });
		await applyScriptMode(SCRIPT_HANT);
		await applyScriptMode(SCRIPT_HANS);
		await new Promise((r)=>setTimeout(r, 0));
		expect(seen).toEqual([]);
		await applyScriptMode(UI_EN);
		await applyScriptMode(SCRIPT_HANS);
		await new Promise((r)=>setTimeout(r, 0));
		expect(seen.length).toBeGreaterThan(0);
		expect(document.documentElement.hasAttribute('data-horosa-relayout')).toBe(false);
		mo.disconnect();
	});
});

describe('英文档:检索口径与简体档相同', ()=>{
	it('不当作繁体:不做简繁归一', async ()=>{
		await applyScriptMode(UI_EN);
		expect(isHantActive()).toBe(false);
		expect(scriptMatchKey('設置')).toBe('設置');
		expect(matchesUserQuery('设置', '設置')).toBe(false);
		expect(matchesUserQuery('设置面板', '设置')).toBe(true);
	});
});

describe('存储与开机回放', ()=>{
	it('设成英文写进同一个存储键;不认识的值回简体', async ()=>{
		const r = await setScriptMode(UI_EN);
		expect(r).toEqual({ mode: UI_EN, persisted: true });
		expect(window.localStorage.getItem(SCRIPT_LS_KEY)).toBe(UI_EN);
		expect(getStoredScriptMode()).toBe(UI_EN);
		expect(normalizeScriptMode('fr')).toBe(SCRIPT_HANS);
	});

	it('开机回放英文档:按需加载对照后整页换字', async ()=>{
		__setEnConverterForTest(null);
		__setEnConverterLoaderForTest(()=>Promise.resolve({ toEn: fakeEn }));
		window.localStorage.setItem(SCRIPT_LS_KEY, UI_EN);
		document.body.innerHTML = '<span id="s">设置</span>';
		bootScriptMode();
		await flush(); await flush();
		expect(currentScriptMode()).toBe(UI_EN);
		expect(document.getElementById('s').textContent).toBe('Settings');
	});

	it('帮助手册对照迟迟不到:先换字,不一直挡着;到了之后页面再过一遍,手册里的字换上', async ()=>{
		let help = {};
		let release;
		__setEnConverterForTest(null);
		__setEnConverterLoaderForTest(()=>Promise.resolve({
			toEn: (s)=>{ const t = `${s}`.trim(); return Object.prototype.hasOwnProperty.call(help, t) ? help[t] : fakeEn(s); },
			setHelpTable: (t)=>{ help = t || {}; },
		}));
		__setEnHelpLoaderForTest(()=>new Promise((r)=>{ release = r; }));
		document.body.innerHTML = '<span id="a">设置</span><p id="h">手册里的一句说明</p>';
		await setScriptMode(UI_EN);
		expect(currentScriptMode()).toBe(UI_EN);
		expect(document.getElementById('a').textContent).toBe('Settings');
		expect(document.getElementById('h').textContent).toBe('手册里的一句说明');
		release({ default: { 手册里的一句说明: 'One line of the manual' } });
		await flush(); await flush();
		expect(document.getElementById('h').textContent).toBe('One line of the manual');
		await setScriptMode(SCRIPT_HANS);
		expect(document.getElementById('h').textContent).toBe('手册里的一句说明');
	});

	it('帮助手册对照到了才换字:同一段字第一次切英文和以后切,译文一样', async ()=>{
		let help = {};
		__setEnConverterForTest(null);
		__setEnConverterLoaderForTest(()=>Promise.resolve({
			toEn: (s)=>{ const t = `${s}`.trim(); return Object.prototype.hasOwnProperty.call(help, t) ? help[t] : (t === '朔 · 新月' ? 'New Moon · New Moon' : s); },
			setHelpTable: (t)=>{ help = t || {}; },
		}));
		__setEnHelpLoaderForTest(()=>new Promise((r)=>setTimeout(()=>r({ default: { '朔 · 新月': 'New Moon' } }), 60)));
		document.body.innerHTML = '<span id="a">朔 · 新月</span>';
		await setScriptMode(UI_EN);
		const first = document.getElementById('a').textContent;
		await setScriptMode(SCRIPT_HANS);
		await setScriptMode(UI_EN);
		expect(first).toBe('New Moon');
		expect(document.getElementById('a').textContent).toBe(first);
	});

	it('对照加载失败:留在简体,不写存储', async ()=>{
		__setEnConverterForTest(null);
		__setEnConverterLoaderForTest(()=>Promise.reject(new Error('boom')));
		const r = await setScriptMode(UI_EN);
		expect(r.mode).toBe(SCRIPT_HANS);
		expect(window.localStorage.getItem(SCRIPT_LS_KEY)).toBe(SCRIPT_HANS);
	});
});

describe('对照器 toEn', ()=>{
	beforeEach(()=>resetEnMisses());
	it('整段对照、保留首尾空白、无中文原样', ()=>{
		expect(toEn('设置')).toBe('Settings');
		expect(toEn('  设置 ')).toBe('  Settings ');
		expect(toEn('Placidus')).toBe('Placidus');
		expect(toEn('')).toBe('');
	});
	it('模板:第 n 宫', ()=>{
		expect(toEn('第3宫')).toBe('House 3');
		expect(toEn('第 12 宫')).toBe('House 12');
	});
	it('逐段对照:全部段都有译文才换(全角标点换半角);有段对不上整段保持原文,只把那段记进清单', ()=>{
		expect(toEn('设置：帮助')).toBe('Settings: Help');
		expect(toEn('设置 / 某某未收录')).toBe('设置 / 某某未收录');
		expect(enMisses().map((m)=>m.text)).toContain('某某未收录');
		expect(enMisses().map((m)=>m.text)).not.toContain('设置 / 某某未收录');
		expect(toEn('是，我们先看命盘：太阳')).toBe('是，我们先看命盘：太阳');   // 长句不半中半英
	});
	it('半角标点原样:时刻 / 时区 / 千分位 / 日期不被拆开加空格', ()=>{
		expect(toEn('时区：+8:00')).toBe('Time Zone: +8:00');
		expect(toEn('时间 12:30:00')).toBe('Time 12:30:00');
		expect(toEn('时间 2026/12/11')).toBe('Time 2026/12/11');
		expect(toEn('时间 1,234')).toBe('Time 1,234');
	});
	it('带数字的常见句式走模板(时长 / 日期 / 度分 / 星座序号 / 小牌 / 主限星点 / 带号分数)', ()=>{
		expect(toEn('10年9个月')).toBe('10 yr 9 mo');
		expect(toEn('7年')).toBe('7 yr');
		expect(toEn('5宫头')).toBe('House 5 cusp');
		expect(toEn('1942年出生')).toBe('Born 1942');
		expect(toEn('1923年6月17日')).toBe('1923-06-17');
		expect(toEn('1908年5月30日—1975年1月31日')).toBe('1908-05-30 – 1975-01-31');
		expect(toEn('6月17日')).toBe('Jun 17');
		expect(toEn('13月1日')).toBe('13月1日');
		expect(toEn('二〇二六年冬月初四')).toBe('2026, 11th Month, Day 4');
		expect(toEn('正月初十')).toBe('1st Month, Day 10');
		expect(toEn('闰四月廿一')).toBe('Leap 4th Month, Day 21');
		expect(toEn('十二月三十')).toBe('12th Month, Day 30');
		expect(toEn('2026年冬月4日')).toBe('2026, 11th Month, Day 4');
		expect(toEn('农历11月4日')).toBe('Lunar 11th Month, Day 4');
		expect(toEn('农历13月4日')).toBe('农历13月4日');
		expect(toEn('2026年12月12日12时')).toBe('2026-12-12 12:00');
		expect(toEn('出生后8年1个月20天起运')).toBe('Luck starts 8\u00a0yr 1\u00a0mo 20\u00a0d after birth');
		expect(toEn('出生后起运')).toBe('出生后起运');
		expect(toEn('大雪后第6天')).toBe('Day 6 after Major Snow');
		expect(toEn('某某后第6天')).toBe('某某后第6天');
		expect(toEn('丙午年冬月初四午时')).toBe('Bing Wu Year, 11th Month, Day 4, Wu Hour');
		expect(toEn('甲子年闰四月十五')).toBe('Jia Zi Year, Leap 4th Month, Day 15');
		expect(toEn('二零二六年十一月四日')).toBe('2026-11-04');
		expect(toEn('二〇二六年二月三十一日')).toBe('二〇二六年二月三十一日');   // 不存在的日期不认
		expect(toEn('2026年4月31日')).toBe('2026年4月31日');
		expect(toEn('还有 3 项')).toBe('3 more');
		expect(toEn('12.5 岁')).toBe('age 12.5');
		expect(toEn('小限上升落本命第 3 宫')).toBe('Profected Ascendant in natal House 3');
		expect(toEn('权杖一')).toBe('Ace of Wands');
		expect(toEn('钱币三')).toBe('Three of Pentacles');
		expect(toEn('圣杯十')).toBe('Ten of Cups');
		expect(toEn('宝剑王后')).toBe('Queen of Swords');
		expect(toEn('未時')).toBe('Wei Hour');
		expect(toEn('癸未时')).toBe('Gui Wei Hour');
		expect(toEn('休整 Truce')).toBe('Truce');
		expect(toEn('火中火 Fire of Fire')).toBe('Fire of Fire');
		['保存与 AI', '拿原文问 AI', '选星盘 A', '入 Kakshya', '慢 L', '不含 Pluto', '未连接 Ollama'].forEach((t)=>expect(toEn(t)).not.toBe(t.split(' ').pop()));
		expect(toEn('入 Kakshya', 'indiachart')).toBe('Kakshya Ingress');
		expect(toEn('2月30日')).toBe('2月30日');
		expect(toEn('2026年腊月35日')).toBe('2026年腊月35日');
		expect(toEn('上午 25')).toBe('上午 25');
		expect(toEn('7爻')).toBe('7爻');
		expect(toEn('3爻')).toBe('Line 3');
		expect(toEn('公元前 500')).toBe('500 BCE');
		expect(toEn('公元 1200')).toBe('1200 CE');
		expect(toEn('公元前 221 年')).toBe('221 BCE');
		expect(toEn('(列前 20 个)')).toBe('(first 20 shown)');
		expect(toEn('完成', 'horary')).toBe('Perfection');
		expect(toEn('时空', 'horary')).toBe('Time & Place');
		expect(toEn('平', 'lilith')).toBe('Mean');
		// 「定局」按页分义:塔罗右栏是 Yes / No 结论页,别处是起局定局数
		expect(toEn('定局', 'tarot')).toBe('Verdict');
		expect(toEn('定局', 'fengshui')).toBe('Set Ju');
		expect(toEn('定局', 'cnyibu')).toBe('Set Ju');
		// 窄位专用分区:日历星期头用缩写、六壬三传小图的位置名用短词;别处仍是全称
		expect(toEn('周一', 'weekshort')).toBe('Mon');
		// 单字表头 / 取值只在挂了自己分区的那张表里译(别处单字「岁」常是年龄后缀、「中」另有所指)
		expect(toEn('岁', 'bazi')).not.toBe('Age');
		// 叠层分区:先查表头 / 缩写分区,查不到回到本页
		expect(toEn('射手', 'signabbr auxchart')).toBe('Sag');
		expect(toEn('射手', 'auxchart')).not.toBe('Sag');
		expect(toEn('累分 ', 'auxchart')).toBe('Score ');
		// 金口诀五动三动名整串一个文字节点:六亲名 + 动 + 逢空一起译
		expect(toEn('贼动 · 逢空', 'cnyibu')).toBe('Thief Moves · In Void');
		expect(toEn('父母动', 'cnyibu')).toBe('Parents Moving');
		expect(toEn('中传', 'chuanpos')).toBe('Middle');
		expect(toEn('中传', 'liureng')).toBe('Middle Transmission');
		expect(toEn('八卦类象')).toBe('Trigram Imagery');
		// 单字「女」:性别取值译 Female;七政 / 二十八宿页里是女宿,仍译 Nü
		expect(toEn('女', 'dunjia')).toBe('Female');
		expect(toEn('女', 'guolao')).toBe('Nü');
		// 有宿名下拉 / 宿名格的页(择日值宿、命 · 其他宿曜道、术数南极 / 蠢子数宿名)不挂:单字「女」宁可留中文也不误作性别
		['zeri', 'mingother', 'shusuan', 'calendar'].forEach((pg)=>expect(toEn('女', pg)).not.toBe('Female'));
		// 奇门盘宫格内的八神单字(蛇)不套页面分区的生肖义,保持原字
		expect(toEn('蛇', 'qmboard')).toBe('蛇');
		expect(toEn('蛇', 'dunjia')).toBe('Snake');
		// 格局速览连接字:♃被☉接纳 → ♃ received by ☉(句尾「接纳」出空);别处「接纳」照旧
		expect(toEn('被', 'aspat')).toBe('received by');
		expect(toEn('与', 'aspat')).toBe('&');
		expect(toEn('接纳', 'aspattail')).toBe('');
		expect(toEn('接纳')).toBe('Reception');
		// 星盘信息卡连接字按分区:映点 / 围攻 / 落界(英文语序由连接字表达,句尾动词出空或名词)
		expect(toEn('\u00a0被\u00a0', 'aspbes')).toBe('\u00a0besieged by\u00a0');
		expect(toEn('\u00a0与\u00a0', 'aspinfo')).toBe('\u00a0&\u00a0');
		// 黄历:冲煞 / 日禄 / 九宫方位列表(括号被切段,整串一次对照)/ 五黄入中
		expect(toEn('冲蛇', 'calendar')).toBe('Clash Snake');
		expect(toEn('午命互禄', 'calendar')).toBe('Wu-born: Mutual Lu');
		expect(toEn('癸命进禄', 'calendar')).toBe('Gui-born: Gaining Lu');
		expect(toEn('巳命互禄 丁,己命进禄', 'calendar')).toBe('Si-born: Mutual Lu; Ding/Ji-born: Gaining Lu');
		expect(toEn('坎(北)、离(南)、中宫', 'calendar')).toBe('Kan (N), Li (S), Center Palace');
		expect(toEn('离(南)（午）', 'calendar')).toBe('Li (S) (Wu)');
		expect(toEn('坎(北)、某某', 'calendar')).toBe('坎(北)、某某');   // 列表里混进认不出的词:整条不动
		// 宿度 / 太玄方州部家 / 农历日期带「日」/ 印占民用日
		expect(toEn('軫十五度')).toBe('Zhen 15°');
		expect(toEn('三方一州二部二家')).toBe('Region 3, Province 1, Department 2, Family 2');
		expect(toEn('二零二六年冬月初七日')).toBe('2026, 11th Month, Day 7');
		expect(toEn('民用日为星期二')).toBe('civil day is Tuesday');
		// 塔罗四要素 / 元素称谓 / 牌名 + 花色记号(牌名对不上不拼)
		expect(toEn('火+水=相制费力')).toBe('Fire+Water=Conflicting & Strained');
		expect(toEn('缺土=缺该性质')).toBe('No Earth = that quality is missing');
		expect(toEn('风中土')).toBe('Earth of Air');
		expect(toEn('宝剑侍从♠', 'tarot')).toBe('Page of Swords♠');
		expect(toEn('卦♠', 'tarot')).toBe('卦♠');
		// 只在指定分区里用的模板:同一个「火2」印占是火星、塔罗是火元素、别页不动
		expect(toEn('火2', 'indiachart')).toBe('Mars 2');
		expect(toEn('火2', 'tarot')).toBe('Fire 2');
		expect(toEn('火2', 'bazi')).toBe('火2');
		expect(toEn('金20.025×2', 'indiachart')).toBe('Venus 20.025 ×2');
		expect(toEn('7视', 'indiachart')).toBe('7th aspect');
		expect(toEn('变动1→偏固定', 'tarot')).toBe('Mutable 1 → leans Fixed');
		expect(toEn('日支亥时支丑虚拱禄位子', 'bazi')).toBe('Day Branch Hai and Hour Branch Chou enclose the empty Lu position Zi');
		expect(toEn('主算重阴厄', 'taiyi')).toBe('Host Count Double Yin Peril');
		expect(toEn('婁三度')).toBe('Lou 3°');
		// 多行原文(模板字面量里的说明段)按收拢空白后的整段对照,不退回逐段切词
		expect(toEn('贼摄，只有一摄。\n元首，即权威，对下行使权力。\n上克下为摄。父教子、君控臣、男对女，皆是上摄下，先辈认为这理所当然，因此元首格备受尊崇。\n我们不必在意陈旧伦理。', 'liureng')).toMatch(/^Zei\/She, with a single She\./);
		// 诗句 + 标签 + 多行注解拼成一个节点:整块对不上时逐行,注解按整段对照,诗句行留原文
		// 多行块整块对不上时逐行:每行都有着落才整块换(空行原样留),有一行对不上 → 整块原样(用户自己写的多行备注不半中半英)
		expect(toEn('太阳\n\n月亮\n\n火星')).toBe('Sun\n\nMoon\n\nMars');
		expect(toEn('荀注：\n贼摄，只有一摄。\n元首，即权威，对下行使权力。\n上克下为摄。父教子、君控臣、男对女，皆是上摄下，先辈认为这理所当然，因此元首格备受尊崇。\n我们不必在意陈旧伦理。', 'liureng')).toMatch(/^Xun's Note:\nZei\/She, with a single She\./);
		expect(toEn('我的备注第一行\n结论')).toBe('我的备注第一行\n结论');
		// 「标签： 一整段」:标签、取值各按整段对照
		expect(toEn('局义： 埋伏、收网、捕获。', 'liureng')).toBe('Ju Meaning: Ambush, closing the net, capture.');
		// 写法不合的中文数字不出「undefined°」;花色记号连串不递归
		expect(toEn('一二度')).toBe('一二度');
		expect(toEn('宝剑侍从♠♠', 'tarot')).toBe('宝剑侍从♠♠');
		// 六壬干支关系 / 三传连写;太乙内外宫击与提挟(繁体写法按简体再查);塔罗计数;易卜旺相
		expect(toEn('丑克癸', 'liureng')).toBe('Chou controls Gui');
		expect(toEn('三传丑→寅→卯尽入四课上神', 'liureng')).toBe("Three Transmissions Chou→Yin→Mao all among the Four Prognostications' upper spirits");
		expect(toEn('丑克癸', 'astrochart')).toBe('丑克癸');
		expect(toEn('始擊內宮擊', 'taiyi')).toBe('Shi Ji strikes Tai Yi from the inner palace');
		expect(toEn('客大將與客參將提太乙', 'taiyi')).toBe('Guest Great General and Guest Lieutenant flank Tai Yi');
		expect(toEn('陰遁六十二局', 'taiyi')).toBe('Yin Dun Ju 62');
		expect(toEn('7驚', 'taiyi')).toBe('7驚');
		expect(toEn('逆位0', 'tarot')).toBe('Reversed 0');
		expect(toEn('水死', 'cnyibu')).toBe('Water Dead');
		// 拆开显示的半句与拼串:三分主星人生三段、印占三对法投票、塔罗极性行、日子评分只在 rizscore 分区按得分译
		expect(toEn('前1/3生', 'direction')).toBe('First 1/3 of Life');
		expect(toEn('3 年（长1/中2/短0）', 'indiachart')).toBe('3 yrs (long 1 / medium 2 / short 0)');
		expect(toEn('极性：阳(火风) 3 · 阴(水土) 0 → ', 'tarot')).toBe('Polarity: yang (Fire/Air) 3 · yin (Water/Earth) 0 → ');
		expect(toEn('12分', 'rizscore')).toBe('12 pts');
		expect(toEn('37分', 'calendar')).toBe('37分');
		expect(toEn('\u00a0围攻\u00a0', 'aspattail')).toBe('\u00a0');   // 译成空:两侧空白只留一份
		expect(toEn('\u00a0成映点\u00a0', 'aspattail')).toBe('\u00a0antiscia\u00a0');
		expect(toEn('位于\u00a0', 'aspterm')).toBe('in\u00a0');
		expect(toEn('\u00a0界', 'aspterm')).toBe('\u00a0bounds');
		// 数值短语与印占判据条件句(可带「或」开头;星名首字母照旧大写)
		expect(toEn('误差0.597')).toBe('orb 0.597');
		expect(toEn('通过-60相位')).toBe('via -60° aspect');
		expect(toEn('平行星体3')).toBe('Parallel group 3');
		expect(toEn('落3宫')).toBe('in House 3');
		expect(toEn('12 项')).toBe('12 items');
		expect(toEn('或5宫主在9宫')).toBe('or lord of H5 in H9');
		expect(toEn('2宫主与4宫主同座')).toBe('Lords of H2 and H4 in the same sign');
		expect(toEn('或金星在角宫')).toBe('or Venus in a kendra');
		expect(toEn('第2宫主水星位于第4宫')).toBe('Lord of H2 (Mercury) in H4');
		expect(toEn('太阳与火星星座交换')).toBe('Sun and Mars exchange signs');
		// 八字五行三维小签、运限条十神缩写与小运竖字;印占矩阵缩写按分区;性别「女」在宿名页不译成 Female
		expect(toEn('得令(旺)')).toBe('In Season (Prosperous)');
		expect(toEn('失令(囚)')).toBe('Out of Season (Confined)');
		expect(toEn('得地(1根)')).toBe('Rooted (1 root)');
		expect(toEn('得势(2透)')).toBe('Supported (2 exposed)');
		expect(toEn('不得地')).toBe('Not Rooted');
		expect(toEn('官', 'bzrel')).toBe('DO');
		expect(toEn('杀', 'bzrel')).toBe('7K');
		expect(toEn('运', 'bzsmall')).toBe('Luck');
		expect(toEn('金', 'bavsign')).toBe('Ta');
		expect(toEn('金', 'bavplanet')).toBe('Ve');
		expect(toEn('摩羯', 'signabbr')).toBe('Cap');
		expect(toEn('田宅', 'guolao')).toBe('Property');
		expect(toEn('男', 'bazi')).toBe('Male');
		expect(toEn('女', 'bazi')).toBe('Female');
		expect(toEn('女', 'guolao')).not.toBe('Female');
		// 宿名单字挂宿名分区(盘面宿环 / 罗盘读数 / 值年星宿),页上的「性别 女」「生肖 牛」译名不会吃到它
		expect(toEn('女', 'xiu astrochart')).toBe('Nü');
		expect(toEn('牛', 'xiu cntradition')).toBe('Niu');
		expect(toEn('女', 'xiu fengshui')).toBe('Nü');
		// 印占:八分力分区矩阵表头行里的曜名行标挂曜名分区(不随表头星座分区读成 Ta)
		expect(toEn('金', 'bavplanet indiachart')).toBe('Ve');
		expect(toEn('金', 'bavsign indiachart')).toBe('Ta');
		// 窄位专属分区:黄历日格宜忌标记 / 黄黑道圆点 / 乌兔星,经纬度单位,推运相位表单字星名与相位
		expect(toEn('宜', 'hlmark')).toBe('Do');
		expect(toEn('忌', 'hlmark')).toBe('Avoid');
		expect(toEn('黄', 'hldao calendar')).toBe('Y');
		expect(toEn('黄道', 'hldao calendar')).toBe('Yellow Path');
		expect(toEn('太阴', 'hlwutu calendar')).toBe('Moon');
		expect(toEn('分', 'geounit')).toBe('′');
		expect(toEn('日', 'astropt')).toBe('Sun');
		expect(toEn('合', 'astropt')).toBe('Conjunction');
		expect(toEn('六合', 'astropt')).toBe('Sextile');
		expect(toEn('北交', 'astropt')).toBe('North Node');
		// 八卦宫名、整串星期、历法页值日(「平日」只在历法两页读作值日)
		expect(toEn('坎宫')).toBe('Kan Palace');
		expect(toEn('星期一')).toBe('Monday');
		expect(toEn('壬戌日')).toBe('Ren Xu Day');
		expect(toEn('丙午年')).toBe('Bing Wu Year');
		expect(toEn('属马')).toBe('Year of the Horse');
		expect(toEn('开日', 'calendar')).toBe('Open Day');
		expect(toEn('平日', 'bazi')).not.toBe('Balance Day');
		expect(toEn('出生前7.7年-2.3岁')).toBe('7.7 yr before birth – age 2.3');
		expect(toEn('2年4月')).toBe('2 yr 4 mo');
		expect(toEn('2026年11月')).not.toBe('2026 yr 11 mo');
		expect(toEn('段', 'indiachart')).toBe('periods');
		expect(toEn('（回归）', 'oob')).toBe('(returning)');                 // 中文一侧译出来就是这个英文
		expect(toEn('某某某 Dominion')).toBe('Dominion');          // 中文一侧没有译文
		expect(toEn('宫制 Placidus')).toBe('House System Placidus');   // 中文是标签、英文是值:照常逐段
		expect(toEn('-2度56分')).toBe('-2°56′');
		expect(toEn('4.4岁-14.4岁')).toBe('age 4.4–14.4');
		expect(toEn('双子1')).toBe('Gemini 1');
		expect(toEn('权杖2')).toBe('Two of Wands');
		expect(toEn('下午9')).toBe('9 PM');
		expect(toEn('6爻')).toBe('Line 6');
		expect(toEn('第27旬')).toBe('Decan 27');
		expect(toEn('★土右120°')).toBe('★Saturn dexter 120°');
		expect(toEn('福点左90°')).toBe('Fortune sinister 90°');
		expect(toEn('偏左30°')).toBe('偏左30°');
		expect(toEn('自由光+5')).toBe('Free of the beams +5');
		// 同字两义按页取:七政的月限是行限,占星行星卡里的是月相;印占的危宿是九宿之一,别处是二十八宿
		expect(toEn('月限', 'guolao')).toBe('Monthly Limit');
		expect(toEn('月限', 'astrochart')).toBe('Moon phase');
		expect(toEn('大格', 'liureng')).toBe('Major Patterns');
		expect(toEn('大格', 'dunjia')).toBe('Da Ge');
		expect(toEn('上元', 'dunjia')).toBe('Upper Epoch');
		expect(toEn('上元', 'fengshui')).toBe('Upper Era');
		expect(toEn('独星', 'babylon auxchart')).toBe('Single Star');
		expect(toEn('贵人临门：子', 'liureng')).toBe('Gui Ren at the door: Zi');
		expect(toEn('命宫', 'ringpalace guolao')).toBe('Life');
		expect(toEn('危宿吉', 'calendar')).toBe('Wei Mansion (Favorable)');
		expect(toEn('2–12 岁', 'guolao')).toBe('Ages 2–12');
		expect(toEn('年长:365.25 日/年(全大运族统一取用)', 'indiachart')).toContain('365.25 days/yr');
		expect(toEn('Alcabitus', 'astrochart')).toBe('Alcabitius');
		expect(toEn('设置。显示')).toBe('Settings. Display');
	});

	it('纪年「2026 年」按公历年、不套「n 年」(年数);中文序数宫只认一到十二', ()=>{
		expect(toEn('2026 年')).toBe('2026');
		expect(toEn('第十二宫')).toBe('House 12');
		expect(toEn('第十宫')).toBe('House 10');
		expect(toEn('第一二宫')).toBe('第一二宫');
		expect(toEn('第十十宫')).toBe('第十十宫');
	});
	it('未翻译清单:长文只按开头记一条(流式增长的串不会各占一条)', ()=>{
		const base = '这是一段很长的回答'.repeat(20);
		toEn(base); toEn(`${base}继续`); toEn(`${base}继续写`);
		const long = enMisses().filter((m)=>m.text.endsWith('…(长文)'));
		expect(long.length).toBe(1);
		expect(long[0].count).toBe(3);
	});
	it('帮助手册里单独成节点的连接字(和 / 与 / 或)只在手册里译', ()=>{
		expect(toEn('和', undefined, true)).toBe('and');
		expect(toEn('或', 'astrochart', true)).toBe('or');
		expect(toEn('和')).toBe('和');
	});

	it('单独成节点的中文标点换英文标点', ()=>{
		expect(toEn('。')).toBe('. ');
		expect(toEn('：')).toBe(': ');
		expect(toEn(' 、 ')).toBe(', ');
		expect(toEn('（注）')).toBe('（注）');
	});

	it('星盘释义浮窗整行对照只在 astromeaning 分区查', ()=>{
		expect(toEn('#### 性质', 'astromeaning')).toBe('#### Nature');
		expect(toEn('**阴阳**：阳性；**昼夜**：昼星；**性质**：暖燥', 'astromeaning')).toBe('**Gender**: masculine; **Sect**: diurnal; **Qualities**: warm and dry');
		expect(toEn('阴阳', 'astrochart')).not.toBe('Gender');
	});

	it('日期选择的公历月份', ()=>{
		expect(toEn('11月')).toBe('Nov (11)');
		expect(toEn('1月')).toBe('Jan (1)');
		expect(toEn('13月')).toBe('13月');
	});

	it('时间步进按钮带正负号才按模板换', ()=>{
		expect(toEn('+1时')).toBe('+1h');
		expect(toEn('-1日')).toBe('−1d');
		expect(toEn('+10年')).toBe('+10y');
		expect(toEn('1时')).not.toBe('1h');
	});

	it('分区可写几个(空格隔开):按先后查各分区,都没有再查全站', ()=>{
		expect(toEn('平', 'horary lilith')).toBe('Mean');
		expect(toEn('完成', 'horary lilith')).toBe('Perfection');
		expect(toEn('完成', 'lilith')).not.toBe('Perfection');
		expect(toEn('设置', 'horary lilith')).toBe(toEn('设置'));
	});

	it('帮助手册对照排在全站对照之后', ()=>{
		setHelpTable({ 手册专用的一句: 'A manual-only line', 设置: 'Manual wording' });
		try{
			expect(toEn('手册专用的一句')).toBe('A manual-only line');
			expect(toEn('设置')).not.toBe('Manual wording');
		}finally{ setHelpTable(null); }
		expect(toEn('手册专用的一句')).toBe('手册专用的一句');
	});

	it('整段对不上:原样返回并记一次', ()=>{
		expect(toEn('完全未收录的一句话')).toBe('完全未收录的一句话');
		toEn('完全未收录的一句话');
		const hit = enMisses().find((m)=>m.text === '完全未收录的一句话');
		expect(hit && hit.count).toBe(2);
	});
});

describe('英文档:页面分区与符号字体', ()=>{
	it('分区名随节点传给对照器(最近的 data-horosa-i18n 祖先优先,其次所在主页签面板的页键;区外不传)', async ()=>{
		const seen = [];
		__setEnConverterForTest((v, scope)=>{ seen.push([v, scope]); return v === '日' && scope === 'astrochart' ? 'Sun' : fakeEn(v); });
		document.body.innerHTML = `<div id="horosa-main-panel-astrochart"><b><span id="in">日</span></b>`
			+ `<i ${I18N_SCOPE_ATTR}="nav"><span id="nav">日</span></i></div>`
			+ `<div id="horosa-main-panel-bazi"><span id="bz">日</span></div><span id="out">日</span>`;
		await applyScriptMode(UI_EN);
		expect(document.getElementById('in').textContent).toBe('Sun');
		expect(document.getElementById('out').textContent).toBe('日');
		expect(seen).toContainEqual(['日', 'astrochart']);
		expect(seen).toContainEqual(['日', 'nav']);      // 显式分区盖过所在面板
		expect(seen).toContainEqual(['日', 'bazi glyphtext']);   // 盘图以外的节点带「单字也译」标记
		expect(seen).toContainEqual(['日', undefined]);
	});

	it('帮助手册正文里的字带上 inHelp,别处不带', async ()=>{
		const seen = [];
		__setEnConverterForTest((v, scope, inHelp)=>{ seen.push([v, !!inHelp]); return fakeEn(v); });
		document.body.innerHTML = '<div class="horosa-help-book"><b>设置</b><span>和</span><b>显示</b></div><span>和</span>';
		await applyScriptMode(UI_EN);
		expect(seen).toContainEqual(['和', true]);
		expect(seen).toContainEqual(['和', false]);
	});

	it('应用根之外的浮层(提示 / 弹窗)跟当前主页签那一页取分区;应用根之内、面板之外的不传', async ()=>{
		const seen = [];
		__setEnConverterForTest((v, scope)=>{ seen.push([v, scope]); return fakeEn(v); });
		document.body.innerHTML = '<div id="root"><div role="tab" id="horosa-main-tab-astrochart" aria-selected="false"></div>'
			+ '<div role="tab" id="horosa-main-tab-ziwei" aria-selected="true"></div><span id="chrome">月</span>'
			+ '<div id="horosa-main-panel-ziwei"><span>日</span></div></div><div class="ant-tooltip"><span id="tip">星</span></div>';
		await applyScriptMode(UI_EN);
		expect(seen).toContainEqual(['星', 'ziwei glyphtext']);
		expect(seen).toContainEqual(['月', undefined]);
		expect(seen).toContainEqual(['日', 'ziwei glyphtext']);
	});

	it('对照器:分区对照先于全站对照,只在该区生效', ()=>{
		expect(toEn('六合', 'astrochart')).toBe('Sextile');
		expect(toEn('六合', 'liureng')).toBe('Liu He');   // 六壬里是天将
		expect(toEn('六合')).toBe('六合');                 // 区外不猜
		expect(toEn('太阳', 'ziwei')).toBe('Tai Yang');    // 紫微里是星曜
		expect(toEn('火', 'astrochart')).toBe('Mars');     // 西洋页的单字「火」是火星,不是五行
		expect(toEn('火', 'bazi')).toBe('Fire');
		expect(toEn('命', 'nav')).toBe('Destiny');
		expect(toEn('命')).toBe('命');
		expect(toEn('太阳', 'astrochart')).toBe('Sun');   // 区内没有的落回全站对照
		expect(toEn('三分', 'astrochart')).toBe('Triplicity');   // 西洋页庙旺表里是三分性
		expect(toEn('三分·右', 'aspect')).toBe('Trine · dexter');   // 相位写法里是 120° 三分相
		expect(toEn('庙·有情', 'astrochart')).toBe('Domicile · Concordant');   // 逐段也先查分区
	});

	it('译出英文的字落在占星符号字体里:元素换回正文字体;切回简体摘掉', async ()=>{
		// jsdom 的计算样式不做继承,字体直接写在元素上(真 WebKit 里卡片容器设字体、标签继承的路径以真 WebKit 为准)
		document.body.innerHTML = '<div><span id="lab" style="font-family: ywastro">设置</span></div>';
		await applyScriptMode(UI_EN);
		const lab = document.getElementById('lab');
		expect(lab.textContent).toBe('Settings');
		expect(lab.hasAttribute(LATIN_FONT_ATTR)).toBe(true);
		await applyScriptMode(SCRIPT_HANS);
		expect(lab.textContent).toBe('设置');
		expect(lab.hasAttribute(LATIN_FONT_ATTR)).toBe(false);
	});

	it('同一元素里直接写着符号字母(换字体会毁符号):该段保持原文', async ()=>{
		document.body.innerHTML = '<span id="mix" style="font-family: ywastro">设置<!-- -->A</span>';
		await applyScriptMode(UI_EN);
		const mix = document.getElementById('mix');
		expect(mix.firstChild.nodeValue).toBe('设置');
		expect(mix.hasAttribute(LATIN_FONT_ATTR)).toBe(false);
	});

	it('不是符号字体:照常换英文、不挂类', async ()=>{
		document.body.innerHTML = '<span id="n" style="font-family: Helvetica">设置</span>';
		await applyScriptMode(UI_EN);
		expect(document.getElementById('n').textContent).toBe('Settings');
		expect(document.getElementById('n').hasAttribute(LATIN_FONT_ATTR)).toBe(false);
	});
});

describe('对照器:带数的句式', ()=>{
	it('中文序数宫 / 速度 / 方位 / 距日', ()=>{
		expect(toEn('第十一宫')).toBe('House 11');
		expect(toEn('第二宫')).toBe('House 2');
		expect(toEn('0.553度; 平均')).toBe('0.553°/day; average');
		expect(toEn('-0.04度；逆行; 平均')).toBe('-0.04°/day; retrograde; average');
		expect(toEn('331.717º，南偏东28.283º')).toBe('331.717°, S 28.283° E');
		expect(toEn('(距日 11.3°)')).toBe('(11.3° from Sun)');
	});
});

describe('英文档:符号字体保护的复核(内容 / 类被改)', ()=>{
	// jsdom 的计算样式不做继承:这组用最小替身模拟浏览器的 font-family 继承
	// (沿祖先取第一个写了字体的;带换字体类的按正文字体算 —— 类里是 !important,压过同元素的行内样式)
	const realGCS = window.getComputedStyle;
	beforeEach(()=>{
		window.getComputedStyle = (el)=>{
			for(let e = el; e && e.nodeType === 1; e = e.parentElement){
				if(e.hasAttribute(LATIN_FONT_ATTR)){ return { fontFamily: 'Helvetica' }; }
				if(e.style && e.style.fontFamily){ return { fontFamily: e.style.fontFamily }; }
			}
			return { fontFamily: '' };
		};
	});
	afterEach(()=>{ window.getComputedStyle = realGCS; });

	it('守卫不过时:节点上是新写来的字就不写回旧原文', async ()=>{
		document.body.innerHTML = '<span id="p" style="font-family: Helvetica"><span id="t">设置</span></span>';
		await applyScriptMode(UI_EN);
		const t = document.getElementById('t');
		expect(t.textContent).toBe('Settings');
		t.style.fontFamily = 'ywastro';
		t.appendChild(document.createTextNode('X'));   // 同一元素里出现符号字母,换字体不可行
		t.firstChild.nodeValue = '显示';                // 宿主(React)写来新字
		await flush();
		expect(t.firstChild.nodeValue).toBe('显示');      // 不是旧原文「设置」
		await applyScriptMode(SCRIPT_HANS);
		expect(t.firstChild.nodeValue).toBe('显示');
	});

	it('换了字体的元素里字换成了符号字母(按序号复用的行重算后):摘掉类,子树里的译文写回原文', async ()=>{
		document.body.innerHTML = '<span id="lab" style="font-family: ywastro">设置<i id="c">显示</i></span>';
		await applyScriptMode(UI_EN);
		const lab = document.getElementById('lab');
		expect(lab.hasAttribute(LATIN_FONT_ATTR)).toBe(true);
		expect(document.getElementById('c').textContent).toBe('Display');
		lab.firstChild.nodeValue = 'A';   // 同一元素改显示行星符号
		await flush();
		expect(lab.hasAttribute(LATIN_FONT_ATTR)).toBe(false);
		expect(document.getElementById('c').textContent).toBe('显示');
	});

	it('宿主只改 className(选中 / 悬停态)、字没变:换字体的记号仍在(不是类,不会被冲掉)', async ()=>{
		document.body.innerHTML = '<span id="lab" class="cell" style="font-family: ywastro">设置</span>';
		await applyScriptMode(UI_EN);
		const lab = document.getElementById('lab');
		lab.setAttribute('class', 'cell is-selected');
		await flush();
		expect(lab.textContent).toBe('Settings');
		expect(lab.hasAttribute(LATIN_FONT_ATTR)).toBe(true);
		lab.className = '';
		lab.firstChild.nodeValue = '显示';
		await flush();
		expect(lab.textContent).toBe('Display');
		expect(lab.hasAttribute(LATIN_FONT_ATTR)).toBe(true);
	});

	it('子孙继承符号字体写着符号字母:不给祖先换字体,该段保持原文', async ()=>{
		document.body.innerHTML = '<div id="card" style="font-family: ywastro">设置<b id="g">A</b></div>';
		await applyScriptMode(UI_EN);
		expect(document.getElementById('card').hasAttribute(LATIN_FONT_ATTR)).toBe(false);
		expect(document.getElementById('card').firstChild.nodeValue).toBe('设置');
	});
});

describe('英文档:检索高亮落点', ()=>{
	it('译过的节点(等长与否):起点落 0、终点落尾(整个节点算命中);未译节点照常逐字', async ()=>{
		document.body.innerHTML = '<span id="s">设置</span><span id="u">未收录</span>';
		await applyScriptMode(UI_EN);
		const s = document.getElementById('s').firstChild;
		expect(scriptOriginalNodeText(s)).toBe('设置');
		expect(scriptNodeOffset(s, 1, 'start')).toBe(0);
		expect(scriptNodeOffset(s, 2, 'end')).toBe('Settings'.length);
		document.body.insertAdjacentHTML('beforeend', '<span id="ok">确定</span>');
		await flush();
		const ok = document.getElementById('ok').firstChild;
		expect(ok.nodeValue).toBe('OK');
		expect(scriptNodeOffset(ok, 1, 'start')).toBe(0);   // 等长也不逐字对应
		expect(scriptNodeOffset(ok, 2, 'end')).toBe(2);
		const u = document.getElementById('u').firstChild;
		expect(scriptNodeOffset(u, 1, 'start')).toBe(1);
		expect(scriptNodeOffset(u, 2, 'end')).toBe(2);
	});
});

describe('英文档:一个元素里几个相邻文字节点按整句对照', ()=>{
	const RUN = { '第 3 宫': 'House 3', '第 4 宫': 'House 4', '第 3 宫 · 吉': 'House 3 · Good' };
	const runEn = (s)=>(Object.prototype.hasOwnProperty.call(RUN, s) ? RUN[s] : fakeEn(s));
	const build = (parts)=>{
		document.body.innerHTML = '<div><span id="r"></span></div>';
		const r = document.getElementById('r');
		parts.forEach((t)=>r.appendChild(document.createTextNode(t)));
		return r;
	};

	it('整句对上:写进第一个节点、其余清空;某节点改字 / 增删节点后整句重来;切回简体逐节点复原', async ()=>{
		__setEnConverterForTest(runEn);
		const r = build(['第 ', '3', ' 宫']);
		await applyScriptMode(UI_EN);
		const shown = ()=>r.textContent.replace(/\u2060/g, '');   // 清空的节点写零宽连字符
		expect(shown()).toBe('House 3');
		expect(r.childNodes.length).toBe(3);                    // 不增删节点(框架还持有它们)
		expect(scriptOriginalNodeText(r.childNodes[1])).toBe('3');
		r.childNodes[1].nodeValue = '4';
		await flush();
		expect(shown()).toBe('House 4');
		r.appendChild(document.createTextNode(' · 吉'));
		r.childNodes[1].nodeValue = '3';                          // 同一批里先加节点、再改字:按此刻的值整句一次
		await flush();
		expect(shown()).toBe('House 3 · Good');
		r.removeChild(r.lastChild);
		await flush();
		expect(shown()).toBe('House 3');
		await applyScriptMode(SCRIPT_HANS);
		expect(Array.from(r.childNodes).map((n)=>n.nodeValue)).toEqual(['第 ', '3', ' 宫']);
	});

	it('框架把整句里后面的节点改成空串(同一次更新里前面的节点也改了字):按空串算,不把旧原文写回;切回中文也不带', async ()=>{
		__setEnConverterForTest(runEn);
		const r = build(['第 ', '3', ' 宫', ' · 吉']);
		await applyScriptMode(UI_EN);
		expect(r.textContent.replace(/\u2060/g, '')).toBe('House 3 · Good');
		r.childNodes[1].nodeValue = '4';
		r.childNodes[3].nodeValue = '';
		await flush();
		expect(r.textContent.replace(/\u2060/g, '')).toBe('House 4');
		expect(readOriginalText(r, (x)=>x.textContent)).toBe('第 4 宫');
		await applyScriptMode(SCRIPT_HANS);
		expect(Array.from(r.childNodes).map((n)=>n.nodeValue)).toEqual(['第 ', '4', ' 宫', '']);
	});

	it('整句对不上:照旧逐节点;夹着元素节点的不算整句;古籍原文区不进', async ()=>{
		__setEnConverterForTest(runEn);
		const r = build(['设置', '未收录']);
		await applyScriptMode(UI_EN);
		expect(Array.from(r.childNodes).map((n)=>n.nodeValue)).toEqual(['Settings ', '未收录']);   // 接缝补空格照旧
		document.body.innerHTML = '<span id="m">第 <b>3</b> 宫</span><span id="k" class="' + CLASSIC_SCOPE_CLASS + '"></span>';
		const k = document.getElementById('k');
		['第 ', '3', ' 宫'].forEach((t)=>k.appendChild(document.createTextNode(t)));
		await flush();
		expect(document.getElementById('m').textContent).toBe('第 3 宫');
		expect(k.textContent).toBe('第 3 宫');
	});
});

describe('英文档:一行字夹着行内元素,整行再对一次', ()=>{
	const line = (s)=>{
		const m = `${s}`.match(/^微段:(.+?)第 (\d+) 段 → 微宫 (.+)$/);
		if(m){ return `Segment ${m[2] === '9' ? '' : `${m[1]} `}${m[2]} → sign ${m[3]}`; }
		return { '白羊': 'Aries', '巨蟹': 'Cancer', '设置': 'Settings' }[s] || s;
	};
	const build = ()=>{
		document.body.innerHTML = '<div id="r"></div>';
		const r = document.getElementById('r');
		['微段:', '白羊', '第 ', '6', ' 段 → 微宫 '].forEach((t)=>r.appendChild(document.createTextNode(t)));
		const b = document.createElement('b'); b.appendChild(document.createTextNode('巨蟹')); r.appendChild(b);
		return r;
	};
	const shown = (r)=>r.textContent.replace(/⁠/g, '').replace(/ {2,}/g, ' ').trim();

	it('整行译文里还夹着中文:不采用,照旧逐段', async ()=>{
		__setEnConverterForTest(line);
		const r = build();
		await applyScriptMode(UI_EN);
		expect(shown(r)).toBe('微段: Aries 第 6 段 → 微宫 Cancer');
	});

	it('译文不含中文才采用,整行译出后改一个数字:不留旧数字、不重复', async ()=>{
		__setEnConverterForTest((s)=>line(`${s}`.replace('白羊', 'Aries')));
		const r = build();
		await applyScriptMode(UI_EN);
		expect(shown(r)).toBe('Segment Aries 6 → sign Cancer');
		r.childNodes[3].nodeValue = '7';
		await flush();
		expect(shown(r)).toBe('Segment Aries 7 → sign Cancer');
		expect(readOriginalText(r, (x)=>x.textContent)).toBe('微段:白羊第 7 段 → 微宫 巨蟹');
		await applyScriptMode(SCRIPT_HANS);
		expect(Array.from(r.childNodes).map((n)=>n.textContent)).toEqual(['微段:', '白羊', '第 ', '7', ' 段 → 微宫 ', '巨蟹']);
	});

	it('标签与取值各包一个行内标签:英文冒号后补一格,切回逐字复原', async ()=>{
		__setEnConverterForTest((x)=>({ '农历:': 'Lunar Calendar:', '2026年': '2026' }[x] || x));
		document.body.innerHTML = '<div id="r"><span>农历:</span><span>2026年</span></div>';
		const r = document.getElementById('r');
		await applyScriptMode(UI_EN);
		expect(r.textContent).toBe('Lunar Calendar: 2026');
		await applyScriptMode(SCRIPT_HANS);
		expect(r.innerHTML).toBe('<span>农历:</span><span>2026年</span>');
	});

	it('新插进来的控件随即补了读屏名(同一批变动):切回仍是中文', async ()=>{
		__setEnConverterForTest((x)=>({ '搜索': 'Search', '清空': 'Clear' }[x] || x));
		document.body.innerHTML = '<div id="r"></div>';
		await applyScriptMode(UI_EN);
		const btn = document.createElement('button');
		document.getElementById('r').appendChild(btn);
		btn.setAttribute('aria-label', '搜索');
		btn.setAttribute('title', '搜索');
		btn.setAttribute('title', '清空');
		await flush();
		expect([btn.getAttribute('aria-label'), btn.getAttribute('title')]).toEqual(['Search', 'Clear']);
		await applyScriptMode(SCRIPT_HANS);
		expect([btn.getAttribute('aria-label'), btn.getAttribute('title')]).toEqual(['搜索', '清空']);
	});

	it('取值比标签晚到:冒号后照样有一格', async ()=>{
		__setEnConverterForTest((x)=>({ '农历:': 'Lunar Calendar:', '2026年': '2026' }[x] || x));
		document.body.innerHTML = '<div id="r"><span>农历:</span><span id="v"></span></div>';
		await applyScriptMode(UI_EN);
		document.getElementById('v').textContent = '2026年';
		await flush();
		expect(document.getElementById('r').textContent).toBe('Lunar Calendar: 2026');
	});

	it('英文把行内元素换了位置:放不回原来的节点,不采用', async ()=>{
		__setEnConverterForTest((s)=>{ const m = `${s}`.match(/^把(.)放到(.)里$/); return m ? `into ${m[2]} put ${m[1]}` : line(s); });
		document.body.innerHTML = '<p id="p">把<b>白羊</b>放到<b>巨蟹</b>里</p>';
		await applyScriptMode(UI_EN);
		expect(document.getElementById('p').textContent.replace(/\s/g, '')).toBe('把Aries放到Cancer里');
	});

	// 框架一次更新里既删 / 插了同一行的小图标、又改了旁边的字:两条变动记录排在同一批
	it.each([['删掉图标', (r)=>r.removeChild(r.firstChild)], ['插进图标', (r)=>r.insertBefore(document.createElement('i'), r.firstChild)]])('同一批里%s又改了字:记住的原文仍是中文,切回逐字复原', async (_, change)=>{
		__setEnConverterForTest((s)=>({ '计算中': 'Computing', '已完成': 'Completed' }[s] || s));
		document.body.innerHTML = '<div id="r"><i></i>计算中<b>3</b></div>';
		await applyScriptMode(UI_EN);
		const r = document.getElementById('r');
		const text = r.childNodes[1];
		change(r);
		text.nodeValue = '已完成';
		await flush();
		expect(r.textContent).toContain('Completed');
		expect(readOriginalText(r, (x)=>x.textContent)).toBe('已完成3');
		await applyScriptMode(SCRIPT_HANS);
		expect(r.textContent).toBe('已完成3');
	});

	it('同一批里新插一块、随即改了里面的字:原文仍是中文', async ()=>{
		__setEnConverterForTest((s)=>({ '计算中': 'Computing', '已完成': 'Completed' }[s] || s));
		document.body.innerHTML = '<div id="r"></div>';
		await applyScriptMode(UI_EN);
		const r = document.getElementById('r');
		const p = document.createElement('p');
		p.textContent = '计算中';
		r.appendChild(p);
		await Promise.resolve();
		p.firstChild.nodeValue = '已完成';
		await flush();
		await applyScriptMode(SCRIPT_HANS);
		expect(r.textContent).toBe('已完成');
	});
});
