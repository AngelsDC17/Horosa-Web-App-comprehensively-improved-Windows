// 命令面板(⌘K):一个框搜全软件 —— 每个技法与子页、当前页的动作、设置与帮助、已存的命盘与事盘。
// 键盘:↑↓ 选、回车执行、Esc 关(WAI-ARIA APG《Combobox》列表自动补全:焦点留在输入框,用 aria-activedescendant 指当前项)。
import React from 'react';
import { pressable } from '../../utils/pressable';
import { message } from 'antd';
import { getDvaApp } from 'umi';
import { XQModal } from '../xq-ui';
import XQIcon from '../xq-icons';
import { listCommands, runCommand, COMMAND_GROUP_ORDER } from '../../utils/commands/registry';
import { formatKeys } from '../../utils/commands/shortcuts';
import { matchesUserQuery, scriptTextEquals, toDisplayScript } from '../../utils/scriptMode';
import { userNameClass } from '../../utils/uiEnglish';
import { getLocalChart, listLocalCharts } from '../../utils/localcharts';
import { getLocalCase, listLocalCases } from '../../utils/localcases';
import './command.less';

const RECORD_MAX = 8;
const RECENT_MAX = 5;
let recent = [];   // 这次打开软件以来用过的命令(只在内存里)

// 匹配程度:0 名字一样 / 1 名字开头 / 2 名字里有 / 3 别名里有;-1 不中
export function scoreCommand(c, q){
	if(!q){ return 0; }
	const shown = toDisplayScript(c.title);
	if(scriptTextEquals(c.title, q) || scriptTextEquals(shown, q, { ci: true })){ return 0; }
	if(matchesUserQuery(c.title, q, { prefix: true }) || matchesUserQuery(shown, q, { prefix: true })){ return 1; }
	if(matchesUserQuery(c.title, q) || matchesUserQuery(shown, q)){ return 2; }
	if(matchesUserQuery(`${c.keywords} ${c.hint || ''}`, q)){ return 3; }
	return -1;
}

function dispatch(action){
	try{ const app = getDvaApp(); if(app && app._store){ app._store.dispatch(action); return true; } }catch(e){ /* 没有应用实例 */ }
	return false;
}

function recordItems(q){
	if(!q){ return []; }
	const hit = (name)=>matchesUserQuery(`${name || ''}`, q);
	const charts = listLocalCharts({}).filter((r)=>r && r.cid && hit(r.name)).slice(0, RECORD_MAX).map((r)=>({
		id: `chart:${r.cid}`, group: '命盘', title: r.name || '未命名', userText: true, hint: `${r.birth || ''}`, icon: 'astro',
		run: ()=>{ const rec = getLocalChart(r.cid); if(!rec){ message.info('这张命盘已经不在了'); return; } dispatch({ type: 'user/setCurrentChart', payload: rec, opened: true }); },
	}));
	const cases = listLocalCases({}).filter((r)=>r && r.cid && hit(r.event)).slice(0, RECORD_MAX).map((r)=>({
		id: `case:${r.cid}`, group: '事盘', title: r.event || '未命名', userText: true, hint: `${r.divTime || ''}`, icon: 'note',
		run: ()=>{ const rec = getLocalCase(r.cid); if(!rec){ message.info('这条事盘已经不在了'); return; } dispatch({ type: 'user/applyCase', payload: rec }); },
	}));
	return charts.concat(cases);
}

// 列表:没输入 = 最近用过 + 当前页 + 前往(主页);有输入 = 按匹配程度,最像的一组在最上
export function buildPaletteGroups(query){
	const q = `${query || ''}`.trim();
	const cmds = listCommands().filter((c)=>!c.hidden);
	if(!q){
		const used = recent.map((id)=>cmds.find((c)=>c.id === id)).filter(Boolean);
		const groups = used.length ? [{ name: '最近用过', items: used }] : [];
		const usedIds = new Set(used.map((c)=>c.id));
		COMMAND_GROUP_ORDER.forEach((g)=>{
			const items = cmds.filter((c)=>c.group === g && !usedIds.has(c.id) && !/^nav\.[^.]+\.[^.]+$/.test(c.id));   // 子页太多,搜到才列
			if(items.length){ groups.push({ name: g, items }); }
		});
		return groups;
	}
	const scored = cmds.map((c)=>({ c, s: scoreCommand(c, q) })).filter((x)=>x.s >= 0);
	const groups = COMMAND_GROUP_ORDER.map((g)=>{
		const rows = scored.filter((x)=>x.c.group === g).sort((a, b)=>a.s - b.s);
		return { name: g, best: rows.length ? rows[0].s : 9, items: rows.map((x)=>x.c) };
	}).filter((g)=>g.items.length).sort((a, b)=>a.best - b.best);
	const recs = recordItems(q);
	['命盘', '事盘'].forEach((name)=>{ const items = recs.filter((r)=>r.group === name); if(items.length){ groups.push({ name, items }); } });
	return groups;
}

