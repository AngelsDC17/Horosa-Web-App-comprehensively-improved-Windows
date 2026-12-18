// 存文件之后告诉用户结果:存好了(桌面版带路径)/ 取消了 / 没存成。存文件本身在 fileSave.js(首屏组件用,不带界面库),提示在这里。
import { message } from 'antd';
import { describeSaveResult } from './fileSave';

// saving:saveBlobSmart / downloadTextFile 一类返回的承诺(或 null = 没能开始)
export function announceSave(saving, okText){
	return Promise.resolve(saving).catch((e)=>({ ok: false, error: `${(e && e.message) || e || ''}` })).then((r)=>{
		const d = describeSaveResult(r, okText);
		(message[d.type] || message.info)(d.text);
		return r;
	});
}
