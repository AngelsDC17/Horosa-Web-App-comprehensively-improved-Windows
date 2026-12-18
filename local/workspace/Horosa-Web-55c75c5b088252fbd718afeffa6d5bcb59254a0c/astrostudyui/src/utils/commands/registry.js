// 全软件命令表(单一登记处):命令面板、快捷键、系统菜单、快捷键一览、AI 工具(list_commands / run_command)都只读这里。
// 动作本身不在这里实现:页头、底栏、导航各自把**已有的**动作登记进来(同一个函数),这里只管「有哪些、叫什么、怎么触发、谁能触发」。
//
// 一条命令:
//   id        全站唯一,形如 chart.new / nav.bazi / page.save
//   title     按钮上的同一个名字(简体原文;繁体 / 英文由显示层换)
//   group     见 COMMAND_GROUP_ORDER
//   keywords  搜索用的别名
//   keys      快捷键,形如 'mod+k' / 'mod+shift+o'(mod = ⌘)
//   disabled / disabledReason  现在点不了 + 为什么
//   agent     谁能代点:'ui' = 只换显示、不动数据,AI 可直接执行;'write' = 会换掉当前的盘 / 起新的一课 / 打开要存东西的表单,
//             AI 执行要走审批(operate_page_control);'user' = 只能用户本人点(落盘、剪贴板、装更新)
//   run       执行
export const COMMAND_GROUP_ORDER = Object.freeze(['当前页', '前往', '命盘与事盘', '界面', '导出', '设置', '帮助']);
export const COMMAND_AGENT_KINDS = Object.freeze(['ui', 'write', 'user']);
export const COMMANDS_CHANGED_EVENT = 'horosa:commands-changed';

const providers = new Map();   // 登记方 → ()=>命令数组

// 登记方可随时重登(同名覆盖);回注销函数(只注销自己登记的那一份)
export function registerCommands(owner, source){
	const fn = typeof source === 'function' ? source : ()=>source;
	providers.set(owner, fn);
	return ()=>{ if(providers.get(owner) === fn){ providers.delete(owner); } };
}

function normalize(c){
	if(!c || !c.id || !c.title || typeof c.run !== 'function'){ return null; }
	return {
		...c,
		id: `${c.id}`,
		title: `${c.title}`,
		group: COMMAND_GROUP_ORDER.indexOf(c.group) >= 0 ? c.group : '界面',
		keywords: `${c.keywords || ''}`,
		agent: COMMAND_AGENT_KINDS.indexOf(c.agent) >= 0 ? c.agent : 'user',   // 没声明 = 只能用户本人点
		disabled: !!c.disabled,
	};
}

// 现在能用的全部命令(按组序、组内按登记序;同 id 先登记的为准)。某个登记方抛错不影响别的
export function listCommands(){
	const seen = new Set();
	const out = [];
	providers.forEach((fn)=>{
		let list = [];
		try{ list = fn() || []; }catch(e){ list = []; }
		(Array.isArray(list) ? list : []).forEach((raw)=>{
			const c = normalize(raw);
			if(!c || seen.has(c.id)){ return; }
			seen.add(c.id);
			out.push(c);
		});
	});
	const rank = (c)=>COMMAND_GROUP_ORDER.indexOf(c.group);
	return out.map((c, i)=>({ c, i })).sort((a, b)=>(rank(a.c) - rank(b.c)) || (a.i - b.i)).map((x)=>x.c);
}

export function findCommand(id){
	return listCommands().find((c)=>c.id === `${id}`) || null;
}

// 执行一条。回 { ok, reason?, command? }:not-found / disabled / failed
export function runCommand(id){
	const c = findCommand(id);
	if(!c){ return { ok: false, reason: 'not-found' }; }
	if(c.disabled){ return { ok: false, reason: 'disabled', command: c }; }
	try{
		const r = c.run();
		if(r && r.ok === false){ return { ok: false, reason: 'failed', message: r.message, command: c }; }
		return { ok: true, command: c };
	}catch(e){
		return { ok: false, reason: 'failed', message: e && e.message ? e.message : `${e}`, command: c };
	}
}

export function __resetCommandsForTests(){
	providers.clear();
}
