// 快捷键:写法 'mod+shift+o';mod = ⌘(非苹果键盘 = Ctrl)。只有一处监听,命令表里带 keys 的都从这里触发。
// 页面自己的按键优先(典籍 ⌘[ 回书架、验证页 ⌘S 保存…):它们处理过会 preventDefault,这里就不再接。
// 为了排在各页之后(页面的监听是后挂上的),每次按键先在捕获阶段把自己的监听挪到队尾。
import { listCommands, runCommand } from './registry';
import { dialogOpen } from '../openDialogs';

const MAC = typeof navigator !== 'undefined' ? /mac|iphone|ipad/i.test(`${navigator.platform || ''} ${navigator.userAgent || ''}`) : true;

export function parseKeys(keys){
	const parts = `${keys || ''}`.toLowerCase().split('+').filter(Boolean);
	return { mod: parts.indexOf('mod') >= 0, shift: parts.indexOf('shift') >= 0, alt: parts.indexOf('alt') >= 0, key: parts[parts.length - 1] || '' };
}

// 苹果键盘只认 ⌘:⌃N / ⌃K / ⌃O 是系统自带的文字编辑键(下一行 / 删到行尾 / 插一行),不能拿来换盘
const modPressed = (e)=>(MAC ? !!e.metaKey && !e.ctrlKey : !!(e.metaKey || e.ctrlKey));

// 同一枚键按住 Shift 时报的字不同('/' → '?'、'[' → '{'):连物理键位一起认
const CODE_OF = { '/': 'Slash', '[': 'BracketLeft', ']': 'BracketRight' };
export function eventMatches(e, keys){
	const k = parseKeys(keys);
	if(!k.key){ return false; }
	if(k.mod !== modPressed(e) || k.shift !== !!e.shiftKey || k.alt !== !!e.altKey){ return false; }
	return `${e.key || ''}`.toLowerCase() === k.key || (!!CODE_OF[k.key] && e.code === CODE_OF[k.key]);
}

// 给人看的写法:⇧⌘O(苹果键盘的通行次序:⌃⌥⇧⌘)/ Ctrl+Shift+O
export function formatKeys(keys){
	const k = parseKeys(keys);
	if(!k.key){ return ''; }
	const name = k.key.length === 1 ? k.key.toUpperCase() : k.key;
	if(MAC){ return `${k.alt ? '⌥' : ''}${k.shift ? '⇧' : ''}${k.mod ? '⌘' : ''}${name}`; }
	return [k.mod ? 'Ctrl' : '', k.alt ? 'Alt' : '', k.shift ? 'Shift' : '', name].filter(Boolean).join('+');
}

// 读屏用(aria-keyshortcuts 的规范写法)
export function ariaKeys(keys){
	const k = parseKeys(keys);
	if(!k.key){ return undefined; }
	return [k.mod ? (MAC ? 'Meta' : 'Control') : '', k.alt ? 'Alt' : '', k.shift ? 'Shift' : '', k.key.length === 1 ? k.key.toUpperCase() : k.key].filter(Boolean).join('+');
}

// 有弹窗 / 抽屉开着时,只认标了 overDialog 的命令(命令面板、快捷键一览):别在填表时把底下的页换掉
function onKeyDown(e){
	if(e.defaultPrevented || e.isComposing || e.repeat || !modPressed(e)){ return; }
	const hit = listCommands().find((c)=>c.keys && eventMatches(e, c.keys));
	if(!hit){ return; }
	if(dialogOpen() && !hit.overDialog){ return; }
	e.preventDefault();   // 认得的键一律吃掉:这条现在点不了时,也不让它落到系统的默认动作上
	if(!hit.disabled){ runCommand(hit.id); }
}

// 同一次按键可能既到了网页、又触发系统菜单里同键的那一项:网页已经见过的,菜单那一次不再算
const MENU_ECHO_MS = 500;
let lastPressed = null;   // { keys 命中的真按键事件, at }
let fromMenu = false;

let installs = 0;
function moveToEnd(e){
	if(!modPressed(e)){ return; }
	if(!fromMenu){ lastPressed = { key: e.key, code: e.code, metaKey: e.metaKey, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey, altKey: e.altKey, at: Date.now() }; }
	window.removeEventListener('keydown', onKeyDown);
	window.addEventListener('keydown', onKeyDown);
}

export function installCommandShortcuts(){
	if(typeof window === 'undefined'){ return ()=>{}; }
	installs += 1;
	if(installs === 1){
		window.addEventListener('keydown', moveToEnd, true);
		window.addEventListener('keydown', onKeyDown);
	}
	return ()=>{
		installs = Math.max(0, installs - 1);
		if(installs === 0){
			window.removeEventListener('keydown', moveToEnd, true);
			window.removeEventListener('keydown', onKeyDown);
		}
	};
}

// 系统菜单点了一条(桌面壳 eval 调用):带快捷键的按「按了那组键」处理 —— 页面自己的同键动作(如验证页 ⌘S)照样优先;其余直接执行
export function runMenuCommand(id){
	const cmd = listCommands().find((c)=>c.id === `${id}`);
	if(!cmd){ return false; }
	if(!cmd.keys){ return runCommand(cmd.id).ok; }
	if(lastPressed && Date.now() - lastPressed.at < MENU_ECHO_MS && eventMatches(lastPressed, cmd.keys)){ lastPressed = null; return true; }
	const k = parseKeys(cmd.keys);
	const target = document.activeElement || document.body || window;
	const ev = new KeyboardEvent('keydown', { key: k.key, code: CODE_OF[k.key] || '', metaKey: k.mod, shiftKey: k.shift, altKey: k.alt, bubbles: true, cancelable: true });
	fromMenu = true;
	try{ target.dispatchEvent(ev); }finally{ fromMenu = false; }
	return ev.defaultPrevented;
}
