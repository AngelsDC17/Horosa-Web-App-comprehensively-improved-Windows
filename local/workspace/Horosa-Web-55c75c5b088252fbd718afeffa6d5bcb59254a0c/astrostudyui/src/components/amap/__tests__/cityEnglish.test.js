// 英文界面的地名写法:有英文名用英文名;只有拼音的写成通行形式,不许剩汉字。
import { placeNameEn } from '../cityEnglish';
import FULL from '../../../data/citiesFull.json';

describe('placeNameEn', ()=>{
	test.each([
		['金沙萨', 'Kinshasa', 'jin sha sa', 'Kinshasa'],
		['东莞市', '', 'dong guan shi', 'Dongguan'],
		['西安市', '', 'xi an shi', "Xi'an"],
		['泾县', '', 'jing xian', 'Jing County'],
		['定海区', '', 'ding hai qu', 'Dinghai District'],
		['陕西省', '', 'shan xi sheng', 'Shaanxi Province'],
		['保亭黎族苗族自治县', '', 'bao ting li zu miao zu zi zhi xian', 'Baoting Li Miao Autonomous County'],
		['东乡族自治县', '', 'dong xiang zu zi zhi xian', 'Dongxiang Autonomous County'],
		['伊犁哈萨克自治州', '', 'yi li ha sa ke zi zhi zhou', 'Ili Kazakh Autonomous Prefecture'],
		['内蒙古自治区', '', 'nei meng gu zi zhi qu', 'Inner Mongolia'],
	])('%s', (zh, en, py, out)=>{ expect(placeNameEn(zh, en, py)).toBe(out); });

	test('整库逐条不剩汉字', ()=>{
		const bad = FULL.filter((x)=>/[㐀-鿿]/.test(placeNameEn(x.n, x.e, x.p))).map((x)=>x.n);
		expect(bad).toEqual([]);
	});
});
