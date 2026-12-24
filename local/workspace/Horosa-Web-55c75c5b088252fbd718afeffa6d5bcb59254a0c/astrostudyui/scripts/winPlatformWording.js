// 只有写死在句子里的这些字还是苹果的写法。Windows 版在打包时统一换掉(win-platform-wording-loader.js 接到 webpack 上),
'use strict';

const KEY = '[A-Za-z0-9\\[\\]/,.←→↑↓]';

const GLYPH_RULES = [
  [/⌘\s*\/\s*Ctrl/g, 'Ctrl'],
  [/⇧⌘\s?(?:↩|Enter)/g, 'Ctrl+Shift+Enter'],
  [/⌘\s?(?:↩|Enter)/g, 'Ctrl+Enter'],
  [new RegExp(`⌥⇧⌘\\s?(${KEY})`, 'g'), 'Ctrl+Alt+Shift+$1'],
  [new RegExp(`⇧⌘\\s?(${KEY})`, 'g'), 'Ctrl+Shift+$1'],
  [new RegExp(`⌥⌘\\s?(${KEY})`, 'g'), 'Ctrl+Alt+$1'],
  [new RegExp(`⌘\\s?(${KEY})`, 'g'), 'Ctrl+$1'],
  [/⌘/g, 'Ctrl'],
  [/⇧/g, 'Shift'],
  [/⌥/g, 'Alt'],
  [/⌃/g, 'Ctrl'],
  [/「文稿/g, '「文档'],
];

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

const APPLE_FONT_STACK = /(-apple-system,\s*(?:BlinkMacSystemFont,\s*)?)([^;}\n]*)/g;
function withWindowsFonts(source) {
  const src = String(source == null ? '' : source);
  if (src.indexOf('-apple-system,') < 0) return src;
  return src.replace(APPLE_FONT_STACK, (all, head, rest) => (/Segoe UI/.test(rest) ? all : `${head}Segoe UI, ${rest}`));
}

// webpack 插件:产出的样式表(.css)在落盘前补字体栈。样式之间的 @import 由 less 自己展开,不经 webpack 的预处理,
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
