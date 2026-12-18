// 择日条件卡:每一种条件、每一个选项拼出的描述,英文界面里都不剩中文;实际值按同一套拼法译
import * as tianxing from '../conditionTypes';
import * as bazi from '../baziZeriConditionTypes';
import * as huangli from '../huangliZeriConditionTypes';
import * as india from '../indiaZeriConditionTypes';
import * as liureng from '../liurengZeriConditionTypes';
import * as qimen from '../qimenConditionTypes';
import * as qizheng from '../qizhengZeriConditionTypes';
import * as taiyi from '../taiyiZeriConditionTypes';
import * as ziwei from '../ziweiZeriConditionTypes';
import * as sanshi from '../sanshiZeriConditionTypes';
import { zeriOptionEn } from '../optionEnglish';
import { toEn } from '../../../utils/scriptConvert/enConverter';

const CJK = /[㐀-鿿]/;
const en = (s, page)=>toEn(s, page ? `zeri ${page} glyphtext` : 'zeri glyphtext');
const registryOf = (m)=>Object.values(m).find((v)=>v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).some((x)=>x && typeof x.summary === 'function'));
const optionValues = (f, p)=>{
	const o = typeof f.options === 'function' ? f.options(p) : f.options;
	return Array.isArray(o) ? o.flatMap((x)=>(x && x.options) || [x]).map((x)=>(x && x.value !== undefined ? x.value : x)) : [];
};
// 缺省参数 + 每个字段逐个换成每个选项
function paramsOf(d){
	const base = JSON.parse(JSON.stringify(typeof d.defaults === 'function' ? d.defaults() : (d.defaults || {})));
	const list = [base];
	(typeof d.fields === 'function' ? d.fields(base) : (d.fields || [])).forEach((f)=>optionValues(f, base).forEach((v)=>list.push({ ...base, [f.key]: Array.isArray(base[f.key]) || /multi/.test(f.kind || '') ? [v] : v })));
	return list;
}

