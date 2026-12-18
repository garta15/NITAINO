# NITAINO

Página de datos públicos sobre políticos de Puerto Rico (proyecto tupolitico-pr, estilo "Por PR").
Proyecto independiente: no es sitio oficial de ningún político, partido ni agencia.

## Qué hay aquí

- `sitio/` — la página completa, lista para publicar.
  - `index.html` — diseño, portada 3D, intro y textos fijos.
  - `app.js` — las secciones de datos (comparador, fichas, compromisos, cruces, casos, noticias).
  - `data/` — los datos en JSON. `data/politicos/` tiene un archivo por político.
  - imágenes y video de la portada y la intro (generados con IA / Higgsfield).
  - `portada.js` — portada 3D, actos e intro.
  - `politico/` — una página fija por político, para buscadores y asistentes de IA.
- `herramientas/preparar_publicacion.py` — genera lo que depende de la dirección pública.
- `PENDIENTE_CLOUDFLARE.md` — lo que falta para cuando haya dominio propio.
- `herramientas/construir_datos.py` — convierte los 4 libros de Excel en los JSON de `sitio/data/`.

## Cómo se actualiza (a mano, cada mes o cada tres meses)

1. Se hace la investigación nueva y se exportan los 4 libros de Excel:
   `tupolitico-1-senado`, `tupolitico-2-gobernadora-y-candidatos`, `tupolitico-3-cruces`, `tupolitico-4-noticias-y-casos`.
2. Se ponen los 4 libros en una carpeta y se corre:

   ```
   python3 herramientas/construir_datos.py CARPETA_CON_LOS_EXCEL sitio/data AAAA-MM-DD
   ```

   La fecha final es la de "Última actualización" que sale al pie de la página.
3. Se corre `python3 herramientas/preparar_publicacion.py DIRECCION_DE_LA_PAGINA` para rehacer las páginas fijas
   de cada político, el sitemap, robots, llms y las etiquetas para buscadores.
4. Se revisan los textos fijos de `sitio/index.html` que mencionan cifras o fechas
   (cantidad de noticias, compromisos, casos, políticos y la fecha de corte de la portada y del menú).
5. El cambio se sube en una rama aparte y se deja como solicitud de cambio (pull request)
   para aprobarlo antes de que pase a la versión principal.

## Reglas que no se cambian

- Cada dato lleva su fuente y su fecha.
- La misma ficha y las mismas métricas para todos, sin importar el partido.
- Ningún cruce es evidencia de nada; el aviso va grande.
- De los donantes que son personas privadas solo se publican conteos y totales.
  **Los libros de Excel no se suben a este repositorio**, porque traen la lista de donantes con nombres.
