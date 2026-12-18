/* tupolitico-pr: secciones de datos. Los datos viven en data/*.json (un archivo por político en data/politicos/). */
(()=>{
const R=matchMedia('(prefers-reduced-motion: reduce)').matches;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const MO=['ene.','feb.','mar.','abr.','may.','jun.','jul.','ago.','sep.','oct.','nov.','dic.'];
const fd=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s||'');return m?`${+m[3]} ${MO[m[2]-1]} ${m[1]}`:(s||'sin fecha')};
const pl=(n,s,p)=>`${Number(n).toLocaleString('en-US')} ${n===1?s:p}`;
const nf=n=>n==null?'—':Number(n).toLocaleString('en-US',{maximumFractionDigits:2});
const usd=n=>n==null?'—':'$'+Number(n).toLocaleString('en-US',{maximumFractionDigits:0});
const isUrl=u=>/^https?:\/\//.test(u||'');
const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch(e){return 'fuente'}};
const src=(u,t)=>isUrl(u)?`<a class="srcl" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t||('Fuente: '+host(u)))} ↗</a>`:(u?`<span class="stamp">Fuente: ${esc(u)}</span>`:'');
const get=p=>fetch(p).then(r=>{if(!r.ok)throw new Error(p);return r.json()});
const ls={get:(k,d)=>{try{const v=localStorage.getItem('tp.'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem('tp.'+k,JSON.stringify(v))}catch(e){}}};

/* ---------- estado que sobrevive a una recarga ---------- */
const st=Object.assign({pol:'',cq:'',cpart:'Todos',csort:'orden',cdir:1,nc:'Todas',npol:'',nn:12,kest:'Todos',karea:'',kn:8,xd:'Todos',xn:'Con hallazgo'},ls.get('st',{}));
const save=()=>ls.set('st',st);
try{window.claude?.hot?.snapshot(()=>st)}catch(e){}

/* ---------- reveals, títulos partidos, contadores ---------- */
let io=null;
const count=el=>{const n=+el.dataset.count,dec=(el.dataset.count.split('.')[1]||'').length,t0=performance.now(),d=1500;
  const f=now=>{const p=clamp((now-t0)/d),v=n*(1-Math.pow(1-p,3));el.textContent=(el.dataset.pre||'')+(dec?v.toFixed(dec):Math.round(v).toLocaleString('en-US'))+(el.dataset.suf||'');if(p<1)requestAnimationFrame(f)};
  el.textContent='0';requestAnimationFrame(f)};
if(!R&&'IntersectionObserver' in window){
  $$('.band h2').forEach(h=>{const w=h.textContent.trim().split(/\s+/);h.innerHTML=w.map((x,i)=>`<span class="sw"><span style="--d:${(i*.06).toFixed(2)}s">${esc(x)}</span></span>`).join(' ');h.classList.add('split')});
  io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;const t=e.target;io.unobserve(t);
    if(t.dataset.count){count(t);return}
    if(t.classList.contains('log')){[...t.children].forEach(li=>li.classList.remove('pre'));return}
    t.classList.add('vis')}),{threshold:.12});
}
const watch=root=>{const els=[...root.querySelectorAll('.rv,.split,[data-count]')];if(root.matches&&root.matches('.rv,.split'))els.push(root);
  els.forEach((el,i)=>{if(io){if(el.classList.contains('rv')&&el.parentElement.matches('.met,.cards2'))el.style.setProperty('--d',(([...el.parentElement.children].indexOf(el))*.09).toFixed(2)+'s');io.observe(el)}else el.classList.add('vis')})};
watch(document.body);
const logIn=ol=>{if(R||!io)return;[...ol.children].forEach((li,i)=>{li.classList.add('pre');li.style.transitionDelay=Math.min(i,10)*.05+'s'});
  const r=ol.getBoundingClientRect();if(r.top<innerHeight&&r.bottom>0)requestAnimationFrame(()=>requestAnimationFrame(()=>[...ol.children].forEach(li=>li.classList.remove('pre'))));else io.observe(ol)};

/* ---------- mostrar / ocultar secciones ---------- */
const hidden=ls.get('hide',{});
$$('.tg').forEach(b=>{const id=b.dataset.tg,body=$(`[data-body="${id}"]`);
  const set=h=>{body.hidden=h;b.setAttribute('aria-expanded',!h);b.textContent=h?'Mostrar sección':'Ocultar sección'};
  set(!!hidden[id]);b.addEventListener('click',()=>{hidden[id]=!body.hidden;ls.set('hide',hidden);set(hidden[id])})});
const openSec=id=>{const b=$(`.tg[data-tg="${id}"]`);if(b&&b.getAttribute('aria-expanded')==='false')b.click()};

