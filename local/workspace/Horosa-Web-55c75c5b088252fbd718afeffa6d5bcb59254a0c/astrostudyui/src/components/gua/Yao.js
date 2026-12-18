import * as d3 from 'd3';
import * as AstroConst from '../../constants/AstroConst';
import * as AstroText from '../../constants/AstroText';
import { drawTextH} from '../graph/GraphHelper';
import {randomStr,} from '../../utils/helper';
import { fitSvgTextWidth } from '../../utils/svgDesignBox';
import { isUiEnglish } from '../../utils/uiEnglish';

// 英文界面带爻名的盘:六神 / 动爻记号 / 纳甲六亲 / 世应各占一栏(英文词比两个汉字宽,整词一条文字,译文落地后按栏宽收字号)
export const YAO_EN_COL = { god: 76, gap: 8, mark: 24, name: 138, shiYing: 36 };

export const YAO_CHANGED_NAME_INK = 'var(--horosa-hue-purple)';

class Yao{
	// nameColor / color 按访问时读当前调色板(切明暗后重画即新色);显式赋值仍优先 —— 构造期 this.x = AstroColor.y 会把旧主题的色存进实例
	get nameColor(){ return this._nameColorOverride !== undefined ? this._nameColorOverride : AstroConst.AstroColor.Stroke; }
	set nameColor(v){ this._nameColorOverride = v; }
	get color(){ return this._colorOverride !== undefined ? this._colorOverride : AstroConst.AstroColor.Stroke; }
	set color(v){ this._colorOverride = v; }
	// 动爻名(六神 / 地支 / 五行 / 六亲与 ○ ✕ 记号):明暗成对的主题色(svg 属性里的 var() 随主题即时换值),与六壬天将同一个色相变量;
	// 旧写死 #800080 只为亮底挑,暗底只有 1.8:1。显式传入的 nameColor 仍优先。
	get changedNameColor(){ return this._changedNameColorOverride !== undefined ? this._changedNameColorOverride : YAO_CHANGED_NAME_INK; }
	set changedNameColor(v){ this._changedNameColorOverride = v; }
	constructor(option){
		this.value = -1;

		this.owner = option.owner;
		this.name = option.name;
		this.pos = option.pos;
		this.god = option.god;

		this.x = option.x;
		this.y = option.y;
		this.width = option.width;
		this.height = option.height;

		this.yaoWidth = this.width;
		this.showName = option.showName ? true : false;

		this.change = option.change ? true : false;

		this.gap = this.showName ? 20 : 20;
		if(this.showName === false){
			if(this.yaoWidth <= 30){
				this.gap = 5;
			}else if(this.yaoWidth <= 40){
				this.gap = 6;
			}
		}
		this.fontSize = 16;
		this.txtMargin = 2;
		this.txtLen = 0;
		this.txtSize = 0;
		this.nameMargin = 10;
		this.changeMarkWidth = this.showName ? 22 : 0;
		this.changeNameGap = this.showName ? 10 : 0;
		if(option.nameColor){
			this.nameColor = option.nameColor;
			this.changedNameColor = option.nameColor;
		}
		if(option.color){ this.color = option.color; }

		this.id = 'yao' + randomStr(8);
		this.svg = null;
	}

	draw(){
		this.owner.select('#' + this.id).remove();
		let container = this.owner.append('g').attr('id', this.id);
		this.svg = container;

		this.yaoWidth = this.width;
		if(this.showName && this.name && isUiEnglish()){
			this.drawEnglishLabels();
			return;
		}
		if(this.showName && this.name){
			this.txtSize = this.name.length > 3 ? 5 : this.name.length;
			let len = this.txtSize * (this.fontSize + this.txtMargin);
			this.txtLen = len + this.nameMargin;
			if(this.txtLen > this.width/2){
				this.txtLen = this.width/2;
			}
			this.yaoWidth = this.yaoWidth - this.txtLen;
		}
		if(this.god){
			this.drawGod();
		}

		if(this.showName){
			this.drawName();
		}
	}

