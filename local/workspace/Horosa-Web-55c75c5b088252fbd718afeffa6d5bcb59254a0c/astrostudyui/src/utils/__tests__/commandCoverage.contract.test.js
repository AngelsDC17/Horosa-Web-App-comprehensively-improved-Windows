// 覆盖合同:软件里「能去的地方、页头能点的动作」必须都在命令表里 —— 命令面板、快捷键、系统菜单、AI 工具共用这一张表,
// 漏登记 = 用户搜不到、AI 也够不着。新加页面 / 子页 / 菜单项没接上就红。
import fs from 'fs';
import path from 'path';
import { listNavPages, registerNavPages } from '../navCatalog';
import { navCommands } from '../../components/command/CommandCenter';
import { listSubPages, SUB_PAGE_TITLES } from '../commands/subPages';
import { AUX_SUBTABS, CNYIBU_SUBTABS, ZERI_SUBTABS, CNTRADITION_SUBTABS } from '../../constants/SubTabRegistry';
import { COMMAND_GROUP_ORDER, COMMAND_AGENT_KINDS } from '../commands/registry';

const { readSource } = require('./helpers/sourceSet');
const SRC = path.resolve(__dirname, '../..');
const read = (p)=>fs.readFileSync(path.join(SRC, p), 'utf8');
const header = read('components/homepage/PageHeader.js');
const center = read('components/command/CommandCenter.js');
const dock = read('components/common/QuickDockBar.js');
const index = readSource(path.join(SRC, 'pages/index.js'));

describe('每个页面都有命令', ()=>{
	const pages = [];
	const body = index.slice(index.indexOf('const navigationPages = ['), index.indexOf('registerNavPages(navigationPages)'));
	body.replace(/\{ label: '([^']+)', key: '([a-zA-Z0-9]+)', icon: '([^']+)', group: '([^']+)'/g, (m, label, key, icon, group)=>{ pages.push({ label, key, icon, group }); return m; });
	it('主导航页:逐页一条 nav.<键>,重名的带组名', ()=>{
		expect(pages.length).toBeGreaterThan(20);
		registerNavPages(pages);
		expect(listNavPages().length).toBe(pages.length);
		const cmds = navCommands(()=>{});
		pages.forEach((p)=>expect(cmds.map((c)=>c.id)).toContain(`nav.${p.key}`));
		const tops = cmds.filter((c)=>!/^nav\.[^.]+\./.test(c.id)).map((c)=>c.title);
		expect(new Set(tops).size).toBe(tops.length);
		cmds.forEach((c)=>expect(c.agent).toBe('ui'));
	});
	it('聚合页子页:与子页登记表逐键相等,名字与页签上的字相同', ()=>{
		const files = { cnyibu: 'components/cnyibu/CnYiBuMain.js', auxchart: 'components/auxchart/AuxChartMain.js', zeri: 'components/zeri/ZeriMain.js', cntradition: 'components/cntradition/CnTraditionMain.js' };
		const keys = { cnyibu: CNYIBU_SUBTABS, auxchart: AUX_SUBTABS, zeri: ZERI_SUBTABS, cntradition: CNTRADITION_SUBTABS };
		Object.keys(files).forEach((tab)=>{
			expect(Object.keys(SUB_PAGE_TITLES[tab]).sort()).toEqual([...keys[tab]].sort());
			const src = read(files[tab]);
			keys[tab].forEach((k)=>expect(src).toContain(`tab="${SUB_PAGE_TITLES[tab][k]}" key="${k}"`));
		});
		expect(listSubPages().length).toBeGreaterThan(40);
	});
	it('子页的跳转真的放行(导航桥按同一张登记表认)', ()=>{
		expect(index).toContain('zeri: ZERI_SUBTABS, direction: DIRECTION_SUBS.map((d) => d.sub) }[key]');
	});
});

