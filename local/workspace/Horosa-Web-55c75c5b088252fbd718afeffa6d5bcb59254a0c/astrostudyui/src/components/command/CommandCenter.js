// 命令中枢:挂在主页根上。登记「前往」类命令(每个技法页、聚合页里的每个子页、上一页 / 下一页),装快捷键,按需开命令面板与快捷键一览。
// 页头(新命盘 / 列表 / 导出 / 设置 / 主题 / 帮助)与底栏(本页动作)各自登记自己的,见 utils/commands/registry。
import React from 'react';
import { makeLazyBoundary } from '../../utils/lazyBoundary';
import { listNavPages } from '../../utils/navCatalog';
import { registerCommands } from '../../utils/commands/registry';
import { installCommandShortcuts, runMenuCommand } from '../../utils/commands/shortcuts';
import { visitPage, stepPage, canGoBack, canGoForward } from '../../utils/commands/navHistory';
import { listSubPages } from '../../utils/commands/subPages';

const CommandPalette = makeLazyBoundary(()=>import(/* webpackChunkName: "command-palette" */ './CommandPalette'), { label: '命令面板', silent: true });
const ShortcutSheet = makeLazyBoundary(()=>import(/* webpackChunkName: "command-palette" */ './ShortcutSheet'), { label: '快捷键一览', silent: true });

// 「其他」在命、卜两组重名:前面带上组名
export const pageTitle = (p)=>(p.label === '其他' ? `${p.group}·其他` : p.label);

export function navCommands(go){
	const pages = listNavPages();
	const has = new Set(pages.map((p)=>p.key));
	const nameOf = {};
	pages.forEach((p)=>{ nameOf[p.key] = pageTitle(p); });
	return pages.map((p)=>({
		id: `nav.${p.key}`, group: '前往', title: pageTitle(p), icon: p.icon, keywords: `${p.group} ${p.keywords || ''}`, agent: 'ui', run: ()=>go(p.key),
	})).concat(listSubPages().filter((s)=>has.has(s.tab)).map((s)=>({
		id: `nav.${s.tab}.${s.sub}`, group: '前往', title: s.title, hint: nameOf[s.tab], agent: 'ui', run: ()=>go(s.tab, s.sub),
	})));
}

export default function CommandCenter({ currentTab, currentSubTab, go }){
	const [palette, setPalette] = React.useState(false);
	const [sheet, setSheet] = React.useState(false);
	const [mounted, setMounted] = React.useState({ palette: false, sheet: false });
	const goRef = React.useRef(go);
	goRef.current = go;

	// 下一拍再记:进聚合页时先落默认子页、同一拍再换到要去的那页,只算最后停下的那一步
	React.useEffect(()=>{ const t = setTimeout(()=>visitPage(currentTab, currentSubTab), 0); return ()=>clearTimeout(t); }, [currentTab, currentSubTab]);

	React.useEffect(()=>{
		const openPalette = ()=>{ setMounted((m)=>({ ...m, palette: true })); setSheet(false); setPalette((v)=>!v); };
		const openSheet = ()=>{ setMounted((m)=>({ ...m, sheet: true })); setPalette(false); setSheet(true); };
		const step = (d)=>{ const r = stepPage(d); if(r){ goRef.current(r.tab, r.sub || undefined); } };
		const offs = [
			installCommandShortcuts(),
			registerCommands('nav', ()=>navCommands((k, s)=>goRef.current(k, s))),
			registerCommands('center', ()=>[
				{ id: 'palette.open', group: '界面', title: '命令面板', icon: 'search', keywords: '搜索 查找 命令 search command palette', keys: 'mod+k', overDialog: true, hidden: true, agent: 'user', run: openPalette },
				{ id: 'nav.back', group: '前往', title: '上一页', icon: 'sideSwitch', keywords: '后退 返回 back', keys: 'mod+[', agent: 'ui', disabled: !canGoBack(), disabledReason: '前面没有看过的页', run: ()=>step(-1) },
				{ id: 'nav.forward', group: '前往', title: '下一页', icon: 'sideSwitch', keywords: '前进 forward', keys: 'mod+]', agent: 'ui', disabled: !canGoForward(), disabledReason: '后面没有看过的页', run: ()=>step(1) },
				{ id: 'ai.open', group: '前往', title: 'AI 助手', icon: 'quickAi', keywords: 'AI 提问 对话 聊天 assistant chat', keys: 'mod+j', agent: 'ui', run: ()=>goRef.current('aianalysis') },
				{ id: 'help.shortcuts', group: '帮助', title: '快捷键一览', icon: 'list', keywords: '键盘 快捷键 shortcuts keyboard', keys: 'mod+/', overDialog: true, agent: 'ui', run: openSheet },
			]),
		];
		window.__horosaMenuCommand = runMenuCommand;   // 桌面壳的系统菜单点到「新命盘 / 列表 / 命令面板…」时调
		return ()=>{ offs.forEach((off)=>off()); if(window.__horosaMenuCommand === runMenuCommand){ delete window.__horosaMenuCommand; } };
	}, []);

	return (
		<React.Fragment>
			{mounted.palette ? <CommandPalette open={palette} onClose={()=>setPalette(false)} /> : null}
			{mounted.sheet ? <ShortcutSheet open={sheet} onClose={()=>setSheet(false)} /> : null}
		</React.Fragment>
	);
}
