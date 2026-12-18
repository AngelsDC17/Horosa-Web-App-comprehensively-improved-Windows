import * as d3 from 'd3';
import * as AstroConst from '../../constants/AstroConst';
import * as LRConst from './LRConst';
import {randomStr, isNumber} from '../../utils/helper';
import { drawTextH } from '../graph/GraphHelper';
import { fitSvgTextWidth } from '../../utils/svgDesignBox';
import { isUiEnglish } from '../../utils/uiEnglish';


class GodChart {
	// color 按访问时读当前调色板(切明暗后重画即新色);显式赋值仍优先 —— 构造期 this.x = AstroColor.y 会把旧主题的色存进实例
	get color(){ return this._colorOverride !== undefined ? this._colorOverride : AstroConst.AstroColor.Stroke; }
	set color(v){ this._colorOverride = v; }
	constructor(option){
		this.owner = option.owner;
		this.title = option.title;
		this.gods = option.gods ? option.gods : [];

		this.x = option.x;
		this.y = option.y;
		this.width = option.width;
		this.height = option.height;

		this.divTooltip = option.divTooltip;

		this.id = 'chart' + randomStr(8);

		this.svg = null;
		this.bgColor = LRConst.getHouseColor(0);
		this.margin = 2;
		this.titleFontSize = 20;
		this.godFontSize = 16;

	}

	draw(){
		this.owner.select('#' + this.id).remove();
		let container = this.owner.append('g').attr('id', this.id);
		this.svg = container;
		this.svg.append('rect')
			.attr('fill', AstroConst.AstroColor.ChartBackgroud)
			.attr('x', this.x).attr('y', this.y)
			.attr('width', this.width).attr('height', this.height);

		this.drawGods();
	}

	// 英文界面:逐字拆开画的字译不了、也排不成英文;整词画成一段文字(显示层按整词译出),按格宽缩字
	drawGodsEnglish(){
		const pad = 4;
		const th = this.titleFontSize + this.margin * 2;
		const g = this.svg.append('g').attr('data-horosa-i18n', `${/长生/.test(this.title) ? 'bazi ' : ''}cnyibu liureng glyphtext`);   // 十二长生的单字(衰 / 病 / 墓)用八字页那套译名
		const put = (txt, x, y, size, maxW, anchor, weight)=>{
			const t = g.append('text')
				.attr('x', x).attr('y', y)
				.attr('text-anchor', anchor).attr('dominant-baseline', 'central')
				.attr('font-size', size).attr('font-weight', weight)
				.style('fill', this.color)
				.text(txt);
			fitSvgTextWidth(t.node(), maxW, 8);
		};
		g.append('rect').attr('fill', this.bgColor).attr('x', this.x).attr('y', this.y).attr('width', this.width).attr('height', th);
		put(this.title, this.x + this.width / 2, this.y + th / 2, Math.min(this.titleFontSize, 15), this.width - pad * 2, 'middle', 600);
		const top = this.y + th + this.margin;
		const rowH = Math.min(this.godFontSize * 1.5, (this.height - th - this.margin * 2) / Math.max(1, this.gods.length));
		const size = Math.min(11.5, rowH * 0.8);   // 一张表里各行同字号:再大,长名(Traveling Horse)单独缩下去就参差
		const keyW = (this.width - pad * 3) * 0.58;
		const valW = this.width - pad * 3 - keyW;
		this.gods.forEach((god, i)=>{
			const cy = top + rowH * (i + 0.5);
			put(`${god.key}`, this.x + pad, cy, size, keyW, 'start', 500);
			put(`${god.value}`, this.x + this.width - pad, cy, size, valW, 'end', 500);
		});
	}

	drawGods(){
		if(isUiEnglish()){ this.drawGodsEnglish(); return; }
		let x = this.x;
		let y = this.y;
		let w = this.width;
		let h = this.titleFontSize + this.margin*2;
		let realW = this.width - this.margin*2;
		let realH = this.height - this.margin*2;

		this.svg.append('rect')
			.attr('fill', this.bgColor)
			.attr('x', x).attr('y', y)
			.attr('width', w).attr('height', h);

		let txtdata = this.title.split('');
		drawTextH(this.svg, txtdata, x, y, w, h, this.margin*2, this.color, 400);
		
		y = y + h + this.margin;
		let namewidth = this.godFontSize*3;
		if(namewidth > realW / 2){
			namewidth = realW / 2;
		}
		let nameX = x + this.margin;
		let godX = x + namewidth + this.margin*2;
		let godH = this.godFontSize * 1.5;
		let godw = realW - namewidth - this.margin*2;
		let godsH = realH - h - this.margin*2;
		let eachH = godsH / this.gods.length;
		if(eachH < godH){
			godH = eachH;
		}

		
		for(let i=0; i<this.gods.length; i++){
			let god = this.gods[i];
			let txtdata = god.key.split('');
			drawTextH(this.svg, txtdata, nameX, y, namewidth, godH, this.margin, this.color, 300);
			
			txtdata = god.value.split('');
			let tmp = [];
			let txt = '';
			let numcnt = 0;
			for(let j=0; j<txtdata.length; j++){
				txt = txt + txtdata[j];
				if(isNumber(txtdata[j])){
					numcnt = numcnt + 1;
					if(txt.length === 2){
						tmp.push(txt);
						txt = '';	
					}
				}else{
					tmp.push(txt);
					txt = '';
				}	
			}
			
			txtdata = tmp;
			let totalw = (this.godFontSize + this.margin) * (god.value.lenght - numcnt/2);
			if(totalw < godw){
				godw = totalw;
			}

			drawTextH(this.svg, txtdata, godX, y, godw, godH, this.margin, this.color, 100);

			y = y + godH;	
		}
	}

}

export default GodChart;