const pills=(el,opts,cur,on)=>{el.innerHTML=opts.map(o=>`<button type="button" aria-pressed="${o===cur}" data-v="${esc(o)}">${esc(o)}</button>`).join('');
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;on(b.dataset.v)}};
const fact=(v,label,o={})=>`<div><b ${o.na?'class="na"':`data-count="${v}"${o.suf?` data-suf="${o.suf}"`:''}${o.pre?` data-pre="${o.pre}"`:''}`}>${o.na?esc(v):(o.pre||'')+nf(v)+(o.suf||'')}</b><span>${esc(label)}</span>${o.src?`<small>${o.src}</small>`:''}</div>`;
const chipC=c=>`<span class="chip ${c==='Positiva'?'pos':c==='Negativa'?'neg':''}">${esc(c)}</span>`;
const newsLi=(n,withPol)=>`<li><time ${n.f?`datetime="${n.f}"`:''}>${n.f?fd(n.f):'Fecha no verificada'}</time><div>
  <div class="item meta" style="padding:0;border:0">${chipC(n.c)}${n.np&&n.np!=='No aplica'?`<span class="chip">${esc(n.np)}</span>`:''}<span>${esc(n.m)}${n.tm==='internacional'?' · internacional':''}</span></div>
  ${withPol?`<button class="lnk" type="button" data-pol="${n.id}" style="margin-top:6px">${esc(n.p)}</button>`:''}
  <h3>${esc(n.t)}</h3><p>${esc(n.h)}</p>
  <p style="font-size:14px"><b>Por qué esa clasificación:</b> ${esc(n.pq)} · ${esc(n.l)}.</p>${src(n.u,'Fuente: '+n.m)}</div></li>`;

/* =================== carga =================== */
let IDX=null,NEWS=null,cache={};
const fail=(el,e)=>{el.innerHTML='<p class="loading">No se pudieron cargar los datos de esta sección. Recarga la página.</p>';console.error(e)};

get('data/indice.json').then(d=>{IDX=d;drawEst();drawCmp();drawSel();boot()}).catch(e=>fail($('#cmpb'),e));

function drawEst(){const e=IDX.est;
  $('#est').innerHTML=fact(e.politicos,'políticos con ficha')+fact(e.ps,'proyectos del Senado radicados por los 28 senadores')+fact(e.leyes,'medidas de senadores convertidas en ley')+fact(e.compromisos,'compromisos de la gobernadora revisados')+fact(e.noticias,'noticias clasificadas')+fact(e.casos,'casos grandes sobre recursos del país');
  $('#estStamp').innerHTML=`Fuentes: SUTRA, senado.pr.gov, Oficina del Contralor Electoral, registros de la Contralora y de Justicia, y prensa. Senado al ${fd(IDX.cortes.senado)}; donativos y compromisos al ${fd(IDX.cortes.donativos)}; cruces al ${fd(IDX.cortes.cruces)}; noticias al ${fd(IDX.cortes.noticias)}.`;
  $('#updDate').textContent=fd(IDX.actualizado||IDX.corte);
  $('#updTxt').textContent=`Los datos se actualizan a mano cada cierto tiempo, no en vivo. Este corte cubre del ${fd(IDX.ventana.desde)} al ${fd(IDX.corte)}; cada sección dice hasta qué fecha llega su dato.`;
  $$('.live').forEach(a=>a.lastChild.textContent='Corte: '+fd(IDX.corte));
  watch($('#est'))}

/* ---------- comparador ---------- */
const COLS=[['orden','Senador',0],['partido','Partido',0],['ps','Proyectos radicados',1],['aprob','Aprobados por el Senado',1],['leyes','Convertidos en ley',1],['asist','Asistencia',1],['punt','Puntuación 0–100',1]];
function drawCmp(){
  const sen=IDX.politicos.filter(p=>p.grupo==='senado');
  const parts=['Todos',...new Set(sen.map(p=>p.partido))];if(!parts.includes(st.cpart))st.cpart='Todos';
  pills($('#cpart'),parts,st.cpart,v=>{st.cpart=v;save();drawCmp()});
  $('#cq').value=st.cq;
  $('#cmph').innerHTML=COLS.map(([k,l])=>`<th scope="col"><button type="button" data-k="${k}" ${st.csort===k?`aria-sort="${st.cdir>0?'ascending':'descending'}"`:''}>${l}</button></th>`).join('');
  $('#csortm').innerHTML=COLS.map(([k,l,n])=>`<option value="${k}" ${st.csort===k?'selected':''}>Ordenar: ${l}${n?' (mayor primero)':' (A–Z)'}</option>`).join('');
  const max={};['ps','aprob','leyes'].forEach(k=>max[k]=Math.max(...sen.map(p=>p.m[k])));
  const q=st.cq.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const nz=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  let rows=sen.filter(p=>(st.cpart==='Todos'||p.partido===st.cpart)&&(!q||nz(p.nombre+' '+p.escano).includes(q)));
  const val=p=>st.csort==='orden'?nz(p.orden):st.csort==='partido'?p.partido:p.m[st.csort];
  rows.sort((a,b)=>{const x=val(a),y=val(b);return (x<y?-1:x>y?1:nz(a.orden).localeCompare(nz(b.orden)))*st.cdir});
  const cell=(p,k,l,key)=>`<td data-l="${l}" class="${key?'key':''}"><b>${k==='asist'?p.m[k].toFixed(1)+'%':nf(p.m[k])}</b><i class="bar" style="--w:${(k==='asist'||k==='punt'?p.m[k]:p.m[k]/max[k]*100).toFixed(1)}%"></i></td>`;
  $('#cmpb').innerHTML=rows.length?rows.map(p=>`<tr><td><button class="lnk" type="button" data-pol="${p.id}">${esc(p.nombre)}</button><small>${esc(p.escano)}</small></td><td data-l="Partido"><span class="chip">${esc(p.partido)}</span></td>${cell(p,'ps','Proyectos radicados')}${cell(p,'aprob','Aprobados por el Senado')}${cell(p,'leyes','Convertidos en ley',1)}${cell(p,'asist','Asistencia')}${cell(p,'punt','Puntuación 0–100',1)}</tr>`).join(''):'<tr><td class="loading">Ningún senador coincide con esa búsqueda.</td></tr>';
  $('#cmpStamp').innerHTML=`${rows.length} de ${sen.length} senadores. Fuente: <a href="https://sutra.oslpr.org/medidas?cuatrienio_id=2025" target="_blank" rel="noopener noreferrer">SUTRA ↗</a> (medidas) y <a href="http://senado.pr.gov/document_vault/asistencia_senadores/" target="_blank" rel="noopener noreferrer">senado.pr.gov ↗</a> (asistencia). Datos al ${fd(IDX.cortes.senado)}. La barra de cada columna compara con el valor más alto del Senado; en asistencia y puntuación va de 0 a 100.`;
}
$('#cmph').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k,num=COLS.find(c=>c[0]===k)[2];
  if(st.csort===k)st.cdir*=-1;else{st.csort=k;st.cdir=num?-1:1}save();drawCmp()});
