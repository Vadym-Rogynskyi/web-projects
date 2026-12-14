const icons={
heart:'<path d="M20.4 4.9a5.4 5.4 0 0 0-7.7 0l-.7.8-.8-.8a5.45 5.45 0 0 0-7.7 7.7L12 21l8.4-8.4a5.4 5.4 0 0 0 0-7.7Z"/>',
shuffle:'<path d="M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c1.5 0 2.5-1.2 3.8-3M14 9c1.2-2 2.4-3 4-3h3m-3-3 3 3-3 3"/>',
grid:'<g fill="currentColor" stroke="none"><rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/></g>',
list:'<path d="M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12"/>',
go:'<path d="M5 19 19 5M5 5h14v14"/>',back:'<path d="M4 12h16M11 5l-7 7 7 7"/>',
pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',play:'<path d="M6 4v16l13-8Z" fill="currentColor"/>',reset:'<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/>',photo:'<path d="M9 4h6l2 3h5v13H2V7h5z"/><circle cx="12" cy="13" r="4"/>',expand:'<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.2"/>'
}
export const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg>'
export const $=s=>document.querySelector(s)
export function dialog(){let d=$('dialog');$('.close').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()};return ()=>d.showModal()}
