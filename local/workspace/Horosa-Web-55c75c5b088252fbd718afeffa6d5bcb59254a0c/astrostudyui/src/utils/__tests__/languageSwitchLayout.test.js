// 中英切换的版面与漏译:页签条放回原位、日期行重排、典籍提示与邵子钥匙的译文
import React from 'react';
import ReactDOM from 'react-dom';
import { act } from 'react-dom/test-utils';
import { applyScriptMode, SCRIPT_HANS, UI_EN } from '../scriptMode';
import { toEn } from '../scriptConvert/enConverter';
import { shaoziKeyEn } from '../scriptConvert/enShaoziKeys';

beforeAll(()=>{
	global.React = React;
	if(!window.matchMedia){ window.matchMedia = ()=>({ matches: false, addListener(){}, removeListener(){}, addEventListener(){}, removeEventListener(){} }); }
});
afterEach(async ()=>{ await applyScriptMode(SCRIPT_HANS); document.body.innerHTML = ''; await new Promise((r)=>setTimeout(r, 480)); });   // 等放回偏移的计时走完,免得影响下一例
const wait = (ms)=>new Promise((r)=>setTimeout(r, ms));

// 页签条:滚轮事件改偏移(与真组件同一入口)
function strip(active){
	document.body.innerHTML = `<div class="ant-tabs"><div class="ant-tabs-nav"><div class="ant-tabs-nav-wrap"><div class="ant-tabs-nav-list" style="transform: translate(0px, 0px)">${['信息', '相位', '行星'].map((t, i)=>`<div class="ant-tabs-tab${i === active ? ' ant-tabs-tab-active' : ''}">${t}</div>`).join('')}</div></div></div></div>`;
	const list = document.querySelector('.ant-tabs-nav-list');
	list.parentElement.addEventListener('wheel', (e)=>{
		const x = Number(/translate\((-?[\d.]+)px/.exec(list.style.transform)[1]);
		list.style.transform = `translate(${x - e.deltaX}px, 0px)`;
	});
	return list;
}

describe('切换后页签条回到原位', ()=>{
	it('英文里滚走了,换回中文放回原偏移', async ()=>{
		const list = strip(1);
		list.style.transform = 'translate(-20px, 0px)';
		await applyScriptMode(UI_EN);
		await wait(520);
		list.style.transform = 'translate(-140px, 0px)';
		await applyScriptMode(SCRIPT_HANS);
		await wait(520);
		expect(list.style.transform).toBe('translate(-20px, 0px)');
		await applyScriptMode(UI_EN);
		await wait(520);
		expect(list.style.transform).toBe('translate(-140px, 0px)');
	});

	it('页签条套在外层竖排页签里,照样按自己的横排放回', async ()=>{
		const list = strip(1);
		const outer = document.createElement('div');
		outer.className = 'ant-tabs ant-tabs-left';
		const own = document.querySelector('.ant-tabs');
		document.body.appendChild(outer);
		outer.appendChild(own);
		await applyScriptMode(UI_EN);
		await wait(520);
		list.style.transform = 'translate(-71px, 0px)';
		await applyScriptMode(SCRIPT_HANS);
		await wait(520);
		expect(list.style.transform).toBe('translate(0px, 0px)');
	});

	it('期间换了页签就不动它', async ()=>{
		const list = strip(0);
		await applyScriptMode(UI_EN);
		await wait(520);
		list.children[0].classList.remove('ant-tabs-tab-active');
		list.children[2].classList.add('ant-tabs-tab-active');
		list.style.transform = 'translate(-90px, 0px)';
		await applyScriptMode(SCRIPT_HANS);
		await wait(520);
		expect(list.style.transform).toBe('translate(-90px, 0px)');
	});

	it('连着快切,半路的偏移不当成原位', async ()=>{
		const list = strip(1);
		list.style.transform = 'translate(-20px, 0px)';
		await applyScriptMode(UI_EN);
		list.style.transform = 'translate(-140px, 0px)';
		await applyScriptMode(SCRIPT_HANS);
		list.style.transform = 'translate(-140px, 0px)';
		await applyScriptMode(UI_EN);
		await applyScriptMode(SCRIPT_HANS);
		await wait(520);
		expect(list.style.transform).toBe('translate(-20px, 0px)');
	});
});

describe('日期时间行按当前语言重排', ()=>{
	it('换语言后重新判断要不要折行', async ()=>{
		const DateTimeSelector = require('../../components/comp/DateTimeSelector').default;
		const DateTime = require('../../components/comp/DateTime').default;
		const spy = jest.spyOn(DateTimeSelector.prototype, 'syncNarrow');
		const box = document.createElement('div');
		document.body.appendChild(box);
		const value = new DateTime().parse('2026-12-16 10:30:00', 'YYYY-MM-DD HH:mm:ss');
		await act(async ()=>{ ReactDOM.render(<DateTimeSelector value={value} onChange={()=>{}} />, box); });
		const before = spy.mock.calls.length;
		await act(async ()=>{ await applyScriptMode(UI_EN); });
		expect(spy.mock.calls.length).toBeGreaterThan(before);
		const atEn = spy.mock.calls.length;
		ReactDOM.unmountComponentAtNode(box);
		await applyScriptMode(SCRIPT_HANS);
		expect(spy.mock.calls.length).toBe(atEn);
		spy.mockRestore();
	});
});

describe('补上的译文', ()=>{
	it('典籍封面提示:书名保留中文,其余译出', ()=>{
		expect(toEn('秤星靈臺祕要經 · 唐 · 佚名 · 2084 字', 'dianji')).toBe('秤星靈臺祕要經 · 唐 · Anonymous · 2,084 chars');
	});

	it('邵子钥匙:名称 / 说明 / 事项,简繁同译', ()=>{
		const en = 'Zhen Trigram, Sun–Jia Ren, Supreme Good Fortune: signifies Sun–Jia Ren, Supreme Good Fortune, Harms Wife, Noble Son, Bi and similar images.';
		expect(toEn('震卦損家人元吉，主損家人、元吉、克妻、貴子、比等象。', 'shusuan')).toBe(en);
		expect(toEn('震卦损家人元吉，主损家人、元吉、克妻、贵子、比等象。', 'shusuan')).toBe(en);
		expect(shaoziKeyEn('兌 家人初否未泰')).toBe('Dui: Jia Ren, Initial Pi, Not Yet Tai');
		expect(shaoziKeyEn('父母兄弟：父壽母；妻子：有妻')).toBe('Parents and Siblings: Fu Shou Mu; Wife and Children: Has a Wife');
	});

	it('邵子钥匙:有认不出的词就整条不译;单独的「否」不当卦名', ()=>{
		expect(shaoziKeyEn('损家人、某某')).toBeUndefined();
		expect(shaoziKeyEn('否')).toBeUndefined();
	});

	it('卦名一格的「否」是否卦', ()=>{
		const { guaNameScope } = require('../../components/kinastro/main/snapshot');
		expect(toEn('否', guaNameScope('卦名'))).toBe('Pi');
		expect(guaNameScope('性别')).toBeUndefined();
	});
});

describe('历史、神数与其他命法的英文', ()=>{
	const all = (rows, scope)=>rows.forEach(([zh, en])=>expect([zh, toEn(zh, scope)]).toEqual([zh, en]));
	it('繁体写法照简体的译法', ()=>{
		expect(toEn('澤地萃', 'shusuan')).toBe(toEn('泽地萃', 'shusuan'));
		expect(toEn('澤地萃', 'shusuan')).toMatch(/^Cui/);
	});
	it('史事年月、历法归属、提及次数', ()=>all([
		['105年3月', 'Mar 105 CE'],
		['105年3月（儒略历）', 'Mar 105 CE (Julian)'],
		['前139年3月', 'Mar 139 BCE'],
		['前551—前479', '551–479 BCE'],
		['在 12 条史料中被提及', 'Mentioned in 12 source records'],
		['在玄学史研究材料中被引用 33 次', 'Cited 33 times in the research material'],
	], 'xuanshi'));
	it('北极 / 南极神数的码与宿部', ()=>all([
		['兑宫 · 码 2678 · 姓 白', 'Dui Palace · Code 2678 · Surname Bai'],
		['建張 · 午部', 'Establish · Zhang · Wu Section'],
	], 'shusuan'));
	it('表外的姓不猜,整条留中文', ()=>expect(toEn('兑宫 · 码 2678 · 姓 龘', 'shusuan')).toMatch(/龘/));
	it('盘格角标用短词', ()=>{ expect(toEn('胎', 'kincorner')).toBe('Tai'); expect(toEn('身', 'kincorner')).toBe('Body'); });
	it('整页转换:择日页六壬盘 svg 里的地支留原字,右栏同一个字译出', async ()=>{
		document.body.innerHTML = '<div data-horosa-i18n="zeri liureng"><svg><text id="t">丑</text></svg><span id="s">丑</span></div>';
		await applyScriptMode(UI_EN);
		expect(document.getElementById('t').textContent).toBe('丑');
		expect(document.getElementById('s').textContent).toBe('Chou');
	});
	it('择日页里嵌的盘:盘面单字与单独那一页同一口径,盘外的单字照译', ()=>{
		['丑', '丙', '后'].forEach((c)=>expect([c, toEn(c, 'zeri liureng boardface')]).toEqual([c, toEn(c, 'liureng')]));
		['午', '二'].forEach((c)=>expect([c, toEn(c, 'zeri taiyi boardface')]).toEqual([c, toEn(c, 'taiyi')]));
		expect(toEn('丑', 'zeri liureng boardface')).toBe('丑');
		expect(toEn('丑', 'zeri liureng glyphtext')).toBe('Chou');
	});
});
