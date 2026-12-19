import LegalLinks from './Legal';
import type {ReactNode} from 'react';
import googleLogo from './assets/google-g.png';
import './login.css';

function MusicMark(){return <svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M12 23V9l14-3v14M12 13l14-3" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/><ellipse cx="8" cy="24" rx="4.5" ry="3.5" fill="currentColor"/><ellipse cx="22" cy="21" rx="4.5" ry="3.5" fill="currentColor"/></svg>;}

export default function Login({busy,available,onSignIn,children}:{busy:boolean;available:boolean;onSignIn:()=>void;children:ReactNode}){
 return <main className="login-screen">
  <div className="login-layout">
   <section className="login-intro" aria-label="Playlist Músicos">
    <div className="login-brand"><span className="login-brand-mark"><MusicMark/></span><span>Playlist <b>Músicos</b></span></div>
    <div className="login-art" aria-hidden="true">
     <div className="login-record"><div className="login-record-center"><MusicMark/></div></div>
     <span className="login-art-label"><i/> TODO EMPIEZA CON UNA CANCIÓN</span>
     <div className="login-wave">{[18,32,48,28,60,78,44,66,94,54,36,72,50,30,58,80,40,24,46,20].map((height,i)=><i key={i} style={{height:height+'%'}}/>)}</div>
    </div>
    <div className="login-intro-copy"><p>TU MÚSICA, SIEMPRE CON VOS</p><h1>Tu música.<br/><span>Tu escenario.</span></h1></div>
   </section>
   <section className="login-panel" aria-labelledby="login-title">
    <div className="login-panel-content">
     <p className="login-eyebrow">BIENVENIDO A TU ESPACIO</p>
     <h2 id="login-title">Todo listo<br/>para tocar.</h2>
     <p className="login-subtitle">Iniciá sesión y que suene la música.</p>
     <button type="button" className="login-google-button" disabled={busy||!available} aria-busy={busy} onClick={onSignIn}>
      <img src={googleLogo} width="20" height="20" alt="" aria-hidden="true"/>
      <span>Iniciar sesión con Google</span>
      {busy&&<span className="login-spinner" aria-hidden="true"/>}
     </button>
     {!available&&<p className="login-unavailable" role="status">El ingreso no está disponible en este momento.</p>}
     <div className="login-notices">{children}</div>
    </div>
    <div className="login-legal"><LegalLinks compact/></div>
    <p className="login-signature"><span/> Playlist Músicos <span/></p>
   </section>
  </div>
 </main>;
}
