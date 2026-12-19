import { readFileSync, writeFileSync } from 'node:fs';
const edit=(f,transform)=>writeFileSync(f,transform(readFileSync(f,'utf8')));
writeFileSync('src/data.ts',`import {readLibrary,writeLibrary,privateKey,record} from './storage';
export type LyricFormat={start:number;end:number;bold?:boolean;italic?:boolean;underline?:boolean;color?:string};
export type Song={id:string;title:string;artist:string;lyrics:string;tonality?:string;lyricFormats?:LyricFormat[]};
export type Library={songs:Song[];order:string[]};
export const emptyLibrary:Library={songs:[],order:[]};
export const loadLibrary=readLibrary;export const saveLibrary=writeLibrary;
export async function saveReceived(song:Song){await record(privateKey('received'),song);}
export async function loadReceived():Promise<Song|null>{return await record<Song>(privateKey('received'))||null;}
`);
edit('src/main.tsx',s=>s.replace("import App from './App';","import Portal from './Portal';\nimport './portal.css';").replace('<App />','<Portal />'));
edit('src/hooks.ts',s=>"import {privateKey} from './storage';\n"+s.replaceAll("'stage-visual-v1'","privateKey('visual')"));
edit('src/App.tsx',s=>s.replace('export default function App(){','export default function App({readOnly=false,revision=0}:{readOnly?:boolean;revision?:number}){').replace('},[]);\n useEffect(()=>{const net','},[revision]);\n useEffect(()=>{const net').replace("function openNewSong(){","function openNewSong(){if(readOnly)return;").replace('async function commit(next:Library){','async function commit(next:Library){if(readOnly){setNotice("Tenés acceso de consulta.");return false;}').replace('disabled={!loaded} onClick={openNewSong}','disabled={!loaded||readOnly} onClick={openNewSong}').replace('aria-label="Nueva canción" onClick={openNewSong}','aria-label="Nueva canción" disabled={readOnly} onClick={openNewSong}').replace('setSongActions(s);','if(!readOnly)setSongActions(s);').replace('className="file-button">Importar copia','className="file-button" hidden={readOnly}>Importar copia'));
edit('server.mjs',s=>s.replace("process.env.ALLOWED_ORIGINS||'https://kalenfolklore.netlify.app'","process.env.ALLOWED_ORIGINS||''").replace("Number(process.env.PORT)||4173","Number(process.env.PORT)||4174"));
