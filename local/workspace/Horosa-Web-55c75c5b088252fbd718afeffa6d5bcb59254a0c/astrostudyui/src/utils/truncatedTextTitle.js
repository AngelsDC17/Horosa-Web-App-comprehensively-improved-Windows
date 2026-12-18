// 放不下而被「…」截掉的字,悬停或键盘停在上面时看得到全文 —— 全站一处生效(样式里写了 ellipsis 的地方都算,不用逐处加 title)。
// 只在真的被截掉时才给;自己(或外层控件)已有悬停说明的不动;移开即撤,不留痕。
const MARK = 'data-full-text';
const MAX = 600;

function clipped(el){
	const cs = window.getComputedStyle(el);
	if(cs.textOverflow === 'ellipsis' && cs.overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 1){ return true; }
	const clamp = cs.webkitLineClamp;
	return !!clamp && clamp !== 'none' && el.scrollHeight > el.clientHeight + 1;
}
function textOfField(el){
	return el.tagName === 'INPUT' ? '' : `${el.textContent || ''}`.replace(/\s+/g, ' ').trim();   // 显示的是哪种字就给哪种字,不比字面
}

// 从指到的元素往上找最近一个被截的(最多六层);途中遇到已有说明的就停
export function findClipped(from){
	let el = from && from.nodeType === 1 ? from : null;
	for(let i = 0; el && i < 6 && el !== document.body; i += 1, el = el.parentElement){
		if(el.hasAttribute('title') && !el.hasAttribute(MARK)){ return null; }
		if(el.hasAttribute('aria-describedby')){ return null; }   // 自己的浮层说明正开着
		if(clipped(el)){ return el; }
	}
	return null;
}

let shown = null;
function clear(){
	if(!shown){ return; }
	shown.removeAttribute(MARK); shown.removeAttribute('title');
	shown = null;
}
function onEnter(e){
	const t = e.target;
	if(shown && t && t.nodeType === 1 && shown.contains(t)){ return; }
	clear();
	let el = findClipped(t);
	if(!el && e.type === 'focusin' && t && t.querySelectorAll){ el = Array.from(t.querySelectorAll('*')).slice(0, 30).find((c)=>!c.hasAttribute('title') && clipped(c)) || null; }
	const text = el ? textOfField(el) : '';
	if(!text){ return; }
	el.setAttribute(MARK, '1');
	el.setAttribute('title', text.length > MAX ? `${text.slice(0, MAX)}…` : text);
	shown = el;
}

let installed = false;
export function installTruncatedTextTitle(){
	if(installed || typeof document === 'undefined'){ return; }
	installed = true;
	document.addEventListener('mouseover', onEnter, { passive: true });
	document.addEventListener('focusin', onEnter);
	document.addEventListener('mousedown', clear, { passive: true });
}
export function __resetTruncatedTextTitleForTests(){
	clear();
	if(installed){ document.removeEventListener('mouseover', onEnter); document.removeEventListener('focusin', onEnter); document.removeEventListener('mousedown', clear); }
	installed = false;
}
