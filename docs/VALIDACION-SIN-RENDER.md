# Validación vigente — Playlist Músicos sin Render

APK: releases/Playlist-Musicos-Android-Prueba.apk. Versión 0.2.0 (4), identificador provisional com.playlistmusicos.preview. Tamaño 5.01 MB. SHA-256 cd41719097c029c161da25b1cea976a9b56f6383779d21c5c7a0d5f9e7f0f253.

## Verificado

- Compilaciones web y Android aprobadas. Funciones Supabase preparadas, sin desplegar.
- Suite de 60 pruebas automáticas aprobada. Prueba adicional de migración de datos anteriores aprobada: conserva canciones y copia shows previos a listas privadas por integrante (61 pruebas distintas).
- PostgreSQL embebido: listas personales visibles solo para su dueño; listas de banda solo para miembros; anónimos y ajenos rechazados; revisiones y revocaciones comprobadas.
- test:band-sharing aprobado con dos cuentas y Supabase simulado: responsable publica lista, integrante de consulta hace copia privada y elige otra canción sin cambiar la lectura del responsable. Cero WebSocket y cero escrituras de biblioteca al copiar listas.
- test:independent aprobado con dos dispositivos: fuentes, formato, canción y lectura independientes; sin botones de director/seguidor ni conexión por códigos.
- test:workspace aprobado: proyectos, listas, aislamiento, exportación y recarga offline.
- test:delete-project aprobado: confirmación por nombre, cancelación, limpieza aislada, último proyecto y permisos.
- test:subscription-plans aprobado: mensuales 4,99 / 6,99 / 8,99, anual Solista 49,99 y anuales Banda/XL sin ofrecer mientras se confirman.
- test:mobile aprobado con puente nativo simulado: exportación nativa, pantalla encendida, Atrás y offline sin servidor ni API local.
- deno check aprobado en billing-catalog, billing-quote, song-search, verify-play-purchase y play-notifications.
- android:check-release sigue bloqueado por cuenta/configuración definitiva faltante, sin exigir VITE_SYNC_URL ni VITE_API_BASE_URL.

## Límites de la validación

No se probaron cuentas Google/Supabase/Play reales ni teléfonos físicos. No se aplicaron migraciones, no se desplegaron funciones y no se publicaron sitios. Los cobros y la aplicación de cupos siguen desactivados. Los anuales de Banda y XL esperan confirmación del usuario. La copia anterior de servidores y guías se conserva en legacy, fuera de la aplicación actual.

La arquitectura es Supabase + Google Play y hosting web estático opcional. No hace falta Render para Playlist Músicos. No se canceló ni cambió el servidor de Kalen y no se modificó Playlist Shows.