$('#csortm').addEventListener('change',e=>{const k=e.target.value;st.csort=k;st.cdir=COLS.find(c=>c[0]===k)[2]?-1:1;save();drawCmp()});
$('#cq').addEventListener('input',e=>{st.cq=e.target.value;save();drawCmp()});

/* ---------- selector y ficha ---------- */
function drawSel(){const g=(t,f)=>`<optgroup label="${t}">${IDX.politicos.filter(f).sort((a,b)=>a.orden.localeCompare(b.orden,'es')).map(p=>`<option value="${p.id}">${esc(p.nombre)} · ${esc(p.partido)}</option>`).join('')}</optgroup>`;
  $('#fsel').innerHTML='<option value="">Escoge un político…</option>'+g('Gobernadora',p=>p.grupo==='gobernadora')+g('Senado',p=>p.grupo==='senado')+g('Otros posibles candidatos de 2028',p=>p.grupo==='otro');
  $('#npol').innerHTML='<option value="">Todos los políticos</option>'+IDX.politicos.slice().sort((a,b)=>a.nombre.localeCompare(b.nombre,'es')).map(p=>`<option value="${p.id}">${esc(p.nombre)}</option>`).join('')}
$('#fsel').addEventListener('change',e=>showPol(e.target.value,false));
document.addEventListener('click',e=>{const b=e.target.closest('[data-pol]');if(b){e.preventDefault();showPol(b.dataset.pol,true)}});
function showPol(id,scroll){
  st.pol=id;save();$('#fsel').value=id;const box=$('#ficha');
  if(!id){box.innerHTML='';return}
  openSec('fichas');
  if(scroll){let n=0;const go=()=>{if(document.body.classList.contains('locked')&&n++<80)return setTimeout(go,300);$('#fichas').scrollIntoView({behavior:R?'auto':'smooth',block:'start'})};go()}
  try{if(location.hash!=='#p-'+id)history.replaceState(null,'','#p-'+id)}catch(e){}
  box.innerHTML='<p class="loading">Cargando ficha…</p>';
  (cache[id]||(cache[id]=get(`data/politicos/${id}.json`))).then(p=>{if(st.pol===id){box.innerHTML=ficha(p);watch(box)}}).catch(e=>fail(box,e))}

