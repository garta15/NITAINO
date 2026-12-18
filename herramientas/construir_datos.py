"""Convierte los 4 libros de Excel de tupolitico-pr en los archivos JSON de la página.

Uso:  python3 herramientas/construir_datos.py CARPETA_CON_LOS_EXCEL  [sitio/data]  [AAAA-MM-DD]

- Busca los libros por su nombre: *1-senado*, *2-gobernadora*, *3-cruces*, *4-noticias*.
- Las hojas se buscan por su nombre sin la fecha final (medidor_senado_15 -> medidor_senado).
- NO copia nombres de donantes privados: de las personas solo salen conteos y totales.
- El tercer argumento es la fecha de "última actualización" que muestra la página (por defecto, hoy).
"""
import sys,json,re,os,unicodedata,glob,datetime
import openpyxl
SRC=sys.argv[1]; OUT=sys.argv[2] if len(sys.argv)>2 else 'sitio/data'
HOY=sys.argv[3] if len(sys.argv)>3 else datetime.date.today().isoformat()
os.makedirs(OUT+'/politicos',exist_ok=True)
for f in glob.glob(OUT+'/politicos/*.json'): os.remove(f)
def load(pat):
    fs=sorted(glob.glob(os.path.join(SRC,pat)))
    if not fs: sys.exit('Falta el libro '+pat+' en '+SRC)
    wb=openpyxl.load_workbook(fs[-1],read_only=True,data_only=True); out={}
    for ws in wb:
        rows=list(ws.iter_rows(values_only=True))
        if not rows: continue
        h=[str(x) for x in rows[0]]
        out[re.sub(r'_(\d{1,2}|\d{4}-\d{2}-\d{2})$','',ws.title)]=[dict(zip(h,r)) for r in rows[1:] if any(v is not None for v in r)]
    return out
S,N,G,C=load('*1-senado*.xlsx'),load('*4-noticias*.xlsx'),load('*2-gobernadora*.xlsx'),load('*3-cruces*.xlsx')
def corte(rows,k='fecha_corte'):
    v=[str(r[k])[:10] for r in rows if r.get(k)]
    return max(v) if v else HOY
def norm(s): return re.sub(r'[^a-z ]','',''.join(c for c in unicodedata.normalize('NFD',str(s).lower()) if unicodedata.category(c)!='Mn')).strip()
def num(v):
    if v is None or v=='': return None
    try:
        f=float(str(v).replace(',',''))
        return int(f) if f==int(f) else round(f,2)
    except: return v
def slug(s): return re.sub(r'\s+','-',norm(s))
def urls(s): return re.findall(r'https?://[^\s|;,)]+(?:\)[^\s|;,)]*)?',s or '')
news_names=sorted(set(r['politico'] for r in N['tablero_noticias']))
P={}  # id -> dict
order=[]
def add(nombre,partido,cargo,grupo,escano=None,key=None):
    i=slug(nombre); P[i]=dict(id=i,nombre=nombre,partido=partido,cargo=cargo,grupo=grupo,escano=escano,key=key or norm(nombre)); order.append(i); return P[i]
sen_by_key={}
for r in S['medidor_senado']:
    ap,nom=[x.strip() for x in r['senador'].split(',')]
    k=norm(ap)
    disp=[n for n in news_names if norm(n).endswith(k) and norm(n).split()[0]==norm(nom).split()[0]]
    assert len(disp)==1,(r['senador'],disp)
    p=add(disp[0],r['partido'],'Senador(a)','senado',r['escano'],k); p['orden']=r['senador']; sen_by_key[k]=p