	drawEnglishLabels(){
		// 盘窄(设计下限 720 宽)时各栏按比例收,爻线至少留三成宽
		const k = Math.min(1, Math.max(0.65, this.width / 430));
		const C = {};
		Object.keys(YAO_EN_COL).forEach((key)=>{ C[key] = YAO_EN_COL[key] * k; });
		const ink = this.change ? this.changedNameColor : this.nameColor;
		const cy = this.y + this.height/2;
		const put = (text, x, w)=>{
			const node = this.svg.append('text').attr('x', x).attr('y', cy)
				.attr('dominant-baseline', 'middle').attr('text-anchor', 'start')
				.attr('font-size', 14).attr('font-weight', 500).attr('stroke', 'none').attr('fill', ink).text(text);
			fitSvgTextWidth(node.node(), w, 9);
		};
		if(this.god){
			put(`${this.god}`, this.x, C.god);
			this.x += C.god + C.gap;
			this.yaoWidth -= C.god + C.gap;
		}
		this.yaoWidth -= C.gap + C.mark + C.name + C.shiYing;
		const x0 = this.x + this.yaoWidth + C.gap;
		if(this.change){ put(this.value === 1 ? '○' : '✕', x0, C.mark); }
		put(`${this.name}`.slice(0, 4), x0 + C.mark, C.name - 6);
		const tail = `${this.name}`.slice(4, 5);
		if(tail){ put(tail === '世' ? 'Shi' : (tail === '应' ? 'Ying' : tail), x0 + C.mark + C.name, C.shiYing); }
	}

	drawName(){
		if(this.name === undefined || this.name === null){
			return;
		}
		let txtColor = this.change ? this.changedNameColor : this.nameColor;
		let w = this.yaoWidth;
		let markerWidth = this.change ? this.changeMarkWidth : 0;
		let nameW = this.txtLen-this.nameMargin;
		let data = this.name.split('');
		let last = data.length > 4 ? data[4] : null;
		if(last){
			data = data.slice(0,4);
		}
		let txtx = this.x+w+this.nameMargin;
		if(this.change){
			txtx += markerWidth + this.changeNameGap;
		}
		let h = this.height;
		if(h < this.fontSize){
			h = this.fontSize;
		}
		let txty = this.y + this.height/2 - h/2 + this.txtMargin;
		// 前四字按整词定字(只画前四字时也照传整个名字)
		drawTextH(this.svg, data, txtx, txty, nameW, h, 0, txtColor, undefined, undefined, undefined, undefined, undefined, this.name);	

		if(last){
			txtx = txtx + nameW;
			let txtw = nameW/4;
			// 第五字单独画(五行字),单字自成一词
			drawTextH(this.svg, [last], txtx, txty, txtw, h, 0, txtColor, undefined, undefined, undefined, undefined, undefined, last);	
		}
		if(this.change){
			txtx = this.x+w + this.txtMargin;
			if(this.value === 1){
				drawTextH(this.svg, ['○'], txtx, txty, this.changeMarkWidth, h, 0, txtColor);
			}else if(this.value === 0){
				drawTextH(this.svg, ['✕'], txtx, txty, this.changeMarkWidth, h, 0, txtColor);
			}
		}
	}

	drawGod(){
		if(this.god === undefined || this.god === null){
			return;
		}

		let txtColor = this.change ? this.changedNameColor : this.nameColor;
		let txtx = this.x;
		let h = this.height;
		if(h < this.fontSize){
			h = this.fontSize;
		}
		let txty = this.y + this.height/2 - h/2 + this.txtMargin;
		let godw = 2 * (this.fontSize + this.txtMargin);
		let data = this.god.split('');
		drawTextH(this.svg, data, txtx, txty, godw, h, 0, txtColor);	
		this.x = this.x + godw + this.nameMargin;
		this.yaoWidth = this.yaoWidth - godw - this.nameMargin;
	}

}

export default Yao;
