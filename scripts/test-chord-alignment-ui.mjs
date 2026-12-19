import assert from 'node:assert/strict';
import {writeFile,rm,mkdir} from 'node:fs/promises';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const fixture='.tmp-chord-alignment.html';
let server,browser;
try {
 await writeFile(fixture,`<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div><script type="module">
 import React from 'react';
 import {createRoot} from 'react-dom/client';
 import ChordLyrics from '/src/components/ChordLyrics.tsx';
 import '/src/styles.css';
 createRoot(document.getElementById('root')).render(React.createElement('div',{className:'chord-preview'},React.createElement(ChordLyrics,{lyrics:'Un [C]mismo ca[G]ntar sin [Am]desnivel',formats:[{start:0,end:100,bold:true}]})));
 </script></body></html>`);
 server=await createServer({server:{host:'127.0.0.1',port:4317,strictPort:true}});
 await server.listen();
 browser=await chromium.launch({channel:'chrome',headless:true});
 const page=await browser.newPage();
 await page.goto('http://127.0.0.1:4317/'+fixture);
 await page.locator('.chord-unit').first().waitFor();
 const tops=()=>page.evaluate(()=>{
  const result=[];
  const walker=document.createTreeWalker(document.querySelector('.chord-line'),NodeFilter.SHOW_TEXT);
  while(walker.nextNode()) {
   const node=walker.currentNode;
   if(node.parentElement.closest('.chord-name'))continue;
   for(let i=0;i<node.length;i++)if(node.textContent[i].trim()) {
    const range=document.createRange();range.setStart(node,i);range.setEnd(node,i+1);
    result.push(range.getBoundingClientRect().top);
   }
  }
  return result;
 });
 // Confirm that this fixture detects the original bottom-aligned flex layout.
 await page.locator('.chord-preview').evaluate(el=>{el.style.fontSize='44px';el.style.lineHeight='2';el.style.width='1200px';el.style.maxWidth='none';});
 const oldStyle=await page.addStyleTag({content:'.chord-unit{display:inline-flex;flex-direction:column;vertical-align:bottom;line-height:1.5}'});
 const before=await tops();
 assert.ok(Math.max(...before)-Math.min(...before)>1,'La prueba debe detectar el desnivel original');
 await oldStyle.evaluate(el=>el.remove());
 let checks=0;
 for(const width of [360,1280])for(const fontSize of [20,32,44])for(const lineHeight of [1.2,1.6,2]) {
  await page.setViewportSize({width,height:900});
  // Keep the reference sentence on one row; then exercise natural wrapping separately.
  await page.locator('.chord-preview').evaluate((el,{fontSize,lineHeight})=>{
   Object.assign(el.style,{fontSize:fontSize+'px',lineHeight:String(lineHeight),width:'1200px',maxWidth:'none'});
  },{fontSize,lineHeight});
  const after=await tops();
  assert.ok(Math.max(...after)-Math.min(...after)<1,`Letra desalineada: ${width}px, fuente ${fontSize}, interlineado ${lineHeight}`);
  await page.locator('.chord-preview').evaluate(el=>{el.style.width='auto';el.style.maxWidth='100%';});
  assert.ok(await page.locator('.chord-name').evaluateAll(els=>els.every(el=>el.getBoundingClientRect().bottom<=el.nextElementSibling.getBoundingClientRect().top+1)),'Los acordes deben quedar encima de la letra');
  checks++;
 }
 await mkdir('test-results/chord-alignment',{recursive:true});
 await page.screenshot({path:'test-results/chord-alignment/desktop.png',fullPage:true});
 await page.setViewportSize({width:360,height:800});
 await page.screenshot({path:'test-results/chord-alignment/mobile.png',fullPage:true});
 console.log(`${checks} combinaciones aprobadas; el caso reproduce y detecta el error anterior.`);
} finally {
 await browser?.close();
 await server?.close();
 await rm(fixture,{force:true});
}
