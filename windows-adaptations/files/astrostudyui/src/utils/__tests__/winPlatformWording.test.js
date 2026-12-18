// horosa_win_platform_wording_v1(Windows 版):界面文案里苹果键盘 / 苹果系统的写法在打包时换成 Windows 的。
// 规则是 scripts/winPlatformWording.js 里的纯函数,接线在 .umirc.js(webpack 预处理)。这里钉四件事:
//   ① 每条规则各自的换法(含次序:组合键先于单个键帽);
//   ② 全部界面源码与英文表换完之后不剩苹果键帽(快捷键现算那一个文件除外 —— 它按键盘自己判);
//   ③ 英文表换完仍是合法 JSON、条目一条不少(两句不同的中文不会被换成同一句而互相盖掉)、
//      中文键只按键帽规则变(与源码里的中文原句换法一致,整句对照才查得到)、英文值里不剩苹果系统名;
//   ④ .umirc.js 的接线与回退开关在。
import fs from 'fs';
import path from 'path';

const { toWindowsWording, withWindowsFonts, GLYPH_RULES, ENGLISH_RULES } = require('../../../scripts/winPlatformWording');
const loader = require('../../../scripts/win-platform-wording-loader');

const UI_ROOT = path.resolve(__dirname, '../../..');
const SRC = path.join(UI_ROOT, 'src');
const EN_DIR = path.join(SRC, 'utils', 'scriptConvert', 'en');
const GLYPH = /[⌘⇧⌥⌃]/;

function walk(dir, out){
	fs.readdirSync(dir, { withFileTypes: true }).forEach((e)=>{
		const p = path.join(dir, e.name);
		if(e.isDirectory()){ if(e.name !== '__tests__' && e.name !== 'node_modules'){ walk(p, out); } }
		else if(/\.(js|jsx|json)$/.test(e.name)){ out.push(p); }
	});
	return out;
}

