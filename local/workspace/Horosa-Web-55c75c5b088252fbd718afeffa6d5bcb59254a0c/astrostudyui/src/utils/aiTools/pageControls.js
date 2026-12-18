// 当前页控件的读与操作(AI 工具 list_page_controls / operate_page_control 用;与用户用键盘、读屏软件看到的是同一批控件)。
// 范围:眼前这一页的工作区 + 开着的弹窗 / 抽屉 / 下拉;看不见的、别的页里藏着的一律不列。
// 永不代点(DENY,列出时标 blocked 并说明,操作时再判一遍):
//   删除 / 清空 / 覆盖 / 恢复 / 撤销一类,密钥与授权,采纳 / 批准提案,导入导出与装更新,确认框里的任何按钮,密码框与选文件框,
//   没有名字的控件(不知道点下去是什么),整个 AI 分析页(它有自己的工具),通往外部网站的链接。
// 弹窗 / 抽屉**缺省只归用户本人**:窗口件上写了 data-agent-ok 的才向 AI 开放(排盘设置、选地点、查表、列表一类)。
//   删除确认、回收站、备份、接口与授权表单、任务中心的提问与审批都不写 —— 新加的窗口忘了想这件事,也只是 AI 点不了,不会越权。
import { readOriginalText } from '../scriptMode';
import { containsNeutral } from '../scriptNeutralMatch';
import { openDialogs } from '../openDialogs';

export const DENY_NAME_RE = /删|清空|清除|清理|移除|移出|移入回收站|回收站|彻底|恢复|还原|重置|复位|覆盖|替换|撤销|撤回|归档|放弃|丢弃|合并|注销|退出登录|断开|密钥|令牌|口令|密码|授权|允许|批准|采纳|放行|信任|同意|安装|更新|升级|导入|导出|备份|下载|上传|找回|放回|并回|并入|卸掉|卸载|解除|采信|拿掉|丢掉|以本机为准|购买|付款|打印|\b(delete|remove|clear|erase|reset|restore|revert|overwrite|replace|undo|archive|discard|merge|sign out|log ?out|api key|token|password|authori[sz]e|allow|approve|accept|trust|install|update|upgrade|import|export|back ?up|download|upload|buy|pay|print)\b/i;
// 只写文件格式的按钮 = 导出(「图片 PNG」「Word」)
const EXPORT_NAME_RE = /\b(PNG|JPG|SVG|PDF|CSV|JSON|TXT|ZIP|Word)\b/;
// 名字里虽有上面的字、其实只是换显示或重算当前盘的:放行
const ALLOW_NAME_RE = /^(重置盘|更新时间|恢复默认视角)$/;
export const DENY_ZONE = '.ant-modal-confirm, .ant-popconfirm, .ant-popover-message, [role="alertdialog"], [data-agent-deny]';
const CONTROL_SEL = 'button, [role="button"], [role="tab"], [role="radio"], [role="checkbox"], [role="switch"], [role="menuitem"], [role="menuitemradio"], [role="option"], [role="combobox"], input, textarea, select, summary, a[href], .ant-select';
const TEXT_INPUT = /^(|text|search|number|tel|email|url|date|time|datetime-local)$/i;
const MAX_LIST = 400;

const laidOut = ()=>typeof document !== 'undefined' && document.documentElement.getClientRects().length > 0;
export function isShown(el){
	if(!el || !el.isConnected){ return false; }
	if(el.closest('.ant-tabs-tabpane-hidden, [hidden], .ant-dropdown-hidden, .ant-select-dropdown-hidden, .ant-popover-hidden, .ant-modal-wrap[style*="display: none"]')){ return false; }
	// aria-hidden 的祖先:切走的页、装饰件(读屏也看不到)
	if(el.closest('[aria-hidden="true"]')){ return false; }
	return !(laidOut() && el.getClientRects().length === 0);
}

