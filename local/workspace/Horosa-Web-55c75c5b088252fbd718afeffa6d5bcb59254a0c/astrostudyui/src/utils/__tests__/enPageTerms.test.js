// 同一个字在不同页面的用法不同:各页按自己的意思译,不被别的拼词规则抢走
import { toEn } from '../scriptConvert/enConverter';

const CJK = /[㐀-鿿]/;
const table = (scope, rows)=>Object.keys(rows).forEach((k)=>expect([k, toEn(k, scope)]).toEqual([k, rows[k]]));

describe('数算页', ()=>{
	it('十二地支单独成格时一律是拼音(「未」不是「尚未」)', ()=>{
		const PY = ['Zi', 'Chou', 'Yin', 'Mao', 'Chen', 'Si', 'Wu', 'Wei', 'Shen', 'You', 'Xu', 'Hai'];
		expect([...'子丑寅卯辰巳午未申酉戌亥'].map((c)=>toEn(c, 'shusuan'))).toEqual(PY);
	});
	it('卦与爻的普通用词照本页对照表,钥匙名仍按词拆译', ()=>{
		table('shusuan', { 卦: 'Hexagram', 变卦: 'Changed Hexagram', 初刻: 'Ke 1', 初爻: 'Line 1', 之卦: 'Resulting Hexagram', 损变家人二象: 'Sun changing to Jia Ren, Two Images', 坤十一: 'Kun 11', 寅睽: 'Yin: Kui' });
	});
	it('河洛:十吉所缺、土用节气、流月旺衰都整条成英文', ()=>{
		table('shusuan', { '得时、得位、合理': 'Timely, Correct Position, In Accord', '大寒三候·大寒後 · 土用': 'Major Cold, 3rd Pentad · Earth Season', '死/相': 'dead/strong', 天数: 'Heaven Number' });
	});
});

describe('玄学史页', ()=>{
	it('年段跨元年时两端各标公元前后', ()=>{
		table('xuanshi', { '前202–8': '202 BCE – 8 CE', '前1046–前771': '1046–771 BCE', '?—前127': '? – 127 BCE', '西汉(前202—8) 345 条': 'Western Han (202 BCE – 8 CE): 345 events', '唐(618—907) 1 条': 'Tang (618–907 CE): 1 event' });
	});
	it('「朝代」作栏名是单数;「太白」是金星,占断页的太白仍是凶格名', ()=>{
		table('xuanshi', { 朝代: 'Dynasty', '朝代 ·': 'dynasties ·', 太白: 'Venus' });
		expect(toEn('太白', 'cnyibu')).toBe('Pure White');
	});
	it('起盘说明:只到年、年段、月的约略日期与儒略历日期都整句成英文', ()=>{
		const tail = ' —— 排此历史日之盘(按朝代都城近似经纬·都城地方平时)';
		const head = {
			'约 公元 1054（史料只到年,按该年 1 月 1 日正午起盘·儒略历）': 'c. 1054 CE (',
			'约 公元前 139（史料只给年段,按起始年 1 月 1 日正午起盘·儒略历）': 'c. 139 BCE (',
			'约 前139年3月（史料只到月,按库内合成日正午起盘·儒略历）': 'c. Mar 139 BCE (',
			'儒略历 1054年7月4日 起盘': 'Jul 4, 1054 (Julian) — cast the chart',
		};
		Object.keys(head).forEach((k)=>{
			const en = toEn(k + tail, 'xuanshi');
			expect([k, CJK.test(en), en.slice(0, head[k].length)]).toEqual([k, false, head[k]]);
		});
	});
});