const blk=(t,badge,html,open)=>`<details class="blk"${open?' open':''}><summary>${t}<span class="bd">${badge||''}</span></summary><div class="bb">${html}</div></details>`;
const NA=t=>`<p class="note">${t}</p>`;
const WARN='<div class="warn sm" role="note"><p><b>Un cruce no es una prueba.</b> Que los datos coincidan no demuestra relación, favor ni conflicto. Se dice por qué se juntaron, y nada más.</p></div>';
function ficha(p){
  const m=p.medidor,ini=p.nombre.split(/\s+/).filter(w=>/^[A-ZÁÉÍÓÚÑ]/.test(w)).map(w=>w[0]);
  let h=`<div class="fhead"><div class="mono" aria-hidden="true">${esc(ini[0]+(ini.length>1?ini[ini.length-2>0?ini.length-2:1]:''))}</div><div><h3>${esc(p.nombre)}</h3><p>${esc(p.cargo)}${p.escano?' · '+esc(p.escano):''} · <span class="chip">${esc(p.partido)}</span>${p.partido_nota?' · '+esc(p.partido_nota.replace(/^Independiente\s*/,'').replace(/[()]/g,'')):''}</p></div></div>`;
  /* 1. cifras clave */
  if(m){h+=blk('Cifras clave','Senado · al '+fd(m.corte),
    `<div class="facts six">${fact(m.ps,'proyectos del Senado como autor',{src:src(m.f.ps,'SUTRA')})}${fact(m.aprob,'aprobados en votación final',{src:src(m.f.aprob,'SUTRA')})}${fact(m.leyes,'convertidos en ley',{src:src(m.f.leyes,'SUTRA')})}${fact(m.asist,`asistencia: ${m.presente} de ${m.dias} días de sesión`,{suf:'%',src:src(m.f.asist,'senado.pr.gov')})}${fact(m.coautor,'medidas como coautor',{src:src(m.f.coautor,'SUTRA')})}${fact(m.punt,'puntuación de 0 a 100 dentro del Senado')}</div>
    <p class="note" style="margin-top:14px">En total radicó ${pl(m.autor,'medida','medidas')} como autor: ${pl(m.ps,'proyecto','proyectos')}, ${pl(m.rcs,'resolución conjunta','resoluciones conjuntas')} y ${pl(m.rs,'resolución del Senado','resoluciones del Senado')}${m.autor-m.ps-m.rcs-m.rs>0?`, más ${pl(m.autor-m.ps-m.rcs-m.rs,'medida de otro tipo','medidas de otro tipo')}`:''}. ${m.informe} de sus proyectos ${m.informe===1?'tiene':'tienen'} informe positivo de comisión. ${p.candidato&&/presidente del Senado/i.test(p.candidato.cargo)?'Como presidente del Senado firma medidas por petición y de la presidencia, lo que eleva sus conteos.':''}</p>
    <p class="k" style="margin-top:18px">Cómo queda frente a los otros 27 senadores (percentil)</p>
    <div class="rows">${[['asist','Asistencia'],['ps','Proyectos radicados'],['aprob','Aprobados'],['leyes','Leyes']].map(([k,l])=>`<div class="br"><span>${l}</span><span class="tr"><i style="--w:${m.pctl[k]}%"></i></span><b>${m.pctl[k].toFixed(0)}</b></div>`).join('')}<div class="br key"><span>Puntuación (promedio de las cuatro)</span><span class="tr"><i style="--w:${m.punt}%"></i></span><b>${m.punt.toFixed(1)}</b></div></div>
    <p class="note">Percentil 50 quiere decir que está en la mitad del Senado en ese renglón. No mide la calidad de las medidas.</p>`,true)}
  else h+=blk('Cifras clave','',NA(p.grupo==='gobernadora'?'No es senadora, así que el medidor del Senado no aplica. Su registro se mide con los 45 compromisos de campaña: <a class="srcl" href="#gobernadora">ver los compromisos</a>.':'No ocupa un escaño en el Senado de Puerto Rico, así que el medidor del Senado no aplica.')+(p.candidato?`<dl class="dl"><dt>Registro en su cargo actual</dt><dd>${esc(p.candidato.registro)} ${src(p.candidato.f_reg)}</dd></dl><p class="stamp">Datos al ${fd(p.candidato.corte)}.</p>`:''),true);
  /* 2. asistencia */
  h+=blk('Asistencia por sesión',m?m.asist.toFixed(1)+'%':'No aplica',p.asistencia.length?`<div class="rows">${p.asistencia.map(a=>`<div class="br"><span>${esc(a.sesion)} <small style="color:var(--mut)">(${fd(a.desde)} – ${fd(a.hasta)})</small></span><span class="tr"><i style="--w:${(a.presente/a.dias*100).toFixed(1)}%"></i></span><b>${a.presente}/${a.dias}</b></div>`).join('')}</div><p class="stamp">Días presente de los días de sesión. ${src(p.asistencia[0].fuente,'Informes de asistencia del Senado')}</p>`:NA('No aplica: la asistencia que se mide es la de las sesiones del Senado.'));
  /* 3. leyes por beneficiario */
  const b=p.beneficiarios;
  if(b){const tot=Object.values(b.cats).reduce((a,x)=>a+x,0)||1,ley=p.leyes.filter(l=>l.grupo==='Ley'),ap=p.leyes.filter(l=>l.grupo!=='Ley');
    h+=blk('A quién benefician sus leyes',b.leyes+' leyes',b.leyes?`<div class="rows">${Object.entries(b.cats).map(([c,n],i)=>`<div class="br ${i===0?'key':''}"><span>${esc(c)}</span><span class="tr"><i style="--w:${(n/tot*100).toFixed(1)}%"></i></span><b>${n}</b></div>`).join('')}</div>
      <p class="note">Clasificación hecha solo con el título de cada ley; es una prueba y se puede revisar. Fuente: SUTRA, al ${fd(b.corte)}.</p>
      <details class="blk"><summary>Ver las ${ley.length} leyes</summary><div class="bb">${ley.map(l=>`<div class="item"><div class="meta"><span class="chip">${esc(l.cat)}</span>${src(l.enlace,l.medida+' en SUTRA')}</div><p>${esc(l.razon)}</p></div>`).join('')}</div></details>
      ${ap.length?`<details class="blk"><summary>Aprobadas por el Senado que aún no son ley (muestra)<span class="bd">${ap.length}</span></summary><div class="bb">${ap.map(l=>`<div class="item"><div class="meta"><span class="chip">${esc(l.cat)}</span>${src(l.enlace,l.medida+' en SUTRA')}</div><p>${esc(l.razon)}</p></div>`).join('')}</div></details>`:''}`:NA('No tiene leyes como autor al corte, así que no hay nada que clasificar.'))}
  else h+=blk('A quién benefician sus leyes','No aplica',NA('No aplica: esta clasificación se hizo con las leyes de autoría de los senadores.'));
  /* 4. donativos */
  const d=p.donativos,a=p.apellidos;
  let dh='';
  if(d){dh+=`<div class="facts six">${fact(d.n19,'donativos de $1,000 o más desde 2019')}${fact(Math.round(d.m19),'monto desde 2019',{pre:'$'})}${fact(d.n25,'donativos en 2025–2026')}${fact(Math.round(d.m25),'monto en 2025–2026',{pre:'$'})}${fact(d.nEnt,'donativos de comités u organizaciones')}${fact(Math.round(d.mEnt),'monto de comités u organizaciones',{pre:'$'})}</div>
    <p class="note" style="margin-top:14px">${esc(d.nota||'')} Comité: ${esc(d.comite)}.</p>`;
    if(d.entidades.length){const by={};d.entidades.forEach(e=>{(by[e.entidad]=by[e.entidad]||{t:e.tipo,m:0,n:0}).m+=e.monto;by[e.entidad].n++});
      dh+=`<table class="mini"><thead><tr><th>Comité u organización donante</th><th>Tipo</th><th>Donativos</th><th>Total</th></tr></thead><tbody>${Object.entries(by).sort((x,y)=>y[1].m-x[1].m).map(([n,v])=>`<tr><td>${esc(n)}</td><td data-l="Tipo">${esc(v.t)}</td><td data-l="Donativos">${v.n}</td><td data-l="Total">${usd(v.m)}</td></tr>`).join('')}</tbody></table>`}
    else dh+=NA('No aparecen comités ni organizaciones entre sus donativos de $1,000 o más.');
    dh+=`<p class="stamp">Fuente: ${esc(d.fuente)}. Datos al ${fd(d.corte)}. De las personas privadas que donaron solo se muestran totales.</p>`}
  else if(a)dh+=`<div class="facts six">${fact(a.mismo+a.dos+a.uno+a.resto,'donativos de $1,000 o más en la lista de la OCE')}${fact(Math.round(a.mismo_m+a.dos_m+a.uno_m+a.resto_m),'monto total',{pre:'$'})}</div><p class="stamp" style="margin-top:12px">Fuente: Oficina del Contralor Electoral, consulta de donantes. Lista ${esc(a.lista)} al ${fd(a.corte)}. Solo totales.</p>`;
  else dh+=NA('No se recopiló su lista de donativos en este corte.');
  if(a)dh+=`<p class="k" style="margin-top:18px">Donantes que comparten nombre o apellidos</p>${WARN}<div class="rows">${[['Mismo nombre que el político',a.mismo,a.mismo_m],['Los dos apellidos',a.dos,a.dos_m],['Un apellido',a.uno,a.uno_m],['Resto de los donantes',a.resto,a.resto_m]].map(([l,n,mm])=>`<div class="br"><span>${l}</span><span class="tr"><i style="--w:${((n/((a.mismo+a.dos+a.uno+a.resto)||1))*100).toFixed(1)}%"></i></span><b>${nf(n)}</b></div><p class="stamp" style="margin:-6px 0 4px">${usd(mm)}</p>`).join('')}</div><p class="note">Compartir un apellido no significa ser familia. Sin nombres de donantes.</p>`;
  h+=blk('Donativos',d?usd(d.m19)+' desde 2019':a?usd(a.mismo_m+a.dos_m+a.uno_m+a.resto_m):'Sin datos',dh);
  /* 5. negocios */
  h+=blk('Negocios e ingresos propios',p.negocios.length?p.negocios[0].grupo==='Ninguno encontrado'?'Ninguno encontrado':p.negocios.length+(p.negocios.length>1?' registros':' registro'):'No se buscó',p.negocios.length?WARN+p.negocios.map(negItem).join(''):NA('No se buscaron negocios para este político en este corte.'));
  /* 6. cruces */
  const nx=p.cruces.length+p.vinculos.length;
  h+=blk('Cruces de donantes con medidas, contratos y casos',nx?nx+' cruces':'Ninguno',nx?WARN+p.cruces.map(x=>cruceItem(x,false)).join('')+p.vinculos.map(v=>`<div class="item"><div class="meta"><span class="chip">Coincide el nombre</span><span>Caso ${esc(v.caso)}</span></div><h4>${esc(v.caso_nombre)}</h4><p>${v.n} ${v.n>1?'personas nombradas':'persona nombrada'} en noticias del caso ${v.n>1?'tienen':'tiene'} el mismo nombre que donantes de su comité: ${usd(v.total)} en total${v.parcial?' (lista parcial)':''}. La OCE no muestra patrono ni empresa del donante, así que no se puede confirmar que sea la misma persona.</p><p><b>Acto del político sobre el caso:</b> ${esc(v.acto)}</p>${src(v.fuente_rol,'Fuente del caso')}</div>`).join(''):NA('No salió ningún cruce para este político con las reglas usadas.'));
  /* 7. casos */
  const cs=p.casos||[];
  h+=blk('Actos documentados en casos grandes',cs.length?cs.length+'':'Ninguno',cs.length?cs.map(c=>`<div class="item"><div class="meta"><span class="chip">${esc(c.caso)}</span></div><h4>${esc(c.nombre)}</h4><p>${esc(c.t)}</p>${src(c.u)}</div>`).join(''):NA('No aparece con un acto documentado en los 12 casos revisados.'));
  /* 8. noticias */
  const r=p.rn,ns=p.noticias.slice().sort((x,y)=>(y.f||'').localeCompare(x.f||''));
  h+=blk('Noticias',r?`${r.pos} positivas · ${r.neg} negativas · ${r.inf} informativas`:'',r?`<p class="note">${r.g} noticias guardadas (${r.loc} locales, ${r.intl} internacionales) con las mismas seis búsquedas que se usaron para todos. ${r.neg?`De las ${r.neg} negativas, ${r.negof} ${r.negof===1?'tiene':'tienen'} hallazgo oficial; el resto son alegaciones o denuncias sin resolver.`:''}</p><ol class="log">${ns.map(n=>newsLi(n,false)).join('')}</ol>`:NA('No hay noticias guardadas.'));
  /* 9. 2028 */
  const c=p.candidato;
  h+=blk('Hacia 2028',c?'Posible candidato':'No está en la lista',c?`<dl class="dl"><dt>Qué ha dicho</dt><dd>${esc(c.decl)} <span class="stamp">(${fd(c.fdecl)})</span> ${src(c.fuente_decl)}</dd><dt>Resultado en 2024</dt><dd>${esc(c.r2024)} ${c.f2024.map(u=>src(u)).join(' ')}</dd></dl><p class="stamp">Datos al ${fd(c.corte)}.</p>`:NA('No figura entre los seis posibles candidatos a la gobernación que se revisaron.'));
  return h}
