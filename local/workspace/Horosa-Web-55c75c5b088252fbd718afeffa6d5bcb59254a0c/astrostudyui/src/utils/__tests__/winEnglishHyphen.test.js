// horosa_win_english_hyphen_v1(Windows 版):英文界面窄控件上的长词给软连字符断点。
// 内核没有断词词典时,样式表里「按音节断」的规定落空、退回任意字母处硬断(Transformatio / ns)。
// 这里钉:① 断点只落在看得准的构词边界、两侧各至少 4 个字母、只管 9 个字母以上的词;拿不准的词原样;
//        ② 只在 Windows 壳里开(用例环境与别的平台恒等 —— 页面上的字逐字不变);只对那几类控件里的字加;
//        ③ 界面语言层三个写字点都接着;控件清单与英文样式表里那条规则的选择器同一组。
import fs from 'fs';
import path from 'path';
import { softHyphenate, hyphenForControl, hyphenHelpEnabled, __setHyphenHelpForTest, HYPHEN_CONTROLS } from '../winEnglishHyphen';

const SHY = String.fromCharCode(0xAD);   // 软连字符(写成码位,源码里不留看不见的字)
const show = (s)=>s.split(SHY).join('|');

describe('英文长词的软连字符断点(Windows 版)', ()=>{
	afterEach(()=>__setHyphenHelpForTest(null));

	it('① 断在构词边界:常见后缀之前、常见前缀之后、复合词后半之前', ()=>{
		expect(show(softHyphenate('Transformations'))).toBe('Trans|forma|tions');
		expect(show(softHyphenate('Life Palace Transformation Badges'))).toBe('Life Palace Trans|forma|tion Badges');
		expect(show(softHyphenate('Correspondences'))).toBe('Correspon|dences');
		expect(show(softHyphenate('Adjustments'))).toBe('Adjust|ments');
		expect(show(softHyphenate('Punishments, Destructions'))).toBe('Punish|ments, Destruc|tions');
		expect(show(softHyphenate('Interpretation'))).toBe('Inter|preta|tion');
		expect(show(softHyphenate('Hemisphere'))).toBe('Hemi|sphere');
		expect(show(softHyphenate('Brightness'))).toBe('Bright|ness');
		expect(show(softHyphenate('Unavailable'))).toBe('Unavail|able');
		expect(show(softHyphenate('Astrological'))).toBe('Astro|log|ical');
		expect(show(softHyphenate('Astrology'))).toBe('Astro|logy');
		expect(show(softHyphenate('Transition'))).toBe('Transi|tion');          // 两个断点只隔一个字母:留后面那个
		expect(show(softHyphenate('Intelligence Excellence Persistence'))).toBe('Intelli|gence Excel|lence Persis|tence');
		expect(show(softHyphenate('Retrograde'))).toBe('Retro|grade');
		expect(show(softHyphenate('CONFIGURATION'))).toBe('CONFIGURA|TION');   // 大小写照原样
	});

	it('① 拿不准的词、短词、已有软连字符的原样;两侧不足 4 个字母的位置不放', ()=>{
		['Keyboard', 'Shortcuts', 'Chart', 'Settings', 'Antiquity', 'Extraordinary', 'Recalculate', 'Mountains', 'Substance', 'Sentences', 'Circumstances', 'Technology', 'Superiority', 'Appearance', 'Experience'].forEach((w)=>expect(softHyphenate(w)).toBe(w));
		expect(show(softHyphenate('Extraction'))).toBe('Extrac|tion');   // 「extra」不在前缀表里(Extra-ction 是错的断法),只按后缀断
		expect(softHyphenate('Mention')).toBe('Mention');               // 不足 9 个字母
		expect(softHyphenate('Overtones')).toBe('Over' + SHY + 'tones');
		expect(softHyphenate('Overable1')).toBe('Overable1');            // 字母段不足 9
		const once = softHyphenate('Transformations');
		expect(softHyphenate(once)).toBe(once);                         // 不重复加
		expect(softHyphenate('')).toBe('');
		expect(softHyphenate(null)).toBe('');
		// 每个断点两侧至少 4 个字母
		softHyphenate('Interpretation Transformations Correspondences Adjustments Superscripts').split(' ').forEach((w)=>{
			w.split(SHY).forEach((piece, i, all)=>{ if(all.length > 1){ expect(all.slice(0, i + 1).join('').length >= 4 || i === all.length - 1).toBe(true); } });
			const parts = w.split(SHY);
			expect(parts[0].length).toBeGreaterThanOrEqual(4);
			expect(parts[parts.length - 1].length).toBeGreaterThanOrEqual(4);
		});
	});

	it('② 用例环境里是关的(页面上的字逐字不变);打开后只对那几类控件里的字加', ()=>{
		expect(hyphenHelpEnabled()).toBe(false);
		const btn = document.createElement('button');
		const span = document.createElement('span');
		btn.appendChild(span);
		const para = document.createElement('p');
		expect(hyphenForControl('Transformations', span)).toBe('Transformations');
		__setHyphenHelpForTest(true);
		expect(show(hyphenForControl('Transformations', span))).toBe('Trans|forma|tions');
		expect(hyphenForControl('Transformations', para)).toBe('Transformations');   // 正文段落不加
		expect(hyphenForControl('Transformations', null)).toBe('Transformations');
		const label = document.createElement('label');
		label.className = 'ant-checkbox-wrapper';
		const inner = document.createElement('span');
		label.appendChild(inner);
		expect(hyphenForControl('Day Stem Transformation Badges', inner)).toContain(SHY);
	});

	it('③ 界面语言层三个写字点都接着;控件清单与英文样式表那条规则的选择器同一组', ()=>{
		const layer = fs.readFileSync(path.resolve(__dirname, '../scriptMode.js'), 'utf8');
		expect(layer).toContain("import { hyphenForControl } from './winEnglishHyphen';");
		expect((layer.match(/hyphenForControl\(spaceAtSeams\(/g) || []).length).toBe(3);
		const less = fs.readFileSync(path.resolve(__dirname, '../../layouts/app/21b-english.less'), 'utf8');
		const rule = less.split('\n').find((l, i, all)=>/hyphens: auto;/.test(all[i + 2] || '') && /:is\(/.test(l));
		expect(rule).toBeTruthy();
		const inIs = rule.slice(rule.indexOf(':is(') + 4, rule.lastIndexOf(')'));
		expect(inIs.split(',').map((x)=>x.trim()).sort()).toEqual(HYPHEN_CONTROLS.split(',').map((x)=>x.trim()).sort());
	});
});
