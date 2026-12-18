# Pendiente para cuando haya dominio y Cloudflare Pages

Esto no se puede hacer en GitHub Pages. Queda apuntado para el día que el dominio esté listo.

## Antes de empezar, hace falta
- El dominio final y si va con `www` o sin él.
- Un correo de contacto público (para `security.txt`, DMARC y los datos estructurados).

## Al mudar la página
1. Crear el proyecto en Cloudflare Pages conectado a este repositorio. Carpeta de salida: `sitio`. El repositorio puede quedarse privado.
2. Correr `python3 herramientas/preparar_publicacion.py https://DOMINIO/` para rehacer canonical, sitemap, robots, llms y las páginas fijas con la dirección nueva.
3. Borrar de la raíz `index.html`, `404.html` y `.nojekyll` (solo sirven para GitHub Pages) y apagar GitHub Pages.

## Seguridad (archivo `sitio/_headers`)
- Strict-Transport-Security, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, Cross-Origin-Opener-Policy.
- Content-Security-Policy estricta con `frame-ancestors 'none'` y X-Frame-Options: DENY.
  Orígenes que usa la página: `cdnjs.cloudflare.com` (three.js), `fonts.googleapis.com` y `fonts.gstatic.com`.
  Falta sacar los estilos que están dentro del HTML (o ponerles hash) y el bloque JSON-LD (hash) para no necesitar `unsafe-inline`.
- Cache-Control largo para imágenes, video y scripts; corto para el HTML y los datos.
- `sitio/_redirects` para bloquear rutas que no deben verse.
- `sitio/.well-known/security.txt` (necesita el correo).

## Cloudflare (a mano)
- Proxy activo en el dominio y en `www`; Always Use HTTPS; redirección 301 a la versión canónica.
- SSL Full (strict); TLS mínimo 1.2; Brotli; DNSSEC; registro CAA.
- Bot Fight Mode apagado si bloquea a Google o a los bots de IA.
- Cloudflare Web Analytics, si se quiere medir visitas (entonces añadir política de privacidad).

## Correo del dominio
- Si el dominio no envía correo: SPF `v=spf1 -all` y DMARC `p=reject`.
- Si envía correo: MX, SPF, DKIM y DMARC con `rua=mailto:CORREO`.

## Buscadores
- `robots.txt` solo funciona en la raíz de un dominio; en `garta15.github.io/NITAINO/` los buscadores no lo leen. Con dominio propio empieza a contar.
- Alta en Google Search Console y Bing Webmaster Tools con `sitemap.xml`.

## Pruebas finales
SSL Labs A+, Mozilla Observatory A+, securityheaders.com A+, PageSpeed móvil 90+, validator.schema.org sin errores y prueba de compartir por WhatsApp.