add('Jenniffer González Colón','PNP','Gobernadora','gobernadora')
add('Pablo José Hernández Rivera','PPD','Comisionado Residente en Washington y presidente del PPD','otro')
add('Juan Dalmau Ramírez','PIP','Secretario general del PIP; sin cargo electivo','otro')
add('Jesús Manuel Ortiz','PPD','Sin cargo electivo; abogado y consultor','otro')
def find(name):
    """match any name form to a politician id (or None)"""
    n=norm(name)
    if ',' in str(name):
        ap=norm(str(name).split(',')[0]); nom=norm(str(name).split(',')[1]).split()[0]
        for p in P.values():
            if p['grupo']=='senado' and p['key']==ap: return p['id']
            if norm(p['nombre']).endswith(ap) and norm(p['nombre']).split()[0]==nom: return p['id']
        return None
    for p in P.values():
        if norm(p['nombre'])==n: return p['id']
    for p in P.values():
        if p['grupo']=='senado' and n.endswith(p['key']) and n.split()[0]==norm(p['nombre']).split()[0]: return p['id']
    return None
for p in P.values():
    p.update(medidor=None,asistencia=[],beneficiarios=None,leyes=[],donativos=None,apellidos=None,negocios=[],cruces=[],vinculos=[],noticias=[],rn=None,candidato=None)
# ---- senado
ms={r['senador']:r for r in S['medidor_senado_metodo']}
for r in S['medidor_senado']:
    p=P[find(r['senador'])]; m=ms[r['senador']]
    pc=[num(r[k]) for k in ('pctl_pct_asistencia','pctl_proyectos_del_senado_como_autor','pctl_aprobadas_votacion_final_senado','pctl_convertidas_en_ley')]
    assert abs(sum(pc)/4-num(r['puntuacion_0_100']))<0.11,(r['senador'],pc)
    p['sutra_id']=r['sutra_id']
    p['medidor']=dict(autor=num(r['medidas_como_autor']),ps=num(r['proyectos_del_senado_como_autor']),otras=num(r['otras_medidas_como_autor']),coautor=num(r['medidas_como_coautor']),
        aprob=num(r['aprobadas_votacion_final_senado']),leyes=num(r['convertidas_en_ley']),dias=num(r['dias_sesion']),presente=num(r['presente']),ausente=num(r['ausente']),asist=num(r['pct_asistencia']),
        pct_aprob=num(r['pct_aprobadas_de_radicadas']),pctl=dict(asist=pc[0],ps=pc[1],aprob=pc[2],leyes=pc[3]),punt=num(r['puntuacion_0_100']),
        rcs=num(m['resoluciones_conjuntas_rcs_autor']),rs=num(m['resoluciones_rs_autor']),informe=num(m['ps_con_informe_positivo']),
        f=dict(autor=r['fuente_autor'],coautor=r['fuente_coautor'],ps=r['fuente_proyectos'],aprob=r['fuente_aprobadas'],leyes=r['fuente_leyes'],asist='http://senado.pr.gov/document_vault/asistencia_senadores/',rcs=m['fuente_rcs'],rs=m['fuente_rs']),
        f_asist_txt='senado.pr.gov, 4 PDF de asistencia de las sesiones ordinarias',corte=r['fecha_corte'])
for r in S['asistencia_por_sesion']:
    P[find(r['senador'])]['asistencia'].append(dict(sesion=r['sesion'],desde=r['desde'],hasta=r['hasta'],dias=num(r['dias_sesion']),presente=num(r['presente']),ausente=num(r['ausente']),fuente=r['fuente']))
CATS=['Individuos y familias','Pequeños negocios','Grandes empresas o inversionistas','Gobierno y administración','Mixto o no claro']
for r in S['beneficiario_por_senador']:
    P[find(r['senador'])]['beneficiarios']=dict(leyes=num(r['leyes_como_autor']),cats={c:num(r[c]) for c in CATS},fuente=r['fuente'],corte=r['fecha_corte'])
for r in S['beneficiario_prueba']:
    for a in re.split(r'\s*[;|]\s*',r['autores'] or ''):
        i=find(a) if ',' in a else None
        if i: P[i]['leyes'].append(dict(medida=r['medida'],grupo=r['grupo'],enlace=r['enlace'],cat=r['categoria'],razon=r['razon']))
