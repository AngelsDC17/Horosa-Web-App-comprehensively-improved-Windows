// 条件摘要的显示口径:中文档用各技法手写的紧凑摘要(逐字不变);英文档按字段逐项列(字段名 / 取值各成一段,能逐段换英文)。
// 只管显示 —— 方案文件、发给后端 / AI 的内容不经这里。
import React from 'react';
import { currentScriptMode, UI_EN } from '../../utils/scriptMode';
import { conditionSummary, conditionFieldSummary } from '../../divination/zeri/conditionGlyph';

function enUi(){
	return currentScriptMode() === UI_EN;
}
function segsText(segs){
	return segs.map((s)=>(s.glyph && s.title ? s.title : s.text)).join('');
}

// 天星条件(带星体符号的片段数组;渲染层每段一个节点)
export function displayConditionSegs(leaf){
	return enUi() ? conditionFieldSummary(leaf) : conditionSummary(leaf);
}
export function displayConditionText(leaf){
	return segsText(displayConditionSegs(leaf));
}

// 各技法工作台(school = { types, leafSummary }):一行文字(最近记录 / 方案列表这类拼进长句的地方)
export function displayLeafSummary(school, leaf){
	if(!enUi()){
		return school.leafSummary(leaf);
	}
	return `${leaf && leaf.negate ? '非 · ' : ''}${segsText(conditionFieldSummary(leaf, school.types))}`;
}

// 同上,直接放进界面的那几处:英文档每段一个节点
export function displayLeafNodes(school, leaf){
	if(!enUi()){
		return school.leafSummary(leaf);
	}
	const segs = conditionFieldSummary(leaf, school.types);
	if(leaf && leaf.negate){ segs.unshift({ glyph: false, text: '非' }, { glyph: false, text: ' · ' }); }
	return segs.map((s, i)=><span key={i}>{s.glyph && s.title ? s.title : s.text}</span>);
}
