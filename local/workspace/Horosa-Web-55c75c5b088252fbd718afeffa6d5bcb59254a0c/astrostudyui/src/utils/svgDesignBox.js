// 按像素绘制的 svg 盘面在「盘变小」时的统一出路:设计尺寸下限 + viewBox 等比缩放。
//
// 背景:这类盘面(六爻主盘等)用 svg 的布局尺寸(clientWidth / clientHeight)直接当绘制坐标,列宽、字号却是写死的 px;
// 放大档(布局视口 = 物理 / z)或窄中栏里盘只剩三百来 px 时,「格宽 − 固定列宽」变成负数 → 爻线不画、字互叠、表头两端被裁。
// 修法:布局尺寸不低于设计下限时照旧(不写 viewBox,逐像素不变);低于下限时把绘制坐标系放大到下限(k = max(下限宽 / 宽, 下限高 / 高)),
// 再写 viewBox 让浏览器整体等比缩回 —— 字、线、留白同比缩小,永远不出现负宽,也不需要知道缩放档是多少(直接量容器)。
//
// 用法:const { width, height } = fitSvgDesignBox(svgdom, 720, 640); 之后全部按返回的 width / height 绘制。

import { SCRIPT_APPLIED_EVENT } from './scriptMode';

const MARK = 'data-horosa-design-box';
// 设计下限本身也写在 svg 上:盘面最小字视觉下限(utils/chartTextFloor)据此按「设计尺寸 × 9 / (最小字号 × 档位)」反推最小渲染尺寸
const MIN_MARK = 'data-horosa-design-min';

export function fitSvgDesignBox(svgdom, minWidth, minHeight){
	if(!svgdom){
		return { width: 0, height: 0, scale: 1 };
	}
	const width = svgdom.clientWidth;
	const height = svgdom.clientHeight;
	if(!(width > 0 && height > 0)){
		return { width, height, scale: 1 };
	}
	const k = Math.max(1, (Number(minWidth) || 0) / width, (Number(minHeight) || 0) / height);
	if(k <= 1){
		// 放得下:撤掉本函数之前写过的 viewBox(只撤自己写的),回到按像素绘制
		if(svgdom.getAttribute(MARK) === '1'){
			svgdom.removeAttribute('viewBox');
			svgdom.removeAttribute('preserveAspectRatio');
			svgdom.removeAttribute(MARK);
			svgdom.removeAttribute(MIN_MARK);
		}
		return { width, height, scale: 1 };
	}
	const vw = Math.round(width * k * 100) / 100;
	const vh = Math.round(height * k * 100) / 100;
	svgdom.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
	svgdom.setAttribute('preserveAspectRatio', 'xMidYMid meet');
	svgdom.setAttribute(MARK, '1');
	svgdom.setAttribute(MIN_MARK, `${Number(minWidth) || 0},${Number(minHeight) || 0}`);
	return { width: vw, height: vh, scale: k };
}

// svg 单行文字放不下给定宽度时按实测长度缩字号(再不够就压字距),放得下时不动(逐像素不变)。
// jsdom 等没有 getComputedTextLength 的环境直接跳过。

const FIT_W = 'data-fit-w';
const FIT_MIN = 'data-fit-min';
const FIT_SIZE0 = 'data-fit-size0';
const FIT_TEXT = 'data-fit-text';
const FIT_LAST = 'data-fit-last';

// 量完记下当时字号属性;下次再量时字号属性跟它不同 = 画的一方(React 改了 fontSize / d3 重设)改过字号 ——
// 改过的字号才是新的「原字号」,不能复位回第一次见到的旧值(否则节点复用时字号锁死在首帧)
function noteFitSize(n){
	n.setAttribute(FIT_LAST, n.getAttribute('font-size') || '');
}
function adoptOwnerSize(n){
	if(n.hasAttribute(FIT_LAST) && (n.getAttribute('font-size') || '') !== n.getAttribute(FIT_LAST)){
		n.setAttribute(FIT_SIZE0, n.getAttribute('font-size') || '');
	}
}

function fitOnce(textNode, maxWidth, minFontSize){
	let len = 0;
	try{
		len = textNode.getComputedTextLength();
	}catch(e){
		return false;
	}
	if(!(len > maxWidth)){
		return false;
	}
	const size = parseFloat(textNode.getAttribute('font-size')) || 16;
	const next = Math.max(minFontSize, Math.floor(size * maxWidth / len * 100) / 100);
	textNode.setAttribute('font-size', next);
	let len2 = len * next / size;
	try{
		len2 = textNode.getComputedTextLength();
	}catch(e){ /* 用估算值 */ }
	if(len2 > maxWidth){
		textNode.setAttribute('textLength', maxWidth);
		textNode.setAttribute('lengthAdjust', 'spacingAndGlyphs');
	}
	return true;
}

