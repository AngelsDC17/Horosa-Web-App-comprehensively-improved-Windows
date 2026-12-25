import React from 'react';

export function captureBootSplashHtml(doc){
	const d = doc || (typeof document !== 'undefined' ? document : null);
	if(!d){ return ''; }
	const root = d.getElementById('root');
	if(!root || !root.querySelector('#horosa-boot-splash')){ return ''; }
	const box = root.cloneNode(true);
	Array.prototype.forEach.call(box.querySelectorAll('script'), (node)=>{ node.parentNode.removeChild(node); });
	return box.innerHTML;
}

const BOOT_SPLASH_HTML = captureBootSplashHtml();

export function BootRouteLoadingView({ html }){
	if(!html){ return null; }
	return <div data-horosa-boot-route-loading="" dangerouslySetInnerHTML={{ __html: html }} />;
}

export default function BootRouteLoading(){
	return <BootRouteLoadingView html={BOOT_SPLASH_HTML} />;
}
