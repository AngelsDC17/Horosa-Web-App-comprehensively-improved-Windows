// AI 操作当前页:列得全、点得准、该拦的一律拦(删除 / 恢复 / 密钥 / 授权 / 确认框 / 密码框 / 没名字的)
import { scanControls, operateControl, previewControl, DENY_NAME_RE } from '../aiTools/pageControls';
import { registerBuiltinTools, runTool } from '../aiTools';
import { __resetToolsForTests } from '../aiTools/registry';
import { registerWorkspaceUi, __resetWorkspaceBridgeForTests } from '../aiTools/workspaceBridge';
import { registerCommands, __resetCommandsForTests } from '../commands/registry';

const wait = ()=>Promise.resolve();
const page = (html)=>{ document.body.innerHTML = `<div id="mainContent">${html}</div>`; };
// 真弹窗的壳:antd 把 data-* 放在 .ant-modal-root 上
const modal = (title, html, ok = true)=>document.body.insertAdjacentHTML('beforeend', `<div class="ant-modal-root"${ok ? ' data-agent-ok="1"' : ''}><div class="ant-modal-wrap"><div class="ant-modal"><div class="ant-modal-title">${title}</div>${html}</div></div></div>`);
const by = (r, name)=>r.controls.find((c)=>c.name === name);

beforeEach(()=>{ __resetToolsForTests(); __resetWorkspaceBridgeForTests(); __resetCommandsForTests(); registerBuiltinTools(); });

describe('列控件', ()=>{
	it('名字、种类、现值;别的页里藏着的不列', ()=>{
		page(`<button>起盘</button><button aria-pressed="true">相位线</button><div role="tab" aria-selected="true">信息</div>
			<label><input type="checkbox" checked>显示度数</label><input type="text" aria-label="姓名" value="甲">
			<div class="ant-tabs-tabpane-hidden"><button>别的页</button></div><div aria-hidden="true"><button>藏着</button></div>`);
		const r = scanControls();
		expect(r.controls.map((c)=>[c.kind, c.name])).toEqual([['button', '起盘'], ['button', '相位线'], ['tab', '信息'], ['checkbox', '显示度数'], ['text', '姓名']]);
		expect(by(r, '相位线').pressed).toBe(true); expect(by(r, '信息').selected).toBe(true); expect(by(r, '显示度数').checked).toBe(true); expect(by(r, '姓名').value).toBe('甲');
	});
	it('有窗口开着只看窗口里的', ()=>{
		page('<button>底下</button>');
		modal('星盘设置', '<button>完成</button>');
		const r = scanControls();
		expect(r.area).toBe('dialog'); expect(r.title).toBe('星盘设置'); expect(r.controls.map((c)=>c.name)).toEqual(['完成']);
	});
});

