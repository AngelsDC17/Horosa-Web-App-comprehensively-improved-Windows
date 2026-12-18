// 城市快搜在英文界面里显示的地名:数据里有英文名的直接用;只有汉字 + 拼音的按通行写法拼
// (专名拼音连写、行政级别用 City / District / County …,自治地方写出民族名)。只管显示,选中后存的仍是原地名。

// 汉语拼音不合通行英文写法的专名
const PROPER = {
	'中华人民共和国': 'China', '内蒙古自治区': 'Inner Mongolia', '西藏自治区': 'Tibet',
	'香港特别行政区': 'Hong Kong SAR', '澳门特别行政区': 'Macau SAR',
	'海西蒙古族藏族自治州直辖': 'Haixi Prefecture (directly governed)', '鄂伦春自治旗': 'Oroqen Autonomous Banner',
	'中沙群岛的岛礁及其海域': 'Zhongsha Islands', '四十九团九连': '49th Regiment, 9th Company',
	'陕西': 'Shaanxi', '哈尔滨': 'Harbin', '齐齐哈尔': 'Qiqihar', '呼和浩特': 'Hohhot', '呼伦贝尔': 'Hulunbuir',
	'鄂尔多斯': 'Ordos', '乌鲁木齐': 'Urumqi', '克拉玛依': 'Karamay', '吐鲁番': 'Turpan', '喀什': 'Kashgar',
	'伊犁': 'Ili', '拉萨': 'Lhasa', '日喀则': 'Shigatse', '林芝': 'Nyingchi', '昌都': 'Chamdo', '那曲': 'Nagqu', '阿里': 'Ngari',
};
// 行政级别(长的在前);市名按惯例不带 City
const LEVELS = [
	['自治区', 'Autonomous Region'], ['自治州', 'Autonomous Prefecture'], ['自治县', 'Autonomous County'], ['自治旗', 'Autonomous Banner'],
	['街道', 'Subdistrict'], ['地区', 'Prefecture'], ['林区', 'Forestry District'], ['新区', 'New Area'],
	['市', ''], ['区', 'District'], ['县', 'County'], ['旗', 'Banner'], ['盟', 'League'], ['省', 'Province'], ['镇', 'Town'], ['乡', 'Township'], ['岛', 'Island'],
];
const PEOPLES = {
	'回': 'Hui', '苗': 'Miao', '土家': 'Tujia', '瑶': 'Yao', '壮': 'Zhuang', '各': 'Multi-Ethnic', '毛南': 'Maonan', '仫佬': 'Mulao', '侗': 'Dong',
	'黎': 'Li', '布依': 'Buyei', '彝': 'Yi', '水': 'Sui', '仡佬': 'Gelao', '藏': 'Tibetan', '哈萨克': 'Kazakh', '蒙古': 'Mongol', '东乡': 'Dongxiang',
	'保安': 'Bonan', '撒拉': 'Salar', '裕固': 'Yugur', '满': 'Manchu', '朝鲜': 'Korean', '达斡尔': 'Daur', '鄂伦春': 'Oroqen', '鄂温克': 'Evenk', '土': 'Tu',
	'羌': 'Qiang', '维吾尔': 'Uyghur', '柯尔克孜': 'Kyrgyz', '塔吉克': 'Tajik', '锡伯': 'Xibe', '白': 'Bai', '傣': 'Dai', '景颇': 'Jingpo', '傈僳': 'Lisu',
	'哈尼': 'Hani', '纳西': 'Naxi', '佤': 'Va', '拉祜': 'Lahu', '布朗': 'Blang', '独龙': 'Derung', '怒': 'Nu', '普米': 'Pumi', '畲': 'She', '佘': 'She',
};
const PEOPLE_KEYS = Object.keys(PEOPLES).sort((a, b)=>b.length - a.length);

// 拼音连写:首字母大写,a / o / e 开头的后续音节前加隔音号
function joinPinyin(syl){
	const s = syl.map((x, i)=>(i > 0 && /^[aoe]/.test(x) ? `'${x}` : x)).join('');
	return s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
}

export function placeNameEn(name, en, pinyin){
	const zh = `${name || ''}`;
	if(en){ return `${en}`; }
	if(PROPER[zh]){ return PROPER[zh]; }
	const syl = `${pinyin || ''}`.trim().split(/\s+/).filter(Boolean);
	if(syl.length !== Array.from(zh).length){ return zh; }
	let stem = zh;
	let level = '';
	const lv = LEVELS.find(([k])=>zh.length > k.length && zh.endsWith(k));
	if(lv){ stem = zh.slice(0, -lv[0].length); level = lv[1]; }
	const peoples = [];
	for(;;){
		const key = PEOPLE_KEYS.find((k)=>(stem.endsWith(`${k}族`) && stem.length > k.length + 1)
			|| (lv && lv[0].startsWith('自治') && k.length > 1 && stem.endsWith(k) && stem.length > k.length));
		if(!key){ break; }
		peoples.unshift(PEOPLES[key]);
		stem = stem.slice(0, -(stem.endsWith('族') ? key.length + 1 : key.length));
	}
	if(stem.endsWith('族') && PEOPLES[stem.slice(0, -1)]){ return [PEOPLES[stem.slice(0, -1)], level].filter(Boolean).join(' '); }
	const head = PROPER[stem] || joinPinyin(syl.slice(0, Array.from(stem).length));
	return [head, ...peoples, level].filter(Boolean).join(' ');
}