describe('英文版面细查轮:拼句的接缝与同字异义', ()=>{
	it('以拉丁字开头的整条词目(塔罗牌组名)整条认,不把后半段中文再译一遍', ()=>{
		expect(toEn('Rider–Waite–Smith (RWS) 韦特-史密斯 · 三张(过去·现在·未来)', '')).toBe('Rider–Waite–Smith (RWS) · Three Cards (Past · Present · Future)');
	});
	it('夹在两段字之间的「）—」标点节点:右括号与破折号之间空一格', ()=>{
		expect(toEn('）— ', '')).toBe(') — ');
	});
	it('中文双破折号「——」在英文里只留一道 em dash', ()=>{
		expect(toEn('—— 内容被裁时可在此填一个更大的数', '')).toBe('— if content gets truncated, enter a larger number here');
	});
	it('行星卡标题的括注:英文去括号(间距由样式给),不标分区时照旧带括号', ()=>{
		table('astropt', { '(太阳)': 'Sun', '(必然点)': 'Lot of Necessity' });
		expect(toEn('(太阳)', '')).toBe('(Sun)');
	});
	it('影印本篇幅写页数缩写,不与「完整度」栏重复 Facsimile', ()=>{
		table('dianji', { '影印 752 页': '752 pp.', '影印 1 页': '1 p.', '影印 2 册 · 1 页': '2 v. · 1 p.' });
	});
	it('事件出处「《三國志》卷13」书名与卷号之间空一格', ()=>{
		table('xuanshi', { '《三國志》卷13': '“San Guo Zhi” Vol. 13' });
	});
	it('小成图宫格「地震 · 3宫」是地盘震卦,不是地震', ()=>{
		table('cnyibu', { '地震 · 3宫': 'Earth Zhen · 3 Palace', '地坎 · 1宫': 'Earth Kan · 1 Palace' });
	});
	it('神易数两字五行逐字译(标了 elempair 的节点);不标时「木土」仍是七政的木星 · 土星', ()=>{
		table('elempair cnyibu', { 木土: 'Wood-Earth', 火水: 'Fire-Water', '乙丑（木土，数码 162）': 'Yi Chou (Wood-Earth, Code Number 162)' });
		expect(toEn('木土', '')).toBe('Jupiter–Saturn');
	});
	it('六壬毕法各条的依据都整句成英文(此前第 68 / 74 / 84 条漏)', ()=>{
		const fs = require('fs');
		const src = fs.readFileSync(require.resolve('../../components/liureng/LRBiFaDoc.js'), 'utf8');
		const fill = { 'dg': '庚', 'dh': '卯', 's': '申、子、辰' };
		const miss = [];
		(src.match(/evidence: \[[^\]]+\]/g) || []).forEach((ev)=>(ev.match(/`[^`]*`/g) || []).forEach((p)=>{
			const t = p.slice(1, -1).replace(/\$\{(\w+)(\.join\('、'\))?\}/g, (all, v, list)=>fill[v] || (list ? '午、巳' : '午')).replace(/\$\{[^}]*\}/g, '午');
			if(CJK.test(toEn(t, 'liureng'))){ miss.push(t); }
		}));
		expect(miss).toEqual([]);
	});
	it('奇门「九星旺衰」卡的「星心」「门死」按九星 / 八门全名译', ()=>{
		table('dunjia', { 星心: 'Tian Xin', 星冲: 'Tian Chong', 门死: 'Death Gate', 门休: 'Rest Gate' });
	});
	it('塔罗总评「星座聚集」:右栏用全角括号、引擎用半角括号,两种都成英文', ()=>{
		table('tarot', { '星座聚集：处女×2（勤谨挑剔）': 'Sign clusters: Virgo ×2 (diligent, exacting)', '星座聚集:处女×2(勤谨挑剔)': 'Sign clusters: Virgo ×2 (diligent, exacting)' });
	});
	it('行星年龄页副标题整句成英文', ()=>{
		expect(toEn('托勒密人生七阶 · 当前约 36 岁', '')).toBe('Ptolemy’s Seven Ages of Life · now about age 36');
	});
	it('六爻盘头卦身上卦时也成英文;铜钱「1背」用单数', ()=>{
		table('guazhan', { '卦身:卯': 'Hexagram Body: Mao', '卦身:卯伏': 'Hexagram Body: Mao (Hidden)', '1背': '1 back', '3背': '3 backs' });
	});
});
