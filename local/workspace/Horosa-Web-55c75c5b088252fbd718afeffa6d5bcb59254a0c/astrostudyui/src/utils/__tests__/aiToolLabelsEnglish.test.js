// AI 工具名与两段能力说明在英文界面里要整段是英文(新工具加进目录忘了配英文名,整段说明都会留中文)
import { toEn } from '../scriptConvert/enConverter';
import { AGENT_TOOL_LABELS } from '../aiTools/labels';
import { agentAbilityCopy, mcpConfirmCopy } from '../aiTools/abilityCopy';
import { registerBuiltinTools, listTools } from '../aiTools';

const CJK = /[㐀-鿿]/;
it('每个 AI 工具名都有英文', ()=>{
	expect(Object.keys(AGENT_TOOL_LABELS).filter((k)=>CJK.test(toEn(AGENT_TOOL_LABELS[k], 'aianalysis')))).toEqual([]);
});
it('能力说明与外部连接说明整段译全', ()=>{
	registerBuiltinTools();
	const defs = listTools();
	expect(defs.length).toBeGreaterThan(10);
	[`开启后,${agentAbilityCopy(defs)}。默认关闭。`, mcpConfirmCopy(defs)].forEach((s)=>expect(toEn(s, 'aianalysis')).not.toMatch(CJK));
});
