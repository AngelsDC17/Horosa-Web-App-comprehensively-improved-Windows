import { installTruncatedTextTitle, __resetTruncatedTextTitleForTests } from '../truncatedTextTitle';

const size = (el, sw, cw)=>{ Object.defineProperty(el, 'scrollWidth', { configurable: true, value: sw }); Object.defineProperty(el, 'clientWidth', { configurable: true, value: cw }); };
const over = (el)=>el.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));

beforeEach(()=>{ __resetTruncatedTextTitleForTests(); document.body.innerHTML = ''; installTruncatedTextTitle(); });
afterAll(()=>__resetTruncatedTextTitleForTests());

it('被截掉的字悬停时给全文,移开即撤;没被截的不给', ()=>{
	document.body.innerHTML = '<div id="a" style="overflow:hidden;text-overflow:ellipsis"><b id="in">很长很长的名字</b></div><div id="b" style="overflow:hidden;text-overflow:ellipsis">短</div>';
	const a = document.getElementById('a'); const b = document.getElementById('b');
	size(a, 300, 100); size(b, 100, 100);
	over(document.getElementById('in'));
	expect(a.getAttribute('title')).toBe('很长很长的名字');
	over(b);
	expect(a.hasAttribute('title')).toBe(false); expect(b.hasAttribute('title')).toBe(false);
});
it('已有悬停说明的不动', ()=>{
	document.body.innerHTML = '<div title="原来的说明"><span id="s" style="overflow:hidden;text-overflow:ellipsis">很长</span></div><div id="own" title="自己的" style="overflow:hidden;text-overflow:ellipsis">长</div>';
	const s = document.getElementById('s'); const own = document.getElementById('own');
	size(s, 100, 100); size(own, 300, 100);
	over(s); over(own);
	expect(own.getAttribute('title')).toBe('自己的'); expect(s.hasAttribute('title')).toBe(false);
});
it('键盘停到按钮上,按钮里被截的字也给全文', ()=>{
	document.body.innerHTML = '<button id="k"><span id="t" style="overflow:hidden;text-overflow:ellipsis">一个很长的按钮名</span></button>';
	const t = document.getElementById('t'); size(t, 300, 80);
	document.getElementById('k').focus();
	expect(t.getAttribute('title')).toBe('一个很长的按钮名');
});
