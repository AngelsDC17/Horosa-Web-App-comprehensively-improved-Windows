// 聚合页里的子页(命令面板与 AI 按名字直达用):键取自 SubTabRegistry,名字与页签上的同一个(测试逐页核对源码里的页签名)。
import { AUX_SUBTABS, CNYIBU_SUBTABS, ZERI_SUBTABS, CNTRADITION_SUBTABS } from '../../constants/SubTabRegistry';
import { DIRECTION_SUBS } from '../../components/common/quickDockTargets';

export const SUB_PAGE_TITLES = Object.freeze({
	cnyibu: { suzhan: '宿盘', jinkou: '金口诀', tongshefa: '统摄法', huangji: '皇极经世', wuzhao: '五兆', taixuan: '太玄', guice: '皇极轨策', xiaoliuren: '小六壬', xiaochengtu: '小成图', feigong: '飞宫小奇门', jingjue: '荆诀', shenyishu: '神易数', geomancy: '地占', lingqi: '灵棋经' },
	auxchart: { germanytech: '量化盘', hellenastro: '十三分盘', dwadasamsa: '十二分盘', locastro: '占星地图', relocation: '重置盘', harmonic: '调波盘', draconic: '龙盘', otherbu: '骰子', horary: '卜卦盘', election: '择日盘', mundane: '世俗盘', babylon: '巴比伦', transformchart: '变换盘', zodiacsystems: '黄道制' },
	zeri: { tianxing: '天星择日', qimenzeri: '奇门择日', huanglizeri: '黄历择日', bazizeri: '八字择日', taiyizeri: '太乙择日', ziweizeri: '紫微择日', liurengzeri: '六壬择日', sanshizeri: '三式择日', qizhengzeri: '七政择日', indiazeri: '印度择日' },
	cntradition: { guasym: '八卦类象', cuangong12: '十二串宫', pithy: '八字规则' },
});
const KEYS = { cnyibu: CNYIBU_SUBTABS, auxchart: AUX_SUBTABS, zeri: ZERI_SUBTABS, cntradition: CNTRADITION_SUBTABS };

export function listSubPages(){
	const out = [];
	Object.keys(KEYS).forEach((tab)=>KEYS[tab].forEach((sub)=>{ const title = SUB_PAGE_TITLES[tab][sub]; if(title){ out.push({ tab, sub, title }); } }));
	DIRECTION_SUBS.forEach((d)=>out.push({ tab: 'direction', sub: d.sub, title: d.label }));
	return out;
}
