import test from 'node:test';
import assert from 'node:assert/strict';
import {combineRepertoire,sharedLibrary,personalRepertoire,songsChanged,personalChanged,validPersonal} from '../src/personal-repertoire.mjs';
const songs=[{id:'one',title:'Uno',artist:'',lyrics:'Letra uno'},{id:'two',title:'Dos',artist:'',lyrics:'Letra dos'}];
test('biblioteca compartida no contiene listas ni orden personal y no impone lectura a otro músico',()=>{
 const a=combineRepertoire({songs,order:[]},{sets:[{id:'a',name:'Lista A',order:['two','one']}],activeSet:'a'});
 const b=combineRepertoire(sharedLibrary(a),{sets:[{id:'b',name:'Lista B',order:['one']}],activeSet:'b'});
 assert.deepEqual(a.order,['two','one']);assert.deepEqual(b.order,['one']);assert.equal(b.activeSet,'b');assert.equal(sharedLibrary(a).sets[0].id,'default');assert.deepEqual(sharedLibrary(a).order,[]);
 const after=combineRepertoire({...sharedLibrary(a),songs:[...songs,{id:'three',title:'Tres',artist:'',lyrics:'Tres'}]},personalRepertoire(b));assert.equal(after.activeSet,'b');assert.deepEqual(after.order,['one']);assert.equal(after.songs.length,3);
});
test('cambios personales no cambian canciones y las referencias eliminadas se limpian sin cambiar de lista',()=>{
 const first=combineRepertoire({songs,order:[]},{sets:[{id:'a',name:'Mi lista',order:['one','two']}],activeSet:'a'}),second={...first,sets:[{id:'a',name:'Mi lista',order:['two','one']}],order:['two','one']};
 assert.equal(songsChanged(first,second),false);assert.equal(personalChanged(first,second),true);
 const cleaned=combineRepertoire({songs:[songs[1]],order:[]},personalRepertoire(first));assert.equal(cleaned.activeSet,'a');assert.deepEqual(cleaned.order,['two']);assert.equal(validPersonal({sets:[{id:'x',name:'X',order:['one','one']}],activeSet:'x'}),false);
});
