# coolnetworks-web

Web comercial de **CoolNetworks** (`https://coolnetworks.eu`). Sitio estático generado con
[Astro](https://astro.build) + Tailwind CSS, alojado en el plan **Business Web Hosting** de Hostinger.
Sustituye al proyecto de Hostinger Horizons `edc82c9d-4fec-483e-8b42-01568af657a9` (hasta nov-2026 en
`coolnetworks.it`), para poder cancelar la suscripción *Horizons Explorer*.

## Qué hay aquí

| Ruta | Qué es |
|---|---|
| `src/content/*.js` | **El texto de 42 páginas** (servicios IT, ciberseguridad, compliance, IA, sectores, metodología, recursos, empresa, legal), menú, pie y datos de la empresa. Copiados tal cual del código exportado de Horizons (`apps/web/src/data/`), salvo `company.url` → `.eu` e imágenes locales. **Para cambiar un texto, se edita aquí.** |
| `src/pages/[...slug].astro` | Plantilla que pinta cada página de `src/content/` (portada de `StandardPage.jsx`): hero, secciones (`text`, `list`, `grid`, `steps`, `links`, `note`, `faq`), CTA, relacionados y JSON-LD (WebPage, Service, FAQPage, BreadcrumbList). |
| `src/pages/*.astro` (resto) | Las 11 páginas con diseño propio (portada, diagnósticos y sus 4 formularios, contacto, soporte, sectores, recursos, casos de éxito) y el 404, en HTML con clases de Tailwind importado del sitio publicado. |
| `src/components/site/` | Breadcrumbs, PageHero, Sections, CtaBand (portados de los `.jsx` de Horizons). |
| `src/layouts/Layout.astro` | `<head>`: title, description, canonical, hreflang, Open Graph, Twitter, JSON-LD de la organización (`src/content/schema.js`). Cabecera, pie, banner de cookies. |
| `src/components/` | Cabecera (menús, leen `nav` de `src/content/site.js`), pie, botones flotantes, banner de cookies, iconos Lucide (`icons.json`). |
| `src/data/routes.json` | Rutas publicadas: alimentan el sitemap y `npm run check:routes`. **Añadir aquí cada página nueva.** |
| `src/data/redirects.json` | Rutas antiguas del sitio Horizons → 301 (las genera `scripts/postbuild.mjs` en `.htaccess`). |
| `src/data/site.ts` | Contacto, traducciones (hreflang) y páginas `noindex`. |
| `src/scripts/site.ts` | JS mínimo: menús, carrusel, aparición al hacer scroll, cookies, envío de formularios. Sin JS la web se lee igual. |
| `php/contacto.php` | Backend del formulario de contacto, del de `/diagnosticos` y de los 4 diagnósticos por área (sustituye a PocketBase de Horizons). Se copia a `dist/api/`. |
| `scripts/postbuild.mjs` | Genera `dist/.htaccess` y copia el PHP. |
| `scripts/check-routes.mjs` | Verificación (solo lectura) de una web desplegada. |
| `public/img/` | Imágenes (las del sitio original, optimizadas a WebP). |

## Trabajar en local

```bash
npm ci
npm run dev          # http://localhost:4321
npm run build        # genera dist/ (HTML por ruta + .htaccess + api/)
```

Node 22.12 o superior. El formulario no funciona en local (no hay PHP ni SMTP): muestra el mensaje de error con `info@coolnetworks.it`.

## Despliegue

Push a `main` → **Hostinger construye y publica solo** (app de GitHub instalada en la organización
`Coolnetworks-eu`, despliegue automático activado): `npm ci`, `npm run build` con Node 22 y `dist/` a
`public_html`. GitHub Actions (`.github/workflows/ci.yml`) solo comprueba que el build pasa.

| Entorno | Sitio en Hostinger (pedido 2039759, cuenta de hosting `u769224653`) |
|---|---|
| Prueba | `https://proper-steelblue-goldfinch-31.hostingersite.com` (desde 19-nov-2026) |
| Producción | `https://coolnetworks.eu` — se conecta el 28-nov-2026 (paso 2 del runbook de migración). Las rutas antiguas de la landing de Maswer (`/de`, `/en`, `/es` y sus páginas legales) redirigen a `maswer.coolnetworks.eu` |

**Indexación:** en cualquier dominio que no sea `coolnetworks.eu`, el `.htaccess` añade
`X-Robots-Tag: noindex, nofollow` y sirve un `robots.txt` que lo bloquea todo. No hay que acordarse de nada al
pasar a producción. (`PUBLIC_NOINDEX=1` en el build también pone `noindex` en el HTML, por si se necesita.)

Comprobar un despliegue:

```bash
npm run check:routes -- https://<dominio>
```

## URLs

- Canonical, `og:url`, sitemap y robots apuntan siempre a `https://coolnetworks.eu` (`site` en `astro.config.mjs`).
- Las rutas son las mismas que en el sitio Horizons, sin barra final: `coolnetworks.it` hará 301 a la misma ruta en `.eu`.
- `/ruta.html` y `/ruta/` redirigen a `/ruta`; las carpetas sin página (`/empresa`, `/ia`, `/legal`) dan 404 como antes.
- **hreflang**: hoy solo hay español (`es` + `x-default`). Para publicar una traducción, crear la página
  (p. ej. `src/pages/de/it/microsoft-365.astro` con `lang="de"`) y registrarla en `TRANSLATIONS` de `src/data/site.ts`:
  el Layout y el sitemap emiten los alternates. No se declara hreflang a páginas que no existen.
- El correo sigue en `.it` (`info@coolnetworks.it`): no cambia con el dominio de la web.

## Formulario

`php/contacto.php` valida (honeypot `company_website`, tiempo mínimo, límite por IP, consentimiento), envía
por **SMTP de Hostinger Mail** a `info@coolnetworks.it` con `Reply-To` del solicitante, y guarda una copia
(JSON por líneas) fuera de `public_html` si se configura `store_dir`.

**Ninguna credencial está en el repositorio.** La configuración se crea a mano en el servidor
(Administrador de archivos de hPanel), **un nivel por encima de `public_html`**:

```
/home/<usuario>/domains/<dominio>/contacto-config.php     ← copia de php/contacto-config.example.php con los datos reales
/home/<usuario>/domains/<dominio>/solicitudes-web/        ← carpeta para store_dir (opcional)
```

Si falta el fichero, el formulario responde error y la web muestra el aviso de escribir a `info@coolnetworks.it`.
