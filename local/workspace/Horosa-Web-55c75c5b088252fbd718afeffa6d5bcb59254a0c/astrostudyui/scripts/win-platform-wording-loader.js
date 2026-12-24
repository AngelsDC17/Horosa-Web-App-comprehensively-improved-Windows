// webpack 预处理:脚本与英文表进 babel / json 之前,把苹果键盘 / 苹果系统的写法换成 Windows 的。
'use strict';

const { toWindowsWording, withWindowsFonts } = require('./winPlatformWording');

const EN_TABLE = /[\\/]src[\\/]utils[\\/]scriptConvert[\\/]en[\\/][^\\/]+\.json$/;

module.exports = function winPlatformWordingLoader(source) {
  if (this && typeof this.cacheable === 'function') this.cacheable();
  const file = (this && this.resourcePath) || '';
  if (/\.json$/.test(file)) return toWindowsWording(source, { english: EN_TABLE.test(file) });
  return withWindowsFonts(toWindowsWording(source, { english: false }));
};
