// horosa_win_english_hyphen_v1(Windows 版):英文界面里窄控件上的长词,给它几个「可以断在这里」的位置。
//
// 英文版面规定按钮 / 页签 / 勾选框 / 分段 / 标签 / 表头里的长词放不下时按音节加连字符断(layouts/app/21b-english.less ⑳a:hyphens: auto),
// 那要靠内核自带的断词词典。Windows 壳的内核没有这份词典(它是另行下发的组件),于是规定落空、退回「任意字母处硬断」:
// 「Transformatio / ns」「Correspondenc / es」。这里不带词典,只在看得准的构词边界上放「软连字符」(U+00AD:平时不显示、不占宽,
// 只有真在那里折行时才画出连字符)—— 常见前缀之后、常见后缀与复合词后半之前。拿不准的词不放,照旧。
// 断点两侧各至少 4 个字母、只管 9 个字母以上的词(与样式表里的 hyphenate-limit 同一组数)。
// 只在界面语言层把字写进那几类控件时用(scriptMode.js 三个写字点),不进英文对照表、不进导出 / 复制 / 检索用的文字。
const SHY = String.fromCharCode(0xAD);   // 软连字符(写成码位,源码里不留看不见的字)
const MIN_WORD = 9;
const MIN_SIDE = 4;

// 前缀之后可断
const PREFIXES = ['counter', 'trans', 'inter', 'under', 'super', 'hyper', 'micro', 'multi', 'astro', 'retro', 'over'];
// 后缀 / 复合词后半之前可断(长的在前:-ments 先于 -ment)。
// 不收 -ance / -ence / -ology:它们前面往往不是音节边界(subst-ance、sent-ences、astr-ology 都是错的断法);
// -ence 只收带着前一个辅音的几种(correspon-dence、intelli-gence、excel-lence、promi-nence、persis-tence),那几种是准的。
const SUFFIXES = [
	'dences', 'gences', 'lences', 'nences', 'tences', 'ments', 'tions', 'sions', 'ships', 'ables', 'ically', 'graphy', 'spheres', 'sphere', 'scopes', 'scope',
	'dence', 'gence', 'lence', 'nence', 'tence', 'ment', 'tion', 'sion', 'ness', 'ship', 'able', 'ible', 'ical', 'ward', 'wards',
	'points', 'point', 'houses', 'house', 'charts', 'chart', 'lines', 'board', 'place', 'light', 'stone', 'times', 'script', 'stamp', 'marks',
];
// 前缀规则的例外:形似前缀、其实不是(super-ior 是错的断法)
const NOT_PREFIXED = /^superior/;
// 两个断点至少隔这么多字母(trans|i|tion 这种只隔一个字母的,留后面那个:transi-tion)
const MIN_GAP = 3;

function breaksOf(word){
	const w = word.toLowerCase();
	const at = new Set();
	const ok = (i)=>i >= MIN_SIDE && w.length - i >= MIN_SIDE;
	for(let k = 0; k < PREFIXES.length && !NOT_PREFIXED.test(w); k += 1){
		const p = PREFIXES[k];
		if(w.startsWith(p) && ok(p.length)){ at.add(p.length); break; }
	}
	for(let k = 0; k < SUFFIXES.length; k += 1){
		const s = SUFFIXES[k];
		if(w.endsWith(s) && ok(w.length - s.length)){ at.add(w.length - s.length); break; }
	}
	const sorted = Array.from(at).sort((a, b)=>a - b);
	return sorted.filter((i, k)=>k === sorted.length - 1 || sorted[k + 1] - i >= MIN_GAP);
}

/** 给一段英文里够长的词加软连字符;没有可放的位置就原样返回(同一个字符串)。 */
export function softHyphenate(text){
	const s = text === undefined || text === null ? '' : `${text}`;
	if(s.length < MIN_WORD || s.indexOf(SHY) >= 0){ return s; }
	return s.replace(/[A-Za-z]{9,}/g, (word)=>{
		const at = breaksOf(word);
		if(!at.length){ return word; }
		let out = '';
		let from = 0;
		at.forEach((i)=>{ out += word.slice(from, i) + SHY; from = i; });
		return out + word.slice(from);
	});
}

// 样式表里要按音节断的那几类控件(与 21b-english.less ⑳a 的选择器同一组)
export const HYPHEN_CONTROLS = '.ant-btn, button, .ant-tabs-tab-btn, .ant-checkbox-wrapper, .ant-radio-wrapper, .ant-radio-button-wrapper, .ant-segmented-item-label, .ant-tag, th';

// 只在 Windows 壳里开:别的平台内核自己会断;用例环境(jsdom)不开,页面上的字与别的平台逐字相同
let enabled = null;
export function hyphenHelpEnabled(){
	if(enabled === null){
		const ua = typeof navigator !== 'undefined' ? `${navigator.userAgent || ''}` : '';
		enabled = /Windows NT/.test(ua) && !/jsdom/i.test(ua);
	}
	return enabled;
}
export function __setHyphenHelpForTest(v){ enabled = v; }

/** 界面语言层写字点用:这段译文要写进 el 里;el 落在那几类控件内才加软连字符。 */
export function hyphenForControl(text, el){
	if(!hyphenHelpEnabled() || !el || typeof el.closest !== 'function' || typeof text !== 'string' || text.length < MIN_WORD){ return text; }
	return el.closest(HYPHEN_CONTROLS) ? softHyphenate(text) : text;
}
