import React from 'react';

// 「朝代 · 作者」:作者姓名照原书写法(不随界面语言变),朝代与「佚名」是界面文字,照界面语言显示
export function AuthorName({ name, children }){
	return name === '佚名' ? <span>{name}</span> : <span className="horosa-script-keep">{children || name}</span>;
}

export default function BookByline({ book }){
	const { dynasty, author } = book || {};
	if(!dynasty && !author){ return <span>佚名</span>; }
	return <React.Fragment>{dynasty ? <span>{dynasty}</span> : null}{dynasty && author ? ' · ' : null}{author ? <AuthorName name={author} /> : null}</React.Fragment>;
}
