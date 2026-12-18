// horosa_win_platform_wording_v1 —— webpack 预处理:脚本与英文表进 babel / json 之前,把苹果键盘 / 苹果系统的写法换成 Windows 的。
// 规则与说明见同目录 winPlatformWording.js;接线在 .umirc.js chainWebpack(rule 'win-platform-wording',enforce: 'pre')。
//   · 脚本(.js / .jsx):文案里的键帽写法 + 内联在脚本里的、只写了苹果系统字体的字体栈;
//   · 英文表(src/utils/scriptConvert/en/*.json):键帽写法(键与值同换)+ 只会出现在英文里的系统名;其余 .json 只换键帽写法。
// 样式表的字体栈在产物上补(同文件里的 WinFontStacksPlugin)—— 样式之间的 @import 不经这里。
'use strict';

const { toWindowsWording, withWindowsFonts } = require('./winPlatformWording');

const EN_TABLE = /[\\/]src[\\/]utils[\\/]scriptConvert[\\/]en[\\/][^\\/]+\.json$/;

module.exports = function winPlatformWordingLoader(source) {
  if (this && typeof this.cacheable === 'function') this.cacheable();
  const file = (this && this.resourcePath) || '';
  if (/\.json$/.test(file)) return toWindowsWording(source, { english: EN_TABLE.test(file) });
  return withWindowsFonts(toWindowsWording(source, { english: false }));
};