for r in S['donantes_grandes_por_senador']:
    P[find(r['senador'])]['donativos']=dict(comite=r['comite_oce'],n19=num(r['donativos_1000_o_mas_desde_2019']),m19=num(r['monto_desde_2019']),n23=num(r['donativos_desde_2023']),m23=num(r['monto_desde_2023']),
        n25=num(r['donativos_2025_2026']),m25=num(r['monto_2025_2026']),nEnt=num(r['donativos_de_entidades']),mEnt=num(r['monto_de_entidades']),nota=r['nota'],fuente=r['fuente'],corte=r['fecha_corte'],entidades=[])
for r in S['donantes_entidades_detalle']:
    P[find(r['senador'])]['donativos']['entidades'].append(dict(entidad=r['entidad'],tipo=r['tipo'],monto=num(r['monto']),fecha=r['fecha']))
# ---- apellidos (solo totales)
ap=[]
for r in C['resumen_apellidos']:
    i=find(r['politico']); assert i,r['politico']
    d=dict(mismo=num(r['mismo_nombre']),mismo_m=num(r['mismo_nombre_monto']),dos=num(r['dos']),dos_m=num(r['dos_monto']),uno=num(r['uno']),uno_m=num(r['uno_monto']),resto=num(r['resto']),resto_m=num(r['resto_monto']),lista=r['lista'],corte=r['fecha_corte'])
    P[i]['apellidos']=d; ap.append(dict(id=i,nombre=P[i]['nombre'],partido=P[i]['partido'],**d))
# ---- cruces
def ids_in(pol):
    i=find(pol)
    if i: return [i]
    m=re.search(r'\((.*)\)',pol or '')
    out=[]
    if m:
        for a in m.group(1).split(','):
            k=norm(a)
            for p in P.values():
                if p['grupo']=='senado' and p['key']==k: out.append(p['id'])
    return out
cd=[]
for r in C['cruce_donantes_v2']:
    ids=ids_in(r['politico'])
    row=dict(grupo=r['grupo'],base=r['base_del_cruce'],politico=r['politico'],ids=ids,partido=r['partido'],sector=r['sector_donante'],donante=r['donante'],tipo=r['tipo_cruce'],detalle=r['detalle'],fecha=r['fecha_evento'],coinciden=r['coinciden'],titulo=r['lo_que_dice_el_titulo'],fuente=r['fuente'],nota=r['nota'],corte=r['fecha_corte'])
    cd.append(row)
    for i in ids: P[i]['cruces'].append(row)
ng=[]
for r in C['negocios_v2']:
    ids=ids_in(r['politico'])
    row=dict(grupo=r['grupo'],base=r['base_del_cruce'],politico=r['politico'],ids=ids,partido=r['partido'],negocio=r['negocio_o_interes'],tipo=r['tipo'],rol=r['rol'],fuente_tipo=r['fuente_tipo'],fuentes=urls(r['fuente_url']),leido=r['fecha_lectura'],medidas=r['medidas_que_tocan_la_industria'],donativo=r['donativo_del_negocio'],abst=r['abstenciones_encontradas'],nota=r['nota'],corte=r['fecha_corte'])
    ng.append(row)
    for i in ids: P[i]['negocios'].append(row)
# ---- casos + vinculos (sin nombres de personas)
vin={}
for r in N['tablero_vinculos']:
    if r['resultado']!='Coincide el nombre': continue
    i=find(r['politico']); assert i,r['politico']
    tot=num(re.sub(r'[^0-9.]','',str(r['total']).split('(')[0]))
    v=vin.setdefault((r['caso_id'],i),dict(caso=r['caso_id'],id=i,nombre=P[i]['nombre'],n=0,total=0,parcial=False,acto=r['acto_del_politico_sobre_el_caso'],fuente_rol=r['fuente_del_rol'],fuente_don='OCE, Consulta de donantes (donativos de $1,000 o más, 2019 en adelante)'))
    v['n']+=1; v['total']=round(v['total']+tot,2); v['parcial']|=('parcial' in str(r['total']))
