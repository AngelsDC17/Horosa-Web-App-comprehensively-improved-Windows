import fs from 'fs';
import path from 'path';
import { checkFullScreen } from '../../../utils/helper';

const UI = path.join(__dirname, '../../..');
const read = (rel) => fs.readFileSync(path.join(UI, rel), 'utf8');

describe('全屏判据(行为面,issue #68 ①)', () => {
	afterEach(() => {
		delete document.fullscreenElement;
		delete document.webkitFullscreenElement;
		delete document.webkitIsFullScreen;
		delete document.fullscreenEnabled;
	});

	it('非全屏时必须返回 false —— 即使能力位 fullscreenEnabled 为 true(原 bug:恒真)', () => {
		Object.defineProperty(document, 'fullscreenEnabled', { value: true, configurable: true });
		expect(checkFullScreen()).toBe(false);
	});

	it('fullscreenElement 在 ⇒ true(标准状态位)', () => {
		Object.defineProperty(document, 'fullscreenElement', { value: {}, configurable: true });
		expect(checkFullScreen()).toBe(true);
	});

	it('webkitFullscreenElement 在 ⇒ true(旧 WebKit 状态位)', () => {
		Object.defineProperty(document, 'webkitFullscreenElement', { value: {}, configurable: true });
		expect(checkFullScreen()).toBe(true);
	});
});

describe('订阅与实测(源扫描面,issue #68 ②③)', () => {
	const EVTS = "['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange']";

	it('AstroChart3D:四事件订阅成对(挂载 add / 卸载 remove)—— 缺订阅 = Esc 后全屏永进不去', () => {
		const src = read('components/astro3d/AstroChart3D.js');
		const n = src.split(EVTS).length - 1;
		expect(n).toBeGreaterThanOrEqual(2);
		expect(src.includes('getBoundingClientRect')).toBe(true);
	});

	it('checkFullScreen 函数体内不得回潮能力位判据(负锚:只认真代码形态)', () => {
		const src = read('utils/helper.js');
		const i = src.indexOf('export function checkFullScreen()');
		expect(i).toBeGreaterThan(0);
		const body = src.slice(i, src.indexOf('\n}', i));
		expect(body.includes('fullscreenEnabled')).toBe(false);
		expect(body.includes('fullscreenElement')).toBe(true);
	});
});
