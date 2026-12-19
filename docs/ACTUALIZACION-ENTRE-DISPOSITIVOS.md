# Actualizacion entre PC y movil

## Uso

La misma cuenta Google abre sus proyectos desde PC o movil. Ningun dispositivo tiene prioridad. Los cambios se respaldan al guardarlos con conexion. La otra copia consulta la nube al abrir el proyecto, regresar a la app, recuperar conexion o tocar Actualizar sin perder mis cambios.

PC modifica y guarda una letra: al regresar, el movil recibe esa version. Movil modifica y guarda despues: al regresar, la PC recibe esa nueva version. No se necesitan Render, WebSocket ni consultas periodicas.

Se conserva la cancion seleccionada y la lista abierta cuando siguen existiendo. Durante el escenario no se aplican actualizaciones remotas ni se cambia la lectura; se consulta la ultima version al salir. Tambien se protege una peticion que ya estaba en curso cuando el musico entra al escenario.

## Cambios pendientes

La app conserva referencias de la ultima copia respaldada para distinguir que cambio en cada lado. Cambios en canciones o listas diferentes se combinan. Campos compatibles de una misma cancion tambien pueden combinarse; letra y formato se tratan juntos para evitar aplicar estilos a posiciones de otra letra.

Si ambos lados modificaron el mismo contenido de forma incompatible, se usa la ultima version ya confirmada en Supabase. No se comparan relojes del telefono y la PC. Un cambio offline aun no confirmado no sobrescribe automaticamente esa version: se conserva en una copia recuperable del dispositivo donde fue editado. Esto se aplica igual desde PC y desde movil.

Si una escritura coincide con otra en curso, se vuelve a consultar la nube y se reintenta con su revision actual (hasta tres intentos). Una respuesta perdida de una escritura que si se guardo no produce un falso conflicto si los datos ya coinciden.

Caches de versiones anteriores sin referencia comun se tratan conservadoramente: se conserva copia local antes de priorizar datos confirmados. No se deducen eliminaciones o ediciones a partir de marcas de tiempo poco fiables.

## Copias y recuperacion

Se guardan versiones antes de editar, actualizar o recuperar, y copias recibidas cuando hace falta conservar ambos lados. Son privadas por cuenta y proyecto y se almacenan en IndexedDB de ese dispositivo. Limite: hasta 10 versiones y 32 MiB para el historial por proyecto. Las mas antiguas se reemplazan. No se sube este historial a Supabase.

Mi espacio / Banda y shows / Copias y respaldo en nube / Recuperar una version muestra las copias con fecha y cantidades. Recuperar como copia agrega canciones/listas recuperadas y conserva las actuales. Las listas recuperadas apuntan a la letra recuperada correspondiente. Exportar esta copia permite llevarla a otro dispositivo.

Si el almacenamiento no permite guardar la copia de seguridad, se detiene la sustitucion y se avisa. Los limites de repertorio y permisos siguen aplicandose. Una cuenta de consulta no puede publicar cambios de la biblioteca por recuperar una copia.

Eliminar proyecto o cuenta limpia tambien el historial de ese ambito en el dispositivo donde se realiza. No se borran versiones ni preferencias de otras cuentas.

## Modo claro

La preferencia visual se aplica al portal ademas de la pantalla del repertorio: Mis proyectos, Banda y shows, formularios y dialogos. Se recuerda al recargar o reiniciar la app. La preferencia sigue siendo del dispositivo y no modifica canciones ni provoca escrituras del repertorio.

## Verificacion

- npm test: 71 pruebas aprobadas. Incluyen combinacion por canciones/campos, cambios offline, ultima nube en ambos sentidos, borrados, formato, orden personal, caches anteriores, recuperacion sin sobrescribir y un editor anterior frente a una actualizacion recibida en paralelo.
- npm run test:sync: dos sesiones de la misma cuenta con API Supabase simulada. PC a movil y movil a PC, conflicto de revision 40001, combinacion offline, prioridad nube con copia pendiente, recuperacion real desde interfaz, peticion en curso al entrar al escenario, actualizacion al salir, seleccion local conservada y modo claro en Mis proyectos/administracion/dialogos tras recargar. No usa cuentas reales.
- Regresiones: compartir listas con integrantes de cuentas diferentes y privacidad/eliminacion con cuenta simulada.
- Compilacion web y Android verificadas. No se publico el sitio ni se modificaron datos o esquemas de Supabase en esta tarea.

Para usar la mejora entre dos dispositivos, ambos deben ejecutar la version actualizada. El sitio Netlify conserva la version publicada hasta que el usuario pida expresamente actualizarlo.

## Publicación posterior

Por pedido expreso del usuario, la versión actualizada de la web ya fue publicada y verificada en https://playlistmusicos.netlify.app (despliegue 6b21558b89c984cb7092fb9f). Para Android se debe instalar el APK actualizado. Si una PWA sigue mostrando la versión anterior, fuera del escenario usar Ajustes / Aplicar actualización disponible o cerrar sus ventanas y abrirla de nuevo; no hace falta borrar los repertorios locales.
