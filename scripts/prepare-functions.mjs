import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
const folder='supabase/functions/_shared';await mkdir(folder,{recursive:true});
for(const file of ['billing.config.json','official-rate.mjs'])await copyFile(file,folder+'/'+file);
for(const file of ['chords.mjs','tonality.mjs','lyrics.mjs'])await copyFile('src/'+file,folder+'/'+file);
await writeFile(folder+'/subscription-plans.mjs',(await readFile('src/subscription-plans.mjs','utf8')).replace("'../billing.config.json'","'./billing.config.json'"));
await writeFile(folder+'/billing-domain.mjs',(await readFile('src/billing-domain.mjs','utf8')).replace("'../billing.config.json'","'./billing.config.json'"));
console.log('Funciones Supabase preparadas desde las fuentes del proyecto. Sin despliegue.');
