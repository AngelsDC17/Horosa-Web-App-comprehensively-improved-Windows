// 页面上显示的牌名。中文档照旧 = 各派中文名;英文界面直接用牌组自带的英文名
// (托特的 Lust / Adjustment、钱币 = Disks、雷诺曼的 Rider),不拿中文名再译一遍 —— 同一个中文名在各牌组的英文不同。
// 只影响显示:存档、AI 内容、手动抽牌的解析都不经过这里。
import { deckNameKey, displayNameCn, displayNameEn, isTrumpArcana } from '../engine/cardSchema';
import { isUiEnglish } from '../../../utils/uiEnglish';

const CJK = /[㐀-鿿]/;

// 马赛系大牌的自带名是法文:主名用通行英文名(由中文名对照译出),法文名留在次行
function nativeEnglish(card, deck, isTarot){
	const en = `${(isTarot ? displayNameEn(card, deck) : card.name_en) || ''}`;
	if(!en || CJK.test(en) || (isTarot && deckNameKey(deck) === 'tdm' && isTrumpArcana(card.arcana))){ return ''; }
	return en;
}

export function uiCardName(card, deck, isTarot = true){
	if(!card){ return '-'; }
	const cn = isTarot ? displayNameCn(card, deck) : card.name_cn;
	if(!isUiEnglish()){ return cn; }
	return nativeEnglish(card, deck, isTarot).replace(/^\d+ /, '') || cn;
}

// 牌面两行名:英文界面里两行是同一个名字时只留一行(带编号)
export function uiCardNamePair(card, deck, isTarot = true){
	const second = isTarot ? displayNameEn(card, deck) : (card.playingCard || card.name_en);
	const first = uiCardName(card, deck, isTarot);
	if(!isUiEnglish()){ return { first, second }; }
	if(isTarot && nativeEnglish(card, deck, isTarot)){ return { first: second, second: '' }; }
	return { first, second: !second || second === first || CJK.test(second) ? '' : second };
}

// 「牌名（英文名）」一行写法:英文界面里两个名字相同时不重复括注
export function uiCardFull(card, deck){
	const { first, second } = uiCardNamePair(card, deck, true);
	return second ? `${first}（${second}）` : first;
}
