// 长段正文先露几行,点「展开全文」看完(右栏断语、典籍引文一类:是正文,不能藏进说明按钮,但整段铺开会把下面的内容都推走)。
// 用法:<XQClamp lines={4} className="原来那个块的类名">…</XQClamp>(外层就是一个 div,style / data-* 照传)。只多出一两行时照常全显(收起省不了地方,反而多一次点击)。
// 文字始终在页面里:导出、检索、读屏都拿得到全文。量不到高度的环境(测试、隐藏页签)按全显处理。
import React from 'react';
import { createDeferredResizeObserver } from '../../utils/deferredResizeObserver';

const SLACK = 2;   // 超出这么多行以内不收

export function XQClamp({ lines = 4, className = '', children, ...rest }){
	const inner = React.useRef(null);
	const [max, setMax] = React.useState(0);      // 收起时的高(px);0 = 不需要收
	const [open, setOpen] = React.useState(false);
	React.useLayoutEffect(()=>{
		const el = inner.current;
		if(!el || typeof window === 'undefined'){ return undefined; }
		const measure = ()=>{
			const h = el.offsetHeight;
			if(!h){ return; }
			const cs = window.getComputedStyle(el);
			const lh = parseFloat(cs.lineHeight) || (parseFloat(cs.fontSize) || 13) * 1.6;
			setMax(Math.round(h / lh) > lines + SLACK ? Math.floor(lh * lines) : 0);
		};
		measure();
		const ro = createDeferredResizeObserver(measure);
		if(!ro){ return undefined; }
		ro.observe(el);
		return ()=>ro.disconnect();
	}, [lines]);
	const clamped = max > 0 && !open;
	return (
		<div {...rest} className={`xq-clamp ${className}`.trim()}>
			<div className={`xq-clamp-view${clamped ? ' is-clamped' : ''}`} style={clamped ? { maxHeight: max } : undefined}>
				<div ref={inner}>{children}</div>
			</div>
			{max > 0 ? (
				<button type="button" className="xq-clamp-more" aria-expanded={open} onClick={()=>setOpen(!open)}>{open ? '收起全文' : '展开全文'}</button>
			) : null}
		</div>
	);
}
