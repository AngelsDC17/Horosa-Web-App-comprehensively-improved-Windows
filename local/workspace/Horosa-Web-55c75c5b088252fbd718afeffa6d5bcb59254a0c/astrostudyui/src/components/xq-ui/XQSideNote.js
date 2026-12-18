// 左栏说明:大段解释不铺在控件之间,收进分节标题旁的「?」,点开在浮层里看(左栏只留要动手的东西)。
// 用法:在 XQSideSection 里任意深度写 <XQSideNote>说明文字</XQSideNote>;同一节里写几段都并进同一个「?」。
// 不在分节里时,原地画一个「? 说明」小按钮。只收「解释怎么用 / 口径从哪来」的固定文字;
// 报错、缺数据、正在生效的提醒不要收 —— 那些要人当场看见。
import React from 'react';
import XQIcon from '../xq-icons';
import { XQPopover } from './XQPopover';

const SideNoteHost = React.createContext(null);

function NoteButton({ content, withText }){
	return (
		<XQPopover content={content} ariaLabel="说明" placement="bottomRight" overlayClassName="xq-side-note-pop">
			<button type="button" className={`xq-side-note-btn${withText ? ' has-text' : ''}`} aria-label="说明" title={withText ? undefined : '说明'}>
				<XQIcon name="help" />{withText ? <span>说明</span> : null}
			</button>
		</XQPopover>
	);
}

export function XQSideNote({ children }){
	const host = React.useContext(SideNoteHost);
	const key = React.useRef(null);
	if(key.current === null){ key.current = {}; }
	if(host){ host.map.set(key.current, children); }   // 每次重画都写最新内容;按钮点开时才读
	const has = !!children;
	React.useLayoutEffect(()=>(host && has ? host.add(key.current) : undefined), [host, has]);
	if(host || !children){ return null; }
	return <div className="xq-side-note-line"><NoteButton withText content={<div className="xq-side-note-item">{children}</div>} /></div>;
}

// 浮层打开那一刻读登记处里最新的内容
function NoteList({ map }){
	return <>{Array.from(map.values()).filter(Boolean).map((n, i)=><div key={i} className="xq-side-note-item">{n}</div>)}</>;
}

// 分节一侧:给子孙一个登记处,返回标题旁要画的按钮(这一节没有说明时为 null)
export function useSideNotes(){
	const [count, setCount] = React.useState(0);
	const ref = React.useRef(null);
	if(ref.current === null){
		const map = new Map();
		const live = new Set();
		ref.current = {
			map,
			add(k){
				live.add(k);
				setCount(live.size);
				return ()=>{ live.delete(k); map.delete(k); setCount(live.size); };
			},
		};
	}
	const host = ref.current;
	const button = count > 0 ? (
		<NoteButton content={<NoteList map={host.map} />} />
	) : null;
	return { Host: SideNoteHost.Provider, host, button };
}
