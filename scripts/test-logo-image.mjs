import assert from 'node:assert/strict';
import {prepareLogoPixels} from '../src/logo-image.mjs';
const width=60,height=40;
const canvas=color=>{const pixels=new Uint8ClampedArray(width*height*4);for(let i=0;i<pixels.length;i+=4)pixels.set(color,i);return pixels;};
const fill=(pixels,x0,y0,x1,y1,color)=>{for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)pixels.set(color,(y*width+x)*4);};
const pixel=(result,x,y)=>[...result.pixels.slice((y*width+x)*4,(y*width+x)*4+4)];

const wordmark=canvas([255,255,255,255]);fill(wordmark,15,10,45,30,[0,0,0,255]);fill(wordmark,22,16,38,24,[255,255,255,255]);
const clean=prepareLogoPixels(wordmark,width,height);
assert.equal(clean.hasWhiteBackground,true);assert.equal(clean.removeWhite,true);assert.equal(clean.tone,'dark');
assert.equal(pixel(clean,0,0)[3],0);assert.equal(pixel(clean,30,20)[3],0);assert.deepEqual(pixel(clean,17,12),[0,0,0,255]);
assert.ok(clean.bounds.width<width&&clean.bounds.height<height);assert.equal(wordmark[3],255);
const original=prepareLogoPixels(wordmark,width,height,false);assert.equal(original.removeWhite,false);assert.deepEqual(pixel(original,0,0),[255,255,255,255]);assert.equal(original.tone,'color');

const offWhite=canvas([238,237,235,255]);fill(offWhite,15,10,45,30,[0,0,0,255]);
const offWhiteClean=prepareLogoPixels(offWhite,width,height);assert.equal(offWhiteClean.removeWhite,true);assert.equal(pixel(offWhiteClean,0,0)[3],0);
const partialEdge=canvas([255,255,255,255]);fill(partialEdge,0,0,30,40,[200,30,45,255]);
assert.equal(prepareLogoPixels(partialEdge,width,height).hasWhiteBackground,false);
const forced=prepareLogoPixels(partialEdge,width,height,true);assert.equal(forced.removeWhite,true);assert.equal(pixel(forced,59,20)[3],0);assert.deepEqual(pixel(forced,5,20),[200,30,45,255]);

const colorful=canvas([255,255,255,255]);fill(colorful,10,8,50,32,[225,30,45,255]);fill(colorful,23,16,37,24,[255,255,255,255]);
const colored=prepareLogoPixels(colorful,width,height);assert.equal(colored.tone,'color');assert.deepEqual(pixel(colored,12,10),[225,30,45,255]);assert.deepEqual(pixel(colored,30,20),[255,255,255,255]);assert.equal(pixel(colored,0,0)[3],0);

const white=canvas([0,0,0,0]);fill(white,15,10,45,30,[255,255,255,255]);const transparentWhite=prepareLogoPixels(white,width,height);assert.equal(transparentWhite.hasWhiteBackground,false);assert.equal(transparentWhite.tone,'light');assert.deepEqual(pixel(transparentWhite,20,15),[255,255,255,255]);
const opaque=canvas([30,80,170,255]);fill(opaque,15,10,45,30,[255,255,255,255]);const ownBackground=prepareLogoPixels(opaque,width,height);assert.equal(ownBackground.hasWhiteBackground,false);assert.deepEqual(ownBackground.pixels,opaque);assert.equal(ownBackground.tone,'color');
assert.throws(()=>prepareLogoPixels(canvas([255,255,255,255]),width,height),/logo visible/);
assert.throws(()=>prepareLogoPixels(canvas([0,0,0,0]),width,height),/logo visible/);
console.log('OK: white canvas and letter holes become transparent; source unchanged; colored details and enclosed white artwork survive; transparent white logos and opaque colored backgrounds stay intact; empty images rejected.');
