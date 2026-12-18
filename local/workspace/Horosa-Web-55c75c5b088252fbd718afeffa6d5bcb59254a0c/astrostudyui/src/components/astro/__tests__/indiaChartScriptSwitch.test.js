// 印占三张盘:数据没变、只换显示语言时也要重画 —— 福点等点位在英文下用缩写(LoF),切回中文不能停在缩写上。
import React from 'react';
import { render, unmountComponentAtNode } from 'react-dom';
import { act } from 'react-dom/test-utils';
import * as AstroConst from '../../../constants/AstroConst';
import IndiaSouthChart from '../IndiaSouthChart';
import IndiaNorthChart from '../IndiaNorthChart';
import IndiaEastChart from '../IndiaEastChart';
import { applyScriptMode, UI_EN, SCRIPT_HANS } from '../../../utils/scriptMode';

const value = { chart: { objects: [
	{ id: AstroConst.ASC, sign: 'Aries', signlon: 3, lon: 3 },
	{ id: AstroConst.PARS_FORTUNA, sign: 'Leo', signlon: 12, lon: 132 },
], houses: [] } };

beforeAll(()=>{ global.React = React; });

describe('换显示语言后三张印占盘重画', ()=>{
	it.each([['南印', IndiaSouthChart], ['北印', IndiaNorthChart], ['东印', IndiaEastChart]])('%s', async (_, Chart)=>{
		await act(async ()=>{ await applyScriptMode(UI_EN); });
		const container = document.createElement('div');
		document.body.appendChild(container);
		act(()=>{ render(<Chart value={value} height={600} planetDisplay={[AstroConst.ASC]} lotsDisplay={[AstroConst.PARS_FORTUNA]} chartnum={1} />, container); });
		expect(container.textContent).toContain('LoF');
		await act(async ()=>{ await applyScriptMode(SCRIPT_HANS); });
		expect(container.textContent).not.toContain('LoF');
		expect(container.textContent).toContain('福点');
		unmountComponentAtNode(container);
		container.remove();
	});
});
