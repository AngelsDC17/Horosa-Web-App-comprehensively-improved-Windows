// 择日条件表单:下拉选项 → 英文(只在英文界面用;存下来的取值照旧是原值)。
// 单字选项离开了它所在的那一组就说不清意思(「金」与日月同列 = 金星,与木水火土同列 = 五行;「地」与庙旺同列 = 亮度),
// 所以按同一个字段里的整组选项认,不逐字查全站对照。认不出的返回 undefined,由调用方原样交给显示层去换。
const mapOf = (keys, values)=>{ const v = values.split('|'); return [...keys].reduce((o, k, i)=>{ o[k] = v[i]; return o; }, {}); };
const BODY = mapOf('日月水金火木土罗计炁孛', 'Sun|Moon|Mercury|Venus|Mars|Jupiter|Saturn|Luo Hou|Ji Du|Zi Qi|Yue Bei');
const ELEMENT = mapOf('金木水火土', 'Metal|Wood|Water|Fire|Earth');
// 二十八宿附词义:光写拼音,尾 / 胃 / 危三宿都是 Wei,分不出来
const MANSION = mapOf('角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸', 'Jiao (Horn)|Kang (Neck)|Di (Root)|Fang (Room)|Xin (Heart)|Wei (Tail)|Ji (Basket)|Dou (Dipper)|Niu (Ox)|Nü (Girl)|Xu (Emptiness)|Wei (Rooftop)|Shi (Encampment)|Bi (Wall)|Kui (Legs)|Lou (Bond)|Wei (Stomach)|Mao (Hairy Head)|Bi (Net)|Zi (Beak)|Shen (Three Stars)|Jing (Well)|Gui (Ghost)|Liu (Willow)|Xing (Star)|Zhang (Extended Net)|Yi (Wings)|Zhen (Chariot)');
const ZODIAC = mapOf('鼠牛虎兔龙蛇马羊猴鸡狗猪', 'Rat|Ox|Tiger|Rabbit|Dragon|Snake|Horse|Goat|Monkey|Rooster|Dog|Pig');
const BIRDS_BEASTS = { ...ZODIAC, ...mapOf('蛟貉狐豹獬蝠燕獝狼雉乌猿犴獐鹿彘蚓', 'Flood Dragon|Raccoon Dog|Fox|Leopard|Xiezhi|Bat|Swallow|Yayu|Wolf|Pheasant|Crow|Ape|Wild Dog|Water Deer|Deer|Pheasant|Earthworm') };
const WEEK = mapOf('一二三四五六日', 'Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday');
const SEASON = mapOf('旺相休囚死', 'Prosperous|Supported|Resting|Confined|Dead');
const DIGNITY = mapOf('庙旺地平闲落陷垣乐喜怒', 'Temple|Prosperous|Rooted|Neutral|Idle|Low|Fallen|Domicile|Delight|Joy|Anger');
const PHASE = mapOf('衰病死墓绝胎养', 'Shuai (Decline)|Bing (Sickness)|Si (Death)|Mu (Tomb)|Jue (Extinction)|Tai (Conception)|Yang (Nurture)');
const TRIGRAM = mapOf('乾坎艮震巽离坤兑中和', 'Qian|Kan|Gen|Zhen|Xun|Li|Kun|Dui|Center|He');
const HUA = mapOf('禄权科忌', 'Lu|Quan|Ke|Ji');
const FIELD_FACE = mapOf('卦门州气', 'Trigram|Gate|Province|Qi');
const SIGN = { 白羊: 'Aries', 金牛: 'Taurus', 双子: 'Gemini', 巨蟹: 'Cancer', 狮子: 'Leo', 处女: 'Virgo', 室女: 'Virgo', 天秤: 'Libra', 天蝎: 'Scorpio', 射手: 'Sagittarius', 人马: 'Sagittarius', 摩羯: 'Capricorn', 水瓶: 'Aquarius', 宝瓶: 'Aquarius', 双鱼: 'Pisces' };
const DIRECTION = { 正北: 'North', 西南: 'Southwest', 正东: 'East', 东南: 'Southeast', 中宫: 'Center', 西北: 'Northwest', 正西: 'West', 东北: 'Northeast', 正南: 'South' };
// 整条选项:别页另有通译、或同一个词在这一栏另有所指
const LABEL = {
	留: 'Stationary', 夜: 'Night', 暗禄: 'An Lu (Hidden Lu)', 孝服: 'Xiao Fu (Mourning)',
	'空 Empty': 'Empty', '甘露 Amrit': 'Amrit (Nectar)', '吉 Shubh': 'Shubh (Good)', '利 Labh': 'Labh (Gain)', '动 Char': 'Char (Movable)', '病 Rog': 'Rog (Illness)', '时 Kaal': 'Kaal (Time)', '扰 Udveg': 'Udveg (Anxiety)',
};

