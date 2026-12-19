# Privacidad, eliminación y soporte

Responsable indicado por el usuario: Marcos Sebastián Abella.
Contacto de soporte y privacidad: marcos.s.abella@gmail.com.

## Implementado

- legal.config.json identifica responsable/contacto/fecha. src/legal-content.mjs es la fuente común para pantallas y páginas públicas; no mantener textos legales divergentes.
- Accesos antes del ingreso y desde Mi cuenta / Privacidad y cuenta.
- Páginas HTML: public/privacidad.html, public/eliminar-cuenta.html y public/soporte.html. No requieren iniciar sesión, JavaScript ni cookies para leerlas o solicitar ayuda por correo.
- Los botones de correo preparan un mensaje; el usuario debe revisarlo y enviarlo. No se envió correo desde las herramientas.
- Las páginas se regeneran con npm run prepare:legal y en cada compilación web/Android. Quedan incluidas en la PWA y en Android, disponibles para leer offline.
- Nueva migración 202612160002_account_deletion.sql aplicada al Supabase propio. No se desplegaron funciones ni sitios.
- RPC delete_my_account(p_email,p_confirmation) permite borrar únicamente la cuenta autenticada, exige correo confirmado coincidente y confirmación explícita. No acepta un identificador de otra cuenta. La operación de base es transaccional; no queda un borrado parcial si falla una cascada.
- La cascada elimina usuario, identidad, sesiones, perfil, listas privadas, membresías y registros de compra del usuario. El trigger retira autorizaciones por correo/invitaciones y publicaciones creadas por el usuario.
- Los proyectos del propietario se eliminan con bibliotecas y listas de sus integrantes. La interfaz enumera esos proyectos antes de pedir confirmación. Las bandas de terceros permanecen y solo se elimina la pertenencia/listas del usuario saliente.
- Se intenta limpiar IndexedDB y preferencias de esa cuenta en el dispositivo actual. Se conservan los datos de otras cuentas y copias locales independientes. Las exportaciones/copias en otros dispositivos no se pueden retirar a distancia.
- Eliminar cuenta no elimina Google ni cancela suscripciones; el diálogo y la página lo explican y enlazan al administrador de Google Play. No se bloquea el borrado por tener una suscripción activa.

## Validación

- 62 pruebas de lógica/SQL aprobadas, incluida confirmación incorrecta, denegación anónima, cascadas, compras, eliminación desde administración y conservación de otras cuentas/bandas.
- node scripts/test-account-privacy-ui.mjs: textos antes del login y páginas públicas; contacto real, cancelación, correo incorrecto, confirmación, recuperación tras error, cierre de sesión y limpieza por cuenta. Backend simulado, sin borrar personas reales.
- supabase db query --linked --file scripts/test-cloud-account-deletion.sql: cuenta sintética y banda ajena, cascadas correctas y ROLLBACK final. No se borraron cuentas reales ni se dejaron datos de prueba.
- Compilaciones web y APK aprobadas.
- El usuario confirmó que funcionan el ingreso real con Google y las funciones principales de bandas/repertorios. Esto se registra como validación del usuario, no como una prueba automática nueva.

## Publicacion web y tienda

Las paginas ya estan publicas y comprobadas en https://playlistmusicos.netlify.app/privacidad.html, https://playlistmusicos.netlify.app/eliminar-cuenta.html y https://playlistmusicos.netlify.app/soporte.html. App, Android y Netlify usan estas URLs reales. No se realizo un despliegue de sitio en la tarea de configurar la URL: se mantuvo la version que ya estaba publicada.

Falta registrar estas URLs en Play Console y completar Seguridad de los datos al preparar la tienda. En Google Auth Platform queda actualizar Marca/pagina principal y privacidad, y el origen JavaScript del cliente; el navegador automatico no logra abrir el panel. Ver URL-PUBLICA.md.

## Cómo atender una solicitud recibida por correo

1. Identificar que corresponde a Playlist Músicos. No pedir contraseñas ni códigos de recuperación/Google. No borrar una cuenta por un mensaje enviado por un tercero que solo conoce su dirección.
2. Verificar la titularidad del correo/cuenta mediante un intercambio con el titular. Si puede ingresar, puede usar el flujo de eliminación de la app o la web con su propia sesión. Si perdió el acceso, acordar una comprobación alternativa antes de procesar.
3. Advertir qué proyectos administra y que el borrado afecta a sus integrantes; ofrecer exportar sus repertorios. No condicionar la solicitud al pago ni a cancelar una suscripción.
4. Si corresponde procesar manualmente, borrar solo el usuario verificado desde Authentication / Users del proyecto Supabase lvixlwxosoyqpjuzcyvo. La cascada/trigger de este proyecto realiza la misma limpieza que el flujo de cuenta propia. Esa acción es irreversible: revisar usuario y correo antes de confirmar.
5. Confirmar el resultado al solicitante y retirar los datos de la consulta cuando lo solicite, salvo conservación legal aplicable. No registrar secretos o letras de repertorios en reportes de soporte.

No se definió un plazo comercial de atención que el responsable no haya confirmado. La eliminación autenticada es inmediata al confirmarse la transacción; las solicitudes externas requieren verificar identidad y son atendidas por el responsable.

Fuentes de requisitos: https://support.google.com/googleplay/android-developer/answer/13327111?hl=es y https://support.google.com/googleplay/android-developer/answer/10144311?hl=es.
