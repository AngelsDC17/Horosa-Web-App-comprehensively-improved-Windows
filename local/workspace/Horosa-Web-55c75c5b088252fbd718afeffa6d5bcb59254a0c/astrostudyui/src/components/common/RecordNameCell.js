// 命盘列表的「姓名」格 / 事盘列表的「事件」格(两处同一份):置顶 / 置底标记 + 名字;没起名的写淡色「未命名」,
// 不留一格空白(空格子看着像没加载出来,也没法凭它认出是哪一条)。
import React from 'react';
import { userNameClass } from '../../utils/uiEnglish';

export function renderRecordNameCell(text, record){
	const r = record || {};
	const mark = r.pinTier === 1 ? '📌 ' : (r.pinTier === -1 ? '⤓ ' : '');
	const name = `${text == null ? '' : text}`.trim();
	const body = name ? <span className={userNameClass(name)}>{name}</span> : <span className="horosa-record-unnamed">未命名</span>;
	return mark ? <span title={r.pinTier === 1 ? '已置顶' : '已置底'}>{mark}{body}</span> : body;
}

// 回收站的名字列(不带置顶标记)
export function renderTrashNameCell(text){
	return renderRecordNameCell(text, null);
}

export default renderRecordNameCell;
