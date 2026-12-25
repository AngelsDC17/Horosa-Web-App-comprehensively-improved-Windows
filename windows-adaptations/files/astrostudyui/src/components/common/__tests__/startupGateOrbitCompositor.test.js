import fs from 'fs';
import path from 'path';
import { sgStyle } from '../StartupGate';
import { renderArmillary, ARMILLARY_VIEW } from '../startupArmillary';

const UI = path.resolve(__dirname, '../../../..');
const read = (rel)=>fs.readFileSync(path.join(UI, rel), 'utf8');
const RULES = [
	'.horosa-sg-art .lx-arm-svg, .horosa-sg-art .lx-arm-over { will-change: transform; }',
	'.horosa-sg-art .lx-arm-over { transform-origin: 50% 50%; animation: horosa-sg-orbit 2.2s linear infinite; }',
	'@keyframes horosa-sg-orbit { to { transform: rotate(360deg); } }',
	'@media (prefers-reduced-motion: reduce) { .horosa-sg-art .lx-arm-over { animation: none; } }',
];

describe('启动等待层的绕圈动画只动合成层', ()=>{
	it('样式里有旋转动画、两层各自成层、「减少动态效果」时停住', ()=>{
		const css = sgStyle('x.png');
		RULES.forEach((rule)=>{ expect(css).toContain(rule); });
	});

	it('HTML 模板里的启动骨架用的是同一组规则(逐字)', ()=>{
		const doc = read('src/pages/document.ejs');
		RULES.forEach((rule)=>{ expect(doc).toContain(rule); });
	});

	it('三处都不再起 SVG 自带动画', ()=>{
		['src/components/common/StartupGate.js', 'src/pages/document.ejs', 'src/components/common/BootRouteLoading.js'].forEach((rel)=>{
			expect(read(rel)).not.toMatch(/beginElement/);
		});
	});

	it('绕盒子中心转 = 绕仪器中心转;转一圈的时长与仪器自带动画同一个数;被转的那一层里只有外圈', ()=>{
		expect(ARMILLARY_VIEW.cx * 2).toBe(ARMILLARY_VIEW.w);
		expect(ARMILLARY_VIEW.cy * 2).toBe(ARMILLARY_VIEW.h);
		const html = renderArmillary({ uid: 't' });
		const dur = /<animateTransform class="lx-orbit"[^>]*dur="([^"]+)"/.exec(html);
		expect(dur).toBeTruthy();
		expect(RULES[1]).toContain(`horosa-sg-orbit ${dur[1]} linear infinite`);
		const over = /<svg class="lx-arm-over"[\s\S]*?<\/svg>/.exec(html);
		expect(over).toBeTruthy();
		expect(over[0]).toContain('class="lx-arc"');
		expect(over[0]).not.toMatch(/class="a[lg]\b/);
		const groups = (over[0].match(/<g class="([^"]+)"/g) || []).map((s)=>s.replace(/^<g class="|"$/g, ''));
		expect(groups.sort()).toEqual(['lx-arc-g', 'lx-head', 'lx-stop']);
	});
});
