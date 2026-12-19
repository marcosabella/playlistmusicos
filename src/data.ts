import {readLibrary,writeLibrary,privateKey,record,removeRecord} from './storage';
export type LyricFormat={start:number;end:number;bold?:boolean;italic?:boolean;underline?:boolean;color?:string};
export type Song={id:string;title:string;artist:string;lyrics:string;tonality?:string;lyricFormats?:LyricFormat[]};
export type Library={songs:Song[];order:string[]};
export const emptyLibrary:Library={songs:[],order:[]};
export const loadLibrary=readLibrary;export const saveLibrary=writeLibrary;
export async function saveReceived(song:Song){await record(privateKey('received'),song);}
export async function loadReceived():Promise<Song|null>{return await record<Song>(privateKey('received'))||null;}

export async function clearReceived(){await removeRecord(privateKey('received'));}
