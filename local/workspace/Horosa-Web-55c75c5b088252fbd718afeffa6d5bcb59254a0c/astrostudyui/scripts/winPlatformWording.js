// horosa_win_platform_wording_v1 —— Windows 版构建时把界面文案里「苹果键盘 / 苹果系统」的写法换成 Windows 的写法(纯函数)。
//
// 产品源的文案按苹果键盘写(「撤销(⌘Z)」「⌘F 查找」「⇧⌘Z 重做」「⌘↩」…),英文表里还有「this Mac」「system Keychain」这类系统名。
// 这些键在 Windows 上对应 Ctrl(各页的按键处理本来就同时认 ⌘ 与 Ctrl;命令面板 / 快捷键一览里现算出来的写法也已是 Ctrl+…),
// 只有写死在句子里的这些字还是苹果的写法。Windows 版在打包时统一换掉(win-platform-wording-loader.js 接到 webpack 上),
// 源码一字不动 —— 上游改文案、加文案都自动跟上,不用逐句维护补丁。
//
// 要点:规则只看「这一小串字」本身,不看上下文 —— 同一条规则同时作用在源码里的中文原句和英文表(键 = 中文原句、值 = 英文)上,
//   两边换出来必然还对得上(英文表按整句查,键差一个字就查不到)。所以这里不许写「看前后文才决定」的规则。
// english = true(英文表)时再加一组只会出现在英文里的系统名替换。
'use strict';

// 可以跟在 ⌘ 后面的键:字母数字、方括号、斜杠、逗号句点、方向箭头
const KEY = '[A-Za-z0-9\\[\\]/,.←→↑↓]';

const GLYPH_RULES = [
  // 「⌘/Ctrl+滚轮」「⌘ / Ctrl + 滚轮」:两种写法并列的,只留 Ctrl
  [/⌘\s*\/\s*Ctrl/g, 'Ctrl'],
  // 回车:⌘↩ / ⌘ Enter / ⇧⌘↩
  [/⇧⌘\s?(?:↩|Enter)/g, 'Ctrl+Shift+Enter'],
  [/⌘\s?(?:↩|Enter)/g, 'Ctrl+Enter'],
  // 组合:⌥⇧⌘X / ⇧⌘X / ⌥⌘X / ⌘X(⌘ 与键之间可以有一个空格:<kbd>⌘ K</kbd>)
  [new RegExp(`⌥⇧⌘\\s?(${KEY})`, 'g'), 'Ctrl+Alt+Shift+$1'],
  [new RegExp(`⇧⌘\\s?(${KEY})`, 'g'), 'Ctrl+Shift+$1'],
  [new RegExp(`⌥⌘\\s?(${KEY})`, 'g'), 'Ctrl+Alt+$1'],
  [new RegExp(`⌘\\s?(${KEY})`, 'g'), 'Ctrl+$1'],
  // 单独出现的键帽(帮助页里一个键一个框:keyCap('⌘'))
  [/⌘/g, 'Ctrl'],
  [/⇧/g, 'Shift'],
  [/⌥/g, 'Alt'],
  [/⌃/g, 'Ctrl'],
  // 系统文件夹名:苹果叫「文稿」,Windows 叫「文档」
  [/「文稿/g, '「文档'],
];

// 只出现在英文译文里的系统名(键是中文,不受影响)。每条都带足够的英文前后文,不会碰到中文键里的「Mac」「Finder」字样。
const ENGLISH_RULES = [
  [/\bthis Mac(’s|'s)?\b/g, 'this PC$1'],
  [/\bThis Mac\b/g, 'This PC'],
  [/\bon a managed Mac\b/g, 'on a managed PC'],
  [/\bopen on this Mac\b/g, 'open on this PC'],
  [/\bthe system Keychain\b/g, 'Windows data protection'],
  [/\bKeychain master key\b/g, 'system master key'],
  [/\bsystem keychain\b/g, 'system data protection'],
  [/\bmacOS didn(’|')t confirm\b/g, 'Windows didn$1t confirm'],
  [/\bFinder buttons\b/g, 'File Explorer buttons'],
  [/\bin Finder\b/g, 'in File Explorer'],
];

function toWindowsWording(source, options) {
  let out = String(source == null ? '' : source);
  if (!/[⌘⇧⌥⌃]|「文稿|Mac|Keychain|keychain|Finder/.test(out)) return out;
  for (const [re, to] of GLYPH_RULES) out = out.replace(re, to);
  if (options && options.english) {
    for (const [re, to] of ENGLISH_RULES) out = out.replace(re, to);
  }
  return out;
}

// 字体栈:只写了苹果系统字体的那些(-apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif)在 Windows 上拉丁字会落到
// 通用 sans-serif(Arial),与全站正文的 Segoe UI 不是一个字 —— 英文档里一眼看得出。给这类字体栈在苹果系统字体之后补上 Segoe UI
// (不带引号:写在样式表、模板字符串、单引号 / 双引号字符串里都合法)。已经写了 Segoe UI 的那一条不动;汉字的回落不改(系统自己按语言挑)。
// 按「一条声明」认(到分号 / 右花括号 / 行尾为止;压缩过的样式表整份只有一行,不能按行认)。
const APPLE_FONT_STACK = /(-apple-system,\s*(?:BlinkMacSystemFont,\s*)?)([^;}\n]*)/g;
function withWindowsFonts(source) {
  const src = String(source == null ? '' : source);
  if (src.indexOf('-apple-system,') < 0) return src;
  return src.replace(APPLE_FONT_STACK, (all, head, rest) => (/Segoe UI/.test(rest) ? all : `${head}Segoe UI, ${rest}`));
}

// webpack 插件:产出的样式表(.css)在落盘前补字体栈。样式之间的 @import 由 less 自己展开,不经 webpack 的预处理,
// 所以样式这一面在产物上做(脚本里内联的字体栈仍走预处理)。
class WinFontStacksPlugin {
  apply(compiler) {
    compiler.hooks.emit.tap('WinFontStacksPlugin', (compilation) => {
      Object.keys(compilation.assets).filter((name) => /\.css$/.test(name)).forEach((name) => {
        const before = compilation.assets[name].source().toString();
        const after = withWindowsFonts(before);
        if (after !== before) {
          compilation.assets[name] = { source: () => after, size: () => Buffer.byteLength(after) };
        }
      });
    });
  }
}

module.exports = { toWindowsWording, withWindowsFonts, WinFontStacksPlugin, GLYPH_RULES, ENGLISH_RULES };
