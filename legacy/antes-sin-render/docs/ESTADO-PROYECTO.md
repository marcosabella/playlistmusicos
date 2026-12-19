# Estado al retomar la sesión — 31/10/2026

La lista consolidada y más reciente para continuar está en [PENDIENTES.md](PENDIENTES.md). Incluye las decisiones de precios y los últimos cambios de navegación.

Proyecto independiente en `D:\Desarrollos\PLAYLIST MUSICOS`. No está publicado, no tiene conexión Supabase configurada ni repositorio Git inicializado.

## Verificado

- Compilación de producción y generación de PWA correctas (`npm run build`).
- 35 pruebas automáticas correctas (`npm test`), incluyendo permisos y conflictos sobre PostgreSQL embebido. Esto no sustituye la validación de un Supabase real.
- Navegación real en Chrome (`npm run test:workspace`): creación de proyecto y canción, shows independientes, aislamiento entre proyectos, persistencia, exportación completa y recarga offline.
- Pantallas de 320, 390 y 768 píxeles sin desborde horizontal; sin errores JavaScript durante el recorrido.
- Corregidos selectores de la prueba de navegación que confundían Repertorio con Volver al repertorio y un regreso al inicio redundante.

Resultados del recorrido en `docs/workspace-results.json` y capturas en `docs/screenshots/`.

## Para abrir

Ejecutar `npm start` y entrar a http://localhost:4174. Elegir **Usar en este dispositivo** para probar sin configurar servicios. Para desarrollo, `npm run dev` usa http://localhost:5174.

## Pendiente

Configurar un proyecto Supabase exclusivo y Google OAuth siguiendo README.md; luego ejecutar `docs/VALIDACION-NUBE.md` con cuentas reales. El acceso Google y la colaboración en nube aún no están habilitados. Los planes no tienen cobros configurados. Publicar solamente por pedido expreso del usuario.

## Actualización: colaboración y planes

Desarrollada colaboración temporal sin cuentas, con códigos de edición/consulta, conflictos y revocaciones. Agregados elección de plan y resumen de cotización. Precios confirmados: Solista USD 10/mes, Banda USD 15/mes. Fuente: dólar oficial Banco Nación billete vendedor. 43 pruebas automáticas pasan; recorrido con tres navegadores y emulación móvil completado. El checkout Mercado Pago y las suscripciones reales siguen pendientes. Ver [COLABORACION-Y-PLANES.md](COLABORACION-Y-PLANES.md) para el detalle y las limitaciones de pruebas.
