import {useState} from 'react';
import {cloud} from './cloud';
import LegalLinks from './Legal';
import AccountDeletion from './AccountDeletion';
export default function AccountPrivacy({local}:{local:boolean}){
 const [deleting,setDeleting]=useState(false);
 return <section className="account-privacy"><h3>Privacidad y cuenta</h3><LegalLinks/>{!local&&cloud&&<button className="danger-button" onClick={()=>setDeleting(true)}>Eliminar cuenta y datos</button>}{local&&<p>Tus copias locales se guardan en este dispositivo. Exportalas antes de borrar los datos de la aplicación.</p>}{deleting&&<AccountDeletion onClose={()=>setDeleting(false)}/>}</section>;
}
