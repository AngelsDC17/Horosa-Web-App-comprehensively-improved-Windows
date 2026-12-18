// 由程序逐课拼出来的短句(六壬 / 奇门 / 易卜 / 黄历 / 黄道微段)→ 英文:固定几条写法,外加三处曾经出错的情形
import { toEn } from '../scriptConvert/enConverter';
import { PATTERNS } from '../scriptConvert/catalog/patterns';
import { lunarYearSafe } from '../lunarText';
import { buildHuangliDay } from '../../components/calendar/huangliDay';

const CJK = /[㐀-鿿]/;

describe('拼句的英文', ()=>{
	it.each([
		['liureng', '三传：空子 / 庚辰 / 甲辰', 'Three Transmissions: Zi (void) / Geng-Chen / Jia-Chen'],
		['liureng', '酉（临地盘戌）、戌（临地盘亥）', 'You (over Earth-plate Xu), Xu (over Earth-plate Hai)'],
		['dunjia', '刻家·转盘（十分局）', 'Ke Qi Men · Rotating Plate (Ten-Ke Ju)'],
		['cnyibu', '和 - 阴数主凶', 'Evenly matched — a yin number means misfortune'],
		['cnyibu', '兵強勇捍 - 陽數吉利', 'Strong and valiant troops — a yang number means good fortune'],
		['zeri guolao', '寅 · 析木 · 命宫 · 遇卯安命(古法)', 'Yin · Xi Mu · Life Palace · Mao Life Placement (Classical)'],
		['calendar', '宜动土、修造', 'Good for: Break Ground, Renovation'],
		['cnyibu', '用宫 2坤宫天地盘同卦(伏位),依旁推自 8艮宫起,天盘得乾', 'Use palace: Kun 2. Its heaven and earth plates hold the same trigram, so it stays in its own seat; the side step starts from Gen 8, whose heaven plate holds Qian'],
		['cnyibu', '（3岁）', '(age 3)'],
		['liureng', '月将：午乘青龙；发用：子乘白虎', 'Month General: Wu carries Qing Long; Initial Transmission: Zi carries Bai Hu'],
		['fengshui', '艮砂(土)', 'Gen sand (Earth)'],
		['zeri', '占时地支', 'Reading Hour Branch'],
		['auxchart', '· ×277(历日逆映射):277×L mod 360 = 12.0° → 图式 5 月 12 日', '· ×277 (inverse calendar-day map): 277×L mod 360 = 12.0° → schematic month 5, day 12'],
		['taiyi', '大限：太乙临巽（每宫9年）', 'Major limit: Tai Yi at Xun (9 years per palace)'],
		['taiyi', '二限：大游4宫·巽 / 小游6宫·乾', 'Two limits: Da You at Palace 4 (Xun) / Xiao You at Palace 6 (Qian)'],
		['liureng', '发用所乘子(水)克天将朱雀(火)（神克将，将逢内战，所谋危）', 'Fa Yong Zi (Water) controls its general Zhu Que (Fire) (inner conflict: plans in danger)'],
		['indiachart', '段序主管：1土 · 7月', 'Segment lords: 1 Saturn · 7 Moon'],
		['babylon', '日 · 天蝎 29.06°', 'Sun · Scorpio 29.06°'],
		['babylon', '月 · 水瓶 16.82° · 已没(与日同)', 'Moon · Aquarius 16.82° · set (with the Sun)'],
		['babylon', 'XX 蟹(Crab)· ε Cancri · 距前星 20 UŠ', 'XX Crab · ε Cancri · 20 UŠ from the previous star'],
		['babylon', '王 LUGAL · α Leo (Regulus) · 狮 5(记录与实算有系统差)', 'King LUGAL · α Leo (Regulus) · Leo 5 (recorded value differs systematically from the computed one)'],
		['fengshui', '子山 · 消砂（较正针退半山 7.5°）', 'Zi Mountain · sand assessment (7.5° behind the Correct Needle)'],
		['fengshui', '窗户（气）', 'Window (qi)'],
		['cnyibu', '巽　阻力，费力可成', 'Xun: Resistance; achievable with effort'],
		['ziwei', '14日', 'Day 14'],
		['ziwei', '15日', 'Day 15'],
		['cnyibu', '地分/月将/占时', 'Di Fen / General / Hour'],
	])('%s:%s', (scope, zh, en)=>{ expect(toEn(zh, scope)).toBe(en); });

	it('「天后」是六壬天将,不当成「几天之后」', ()=>{
		expect(toEn('三传贵神：天后→青龙→天后', 'liureng')).toBe('Transmission generals: Tian Hou → Qing Long → Tian Hou');
	});

	it('一条写法在拆出来的小段上落空时只当它不适用,别的写法照常', ()=>{
		const bad = [/^甲乙丙丁试$/, (m)=>m[9].length];
		PATTERNS.unshift(bad);
		try{ expect(toEn('甲乙丙丁试', 'liureng')).toBe('甲乙丙丁试'); }
		finally{ PATTERNS.splice(PATTERNS.indexOf(bad), 1); }
	});
});

describe('公元前的农历年', ()=>{
	it('年号写「前…年」,不出 undefined', ()=>{
		expect(lunarYearSafe('undefined二〇二六年九月初十')).toBe('前二〇二六年九月初十');
		expect(lunarYearSafe('二〇二六年九月初十')).toBe('二〇二六年九月初十');
		const text = buildHuangliDay(-2026, 11, 13).lunar.text;
		expect(text).toMatch(/^前二〇二六年/);
		const en = toEn(text, 'calendar');
		expect(en).toMatch(/^2026 BCE, /);
		expect(CJK.test(en)).toBe(false);
	});
});
