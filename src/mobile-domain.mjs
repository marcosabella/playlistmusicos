export function nativeApiUrl(path, base = '') {
 if (!path.startsWith('/api/')) throw Error('Ruta de API inválida.');
 const url = new URL(base);
 if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || !['','/'].includes(url.pathname)) throw Error('Configurá una dirección HTTPS para el servidor de la app.');
 return new URL(path,url).href;
}
export function authCallbackCode(value, scheme) {
 const url = new URL(value);
 if (url.protocol !== scheme+':' || url.host !== 'auth' || url.pathname !== '/callback' || url.username || url.password || url.hash) throw Error('Retorno de autenticación inválido.');
 if (url.searchParams.has('error')) throw Error('No se completó el ingreso con Google.');
 const codes=url.searchParams.getAll('code');
 if(codes.length!==1 || !/^[A-Za-z0-9._~-]{8,2048}$/.test(codes[0])) throw Error('Falta el código de autenticación.');
 return codes[0];
}
export function mobileReleaseIssues(config,env) {
 const issues=[];
 if(!config.releaseReady || /preview|example/.test(config.appId))issues.push('Confirmar identificador Android definitivo y releaseReady.');
 if(!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){2,}$/.test(config.appId))issues.push('Identificador Android inválido.');
 if(!/^[a-z][a-z0-9-]+$/.test(config.authScheme))issues.push('Esquema de autenticación inválido.');
 for(const key of ['VITE_SUPABASE_URL','VITE_SUPABASE_PUBLISHABLE_KEY','VITE_PUBLIC_WEB_URL','VITE_PRIVACY_URL','VITE_ACCOUNT_DELETION_URL'])if(!env[key]?.trim())issues.push('Completar '+key+'.');
 for(const key of ['VITE_SUPABASE_URL','VITE_PUBLIC_WEB_URL','VITE_PRIVACY_URL','VITE_ACCOUNT_DELETION_URL'])if(env[key]){try{const url=new URL(env[key]);if(url.protocol!=='https:'||url.username||url.password||/localhost|\.invalid$|\.example$/.test(url.hostname))throw Error();}catch{issues.push(key+' debe apuntar a un sitio HTTPS real.');}}
 return issues;
}
