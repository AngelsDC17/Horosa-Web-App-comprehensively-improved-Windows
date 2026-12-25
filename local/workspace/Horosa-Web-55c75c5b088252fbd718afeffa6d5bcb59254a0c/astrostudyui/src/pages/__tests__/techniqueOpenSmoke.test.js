global.React = require('react');

if(!window.matchMedia){
	window.matchMedia = (query) => ({
		matches: false, media: query, onchange: null,
		addListener: () => {}, removeListener: () => {},
		addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false,
	});
}
if(!window.ResizeObserver){
	window.ResizeObserver = class { observe(){} unobserve(){} disconnect(){} };
}
if(!window.IntersectionObserver){
	window.IntersectionObserver = class { constructor(){ this.root = null; } observe(){} unobserve(){} disconnect(){} takeRecords(){ return []; } };
}
if(!window.requestIdleCallback){
	window.requestIdleCallback = (cb) => setTimeout(() => cb({ didTimeout: false, timeRemaining: () => 50 }), 1);
	window.cancelIdleCallback = (id) => clearTimeout(id);
}
if(!window.Worker){
	window.Worker = class { constructor(){ this.onmessage = null; } postMessage(){} terminate(){} addEventListener(){} removeEventListener(){} };
}
if(!window.URL.createObjectURL){ window.URL.createObjectURL = () => 'blob:jsdom'; }
if(!window.URL.revokeObjectURL){ window.URL.revokeObjectURL = () => {}; }
if(!window.scrollTo){ window.scrollTo = () => {}; }
if(!Element.prototype.scrollIntoView){ Element.prototype.scrollIntoView = () => {}; }
if(!Element.prototype.scrollTo){ Element.prototype.scrollTo = () => {}; }
if(typeof window.SVGElement !== 'undefined'){
	if(!window.SVGElement.prototype.getBBox){ window.SVGElement.prototype.getBBox = () => ({ x: 0, y: 0, width: 0, height: 0 }); }
	if(!window.SVGElement.prototype.getComputedTextLength){ window.SVGElement.prototype.getComputedTextLength = () => 0; }
	if(!window.SVGElement.prototype.getTotalLength){ window.SVGElement.prototype.getTotalLength = () => 0; }
	if(!window.SVGElement.prototype.getPointAtLength){ window.SVGElement.prototype.getPointAtLength = () => ({ x: 0, y: 0 }); }
}
(function stubCanvas2D(){
	const ctxStub = new Proxy({}, {
		get(_t, key){
			if(key === 'measureText') return () => ({ width: 0, actualBoundingBoxAscent: 0, actualBoundingBoxDescent: 0 });
			if(key === 'getImageData') return () => ({ data: new Uint8ClampedArray(4), width: 1, height: 1 });
			if(key === 'createImageData') return () => ({ data: new Uint8ClampedArray(4), width: 1, height: 1 });
			if(key === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
			if(key === 'createLinearGradient' || key === 'createRadialGradient' || key === 'createPattern') return () => ({ addColorStop(){} });
			if(key === 'canvas') return document.createElement('canvas');
			if(typeof key === 'symbol') return undefined;
			return () => undefined;
		},
		set(){ return true; },
	});
	window.HTMLCanvasElement.prototype.getContext = function(){ return ctxStub; };
	window.HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,';
	window.HTMLCanvasElement.prototype.toBlob = (cb) => { if(cb) cb(null); };
})();
global.fetch = jest.fn(() => new Promise(() => {}));
if(!window.WebSocket){ window.WebSocket = class { constructor(){ this.readyState = 0; } send(){} close(){} addEventListener(){} removeEventListener(){} }; }
jest.mock('../../utils/request', () => jest.fn(() => new Promise(() => {})));

import React from 'react';
import ReactDOM from 'react-dom';
import { act } from 'react-dom/test-utils';
import fs from 'fs';
import path from 'path';

jest.setTimeout(120000);

const INDEX_PATH = path.resolve(__dirname, '..', 'index.js');
const INDEX_SRC = require('../../utils/__tests__/helpers/sourceSet').readSource(INDEX_PATH);

function readImportMap(src){
	const map = {};
	const lazyRe = /const\s+([A-Za-z0-9_]+)\s*=\s*lazyPreloadable\(\s*\(\)\s*=>\s*import\(\s*(?:\/\*[^*]*\*\/\s*)?'([^']+)'\s*\)/g;
	let m;
	while((m = lazyRe.exec(src))){ map[m[1]] = m[2]; }
	const staticRe = /^import\s+([A-Za-z0-9_]+)\s+from\s+'(\.\.\/components\/[^']+)';/gm;
	while((m = staticRe.exec(src))){ if(!map[m[1]]) map[m[1]] = m[2]; }
	return map;
}

const WRAPPERS = new Set(['FreezeInactive', 'TechniqueErrorBoundary', 'Suspense', 'React', 'Fragment', 'TabPane', 'div']);
function readPanes(src){
	const panes = [];
	const paneRe = /<TabPane\b[^>]*\bkey="([A-Za-z0-9_]+)"[^>]*>([\s\S]*?)<\/TabPane>/g;
	let m;
	while((m = paneRe.exec(src))){
		const key = m[1];
		const body = m[2];
		const tagRe = /<([A-Z][A-Za-z0-9_.]*)\b/g;
		let t;
		let comp = null;
		while((t = tagRe.exec(body))){ if(!WRAPPERS.has(t[1])){ comp = t[1]; break; } }
		if(comp) panes.push({ key, comp });
	}
	return panes;
}

