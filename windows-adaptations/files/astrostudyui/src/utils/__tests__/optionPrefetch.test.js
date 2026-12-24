jest.mock('../idleWarmQueue', () => ({
	scheduleDataWarmGroup: jest.fn(),
}));

let scheduleDataWarmGroup;
let speculateChartOptions;
let registerOptionChartTaskBuilder;
let BINARY_CHART_AXES;

const mkFields = () => ({
	date: { value: { clone(){ return this; }, format(){ return 'x'; } } },
	zodiacal: { value: 0 }, southchart: { value: 0 }, tradition: { value: 1 }, simpleAsp: { value: 0 },
	hsys: { value: 1 },
});
const ST = (tab) => ({ currentTab: tab || 'astrochart', chartObj: { chartId: 'cid12345' } });

beforeEach(() => {
	jest.resetModules();
	({ scheduleDataWarmGroup } = require('../idleWarmQueue'));
	({ speculateChartOptions, registerOptionChartTaskBuilder, BINARY_CHART_AXES } = require('../optionPrefetch'));
	scheduleDataWarmGroup.mockClear();
	window.localStorage.removeItem('horosa.perf.optionPrefetch');
});

test('Hamming-1:恰翻一轴、值取轴域另一端;预算 4;任务形状 {name, task}', () => {
	const seen = [];
	registerOptionChartTaskBuilder((variant) => {
		seen.push(variant);
		return { name: 'chart', path: '/chart', run: () => Promise.resolve() };
	});
	const n = speculateChartOptions(mkFields(), ST());
	expect(n).toBe(4);
	expect(seen.length).toBe(4);
	const base = mkFields();
	seen.forEach((variant, i) => {
		const axis = BINARY_CHART_AXES[i];
		Object.keys(base).forEach((k) => {
			if (k === axis.key) {
				expect(variant[k].value).not.toBe(base[k].value);
				expect(axis.values).toContain(variant[k].value);
			} else if (k !== 'date') {
				expect(variant[k].value).toBe(base[k].value);
			}
		});
	});
	expect(scheduleDataWarmGroup).toHaveBeenCalledTimes(1);
	const [gen, tasks] = scheduleDataWarmGroup.mock.calls[0];
	expect(gen).toBe('opt:astrochart:cid12345');
	expect(tasks).toHaveLength(4);
	tasks.forEach((t) => {
		expect(typeof t.task).toBe('function');
		expect(t.name).toMatch(/^opt:/);
	});
});

test('NO_ARM 技法(随机/取现时/流式/浏览型)零任务', () => {
	registerOptionChartTaskBuilder(() => ({ run: () => Promise.resolve() }));
	['guazhan', 'planetarium', 'aianalysis', 'xuanshi'].forEach((tab) => {
		expect(speculateChartOptions(mkFields(), ST(tab))).toBe(0);
	});
	expect(scheduleDataWarmGroup).not.toHaveBeenCalled();
});

test('关闸 / builder 未注册 → 零任务', () => {
	expect(speculateChartOptions(mkFields(), ST())).toBe(0);
	registerOptionChartTaskBuilder(() => ({ run: () => Promise.resolve() }));
	window.localStorage.setItem('horosa.perf.optionPrefetch', '0');
	expect(speculateChartOptions(mkFields(), ST())).toBe(0);
	expect(scheduleDataWarmGroup).not.toHaveBeenCalled();
});