describe('择日条件的英文描述', ()=>{
	it.each([['天星', tianxing], ['八字', bazi], ['黄历', huangli], ['印占', india], ['六壬', liureng], ['奇门', qimen], ['七政', qizheng], ['太乙', taiyi], ['紫微', ziwei]])('%s:全部条件 × 全部选项不剩中文', (name, mod)=>{
		const reg = registryOf(mod);
		const left = [];
		let n = 0;
		Object.entries(reg).forEach(([id, d])=>{
			if(!d || typeof d.summary !== 'function'){ return; }
			paramsOf(d).forEach((p)=>{
				const s = `${d.summary(p) || ''}`;
				// 还没选取值时拼出的半截(「冲:」「落第宫」)不在卡片上出现:校验先拦
				if(!s || (typeof d.validate === 'function' && d.validate(p))){ return; }
				n += 1;
				// 单字八神(虎 / 蛇 / 地…)只在奇门页里认
				if(CJK.test(en(s, name === '奇门' ? 'dunjia' : ''))){ left.push(`${id}: ${s}`); }
			});
		});
		expect(n).toBeGreaterThan(0);
		expect(left).toEqual([]);
	});

	it.each([
		['日柱时柱支六合', 'Day and Hour branches in Six Harmony'],
		['三传净空', 'No Void in the Three Transmissions'],
		['天蓬落坎1宫/坤2宫', 'Tian Peng at Kan 1 / Kun 2'],
		['丙@坎1宫(全部)', 'Bing at Kan 1 (all)'],
		['木在午宫', 'Jupiter in Wu palace'],
		['命主:贪狼', 'Life Ruler: Tan Lang'],
		['太阳在官禄宫', 'Tai Yang in Career'],
	])('描述 %s', (zh, want)=>{ expect(en(zh)).toBe(want); });

	it.each([
		['2课上子(水)下甲寄寅(木)', '2nd Prognostication: upper Zi (Water), lower Jia lodged at Yin (Wood)'],
		['旬首甲子(遁戊)·符头甲子', 'Cycle Head Jia Zi (Dun Wu) · Fu Tou Jia Zi'],
		['坎1宫=丙、坤2宫=—', 'Kan 1 = Bing, Kun 2 = —'],
		['冲鼠((甲子)鼠) 煞北', 'Clashes Rat (Jia Zi), Sha North'],
		['年甲子 月乙丑 日丙寅 时丁卯', 'Year: Jia Zi; Month: Yi Chou; Day: Bing Yin; Hour: Ding Mao'],
	])('实际值 %s', (zh, want)=>{ expect(en(zh)).toBe(want); });

	it('已有现成译文的整条用现成的:普通说法不当成星曜的庙旺', ()=>{
		['水平', '木旺', '火旺', '水土同宫(默认)', '：默认', '：三合'].forEach((zh)=>{
			expect(toEn(zh, 'zeri')).toBe(toEn(zh));
			expect(toEn(zh, 'zeri bazi')).toBe(toEn(zh, 'bazi'));
		});
		expect(toEn('金弱', 'zeri')).toBe('Metal weak');
		expect(toEn('木旺', 'zeri guolao')).toBe('Jupiter: Prosperous');
		expect(toEn('：青龙/明堂', 'zeri')).toBe('Spirit: Qing Long / Ming Tang');
	});

	it('认不出的写法整串留中文,不出半中半英;别的页面不受影响', ()=>{
		expect(en('某某星在某某地方')).toBe('某某星在某某地方');
		expect(toEn('木在午宫', 'bazi')).not.toBe('Jupiter in Wu palace');
	});

	const PAGE = { 天星: 'astrochart', 八字: 'bazi', 黄历: 'calendar', 印占: 'indiachart', 六壬: 'liureng', 奇门: 'dunjia', 七政: 'guolao', 太乙: 'taiyi', 紫微: 'ziwei', 三式: 'sanshiunited' };
	const optionText = (label, siblings, field, page)=>zeriOptionEn(label, siblings, field) || toEn(label, `zeri ${page}`);
	it.each([['天星', tianxing], ['八字', bazi], ['黄历', huangli], ['印占', india], ['六壬', liureng], ['奇门', qimen], ['七政', qizheng], ['太乙', taiyi], ['紫微', ziwei], ['三式', sanshi]])('%s:参数表单的下拉选项不剩中文,同一组里也没有两个一样的', (name, mod)=>{
		const left = [];
		const same = [];
		Object.entries(registryOf(mod)).forEach(([id, d])=>{
			const base = JSON.parse(JSON.stringify(typeof d.defaults === 'function' ? d.defaults() : (d.defaults || {})));
			(typeof d.fields === 'function' ? d.fields(base) : (d.fields || [])).forEach((f)=>{
				const raw = typeof f.options === 'function' ? f.options(base) : f.options;
				const labels = Array.isArray(raw) ? raw.map((x)=>x.label) : [];
				const seen = new Map();
				labels.forEach((l)=>{
					const t = optionText(l, labels, f.label, PAGE[name]);
					if(CJK.test(t)){ left.push(`${id}/${f.label}: ${l}`); }
					if(seen.has(t) && seen.get(t) !== l){ same.push(`${id}/${f.label}: ${seen.get(t)} = ${l} → ${t}`); }
					seen.set(t, l);
				});
			});
		});
		expect(left).toEqual([]);
		expect(same).toEqual([]);
	});
	it('同一个字按所在的一组认:金星 / 五行,生肖虎 / 八神虎,亮度地 / 九地', ()=>{
		expect(zeriOptionEn('金', ['日', '月', '火', '水', '木', '金', '土'])).toBe('Venus');
		expect(zeriOptionEn('金', ['水', '木', '火', '金'], '局')).toBe('Metal');
		expect(zeriOptionEn('金', ['水', '金', '火', '木', '土'], '曜')).toBe('Venus');
		expect(zeriOptionEn('虎', ['鼠', '牛', '虎'])).toBe('Tiger');
		expect(zeriOptionEn('地', ['庙', '旺', '地', '平', '闲', '陷'])).toBe('Rooted');
		expect(toEn('虎', 'zeri calendar')).not.toBe('Bai Hu');
		expect(toEn('地', 'zeri ziwei')).not.toBe('Jiu Di');
		expect(toEn('虎', 'zeri dunjia')).toBe('Bai Hu');
	});
});
