// 黄历日卡英文档覆盖:两年逐日渲染,每个文字节点按所在分区走真对照表,不许留中文。
// 宜忌 / 神煞 / 胎神 / 彭祖百忌 / 六曜 / 月相 / 节日等都是 lunar-javascript 给出的封闭词表,一张日卡只露出其中几个,
// 运行时扫荡(只看当天)扫不全 —— 逐日渲染才看得到全集。日卡根上挂了 calendar 分区(择日页弹窗里也按黄历词表)。
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import HuangLiDayCard from '../HuangLiDayCard';
import { buildHuangliDay } from '../huangliDay';
import { yearGods } from '../../fengshui/zeri';
import { toEn } from '../../../utils/scriptConvert/enConverter';

const CJK = /[一-鿿]/;
function scopeOf(el){
	for(let n = el; n && n.nodeType === 1; n = n.parentNode){
		const a = n.getAttribute && n.getAttribute('data-horosa-i18n');
		if(a){ return a; }
	}
	return '';
}

describe('黄历日卡英文档覆盖', ()=>{
	it('两年逐日:日卡里每段字都译得出来(日卡根挂 calendar 分区)', ()=>{
		const left = new Map();
		const start = Date.UTC(2026, 0, 1);
		for(let i = 0; i < 731; i += 1){
			const dt = new Date(start + i * 86400000);
			const day = buildHuangliDay(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
			const box = document.createElement('div');
			box.innerHTML = renderToStaticMarkup(<HuangLiDayCard day={day} />);
			if(i === 0){ expect(box.firstChild.getAttribute('data-horosa-i18n')).toBe('calendar'); }
			const w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
			let n;
			while((n = w.nextNode())){
				const t = n.nodeValue;
				if(!CJK.test(t)){ continue; }
				const out = toEn(t, scopeOf(n.parentNode));
				if(CJK.test(out)){ left.set(t.trim(), (left.get(t.trim()) || 0) + 1); }
			}
		}
		expect([...left.keys()]).toEqual([]);
	});

	it('忌动土方:五黄入中的年份记作中宫,列表里不空一格', ()=>{
		const yg = yearGods(2022);   // 2022 年五黄入中
		expect(yg.wuHuang.gong).toBe(5);
		expect(yg.jiDongDirs).toContain('中宫');
		expect(yg.jiDongDirs.every((d)=>typeof d === 'string' && d.length > 0)).toBe(true);
	});
});
