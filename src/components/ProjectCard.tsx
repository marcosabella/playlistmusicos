import type {Project} from '../storage';
import {useProjectBranding} from '../project-branding';
import {ProjectBrand} from './ProjectBranding';

export default function ProjectCard({project,user,busy,onOpen}:{project:Project;user:string;busy:boolean;onOpen:()=>void}){
 const appearance=useProjectBranding({user,project});
 const kind=project.kind==='band'?'BANDA':'SOLISTA',role=project.role==='owner'?'Propietario':project.role==='editor'?'Puede editar':'Solo consulta';
 return <article className="project-entry"><button className="project-card" aria-label={`${kind} ${project.name} ${role} →`} disabled={busy} onClick={onOpen}>
  <span>{project.kind==='band'?'BANDA':'SOLISTA'}</span>
  <h2><ProjectBrand name={project.name} display="logo" logoUrl={appearance.logoUrl} tone={appearance.tone}/></h2>
  <small>{project.role==='owner'?'Propietario':project.role==='editor'?'Puede editar':'Solo consulta'} →</small>
 </button></article>;
}
