"""Genera todo lo que depende de la dirección pública de la página.

Uso:  python3 herramientas/preparar_publicacion.py DIRECCION_BASE [sitio]
Ej.:  python3 herramientas/preparar_publicacion.py https://garta15.github.io/NITAINO/sitio/
      python3 herramientas/preparar_publicacion.py https://www.midominio.com/

Crea o actualiza: etiquetas de buscadores y de compartir en index.html, una página fija por
político (sitio/politico/<id>/), sitemap.xml, robots.txt, llms.txt y las páginas 404.
Se corre después de construir_datos.py y cada vez que cambie la dirección.
"""
import sys,json,os,glob,html,re,shutil
BASE=sys.argv[1].rstrip('/')+'/'; S=sys.argv[2] if len(sys.argv)>2 else 'sitio'
NOMBRE='Tu Político PR'; AUTOR='WD3 LLC'
DESC='El trabajo de 32 políticos de Puerto Rico en el cuatrienio 2025–2028, medido con la misma vara y con la fuente al lado. Proyecto independiente de datos públicos.'
e=lambda s: html.escape(str(s if s is not None else ''),quote=True)
MO=['ene.','feb.','mar.','abr.','may.','jun.','jul.','ago.','sep.','oct.','nov.','dic.']
def fd(s):
    m=re.match(r'(\d{4})-(\d{2})-(\d{2})',str(s or '')); return f"{int(m[3])} {MO[int(m[2])-1]} {m[1]}" if m else 'sin fecha'
nf=lambda n: '—' if n is None else f'{n:,.0f}' if float(n)==int(n) else f'{n:,.1f}'
usd=lambda n: '$'+f'{n:,.0f}'
url=lambda u: bool(re.match(r'https?://',str(u or '')))
src=lambda u,t='Fuente': f' <a href="{e(u)}" rel="noopener noreferrer">{e(t)} ↗</a>' if url(u) else ''
IDX=json.load(open(f'{S}/data/indice.json')); ACT=IDX['actualizado']; N=len(IDX['politicos'])
DESC=DESC.replace('32',str(N))

# ---------- index.html: etiquetas que dependen de la dirección ----------
ld={"@context":"https://schema.org","@graph":[
 {"@type":"WebSite","@id":BASE+"#web","url":BASE,"name":NOMBRE,"inLanguage":"es","description":DESC,"publisher":{"@id":BASE+"#org"}},
 {"@type":"Organization","@id":BASE+"#org","name":AUTOR,"url":BASE,"logo":BASE+"icon-512.png"},
 {"@type":"Dataset","name":"Datos públicos de políticos de Puerto Rico, cuatrienio 2025–2028","description":DESC,"url":BASE,"inLanguage":"es","creator":{"@id":BASE+"#org"},"dateModified":ACT,
  "temporalCoverage":IDX['ventana']['desde']+'/'+IDX['corte'],"spatialCoverage":"Puerto Rico","isAccessibleForFree":True,
  "distribution":[{"@type":"DataDownload","encodingFormat":"application/json","contentUrl":BASE+"data/indice.json"}]}]}
seo=f'''<link rel="canonical" href="{BASE}">
<meta name="author" content="{AUTOR}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{NOMBRE}">
<meta property="og:title" content="{NOMBRE} · datos del cuatrienio">
<meta property="og:description" content="{e(DESC)}">
<meta property="og:url" content="{BASE}">
<meta property="og:image" content="{BASE}og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="El Capitolio de Puerto Rico al atardecer con el título Mide a tu político">
<meta property="og:locale" content="es_PR">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{NOMBRE} · datos del cuatrienio">
<meta name="twitter:description" content="{e(DESC)}">
<meta name="twitter:image" content="{BASE}og.jpg">
<script type="application/ld+json">{json.dumps(ld,ensure_ascii=False)}</script>'''
pol=sorted(IDX['politicos'],key=lambda p:p['orden'])
indice='<noscript><section class="band"><div class="wrap sec"><p class="k">Índice de fichas</p><h2>Todos los políticos</h2><p class="lede">Esta página usa JavaScript para las tablas y los filtros. Sin JavaScript puedes leer la ficha fija de cada político:</p><ul>'+''.join(f'<li><a href="politico/{p["id"]}/">{e(p["nombre"])}</a> · {e(p["cargo"])} · {e(p["partido"])}</li>' for p in pol)+'</ul></div></section></noscript>'
h=open(f'{S}/index.html').read()
h=re.sub(r'<!-- SEO:START -->.*?<!-- SEO:END -->',lambda m:'<!-- SEO:START -->\n'+seo+'\n<!-- SEO:END -->',h,flags=re.S)
h=re.sub(r'<!-- INDICE:START -->.*?<!-- INDICE:END -->',lambda m:'<!-- INDICE:START -->\n'+indice+'\n<!-- INDICE:END -->',h,flags=re.S)
open(f'{S}/index.html','w').write(h)

