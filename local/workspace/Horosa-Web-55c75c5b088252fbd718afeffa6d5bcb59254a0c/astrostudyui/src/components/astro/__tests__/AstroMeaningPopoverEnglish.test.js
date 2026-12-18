// 英文档下星盘释义浮窗:渲染前整行换成英文(整行有对照才换),中文档原样
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

// 被测文件按构建期自动注入 React 写 JSX;测试里补全局
global.React = React;

const mockState = { mode: 'en' };
jest.mock('../../../utils/scriptMode', ()=>({
	UI_EN: 'en',
	currentScriptMode: ()=>mockState.mode,
	toDisplayScript: (line, scope)=>require('../../../utils/scriptConvert/enConverter').toEn(line, scope),
}));

// eslint-disable-next-line import/first
import { renderMeaningContent } from '../AstroMeaningPopover';

const TIP = { title: '太阳——"只有我，没有对立"：', tips: ['#### 性质', '**阴阳**：阳性；**昼夜**：昼星；**性质**：暖燥', '=='] };

describe('星盘释义浮窗英文档', ()=>{
	it('英文档整行换:标题、小标题、粗体行都出英文', ()=>{
		mockState.mode = 'en';
		const html = renderMeaningContent(TIP) && renderToStaticMarkup(renderMeaningContent(TIP));
		expect(html).toContain('Nature');
		expect(html).toContain('<strong>Gender</strong>');
		expect(html).toContain('Sun');
		expect(html).not.toMatch(/[一-鿿]/);
	});

	it('中文档原样', ()=>{
		mockState.mode = 'hans';
		const html = renderToStaticMarkup(renderMeaningContent(TIP));
		expect(html).toContain('<strong>阴阳</strong>');
		expect(html).toContain('性质');
	});
});
