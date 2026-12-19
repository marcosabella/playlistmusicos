import {useState} from 'react';
import {exportJson} from '../mobile';
import {readLibrary,writeLibrary} from '../storage';
import {libraryCopy} from '../library-copy.mjs';

export default function RepertoireTransfers({readOnly,busy,run,status}:{readOnly:boolean;busy:boolean;run:(work:()=>Promise<unknown>)=>Promise<void>;status:(message:string)=>void}){
 const [exportFormatting,setExportFormatting]=useState(true),[importFormatting,setImportFormatting]=useState(true);
 return <section className="repertoire-transfers"><h3>Copias del repertorio</h3>
  <label className="check-setting"><input type="checkbox" checked={exportFormatting} onChange={event=>setExportFormatting(event.target.checked)}/><span>Exportar con formato de texto<small>Incluye colores, negrita, cursiva y subrayado.</small></span></label>
  <label className="check-setting"><input type="checkbox" checked={importFormatting} onChange={event=>setImportFormatting(event.target.checked)}/><span>Importar con formato de texto<small>Desactivá para importar las letras sin estilos.</small></span></label>
  <p className="hint">Elegí las opciones antes de exportar o seleccionar el archivo a importar.</p>
  <div className="settings-tools"><button disabled={busy} onClick={()=>void run(async()=>{await exportJson(libraryCopy(await readLibrary(),exportFormatting),'repertorio.json');})}>Exportar copia</button>{!readOnly&&<label className="file-button">Importar copia<input disabled={busy} type="file" accept="application/json,.json" onChange={event=>{const file=event.target.files?.[0];event.target.value='';if(!file)return;const include=importFormatting;void run(async()=>{if(file.size>10000000)throw Error('El archivo supera 10 MB.');const previous=await readLibrary();const next=libraryCopy(JSON.parse(await file.text()),include);await writeLibrary(next,previous);status(include?'Repertorio importado.':'Repertorio importado sin formato de texto.');});}}/></label>}</div>
  <p className="hint">Importar reemplaza la biblioteca y el orden del show. Exportá una copia antes de hacerlo.</p>
 </section>;
}
