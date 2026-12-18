// AI 操作整个界面的四件:命令表(list_commands / run_command)与眼前这一页的控件(list_page_controls / operate_page_control)。
// 分工:run_command 只执行「只换显示、不动数据」的命令(read 级 · 界面动作,自动执行);会起新的一课、换掉当前盘、打开存档表单的,
//   以及页面上的任何按钮 / 输入框 / 下拉,都走 operate_page_control(写入级:按用户定的审批档,记进动作账本)。
//   删除 / 清空 / 密钥 / 授权 / 采纳 / 导入导出 / 装更新与一切确认框,两条路都点不了(规则在 pageControls / 命令表的 agent 声明)。
import { GUIDE, ctxUi } from './_shared';
import { listCommands, findCommand, runCommand } from '../../commands/registry';
import { scanControls, operateControl, previewControl, openDialogTitle, currentToasts } from '../pageControls';
import { ensureNeutralMatcher, containsNeutral } from '../../scriptNeutralMatch';
import { spotlight } from '../../aiAgent/agentSpotlight';
import { AI_PAGE_KEY } from './navigateToTechnique';

const AGENT_NOTE = { ui: 'run_command 直接执行', write: '用 operate_page_control 的 command 参数执行(按审批档)', user: '只能用户本人点' };
const hasPage = (ctx)=>typeof document !== 'undefined' && typeof ctxUi(ctx).currentRoute === 'function';
const NO_PAGE = { ok: false, code: 'E_BRIDGE_UNAVAILABLE', message: '页面尚未就绪(没有打开的界面)' };
const routeOf = (ctx)=>{ const r = ctxUi(ctx).currentRoute() || {}; return { tab: r.tab || null, subTab: r.subTab || null }; };
// 有窗口开着时不换底下的页(与快捷键同一条规矩)
const behindDialog = (c)=>{ const t = c.overDialog ? '' : openDialogTitle(); return t ? { ok: false, code: 'E_ARGS_INVALID', message: `「${t}」还开着,底下的页先不动:请用户关掉它(或先用 operate_page_control 点它的关闭)再试` } : null; };
const settle = ()=>new Promise((r)=>setTimeout(r, 350));

export const listCommandsTool = {
	name: 'list_commands',
	level: 'read',
	category: 'workspace',
	undoKind: 'none',
	origins: ['in-app', 'mcp'],
	description: `列出软件现在能执行的全部命令(与用户按 ⌘K 看到的命令面板同一份:去哪一页、当前页的动作、命盘与事盘列表、设置、主题、帮助),每条带命令号与「谁能执行」。${GUIDE}:要替用户操作界面、又不知道有什么命令时先列。`,
	inputSchema: {
		type: 'object', additionalProperties: false,
		properties: {
			query: { type: 'string', maxLength: 40, description: '只列名字或别名含这个词的' },
			group: { type: 'string', enum: ['当前页', '前往', '命盘与事盘', '界面', '导出', '设置', '帮助'] },
		},
	},
	outputSchema: { type: 'object', required: ['route', 'commands'], properties: { route: { type: 'object' }, commands: { type: 'array', items: { type: 'object' } } } },
	async run(args, ctx){
		if(!hasPage(ctx)){ return NO_PAGE; }
		const q = `${args.query || ''}`.trim();
		if(q){ await ensureNeutralMatcher(); }   // 检索词繁简都认(与 list_records 同一口径)
		const rows = listCommands().filter((c)=>(!args.group || c.group === args.group) && (!q || containsNeutral(`${c.title} ${c.keywords} ${c.hint || ''} ${c.id}`, q)));
		const commands = rows.map((c)=>({ id: c.id, title: c.title, group: c.group, ...(c.hint ? { in: c.hint } : {}), ...(c.keys ? { shortcut: c.keys } : {}), by: c.agent, ...(c.disabled ? { disabled: true, why: c.disabledReason || '' } : {}) }));
		return { ok: true, data: { route: routeOf(ctx), legend: AGENT_NOTE, commands }, summary: `${commands.length} 条命令` };
	},
};