function negItem(x){return `<div class="item"><div class="meta"><span class="chip">${esc(x.grupo)}</span><span>${esc(x.tipo||'')}</span></div><h4>${esc(x.negocio)}</h4>
  <dl class="dl">${x.rol?`<dt>Rol</dt><dd>${esc(x.rol)}</dd>`:''}<dt>Medidas del mismo sector</dt><dd>${esc(x.medidas)}</dd><dt>¿El negocio donó?</dt><dd>${esc(x.donativo)}</dd><dt>Abstenciones</dt><dd>${esc(x.abst)}</dd><dt>Base del cruce</dt><dd>${esc(x.base)}</dd>${x.nota?`<dt>Nota</dt><dd>${esc(x.nota)}</dd>`:''}</dl>
  <div class="meta">${x.fuentes.map(u=>src(u)).join('')}<span>${esc(x.fuente_tipo||'')} · leído el ${fd(x.leido)}</span></div></div>`}
function cruceItem(x,withPol){return `<div class="item"><div class="meta"><span class="chip">${esc(x.grupo)}</span><span>${esc(x.tipo)} · ${esc(x.sector)}</span><span>${esc(x.fecha||'')}</span></div>
  ${withPol?`<h4>${x.ids.length===1?`<button class="lnk" type="button" data-pol="${x.ids[0]}">${esc(x.politico)}</button>`:esc(x.politico)} <span class="chip">${esc(x.partido)}</span></h4>`:''}
  <dl class="dl">${x.donante?`<dt>Donativos</dt><dd>${esc(x.donante)}</dd>`:''}<dt>Con qué se cruzó</dt><dd>${esc(x.detalle)}</dd><dt>¿Coinciden?</dt><dd>${esc(x.coinciden)}${x.titulo?'. '+esc(x.titulo):''}</dd><dt>Base del cruce</dt><dd>${esc(x.base)}</dd>${x.nota?`<dt>Nota</dt><dd>${esc(x.nota)}</dd>`:''}</dl>
  <div class="meta">${src(x.fuente)}<span>Datos al ${fd(x.corte)}</span></div></div>`}