describe('Windows 版界面文案:苹果键盘 / 苹果系统的写法换成 Windows 的', ()=>{
	it('① 逐条规则', ()=>{
		const t = (s, english)=>toWindowsWording(s, { english: !!english });
		expect(t('撤销(⌘Z)')).toBe('撤销(Ctrl+Z)');
		expect(t('可以放回(⇧⌘Z 重做)')).toBe('可以放回(Ctrl+Shift+Z 重做)');
		expect(t('⌘Z / ⇧⌘Z')).toBe('Ctrl+Z / Ctrl+Shift+Z');
		expect(t('按 / 或 ⌘F 聚焦')).toBe('按 / 或 Ctrl+F 聚焦');
		expect(t('返回(⌘[)')).toBe('返回(Ctrl+[)');
		expect(t('或按 ⌘↓ / ⌘O')).toBe('或按 Ctrl+↓ / Ctrl+O');
		expect(t('<kbd>⌘ K</kbd>')).toBe('<kbd>Ctrl+K</kbd>');
		expect(t('title="⌘↩"')).toBe('title="Ctrl+Enter"');
		expect(t("['⌘ Enter', '开始运行']")).toBe("['Ctrl+Enter', '开始运行']");
		expect(t('⌘/Ctrl+滚轮缩放')).toBe('Ctrl+滚轮缩放');
		expect(t('用 ⌘ / Ctrl + 滚轮以光标为锚点缩放')).toBe('用 Ctrl + 滚轮以光标为锚点缩放');
		expect(t("{keyCap('⌘')} {keyCap('F')}")).toBe("{keyCap('Ctrl')} {keyCap('F')}");
		expect(t('⌥⌘I')).toBe('Ctrl+Alt+I');
		expect(t('备份到「文稿/Horosa Backups」')).toBe('备份到「文档/Horosa Backups」');
		expect(t('一份文稿')).toBe('一份文稿');   // 只换带书名号的系统文件夹名
		// 没有这些字样的原样返回(同一个对象,不白拷)
		const plain = 'const a = 1; // 普通源码';
		expect(t(plain)).toBe(plain);
		// 英文系统名:只在英文表里换;中文键里的「Mac」「Finder」不动
		expect(t('stored only on this Mac', true)).toBe('stored only on this PC');
		expect(t('this Mac’s fonts', true)).toBe('this PC’s fonts');
		expect(t('kept in the system Keychain', true)).toBe('kept in Windows data protection');
		expect(t('"这台 Mac 已准备好":"This Mac is ready"', true)).toBe('"这台 Mac 已准备好":"This PC is ready"');
		expect(t('"诊断中心和 Finder 入口":"Diagnostics Center and Finder buttons"', true)).toBe('"诊断中心和 Finder 入口":"Diagnostics Center and File Explorer buttons"');
		expect(t('stored only on this Mac', false)).toBe('stored only on this Mac');
		expect(GLYPH_RULES.length).toBeGreaterThanOrEqual(10);
		expect(ENGLISH_RULES.length).toBeGreaterThanOrEqual(6);
	});

	it('② 全部界面源码与英文表换完之后不剩苹果键帽;判别力:换之前确实有', ()=>{
		const files = walk(SRC, []).filter((p)=>!/[\\/]utils[\\/]commands[\\/]shortcuts\.js$/.test(p));
		expect(files.length).toBeGreaterThan(1500);
		let before = 0;
		const left = [];
		files.forEach((p)=>{
			const src = fs.readFileSync(p, 'utf8');
			if(!GLYPH.test(src)){ return; }
			before += 1;
			const out = loader.call({ resourcePath: p, cacheable(){} }, src);
			if(GLYPH.test(out)){ left.push(path.relative(UI_ROOT, p)); }
		});
		expect(before).toBeGreaterThanOrEqual(25);
		expect(left).toEqual([]);
	});

	it('③ 英文表:换完仍是合法 JSON、条目不少、中文键只按键帽规则变、英文值里不剩苹果系统名', ()=>{
		const tables = fs.readdirSync(EN_DIR).filter((n)=>/\.json$/.test(n));
		expect(tables.length).toBeGreaterThanOrEqual(5);
		const keysOf = (node, out)=>{
			if(Array.isArray(node)){ node.forEach((x)=>keysOf(x, out)); }
			else if(node && typeof node === 'object'){ Object.keys(node).forEach((k)=>{ out.keys.push(k); if(typeof node[k] === 'string'){ out.values.push(node[k]); }else{ keysOf(node[k], out); } }); }
			else if(typeof node === 'string'){ out.values.push(node); }
			return out;
		};
		let changedKeys = 0;
		tables.forEach((name)=>{
			const p = path.join(EN_DIR, name);
			const raw = fs.readFileSync(p, 'utf8');
			const out = loader.call({ resourcePath: p, cacheable(){} }, raw);
			const a = keysOf(JSON.parse(raw), { keys: [], values: [] });
			const b = keysOf(JSON.parse(out), { keys: [], values: [] });
			expect(b.keys.length).toBe(a.keys.length);
			// 中文键:与「源码里的中文原句」同一把尺(只有键帽规则,没有英文系统名规则)
			expect(b.keys).toEqual(a.keys.map((k)=>toWindowsWording(k)));
			changedKeys += a.keys.filter((k, i)=>k !== b.keys[i]).length;
			b.values.forEach((v)=>{
				expect(GLYPH.test(v)).toBe(false);
				expect(/\bthis Mac\b|\bThis Mac\b|system Keychain|Keychain master key|macOS didn/.test(v)).toBe(false);
			});
		});
		expect(changedKeys).toBeGreaterThanOrEqual(20);   // 判别力:确有带键帽的整句在表里
	});

	it('⑤ 字体栈:只写了苹果系统字体的补上 Segoe UI;已有的不动;全部样式与脚本换完后不剩漏网的', ()=>{
		expect(withWindowsFonts('font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;')).toBe('font-family: -apple-system, BlinkMacSystemFont, Segoe UI, "PingFang SC", sans-serif;');
		expect(withWindowsFonts("const f = \"-apple-system, 'PingFang SC', sans-serif\";")).toBe("const f = \"-apple-system, Segoe UI, 'PingFang SC', sans-serif\";");
		const has = "font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto;";
		expect(withWindowsFonts(has)).toBe(has);
		expect(withWindowsFonts('a { color: red; }')).toBe('a { color: red; }');
		// 压缩过的样式表整份一行:逐条声明认,有的已带 Segoe UI、有的没有
		expect(withWindowsFonts('a{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto}b{font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}c{font:12px -apple-system,"PingFang SC";color:red}'))
			.toBe('a{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto}b{font-family:-apple-system,BlinkMacSystemFont,Segoe UI, "PingFang SC",sans-serif}c{font:12px -apple-system,Segoe UI, "PingFang SC";color:red}');
		// 产物插件:只动 .css,内容没变的不换对象
		const { WinFontStacksPlugin } = require('../../../scripts/winPlatformWording');
		const asset = (text)=>({ source: ()=>text, size: ()=>text.length });
		const compilation = { assets: { 'a.css': asset('x{font-family:-apple-system,"PingFang SC"}'), 'b.css': asset('x{color:red}'), 'c.js': asset('var f="-apple-system, serif"') } };
		const keepB = compilation.assets['b.css'];
		let tapped = null;
		new WinFontStacksPlugin().apply({ hooks: { emit: { tap: (_name, fn)=>{ tapped = fn; } } } });
		tapped(compilation);
		expect(compilation.assets['a.css'].source()).toBe('x{font-family:-apple-system,Segoe UI, "PingFang SC"}');
		expect(compilation.assets['a.css'].size()).toBe(Buffer.byteLength(compilation.assets['a.css'].source()));
		expect(compilation.assets['b.css']).toBe(keepB);
		expect(compilation.assets['c.js'].source()).toBe('var f="-apple-system, serif"');
		const styles = [];
		const walkAll = (dir)=>fs.readdirSync(dir, { withFileTypes: true }).forEach((e)=>{
			const p = path.join(dir, e.name);
			if(e.isDirectory()){ if(e.name !== '__tests__'){ walkAll(p); } }
			else if(/\.(js|jsx|less|css)$/.test(e.name)){ styles.push(p); }
		});
		walkAll(SRC);
		let fixed = 0;
		const left = [];
		styles.forEach((p)=>{
			const src = fs.readFileSync(p, 'utf8');
			if(src.indexOf('-apple-system,') < 0){ return; }
			const out = loader.call({ resourcePath: p, cacheable(){} }, src);
			if(out !== src){ fixed += 1; }
			out.split('\n').forEach((line, i)=>{ if(line.indexOf('-apple-system,') >= 0 && !/Segoe UI/.test(line)){ left.push(`${path.relative(UI_ROOT, p)}:${i + 1}`); } });
		});
		expect(fixed).toBeGreaterThanOrEqual(4);
		expect(left).toEqual([]);
	});

	it('④ .umirc.js 接线:预处理规则、排除快捷键现算文件与用例、回退开关', ()=>{
		const rc = fs.readFileSync(path.join(UI_ROOT, '.umirc.js'), 'utf8');
		expect(rc).toContain("config.module.rule('win-platform-wording')");
		expect(rc).toContain(".enforce('pre')");
		expect(rc).toContain("require.resolve('./scripts/win-platform-wording-loader.js')");
		expect(rc).toContain("process.env.HOROSA_WIN_WORDING !== '0'");
		expect(rc).toContain("config.plugin('win-font-stacks').use(require('./scripts/winPlatformWording').WinFontStacksPlugin);");
		expect(rc).toMatch(/shortcuts\\\.js\$/);
		// 加载器按文件路径认英文表
		expect(loader.call({ resourcePath: path.join(EN_DIR, 'phrases.json') }, '"k":"on this Mac"')).toBe('"k":"on this PC"');
		expect(loader.call({ resourcePath: path.join(SRC, 'components', 'x.js') }, "'on this Mac'")).toBe("'on this Mac'");
	});
});
