import {useEffect,useId,useRef,useState} from 'react';
import type {Project} from '../storage';
import Glyph from './Glyph';

type Props={identity:string;local:boolean;projects:Project[];active:Project|null;page:'projects'|'home'|'manage'|'create'|'plans'|'account'|'settings';busy:boolean;onProjects:()=>void;onSubscriptions:()=>void;onSettings:()=>void;onAccount:()=>void;onLogout:()=>void;onSwitch:(project:Project)=>void};
export default function ProjectNavigation({identity,local,projects,active,page,busy,onProjects,onSubscriptions,onSettings,onAccount,onLogout,onSwitch}:Props){
 const [expanded,setExpanded]=useState(true),[mobileOpen,setMobileOpen]=useState(false),[bandsOpen,setBandsOpen]=useState(true);
 const [desktop,setDesktop]=useState(()=>matchMedia('(min-width:1024px)').matches);
 const id=useId(),bandsId=useId(),root=useRef<HTMLDivElement>(null),mobileTrigger=useRef<HTMLButtonElement>(null),desktopTrigger=useRef<HTMLButtonElement>(null);
 const open=desktop?expanded:mobileOpen;
 const label='Menú de proyectos: '+(active?.name||'Mis proyectos');
 function close(){if(desktop)setExpanded(false);else setMobileOpen(false);(desktop?desktopTrigger:mobileTrigger).current?.focus();}
 function choose(action:()=>void){if(!desktop){setMobileOpen(false);mobileTrigger.current?.focus();}action();}
 useEffect(()=>{
  const media=matchMedia('(min-width:1024px)');
  const resize=()=>{setDesktop(media.matches);if(media.matches)setMobileOpen(false);};
  media.addEventListener('change',resize);return()=>media.removeEventListener('change',resize);
 },[]);
 useEffect(()=>{setBandsOpen(true);},[active?.id]);
 useEffect(()=>{
  if(!open)return;
  const outside=(event:PointerEvent)=>{if(!desktop&&!root.current?.contains(event.target as Node))setMobileOpen(false);};
  const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'&&!document.querySelector('.app.stage.immersive')){event.preventDefault();event.stopImmediatePropagation();close();}};
  const focus=(event:FocusEvent)=>{if(!desktop&&!root.current?.contains(event.target as Node))setMobileOpen(false);};
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape,true);document.addEventListener('focusin',focus);
  return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape,true);document.removeEventListener('focusin',focus);};
 },[open,desktop]);
 function link(name:string,icon:string,current:boolean,action:()=>void){return <button className="sidebar-link" aria-label={name} title={!expanded?name:undefined} aria-current={current?'page':undefined} disabled={busy} onClick={()=>choose(action)}><Glyph name={icon}/><span>{name}</span></button>;}
 return <div className={'project-navigation'+(expanded?' is-expanded':'')+(mobileOpen?' is-mobile-open':'')} ref={root}>
  <div className="mobile-navigation-header"><button ref={mobileTrigger} className={'project-navigation-toggle'+(mobileOpen?' screen-back':'')} aria-label={label} aria-expanded={mobileOpen} aria-controls={id} disabled={busy} onClick={()=>setMobileOpen(!mobileOpen)}><Glyph name={mobileOpen?'close':'menu'}/></button><strong>Playlist Músicos</strong></div>
  {active&&<strong className="navigation-project-name">Playlist Músicos</strong>}
  {mobileOpen&&<button className="project-navigation-backdrop" aria-label="Cerrar navegación lateral" onClick={close} tabIndex={-1}/>}
  <aside id={id} className="project-navigation-panel" aria-label="Menú principal">
   <div className="sidebar-heading">
    <div className="sidebar-brand"><span className="sidebar-brand-mark"><Glyph name="user"/></span><strong className="sidebar-user-name">{identity}</strong></div>
    <button ref={desktopTrigger} className="sidebar-collapse" aria-label={label} title={expanded?'Contraer barra lateral':'Expandir barra lateral'} aria-expanded={expanded} aria-controls={id} disabled={busy} onClick={()=>setExpanded(!expanded)}><Glyph name={expanded?'prev':'next'}/></button>
    <div className="sidebar-user-heading"><p>{local?'Tus proyectos en este dispositivo.':'Tu cuenta y tus proyectos musicales.'}</p></div>
   </div>
   <nav className="sidebar-links" aria-label="Navegación de proyectos">
    {link('Mis proyectos','music',page==='projects'||page==='create',onProjects)}
    {link('Suscripciones','card',page==='plans',onSubscriptions)}
    {link('Mi cuenta','user',page==='account',onAccount)}
    {link('Ajustes','settings',page==='settings',onSettings)}
    <div className="sidebar-project-group">
     <button className="sidebar-link sidebar-group-toggle" aria-label="Cambiar de proyecto" title={!expanded?'Cambiar de proyecto':undefined} aria-expanded={(!desktop||expanded)&&bandsOpen} aria-controls={bandsId} disabled={busy} onClick={()=>{if(desktop&&!expanded){setExpanded(true);setBandsOpen(true);}else setBandsOpen(!bandsOpen);}}><Glyph name="group"/><span>Cambiar de proyecto</span><span className={'sidebar-chevron'+(bandsOpen?' rotated':'')}><Glyph name="down"/></span></button>
     <div id={bandsId} className="sidebar-project-children" hidden={!bandsOpen||(desktop&&!expanded)}>
      {projects.length?projects.map(project=><button key={project.id} className="sidebar-link" aria-label={project.name} aria-current={active?.id===project.id?'true':undefined} disabled={busy} onClick={()=>choose(()=>onSwitch(project))}><Glyph name={project.kind==='band'?'group':'music'}/><span>{project.name}<small>{project.kind==='band'?'Banda':'Solista'}</small></span></button>):<p>Todavía no tenés proyectos.</p>}
     </div>
    </div>
   </nav>
   <div className="sidebar-footer"><button className="sidebar-link sidebar-logout" aria-label={local?'Salir':'Cerrar sesión'} title={!expanded?(local?'Salir':'Cerrar sesión'):undefined} disabled={busy} onClick={()=>choose(onLogout)}><Glyph name="exit"/><span>{local?'Salir':'Cerrar sesión'}</span></button></div>
  </aside>
 </div>;
}
