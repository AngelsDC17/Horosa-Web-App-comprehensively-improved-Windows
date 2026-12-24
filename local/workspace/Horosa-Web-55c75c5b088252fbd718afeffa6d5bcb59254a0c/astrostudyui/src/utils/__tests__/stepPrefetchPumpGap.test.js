import { submitStepPrefetch } from '../stepPrefetch';

describe('泵拍间隔按缓存直供/真网络分档', () => {
	let now = 0;
	let realNow;
	const advance = async (ms) => {
		for (let t = 0; t < ms; t += 10) {
			now += 10;
			jest.advanceTimersByTime(10);
			await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
		}
	};
	const instant = (name, onRun) => ({ name, path: '/qimen/pan', run: () => { onRun(); return Promise.resolve(); } });
	const slow = (name, ms, onRun) => ({ name, path: '/qimen/pan', run: () => { onRun(); return new Promise((r) => setTimeout(r, ms)); } });

	beforeEach(() => {
		jest.useFakeTimers();
		now = 0;
		realNow = Date.now;
		Date.now = () => now;
	});
	afterEach(() => {
		Date.now = realNow;
		jest.useRealTimers();
		window.localStorage.removeItem('horosa.perf.stepPrefetchPumpGap');
	});

	test('开闸:首目标组两个缓存直供任务 80ms 内全部派发(a@32 → 零间隔 → b@64)', async () => {
		let ran = 0;
		submitStepPrefetch([instant('a', () => { ran += 1; }), instant('b', () => { ran += 1; }), instant('c', () => { ran += 1; })]);
		await advance(80);
		expect(ran).toBe(2);
		await advance(600);
		expect(ran).toBe(3);
	});

	test('关闸:同样任务 80ms 内只发出首任务(旧节拍缓存命中也等满 80ms)', async () => {
		window.localStorage.setItem('horosa.perf.stepPrefetchPumpGap', '0');
		let ran = 0;
		submitStepPrefetch([instant('a', () => { ran += 1; }), instant('b', () => { ran += 1; }), instant('c', () => { ran += 1; })]);
		await advance(80);
		expect(ran).toBe(1);
		await advance(800);
		expect(ran).toBe(3);
	});

	test('开闸:真网络任务(500ms)之后的空窗封顶 120ms,不再等满一个耗时', async () => {
		let ran = 0;
		submitStepPrefetch([slow('a', 500, () => { ran += 1; }), instant('b', () => { ran += 1; })]);
		await advance(50);
		expect(ran).toBe(1);
		await advance(500);
		await advance(200);
		expect(ran).toBe(2);
	});

	test('关闸:真网络任务(500ms)之后旧节拍空窗 = 耗时(~500ms),750ms 时 b 仍未发', async () => {
		window.localStorage.setItem('horosa.perf.stepPrefetchPumpGap', '0');
		let ran = 0;
		submitStepPrefetch([slow('a', 500, () => { ran += 1; }), instant('b', () => { ran += 1; })]);
		await advance(750);
		expect(ran).toBe(1);
		await advance(600);
		expect(ran).toBe(2);
	});
});
