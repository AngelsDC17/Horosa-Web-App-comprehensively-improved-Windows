// 六壬大格 / 小局参考卡的英文档覆盖:每一条都按英文档渲染,逐个文字节点走真对照表,口诀(保持原文)以外不许留中文。
// 卡片把注解拆成逐行、「“术语”」行内标记会再拆碎,显示层按整段对照对不上 —— 英文档把连续说明行并成一段、取值不拆行内标记。
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

jest.mock('../../../utils/scriptMode', ()=>{
	const actual = jest.requireActual('../../../utils/scriptMode');
	return { ...actual, currentScriptMode: ()=>actual.UI_EN };
});

const { LiuRengRefDoc } = require('../LiuRengRefCard');
const { buildReferenceDocumentText } = require('../main/referenceOverview');
const { DA_GE_REFERENCE_TEXT } = require('../main/referenceDaGe');
const { XIAO_JU_REFERENCE_TEXT } = require('../main/referenceXiaoJu');
const { EN_KEEP_CLASS } = require('../../../utils/scriptMode');
const { toEn } = require('../../../utils/scriptConvert/enConverter');

const CJK = /[一-鿿]/;

describe('六壬参考卡英文档', ()=>{
	it('大格 / 小局每一条:口诀留原文,其余文字节点都有译文', ()=>{
		const left = [];
		let docs = 0;
		[['dage', DA_GE_REFERENCE_TEXT], ['xiaoju', XIAO_JU_REFERENCE_TEXT]].forEach(([type, dict])=>{
			Object.keys(dict).forEach((key)=>{
				const html = renderToStaticMarkup(<LiuRengRefDoc text={buildReferenceDocumentText({ key }, type)} />);
				if(!html){ return; }
				docs += 1;
				const box = document.createElement('div');
				box.innerHTML = html;
				const w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
				let n;
				while((n = w.nextNode())){
					if(!CJK.test(n.nodeValue) || n.parentNode.closest(`.${EN_KEEP_CLASS}`)){ continue; }
					if(CJK.test(toEn(n.nodeValue, 'liureng'))){ left.push(`${type}.${key}: ${n.nodeValue.trim().slice(0, 40)}`); }
				}
			});
		});
		expect(docs).toBeGreaterThan(60);
		expect(left).toEqual([]);
	});
});
