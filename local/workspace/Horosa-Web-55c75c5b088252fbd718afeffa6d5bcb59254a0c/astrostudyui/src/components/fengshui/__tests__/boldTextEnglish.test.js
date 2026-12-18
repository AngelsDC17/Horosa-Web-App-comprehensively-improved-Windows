// 带 `**要点**` 的条文在英文档要先整句换、再切粗体:切开后的半句查不到对照,会整段留中文
import { renderInlineBold } from '../fengshuiRichText';
import { toEn } from '../../../utils/scriptConvert/enConverter';
import { JIAN_DEG_RULES, LIXIANG_TIYONG } from '../luopanTools';
import { applyScriptMode, UI_EN, SCRIPT_HANS, __resetScriptModeForTest, __setEnConverterForTest } from '../../../utils/scriptMode';

const CJK = /[㐀-鿿]/;
const flat = (n)=>(Array.isArray(n) ? n : [n]).map((x)=>(typeof x === 'string' ? x : x.props.children)).join('');

describe('风水条文的行内加粗 × 英文界面', ()=>{
	beforeEach(()=>{ __resetScriptModeForTest(); __setEnConverterForTest(toEn); });
	afterEach(()=>{ __resetScriptModeForTest(); __setEnConverterForTest(null); });

	test('英文档整句出英文且粗体还在;切回简体逐字复原', async ()=>{
		expect(LIXIANG_TIYONG).toContain('**');
		await applyScriptMode(UI_EN);
		const en = renderInlineBold(LIXIANG_TIYONG, 'k');
		expect(Array.isArray(en)).toBe(true);
		expect(en.some((x)=>x && x.type === 'strong')).toBe(true);
		expect(flat(en)).not.toMatch(CJK);
		expect(flat(en)).not.toContain('**');
		await applyScriptMode(SCRIPT_HANS);
		expect(flat(renderInlineBold(LIXIANG_TIYONG, 'k'))).toBe(LIXIANG_TIYONG.replace(/\*\*/g, ''));
	});

	test('兼向度数规则里带粗体的几条同样整句出英文', async ()=>{
		await applyScriptMode(UI_EN);
		const rows = JSON.stringify(JIAN_DEG_RULES).match(/"[^"]*\*\*[^"]*"/g) || [];
		expect(rows.length).toBeGreaterThan(0);
		rows.map((r)=>JSON.parse(r)).forEach((r)=>expect(flat(renderInlineBold(r, 'r'))).not.toMatch(CJK));
	});
});
