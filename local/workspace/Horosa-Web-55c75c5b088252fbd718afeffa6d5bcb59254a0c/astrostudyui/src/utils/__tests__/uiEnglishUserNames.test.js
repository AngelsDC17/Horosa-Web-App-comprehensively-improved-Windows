// 英文界面三条底线:用户起的名字原样显示;普通词不逐字硬拼;英文对照只按需加载(中文档不背它)
import fs from 'fs';
import path from 'path';
import { renderToStaticMarkup } from 'react-dom/server';
import { userNameClass } from '../uiEnglish';
import { EN_KEEP_CLASS } from '../scriptMode';
import { toEn } from '../scriptConvert/enConverter';
import { renderRecordNameCell, renderTrashNameCell } from '../../components/common/RecordNameCell';

const SRC = path.resolve(__dirname, '../..');
function jsFiles(dir, out = []){
	fs.readdirSync(dir, { withFileTypes: true }).forEach((e)=>{
		const p = path.join(dir, e.name);
		if(e.isDirectory()){ if(e.name !== '__tests__' && !e.name.startsWith('.umi')){ jsFiles(p, out); } }
		else if(/\.jsx?$/.test(e.name)){ out.push(p); }
	});
	return out;
}

describe('英文界面:名字、硬拼、加载', ()=>{
	test('用户起的名字带「原样保留」标记;空名与软件拼的标题照常翻译', ()=>{
		expect(userNameClass('王木')).toBe(EN_KEEP_CLASS);
		expect(userNameClass('')).toBeNull();
		expect(userNameClass(undefined)).toBeNull();
		expect(userNameClass('内圈：王木')).toBeNull();
		[renderRecordNameCell('王木', {}), renderTrashNameCell('王木')].forEach((n)=>{
			expect(renderToStaticMarkup(n)).toBe(`<span class="${EN_KEEP_CLASS}">王木</span>`);
		});
		expect(renderToStaticMarkup(renderRecordNameCell('', {}))).not.toContain(EN_KEEP_CLASS);
	});

	test('两个单字只有同类术语才连写', ()=>{
		['王平', '王木', '强人', '生子'].forEach((w)=>expect(toEn(w, 'bazi glyphtext')).toBe(w));
		expect(toEn('子丑', 'bazi glyphtext')).not.toMatch(/[一-鿿]/);
		expect(toEn('午旺', 'bazi glyphtext')).toBe('Wu Prosperous');
		expect(toEn('乾休', 'taiyi glyphtext')).toMatch(/Rest/);
	});

	test('动爻个数不当成爻位', ()=>{
		expect(toEn('2 个爻动', 'guazhan')).toBe('2 moving lines');
		expect(toEn('2爻动', 'guazhan')).toBe('Line 2 moves');
	});

	test('「A+B」只把尊贵项后几项小写,星名不改大小写', ()=>{
		expect(toEn('太阳+月亮', 'astrochart')).toBe('Sun + Moon');
		expect(toEn('本垣+夜三分+界', 'astrochart')).toBe('Domicile + night triplicity + bounds');
	});

	test('英文对照只由显示层按需加载,组件里不许静态引入', ()=>{
		const bad = jsFiles(SRC).filter((p)=>/^\s*import\s[^;]*from\s+['"][^'"]*scriptConvert\/enConverter['"]/m.test(fs.readFileSync(p, 'utf8')));
		expect(bad.map((p)=>path.relative(SRC, p))).toEqual([]);
	});
});
