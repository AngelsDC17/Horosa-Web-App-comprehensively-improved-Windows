// 看过的页:⌘[ 上一页 / ⌘] 下一页。只记在内存里(重开从头记),最多 50 步。
const MAX = 50;
let stack = [];
let at = -1;
let jumping = null;   // 正在前进 / 后退:这一步到达时不当成新的一步

const keyOf = (r)=>`${r.tab || ''}|${r.sub || ''}`;

export function visitPage(tab, sub){
	if(!tab){ return; }
	const r = { tab, sub: sub || null };
	if(jumping && jumping.tab === tab){
		// 到了目标主页:子页签随后自己落定,落定前后都算同一步
		stack[at] = r;
		if(!jumping.sub || jumping.sub === r.sub){ jumping = null; }
		return;
	}
	jumping = null;
	const cur = stack[at];
	if(cur && keyOf(cur) === keyOf(r)){ return; }
	// 刚切进一页、子页签随后补上:合成一步
	if(cur && cur.tab === tab && !cur.sub){ stack[at] = r; return; }
	stack = stack.slice(0, at + 1).concat([r]).slice(-MAX);
	at = stack.length - 1;
}

export const canGoBack = ()=>at > 0;
export const canGoForward = ()=>at >= 0 && at < stack.length - 1;

// 回要去的那一步(没有就回 null);真正的切页由调用方做
export function stepPage(delta){
	const to = at + delta;
	if(to < 0 || to >= stack.length){ return null; }
	at = to;
	jumping = stack[at];
	return { ...stack[at] };
}

export function __resetNavHistoryForTests(){ stack = []; at = -1; jumping = null; }
