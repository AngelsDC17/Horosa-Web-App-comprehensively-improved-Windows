import { registerCommands, listCommands, findCommand, runCommand, __resetCommandsForTests } from '../commands/registry';
import { eventMatches, formatKeys, installCommandShortcuts, runMenuCommand } from '../commands/shortcuts';
import { visitPage, stepPage, canGoBack, canGoForward, __resetNavHistoryForTests } from '../commands/navHistory';

beforeEach(()=>{ __resetCommandsForTests(); __resetNavHistoryForTests(); document.body.innerHTML = ''; });

describe('登记与执行', ()=>{
	it('按组序列出;没声明谁能执行的 = 只能用户点;缺名字 / 缺动作的不收', ()=>{
		registerCommands('a', [{ id: 'x.help', title: '帮', group: '帮助', run(){} }, { id: 'x.bad', title: '没动作' }]);
		registerCommands('b', ()=>[{ id: 'x.page', title: '页', group: '当前页', agent: 'ui', run(){} }]);
		expect(listCommands().map((c)=>c.id)).toEqual(['x.page', 'x.help']);
		expect(findCommand('x.help').agent).toBe('user');
	});
	it('某个登记方抛错不拖累别的;注销只注销自己那一份', ()=>{
		registerCommands('boom', ()=>{ throw new Error('x'); });
		const off = registerCommands('a', [{ id: 'x.a', title: 'a', run(){} }]);
		registerCommands('a', [{ id: 'x.b', title: 'b', run(){} }]);
		off();
		expect(listCommands().map((c)=>c.id)).toEqual(['x.b']);
	});
	it('执行结果如实:没有 / 灰着 / 抛错', ()=>{
		registerCommands('a', [{ id: 'x.off', title: 'a', disabled: true, run(){} }, { id: 'x.err', title: 'b', run(){ throw new Error('坏了'); } }, { id: 'x.ok', title: 'c', run(){} }]);
		expect(runCommand('nope').reason).toBe('not-found');
		expect(runCommand('x.off').reason).toBe('disabled');
		expect(runCommand('x.err')).toMatchObject({ ok: false, reason: 'failed', message: '坏了' });
		expect(runCommand('x.ok').ok).toBe(true);
	});
});

describe('快捷键', ()=>{
	const press = (init, target)=>{ const e = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }); (target || document.body).dispatchEvent(e); return e; };
	it('修饰键要一致;按住 Shift 报别的字也认(⇧⌘/ 报「?」)', ()=>{
		expect(eventMatches({ key: 'k', metaKey: true }, 'mod+k')).toBe(true);
		expect(eventMatches({ key: 'K', metaKey: true, shiftKey: true }, 'mod+k')).toBe(false);
		expect(eventMatches({ key: '?', code: 'Slash', metaKey: true, shiftKey: true }, 'mod+shift+/')).toBe(true);
		expect(formatKeys('mod+shift+o')).toMatch(/O$/);
	});
	it('苹果键盘只认 ⌘:⌃K / ⌃N / ⌃O 留给系统的文字编辑', ()=>{
		Object.defineProperty(window.navigator, 'platform', { value: 'MacIntel', configurable: true });
		jest.resetModules();
		const m = require('../commands/shortcuts');
		delete window.navigator.platform;
		expect(m.eventMatches({ key: 'k', metaKey: true }, 'mod+k')).toBe(true);
		expect(m.eventMatches({ key: 'k', ctrlKey: true }, 'mod+k')).toBe(false);
		expect(m.eventMatches({ key: 'k', ctrlKey: true, metaKey: true }, 'mod+k')).toBe(false);
	});
	it('页面自己处理过的键不再接(哪怕页面的监听挂得更晚)', ()=>{
		const run = jest.fn();
		registerCommands('a', [{ id: 'x.save', title: '存', keys: 'mod+s', run }]);
		const off = installCommandShortcuts();
		expect(press({ key: 's', metaKey: true }).defaultPrevented).toBe(true);
		expect(run).toHaveBeenCalledTimes(1);
		const late = (e)=>e.preventDefault();
		window.addEventListener('keydown', late);
		press({ key: 's', metaKey: true });
		expect(run).toHaveBeenCalledTimes(1);
		window.removeEventListener('keydown', late);
		off();
		press({ key: 's', metaKey: true });
		expect(run).toHaveBeenCalledTimes(1);
	});
	it('有弹窗开着时只认标了 overDialog 的', ()=>{
		const a = jest.fn(); const b = jest.fn();
		registerCommands('a', [{ id: 'x.a', title: 'a', keys: 'mod+n', run: a }, { id: 'x.b', title: 'b', keys: 'mod+k', overDialog: true, run: b }]);
		const off = installCommandShortcuts();
		document.body.innerHTML = '<div class="ant-modal-wrap"></div>';
		press({ key: 'n', metaKey: true }); press({ key: 'k', metaKey: true });
		expect(a).not.toHaveBeenCalled(); expect(b).toHaveBeenCalledTimes(1);
		off();
	});
	it('系统菜单:有快捷键的当按键处理(页面同键动作优先),没有的直接执行', ()=>{
		const a = jest.fn(); const b = jest.fn();
		registerCommands('a', [{ id: 'x.a', title: 'a', keys: 'mod+s', run: a }, { id: 'x.b', title: 'b', run: b }]);
		const off = installCommandShortcuts();
		expect(runMenuCommand('x.a')).toBe(true); expect(a).toHaveBeenCalledTimes(1);
		expect(runMenuCommand('x.b')).toBe(true); expect(b).toHaveBeenCalledTimes(1);
		expect(runMenuCommand('nope')).toBe(false);
		// 同一次按键网页已经见过:菜单那一次不再跑;隔一会儿再点菜单照常
		press({ key: 's', metaKey: true }); expect(a).toHaveBeenCalledTimes(2);
		runMenuCommand('x.a'); expect(a).toHaveBeenCalledTimes(2);
		runMenuCommand('x.a'); expect(a).toHaveBeenCalledTimes(3);
		off();
	});
});

describe('上一页 / 下一页', ()=>{
	it('来回走;中途去了新页就丢掉后面的', ()=>{
		visitPage('a'); visitPage('b', 'x'); visitPage('c');
		expect(canGoBack()).toBe(true); expect(canGoForward()).toBe(false);
		expect(stepPage(-1)).toEqual({ tab: 'b', sub: 'x' });
		visitPage('b'); visitPage('b', 'x');
		expect(canGoForward()).toBe(true);
		expect(stepPage(-1)).toEqual({ tab: 'a', sub: null });
		visitPage('a'); visitPage('d');
		expect(canGoForward()).toBe(false);
		expect(stepPage(1)).toBe(null);
		expect(stepPage(-1)).toEqual({ tab: 'a', sub: null });
	});
});
