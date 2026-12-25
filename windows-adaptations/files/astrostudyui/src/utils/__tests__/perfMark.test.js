const fs = require('fs');
const path = require('path');

describe('perfMark interaction span contract', () => {
	let rafQueue;
	let perfMark;

	const flushRaf = () => {
		let guard = 0;
		while (rafQueue.length && guard < 32) {
			const cb = rafQueue.shift();
			cb();
			guard += 1;
		}
	};

	beforeEach(() => {
		jest.resetModules();
		rafQueue = [];
		global.requestAnimationFrame = (cb) => { rafQueue.push(cb); return rafQueue.length; };
		window.requestAnimationFrame = global.requestAnimationFrame;
		perfMark = require('../perfMark');
	});

	function recentSamples(n) {
		return perfMark.perfRecent(n || 50).filter((s) => s.op === 'interaction');
	}

	it('drops panel-ready whose technique mismatches the start attribution (serviceKey bug class)', () => {
		perfMark.setCurrentTechnique('shusuan');
		perfMark.markInteractionStart('shusuan');
		perfMark.markPanelReady('shaozi');
		flushRaf();
		expect(recentSamples().length).toBe(0);
		perfMark.markPanelReady('shusuan');
		flushRaf();
		expect(recentSamples().length).toBe(1);
		expect(recentSamples()[0].tech).toBe('shusuan');
	});

	it('keeps a consumed sample even if a new gesture lands inside the double-rAF window', () => {
		perfMark.setCurrentTechnique('ziwei');
		perfMark.markInteractionStart('ziwei');
		perfMark.markPanelReady('ziwei');
		document.dispatchEvent(new Event('pointerdown'));
		flushRaf();
		const samples = recentSamples();
		expect(samples.length).toBe(1);
		expect(samples[0].tech).toBe('ziwei');
	});

	it('still discards dangling starts older than MAX_SPAN', () => {
		const nowSpy = jest.spyOn(performance, 'now');
		nowSpy.mockReturnValue(1000);
		perfMark.setCurrentTechnique('bazi');
		perfMark.markInteractionStart('bazi');
		nowSpy.mockReturnValue(1000 + 15000 + 1);
		perfMark.markPanelReady('bazi');
		flushRaf();
		expect(recentSamples().length).toBe(0);
		nowSpy.mockRestore();
	});

	it('KinAstroMain marks panel-ready with tab-attribution key (hostModuleKey || moduleKey), never serviceKey', () => {
		const src = require('./helpers/sourceSet').readSource(
			path.join(__dirname, '..', '..', 'components', 'kinastro', 'KinAstroMain.js')
		);
		expect(src.match(/markPanelReady\(this\.config\.serviceKey\)/g)).toBeNull();
		const attributionMarks = src.match(/markPanelReady\(this\.props\.hostModuleKey \|\| this\.config\.moduleKey\)/g) || [];
		expect(attributionMarks.length).toBeGreaterThanOrEqual(2);
		expect(src.match(/markPanelReady\(this\.config\.moduleKey\)/g)).toBeNull();
	});
});
