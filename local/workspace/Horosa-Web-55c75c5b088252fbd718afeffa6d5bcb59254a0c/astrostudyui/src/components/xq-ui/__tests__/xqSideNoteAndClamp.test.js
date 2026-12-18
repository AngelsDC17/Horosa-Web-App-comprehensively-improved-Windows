// 左栏说明收进标题旁的「?」(XQSideNote)、长段正文先收几行(XQClamp)
import React from 'react';
import ReactDOM from 'react-dom';
import { act } from 'react-dom/test-utils';
import { XQSideSection, XQSideNote, XQClamp } from '../index';

let host;
beforeEach(()=>{ host = document.createElement('div'); document.body.appendChild(host); });
afterEach(()=>{ ReactDOM.unmountComponentAtNode(host); host.remove(); });
const draw = (el)=>act(()=>{ ReactDOM.render(el, host); });

describe('XQSideNote', ()=>{
	test('一节里的几段说明并进标题旁一个「?」,点开看到全部最新文字;不铺在控件之间', ()=>{
		const view = (b)=>(<XQSideSection title="流派设置"><XQSideNote>第一段</XQSideNote><div><XQSideNote>{b}</XQSideNote></div></XQSideSection>);
		draw(view('第二段'));
		expect(host.textContent).not.toContain('第一段');
		const btns = host.querySelectorAll('.xq-side-section-header .xq-side-note-btn');
		expect(btns.length).toBe(1);
		draw(view('第二段改过'));
		act(()=>{ btns[0].click(); });
		const items = Array.from(document.querySelectorAll('.xq-side-note-pop .xq-side-note-item')).map((x)=>x.textContent);
		expect(items).toEqual(['第一段', '第二段改过']);
	});

	test('点「?」不会把这一节折叠', ()=>{
		draw(<XQSideSection title="流派设置"><XQSideNote>说明</XQSideNote></XQSideSection>);
		act(()=>{ host.querySelector('.xq-side-note-btn').click(); });
		expect(host.querySelector('.xq-side-section-collapsed')).toBe(null);
	});

	test('没有说明、说明为空、说明卸载后都不出按钮', ()=>{
		draw(<XQSideSection title="甲"><XQSideNote>{''}</XQSideNote></XQSideSection>);
		expect(host.querySelector('.xq-side-note-btn')).toBe(null);
		draw(<XQSideSection title="甲"><XQSideNote>有了</XQSideNote></XQSideSection>);
		expect(host.querySelector('.xq-side-note-btn')).not.toBe(null);
		draw(<XQSideSection title="甲"><span>无</span></XQSideSection>);
		expect(host.querySelector('.xq-side-note-btn')).toBe(null);
	});

	test('不在分节里:原地一颗带字的小按钮', ()=>{
		draw(<XQSideNote>口径说明</XQSideNote>);
		expect(host.textContent).toBe('说明');
	});
});

describe('XQClamp', ()=>{
	const withHeight = (h, fn)=>{
		const d = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
		Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get(){ return h; } });
		try{ fn(); }finally{ Object.defineProperty(HTMLElement.prototype, 'offsetHeight', d); }
	};
	const el = <div style={{ lineHeight: '20px' }}><XQClamp lines={4}>正文</XQClamp></div>;

	test('量不到高度、或只多出一两行:照常全显,不出按钮', ()=>{
		draw(el);
		expect(host.querySelector('.xq-clamp-more')).toBe(null);
		ReactDOM.unmountComponentAtNode(host);
		withHeight(100, ()=>{ draw(el); expect(host.querySelector('.xq-clamp-more')).toBe(null); });
	});

	test('很长:先收起,点开看全文,再点收起;文字始终在页面里', ()=>{
		withHeight(800, ()=>{
			draw(el);
			expect(host.querySelector('.xq-clamp-view.is-clamped')).not.toBe(null);
			expect(host.textContent).toContain('正文');
			const b = host.querySelector('.xq-clamp-more');
			act(()=>{ b.click(); });
			expect(host.querySelector('.is-clamped')).toBe(null);
			expect(b.textContent).toBe('收起全文');
			act(()=>{ b.click(); });
			expect(host.querySelector('.is-clamped')).not.toBe(null);
		});
	});
});