describe('操作', ()=>{
	it('点按钮 / 勾选到指定值 / 填字', async ()=>{
		const click = jest.fn(); const onInput = jest.fn();
		page('<button id="b">起盘</button><label><input id="c" type="checkbox">度数</label><input id="t" type="text" aria-label="姓名">');
		document.getElementById('b').addEventListener('click', click);
		document.getElementById('t').addEventListener('input', onInput);
		const r = scanControls();
		expect((await operateControl(by(r, '起盘').ref, undefined, { wait })).ok).toBe(true); expect(click).toHaveBeenCalledTimes(1);
		await operateControl(by(r, '度数').ref, 'true', { wait }); expect(document.getElementById('c').checked).toBe(true);
		await operateControl(by(r, '度数').ref, 'true', { wait }); expect(document.getElementById('c').checked).toBe(true);
		const done = await operateControl(by(r, '姓名').ref, '乙', { wait });
		expect(done.data.after.value).toBe('乙'); expect(onInput).toHaveBeenCalled();
	});
	it('编号过期 / 名字变了:不点,请重列', async ()=>{
		page('<button id="b">甲</button>');
		const ref = scanControls().controls[0].ref;
		document.getElementById('b').textContent = '删光';
		expect(await operateControl(ref, undefined, { wait })).toMatchObject({ ok: false, code: 'E_ARGS_INVALID' });
		expect((await operateControl('s999c1', undefined, { wait })).ok).toBe(false);
	});
	it.each([
		['删除', '<button>删除</button>'], ['清空', '<button>清空全部</button>'], ['恢复', '<button>恢复这一版</button>'], ['导入', '<button>导入命盘</button>'],
		['采纳提案', '<button>采纳</button>'], ['授权', '<button>允许这个客户端</button>'], ['悬停提示里写着删除', '<button title="删除这条" aria-label="更多"></button>'],
		['危险样式', '<button class="ant-btn-dangerous">继续</button>'], ['没有名字', '<button><svg></svg></button>'], ['密码框', '<input type="password" aria-label="口令">'],
		['选文件框', '<input type="file" aria-label="照片">'], ['外部链接', '<a href="https://example.com">官网</a>'],
		['确认框里的「确定」', '<div class="ant-popover ant-popconfirm"><button>确定</button></div>'], ['英文删除', '<button>Delete chart</button>'],
	])('拦住:%s', async (label, html)=>{
		page(html);
		const el = document.querySelector('#mainContent button, #mainContent input, #mainContent a');
		const click = jest.fn(); el.addEventListener('click', click);
		const row = scanControls().controls[0];
		expect(row.blocked).toBeTruthy();
		expect(await operateControl(row.ref, 'x', { wait })).toMatchObject({ ok: false, code: 'E_USER_ONLY' });
		expect(click).not.toHaveBeenCalled();
	});
	it('没写明开放的窗口(删除确认、回收站、授权…):一个控件都不给,先前列过的也点不了', async ()=>{
		page('<button id="b">起盘</button>');
		const ref = scanControls().controls[0].ref;
		const click = jest.fn(); document.getElementById('b').addEventListener('click', click);
		modal('删除命盘', '<button>确定</button>', false);
		expect(scanControls()).toMatchObject({ area: 'dialog', title: '删除命盘', controls: [], userOnly: true });
		page('<button id="b">起盘</button>'); const again = scanControls().controls[0].ref;
		modal('存储自检', '<button>找回</button>', false);
		expect(await operateControl(again, undefined, { wait })).toMatchObject({ ok: false, code: 'E_USER_ONLY' });
		expect((await operateControl(ref, undefined, { wait })).ok).toBe(false); expect(click).not.toHaveBeenCalled();
	});
	it('开放的窗口盖上来:底下先前列过的控件也点不到', async ()=>{
		page('<button id="b">起盘</button>');
		const ref = scanControls().controls[0].ref; const click = jest.fn(); document.getElementById('b').addEventListener('click', click);
		modal('星盘设置', '<button>完成</button>');
		expect(await operateControl(ref, undefined, { wait })).toMatchObject({ ok: false, code: 'E_ARGS_INVALID' }); expect(click).not.toHaveBeenCalled();
	});
	it('任务中心开着:自己的控件不列;用户在里面批准后,底下那一页仍点得到', async ()=>{
		page('<button id="b">起盘</button>');
		document.body.insertAdjacentHTML('beforeend', '<div class="ant-drawer ant-drawer-open"><div class="ant-drawer-mask"></div><div class="ant-drawer-content-wrapper" data-task-center-panel="1"><div class="ant-drawer-content"><button>提交</button><button>跳过</button></div></div></div>');
		const r = scanControls();
		expect(r.controls.map((c)=>c.name)).toEqual(['起盘']);
		expect((await operateControl(r.controls[0].ref, undefined, { wait })).ok).toBe(true);
	});
	it.each(['删', '找回', '放回', '并回', '卸掉图版', '全部采信', '拿掉', '以本机为准', '图片 PDF', 'Word', 'PNG'])('拦住:%s', (n)=>{
		page(`<button>${n}</button>`); expect(scanControls().controls[0].blocked).toBeTruthy();
	});
	it('长下拉:没画出来的选项翻着找', async ()=>{
		const all = Array.from({ length: 60 }, (x, i)=>`宫制${i}`);
		page('<div class="ant-select" aria-label="宫制"><div class="ant-select-selector"><input role="combobox" aria-controls="lst"></div></div>');
		document.body.insertAdjacentHTML('beforeend', '<div class="ant-select-dropdown"><div id="lst"></div><div class="rc-virtual-list-holder"></div></div>');
		const holder = document.querySelector('.rc-virtual-list-holder'); const picked = jest.fn();
		Object.defineProperty(holder, 'clientHeight', { value: 240 }); Object.defineProperty(holder, 'scrollHeight', { value: 60 * 24 });
		const draw = ()=>{ const from = Math.floor(holder.scrollTop / 24); holder.innerHTML = all.slice(from, from + 12).map((n)=>`<div class="ant-select-item-option">${n}</div>`).join(''); holder.querySelectorAll('.ant-select-item-option').forEach((o)=>o.addEventListener('click', ()=>picked(o.textContent))); };
		holder.addEventListener('scroll', draw); draw();
		const row = scanControls({ kind: 'select' }).controls[0];
		expect((await operateControl(row.ref, '宫制57', { wait })).ok).toBe(true); expect(picked).toHaveBeenCalledWith('宫制57');
		const miss = await operateControl(scanControls({ kind: 'select' }).controls[0].ref, '没有这个', { wait });
		expect(miss.ok).toBe(false); expect(miss.data.options.length).toBeGreaterThan(50);
	});
	it('审批预览:点哪个、现值、改成什么;点不了的当场退回', ()=>{
		page('<label><input type="checkbox" checked>度数</label><input type="text" aria-label="姓名" value="甲"><button>删除</button>');
		const r = scanControls();
		expect(previewControl(by(r, '度数').ref, 'false')).toEqual({ title: '操作「度数」', before: '开', after: '关' });
		expect(previewControl(by(r, '姓名').ref, '乙')).toEqual({ title: '操作「姓名」', before: '甲', after: '乙' });
		expect(previewControl(by(r, '删除').ref).reject.code).toBe('E_USER_ONLY');
		expect(previewControl('s999c1').reject.code).toBe('E_ARGS_INVALID');
	});
	it('常见的正常按钮名不误拦', ()=>{
		['此刻起课', '重算当前', '存为事盘', '相位线', '重置盘', '流年', '大运', '笔记', '显示星体', 'Recalculate', 'Aspects'].forEach((n)=>{ page(`<button>${n}</button>`); expect({ n, b: scanControls().controls[0].blocked }).toEqual({ n, b: undefined }); });
		expect(DENY_NAME_RE.test('Print')).toBe(true);
	});
});

