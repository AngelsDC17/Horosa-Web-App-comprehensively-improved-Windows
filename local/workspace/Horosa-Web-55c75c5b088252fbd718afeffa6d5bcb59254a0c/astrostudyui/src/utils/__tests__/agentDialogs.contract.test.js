// 每个弹窗 / 抽屉都要表态:AI 能操作的在窗口件上写 data-agent-ok;其余只归用户本人,在这里记一笔。
// 新加窗口没表态就红 —— 先想清楚:里面有没有删除、覆盖、恢复、授权、密钥、导出?有就别开放。
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, '../..');
const TAG = /<(XQModal|XQDrawer|Modal|Drawer)(?=\s|$)([^\n]*)/gm;
// 整个目录只归用户(AI 分析页有自己的工具)
const USER_DIRS = ['components/aianalysis/'];
const USER_ONLY = {
	'components/verify/VerifyMain.js': 7,
	'components/user/CaseList.js': 3,
	'components/user/ChartList.js': 4,
	'components/user/CaseVerdictModal.js': 1,
	'components/dianji/DianJiFigurePack.js': 1,
	'components/dianji/DianJiMine.js': 2,
	'components/common/RecordRevisionsModal.js': 1,
	'components/common/RecordToolsModals.js': 3,
	'components/common/StorageHealthModal.js': 1,
	'components/astro/TermsEditor.js': 1,   // 导入界表
	'pages/components/astroIndex/recordDrawers.js': 4,   // 编辑命盘 / 编辑事盘 / 批注 / 命主实况:改已有档案
	'pages/components/astroIndex/accountDrawers.js': 6,
	// 不是具体窗口:包装件与命令面板自己
	'components/comp/DragModal.js': 1,
	'components/xq-ui/index.js': 2,
	'components/command/CommandPalette.js': 1,
};

function walk(dir, out){
	fs.readdirSync(dir, { withFileTypes: true }).forEach((d)=>{
		const p = path.join(dir, d.name);
		if(d.isDirectory()){ if(d.name !== '__tests__' && !d.name.startsWith('.')){ walk(p, out); } }
		else if(d.name.endsWith('.js')){ out.push(p); }
	});
	return out;
}

it('没向 AI 开放的窗口逐个登记在案', ()=>{
	const found = {};
	let open = 0;
	walk(SRC, []).forEach((f)=>{
		// horosa_win_path_sep_v1(Windows 版):相对路径一律写成正斜杠再比(登记表与目录前缀都是正斜杠写法)
		const rel = path.relative(SRC, f).split(path.sep).join('/');
		if(USER_DIRS.some((d)=>rel.startsWith(d))){ return; }
		const src = fs.readFileSync(f, 'utf8');
		src.replace(TAG, (m, tag, rest, at)=>{
			if(src.slice(src.lastIndexOf('\n', at) + 1, at).includes('//')){ return m; }
			if(rest.includes('data-agent-ok')){ open += 1; return m; }
			found[rel] = (found[rel] || 0) + 1;
			return m;
		});
	});
	expect(found).toEqual(USER_ONLY);
	expect(open).toBeGreaterThan(40);
});
