import {blankDocument,validDocument} from './workspace-domain.mjs';
import {validateLibrary} from './domain.mjs';
export function personalRepertoire(doc){return {sets:doc.sets.map(s=>({...s,order:[...s.order]})),activeSet:doc.activeSet};}
export function sharedLibrary(doc){if(!validateLibrary(doc))throw Error('Biblioteca inválida.');return {...blankDocument(),songs:doc.songs.map(song=>({...song}))};}
export function validPersonal(value){return !!value&&Array.isArray(value.sets)&&value.sets.length>0&&value.sets.length<=100&&value.sets.every(s=>typeof s.id==='string'&&s.id.length>0&&s.id.length<=100&&typeof s.name==='string'&&s.name.trim()&&s.name.length<=100&&Array.isArray(s.order)&&s.order.length<=5000&&s.order.every(id=>typeof id==='string')&&new Set(s.order).size===s.order.length)&&new Set(value.sets.map(s=>s.id)).size===value.sets.length&&value.sets.some(s=>s.id===value.activeSet);}
export function combineRepertoire(library,personal){
 if(!validateLibrary(library)||!validPersonal(personal))throw Error('Biblioteca o listas personales inválidas.');
 const ids=new Set(library.songs.map(s=>s.id));const sets=personal.sets.map(s=>({...s,order:s.order.filter(id=>ids.has(id))}));
 const result={songs:library.songs,sets,activeSet:personal.activeSet,order:[...sets.find(s=>s.id===personal.activeSet).order]};
 if(!validDocument(result))throw Error('Repertorio inválido.');return result;
}
export function songsChanged(a,b){return JSON.stringify(a.songs)!==JSON.stringify(b.songs);}
export function personalChanged(a,b){return JSON.stringify(personalRepertoire(a))!==JSON.stringify(personalRepertoire(b));}
