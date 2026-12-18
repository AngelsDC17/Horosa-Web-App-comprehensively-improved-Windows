// 帮助手册里的「术语中英对照」(只在英文界面出现):译名 ↔ 中文原名,可按英文或中文搜。
// 两段:① 打开帮助时页面上正显示着的词(从显示层记住的原文取,盘上写什么就列什么);② 这一页其余的专业名词(scriptConvert/en/terms.json,由译文构建生成)。
// 英文一律现查对照表,不另存一份译名:以后改了译名,这里跟着变。
import React from 'react';
import TERMS from '../../utils/scriptConvert/en/terms.json';
import { scriptOriginalNodeText, toDisplayScript, EN_KEEP_CLASS, matchesUserQuery } from '../../utils/scriptMode';
import { XQInput } from '../xq-ui';

const CJK = /[㐀-鿿]/;
const WORD = /^[㐀-鿿]{2,6}$/;
const UI_WORDS = new Set(TERMS._ui || []);
const UI_TAIL = /(?:设置|选项|信息|时间|方式|盘面要素|基准|年号)$/;
// 控件上的字(按钮 / 下拉 / 页签 / 分节标题)不是盘上的名词
const CONTROLS = 'button,label,input,.ant-select,.ant-tabs-nav,.xq-side-section-header,.xq-panel-header';

export function hasTerms(tab){
	return Array.isArray(TERMS[tab]) && TERMS[tab].length > 0;
}

// 同一个英文名的繁简 / 异写并成一行;按英文字母排
export function mergeTerms(pairs){
	const byEn = new Map();
	pairs.forEach(([zh, en])=>{
		const e = `${en || ''}`.trim();
		if(!e || CJK.test(e) || !/[A-Za-z]/.test(e)){ return; }
		if(!byEn.has(e)){ byEn.set(e, []); }
		const l = byEn.get(e);
		if(l.indexOf(zh) < 0){ l.push(zh); }
	});
	return Array.from(byEn, ([en, zh])=>({ en, zh })).sort((a, b)=>a.en.localeCompare(b.en, 'en'));
}

// 当前主页面上正显示的词:每个文字节点的中文原文 + 它此刻的英文
export function termsOnPage(tab){
	if(typeof document === 'undefined'){ return []; }
	const root = document.getElementById(`horosa-main-panel-${tab}`);
	if(!root){ return []; }
	const out = [];
	// 切走的子页签、折叠起来的内容不算「正在显示」(量不到版面的环境只认标记)
	const laidOut = root.offsetHeight > 0;
	const hidden = (el)=>!!el.closest('[aria-hidden="true"], .ant-tabs-tabpane-hidden, [hidden]') || (laidOut && el.getClientRects().length === 0);
	const w = document.createTreeWalker(root, 4);
	for(let n = w.nextNode(); n; n = w.nextNode()){
		const zh = scriptOriginalNodeText(n).trim();
		if(!WORD.test(zh) || UI_WORDS.has(zh) || UI_TAIL.test(zh)){ continue; }
		const en = (n.nodeValue || '').trim();
		// 整句一并译的一行里,每个节点只记着半句原文:不当成一个词
		const next = n.nextSibling;
		if(en === zh || /\u2060/.test(en) || (next && next.nodeType === 3 && /^\u2060/.test(next.nodeValue || ''))){ continue; }
		const p = n.parentElement;
		if(!p || p.closest(CONTROLS) || hidden(p)){ continue; }
		out.push([zh, en]);
	}
	return out;
}

function TermList({ rows }){
	return (
		<dl className="horosa-term-list">
			{rows.map((r)=>(
				<div key={r.en} className="horosa-term-row">
					<dt className={EN_KEEP_CLASS}>{r.en}</dt>
					<dd className={EN_KEEP_CLASS} lang="zh-Hans">{r.zh.slice(0, 3).join(' / ')}</dd>
				</div>
			))}
		</dl>
	);
}

export default function TermGlossary({ tab }){
	const [query, setQuery] = React.useState('');
	const { here, rest } = React.useMemo(()=>{
		const h = mergeTerms(termsOnPage(tab));
		const seen = new Set(h.map((r)=>r.en));
		return { here: h, rest: mergeTerms((TERMS[tab] || []).map((zh)=>[zh, toDisplayScript(zh, tab)])).filter((r)=>!seen.has(r.en)) };
	}, [tab]);
	const q = query.trim();
	// 繁体输入也找得到(「勾陳」找「勾陈」)
	const pick = (rows)=>(q ? rows.filter((r)=>matchesUserQuery(r.en, q) || r.zh.some((z)=>matchesUserQuery(z, q, { anyScript: true }))) : rows);
	const a = pick(here);
	const b = pick(rest);
	return (
		<section className="horosa-term-glossary">
			<XQInput allowClear value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="按英文或中文搜索" aria-label="搜索术语" />
			{a.length ? <><h3>本页正在显示的词</h3><TermList rows={a} /></> : null}
			{b.length ? <><h3>这一页的其余名词</h3><TermList rows={b} /></> : null}
			{!a.length && !b.length ? <p>没有找到这个词。</p> : null}
		</section>
	);
}