const squeeze = (s)=>`${s || ''}`.replace(/\s+/g, ' ').trim();
// 控件的名字(简体原文):aria-label → aria-labelledby → 关联的 label → 自己的字 → 占位提示 / 悬停提示
export function controlName(el){
	const by = el.getAttribute('aria-labelledby');
	const own = squeeze(readAttr(el, 'aria-label'))
		|| squeeze(by ? by.split(/\s+/).map((id)=>{ const n = document.getElementById(id); return n ? originalText(n) : ''; }).join(' ') : '')
		|| squeeze(el.id ? originalText(document.querySelector(`label[for="${cssEsc(el.id)}"]`)) : '');
	if(own){ return own.slice(0, 80); }
	const isField = /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.classList.contains('ant-select');
	if(!isField){ const t = squeeze(originalText(el)); if(t){ return t.slice(0, 80); } }
	const wrap = isField ? el.closest('label') : null;
	const inner = el.classList.contains('ant-select') ? el.querySelector('input') : null;
	return squeeze(readAttr(inner, 'aria-label') || originalText(wrap) || rowLabel(el) || readAttr(el, 'placeholder') || readAttr(el, 'title')).slice(0, 80);
}
function cssEsc(s){ return `${s}`.replace(/["\\]/g, '\\$&'); }
function originalText(node){ return node ? readOriginalText(node, (n)=>n.textContent || '') : ''; }
function readAttr(el, k){ return el ? readOriginalText(el, (n)=>n.getAttribute(k) || '') : ''; }
// 设置行:控件本身没有名字时,取同一行的标签字
function rowLabel(el){
	const row = el.closest('.xq-setting-row, .ant-form-item');
	const lab = row && row.querySelector('.xq-setting-row-label, .ant-form-item-label, label');
	return lab ? originalText(lab) : '';
}

export function controlKind(el){
	const role = el.getAttribute('role');
	if(el.classList.contains('ant-select')){ return 'select'; }
	if(role === 'tab'){ return 'tab'; }
	if(role === 'switch'){ return 'switch'; }
	if(role === 'menuitem' || role === 'menuitemradio'){ return 'menuitem'; }
	if(role === 'option'){ return 'option'; }
	if(el.tagName === 'INPUT'){
		const t = (el.getAttribute('type') || '').toLowerCase();
		if(t === 'radio'){ return 'radio'; }
		if(t === 'checkbox'){ return 'checkbox'; }
		return TEXT_INPUT.test(t) ? 'text' : t;   // password / file / hidden …原样报,DENY 里拦
	}
	if(role === 'radio'){ return 'radio'; }
	if(role === 'checkbox'){ return 'checkbox'; }
	if(el.tagName === 'TEXTAREA'){ return 'text'; }
	if(el.tagName === 'SELECT'){ return 'select'; }
	if(el.tagName === 'A'){ return 'link'; }
	if(el.tagName === 'SUMMARY'){ return 'expand'; }
	return 'button';
}

export function controlState(el, kind){
	const pressed = el.getAttribute('aria-pressed'); const expanded = el.getAttribute('aria-expanded');
	const out = {};
	if(kind === 'radio' || kind === 'checkbox'){ out.checked = el.tagName === 'INPUT' ? !!el.checked : el.getAttribute('aria-checked') === 'true'; }
	else if(kind === 'switch'){ out.checked = el.getAttribute('aria-checked') === 'true'; }
	else if(kind === 'tab' || kind === 'option'){ out.selected = el.getAttribute('aria-selected') === 'true'; }
	else if(kind === 'select'){ out.value = squeeze(el.tagName === 'SELECT' ? (el.selectedOptions[0] || {}).textContent : originalText(el.querySelector('.ant-select-selection-item'))); }
	else if(kind === 'text'){ out.value = `${el.value || ''}`.slice(0, 200); }
	if(pressed !== null && pressed !== undefined){ out.pressed = pressed === 'true'; }
	if(expanded !== null && expanded !== undefined && kind !== 'select'){ out.expanded = expanded === 'true'; }
	return out;
}
const isDisabled = (el)=>!!(el.disabled || el.getAttribute('aria-disabled') === 'true' || el.classList.contains('ant-select-disabled') || el.closest('fieldset[disabled]'));

const deniedWord = (t)=>DENY_NAME_RE.test(t) || EXPORT_NAME_RE.test(t);
// 不许代点的理由(空串 = 可以)
export function blockedReason(el, kind, name){
	if(el.closest(DENY_ZONE)){ return '确认框要用户本人点'; }
	if(kind === 'password' || kind === 'file' || kind === 'hidden'){ return '密码框与选文件框要用户本人操作'; }
	if(kind === 'link' && !/^(#|javascript:)/i.test(el.getAttribute('href') || '')){ return '通往别处的链接要用户本人打开'; }
	if(!name){ return '这个控件没有名字,不知道点下去是什么'; }
	if(el.classList.contains('ant-btn-dangerous') || el.closest('.ant-btn-dangerous, .ant-dropdown-menu-item-danger')){ return '危险操作要用户本人点'; }
	if(!ALLOW_NAME_RE.test(name) && deniedWord(`${name} ${readAttr(el, 'title')}`)){ return '删除、恢复、密钥、导入导出、装更新一类要用户本人点'; }
	return '';
}

// 扫描根:有窗口开着时只看最上面那个(底下的用户也点不到),外加开着的下拉;否则是工作区。
// 最上面那个没向 AI 开放 → 一个控件都不给(userOnly)。任务中心当它不在:用户在那里批准「点页面上的某个控件」,批完要点的仍是底下那一页;它自己的控件永远不列。
const isTaskCenter = (el)=>!!el.querySelector('[data-task-center-panel]');
export function controlRoots(){
	const shown = (sel)=>Array.from(document.querySelectorAll(sel)).filter((el)=>isShown(el));
	const all = openDialogs().filter((el)=>!el.querySelector('.horosa-palette'));
	const dialogs = all.filter((el)=>!isTaskCenter(el));
	const pops = dialogs.length < all.length ? [] : shown('.ant-dropdown, .ant-select-dropdown, .ant-popover').filter((el)=>!el.classList.contains('ant-popover') || !!el.querySelector(CONTROL_SEL));
	if(dialogs.length){
		const top = dialogs[dialogs.length - 1];
		const ok = !!(top.closest('[data-agent-ok]') || top.querySelector('[data-agent-ok]'));
		return ok ? { roots: [top].concat(pops), area: 'dialog', top } : { roots: [], area: 'dialog', top, userOnly: true };
	}
	const main = document.getElementById('mainContent');
	return { roots: (main ? [main] : []).concat(pops), area: 'page', top: null };
}
export const openDialogTitle = ()=>{ const { area, top } = controlRoots(); return area === 'dialog' ? (dialogTitle(top) || '一个窗口') : ''; };

let lastScan = new Map();   // ref → { el, kind, name }
let scanSeq = 0;

export function scanControls(filter){
	const f = filter || {};
	const { roots, area, top, userOnly } = controlRoots();
	lastScan = new Map();
	scanSeq += 1;
	const rows = [];
	const seen = new Set();
	roots.forEach((root)=>root.querySelectorAll(CONTROL_SEL).forEach((el)=>{
		if(seen.has(el) || !isShown(el)){ return; }
		seen.add(el);
		// 同一控件只报一次:ant-select 里的 input、tab 里的 button、label 里的 radio 外壳
		if(el.tagName !== 'INPUT' || !el.closest('.ant-select')){ /* 留下 */ }else{ return; }
		if(el.getAttribute('role') !== 'tab' && el.closest('[role="tab"]')){ return; }
		if((el.getAttribute('role') === 'combobox') && el.closest('.ant-select') && !el.classList.contains('ant-select')){ return; }
		const kind = controlKind(el);
		const name = controlName(el);
		rows.push({ el, kind, name });
	}));
	const q = squeeze(f.query);
	const picked = rows.filter((r)=>(!f.kind || r.kind === f.kind) && (!q || containsNeutral(r.name, q)));
	const controls = picked.slice(0, MAX_LIST).map((r, i)=>{
		const ref = `s${scanSeq}c${i + 1}`;
		lastScan.set(ref, r);
		const blocked = blockedReason(r.el, r.kind, r.name);
		return { ref, kind: r.kind, name: r.name, ...controlState(r.el, r.kind), ...(isDisabled(r.el) ? { disabled: true } : {}), ...(blocked ? { blocked } : {}) };
	});
	return { area, title: dialogTitle(top), controls, total: picked.length, ...(userOnly ? { userOnly: true } : {}) };
}
function dialogTitle(root){
	if(!root){ return ''; }
	const t = root.querySelector('.ant-modal-title, .ant-drawer-title');
	return squeeze(originalText(t)).slice(0, 80);
}

const sleep = (ms)=>new Promise((r)=>setTimeout(r, ms));
function setNativeValue(el, value){
	const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
	Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
	el.dispatchEvent(new Event('input', { bubbles: true }));
	el.dispatchEvent(new Event('change', { bubbles: true }));
}
// 提示条上的字:操作完把它一起回给调用方(页面说「已保存」「先起盘」…)
export function currentToasts(){
	return Array.from(document.querySelectorAll('.ant-message-notice, .ant-notification-notice')).map((n)=>squeeze(originalText(n)).slice(0, 200)).filter(Boolean);
}

async function pickOption(el, want, wait){
	const sel = el.querySelector('.ant-select-selector') || el;
	sel.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 }));
	await wait(120);
	const input = el.querySelector('input[aria-controls], input[role="combobox"]');
	const listId = input && (input.getAttribute('aria-controls') || input.getAttribute('aria-owns'));
	const byId = listId ? document.getElementById(listId) : null;
	const box = (byId && byId.closest('.ant-select-dropdown')) || Array.from(document.querySelectorAll('.ant-select-dropdown')).filter(isShown).pop();
	// 长下拉只画出看得见的十几项(虚拟列表):一屏一屏往下翻着找,翻到底为止
	const holder = box && box.querySelector('.rc-virtual-list-holder');
	if(holder){ holder.scrollTop = 0; holder.dispatchEvent(new Event('scroll')); await wait(40); }
	const names = [];
	let target = null;
	for(let step = 0; step < 200 && box; step += 1){
		const opts = Array.from(box.querySelectorAll('.ant-select-item-option'));
		const here = opts.map((o)=>squeeze(originalText(o)));
		here.forEach((n)=>{ if(names.indexOf(n) < 0){ names.push(n); } });
		let i = here.findIndex((n)=>n === want);
		if(i < 0){ i = here.findIndex((n)=>n.toLowerCase() === want.toLowerCase()); }
		if(i >= 0){ target = opts[i]; break; }
		if(!holder || holder.scrollTop + holder.clientHeight >= holder.scrollHeight - 1){ break; }
		holder.scrollTop += Math.max(24, holder.clientHeight - 32);
		holder.dispatchEvent(new Event('scroll'));
		await wait(40);   // eslint-disable-line no-await-in-loop
	}
	if(!target || target.classList.contains('ant-select-item-option-disabled')){
		sel.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 }));   // 收起
		return { ok: false, options: names.slice(0, 80) };
	}
	target.click();
	return { ok: true };
}

