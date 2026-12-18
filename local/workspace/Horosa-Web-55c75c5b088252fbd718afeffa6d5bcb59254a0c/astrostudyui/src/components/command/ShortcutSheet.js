// 快捷键一览(⌘/):照命令表现列,不另抄一份 —— 改了快捷键这里自动跟着变。
import React from 'react';
import { XQModal, XQButton } from '../xq-ui';
import { listCommands, COMMAND_GROUP_ORDER } from '../../utils/commands/registry';
import { formatKeys } from '../../utils/commands/shortcuts';
import './command.less';

// 页面自己的键(不在命令表里:只在那一页、那个位置有效)
const PAGE_KEYS = [
	{ page: '任意页', rows: [['Tab / Shift Tab', '在按钮与输入框之间移动'], ['↑ ↓ ← →', '在页签、菜单、单选里移动'], ['Esc', '收起弹窗、菜单、搜索']] },
	{ page: '六爻', rows: [['1 – 6', '点第几爻为动爻']] },
	{ page: '典籍', rows: [['/ 或 ⌘F', '搜索书库;阅读时在本卷查找'], ['⌘[', '从阅读回到书架'], ['← →', '下一章 / 上一章']] },
	{ page: '验证', rows: [['⌘S', '保存这条断语'], ['⌘ Enter', '开始运行'], ['⌘Z / ⇧⌘Z', '撤销 / 重做']] },
	{ page: '天文馆', rows: [['空格', '播放 / 暂停时间']] },
];

export default function ShortcutSheet({ open, onClose }){
	const cmds = open ? listCommands().filter((c)=>c.keys) : [];
	const groups = COMMAND_GROUP_ORDER.map((g)=>({ g, rows: cmds.filter((c)=>c.group === g) })).filter((x)=>x.rows.length);
	return (
		<XQModal data-agent-ok="1" title="快捷键一览" open={open} onCancel={onClose} width={640} centered className="horosa-fit-viewport-modal"
			footer={<XQButton size="small" variant="primary" onClick={onClose}>知道了</XQButton>}>
			<div className="horosa-keys-sheet">
				{groups.map(({ g, rows })=>(
					<section key={g}>
						<h4>{g}</h4>
						<dl>{rows.map((c)=>(<div key={c.id}><dt>{c.title}</dt><dd><kbd>{formatKeys(c.keys)}</kbd></dd></div>))}</dl>
					</section>
				))}
				{PAGE_KEYS.map(({ page, rows })=>(
					<section key={page}>
						<h4>{page}</h4>
						<dl>{rows.map(([k, t])=>(<div key={k}><dt>{t}</dt><dd><kbd>{k}</kbd></dd></div>))}</dl>
					</section>
				))}
			</div>
		</XQModal>
	);
}
