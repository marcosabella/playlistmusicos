# Validación pendiente de configurar Supabase

Estas comprobaciones requieren un proyecto Supabase y dos o más cuentas Google; no se consideran ejecutadas hasta tener ese entorno.

1. Aplicar las migraciones `202610310001_initial.sql` y `202610310002_band_email_access.sql`, en ese orden, en un proyecto vacío y confirmar RLS y permisos en las siete tablas.
2. Cuenta A: login Google, perfil, crear banda, agregar canción y dos shows. Cuenta B: comprobar inicio vacío y que no puede consultar por REST los documentos, miembros o invitaciones de A.
3. A agrega el correo de B con consulta, sin enlace. B entra con el mismo correo de Google y la banda aparece en Mis proyectos automáticamente. Otro correo no obtiene acceso. B puede leer, pero save_document falla; tampoco puede administrar integrantes ni alterar roles por REST.
4. A cambia B a editor; B guarda cambios. A pausa a B: B pierde el acceso online al reconectar/en la comprobación periódica (15 segundos en un proyecto abierto); no puede escribir ni recuperar el acceso al volver a ingresar. A reactiva a B: vuelve a entrar con el mismo permiso. Cambiarlo a consulta debe bloquear la edición.
5. Eliminar a B y comprobar que iniciar sesión de nuevo no lo reincorpora; debe agregarse otra vez. Probar pausar y eliminar correos que todavía no tienen cuenta. No modificar ni eliminar al propietario. Si había invitaciones de banda de la versión anterior, verificar su migración y que los enlaces antiguos no restablecen acceso.
6. A genera enlace de un solo show: abrir sin sesión, verificar las letras y que no aparecen canciones ajenas; revocar y volver a abrir debe fallar.
7. Dos dispositivos en la misma revisión: editar desde ambos, guardar el primero; el segundo conserva copia local y avisa conflicto. Exportar, cargar nube y comprobar que no se perdieron silenciosamente cambios.
8. Guardar offline, recargar y leer; crear cambios offline, reconectar y sincronizar. Cerrar sesión y entrar con otra cuenta: no mostrar repertorio ni letras recibidas de la anterior.
9. Probar retorno OAuth, cancelación de Google, sesión expirada y pérdida de red. Probar logout y reingreso. Agregar un correo mientras su cuenta ya está abierta: al enfocar Mis proyectos o en su actualización periódica (30 segundos), la banda debe aparecer sin aceptar una invitación.
10. Verificar exportación/importación completa de todas las listas y que Kalen conserva sus datos y funcionamiento.