vin=list(vin.values())
sin_coinc=sorted(r['caso_id'] for r in N['tablero_vinculos'] if r['resultado']=='No coincide')
casos=[]
for r in N['tablero_casos']:
    actos=[]
    for a in (r['politicos_con_acto_documentado'] or '').split(' | '):
        a=a.strip()
        if not a: continue
        u=urls(a); txt=re.sub(r'\s*—\s*https?://\S+','',a).strip()
        actos.append(dict(t=txt,u=u[0] if u else None,ids=[p['id'] for p in P.values() if norm(p['nombre']) in norm(txt)]))
    def srcs(s):
        out=[]
        for a in (s or '').split(' | '):
            u=urls(a)
            if u: out.append(dict(t=re.sub(r':?\s*https?://\S+','',a).strip(' :') or None,u=u[0]))
        return out
    casos.append(dict(id=r['id'],caso=r['caso'],recurso=r['recurso'],periodo=r['periodo'],que=r['que_paso'],oficial=r['lo_que_dicen_records_oficiales'],aleg=r['alegaciones_o_criticas'],actos=actos,
        loc=srcs(r['fuentes_locales']),intl=srcs(r['fuentes_internacionales']),fecha=str(r['fecha_ultimo_dato'])[:10],vinculos=[v for v in vin if v['caso']==r['id']],cruzado=(r['id'] in sin_coinc or any(v['caso']==r['id'] for v in vin))))
for v in vin: P[v['id']]['vinculos'].append(dict(v,caso_nombre=next(c['caso'] for c in casos if c['id']==v['caso'])))
for c in casos:
    for a in c['actos']:
        for i in a['ids']: P[i].setdefault('casos',[]).append(dict(caso=c['id'],nombre=c['caso'],t=a['t'],u=a['u']))
# ---- noticias
news=[]
for r in N['tablero_noticias']:
    i=find(r['politico']); assert i,r['politico']
    fr=str(r['fecha_publicacion'] or ''); m=re.match(r'\d{4}-\d{2}-\d{2}',fr)
    le=str(r['leido'] or '')
    row=dict(id=i,p=P[i]['nombre'],c=r['clasificacion'],np=r['nivel_de_prueba'],f=m.group(0) if m else None,m=r['medio'],tm=r['tipo_medio'],t=r['titular'],h=r['hecho_documentado'],pq=r['por_que_esa_clasificacion'],
        l=('Artículo leído' if le.startswith('sí') else 'No abrió; clasificada por el titular' if le.startswith('no abr') else 'Clasificada solo por el titular'),u=r['url'],q=r['consulta'])
    news.append(row); P[i]['noticias'].append(row)
from collections import Counter as _C
N_CARGO={}
for _r in N['tablero_noticias']: N_CARGO.setdefault(find(_r['politico']),_C())[_r['cargo']]+=1
N_CARGO={k:max(v,key=lambda x:(len(x),v[x])) for k,v in N_CARGO.items()}
for r in N['tablero_noticias_resumen']:
    i=find(r['politico']); assert i,r['politico']
    P[i]['rn']=dict(g=num(r['guardadas']),neg=num(r['negativas']),negof=num(r['negativas_con_hallazgo_oficial']),pos=num(r['positivas']),inf=num(r['informativas']),loc=num(r['locales']),intl=num(r['internacionales']))
    assert P[i]['rn']['g']==len(P[i]['noticias']),(r['politico'],P[i]['rn']['g'],len(P[i]['noticias']))
    if 'Independiente (' in r['partido']: P[i]['partido_nota']=r['partido']
    if P[i]['grupo']=='senado':
        cg=P[i]['noticias'][0]and N_CARGO[i]; P[i]['cargo']=cg[0].upper()+cg[1:]
