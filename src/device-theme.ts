const key='playlist-musicos:device-theme';
export const appPreferencesKey='playlist-musicos:app-preferences';
export function applyDeviceTheme(value:string){
 const theme:'light'|'dark'=value==='light'?'light':'dark';
 document.documentElement.dataset.theme=theme;document.documentElement.style.colorScheme=theme;
 document.querySelector('meta[name="theme-color"]')?.setAttribute('content',theme==='light'?'#f5f7f5':'#101314');
 try{localStorage.setItem(key,theme);}catch{/* The current theme still works if local storage is unavailable. */}
}
export function initializeDeviceTheme(){let theme:'light'|'dark'='dark';try{if(localStorage.getItem(key)==='light')theme='light';}catch{}try{const saved=JSON.parse(localStorage.getItem(appPreferencesKey)||'null');if(saved?.theme==='light'||saved?.theme==='dark')theme=saved.theme;}catch{}applyDeviceTheme(theme);}
