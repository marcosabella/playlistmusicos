import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeLatestRepertoire,applyLibraryEdit,recoverRepertoire,sameLists} from '../src/sync-merge.mjs';
import {sharedLibrary,personalRepertoire} from '../src/personal-repertoire.mjs';
const A={id:'a',title:'Uno',artist:'Banda',lyrics:'Letra A'},B={id:'b',title:'Dos',artist:'Banda',lyrics:'Letra B'};
const base={songs:[A,B],sets:[{id:'one',name:'Show uno',order:['a','b']},{id:'two',name:'Show dos',order:['b']}],activeSet:'one',order:['a','b']};
const clone=value=>structuredClone(value);
function merge(local,remote,ancestor=base){return mergeLatestRepertoire({local,remoteLibrary:sharedLibrary(remote),remotePersonal:personalRepertoire(remote),baseLibrary:ancestor?sharedLibrary(ancestor):undefined,basePersonal:ancestor?personalRepertoire(ancestor):undefined,libraryDirty:true,personalDirty:true});}
test('ediciones de canciones distintas se combinan sin privilegiar PC ni móvil',()=>{
 const pc=clone(base),mobile=clone(base);pc.songs[0].lyrics='PC';mobile.songs[1].lyrics='Móvil';
 assert.deepEqual(merge(pc,mobile).doc.songs.map(song=>song.lyrics),['PC','Móvil']);
 assert.deepEqual(merge(mobile,pc).doc.songs.map(song=>song.lyrics),['PC','Móvil']);assert.equal(merge(pc,mobile).conflicts.length,0);assert.deepEqual(base.songs,[A,B]);
});
test('misma letra: gana la última versión confirmada en la nube en ambas direcciones',()=>{
 const pc=clone(base),mobile=clone(base);pc.songs[0].lyrics='Cambio desde PC';mobile.songs[0].lyrics='Cambio desde móvil';
 assert.equal(merge(pc,mobile).doc.songs[0].lyrics,'Cambio desde móvil');assert.equal(merge(mobile,pc).doc.songs[0].lyrics,'Cambio desde PC');
 assert.equal(merge(pc,mobile).unresolved.length,0);assert.equal(pc.songs[0].lyrics,'Cambio desde PC');
});
test('campos compatibles y estilos ligados a la letra',()=>{
 const local=clone(base),remote=clone(base);local.songs[0].title='Título nuevo';remote.songs[0].tonality='C';assert.equal(merge(local,remote).doc.songs[0].title,'Título nuevo');assert.equal(merge(local,remote).doc.songs[0].tonality,'C');
 local.songs[0].lyricFormats=[{start:0,end:4,bold:true}];remote.songs[0].lyrics='Nueva letra';const result=merge(local,remote);assert.equal(result.doc.songs[0].lyrics,'Nueva letra');assert.equal(result.doc.songs[0].lyricFormats,undefined);assert.equal(result.conflicts.length,1);
});
test('borrado contra edición respeta la versión confirmada y limpia referencias',()=>{
 const local=clone(base),remote=clone(base);local.songs[0].lyrics='Pendiente';remote.songs=remote.songs.filter(song=>song.id!=='a');remote.sets[0].order=['b'];remote.order=['b'];const deleted=merge(local,remote).doc;assert.equal(deleted.songs.some(song=>song.id==='a'),false);assert.deepEqual(deleted.order,['b']);
 const changed=clone(base);changed.songs[0].lyrics='Confirmada';const missing=clone(base);missing.songs=[B];missing.sets[0].order=['b'];missing.order=['b'];assert.equal(merge(missing,changed).doc.songs.find(song=>song.id==='a').lyrics,'Confirmada');
});
test('canciones nuevas de cada dispositivo y listas diferentes se conservan',()=>{
 const local=clone(base),remote=clone(base);local.songs.push({id:'c',title:'Nueva local',artist:'',lyrics:'C'});remote.songs.push({id:'d',title:'Nueva nube',artist:'',lyrics:'D'});local.sets[0].name='Nombre local';remote.sets[1].order=['a','b'];
 const result=merge(local,remote);assert.equal(result.doc.songs.length,4);assert.equal(result.doc.sets[0].name,'Nombre local');assert.deepEqual(result.doc.sets[1].order,['a','b']);assert.equal(result.conflicts.length,0);
});
test('orden en conflicto usa nube pero conserva la selección de lista de este dispositivo',()=>{
 const local=clone(base),remote=clone(base);local.sets[0].order=['b','a'];remote.sets[0].order=['a'];local.order=['b','a'];remote.order=['a'];remote.activeSet='two';
 const result=merge(local,remote);assert.deepEqual(result.doc.sets[0].order,['a']);assert.equal(result.doc.activeSet,'one');assert.equal(sameLists(local,{...local,activeSet:'two'}),true);
});
test('cachés anteriores sin referencia eligen nube conservadoramente; datos iguales no son conflicto',()=>{
 const local=clone(base),remote=clone(base);local.songs[0].lyrics='Pendiente antigua';remote.songs[0].lyrics='Última confirmada';const result=merge(local,remote,null);assert.equal(result.doc.songs[0].lyrics,'Última confirmada');assert.equal(result.conflicts[0].reason,'legacy');
 assert.equal(merge(base,clone(base),null).conflicts.length,0);
});
test('recuperar agrega copias sin sobrescribir canciones, listas ni selección actuales',()=>{
 const current=clone(base),old=clone(base);current.songs[0].lyrics='Actual';old.songs[0].lyrics='Anterior';const original=clone(current),restored=recoverRepertoire(current,old);
 assert.deepEqual(current,original);assert.equal(restored.songs.find(song=>song.id==='a').lyrics,'Actual');const recovered=restored.songs.find(song=>song.id!=='a'&&song.lyrics==='Anterior');assert.ok(recovered.title.includes('recuperada'));assert.equal(restored.activeSet,'one');assert.equal(restored.sets.length,4);const recoveredList=restored.sets.find(set=>set.name.startsWith('Show uno (recuperada)'));assert.deepEqual(recoveredList.order,[recovered.id,'b']);assert.deepEqual(restored.sets.find(set=>set.id==='one').order,['a','b']);
});

test('guardar un editor anterior no sobrescribe canciones nuevas recibidas en paralelo',()=>{const previous={songs:clone(base.songs),order:clone(base.order)},current=clone(base),next=clone(previous);current.songs[0].lyrics='Nueva desde la nube';next.songs[1].lyrics='Edición visible en este dispositivo';const result=applyLibraryEdit(current,previous,next);assert.equal(result.songs[0].lyrics,'Nueva desde la nube');assert.equal(result.songs[1].lyrics,'Edición visible en este dispositivo');const ordered=applyLibraryEdit(current,previous,{...previous,order:['b','a']});assert.equal(ordered.songs[0].lyrics,'Nueva desde la nube');assert.deepEqual(ordered.order,['b','a']);});
