// 盘图以外的单字术语与连写:每一段都认得才整串换;认不出一段就整串留原文。只在带标记的节点生效。
import { toEn } from '../scriptConvert/enConverter';
import { glyphTextEn, GLYPH_SCOPE, GLYPH_PAGES } from '../scriptConvert/enGlyphText';

const on = (t, page)=>toEn(t, `${page} ${GLYPH_SCOPE}`);

describe('英文界面 · 盘图以外的单字与连写', ()=>{
	test('干支 / 五行 / 卦的单字与斜杠、顿号连写', ()=>{
		expect(on('未 / 寅 / 未', 'cnyibu')).toBe('Wei / Yin / Wei');
		expect(on('震、离、坎', 'cnyibu')).toBe('Zhen, Li, Kan');
		expect(on('寅辰丑丑', 'guolao')).toBe('Yin Chen Chou Chou');
		expect(on('28戌23', 'guolao')).toBe('28 Xu 23');
		expect(on('卯(4宫)', 'taiyi')).toBe('Mao (Palace 4)');
		expect(on('无', 'taiyi')).toBe('None');
	});
	test('同一个字按页取义:七政的「金」是金星,别页是五行', ()=>{
		expect(on('金', 'guolao')).toBe('Venus');
		expect(on('金', 'cnyibu')).toBe('Metal');
	});
	test('没有标记的节点(盘面字形)不动', ()=>{
		expect(toEn('午', 'taiyi')).toBe('午');
		expect(toEn('未 / 寅 / 未', 'cnyibu')).toBe('未 / 寅 / 未');
	});
	test('金函玉镜的门、星逐宫连写', ()=>{
		expect(on('門：乾休、兌生；星：乾太乙、中攝提、巽軒轅', 'taiyi')).toBe('Gates: Qian: Rest, Dui: Life; Stars: Qian: Tai Yi, Center: She Ti, Xun: Xuan Yuan');
	});
	test('古文句子不拆:有一段认不出就整串留原文', ()=>{
		expect(on('憂人災而天下亂。', 'taiyi')).toBe('憂人災而天下亂。');
		expect(on('戌宮刃與耗,十二三歲命不牢', 'mingother')).toBe('戌宮刃與耗,十二三歲命不牢');
		expect(glyphTextEn('生死有命', 'taiyi', ()=>undefined)).toBe(undefined);
	});
	test('并列清单不被一字句式从中间劈开', ()=>{
		expect(toEn('天德合、天喜、灭门', 'cnyibu')).toBe('Tian De He, Tian Xi, Mie Men');
	});
	test('西洋占星页不进这套规则', ()=>{
		['astrochart', 'auxchart', 'direction', 'relativechart', 'indiachart'].forEach((p)=>expect(GLYPH_PAGES.indexOf(p)).toBe(-1));
	});
	it('括号 / 分号里自带逗号的补充句按整条对照;多对引号各归各', ()=>{
		expect(toEn('3（四/对分，艰难拖延后达成）', 'astrochart')).toBe('3 (square or opposition, perfected after difficulty and delay)');
		expect(toEn('· 第 8 法「不正」或作「不专」；', 'liureng').trim()).toBe('· Rule 8: "irregular" is also written "not exclusive";');
	});
	it('中式各页的「木·火·土」是五行,占星页仍是行星', ()=>{
		expect(toEn('木·火·土', 'zeri bazi')).toBe('Wood · Fire · Earth');
		expect(toEn('金、水', 'cnyibu')).toBe('Metal, Water');
		expect(toEn('木·火·土', 'astrochart')).toBe('Jupiter · Mars · Saturn');
	});
	it('六爻:卦名宫属 / 世应爻位 / 间爻关系整条译', ()=>{
		expect(toEn('天泽履-艮宫土', 'guazhan')).toBe('Lü (Heaven over Lake) · Gen Palace (Earth)');
		expect(toEn('世5', 'guazhan')).toBe('Shi (Line 5)');
		expect(toEn('受应克', 'guazhan')).toBe('Controlled by Ying');
		expect(toEn('世五应二之间', 'guazhan')).toBe('Between Shi (Line 5) and Ying (Line 2)');
		expect(toEn('卦身:辰伏', 'guazhan')).toBe('Hexagram Body: Chen (Hidden)');
	});
});
