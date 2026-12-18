// 桌面壳自己写的字,按「显示时的一段」抽出来(给 shellPageScript.test.js 生成 / 比对壳的英文表用):
//   三页的 html 正文与属性 · 三页的 js 字符串 · 壳层 Rust 源码里的字符串(含启动后贴进主界面的进度卡脚本)。
// 一段 = 一个文字节点 / 一行;夹着变量的位置记成 {0} {1} …。只读源码,不改任何东西。
const parser = require('@babel/parser');
const traverse = require('@babel/traverse').default;

const CJK = /[㐀-鿿]/;
const SLOT = '\u0001';
const ATTR_RE = /\s(?:title|placeholder|aria-label|alt|value)="([^"]*)"/g;
// 两头的空白与分隔号不算句子的一部分(标签切开后常留下「 · 」):显示层也是去掉它们再查表
const EDGE = /^[\s·—,，:：;；]+|[\s·—,，]+$/g;

// 一段里可能带标签:标签处断开,显示属性另取;再按行切
function nodesOf(text){
	const out = [];
	let m;
	ATTR_RE.lastIndex = 0;
	while((m = ATTR_RE.exec(text))){ out.push(m[1]); }
	text.split(/<[^>]*>/).forEach((t)=>t.split('\n').forEach((l)=>out.push(l)));
	return out;
}
function keyOf(piece){
	const t = piece.replace(EDGE, '');
	let n = 0;
	return t.split(SLOT).reduce((a, b)=>`${a}{${n++}}${b}`);
}
function addText(set, text){
	nodesOf(text).forEach((p)=>{ if(CJK.test(p)){ set.add(keyOf(p)); } });
}

// 字符串拼接与模板串还原成一整句;取值处记成一个槽
function flat(node){
	if(node.type === 'StringLiteral'){ return node.value; }
	if(node.type === 'TemplateLiteral'){ return node.quasis.map((q, i)=>(q.value.cooked || '') + (i < node.expressions.length ? SLOT : '')).join(''); }
	if(node.type === 'BinaryExpression' && node.operator === '+'){ return flat(node.left) + flat(node.right); }
	return SLOT;
}
function fromJs(src, set){
	const ast = parser.parse(src, { sourceType: 'script', errorRecovery: true });
	traverse(ast, {
		BinaryExpression(p){
			if(p.node.operator !== '+' || (p.parent.type === 'BinaryExpression' && p.parent.operator === '+')){ return; }
			addText(set, flat(p.node));
		},
		'StringLiteral|TemplateLiteral'(p){
			if(p.parent.type === 'BinaryExpression' && p.parent.operator === '+'){ return; }
			if(p.parent.type === 'ObjectProperty' && p.parent.key === p.node){ return; }
			addText(set, flat(p.node));
		},
	});
}

// Rust 转义(\n \" \u{…} 与行尾续行);格式化占位 {} {name} {:.1} → 槽,{{ }} → { }
function rustText(lit){
	return lit.replace(/\\\r?\n\s*/g, '').replace(/\\n/g, '\n').replace(/\\(["\\])/g, '$1')
		.replace(/\{\{|\}\}|\{[^{}]*\}/g, (m)=>(m === '{{' ? '{' : m === '}}' ? '}' : SLOT));
}
function fromRustLiteral(lit, set){
	if(!CJK.test(lit)){ return; }
	if(/\(\s*(?:function\s*)?\(\)\s*(?:=>\s*)?\{/.test(lit)){
		// format! 的模板里花括号成对写;不是模板的(注入脚本原文)照原样
		fromJs(lit.indexOf('{{') >= 0 ? rustText(lit).split(SLOT).join('null') : lit, set);
		return;
	}
	addText(set, rustText(lit));
}
function fromHtml(html, set){
	addText(set, html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)[\s\S]*?<\/\1>/g, ''));
}

module.exports = { fromJs, fromHtml, fromRustLiteral, EDGE, CJK };
