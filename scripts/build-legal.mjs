import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {legalDocuments,legalConfig,supportMail} from '../src/legal-content.mjs';
const esc=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const css=await readFile(new URL('../src/legal.css',import.meta.url),'utf8');
await mkdir(new URL('../public/',import.meta.url),{recursive:true});
for(const [page,doc] of Object.entries(legalDocuments)){
 const sections=doc.sections.map(section=>'<section><h2>'+esc(section.title)+'</h2>'+(section.paragraphs||[]).map(p=>'<p>'+esc(p)+'</p>').join('')+(section.items?'<ul>'+section.items.map(p=>'<li>'+esc(p)+'</li>').join('')+'</ul>':'')+(section.links||[]).map(link=>'<p><a href="'+esc(link.url)+'" target="_blank" rel="noopener noreferrer">'+esc(link.label)+'</a></p>').join('')+'</section>').join('');
 const nav=Object.values(legalDocuments).map(d=>'<a href="./'+d.file+'"'+(d===doc?' aria-current="page"':'')+'>'+esc(d.title)+'</a>').join('');
 const html='<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="color-scheme" content="dark"><meta name="description" content="'+esc(doc.intro)+'"><title>'+esc(doc.title)+' | Playlist Músicos</title><style>body{margin:0}'+css+'</style></head><body class="legal-page"><header><a href="./">♫ Playlist Músicos</a></header><nav aria-label="Documentos de la aplicación">'+nav+'</nav><article class="legal-document"><h1>'+esc(doc.title)+'</h1><p class="legal-updated">Actualizado el '+esc(legalConfig.updated)+'</p><p class="legal-intro">'+esc(doc.intro)+'</p>'+sections+'<div class="legal-contact"><a href="'+esc(supportMail(page==='deletion'?'deletion':'support'))+'">'+(page==='deletion'?'Solicitar por correo':'Escribir a soporte')+'</a></div></article><footer>'+esc(legalConfig.responsible)+' · <a href="mailto:'+esc(legalConfig.supportEmail)+'">'+esc(legalConfig.supportEmail)+'</a></footer></body></html>';
 await writeFile(new URL('../public/'+doc.file,import.meta.url),html,'utf8');
}
console.log('Privacidad, eliminación y soporte generados; sin publicación.');