// 界面换语言 / 简繁是在绘制之后就地改写文字的(MutationObserver 微任务):绘制时量的是改写前的字,
// 英文往往长出一截 → 盘头一行两端被 svg 裁掉。量过的字记下目标行宽与原字号,下一帧字若变了就从原字号重量一次;
// 字没变(中文界面)直接跳过,逐像素不变。
const pendingRefit = new Set();
let refitRaf = 0;

// 量得到才动:隐藏页签 / display:none 里 getComputedTextLength() 是 0 —— 这时不复位字号、不记新字,
// 留着已收好的字号,等下一次重量(再切换语言 / 重画)时再量;否则会把收过的字复位回原字号又量不到,回到被裁的样子
function measurable(n){
	try{
		return n.getComputedTextLength() > 0;
	}catch(e){
		return false;
	}
}

// 回到第一次见到的字号:原来写在属性上的写回去,原来没有属性(继承 / 样式给的)就去掉属性
function resetFit(n){
	const size0 = n.getAttribute(FIT_SIZE0);
	if(size0){
		n.setAttribute('font-size', size0);
	}else{
		n.removeAttribute('font-size');
	}
	n.removeAttribute('textLength');
	n.removeAttribute('lengthAdjust');
}

function refitNode(n){
	if(!n || !n.isConnected || !n.hasAttribute(FIT_W)){
		return;
	}
	const text = n.textContent || '';
	if(text === n.getAttribute(FIT_TEXT) || !measurable(n)){
		return;
	}
	adoptOwnerSize(n);
	resetFit(n);
	n.setAttribute(FIT_TEXT, text);
	fitOnce(n, Number(n.getAttribute(FIT_W)), Number(n.getAttribute(FIT_MIN)) || 8);
	noteFitSize(n);
}

function flushRefit(){
	refitRaf = 0;
	const nodes = Array.from(pendingRefit);
	pendingRefit.clear();
	nodes.forEach(refitNode);
}

function scheduleRefit(n){
	if(typeof requestAnimationFrame !== 'function'){
		return;
	}
	pendingRefit.add(n);
	if(!refitRaf){
		refitRaf = requestAnimationFrame(flushRefit);
	}
}

if(typeof window !== 'undefined' && typeof window.addEventListener === 'function' && typeof document !== 'undefined'){
	// 切换界面语言时已画好的盘不一定重画:把量过的字全部排进下一帧重量
	window.addEventListener(SCRIPT_APPLIED_EVENT, ()=>{
		document.querySelectorAll('text[' + FIT_W + ']').forEach(scheduleRefit);
	});
}

export function fitSvgTextWidth(textNode, maxWidth, minFontSize = 8){
	if(!textNode || typeof textNode.getComputedTextLength !== 'function' || !(maxWidth > 0)){
		return false;
	}
	if(typeof textNode.setAttribute === 'function'){
		const seen = typeof textNode.hasAttribute === 'function' && textNode.hasAttribute(FIT_SIZE0);
		if(!seen){
			textNode.setAttribute(FIT_SIZE0, textNode.getAttribute('font-size') || '');
		}else{
			adoptOwnerSize(textNode);
		}
		textNode.setAttribute(FIT_W, maxWidth);
		textNode.setAttribute(FIT_MIN, minFontSize);
		scheduleRefit(textNode);
		// 量不到(隐藏页签里):什么都不改,不记字 —— 下一帧 / 下次切换语言时再量
		if(!measurable(textNode)){
			noteFitSize(textNode);
			return false;
		}
		// 同一节点再量(React 重渲染沿用旧节点 / 下一帧复量):从第一次见到的原字号起量,不在已缩过的字号上越缩越小
		if(seen){
			resetFit(textNode);
		}
		textNode.setAttribute(FIT_TEXT, textNode.textContent || '');
		const did = fitOnce(textNode, maxWidth, minFontSize);
		noteFitSize(textNode);
		return did;
	}
	return fitOnce(textNode, maxWidth, minFontSize);
}

// React 里写死在 JSX 的 svg 单行字:ref={svgFitRef(行宽, 最小字号)} —— 挂上即量,界面文字改写后下一帧按原字号重量(见上)
export function svgFitRef(maxWidth, minFontSize = 8){
	return (node)=>{
		if(node){
			fitSvgTextWidth(node, maxWidth, minFontSize);
		}
	};
}
