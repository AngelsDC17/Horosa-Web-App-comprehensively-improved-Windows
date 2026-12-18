// 列表行里的操作按钮:图标 + 名字(悬停看得见、读屏念得出),主操作另带文字;真按钮 —— Tab 停得上、回车 / 空格能按。
// text 给了就把名字显示出来;不给 = 只显图标。
import React from 'react';
import XQIcon from '../xq-icons';

const XQRowAction = React.forwardRef(function XQRowAction({ label, iconName, text, className = '', ...rest }, ref){
	return (
		<button type="button" {...rest} ref={ref} title={label} aria-label={label} className={`xq-row-action${text ? ' has-text' : ''} ${className}`.trim()}>
			{iconName ? <XQIcon name={iconName} /> : null}
			{text ? <span>{text}</span> : null}
		</button>
	);
});

// 行文里的文字按钮(看着像链接,点了在本页做事)
export const XQTextAction = React.forwardRef(function XQTextAction({ className = '', children, ...rest }, ref){
	return <button type="button" {...rest} ref={ref} className={`xq-text-action ${className}`.trim()}>{children}</button>;
});

export default XQRowAction;
