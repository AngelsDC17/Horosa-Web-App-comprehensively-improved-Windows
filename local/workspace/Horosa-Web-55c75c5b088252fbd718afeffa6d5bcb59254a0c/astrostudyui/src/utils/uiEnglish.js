// 英文界面档的组件侧小工具:有些句子是「星符 + 连接字 + 星符」拼出来的(♂ 入相 ♀，然 ♀ 先成 ♃ 而移情),
// 拆成多个节点后逐节点对照拼不出通顺英文 —— 这类句子由组件在英文档里直接按英文语序出整句。
// 数据层、导出、发给 AI 的内容照旧是中文;只影响显示。切换语言后组件要重画一次(subscribeUiScript)。
import { useEffect, useState } from 'react';
import { currentScriptMode, UI_EN, SCRIPT_APPLIED_EVENT, EN_KEEP_CLASS } from './scriptMode';

export function isUiEnglish(){
	return currentScriptMode() === UI_EN;
}

// 订阅「切换显示语言」;返回退订函数。类组件在 componentDidMount 里挂、componentWillUnmount 里退
export function subscribeUiScript(cb){
	if(typeof window === 'undefined' || typeof cb !== 'function'){ return ()=>{}; }
	window.addEventListener(SCRIPT_APPLIED_EVENT, cb);
	return ()=>window.removeEventListener(SCRIPT_APPLIED_EVENT, cb);
}

// 函数组件用:当前是不是英文档,切档后重画
export function useUiEnglish(){
	const [en, setEn] = useState(()=>isUiEnglish());
	useEffect(()=>{
		const on = ()=>setEn(isUiEnglish());
		const off = subscribeUiScript(on);
		on();
		return off;
	}, []);
	return en;
}

// 用户起的名字(命盘姓名、事盘事件)在英文档原样显示,不拿去查对照(王木 不是 Wood)。
// 返回要加在那个元素上的类名;空名、以及软件自己拼的「内圈：/ 外圈：…」标题返回 null(照常翻译)
export function userNameClass(name){
	const s = name === undefined || name === null ? '' : `${name}`.trim();
	return s && !/^(内圈|外圈)[：:]/.test(s) ? EN_KEEP_CLASS : null;
}

// 英文序数(1st 2nd 3rd 4th … 11th 12th 13th 21st 22nd)
export function enOrdinal(n){
	const v = Math.abs(Number(n));
	if(!Number.isFinite(v)){ return `${n}`; }
	const t = v % 100;
	if(t >= 11 && t <= 13){ return `${n}th`; }
	return `${n}${({ 1: 'st', 2: 'nd', 3: 'rd' })[v % 10] || 'th'}`;
}