# ---------- plantilla común de las páginas fijas ----------
CSS='''*{box-sizing:border-box;min-width:0}html{color-scheme:only dark;background:#081a1c;-webkit-text-size-adjust:100%}
body{margin:0;background:#081a1c;color:#efe7d8;font:17px/1.6 "Public Sans",system-ui,sans-serif;overflow-wrap:anywhere}
a{color:#f3a338}a:focus-visible{outline:2px solid #f3a338;outline-offset:2px}
header,main,footer{max-width:900px;margin:0 auto;padding:0 max(5vw,16px)}
header{display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:72px;border-bottom:1px solid #ffffff1f}
.wm{font-weight:600;letter-spacing:.22em;font-size:14px;color:#fff;text-decoration:none}
.cta{display:inline-flex;align-items:center;min-height:44px;padding:0 20px;border-radius:999px;background:#f3a338;color:#14110b;font-weight:600;text-decoration:none}
h1,h2{font-family:"Big Shoulders Display",Impact,sans-serif;font-weight:800;line-height:1.02;text-transform:uppercase;margin:0;text-wrap:balance}
h1{font-size:clamp(40px,8vw,72px);margin-top:36px}h2{font-size:clamp(26px,4vw,36px);margin:44px 0 12px}
.k{font-size:14px;color:#f3a338;font-weight:700;margin:28px 0 0}.mut{color:#a9b6b0}
.facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:1px;background:#ffffff1f;border:1px solid #ffffff1f;margin:18px 0;padding:0;list-style:none}
.facts li{background:#10292c;padding:14px 16px;font-size:14px;color:#a9b6b0}.facts b{display:block;font-family:"Big Shoulders Display",Impact,sans-serif;font-size:36px;line-height:1;color:#f3a338}
.it{padding:16px 0;border-bottom:1px solid #ffffff1f}.it h3{font:700 17px/1.35 "Public Sans",system-ui,sans-serif;margin:6px 0}.it p{margin:6px 0;color:#a9b6b0;font-size:15.5px}
.chip{display:inline-block;font-size:12px;font-weight:700;padding:2px 8px;border-radius:3px;background:#ffffff1f}.chip.neg{background:#d2202f;color:#fff}.chip.pos{box-shadow:inset 0 0 0 1px #f3a338;color:#f3a338;background:none}
.warn{border:2px solid #d2202f;border-radius:4px;padding:16px 18px;background:#10292c;margin:18px 0}
footer{margin-top:56px;padding-top:24px;padding-bottom:56px;border-top:1px solid #ffffff1f;font-size:14px;color:#a9b6b0}'''
def pagina(titulo,desc,canon,cuerpo,raiz,noindex=False):
    return f'''<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="only dark">
<meta name="theme-color" content="#081a1c">
<title>{e(titulo)}</title>
<meta name="description" content="{e(desc)}">
{'<meta name="robots" content="noindex">' if noindex else f'<link rel="canonical" href="{canon}">'}
<meta property="og:type" content="article"><meta property="og:site_name" content="{NOMBRE}"><meta property="og:title" content="{e(titulo)}"><meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{canon}"><meta property="og:image" content="{BASE}og.jpg"><meta property="og:locale" content="es_PR"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{raiz}favicon.ico" sizes="any"><link rel="icon" type="image/png" sizes="192x192" href="{raiz}icon-192.png"><link rel="apple-touch-icon" href="{raiz}apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@800&family=Public+Sans:wght@400;600;700&display=swap" rel="stylesheet">
<style>{CSS}</style>
</head>
<body>
<header><a class="wm" href="{raiz}">TU POLÍTICO</a><a class="cta" href="{raiz}">Ir a la página</a></header>
<main>
{cuerpo}
</main>
<footer><p>Proyecto independiente de datos públicos. No es el sitio oficial de ningún político, partido ni agencia, y no recomienda por quién votar. Última actualización: {fd(ACT)}.</p><p>Creado por {AUTOR}</p></footer>
</body>
</html>
'''