# ---- gobernadora + candidatos
comp=[dict(id=r['id'],area=r['area'],c=r['compromiso'],fc=r['fuente_compromiso'],estado=r['estado'],ev=r['evidencia'],fe=r['fuente_evidencia'],ff=str(r['fecha_fuente'] or '')[:10] or None,corte=r['fecha_corte']) for r in G['gobernadora_compromisos']]
cands=[]
for r in G['candidatos_2028']:
    i=find(r['nombre']); assert i,r['nombre']
    d=dict(id=i,nombre=P[i]['nombre'],partido=r['partido'],cargo=r['cargo_actual'],decl=r['declaracion_2028'],fdecl=str(r['fecha_declaracion'])[:10],fuente_decl=r['fuente_declaracion'],r2024=r['resultado_2024'],f2024=urls(r['fuente_resultado_2024']),registro=r['registro_en_cargo_actual'],f_reg=r['fuente_registro'],corte=r['fecha_corte'])
    cands.append(d); P[i]['candidato']=d
    if P[i]['grupo']!='senado': P[i]['cargo']=r['cargo_actual']
# ---- escribir
def W(name,obj):
    with open(f'{OUT}/{name}','w') as f:
        if isinstance(obj,list): f.write('[\n'+',\n'.join(json.dumps(o,ensure_ascii=False) for o in obj)+'\n]\n')
        else: json.dump(obj,f,ensure_ascii=False,indent=1)
idx=[]
for i in order:
    p=P[i]; p.pop('key',None)
    m=p['medidor']
    idx.append(dict(id=i,nombre=p['nombre'],orden=p.get('orden') or p['nombre'],partido=p['partido'],cargo=p['cargo'],grupo=p['grupo'],escano=p['escano'],cand=bool(p['candidato']),
        m=m and {k:m[k] for k in ('autor','ps','coautor','aprob','leyes','asist','punt')},rn=p['rn'],don=p['donativos'] and dict(n=p['donativos']['n19'],m=p['donativos']['m19'])))
    W(f'politicos/{i}.json',p)
sen=[P[i]['medidor'] for i in order if P[i]['medidor']]
est=dict(senadores=len(sen),medidas=sum(m['autor'] for m in sen),ps=sum(m['ps'] for m in sen),aprob=sum(m['aprob'] for m in sen),leyes=sum(m['leyes'] for m in sen),compromisos=len(comp),noticias=len(news),casos=len(casos),politicos=len(P),dias=sen[0]['dias'])
from collections import Counter
fechas=[n['f'] for n in news if n['f']]
cortes=dict(senado=corte(S['medidor_senado']),donativos=corte(S['donantes_grandes_por_senador']),compromisos=corte(G['gobernadora_compromisos']),cruces=max(corte(C['cruce_donantes_v2']),corte(C['negocios_v2'])),apellidos=corte(C['resumen_apellidos']),noticias=max(max(fechas),corte(G['candidatos_2028'])))
W('indice.json',dict(proyecto='tupolitico-pr',actualizado=HOY,corte=max(cortes.values()),cortes=cortes,ventana=dict(desde=min(fechas),hasta=max(fechas)),est=est,politicos=idx))
W('noticias.json',news); W('compromisos.json',comp); W('candidatos.json',cands); W('casos.json',casos)
W('cruces.json',dict(donantes=cd,negocios=ng,apellidos=ap))
print(est); print(Counter(c['estado'] for c in comp)); print(len(cd),len(ng),len(ap),len(vin))
print([(i,len(P[i]['leyes']),P[i]['beneficiarios'] and P[i]['beneficiarios']['leyes']) for i in order[:28] if len(P[i]['leyes'])!=(P[i]['beneficiarios'] or {}).get('leyes')][:30])
print([(r['politico'],r['ids']) for r in cd if len(r['ids'])!=1][:5],[(r['politico']) for r in ng if not r['ids']])
