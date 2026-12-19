import {useEffect,useState} from 'react';
import {cloud} from '../cloud';
import AccountPrivacy from '../AccountPrivacy';

export default function AccountSettings({userId,name,email,local,onSaved}:{userId:string;name:string;email:string;local:boolean;onSaved:(name:string)=>void}){
 const [draft,setDraft]=useState(name),[saving,setSaving]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
 useEffect(()=>{setDraft(name);},[name]);
 async function save(event:React.FormEvent){
  event.preventDefault();const next=draft.trim();if(saving||!cloud||local||!next||next.length>100)return;
  if(!navigator.onLine){setMessage('');setError('Conectate a Internet para guardar el nombre.');return;}
  setSaving(true);setMessage('');setError('');
  try{
   const result=await cloud.from('profiles').update({display_name:next}).eq('user_id',userId).select('display_name').single();
   if(result.error||result.data?.display_name!==next)throw Error();
   onSaved(next);setDraft(next);setMessage('Nombre actualizado.');
  }catch{setError('No se pudo guardar el nombre. Revisá tu conexión y volvé a intentar.');}
  finally{setSaving(false);}
 }
 return <section className="account-settings"><h2>Datos de mi cuenta</h2>{local?<p className="muted">Para editar los datos de tu cuenta, ingresá con Google.</p>:<form onSubmit={event=>void save(event)}>
  <label className="field">Nombre para mostrar<input value={draft} onChange={event=>{setDraft(event.target.value);setMessage('');setError('');}} required maxLength={100} autoComplete="nickname" disabled={saving}/></label>
  <p className="hint">Este nombre aparece en el menú de Playlist Músicos.</p>
  <dl className="account-email"><dt>Correo de Google</dt><dd>{email||'Sin correo disponible'}</dd></dl>
  <p className="hint">El correo corresponde a la cuenta de Google con la que ingresaste.</p>
  <button className="primary" disabled={saving||!draft.trim()||draft.trim()===name.trim()}>{saving?'Guardando…':'Guardar nombre'}</button>
  {message&&<p role="status" className="portal-status">{message}</p>}{error&&<p role="alert" className="portal-error">{error}</p>}
 </form>}<AccountPrivacy local={local}/></section>;
}