describe('四件工具', ()=>{
	const open = (tab)=>registerWorkspaceUi({ currentRoute: ()=>({ tab, subTab: null }) });
	const ctx = { origin: 'mcp' };
	it('没有界面时如实说没就绪', async ()=>{
		for(const [n, a] of [['list_commands', {}], ['run_command', { command: 'nav.bazi' }], ['list_page_controls', {}], ['operate_page_control', { ref: 's1c1' }]]){
			// eslint-disable-next-line no-await-in-loop
			expect(await runTool(n, a, ctx)).toMatchObject({ ok: false, code: 'E_BRIDGE_UNAVAILABLE' });
		}
	});
	it('run_command 只执行换显示的;会换盘的指路去 operate_page_control;只能本人点的两条路都不行', async ()=>{
		open('bazi'); page('');
		const ui = jest.fn(); const write = jest.fn(); const user = jest.fn();
		registerCommands('t', [{ id: 'nav.x', title: '去', agent: 'ui', run: ui }, { id: 'chart.new', title: '新命盘', agent: 'write', run: write }, { id: 'export.pdf', title: '导出PDF', agent: 'user', run: user }]);
		expect((await runTool('run_command', { command: 'nav.x' }, ctx)).ok).toBe(true); expect(ui).toHaveBeenCalledTimes(1);
		expect((await runTool('run_command', { command: 'chart.new' }, ctx)).message).toContain('operate_page_control'); expect(write).not.toHaveBeenCalled();
		expect(await runTool('run_command', { command: 'export.pdf' }, ctx)).toMatchObject({ ok: false, code: 'E_USER_ONLY' });
		expect(await runTool('operate_page_control', { command: 'export.pdf' }, ctx)).toMatchObject({ ok: false, code: 'E_USER_ONLY' });
		expect(user).not.toHaveBeenCalled();
		const r = await runTool('operate_page_control', { command: 'chart.new' }, ctx);
		expect(r.ok).toBe(true); expect(write).toHaveBeenCalledTimes(1);
	});
	it('有窗口开着时不换底下的页', async ()=>{
		open('bazi'); page(''); const ui = jest.fn(); const palette = jest.fn();
		registerCommands('t', [{ id: 'nav.x', title: '去', agent: 'ui', run: ui }, { id: 'app.keys', title: '快捷键', agent: 'ui', overDialog: true, run: palette }]);
		modal('接口设置', '<button>保存</button>', false);
		expect(await runTool('run_command', { command: 'nav.x' }, ctx)).toMatchObject({ ok: false, code: 'E_ARGS_INVALID' }); expect(ui).not.toHaveBeenCalled();
		expect((await runTool('run_command', { command: 'app.keys' }, ctx)).ok).toBe(true);
		expect((await runTool('list_page_controls', {}, ctx)).data).toMatchObject({ userOnly: true, controls: [] });
	});
	it('AI 分析页不开放逐个点控件', async ()=>{
		open('aianalysis'); page('<button>发送</button>');
		expect(await runTool('list_page_controls', {}, ctx)).toMatchObject({ ok: false, code: 'E_USER_ONLY' });
		expect(await runTool('operate_page_control', { ref: 's1c1' }, ctx)).toMatchObject({ ok: false, code: 'E_USER_ONLY' });
	});
});