describe('页头每个菜单项都有命令', ()=>{
	const keysIn = (name)=>{
		const i = header.indexOf(`${name} = [`);
		expect(i).toBeGreaterThan(0);
		let end = header.indexOf('[', i); let depth = 0;   // 数组字面量到配对的 ]
		do{ if(header[end] === '['){ depth += 1; } else if(header[end] === ']'){ depth -= 1; } end += 1; }while(depth > 0 && end < header.length);
		return [...header.slice(i, end).matchAll(/key: '([a-zA-Z]+)'/g)].map((m)=>m[1]);
	};
	const cmds = header.slice(header.indexOf('headerCommandsRef.current = ()=>{'), header.indexOf("registerCommands('header'"));
	it.each([['设置菜单', 'const astroSettingsMenu'], ['AI导出菜单', 'const aiExportMenu'], ['管理菜单', 'let pubmenu']])('%s', (label, name)=>{
		const keys = keysIn(name);
		expect(keys.length).toBeGreaterThan(2);
		keys.forEach((k)=>expect({ k, has: cmds.indexOf(`'${k}'`) >= 0 }).toEqual({ k, has: true }));
	});
	it('新命盘旁的菜单:重算当前 / 存为命盘 / 命盘列表', ()=>{
		expect(keysIn('const astroNewChartMenu')).toEqual(['now', 'chartadd', 'chartlist']);
		['chart.recalc', 'chart.save', 'charts.list', 'chart.new'].forEach((id)=>expect(cmds).toContain(`id: '${id}'`));
	});
	it('会落盘 / 进剪贴板 / 装更新的只能用户本人点', ()=>{
		expect(cmds).toMatch(/const out = [\s\S]{0,160}agent: 'user'/);
		expect(cmds).toMatch(/help\.update'[^\n]*agent: 'user'/);
		expect(cmds).toMatch(/help\.diagnostics'[^\n]*agent: 'user'/);
	});
	it('会换掉当前盘的要走审批', ()=>{
		expect(cmds).toMatch(/id: 'chart\.new'[^\n]*agent: 'write'/);
		expect(cmds).toMatch(/id: 'chart\.save'[^\n]*agent: 'write'/);
		expect(dock).toMatch(/id: 'page\.cast', keys: 'mod\+shift\+n', agent: 'write'/);
	});
});

describe('快捷键', ()=>{
	const all = [header, center, dock].join('\n');
	const keys = [...all.matchAll(/keys: '(mod[^']*)'/g)].map((m)=>m[1]);
	// 系统菜单占着的(应用菜单、编辑、窗口)与壳层菜单的缩放 / 重载 / 窗口
	const RESERVED = ['mod+q', 'mod+w', 'mod+h', 'mod+m', 'mod+c', 'mod+v', 'mod+x', 'mod+a', 'mod+z', 'mod+shift+z', 'mod+,', 'mod+u', 'mod+1', 'mod+2', 'mod+r', 'mod+=', 'mod+-', 'mod+0'];
	it('不占系统与壳层菜单的键;除「存」在卜类页与命类页各一条外不重复', ()=>{
		expect(keys.length).toBeGreaterThan(10);
		keys.forEach((k)=>expect(RESERVED).not.toContain(k));
		const dup = keys.filter((k, i)=>keys.indexOf(k) !== i);
		expect(dup).toEqual(['mod+s']);
	});
	it('系统菜单里的页面命令:命令号在表里,快捷键逐条一致,菜单文案 = 命令名', ()=>{
		// horosa_menu_page_commands_v1(Windows 版):壳是 Electron,菜单里那十条的表在 desktop_installer_bundle/electron/menu-commands.js
		// (文案在同目录 shell-strings.json);这里按同一把尺对它 —— 命令号在主界面命令表里、快捷键逐条一致、菜单文案 = 命令名。
		// 壳目录不随产品源入库:两种壳都不在的检出里这一条不比(发布自检的 shell script mode 门另核壳侧的表)。
		const winShell = path.resolve(SRC, '../../../../../desktop_installer_bundle/electron');
		const shell = path.resolve(SRC, '../../../Horosa_Desktop_Installer/src-tauri');
		const onWin = fs.existsSync(path.join(winShell, 'menu-commands.js'));
		if(!onWin && !fs.existsSync(path.join(shell, 'src/ui_menu.rs'))){ return; }
		const strings = JSON.parse(fs.readFileSync(onWin ? path.join(winShell, 'shell-strings.json') : path.join(shell, 'shell_strings.json'), 'utf8'));
		const rows = onWin
			? require(path.join(winShell, 'menu-commands.js')).PAGE_COMMAND_ITEMS.map((x)=>[null, x.text, x.command, x.accelerator])
			: [...fs.readFileSync(path.join(shell, 'src/ui_menu.rs'), 'utf8').matchAll(/\("(menu\.[a-z_]+)", "([a-z.]+)", Some\("([^"]+)"\)\)/g)];
		if(onWin){
			// 壳自己占着的键(缩放 / 全屏 / 退出)不许与页面命令撞;菜单文案三种界面语言俱全
			const own = [...fs.readFileSync(path.join(winShell, 'main.js'), 'utf8').matchAll(/accelerator: '([^']+)'/g)].map((m)=>m[1].toLowerCase().replace('commandorcontrol', 'mod').replace('cmdorctrl', 'mod'));
			expect(own).toEqual(expect.arrayContaining(['mod+=', 'mod+-', 'mod+0']));
			keys.forEach((k)=>expect(own).not.toContain(k));
			rows.forEach(([, text])=>expect({ text, ok: !!(strings[text] && strings[text].hans && strings[text].hant && strings[text].en) }).toEqual({ text, ok: true }));
		}
		expect(rows.length).toBe(10);
		rows.forEach(([, text, id, accel])=>{
			const at = all.indexOf(`id: '${id}'`);
			expect({ id, at: at > 0 }).toEqual({ id, at: true });
			const line = all.slice(at, all.indexOf('\n', at));
			expect({ id, keys: (line.match(/keys: '([^']+)'/) || [])[1] }).toEqual({ id, keys: accel.toLowerCase().replace('cmdorctrl', 'mod') });
			// ⌘S 在命类页存命盘、在卜类页存事盘:菜单上只写「存为…」
			expect(line).toContain(id === 'chart.save' ? "title: '存为命盘'" : `'${strings[text].hans}'`);
		});
	});
	it('组名与执行者取值合法', ()=>{
		[...all.matchAll(/group: '([^']+)', (?:title|icon)/g)].forEach((m)=>expect(COMMAND_GROUP_ORDER).toContain(m[1]));
		[...all.matchAll(/agent: '([a-z]+)'/g)].forEach((m)=>expect(COMMAND_AGENT_KINDS).toContain(m[1]));
	});
});