/* ---------- gobernadora ---------- */
let COMP=null;const EST=['Cumplido','En proceso','Sin evidencia','No cumplido al corte'];
get('data/compromisos.json').then(d=>{COMP=d;
  const n=e=>d.filter(c=>c.estado===e).length;
  $('#kfacts').innerHTML=fact(n(EST[0]),'cumplidos')+fact(n(EST[1]),'en proceso')+fact(n(EST[2]),'sin evidencia pública encontrada')+fact(n(EST[3]),'no cumplido al corte');
  $('#kstack').innerHTML=EST.map((e,i)=>`<i class="s${i}" style="width:${n(e)/d.length*100}%" title="${e}: ${n(e)}"></i>`).join('');
  $('#klegend').innerHTML=EST.map((e,i)=>`<span class="s${i}"><i></i>${e}: ${n(e)}</span>`).join('');
  $('#karea').innerHTML='<option value="">Todas las áreas</option>'+[...new Set(d.map(c=>c.area))].map(a=>`<option ${a===st.karea?'selected':''}>${esc(a)}</option>`).join('');
  watch($('#kfacts'));drawK()}).catch(e=>fail($('#klist'),e));
function drawK(){pills($('#kest'),['Todos',...EST],st.kest,v=>{st.kest=v;st.kn=8;save();drawK()});
  const it=COMP.filter(c=>(st.kest==='Todos'||c.estado===st.kest)&&(!st.karea||c.area===st.karea));
  $('#klist').innerHTML=it.length?it.slice(0,st.kn).map(c=>`<div class="item"><div class="meta"><span class="chip ${c.estado==='Cumplido'?'ok':c.estado==='No cumplido al corte'?'neg':''}">${esc(c.estado)}</span><span>${esc(c.area)} · ${esc(c.id)}</span></div><h4>${esc(c.c)}</h4><p>${esc(c.ev)}</p><div class="meta">${src(c.fe,'Evidencia: '+host(c.fe))}${src(c.fc,'Compromiso: '+host(c.fc))}<span>Fuente del ${fd(c.ff)} · revisado el ${fd(c.corte)}</span></div></div>`).join(''):'<p class="loading">Ningún compromiso con ese filtro.</p>';
  const m=$('#kmore');m.hidden=it.length<=st.kn;m.textContent=`Ver más compromisos (${Math.max(0,it.length-st.kn)} más)`}