# ---------- una página fija por político ----------
shutil.rmtree(f'{S}/politico',ignore_errors=True); urls=[('',ACT)]
for f in sorted(glob.glob(f'{S}/data/politicos/*.json')):
    p=json.load(open(f)); i=p['id']; m=p['medidor']; c=[]
    c.append(f'<p class="k">Ficha · datos al {fd(IDX["corte"])}</p><h1>{e(p["nombre"])}</h1><p class="mut">{e(p["cargo"])}{" · "+e(p["escano"]) if p["escano"] else ""} · <span class="chip">{e(p["partido"])}</span></p>')
    c.append(f'<p><a class="cta" href="../../#p-{i}">Abrir la ficha interactiva</a></p>')
    if m:
        c.append(f'<h2>Cifras clave en el Senado</h2><ul class="facts"><li><b>{nf(m["ps"])}</b>proyectos del Senado como autor{src(m["f"]["ps"],"SUTRA")}</li><li><b>{nf(m["aprob"])}</b>aprobados en votación final{src(m["f"]["aprob"],"SUTRA")}</li><li><b>{nf(m["leyes"])}</b>convertidos en ley{src(m["f"]["leyes"],"SUTRA")}</li><li><b>{m["asist"]:.1f}%</b>asistencia: {m["presente"]} de {m["dias"]} días de sesión{src(m["f"]["asist"],"senado.pr.gov")}</li><li><b>{nf(m["coautor"])}</b>medidas como coautor</li><li><b>{m["punt"]:.1f}</b>puntuación de 0 a 100 dentro del Senado</li></ul><p class="mut">La puntuación es el promedio de cuatro percentiles dentro del Senado (asistencia, proyectos, aprobados y leyes). No mide la calidad de las medidas. Datos al {fd(m["corte"])}.</p>')
    elif p.get('candidato'):
        c.append(f'<h2>Registro en su cargo actual</h2><p>{e(p["candidato"]["registro"])}{src(p["candidato"]["f_reg"])}</p>')
    b=p['beneficiarios']
    if b and b['leyes']:
        c.append('<h2>A quién benefician sus leyes</h2><ul>'+''.join(f'<li>{e(k)}: {v}</li>' for k,v in b['cats'].items())+'</ul><p class="mut">Clasificación hecha solo con el título de cada ley; se puede revisar.</p>')
    d=p['donativos']
    if d:
        c.append(f'<h2>Donativos</h2><p>{nf(d["n19"])} donativos de $1,000 o más desde 2019, por {usd(d["m19"])}. En 2025–2026: {nf(d["n25"])} donativos, {usd(d["m25"])}. De comités u organizaciones: {nf(d["nEnt"])} donativos, {usd(d["mEnt"])}.</p><p class="mut">Fuente: Oficina del Contralor Electoral. Datos al {fd(d["corte"])}. De las personas privadas solo se publican totales.</p>')
    k=p.get('candidato')
    if k: c.append(f'<h2>Hacia 2028</h2><p>{e(k["decl"])} <span class="mut">({fd(k["fdecl"])})</span>{src(k["fuente_decl"])}</p><p><b>Resultado en 2024:</b> {e(k["r2024"])}</p>')
    if p['cruces'] or p['negocios'] or p['vinculos']:
        c.append('<h2>Cruces de datos</h2><div class="warn"><b>Ningún cruce es evidencia de nada.</b> Que coincidan un donante y una ley, un negocio y una medida, o un apellido, no prueba relación, favor ni conflicto.</div><p>Los cruces de esta ficha, con la base de cada uno y su fuente, están en la <a href="../../#p-'+i+'">ficha interactiva</a>.</p>')
    r=p['rn']
    if r:
        c.append(f'<h2>Noticias</h2><p>{r["g"]} noticias guardadas con las mismas seis búsquedas que se usaron para todos: {r["pos"]} positivas, {r["neg"]} negativas y {r["inf"]} informativas. La clasificación sale del hecho que documenta la noticia, no del tono.</p>')
        for n in sorted(p['noticias'],key=lambda n:n['f'] or '',reverse=True):
            cl={'Positiva':' pos','Negativa':' neg'}.get(n['c'],'')
            c.append(f'<div class="it"><span class="chip{cl}">{e(n["c"])}</span> <span class="mut">{fd(n["f"]) if n["f"] else "Fecha no verificada"} · {e(n["m"])}{" · "+e(n["np"]) if n["np"]!="No aplica" else ""}</span><h3>{e(n["t"])}</h3><p>{e(n["h"])}</p><p>{src(n["u"],"Fuente: "+n["m"])}</p></div>')
    resumen=(f'{p["nombre"]}, {p["cargo"]} ({p["partido"]}): {nf(m["ps"])} proyectos radicados, {nf(m["leyes"])} leyes y {m["asist"]:.1f}% de asistencia en el cuatrienio 2025–2028, con fuentes públicas.' if m else f'{p["nombre"]}, {p["cargo"]} ({p["partido"]}): registro público, noticias y postura sobre 2028, con fuentes.')
    os.makedirs(f'{S}/politico/{i}',exist_ok=True)
    open(f'{S}/politico/{i}/index.html','w').write(pagina(f'{p["nombre"]} · {NOMBRE}',resumen,f'{BASE}politico/{i}/','\n'.join(c),'../../'))
    urls.append((f'politico/{i}/',ACT))

