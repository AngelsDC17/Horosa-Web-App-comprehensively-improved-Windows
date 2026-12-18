// 眼前有没有挡住页面的窗口(弹窗 / 带遮罩的抽屉)。快捷键、AI 操作页面、画布方向键都问这一处。
// 不带遮罩的抽屉(典籍速查、出生时间校正)不挡页面:底下照样点得到。
const SEL = '.ant-modal-wrap, .ant-drawer.ant-drawer-open';

export function openDialogs(){
	if(typeof document === 'undefined'){ return []; }
	return Array.from(document.querySelectorAll(SEL)).filter((el)=>{
		if(el.style.display === 'none'){ return false; }
		if(el.classList.contains('ant-drawer')){ return Array.from(el.children).some((c)=>c.classList.contains('ant-drawer-mask')); }
		return true;
	});
}

export const dialogOpen = ()=>openDialogs().length > 0;