$('#karea').addEventListener('change',e=>{st.karea=e.target.value;st.kn=8;save();drawK()});
$('#kmore').addEventListener('click',()=>{st.kn+=12;save();drawK()});

/* ---------- 2028 ---------- */
get('data/candidatos.json').then(d=>{$('#cands').innerHTML=d.map(c=>`<article class="cardx rv"><span class="chip">${esc(c.partido)}</span><h3 style="margin-top:8px">${esc(c.nombre)}</h3><p>${esc(c.cargo)}</p>
  <h4>Qué ha dicho sobre 2028 · ${fd(c.fdecl)}</h4><p>${esc(c.decl)}</p>${src(c.fuente_decl)}
  <h4>Resultado en 2024</h4><p>${esc(c.r2024)}</p>${c.f2024.map(u=>src(u)).join(' ')}
  <h4>Registro en su cargo actual</h4><p>${esc(c.registro)}</p>${src(c.f_reg)}
  <p class="stamp">Datos al ${fd(c.corte)}.</p><button class="btn" type="button" data-pol="${c.id}">Ver ficha completa</button></article>`).join('');watch($('#cands'))}).catch(e=>fail($('#cands'),e));

/* ---------- cruces ---------- */
let X=null;
get('data/cruces.json').then(d=>{X=d;$('#xdn').textContent=d.donantes.length+' cruces';$('#xnn').textContent=d.negocios.length+' registros';$('#xan').textContent=d.apellidos.length+' políticos';drawXD();drawXN();
  $('#xal').innerHTML=`<table class="mini"><thead><tr><th>Político</th><th>Mismo nombre</th><th>Dos apellidos</th><th>Un apellido</th><th>Resto</th></tr></thead><tbody>${d.apellidos.map(a=>`<tr><td><button class="lnk" type="button" data-pol="${a.id}">${esc(a.nombre)}</button></td>${[['Mismo nombre',a.mismo,a.mismo_m],['Dos apellidos',a.dos,a.dos_m],['Un apellido',a.uno,a.uno_m],['Resto',a.resto,a.resto_m]].map(([l,n,m])=>`<td data-l="${l}">${nf(n)}<small style="display:block;color:var(--mut)">${usd(m)}</small></td>`).join('')}</tr>`).join('')}</tbody></table><p class="stamp">Donativos de $1,000 o más, desde 2019. Fuente: Oficina del Contralor Electoral. Datos al ${fd(d.apellidos[0].corte)}. Dos senadores no tienen donativos de ese monto en la lista.</p>`}).catch(e=>fail($('#xdl'),e));
function drawXD(){const gs=['Todos',...new Set(X.donantes.map(x=>x.grupo))];pills($('#xdf'),gs,st.xd,v=>{st.xd=v;save();drawXD()});
  $('#xdl').innerHTML=X.donantes.filter(x=>st.xd==='Todos'||x.grupo===st.xd).map(x=>cruceItem(x,true)).join('')}
function drawXN(){const gs=['Con hallazgo','Ninguno encontrado','Todos'];if(!gs.includes(st.xn))st.xn=gs[0];pills($('#xnf'),gs,st.xn,v=>{st.xn=v;save();drawXN()});
  $('#xnl').innerHTML=X.negocios.filter(x=>st.xn==='Todos'||(st.xn==='Ninguno encontrado')===(x.grupo==='Ninguno encontrado')).map(x=>`<div class="item" style="padding-bottom:0;border:0"><h4 style="margin:14px 0 0">${x.ids.length===1?`<button class="lnk" type="button" data-pol="${x.ids[0]}">${esc(x.politico)}</button>`:esc(x.politico)} <span class="chip">${esc(x.partido)}</span></h4></div>`+negItem(x)).join('')}