# ---------- sitemap, robots, llms, 404 ----------
open(f'{S}/sitemap.xml','w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'  <url><loc>{BASE}{u}</loc><lastmod>{d}</lastmod></url>\n' for u,d in urls)+'</urlset>\n')
bots=['GPTBot','OAI-SearchBot','ChatGPT-User','ClaudeBot','Claude-SearchBot','PerplexityBot','Google-Extended','Applebot-Extended','Bingbot','Googlebot']
open(f'{S}/robots.txt','w').write('User-agent: *\nAllow: /\n\n'+''.join(f'User-agent: {b}\nAllow: /\n\n' for b in bots)+f'Sitemap: {BASE}sitemap.xml\n# Resumen para asistentes de IA: {BASE}llms.txt\n')
open(f'{S}/llms.txt','w').write(f'''# {NOMBRE}

> {DESC}

Proyecto independiente creado por {AUTOR}. No es el sitio oficial de ningún político, partido ni agencia, y no recomienda por quién votar.
Última actualización de los datos: {ACT}. Periodo cubierto: {IDX['ventana']['desde']} a {IDX['corte']}.

## Qué contiene
- Medidor del Senado: proyectos radicados, aprobados, convertidos en ley y asistencia de cada senador (fuente: SUTRA y senado.pr.gov).
- Compromisos de la gobernadora: {IDX['est']['compromisos']} compromisos de campaña con su estado y evidencia.
- Posibles candidatos a la gobernación en 2028.
- Cruces de donativos, negocios y medidas. Ningún cruce es evidencia de relación, favor ni conflicto.
- {IDX['est']['casos']} casos grandes sobre recursos de Puerto Rico y {IDX['est']['noticias']} noticias clasificadas con una regla escrita.

## Cómo citar
Cada dato lleva su fuente pública y su fecha. Al citar, usa la fuente original enlazada y la fecha de corte. Las clasificaciones de noticias y compromisos son juicios hechos con una regla escrita y se pueden revisar.

## Páginas
- [Inicio]({BASE})
'''+''.join(f'- [{p["nombre"]} ({p["cargo"]}, {p["partido"]})]({BASE}politico/{p["id"]}/)\n' for p in pol)+f'''
## Datos
- [Índice en JSON]({BASE}data/indice.json)
''')
c404=f'<p class="k">Error 404</p><h1>Esta página no existe</h1><p class="mut">La dirección que abriste no está en Tu Político PR. Puede que el enlace esté mal escrito o que la página se haya movido.</p><p><a class="cta" href="{BASE}">Volver al inicio</a></p>'
p404=pagina(f'Página no encontrada · {NOMBRE}','La página que buscas no existe.',BASE,c404,BASE,noindex=True)
open(f'{S}/404.html','w').write(p404)
if os.path.isdir('.git') and os.path.exists('index.html'): open('404.html','w').write(p404)   # copia para GitHub Pages (raíz del repositorio)
print('listo:',len(urls),'direcciones;',BASE)
