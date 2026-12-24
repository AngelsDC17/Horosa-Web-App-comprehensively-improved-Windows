// (放在所有 import 之前:jest 会把 jest.mock 提升,但 global 赋值要早于组件模块求值。)
global.React = require('react');

jest.mock('../../astro/AstroHelper', ()=>({
	splitDegree: jest.fn(()=>[0, 0]),
	convertLatToStr: (value)=>`${value}`,
	convertLonToStr: (value)=>`${value}`,
}));
jest.mock('../../liureng/ChuangChart', ()=>({ __esModule: true, default: ()=>null }));
jest.mock('../../amap/GeoCoordModal', ()=>({ __esModule: true, default: ()=>null }));
jest.mock('../../astro/PlusMinusTime', ()=>({ __esModule: true, default: ()=>null }));
jest.mock('../../../utils/request', ()=>jest.fn());
jest.mock('../../../utils/moduleAiSnapshot', ()=>({
	saveModuleAISnapshot: jest.fn(),
	saveModuleAISnapshotLazy: jest.fn(),
}));
jest.mock('../../../utils/preciseCalcBridge', ()=>({
	fetchPreciseNongli: jest.fn(),
	fetchPreciseJieqiSeed: jest.fn(),
}));

import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import SanShiUnitedMain from '../SanShiUnitedMain';
import DateTime from '../../comp/DateTime';

function buildFields(){
	const dt = new DateTime();
	dt.parse('1990-06-15 10:30:00', 'YYYY-MM-DD HH:mm:ss');
	dt.setZone('+08:00');
	return {
		cid: { value: 'smoke' },
		name: { value: '冒烟' },
		date: { value: dt.clone() },
		time: { value: dt.clone() },
		ad: { value: dt.ad },
		zone: { value: '+08:00' },
		lon: { value: 116.4 },
		lat: { value: 39.9 },
		gpsLon: { value: 116.4 },
		gpsLat: { value: 39.9 },
		zodiacal: { value: 0 },
		hsys: { value: 0 },
		timeAlg: { value: 0 },
		gender: { value: 1 },
	};
}

describe('三式页渲染冒烟(打开就不能炸)', ()=>{
	test('主类 render() 不抛 —— issue #65/#68 的直接回归守卫', ()=>{
		const inst = new SanShiUnitedMain({ fields: buildFields(), height: 900 });
		inst.props = { fields: buildFields(), height: 900 };
		expect(()=>inst.render()).not.toThrow();
	});

	const MATRIX = [
		{ paiPanType: 0 },
		{ paiPanType: 1 },
		{ paiPanType: 2 },
		{ paiPanType: 4 },
		{ paiPanType: 6 },
		{ school: '混合' },
		{ shiftPalace: true },
		{ school: '混合', feiMenZhongCan: false },
	];

	function renderPanelHtml(options){
		const host = new SanShiUnitedMain({ fields: buildFields(), height: 900 });
		host.props = { fields: buildFields(), height: 900 };
		host.state = { ...host.state, options: { ...(host.state.options || {}), ...options } };
		const el = host.renderInputPanel();
		const Panel = el.type;
		const inner = new Panel(el.props);
		inner.props = el.props;
		return renderToStaticMarkup(<div>{inner.render()}</div>);
	}

	test('左栏输入面板在全部组合下渲染不抛', ()=>{
		MATRIX.forEach((options)=>{
			expect(()=>renderPanelHtml(options)).not.toThrow();
		});
	});

	test('v3.8.0 新增的 24 档全部真的可达(防「删掉就不报错」式假修复)', ()=>{
		const union = MATRIX.map(renderPanelHtml).join('\n');
		const missing = [
			'年家定局', '日家定局', '刻家分遁', '子正换时', '八门排法', '月家起局',
			'八神取神', '中宫寄宫', '暗干', '暗支', '空亡标注', '四柱空亡',
			'移星值符', '九星飞法', '九门飞法', '九神飞法', '中门飞宫', '中宫门位显示',
			'天盘层', '九星层', '八门层', '九神层', '盘类', '相关人员',
		].filter((label)=>!union.includes(label));
		expect(missing).toEqual([]);
	});
});
