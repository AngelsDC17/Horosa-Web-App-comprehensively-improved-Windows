// 八字右栏判语的英文:句子由干支 / 五行 / 十神现拼,逐句对照收不全,走 scriptConvert/enBaziLines.js 的句式文法。
// 用一批真命例把引擎拼得出来的句子过一遍,显示出来的字段一律不许留中文(改了引擎句式没同步文法 → 这里红)。
import { buildLocalBaziResult } from '../baziLunarLocal';
import { toEn } from '../scriptConvert/enConverter';

const CJK = /[㐀-鿿]/;
const pad = (n)=>`${n}`.padStart(2, '0');

function shownLines(bazi){
	const out = [];
	const gy = bazi.gejuYongShen || {};
	if(gy.geju){ out.push(gy.geju.name, gy.geju.tenGod ? `月令${gy.geju.tenGod}·${gy.geju.via}` : gy.geju.via); }
	if(gy.chengBai){ out.push(gy.chengBai.verdict, gy.chengBai.reason, gy.chengBai.note); }
	(gy.schools || []).forEach((s)=>out.push(s.school, s.note, ...(s.xi || []), ...(s.ji || [])));
	(gy.bianGe || []).forEach((b)=>out.push(`${b.type}·${b.name}`, b.cond, `若成立：用${b.yong}、忌${b.bei}`, b.note));
	(gy.zaGe || []).forEach((b)=>{
		const broken = b.broken && b.broken.length ? b.broken.join('、') : '';
		out.push(b.name, b.quality, `${b.cond}${broken ? `｜破：${broken}` : ''}`, b.note, broken ? `破局：${broken}` : '');
	});
	const mp = bazi.mangpai;
	if(mp){
		mp.cells.forEach((c)=>out.push(`${c.label}·${c.role}`));
		mp.zuogong.forEach((z)=>out.push(z.text, z.from, z.kind, z.to));
		if(mp.feishen.length){ out.push(`废神：${mp.feishen.join('、')}`); }
		out.push(mp.note);
	}
	const dim = bazi.wuxingStat && bazi.wuxingStat.dimensions;
	if(dim){
		out.push(...dim.summary.split('·'), dim.summary);
		if(dim.deLing){ out.push(`得令：月令${dim.deLing.state}（${dim.deLing.score > 0 ? '+' : ''}${dim.deLing.score}）`); }
		if(dim.deDi.roots.length){ out.push(`得地：${dim.deDi.roots.map((x)=>`${x.pillar}${x.branch}(${x.type})`).join('、')}（+${dim.deDi.score}）`); }
		if(dim.deShi.count){ out.push(`得势：${dim.deShi.stems.map((x)=>`${x.pillar}${x.gan}(${x.rel})`).join('、')}（+${dim.deShi.score}）`); }
	}
	return out.filter(Boolean);
}

describe('八字判语英文', ()=>{
	it('一百六十张命例的判语都译成英文,没有一句留中文', ()=>{
		let s = 11;
		const rnd = (n)=>{ s = (s * 1103515245 + 12345) % 2147483648; return Math.floor(s / 65536) % n; };
		const seen = new Set();
		for(let i = 0; i < 160; i += 1){
			const r = buildLocalBaziResult({
				date: `${1900 + rnd(150)}-${pad(1 + rnd(12))}-${pad(1 + rnd(28))}`, time: `${pad(rnd(24))}:${pad(rnd(60))}:00`,
				zone: '+08:00', lon: '120e00', lat: '30n00', gender: rnd(2), timeAlg: 0, luRenGe: rnd(2) ? 'luren' : 'benqi',
			});
			shownLines(r.bazi || r).forEach((x)=>seen.add(x));
		}
		expect(seen.size).toBeGreaterThan(300);
		const left = Array.from(seen).filter((x)=>CJK.test(toEn(x, 'bazi')));
		expect(left).toEqual([]);
	});
	it('拼出来的句子意思完整:缘由、救应、忌神各有着落', ()=>{
		expect(toEn('月令亥逢冲，忌神坏格无救。', 'bazi')).toBe('The Month Branch Hai is clashed; the structure is broken with no rescue.');
		expect(toEn('比劫夺财、比劫夺财、月令子逢刑；幸 甲(木)克制戊、己被甲合去，破而有救。', 'bazi'))
			.toBe('Peers rob the Wealth (twice) and the Month Branch Zi is punished; but Jia (Wood) restrains Wu and Ji is combined away by Jia, so the broken structure is rescued.');
		expect(toEn('日支丑时支亥虚拱天乙子', 'bazi')).toBe('Day Branch Chou and Hour Branch Hai enclose the empty Tian Yi position Zi');
	});
	it('只在八字页用;认不出的句子原样留着,不出半中半英', ()=>{
		expect(toEn('局病在某(43%·助身太过)，取木制病为药。', 'bazi')).toBe('局病在某(43%·助身太过)，取木制病为药。');
	});
});
