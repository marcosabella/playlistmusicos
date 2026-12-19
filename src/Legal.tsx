import {useState} from 'react';
import Modal from './components/Modal';
import {legalDocuments,legalConfig,supportMail} from './legal-content.mjs';
import {openExternal} from './mobile';
import './legal.css';
type Page=keyof typeof legalDocuments;
export function LegalDocument({page}:{page:Page}){
 const doc=legalDocuments[page], [status,setStatus]=useState('');
 return <article className="legal-document"><p className="legal-updated">Playlist Músicos · Actualizado el {legalConfig.updated}</p><p>{doc.intro}</p>{doc.sections.map(section=><section key={section.title}><h3>{section.title}</h3>{'paragraphs' in section&&section.paragraphs?.map(text=><p key={text}>{text}</p>)}{'items' in section&&<ul>{section.items?.map(text=><li key={text}>{text}</li>)}</ul>}{'links' in section&&section.links?.map(link=><p key={link.url}><a href={link.url} target="_blank" rel="noopener noreferrer" onClick={event=>{event.preventDefault();void openExternal(link.url).catch(()=>setStatus('No se pudo abrir el enlace.'));}}>{link.label} ↗</a></p>)}</section>)}<div className="legal-contact"><a href={supportMail(page==='deletion'?'deletion':'support')}>{page==='deletion'?'Solicitar por correo':'Escribir a soporte'}</a><button type="button" onClick={()=>void navigator.clipboard.writeText(legalConfig.supportEmail).then(()=>setStatus('Correo copiado.')).catch(()=>setStatus('Copiá este correo: '+legalConfig.supportEmail))}>Copiar correo</button></div>{status&&<p role="status">{status}</p>}</article>;
}
export default function LegalLinks({compact=false}:{compact?:boolean}){
 const [page,setPage]=useState<Page|null>(null);
 return <><nav className={'legal-links'+(compact?' compact':'')} aria-label="Privacidad y soporte"><button type="button" onClick={()=>setPage('privacy')}>Privacidad</button><button type="button" onClick={()=>setPage('deletion')}>Eliminar cuenta</button><button type="button" onClick={()=>setPage('support')}>Soporte</button></nav>{page&&<Modal title={legalDocuments[page].title} onClose={()=>setPage(null)}><LegalDocument page={page}/></Modal>}</>;
}
