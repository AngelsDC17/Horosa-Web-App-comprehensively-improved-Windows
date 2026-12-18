// 三式「相关人员」:输入的生年天干要进法奇门「必护天干」清单(与独立奇门页同形 { name, yearGan })
import { computeMethods } from '../main/compute';
import { computeProtect } from '../../dunjia/DunJiaFaCalc';

const parse = (text)=>computeMethods.applySanshiFaRelated({}, { faRelatedPeople: text }).faRelatedPeople;

describe('三式相关人员 → 法奇门必护天干', ()=>{
	test('汉字与拼音都认,逗号 / 空格 / 顿号分隔,非十干丢掉', ()=>{
		expect(parse('甲,丙')).toEqual([{ name: '相关人员1', yearGan: '甲' }, { name: '相关人员2', yearGan: '丙' }]);
		expect(parse('Jia, bing')).toEqual([{ name: '相关人员1', yearGan: '甲' }, { name: '相关人员2', yearGan: '丙' }]);
		expect(parse('癸')).toEqual([{ name: '', yearGan: '癸' }]);
		expect(parse('甲、子  xx 壬')).toEqual([{ name: '相关人员1', yearGan: '甲' }, { name: '相关人员2', yearGan: '壬' }]);
	});
	test('空输入 = 显式空数组(不回落独立页全局)', ()=>{
		expect(parse('')).toEqual([]);
		expect(parse('  ,  ')).toEqual([]);
	});
	test('解析结果确实出现在必护清单里(裸字符串会被整组跳过)', ()=>{
		const pan = { ganzhi: { day: '甲子', time: '丙寅' }, cells: [] };
		computeMethods.applySanshiFaRelated(pan, { faRelatedPeople: 'Geng, 辛' });
		const labels = computeProtect(pan, { chartCategory: 'shi' }).map((r)=>r.label || r.name || JSON.stringify(r));
		expect(labels.some((l)=>/生年干·相关人员1/.test(l))).toBe(true);
		expect(labels.some((l)=>/生年干·相关人员2/.test(l))).toBe(true);
	});
});
