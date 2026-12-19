import ProjectCard from './components/ProjectCard';
import AppSettings from './components/AppSettings';
import InstallationSettings from './components/InstallationSettings';
import {useAppPreferences} from './app-preferences';
import {useInstallation} from './useInstallation';
import AccountSettings from './components/AccountSettings';
import Login from './Login';
import DeleteProjectDialog from './DeleteProjectDialog';
import {createId} from './id.mjs';
import Glyph from './components/Glyph';
import ProjectNavigation from './components/ProjectNavigation';
import { useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import App from './App';
import { cloud, googleLogin, rpc } from './cloud';
import { record, openProject, clearContext, getContext, syncDocument, deleteProject } from './storage';
import type { Project } from './storage';
import { canEdit } from './workspace-domain.mjs';
import Manager, { Plans, SharedList } from './ProjectManager';
export default function Portal(){
 useAppPreferences();const installation=useInstallation();
 const [session,setSession]=useState<Session|null>(null),[ready,setReady]=useState(!cloud),[local,setLocal]=useState(false),[projects,setProjects]=useState<Project[]>([]),[active,setActive]=useState<Project|null>(null),[version,setVersion]=useState(0),[manager,setManager]=useState(false),[status,setStatus]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[name,setName]=useState(''),[kind,setKind]=useState<'solo'|'band'>('band'),[profile,setProfile]=useState(''),[spaceUser,setSpaceUser]=useState('');
 const [deleteTarget,setDeleteTarget]=useState<Project|null>(null);
 const [lastProject,setLastProject]=useState<Project|null>(null);
 const [projectOption,setProjectOption]=useState<'create'|'plans'|'account'|'settings'|null>(null);
 useEffect(()=>{window.scrollTo(0,0);if(projectOption)document.querySelector<HTMLElement>('.project-option-title')?.focus({preventScroll:true});},[projectOption]);
 const shareToken=new URLSearchParams(location.search).get('share');
 const user=local?'local':session?.user.id||'';
 const userRef=useRef(user);userRef.current=user;
 function googleName(){const metadata=session?.user.user_metadata||{};const value=[metadata.full_name,metadata.name,session?.user.email?.split('@')[0],'Músico'].find(value=>typeof value==='string'&&value.trim());return (value as string).trim().slice(0,100);}
 async function run(work:()=>Promise<unknown>){if(busy)return;setBusy(true);setError('');try{await work();}catch(e){setError(e instanceof Error?e.message:'No se pudo completar la operación.');}finally{setBusy(false);}}
 useEffect(()=>{const deleted=(event:Event)=>{clearContext();setActive(null);setProjects([]);setSession(null);setLocal(false);setSpaceUser('');setStatus((event as CustomEvent<string>).detail);setError('');};window.addEventListener('musicos-account-deleted',deleted);return()=>window.removeEventListener('musicos-account-deleted',deleted);},[]);
 useEffect(()=>{const handler=(event:Event)=>setError((event as CustomEvent<string>).detail);window.addEventListener('musicos-auth-error',handler);return()=>window.removeEventListener('musicos-auth-error',handler);},[]);
 useEffect(()=>{if(!cloud)return;let alive=true;cloud.auth.getSession().then(({data,error})=>{if(!alive)return;if(error)setError(error.message);setSession(data.session);setReady(true);});const {data}=cloud.auth.onAuthStateChange((_event,next)=>{if(!alive)return;setSession(previous=>{if(previous?.user.id!==next?.user.id){clearContext();setActive(null);setProjects([]);setSpaceUser('');}return next;});setReady(true);});return()=>{alive=false;data.subscription.unsubscribe();};},[]);
 async function loadProjects(){
  if(!user)return;if(local){const list=await record<Project[]>('playlist-musicos:local:projects')||[];if(userRef.current!==user)return;setProjects(list);setSpaceUser(user);return;}if(!cloud)return;
  await rpc('claim_band_memberships');if(userRef.current!==user)return;
  const {data:p,error:pError}=await cloud.from('profiles').select('display_name').eq('user_id',user).maybeSingle();if(pError)throw pError;if(userRef.current!==user)return;
  let displayName=p?.display_name?.trim();
  if(!displayName){displayName=googleName();const {error}=await cloud.from('profiles').upsert({user_id:user,display_name:displayName});if(error)throw error;if(userRef.current!==user)return;}
  setProfile(displayName);await record('playlist-musicos:'+user+':profile',displayName);
  const {data,error}=await cloud.from('members').select('role,projects(id,name,kind)').eq('user_id',user);if(error)throw error;if(userRef.current!==user)return;
  const next=(data||[]).map((m:any)=>({...m.projects,role:m.role}));setProjects(next);await record('playlist-musicos:'+user+':projects',next);if(userRef.current===user)setSpaceUser(user);
 }
 useEffect(()=>{
  clearContext();setActive(null);setLastProject(null);setProjectOption(null);setManager(false);if(!user)return;let alive=true;
  void loadProjects().catch(async e=>{
   if(!alive||userRef.current!==user)return;
   if(navigator.onLine){setError(e.message);return;}
   try{
    const [cached,cachedProfile]=await Promise.all([record<Project[]>('playlist-musicos:'+user+':projects'),record<string>('playlist-musicos:'+user+':profile')]);
    if(!alive||userRef.current!==user)return;
    setProjects(cached||[]);setProfile(cachedProfile||googleName());setSpaceUser(user);setStatus('Sin conexión · proyectos guardados en este dispositivo');
   }catch{if(alive&&userRef.current===user)setError('No se pudieron abrir los datos guardados en este dispositivo.');}
  });return()=>{alive=false;};
 },[user]);
 useEffect(()=>{if(!user||local||active)return;let alive=true;const refresh=()=>{if(navigator.onLine&&document.visibilityState==='visible')void loadProjects().catch(e=>{if(alive)setError(e.message);});};window.addEventListener('focus',refresh);window.addEventListener('online',refresh);return()=>{alive=false;window.removeEventListener('focus',refresh);window.removeEventListener('online',refresh);};},[user,active?.id]);
 useEffect(()=>{if(!active)return;let alive=true,retrying=false;const retry=()=>{if(!alive||retrying||document.visibilityState!=='visible')return;retrying=true;void(async()=>{
  if(!alive)return;
  if(user!=='local'&&cloud&&navigator.onLine){const {data:role,error}=await cloud.rpc('project_role',{p_project:active.id});if(!alive)return;if(error)throw Error(error.message);if(!role){clearContext();setActive(null);setLastProject(null);setManager(false);setProjects(ps=>ps.filter(p=>p.id!==active.id));setStatus('El acceso a esta banda está pausado o fue eliminado por su responsable.');return;}const ctx=getContext();if(ctx.project.role!==role){ctx.project={...ctx.project,role};setActive(p=>p?.id===active.id?{...p,role}:p);}if(role==='viewer'&&ctx.cache.dirty)setStatus('Tu acceso ahora es de consulta. Se conserva tu copia local pendiente.');}
  if(alive)await syncDocument({pull:true});
 })().catch(e=>{if(alive)setStatus(e.message);}).finally(()=>{retrying=false;});};window.addEventListener('online',retry);window.addEventListener('focus',retry);document.addEventListener('visibilitychange',retry);return()=>{alive=false;window.removeEventListener('online',retry);window.removeEventListener('focus',retry);document.removeEventListener('visibilitychange',retry);};},[active?.id,user]);
 async function enter(project:Project){await openProject(user,project,()=>setVersion(v=>v+1),setStatus);setActive(project);setLastProject(project);setManager(false);setVersion(v=>v+1);}
 async function createProject(){const title=name.trim();if(!title)return;let next:Project;if(local){next={id:createId(),name:title,kind,role:'owner'};const list=[...projects,next];await record('playlist-musicos:local:projects',list);setProjects(list);}else{const id=await rpc('create_project',{p_name:title,p_kind:kind});next={id,name:title,kind,role:'owner'};await loadProjects();}setName('');setProjectOption(null);await enter(next);}
 async function confirmDeleteProject(){if(!deleteTarget)return;const target=deleteTarget;const warning=await deleteProject(target,user);if(active?.id===target.id){setActive(null);setManager(false);}if(lastProject?.id===target.id)setLastProject(null);setProjects(ps=>ps.filter(p=>p.id!==target.id));setDeleteTarget(null);setStatus(warning||(target.kind==='band'?'Banda eliminada.':'Proyecto solista eliminado.'));}
 async function logout(){setDeleteTarget(null);setLastProject(null);clearContext();setActive(null);setProjects([]);setLocal(false);if(cloud&&!local){const {error}=await cloud.auth.signOut({scope:'local'});if(error)throw error;}setSession(null);setStatus('');setSpaceUser('');}
 async function showProjects(){if(active)await syncDocument();setProjectOption(null);setActive(null);clearContext();setManager(false);await loadProjects();window.scrollTo(0,0);}
 async function showOption(option:'plans'|'account'|'settings'){if(active)await syncDocument();setProjectOption(option);}
 async function switchProject(project:Project){if(active)await syncDocument();await enter(project);setProjectOption(null);window.scrollTo(0,0);}
 if(shareToken)return <SharedList token={shareToken}/>;
 if(!ready)return <div className="portal-card">Preparando tu sesión…</div>;
 const message=<>{error&&<p className="portal-error" role="alert">{error}</p>}{status&&<p className="portal-status" role="status">{status}</p>}</>;
 if(!user)return <Login busy={busy} available={!!cloud} onSignIn={()=>void run(googleLogin)}>{message}</Login>;
 if(spaceUser!==user)return <main className="portal-start"><section className="portal-card" aria-label="Preparando tu espacio"><p role="status">{error?'No se pudo cargar tu espacio musical.':'Preparando tu espacio musical…'}</p>{message}{error&&<><button className="primary" disabled={busy} onClick={()=>void run(loadProjects)}>Volver a intentar</button><button disabled={busy} onClick={()=>void run(logout)}>Cerrar sesión</button></>}</section></main>;
 const doc=active?getContext().cache.doc:null;
 const identity=local?'Este dispositivo':profile||session?.user.email||'Mi cuenta';
 return <><header className={'session-actions has-project-navigation'+(active?' project-toolbar':'')}><ProjectNavigation page={projectOption||(active?(manager?'manage':'home'):'projects')} identity={identity} local={local} projects={projects} active={active} busy={busy} onProjects={()=>void run(showProjects)} onSubscriptions={()=>void run(()=>showOption('plans'))} onSettings={()=>void run(()=>showOption('settings'))} onAccount={()=>void run(()=>showOption('account'))} onLogout={()=>void run(logout)} onSwitch={project=>void run(()=>switchProject(project))}/>{active&&<><span className="toolbar-show" title={doc?.sets.find(s=>s.id===doc.activeSet)?.name}>{doc?.sets.find(s=>s.id===doc.activeSet)?.name}</span></>}</header><div className="account-notices">{message}</div>
 {!active||projectOption?<main className="portal-container">{projectOption?<><header className="project-option-header"><button className="screen-back" disabled={busy} onClick={()=>setProjectOption(null)}>&larr; {active?'Volver al proyecto':'Volver a Mis proyectos'}</button><h1 tabIndex={-1} className="project-option-title">{projectOption==='create'?'Crear proyecto musical':projectOption==='plans'?'Suscripciones':projectOption==='settings'?'Ajustes':'Mi cuenta'}</h1></header>{projectOption==='create'&&<form className="portal-card" onSubmit={e=>{e.preventDefault();void run(createProject);}}><h2>Crear proyecto musical</h2><label className="field">Nombre de la banda o solista<input required maxLength={100} value={name} onChange={e=>setName(e.target.value)} placeholder="Tu próximo proyecto"/></label><label className="field">Tipo<select value={kind} onChange={e=>setKind(e.target.value as 'solo'|'band')}><option value="band">Banda</option><option value="solo">Solista</option></select></label><button className="primary" disabled={busy||!name.trim()}>Crear espacio vacío</button></form>}{projectOption==='plans'&&<Plans account={user} project={active||undefined}/>}{projectOption==='settings'&&<><AppSettings/><InstallationSettings installation={installation}/></>}{projectOption==='account'&&<AccountSettings userId={user} name={profile} email={session?.user.email||''} local={local} onSaved={value=>{if(userRef.current!==user)return;setProfile(value);void record('playlist-musicos:'+user+':profile',value).catch(()=>{});}}/>}</>:<>{lastProject&&<button className="screen-back projects-back" disabled={busy} onClick={()=>void run(()=>enter(projects.find(p=>p.id===lastProject.id)||lastProject))}>&larr; Volver al inicio</button>}<div className="portal-eyebrow">TU ESPACIO MUSICAL</div><h1>Mis proyectos</h1><p>Un repertorio separado para cada banda o proyecto solista.</p><div className="project-grid">{projects.map(p=><ProjectCard key={user+':'+p.id} project={p} user={user} busy={busy} onOpen={()=>void run(()=>enter(p))}/>)}</div><nav className="action-board project-options" aria-label="Opciones de mis proyectos"><button className="board-tile" onClick={()=>setProjectOption('create')}><Glyph name="music"/><strong>Crear proyecto musical</strong><small>Agregar una banda o proyecto solista</small></button></nav></>}</main>:<>{manager?<Manager project={active} local={local} busy={busy} run={run} status={setStatus} onOpen={()=>setManager(false)} onDelete={()=>setDeleteTarget(active)} onRename={title=>{setActive({...active,name:title});setProjects(ps=>ps.map(p=>p.id===active.id?{...p,name:title}:p));}}/>:doc?<><App projectName={active.name} projectKind={active.kind} key={active.id+':'+doc.activeSet} readOnly={!canEdit(active.role)} revision={version} onManageProject={()=>setManager(true)}/></>:null}</>}{deleteTarget&&<DeleteProjectDialog key={deleteTarget.id} project={deleteTarget} local={local} busy={busy} onCancel={()=>setDeleteTarget(null)} onDelete={()=>void run(confirmDeleteProject)}/>}</>;
}
