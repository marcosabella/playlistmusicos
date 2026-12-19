// Only a uniform white canvas is removed. Colored artwork keeps its colors.
export function prepareLogoPixels(input,width,height,removeWhite){
 const pixels=new Uint8ClampedArray(input),count=width*height;
 if(!width||!height||pixels.length!==count*4)throw Error('No se pudo preparar la imagen.');
 const white=i=>pixels[i*4+3]>16&&Math.min(pixels[i*4],pixels[i*4+1],pixels[i*4+2])>=232&&Math.max(pixels[i*4],pixels[i*4+1],pixels[i*4+2])-Math.min(pixels[i*4],pixels[i*4+1],pixels[i*4+2])<=22;
 let edge=0,whiteEdge=0;
 const check=i=>{edge++;if(white(i))whiteEdge++;};
 for(let x=0;x<width;x++){check(x);check((height-1)*width+x);}
 for(let y=0;y<height;y++){check(y*width);check(y*width+width-1);}
 const hasWhiteBackground=whiteEdge/edge>=.75,clean=removeWhite??hasWhiteBackground;
 if(clean){
  let ink=0,neutral=0,dark=0;
  for(let i=0;i<count;i++){const offset=i*4,lo=Math.min(pixels[offset],pixels[offset+1],pixels[offset+2]),hi=Math.max(pixels[offset],pixels[offset+1],pixels[offset+2]);if(pixels[offset+3]>32&&lo<224){ink++;if(hi-lo<16)neutral++;if(hi<160)dark++;}}
  const flatMonochrome=ink>0&&neutral/ink>=.98&&dark/ink>=.8;
  const seen=new Uint8Array(count),queue=new Int32Array(count);let head=0,tail=0;
  const add=i=>{if(i<0||i>=count||seen[i])return;seen[i]=1;const offset=i*4,lo=Math.min(pixels[offset],pixels[offset+1],pixels[offset+2]),hi=Math.max(pixels[offset],pixels[offset+1],pixels[offset+2]);if(pixels[offset+3]<16||lo>=224&&hi-lo<=22)queue[tail++]=i;};
  for(let x=0;x<width;x++){add(x);add((height-1)*width+x);}
  for(let y=0;y<height;y++){add(y*width);add(y*width+width-1);}
  while(head<tail){const i=queue[head++];pixels[i*4+3]=0;if(i%width)add(i-1);if(i%width<width-1)add(i+1);add(i-width);add(i+width);}
  if(flatMonochrome){
   // A monochrome wordmark uses white as negative space, including letter holes.
   // Convert its gray antialiasing into alpha, avoiding white fringes in dark mode.
   for(let i=0;i<count;i++){const offset=i*4;if(!pixels[offset+3])continue;const shade=(pixels[offset]+pixels[offset+1]+pixels[offset+2])/3;pixels[offset+3]=Math.round(pixels[offset+3]*(1-shade/255));pixels[offset]=pixels[offset+1]=pixels[offset+2]=0;}
  }
 }
 let x0=width,y0=height,x1=-1,y1=-1,transparent=0,weight=0,color=0,dark=0,light=0;
 for(let i=0;i<count;i++){
  const offset=i*4,alpha=pixels[offset+3];if(alpha<250)transparent++;if(alpha<=4)continue;
  const x=i%width,y=Math.floor(i/width);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
  const lo=Math.min(pixels[offset],pixels[offset+1],pixels[offset+2]),hi=Math.max(pixels[offset],pixels[offset+1],pixels[offset+2]);weight+=alpha;
  if(hi-lo>20)color+=alpha;else{if(hi<160)dark+=alpha;if(lo>195)light+=alpha;}
 }
 if(!weight)throw Error('La imagen no contiene un logo visible. Elegí otro archivo.');
 let tone='color';if(transparent/count>.02&&color/weight<.02){if(dark/weight>.85)tone='dark';else if(light/weight>.85)tone='light';}
 const pad=Math.max(2,Math.min(8,Math.round(Math.min(width,height)*.02)));
 const trim=clean||transparent/count>.02;
 const left=trim?Math.max(0,x0-pad):0,top=trim?Math.max(0,y0-pad):0,right=trim?Math.min(width-1,x1+pad):width-1,bottom=trim?Math.min(height-1,y1+pad):height-1;
 return {pixels,hasWhiteBackground,removeWhite:clean,tone,bounds:{x:left,y:top,width:right-left+1,height:bottom-top+1}};
}
