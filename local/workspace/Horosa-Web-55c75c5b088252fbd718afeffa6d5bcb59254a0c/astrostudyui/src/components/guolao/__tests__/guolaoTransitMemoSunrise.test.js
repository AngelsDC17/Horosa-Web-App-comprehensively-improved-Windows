jest.mock('../main/params', () => {
	const actual = jest.requireActual('../main/params');
	let n = 0;
	return {
		...actual,
		paramsWithMoiraTransit: (fields) => ({ sunriseMode: actual.guolaoSunriseMode(fields), computed: ++n }),
	};
});

import GuoLaoChartMain from '../GuoLaoChartMain';
import { setClassicalChartGlobal, __resetClassicalGlobalsCacheForTest, CLASSICAL_GLOBALS_STORAGE_KEY } from '../../../utils/classicalChartGlobals';

function host(fields, tm){
	return { props: { fields }, state: { moiraTransitTime: tm } };
}

describe('果老 memoTransitParams × 日出口径(全局回落)', () => {
	beforeEach(() => {
		window.localStorage.removeItem(CLASSICAL_GLOBALS_STORAGE_KEY);
		__resetClassicalGlobalsCacheForTest();
	});

	test('同 fields 同时刻:命中记忆(同一引用),不重算', () => {
		const h = host({}, null);
		const a = GuoLaoChartMain.prototype.memoTransitParams.call(h);
		const b = GuoLaoChartMain.prototype.memoTransitParams.call(h);
		expect(b).toBe(a);
	});

	test('只改全局日出口径(fields 引用不变):必须重算并带上新口径', () => {
		const h = host({}, null);
		const before = GuoLaoChartMain.prototype.memoTransitParams.call(h);
		expect(before.sunriseMode).toBe('center');
		setClassicalChartGlobal('sunriseMode', 'apparent');
		const after = GuoLaoChartMain.prototype.memoTransitParams.call(h);
		expect(after).not.toBe(before);
		expect(after.sunriseMode).toBe('apparent');
	});

	test('fields 自带口径时以 fields 为准,全局改动不影响(记忆照常命中)', () => {
		const h = host({ sunriseMode: { value: 'center' } }, null);
		const a = GuoLaoChartMain.prototype.memoTransitParams.call(h);
		setClassicalChartGlobal('sunriseMode', 'apparent');
		const b = GuoLaoChartMain.prototype.memoTransitParams.call(h);
		expect(b).toBe(a);
		expect(b.sunriseMode).toBe('center');
	});
});