export const runCommandTool = {
	name: 'run_command',
	level: 'read',
	category: 'ui',
	undoKind: 'none',
	origins: ['in-app', 'mcp'],
	description: `执行一条界面命令(命令号取自 list_commands,by 为 ui 的才行):切页、上一页 / 下一页、打开列表或设置窗口、切换昼夜、打开操作手册等;不改任何数据。${GUIDE}:用户说「打开 / 切到 / 换成…」时用。`,
	inputSchema: { type: 'object', additionalProperties: false, required: ['command'], properties: { command: { type: 'string', minLength: 2, maxLength: 80, pattern: '^[a-zA-Z][a-zA-Z0-9._-]*$', description: '命令号,如 nav.bazi / view.theme / help.page' } } },
	async run(args, ctx){
		if(!hasPage(ctx)){ return NO_PAGE; }
		const c = findCommand(args.command);
		if(!c){ return { ok: false, code: 'E_ARGS_INVALID', message: `没有这条命令:${args.command}(先用 list_commands 列;当前页的动作换页后会变)` }; }
		if(c.agent === 'user'){ return { ok: false, code: 'E_USER_ONLY', message: `「${c.title}」只能用户本人点` }; }
		if(c.agent === 'write'){ return { ok: false, code: 'E_ARGS_INVALID', message: `「${c.title}」会换掉当前内容或要存东西:改用 operate_page_control,参数 command 填 ${c.id}` }; }
		const held = behindDialog(c);
		if(held){ return held; }
		const r = runCommand(c.id);
		if(!r.ok){ return { ok: false, code: r.reason === 'disabled' ? 'E_ARGS_INVALID' : 'E_TOOL_FAILED', message: r.reason === 'disabled' ? `「${c.title}」现在用不了:${c.disabledReason || '灰着'}` : `「${c.title}」没能执行:${r.message || ''}` }; }
		await settle();
		spotlight({ selector: '#mainContent', label: `AI 执行了「${c.title}」` });
		return { ok: true, data: { command: c.id, title: c.title, route: routeOf(ctx), messages: currentToasts() }, summary: `执行「${c.title}」`, message: `已执行「${c.title}」` };
	},
};

export const listPageControlsTool = {
	name: 'list_page_controls',
	level: 'read',
	category: 'workspace',
	undoKind: 'none',
	origins: ['in-app', 'mcp'],
	description: `列出用户眼前这一页(或最上面那个窗口)里能操作的控件:按钮、页签、单选、勾选、开关、下拉、输入框,带名字、现值与编号;标了 blocked 的只能用户本人点。${GUIDE}:专用工具做不到、要直接操作页面时先列,再用 operate_page_control。编号只在下次列出之前有效。`,
	inputSchema: {
		type: 'object', additionalProperties: false,
		properties: {
			query: { type: 'string', maxLength: 40, description: '只列名字含这个词的' },
			kind: { type: 'string', enum: ['button', 'tab', 'radio', 'checkbox', 'switch', 'select', 'text', 'menuitem', 'option', 'link', 'expand'] },
		},
	},
	outputSchema: { type: 'object', required: ['route', 'area', 'controls', 'total'], properties: { route: { type: 'object' }, area: { type: 'string' }, title: { type: 'string' }, controls: { type: 'array', items: { type: 'object' } }, total: { type: 'integer' }, userOnly: { type: 'boolean' } } },
	async run(args, ctx){
		if(!hasPage(ctx)){ return NO_PAGE; }
		const route = routeOf(ctx);
		if(route.tab === AI_PAGE_KEY){ return { ok: false, code: 'E_USER_ONLY', message: 'AI 分析页有自己的工具,不开放逐个点控件;换到别的页再列' }; }
		if(args.query){ await ensureNeutralMatcher(); }
		const r = scanControls({ query: args.query, kind: args.kind });
		if(r.userOnly){ return { ok: true, data: { route, ...r }, summary: `「${r.title || '眼前的窗口'}」要用户本人操作`, message: `「${r.title || '眼前的窗口'}」这个窗口只能由用户本人操作(确认、恢复、授权、密钥一类);请用户处理完再继续` }; }
		return { ok: true, data: { route, ...r }, summary: `${r.controls.length} 个控件${r.total > r.controls.length ? `(共 ${r.total},只列前 ${r.controls.length};用 query 缩小)` : ''}` };
	},
};