/* ---------- casos ---------- */
get('data/casos.json').then(d=>{$('#clist').innerHTML=d.map(c=>blk(`<span style="text-transform:none;font:700 17px/1.3 'Public Sans'">${esc(c.id)} · ${esc(c.caso)}</span>`,'',
  `<div class="meta" style="display:flex;flex-wrap:wrap;gap:6px 10px;font-size:13px;color:var(--mut)"><span class="chip">${esc(c.recurso)}</span><span>${esc(c.periodo)} · último dato: ${fd(c.fecha)}</span></div>
  <p>${esc(c.que)}</p>
  <h4 class="k" style="margin-top:16px">Lo que dicen los récords oficiales</h4><p class="note">${esc(c.oficial)}</p>
  <h4 class="k" style="margin-top:16px">Alegaciones o críticas (no son hallazgos)</h4><p class="note">${esc(c.aleg)}</p>
  <h4 class="k" style="margin-top:16px">Actos documentados de políticos</h4>${c.actos.map(a=>`<div class="item" style="padding:10px 0"><p style="margin:0">${esc(a.t)}</p><div class="meta">${src(a.u)}${a.ids.map(i=>`<button class="lnk" style="font-size:14px" type="button" data-pol="${i}">Ver ficha</button>`).join('')}</div></div>`).join('')}
  <h4 class="k" style="margin-top:16px">Cruce con donativos</h4>${c.vinculos.length?WARN+c.vinculos.map(v=>`<p class="note"><button class="lnk" type="button" data-pol="${v.id}">${esc(v.nombre)}</button>: ${v.n} ${v.n>1?'nombres coinciden':'nombre coincide'} con donantes de su comité, ${usd(v.total)} en total${v.parcial?' (lista parcial)':''}. No se puede confirmar que sean las mismas personas.</p>`).join(''):`<p class="note">${c.cruzado?'Se buscaron las empresas y personas nombradas en el caso en las listas de donantes: no coincide ningún nombre.':'Este caso no se cruzó con las listas de donantes.'}</p>`}
  <h4 class="k" style="margin-top:16px">Fuentes</h4><div class="meta" style="display:flex;flex-wrap:wrap;gap:6px 14px">${c.loc.concat(c.intl).map(s=>src(s.u,s.t||host(s.u))).join('')}</div>`)).join('')}).catch(e=>fail($('#clist'),e));

/* ---------- noticias ---------- */
get('data/noticias.json').then(d=>{NEWS=d.slice().sort((a,b)=>(b.f||'').localeCompare(a.f||''));$('#npol').value=st.npol;drawN(true)}).catch(e=>fail($('#nlog'),e));
function drawN(anim){const cl=['Todas','Positiva','Negativa','Informativa'];
  pills($('#nf'),cl,st.nc,v=>{st.nc=v;st.nn=12;save();drawN(true)});
  const it=NEWS.filter(n=>(st.nc==='Todas'||n.c===st.nc)&&(!st.npol||n.id===st.npol));
  $('#ncount').textContent=`${it.length} noticias con este filtro. Clasificadas al ${fd(IDX?IDX.cortes.noticias:'2026-12-18')}.`;
  $('#nlog').innerHTML=it.length?it.slice(0,st.nn).map(n=>newsLi(n,true)).join(''):'<li class="empty">No hay noticias con ese filtro.</li>';
  const m=$('#nmore');m.hidden=it.length<=st.nn;m.textContent=`Ver más noticias (${Math.max(0,it.length-st.nn)} más)`;
  if(anim)logIn($('#nlog'))}
$('#npol').addEventListener('change',e=>{st.npol=e.target.value;st.nn=12;save();drawN(true)});
$('#nmore').addEventListener('click',()=>{st.nn+=24;save();drawN(false)});

/* exportar a Markdown: entregar la lista completa, no solo lo dibujado */
addEventListener('claude:export',e=>{try{if(NEWS)e.detail.setRows('#nlog',NEWS.map(n=>({'Político':n.p,'Fecha':n.f||'',Clasificación:n.c,'Nivel de prueba':n.np,Medio:n.m,Titular:n.t,Hecho:n.h,Enlace:n.u})));
  if(COMP)e.detail.setRows('#klist',COMP.map(c=>({Área:c.area,Compromiso:c.c,Estado:c.estado,Evidencia:c.ev,Fuente:c.fe||''})))}catch(x){}});

/* ---------- arranque: ficha desde el enlace o desde la última visita ---------- */
function boot(){const fromHash=()=>{const m=/^#p-([a-z-]+)$/.exec(location.hash);if(m&&IDX.politicos.some(p=>p.id===m[1])){showPol(m[1],true);return true}return false};
  const start=d=>{if(d&&typeof d==='object')Object.assign(st,d);if(!fromHash()&&st.pol&&IDX.politicos.some(p=>p.id===st.pol))showPol(st.pol,false)};
  addEventListener('hashchange',fromHash);
  try{if(window.claude?.hot?.ready){window.claude.hot.ready(start);return}}catch(e){}
  start(window.claude?.hot?.data)}
})();