const IMPORT_MAP = readImportMap(INDEX_SRC);
const PANES = readPanes(INDEX_SRC);
const MIN_PANES = 27;

const astroModel = require('../../models/astro').default;
const appModel = require('../../models/app').default;
const userModel = require('../../models/user').default;
const { convertToArray } = require('../../utils/helper');

function noop(){}
function buildProps(key){
	const astro = astroModel.state;
	const app = appModel.state;
	const user = userModel.state;
	const fields = astro.fields;
	const chartObj = astro.chartObj;
	const dispatch = jest.fn(() => Promise.resolve());
	return {
		...app,
		...user,
		value: chartObj, chart: chartObj, chartObj,
		onChange: noop,
		fields, fieldsAry: convertToArray(fields),
		height: astro.height,
		hook: (astro.predictHook && astro.predictHook[key]) || { fun: null },
		predictHook: astro.predictHook,
		dispatch,
		currentTab: key,
		currentSubTab: null,
		active: true,
		baziCalibreOverride: astro.baziCalibreOverride,
	};
}

class Catcher extends React.Component {
	constructor(props){ super(props); this.state = { err: null }; }
	static getDerivedStateFromError(err){ return { err }; }
	componentDidCatch(err, info){ this.props.onError(err, info); }
	render(){ return this.state.err ? React.createElement('div', { 'data-smoke': 'boundary-hit' }) : this.props.children; }
}

function describeError(err, info){
	const msg = err && (err.stack || err.message || String(err));
	const stack = info && info.componentStack ? `\n组件栈:${String(info.componentStack).split('\n').slice(0, 8).join('\n')}` : '';
	return `${msg}${stack}`;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function mountTechnique(pane){
	const rel = IMPORT_MAP[pane.comp];
	if(!rel) throw new Error(`index.js 面板 ${pane.key} 的组件 ${pane.comp} 在 import 表里找不到(lazyPreloadable/静态 import 形变了?)`);
	const mod = require(path.posix.join('..', rel));
	const Comp = mod && (mod.default || mod);
	if(typeof Comp !== 'function' && !(Comp && typeof Comp === 'object')) throw new Error(`组件模块 ${rel} 没有可渲染的默认导出`);

	const errors = [];
	const onWindowError = (ev) => { errors.push('未捕获异常: ' + describeError(ev.error || ev.message)); };
	const onRejection = (ev) => { errors.push('未处理 rejection: ' + describeError(ev.reason)); };
	window.addEventListener('error', onWindowError);
	window.addEventListener('unhandledrejection', onRejection);

	const container = document.createElement('div');
	document.body.appendChild(container);
	const props = buildProps(pane.key);
	try{
		await act(async () => {
			ReactDOM.render(
				React.createElement(Catcher, { onError: (err, info) => errors.push('边界接到异常: ' + describeError(err, info)) },
					React.createElement(React.Suspense, { fallback: null }, React.createElement(Comp, props))),
				container,
			);
		});
		for(let i = 0; i < 6; i++){ await act(async () => { await sleep(40); }); }
		const html = container.innerHTML || '';
		if(container.querySelector('[data-smoke="boundary-hit"]') && !errors.length) errors.push('边界命中但无异常记录(不应发生)');
		if(/该面板.{0,40}加载出错/.test(container.textContent || '')) errors.push('首屏出现技法错误边界回退卡片(该面板…加载出错)');
		return { errors, htmlLength: html.length };
	}finally{
		try{ await act(async () => { ReactDOM.unmountComponentAtNode(container); }); }catch(e){ errors.push('卸载时异常: ' + describeError(e)); }
		container.remove();
		window.removeEventListener('error', onWindowError);
		window.removeEventListener('unhandledrejection', onRejection);
	}
}

describe('全技法首屏挂载冒烟(打开就不能炸;面板表从 pages/index.js 现读)', () => {
	test(`index.js 顶层技法页 ≥ ${MIN_PANES} 个且每页组件都能映射到模块(解析失效即红)`, () => {
		expect(PANES.length).toBeGreaterThanOrEqual(MIN_PANES);
		const unmapped = PANES.filter((p) => !IMPORT_MAP[p.comp]).map((p) => `${p.key}→${p.comp}`);
		expect(unmapped).toEqual([]);
		const keys = PANES.map((p) => p.key);
		expect(new Set(keys).size).toBe(keys.length);
	});

	test.each(PANES.map((p) => [p.key, p.comp, p]))('技法页 %s(%s)首屏真挂载不抛、无回退卡片', async (_key, _comp, pane) => {
		const r = await mountTechnique(pane);
		expect(`${pane.key}: ${r.errors.join('\n---\n')}`).toBe(`${pane.key}: `);
		expect(r.htmlLength).toBeGreaterThan(0);
	});
});