// 这个编号现在还能不能点:能 → { hit };不能 → { ok: false, code, message }。只看不动(审批预览也用它)
export function checkControl(ref, value){
	const hit = lastScan.get(`${ref}`);
	if(!hit){ return { ok: false, code: 'E_ARGS_INVALID', message: '没有这个控件编号:先用 list_page_controls 列一遍再操作(每次列出后旧编号作废)' }; }
	const { el, kind, name } = hit;
	if(!isShown(el) || controlName(el) !== name){ return { ok: false, code: 'E_ARGS_INVALID', message: `「${name}」已经不在眼前了(页面变了):重新列一遍再操作` }; }
	const { roots, userOnly, top } = controlRoots();
	if(userOnly){ return { ok: false, code: 'E_USER_ONLY', message: `「${dialogTitle(top) || '眼前的窗口'}」要用户本人操作;关掉之后再继续` }; }
	if(!roots.some((r)=>r.contains(el))){ return { ok: false, code: 'E_ARGS_INVALID', message: `「${name}」被打开的窗口挡住了:重新列一遍再操作` }; }
	const blocked = blockedReason(el, kind, name);
	if(blocked){ return { ok: false, code: 'E_USER_ONLY', message: `「${name || '(没有名字)'}」不能由 AI 点:${blocked}` }; }
	if(isDisabled(el)){ return { ok: false, code: 'E_ARGS_INVALID', message: `「${name}」现在点不了(灰着)` }; }
	// 选项里也可能有「清空 / 删除」(批量操作一类的下拉)
	if(value !== undefined && value !== null && kind === 'select' && !ALLOW_NAME_RE.test(`${value}`.trim()) && deniedWord(`${value}`)){ return { ok: false, code: 'E_USER_ONLY', message: `选项「${value}」要用户本人选` }; }
	return { ok: true, hit };
}