export default function CommandPalette({ open, onClose }){
	const [query, setQuery] = React.useState('');
	const [active, setActive] = React.useState(0);
	const inputRef = React.useRef(null);
	const listRef = React.useRef(null);
	// 不做开合动画:按下 ⌘K 当拍就能打字(等动画放完才给焦点,手快的人头几个字会打丢)
	React.useEffect(()=>{ if(open){ setQuery(''); setActive(0); if(inputRef.current){ inputRef.current.focus(); } } }, [open]);
	// 打开时与每次改字时现列(命令能不能用随页面变)
	// eslint-disable-next-line react-hooks/exhaustive-deps
	const groups = React.useMemo(()=>(open ? buildPaletteGroups(query) : []), [open, query]);
	const flat = React.useMemo(()=>groups.reduce((a, g)=>a.concat(g.items), []), [groups]);
	const cur = Math.min(active, Math.max(0, flat.length - 1));

	React.useEffect(()=>{
		const box = listRef.current;
		const el = box && box.querySelector('[aria-selected="true"]');
		if(!el){ return; }
		// 布局坐标(不读矩形:界面缩放下矩形与滚动值不是一套单位)
		const top = el.offsetTop; const bottom = top + el.offsetHeight;
		if(top < box.scrollTop){ box.scrollTop = Math.max(0, top - 28); }
		else if(bottom > box.scrollTop + box.clientHeight){ box.scrollTop = bottom - box.clientHeight; }
	}, [cur, groups]);

	const pick = (item)=>{
		if(!item){ return; }
		if(item.disabled){ message.info(item.disabledReason || '现在还不能用这一项'); return; }
		onClose();
		// 等面板收起、焦点交回之后再执行:命令自己要开弹窗 / 菜单时,焦点归它
		setTimeout(()=>{
			if(!item.agent){ item.run(); return; }   // 命盘 / 事盘
			recent = [item.id].concat(recent.filter((x)=>x !== item.id)).slice(0, RECENT_MAX);
			const r = runCommand(item.id);
			if(!r.ok){ message.error(r.message || '没能执行,请再试一次'); }
		}, 0);
	};
	const onKeyDown = (e)=>{
		if(e.nativeEvent && e.nativeEvent.isComposing){ return; }   // 输入法选字时的回车 / 方向键归输入法
		const n = flat.length;
		const go = (i)=>{ e.preventDefault(); if(n){ setActive((i + n) % n); } };
		if(e.key === 'ArrowDown'){ go(cur + 1); }
		else if(e.key === 'ArrowUp'){ go(cur - 1); }
		else if(e.key === 'Enter'){ e.preventDefault(); pick(flat[cur]); }
	};
	let i = -1;
	return (
		<XQModal open={open} onCancel={onClose} footer={null} closable={false} width={620} className="horosa-palette" aria-label="命令面板" destroyOnClose
			transitionName="" maskTransitionName="" style={{ top: 'calc(10 * var(--horosa-lvh, 1vh))' }}>
			<label className="horosa-palette-input">
				<XQIcon name="search" />
				<input ref={inputRef} autoFocus value={query} onChange={(e)=>{ setQuery(e.target.value); setActive(0); }} onKeyDown={onKeyDown}
					placeholder="找技法、动作、设置,或一张命盘" aria-label="搜索命令、技法与档案" role="combobox" aria-expanded="true" aria-autocomplete="list"
					aria-controls="horosa-palette-list" aria-activedescendant={flat.length ? `horosa-palette-${cur}` : undefined} spellCheck={false} autoComplete="off" />
			</label>
			<div className="horosa-palette-list" id="horosa-palette-list" role="listbox" aria-label="搜索结果" ref={listRef}>
				{groups.map((g)=>(
					<div role="group" aria-label={g.name} key={g.name}>
						<div className="horosa-palette-group" aria-hidden="true">{g.name}</div>
						{g.items.map((item)=>{
							i += 1;
							const at = i;
							return (
								<div key={item.id} id={`horosa-palette-${at}`} {...pressable(()=>pick(item), { role: 'option', tabIndex: -1 })} aria-selected={at === cur} aria-disabled={item.disabled || undefined}
									className={`horosa-palette-item${at === cur ? ' is-active' : ''}${item.disabled ? ' is-disabled' : ''}`}
									onMouseMove={()=>{ if(at !== cur){ setActive(at); } }} onMouseDown={(e)=>e.preventDefault()}>
									<XQIcon name={item.icon || 'sideSwitch'} />
									<span className={`horosa-palette-title${item.userText ? ` ${userNameClass(item.title)}` : ''}`}>{item.title}</span>
									{item.disabled && item.disabledReason ? <span className="horosa-palette-hint">{item.disabledReason}</span> : (item.hint ? <span className="horosa-palette-hint">{item.hint}</span> : null)}
									{item.keys ? <kbd>{formatKeys(item.keys)}</kbd> : null}
								</div>
							);
						})}
					</div>
				))}
				{flat.length ? null : <div className="horosa-palette-empty">没有找到「{query.trim()}」。换个说法,或只写一两个字试试。</div>}
			</div>
			<div className="horosa-palette-foot" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd>选择</span><span><kbd>Enter</kbd>执行</span><span><kbd>Esc</kbd>关闭</span></div>
		</XQModal>
	);
}
