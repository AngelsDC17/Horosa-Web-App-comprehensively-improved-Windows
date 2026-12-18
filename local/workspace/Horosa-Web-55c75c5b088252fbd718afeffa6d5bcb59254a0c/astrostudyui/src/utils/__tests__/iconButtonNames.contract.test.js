// 只有图标 / 记号的按钮必须有名字(aria-label,或 XQButton 的 title —— 它会自动当成读屏名;或外面包着 Tooltip 且自带 aria-label)。
// 没有名字的按钮:读屏念不出、命令面板与 AI 也认不出它是什么。
const fs = require('fs');
const path = require('path');
const { parse } = require('@babel/parser');
const traverse = require('@babel/traverse').default;

const SRC = path.join(__dirname, '..', '..');
const files = [];
(function walk(d){
	fs.readdirSync(d).forEach((f)=>{
		const p = path.join(d, f);
		if(fs.statSync(p).isDirectory()){ if(!/^(__tests__|\.umi.*|node_modules)$/.test(f)){ walk(p); } }
		else if(/\.js$/.test(f) && !/\.test\.js$/.test(f)){ files.push(p); }
	});
})(path.join(SRC, 'components'));

const nameOf = (n)=>(!n ? '' : (n.type === 'JSXIdentifier' ? n.name : (n.type === 'JSXMemberExpression' ? `${nameOf(n.object)}.${nameOf(n.property)}` : '')));
const ICON = /Icon$|Outlined$|Filled$|^svg$|^img$|^XQIcon|^Icon/;
const word = (s)=>/[\p{L}\p{N}]/u.test(s);
// 子节点里有没有字:拿不准(变量、别的组件)当作有
function hasText(n){
	switch(n && n.type){
	case undefined: case 'NullLiteral': case 'BooleanLiteral': case 'JSXEmptyExpression': return false;
	case 'JSXText': case 'StringLiteral': return word(n.value);
	case 'JSXExpressionContainer': return hasText(n.expression);
	case 'LogicalExpression': return hasText(n.right);
	case 'ConditionalExpression': return hasText(n.consequent) || hasText(n.alternate);
	case 'JSXElement': return !ICON.test(nameOf(n.openingElement.name)) && ((!n.children.length && /^[A-Z]/.test(nameOf(n.openingElement.name))) || n.children.some(hasText));
	case 'JSXFragment': return n.children.some(hasText);
	default: return true;
	}
}
const BUTTON = /^(Button|XQButton|button)$/;

it('只有图标的按钮都有名字', ()=>{
	const bad = [];
	files.forEach((f)=>{
		const code = fs.readFileSync(f, 'utf8');
		if(!/<(Button|XQButton|button)\b|role="button"/.test(code)){ return; }
		const xqAlias = /XQButton as Button/.test(code);
		const ast = parse(code, { sourceType: 'module', plugins: ['jsx', 'classProperties', 'optionalChaining', 'nullishCoalescingOperator', 'dynamicImport', 'objectRestSpread'] });
		traverse(ast, { JSXElement(p){
			const o = p.node.openingElement; const tag = nameOf(o.name);
			const at = {}; let spread = false;
			o.attributes.forEach((a)=>{ if(a.type === 'JSXAttribute'){ at[a.name.name] = a.value || true; } else { spread = true; } });
			const isRole = at.role && at.role.value === 'button';
			if(!BUTTON.test(tag) && !isRole){ return; }
			if(spread && !isRole){ return; }   // 名字由外面传进来的封装
			if(p.node.children.some(hasText) || at.children || at['aria-hidden']){ return; }
			const viaTitle = at.title && (tag === 'XQButton' || (tag === 'Button' && xqAlias));
			if(at['aria-label'] || at['aria-labelledby'] || viaTitle){ return; }
			bad.push(`${path.relative(SRC, f)}:${o.loc.start.line} <${tag}>`);
		} });
	});
	expect(bad).toEqual([]);
});