export const operatePageControlTool = {
	name: 'operate_page_control',
	level: 'additive',
	category: 'workspace',
	undoKind: 'none',
	origins: ['in-app', 'mcp'],
	description: `操作用户眼前这一页的一个控件(ref 取自 list_page_controls):点按钮、切页签、选单选、勾选、选下拉、填输入框;或执行一条会换掉当前内容的命令(command 取自 list_commands 里 by 为 write 的)。删除、清空、恢复、密钥、授权、导入导出、装更新与确认框一律点不了。${GUIDE}。回执带操作前后的值、打开的窗口与页面提示。`,
	inputSchema: {
		type: 'object', additionalProperties: false,
		properties: {
			ref: { type: 'string', maxLength: 24, pattern: '^s[0-9]+c[0-9]+$', description: '控件编号' },
			value: { type: 'string', maxLength: 2000, description: '下拉 = 选项上的字;输入框 = 要填的字;勾选与开关 = true / false;按钮、页签、单选不用给' },
			command: { type: 'string', maxLength: 80, pattern: '^[a-zA-Z][a-zA-Z0-9._-]*$', description: '命令号(与 ref 二选一)' },
		},
	},
	outputSchema: { type: 'object', properties: { name: { type: 'string' }, kind: { type: 'string' }, before: { type: 'object' }, after: {}, gone: { type: 'boolean' }, dialog: {}, messages: { type: 'array', items: { type: 'string' } }, route: { type: 'object' } } },
	// 审批卡上要看得见点的是哪个、改成什么;点不了的直接退回,不拿去问用户
	preview(args, ctx){
		if(!hasPage(ctx) || !!args.ref === !!args.command){ return null; }
		if(args.ref){ return previewControl(args.ref, args.value); }
		const c = findCommand(args.command);
		if(!c || c.agent === 'user'){ return null; }
		return { title: `执行「${c.title}」`, before: '', after: '' };
	},
	async run(args, ctx){
		if(!hasPage(ctx)){ return NO_PAGE; }
		if(!!args.ref === !!args.command){ return { ok: false, code: 'E_ARGS_INVALID', message: 'ref 与 command 给且只给一个' }; }
		if(args.command){
			const c = findCommand(args.command);
			if(!c){ return { ok: false, code: 'E_ARGS_INVALID', message: `没有这条命令:${args.command}(先用 list_commands 列)` }; }
			if(c.agent === 'user'){ return { ok: false, code: 'E_USER_ONLY', message: `「${c.title}」只能用户本人点` }; }
			const held = behindDialog(c);
			if(held){ return held; }
			const r = runCommand(c.id);
			if(!r.ok){ return { ok: false, code: r.reason === 'disabled' ? 'E_ARGS_INVALID' : 'E_TOOL_FAILED', message: r.reason === 'disabled' ? `「${c.title}」现在用不了:${c.disabledReason || '灰着'}` : `「${c.title}」没能执行:${r.message || ''}` }; }
			await settle();
			const dialog = openDialogTitle() || null;
			spotlight({ selector: '#mainContent', label: `AI 执行了「${c.title}」` });
			return { ok: true, data: { name: c.title, kind: 'command', dialog, messages: currentToasts(), route: routeOf(ctx) }, summary: `执行「${c.title}」`, message: `已执行「${c.title}」` };
		}
		if(routeOf(ctx).tab === AI_PAGE_KEY){ return { ok: false, code: 'E_USER_ONLY', message: 'AI 分析页有自己的工具,不开放逐个点控件' }; }
		const r = await operateControl(args.ref, args.value);
		if(!r.ok){ return r; }
		spotlight({ el: r.el, selector: '#mainContent', label: `AI 操作了「${r.data.name}」` });
		return { ok: true, data: { ...r.data, route: routeOf(ctx) }, summary: `操作「${r.data.name}」`, message: `已操作「${r.data.name}」` };
	},
};
