// 帮助手册的「术语中英对照」:只在英文界面出现;译名现查对照表;中文界面与给 AI 的文本不受影响
import React from 'react';
import ReactDOM from 'react-dom';
import { act } from 'react-dom/test-utils';
import HelpBook from '../HelpBook';
import TermGlossary, { mergeTerms, termsOnPage } from '../TermGlossary';
import TERMS from '../../../utils/scriptConvert/en/terms.json';
import { toEn } from '../../../utils/scriptConvert/enConverter';

const mockState = { en: true };
jest.mock('../../../utils/uiEnglish', ()=>({ ...jest.requireActual('../../../utils/uiEnglish'), isUiEnglish: ()=>mockState.en }));
jest.mock('../../../utils/scriptMode', ()=>({
	...jest.requireActual('../../../utils/scriptMode'),
	toDisplayScript: (t, scope)=>jest.requireActual('../../../utils/scriptConvert/enConverter').toEn(t, scope),
}));

const BOOK = { title: '太乙', groups: [{ key: 'g', label: '组', chapters: [{ key: 'a', label: '概览', render: ()=><p>正文</p> }] }] };
let host;
beforeEach(()=>{ mockState.en = true; host = document.createElement('div'); document.body.appendChild(host); });
afterEach(()=>{ ReactDOM.unmountComponentAtNode(host); host.remove(); });
const draw = (el)=>act(()=>{ ReactDOM.render(el, host); });
const labels = ()=>Array.from(host.querySelectorAll('.horosa-help-book-item-label')).map((x)=>x.textContent);

describe('术语中英对照', ()=>{
	test('英文界面:多一章排在最前,打开时仍落在原来那章', ()=>{
		draw(<HelpBook book={BOOK} ctx={{ currentTab: 'taiyi' }} />);
		expect(labels()).toEqual(['术语中英对照', '概览']);
		expect(host.querySelector('.horosa-help-book-title').textContent).toBe('概览');
	});

	test('中文界面、没有词表的页:没有这一章', ()=>{
		draw(<HelpBook book={BOOK} ctx={{ currentTab: 'astrochart' }} />);
		expect(labels()).toEqual(['概览']);
		ReactDOM.unmountComponentAtNode(host);
		mockState.en = false;
		draw(<HelpBook book={BOOK} ctx={{ currentTab: 'taiyi' }} />);
		expect(labels()).toEqual(['概览']);
	});

	test('每行 = 英文 + 中文原名;繁简同名并成一行', ()=>{
		draw(<TermGlossary tab="taiyi" />);
		const rows = Array.from(host.querySelectorAll('.horosa-term-row')).map((r)=>[r.querySelector('dt').textContent, r.querySelector('dd').textContent]);
		expect(rows).toContainEqual([toEn('文昌', 'taiyi'), '文昌']);
		expect(new Set(rows.map((r)=>r[0])).size).toBe(rows.length);
		expect(mergeTerms([['六合', 'Liu He'], ['六閤', 'Liu He'], ['残', '残'], ['空', '']])).toEqual([{ en: 'Liu He', zh: ['六合', '六閤'] }]);
	});

	test('「正在显示」只收盘上看得见的词:切走的子页签、按钮上的字不算', ()=>{
		const pane = document.createElement('div');
		pane.id = 'horosa-main-panel-taiyi';
		pane.innerHTML = '<div>Wen Chang</div><div aria-hidden="true">Shi Ji</div><button>Da You</button>';
		document.body.appendChild(pane);
		const zhOf = new Map([['Wen Chang', '文昌'], ['Shi Ji', '始击'], ['Da You', '大游']]);
		const spy = jest.spyOn(require('../../../utils/scriptMode'), 'scriptOriginalNodeText').mockImplementation((n)=>zhOf.get(n.nodeValue) || n.nodeValue);
		try{ expect(termsOnPage('taiyi')).toEqual([['文昌', 'Wen Chang']]); }
		finally{ spy.mockRestore(); pane.remove(); }
	});

	test('词表里的词都真有英文', ()=>{
		const bad = [];
		Object.keys(TERMS).filter((k)=>k !== '_ui').forEach((pg)=>{
			expect(TERMS[pg].length).toBeGreaterThan(20);
			TERMS[pg].forEach((zh)=>{ const en = toEn(zh, pg); if(!en || /[㐀-鿿]/.test(en)){ bad.push(`${pg}:${zh}`); } });
		});
		expect(bad).toEqual([]);
	});
});
