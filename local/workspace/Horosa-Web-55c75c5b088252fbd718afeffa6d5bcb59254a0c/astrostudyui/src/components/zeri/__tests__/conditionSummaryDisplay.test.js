// 条件摘要的英文档口径:按字段逐项列,字段名 / 取值各成一段;中文档逐字用各技法手写摘要
import { conditionFieldSummary, conditionSummary } from '../../../divination/zeri/conditionGlyph';
import { INDIA_CONDITION_TYPES } from '../../../divination/zeri/indiaZeriConditionTypes';
import { displayLeafSummary, displayConditionSegs } from '../conditionSummaryDisplay';

const texts = (segs)=>segs.map((s)=>(s.glyph ? `[${s.title}]` : s.text));

describe('条件摘要 · 英文档按字段列', ()=>{
	it('选项字段取各自的选项名,字段名 / 冒号 / 取值各一段', ()=>{
		const segs = conditionFieldSummary({ type: 'day_kalam', params: { kind: 'rahu', mode: 'avoid' } }, INDIA_CONDITION_TYPES);
		expect(texts(segs)).toEqual(['日凶段(Rahu Kalam 类)', ' · ', '段', ': ', 'Rahu Kalam', ' · ', '判法', ': ', '避开该段']);
	});

	it('天星:星体出符号段、多选逐值一段、带括注的字段名去括注、未显示的字段不列', ()=>{
		const segs = conditionFieldSummary({ type: 'in_house', params: { planet: 'Jupiter', houses: [1, 10] } });
		const t = texts(segs);
		expect(segs.some((s)=>s.glyph)).toBe(true);
		expect(t.join('')).not.toMatch(/[（(]/);
		expect(t.filter((x)=>x === '/').length).toBe(1);
	});

	it('分组 / 未知类型不抛错', ()=>{
		expect(texts(conditionFieldSummary({ kind: 'group', children: [] }))).toEqual(['条件组']);
		expect(texts(conditionFieldSummary({ type: 'no_such', params: {} }))).toEqual(['no_such']);
	});

	it('中文档:各技法工作台与天星都用原来的手写摘要', ()=>{
		const school = { types: INDIA_CONDITION_TYPES, leafSummary: (leaf)=>`原摘要:${leaf.type}` };
		expect(displayLeafSummary(school, { type: 'day_kalam', params: {} })).toBe('原摘要:day_kalam');
		const leaf = { type: 'in_house', params: { planet: 'Jupiter', houses: [1] } };
		expect(displayConditionSegs(leaf)).toEqual(conditionSummary(leaf));
	});
});