// 给审批看的:点哪个、现在是什么、要改成什么
export function previewControl(ref, value){
	const c = checkControl(ref, value);
	if(!c.ok){ return { title: '操作页面', reject: { code: c.code, message: c.message } }; }
	const { el, kind, name } = c.hit;
	const now = controlState(el, kind);
	const cur = now.value !== undefined ? now.value : (now.checked === undefined ? '' : (now.checked ? '开' : '关'));
	const want = kind === 'checkbox' || kind === 'switch' ? (value === undefined || value === null ? !now.checked : wantOn(value)) : null;
	const next = want === null ? (value === undefined || value === null ? '点一下' : `${value}`) : (want ? '开' : '关');
	return { title: `操作「${name}」`, before: cur, after: next };
}
const wantOn = (v)=>v === true || /^(true|on|1|开|是)$/i.test(`${v}`);

// 操作一个控件。回 { ok, code?, message?, data? };错误码只用目录里已有的
export async function operateControl(ref, value, opts){
	const wait = (opts && opts.wait) || sleep;
	const c = checkControl(ref, value);
	if(!c.ok){ return c; }
	const { el, kind, name } = c.hit;
	const before = controlState(el, kind);
	const has = value !== undefined && value !== null;
	if(kind === 'text'){
		if(!has){ return { ok: false, code: 'E_ARGS_INVALID', message: `「${name}」是输入框,要给 value` }; }
		if(el.readOnly){ return { ok: false, code: 'E_ARGS_INVALID', message: `「${name}」是只读的` }; }
		el.focus();
		setNativeValue(el, `${value}`);
		if(el.tagName === 'INPUT'){ el.blur(); }
	}else if(kind === 'select'){
		if(!has){ return { ok: false, code: 'E_ARGS_INVALID', message: `「${name}」是下拉,要给 value(选项上的字)` }; }
		if(el.tagName === 'SELECT'){
			const o = Array.from(el.options).find((x)=>squeeze(x.textContent) === `${value}`.trim());
			if(!o){ return { ok: false, code: 'E_ARGS_INVALID', message: `「${name}」没有这个选项`, data: { options: Array.from(el.options).map((x)=>squeeze(x.textContent)).slice(0, 40) } }; }
			el.value = o.value; el.dispatchEvent(new Event('change', { bubbles: true }));
		}else{
			const r = await pickOption(el, `${value}`.trim(), wait);
			if(!r.ok){ return { ok: false, code: 'E_ARGS_INVALID', message: `「${name}」没有选项「${value}」`, data: { options: r.options } }; }
		}
	}else if(kind === 'checkbox' || kind === 'switch'){
		const want = has ? wantOn(value) : !before.checked;
		if(want !== before.checked){ el.click(); }
	}else{
		el.click();
	}
	await wait(350);
	const still = isShown(el);
	const after = still ? controlState(el, kind) : null;
	const { area, top } = controlRoots();
	return { ok: true, el: still ? el : null, data: { name, kind, before, after, gone: !still, dialog: area === 'dialog' ? (dialogTitle(top) || '已打开一个窗口') : null, messages: currentToasts() } };
}

export function __resetPageControlsForTests(){ lastScan = new Map(); }