// 拼音相同的两个放在同一张下拉里:附一个词分开(只在两个都在时附)
const TWINS = [
	{ 戊: 'Wu (Stem)', 午: 'Wu (Branch)' },
	{ 天府: 'Tian Fu (Treasury)', 天福: 'Tian Fu (Blessing)' },
	{ 天钺: 'Tian Yue (Halberd)', 天月: 'Tian Yue (Moon)' },
];

const has = (o, k)=>Object.prototype.hasOwnProperty.call(o, k);
// [这一组里有谁(全有才算),对照]:排在前面的先认
const GROUPS = [
	['一二', WEEK], ['角亢', MANSION], ['蛟貉', { ...BODY, ...BIRDS_BEASTS }], ['鼠虎', ZODIAC],
	['禄权', HUA], ['卦州', FIELD_FACE], ['艮巽', TRIGRAM], ['旺囚', SEASON], ['庙陷', DIGNITY], ['庙垣', DIGNITY],
	['墓绝', PHASE], ['日月', BODY], ['木火金', ELEMENT],
];

export function zeriOptionEn(label, siblings, fieldLabel){
	const s = `${label === undefined || label === null ? '' : label}`;
	const set = siblings || [];
	const withAll = (chars)=>[...chars].every((c)=>set.indexOf(c) >= 0);
	if(has(LABEL, s)){ return LABEL[s]; }
	const twin = TWINS.find((t)=>has(t, s) && Object.keys(t).every((k)=>set.indexOf(k) >= 0));
	if(twin){ return twin[s]; }
	if(s === '四课' && set.indexOf('三课') >= 0){ return 'Fourth Prognostication'; }
	if(s === '对照' && set.indexOf('三合') >= 0){ return 'Opposition'; }
	if(s === '逆行' && set.indexOf('顺行(贵人升殿区)') >= 0){ return 'Reverse'; }
	if(s === '宫' && set.indexOf('九星') >= 0){ return 'Palace'; }
	if([...s].length === 1){
		// 只列水金火木土五曜、没有日月的(「曜顺逆」):看字段名
		if(/曜/.test(fieldLabel || '') && withAll('木火金') && has(BODY, s)){ return BODY[s]; }
		const g = GROUPS.find(([need, table])=>withAll(need) && has(table, s));
		return g ? g[1][s] : undefined;
	}
	let m = s.match(/^第(\d+)旬·(..)(\d+-\d+°)$/);
	if(m && has(SIGN, m[2])){ return `Decan ${m[1]} · ${SIGN[m[2]]} ${m[3]}`; }
	m = s.match(/^(\d+)\.(..)$/);
	if(m && has(SIGN, m[2])){ return `${m[1]}. ${SIGN[m[2]]}`; }
	m = s.match(/^(.)(\d)宫·(..)$/);
	if(m && has(TRIGRAM, m[1]) && has(DIRECTION, m[3])){ return m[1] === '中' ? `Center ${m[2]}` : `${TRIGRAM[m[1]]} ${m[2]} · ${DIRECTION[m[3]]}`; }
	return undefined;
}
