# Event Planner · Rosana Eventos

Agenda web para planificar eventos: calendario anual, fichas de decoración, clientes, presupuestos e historial de cambios. Funciona en computadora, tablet y celular.

Está hecha con HTML, CSS y JavaScript sin frameworks. No necesita compilarse.

## Probarla en tu computadora

1. Abrí esta carpeta en VS Code.
2. Instalá la extensión **Live Server**.
3. Clic derecho en `index.html` > **Open with Live Server**.

Abrir `index.html` con doble clic no funciona: los navegadores bloquean los módulos de JavaScript fuera de un servidor.

Sin configurar nada, la app arranca en **modo demostración**: muestra datos de ejemplo que se borran al cerrar la pestaña.

## Conectar la base de datos

Seguí [docs/SUPABASE.md](docs/SUPABASE.md). Al completar `js/config.js`, los datos de ejemplo desaparecen y la app pide iniciar sesión.

## Publicar en GitHub Pages

1. Creá un repositorio en GitHub y subí el contenido de esta carpeta a la rama `main`.
2. En el repositorio, abrí **Settings > Pages**.
3. En **Source** elegí **Deploy from a branch**, rama `main`, carpeta `/ (root)`, y guardá.
4. En unos minutos la app queda en `https://usuario.github.io/repositorio/`.
5. Agregá esa dirección en Supabase (paso 4 de la guía).

En el plan gratuito de GitHub, Pages necesita que el repositorio sea público. El código queda visible, pero los datos no: están en Supabase, protegidos por inicio de sesión y RLS.

## Poner el logo

Guardá el archivo en `assets/`, por ejemplo `assets/logo.png`, e indicá la ruta en `LOGO`, dentro de `js/config.js`.

## Organización del código

```
index.html            Página única
css/                  base (colores y estructura), componentes y vistas
js/app.js             Arranque, navegación y sesión
js/config.js          Conexión, marca, idioma y moneda
js/dominio.js         Estados, tipos de celebración y nombres de campos
js/datos/             store (estado compartido), supabase, demo y errores
js/vistas/            Una por sección
js/ui/                Avisos, ventanas, íconos y piezas comunes
js/lib/               Fechas, importes, validación y borradores
supabase/schema.sql   Tablas, historial y seguridad
vendor/               Librería oficial de Supabase, versión 2.121.0
```

Cambios frecuentes:

- **Tipos de celebración:** lista `TIPOS` en `js/dominio.js`.
- **Moneda:** `MONEDA` en `js/config.js`.
- **Colores:** variables al comienzo de `css/base.css`.
- **Un campo nuevo en la ficha:** agregalo en `supabase/schema.sql` (tabla y función `guardar_evento`), en `CAMPOS` de `js/dominio.js`, en `SECCIONES` de `js/vistas/evento-form.js` y en `js/vistas/evento-ficha.js`. En una base ya creada, sumá la columna con `alter table`.

## Si algo no funciona

| Mensaje | Qué revisar |
|---|---|
| "Falta crear las tablas en Supabase" | Ejecutar `supabase/schema.sql` |
| "La clave es administrativa" | Usar la clave pública y anular la que quedó expuesta |
| "No pudimos conectarnos" | La conexión, la `SUPABASE_URL` o si el proyecto está pausado |
| El enlace de contraseña no abre la app | Las direcciones del paso 4 de la guía |
