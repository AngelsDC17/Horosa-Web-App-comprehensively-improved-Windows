jest.mock('../PDSphereEngine', ()=>function PDSphereEngine(){});
jest.mock('../../../utils/request', ()=>jest.fn());

import AstroPDSphere from '../AstroPDSphere';
import { pickPdExtraSettings } from '../../../utils/primaryDirectionSync';

const STATE = { loading: false };
const scu = (props, nextProps)=>AstroPDSphere.prototype.shouldComponentUpdate.call({ props, state: STATE }, nextProps, STATE);

describe('主限天球 sCU × pdExtra', ()=>{
	test('宿主重渲时值相同的新 pdExtra 对象 → 跳过', ()=>{
		const base = { pdMethod: 'ptolemy', pdtype: 0, pdExtra: pickPdExtraSettings({}) };
		expect(scu(base, { ...base, pdExtra: pickPdExtraSettings({}) })).toBe(false);
	});

	test('设置登记表的值真变了 → 重渲', ()=>{
		const base = { pdMethod: 'ptolemy', pdtype: 0, pdExtra: pickPdExtraSettings({}) };
		expect(scu(base, { ...base, pdExtra: pickPdExtraSettings({ pdAspectSide: 1 }) })).toBe(true);
		expect(scu(base, { ...base, pdExtra: pickPdExtraSettings({ pdGeometry: 'classic' }) })).toBe(true);
	});

	test('其余键仍按引用比(新数组即重渲),键数不同即重渲', ()=>{
		const base = { pdMethod: 'ptolemy', rows: [], pdExtra: pickPdExtraSettings({}) };
		expect(scu(base, { ...base, rows: [] })).toBe(true);
		expect(scu(base, { ...base, extraKey: 1 })).toBe(true);
	});
});
