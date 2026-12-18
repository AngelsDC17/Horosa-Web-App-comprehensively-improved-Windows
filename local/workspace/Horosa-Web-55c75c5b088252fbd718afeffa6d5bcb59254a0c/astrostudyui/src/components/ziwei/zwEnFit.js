import { currentScriptMode, toDisplayScript, UI_EN } from '../../utils/scriptMode';

// 英文界面:紫微盘内宫名 / 四化徽字 / 飞宫徽字的字号是按一两个汉字的宽度定的,译文(Wealth / Quan)更长 ——
// 按译文长度收字号落回原框。中文(简 / 繁)一律原样返回。两种盘式(ZWHouse / ZWHouseSangHe)共用。
// scope:译文所在的分区(盘格角标是 kincorner,其余都在 ziwei)
export function enFitFontSize(text, boxW, size, scope = 'ziwei'){
	if(currentScriptMode() !== UI_EN){ return size; }
	const src = `${text || ''}`;
	const shown = `${toDisplayScript(src, scope) || src}`;
	if(!shown || shown === src){ return size; }
	return Math.max(8, Math.min(size, (boxW * 0.94) / (shown.length * 0.6)));
}

// d3 选中的徽字(drawTextV 画出的逐字 text)按译文收字号
export function enFitBadgeText(sel, text, boxW, fallbackSize){
	if(currentScriptMode() !== UI_EN || !sel){ return; }
	const cur = parseFloat(sel.select('text').attr('font-size')) || fallbackSize;
	const fit = enFitFontSize(text, boxW, cur);
	if(fit < cur){ sel.selectAll('text').attr('font-size', fit); }
}
