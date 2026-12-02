'use strict';
/* ===================== telas ===================== */
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const pageHead=(t,sub,actions)=>`<header class="page-head"><div><h1>${esc(t)}</h1>${sub?`<p class="page-head__sub">${sub}</p>`:''}</div>${actions?`<div class="page-head__actions">${actions}</div>`:''}</header>`;
const rowItem=(a,b,r)=>`<li class="rows__item"><div><div class="rows__main">${a}</div>${b?`<div class="rows__sub">${b}</div>`:''}</div><div class="rows__end">${r||''}</div></li>`;
const block=(title,items,empty)=>`<section class="block"><h3>${esc(title)}</h3>${items.length?`<ul class="rows">${items.join('')}</ul>`:`<p class="muted">${esc(empty||'Nada neste período.')}</p>`}</section>`;
const figure=(n,label,alert)=>`<div><div class="figures__num${alert?' is-alert':''}">${n}</div><div class="figures__label">${label}</div></div>`;

/* ---- listas ---- */
function listView(coll){
 const E=ENT[coll],n=db[coll].length;
 return pageHead(E.title,n?`${n} ${n===1?'registro':'registros'}`:'',
  `<label class="search">${icon('search')}<input data-q="${coll}" placeholder="Buscar em ${esc(E.title.toLowerCase())}" value="${esc(state.q[coll]||'')}" aria-label="Buscar"></label><button class="btn btn--primary" data-a="new|${coll}">${icon('plus')} Novo</button>`)
  +`<div class="table-wrap"><table class="table"><thead><tr>${E.cols.map(c=>`<th>${esc(c[0])}</th>`).join('')}<th></th></tr></thead><tbody id="tb">${rowsHTML(coll)}</tbody></table></div>`;
}
function rowsHTML(coll){
 const E=ENT[coll];const q=(state.q[coll]||'').toLowerCase();
 let rows=db[coll].slice();if(E.cmp)rows.sort(E.cmp);
 if(q)rows=rows.filter(r=>(JSON.stringify(r)+E.label(r)).toLowerCase().includes(q));
 if(!rows.length)return `<tr><td colspan="${E.cols.length+1}" class="empty">${db[coll].length?'<p>Nada encontrado para essa busca.</p>':`<p>Nenhum registro ainda.</p><button class="btn btn--primary" data-a="new|${coll}">${icon('plus')} Cadastrar o primeiro</button>`}</td></tr>`;
 return rows.map(r=>`<tr>${E.cols.map(c=>`<td>${c[1](r)}</td>`).join('')}<td class="actions">${(E.acts||[]).map(a=>`<button class="btn btn--quiet btn--sm" data-a="act|${a[0]}|${r.id}">${esc(a[1])}</button>`).join('')}<button class="btn btn--quiet btn--sm" data-a="edit|${coll}|${r.id}">Editar</button><button class="btn btn--quiet btn--sm btn--danger" data-a="del|${coll}|${r.id}">Excluir</button></td></tr>`).join('');
}

/* ---- quadro de turnos ---- */
const turmasEm=(labId,tn,date)=>vivas().filter(x=>x.lab===labId&&x.turno===tn&&x.status!=='Concluída'&&x.inicio<=date&&x.fim>=date&&diaOk(x,date));
function slotHTML(l,tn,date){
 if(l.status==='Em manutenção')return '<div class="slot slot--maint">Em manutenção</div>';
 const ts=turmasEm(l.id,tn,date);
 if(!ts.length)return '<div class="slot slot--free">livre</div>';
 if(ts.length>1)return `<div class="slot slot--clash"><span class="slot__code">Conflito</span><span class="slot__who">${esc(ts.map(x=>x.codigo).join(' e '))}</span></div>`;
 const x=ts[0],who=refLabel('instrutores',x.instrutor);
 return `<div class="slot slot--busy" title="${esc(x.curso)}"><span class="slot__code">${esc(x.codigo)}</span><span class="slot__who">${esc(who||x.curso)}</span></div>`;
}
const labsVisiveis=()=>db.labs.filter(l=>l.status!=='Inativo').sort((a,b)=>a.nome.localeCompare(b.nome));
function boardToday(){
 const t=today(),now=nowTurno(),labs=labsVisiveis();
 if(!labs.length)return '';
 let i=0;
 const rows=labs.map(l=>`<div class="board__lab"><span class="board__labname">${esc(l.nome)}</span><span class="board__meta">${l.capacidade?l.capacidade+' máquinas':'&nbsp;'}</span></div>`+TURNOS.map(tn=>`<div class="board__cell${tn===now?' is-now':''}" style="--i:${i++}">${slotHTML(l,tn,t)}</div>`).join('')).join('');
 const intro=state.intro;state.intro=false;
 return `<section class="board${intro?' board--intro':''}" aria-label="Laboratórios hoje"><div class="board__head"><h2>Laboratórios hoje</h2><span class="muted">Turno atual: ${esc(now.toLowerCase())}</span></div><div class="board__grid"><div class="board__corner">Laboratório</div>${TURNOS.map(tn=>`<div class="board__shift${tn===now?' is-now':''}">${tn}</div>`).join('')}${rows}</div></section>`;
}

/* ---- pendências ---- */
const sevOf=d=>d<0?2:d<=7?1:0;
const when=d=>d==null?'':d<0?`${-d} d de atraso`:d===0?'hoje':`em ${d} d`;
function pendencias(){
 const t=today(),out=[],add=o=>out.push(o);
 vivas().filter(x=>x.status!=='Concluída'&&!x.ptd&&x.inicio<=addDays(t,15)).forEach(x=>{
  const d=diffDays(x.inicio,t),who=refLabel('instrutores',x.instrutor);
  add({sev:sevOf(d),dias:d,tipo:'PTD',titulo:x.codigo+' – '+x.curso,nota:'Plano de Trabalho Docente não entregue'+(who?' · '+who:''),link:'turmas'});
 });
 vivas().filter(x=>x.status==='Planejada'&&x.inicio>=t&&x.inicio<=addDays(t,15)).forEach(x=>{
  const s=setupInfo(x),nota=[];
  if(!s.lab)nota.push('sem laboratório definido');
  if(!x.swval)nota.push('validar softwares com o suporte');
  if(s.falt.length)nota.push('fora do cadastro do lab: '+s.falt.join(', '));
  if(!nota.length)return;
  const d=diffDays(x.inicio,t);
  add({sev:sevOf(d),dias:d,tipo:'Preparação de laboratório',titulo:x.codigo+' – '+x.curso,nota:(s.lab?s.lab.nome+' · ':'')+nota.join(' · '),link:'turmas'});
 });
 db.contratos.filter(c=>c.fim&&c.fim<=addDays(t,60)).forEach(c=>{
  const d=diffDays(c.fim,t);
  add({sev:d<0?2:d<=15?1:0,dias:d,tipo:'Contrato',titulo:c.objeto,nota:(c.fornecedor?c.fornecedor+' · ':'')+'vigência até '+br(c.fim),link:'contratos'});
 });
 db.compras.filter(c=>c.status!=='Recebido'&&c.prazo&&c.prazo<=addDays(t,15)).forEach(c=>{
  const d=diffDays(c.prazo,t);
  add({sev:sevOf(d),dias:d,tipo:'Compra',titulo:c.item,nota:c.status+(c.turma?' · '+refLabel('turmas',c.turma):''),link:'compras'});
 });
 db.propostas.filter(p=>['Prospecção','Proposta enviada','Negociação'].includes(p.status)&&p.prazo&&p.prazo<=addDays(t,7)).forEach(p=>{
  const d=diffDays(p.prazo,t);
  add({sev:sevOf(d),dias:d,tipo:'Proposta',titulo:p.empresa,nota:p.curso+' · '+p.status,link:'propostas'});
 });
 db.evasao.filter(e=>e.status!=='Resolvido').forEach(e=>{
  add({sev:1,dias:null,tipo:'Risco de evasão',titulo:e.aluno,nota:(refLabel('turmas',e.turma)||'turma removida')+' · '+e.faltas+' faltas seguidas',link:'evasao'});
 });
 db.metas.filter(m=>m.meta&&pct(m)<50).forEach(m=>{
  add({sev:0,dias:null,tipo:'Meta abaixo de 50%',titulo:m.indicador,nota:(m.atual||0)+' de '+m.meta+(m.unid?' '+m.unid:''),link:'metas'});
 });
 return out.sort((a,b)=>(b.sev-a.sev)||((a.dias==null?9999:a.dias)-(b.dias==null?9999:b.dias)));
}
function queueHTML(list){
 if(!list.length)return '<div class="block"><p class="muted">Nada pendente por enquanto.</p></div>';
 return `<div class="queue">${list.map(p=>`<a class="queue__item" href="#${p.link}"><span class="queue__bar is-${p.sev}"></span><div class="queue__main"><div class="queue__kind">${esc(p.tipo)}</div><div class="queue__title">${esc(p.titulo)}</div><div class="queue__note">${esc(p.nota)}</div></div><span class="queue__when is-${p.sev}">${esc(when(p.dias))}</span></a>`).join('')}</div>`;
}
const metasHTML=()=>db.metas.length?`<ul class="rows">${db.metas.map(m=>{const p=pct(m);return `<li class="goal"><div class="goal__top"><span class="rows__main">${esc(m.indicador)}</span><span class="muted">${esc((m.atual||0)+' de '+m.meta+(m.unid?' '+m.unid:''))}</span></div><div class="meter${p<50?' is-low':p>=100?' is-done':''}"><i style="width:${Math.min(100,p)}%"></i></div></li>`}).join('')}</ul>`:'<p class="muted">Cadastre indicadores em “Indicadores e metas” para acompanhar o progresso aqui.</p>';

function viewDash(){
 const t=today(),turno=nowTurno();
 const dateTitle=cap(new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'}));
 if(!COLLS.some(c=>db[c].length))
  return pageHead(dateTitle,'Bem-vindo ao seu painel de supervisão.')+`<section class="welcome"><h2>Comece pelos laboratórios e instrutores</h2><p>Cadastre o que você já conhece e o painel passa a mostrar turnos livres, planos de trabalho pendentes e prazos. Os dados ficam só neste computador.</p><div class="btn-row"><button class="btn btn--primary" data-a="new|labs">${icon('plus')} Cadastrar laboratório</button><button class="btn" data-a="new|instrutores">${icon('plus')} Cadastrar instrutor</button><button class="btn btn--quiet" data-a="seed">Ver com dados de exemplo</button></div></section>`;
 const ativas=vivas().filter(x=>x.status!=='Concluída'&&x.inicio<=t&&x.fim>=t);
 const labsAt=db.labs.filter(l=>l.status==='Ativo');
 const livres=labsAt.filter(l=>!turmasEm(l.id,turno,t).length);
 const pend=pendencias();
 const nPtd=pend.filter(p=>p.tipo==='PTD').length,nSetup=pend.filter(p=>p.tipo==='Preparação de laboratório').length;
 const evas=db.evasao.filter(e=>e.status!=='Resolvido').length;
 const abertas=db.propostas.filter(p=>['Prospecção','Proposta enviada','Negociação'].includes(p.status));
 const days=db.meta.lastBackup?diffDays(t,db.meta.lastBackup.slice(0,10)):null;
 const note=(days==null||days>7)?`<div class="note">${days==null?'Você ainda não fez backup.':`Seu último backup foi há ${days} dias.`} <a href="#dados">Exportar agora</a>. Os dados ficam só neste navegador.</div>`:'';
 return pageHead(dateTitle,pend.length?`${pend.length} ${pend.length===1?'ponto pede':'pontos pedem'} atenção.`:'Nada pendente por enquanto.')
  +note+boardToday()
  +`<div class="figures">${figure(ativas.length,'turmas em andamento')}${figure(`${livres.length}<small>de ${labsAt.length}</small>`,`laboratórios livres no turno da ${esc(turno.toLowerCase())}`)}${figure(nPtd,'PTDs a cobrar',nPtd>0)}${figure(nSetup,'laboratórios a preparar')}${figure(evas,'alunos em risco de evasão')}${figure(abertas.length,'propostas em aberto')}</div>`
  +`<div class="cols"><section><div class="section-title"><h2>Atenção</h2></div>${queueHTML(pend.slice(0,14))}${pend.length>14?`<p class="muted" style="margin-top:10px">E mais ${pend.length-14} itens nas telas de cada área.</p>`:''}</section>`
  +`<div class="stack"><section class="block"><h3>Metas</h3>${metasHTML()}</section>${block('Propostas em aberto',abertas.map(p=>rowItem(esc(p.empresa),esc(p.curso),badge(p.status))),'Nenhuma proposta em aberto.')}</div></div>`;
}

function viewOcup(){
 const d=state.occ||today(),tdy=today();
 const mon=addDays(d,-((parse(d).getDay()+6)%7));
 const days=DIAS.map((n,i)=>({n,date:addDays(mon,i)}));
 const labs=labsVisiveis();
 const actions=`<button class="btn" data-a="occ|prev">‹ Semana anterior</button><input type="date" style="width:auto" data-chg="occ" value="${d}" aria-label="Data"><button class="btn" data-a="occ|today">Hoje</button><button class="btn" data-a="occ|next">Próxima semana ›</button>`;
 const head=pageHead('Ocupação semanal',`Semana de ${br(mon)} a ${br(addDays(mon,5))}. As células tracejadas são janelas livres para cursos rápidos e workshops.`,actions);
 if(!labs.length)return head+'<div class="block"><p class="muted">Cadastre laboratórios para ver a grade.</p></div>';
 const cols=days.map(x=>`<div class="board__shift${x.date===tdy?' is-now':''}">${x.n}<small>${x.date.slice(8)}/${x.date.slice(5,7)}</small></div>`).join('');
 const body=labs.map(l=>TURNOS.map((tn,k)=>(k===0?`<div class="board__lab board__lab--span"><span class="board__labname">${esc(l.nome)}</span><span class="board__meta">${esc(l.status==='Ativo'?(l.capacidade?l.capacidade+' máquinas':''):l.status)}</span></div>`:'')+`<div class="board__rowhead">${tn}</div>`+days.map(dy=>`<div class="board__cell${dy.date===tdy?' is-now':''}">${slotHTML(l,tn,dy.date)}</div>`).join('')).join('')).join('');
 return head+`<section class="board"><div class="board__grid board__grid--week"><div class="board__corner">Laboratório</div><div class="board__corner">Turno</div>${cols}${body}</div></section>`;
}

function viewRel(){
 const m=state.mes||today().slice(0,7);
 const [y,mo]=m.split('-').map(Number);
 const ini=m+'-01',fim=isoOf(new Date(y,mo,0));
 const tm=vivas().filter(x=>x.inicio<=fim&&x.fim>=ini);
 const vis=db.visitas.filter(v=>v.data>=ini&&v.data<=fim);
 const media=vis.length?(vis.reduce((s,v)=>s+(v.dominio+v.didatica+v.engaj)/3,0)/vis.length).toFixed(1):'—';
 const labsAt=db.labs.filter(l=>l.status==='Ativo');
 const slots=labsAt.length*3;
 const occ=labsAt.reduce((s,l)=>s+TURNOS.filter(tn=>tm.some(x=>x.lab===l.id&&x.turno===tn)).length,0);
 const evas=db.evasao.filter(e=>e.data>=ini&&e.data<=fim);
 const nome=cap(new Date(y,mo-1,1).toLocaleDateString('pt-BR',{month:'long',year:'numeric'}));
 const media3=v=>((v.dominio+v.didatica+v.engaj)/3).toFixed(1);
 return pageHead('Relatório mensal',`${esc(nome)}. Consolidado para reuniões com a gerência.`,`<input type="month" style="width:auto" data-chg="mes" value="${m}" aria-label="Mês"><button class="btn btn--primary no-print" data-a="print">${icon('printer')} Imprimir ou salvar PDF</button>`)
  +`<div class="figures figures--4">${figure(tm.length,'turmas com atividade no mês')}${figure(vis.length,`visitas de aula (média ${media})`)}${figure(slots?Math.round(100*occ/slots)+'%':'—',`ocupação dos laboratórios (${occ} de ${slots} turnos)`)}${figure(evas.length,'registros de risco de evasão')}</div>`
  +`<div class="grid-2">${block('Turmas no mês',tm.map(x=>rowItem(esc(x.codigo+' – '+x.curso),esc((refLabel('instrutores',x.instrutor)||'sem instrutor')+' · '+(refLabel('labs',x.lab)||'sem lab')),badge(x.status))))}`
  +block('Visitas realizadas',vis.sort((a,b)=>a.data.localeCompare(b.data)).map(v=>rowItem(esc(refLabel('turmas',v.turma)||'turma removida'),br(v.data),media3(v))))
  +block('Evasão registrada',evas.map(e=>rowItem(esc(e.aluno),esc(refLabel('turmas',e.turma)||''),badge(e.status))))
  +block('Indicadores e metas',db.metas.map(mm=>rowItem(esc(mm.indicador),esc((mm.atual||0)+' de '+mm.meta+(mm.unid?' '+mm.unid:'')),pct(mm)+'%')),'Nenhum indicador cadastrado.')
  +block('Propostas para empresas',db.propostas.filter(p=>p.status!=='Perdida').map(p=>rowItem(esc(p.empresa),esc(p.curso),badge(p.status))),'Nenhuma proposta cadastrada.')
  +block('Compras pendentes',db.compras.filter(c=>c.status!=='Recebido').map(c=>rowItem(esc(c.item),'',badge(c.status))),'Nenhuma compra pendente.')+'</div>';
}

function viewDados(){
 const lb=db.meta.lastBackup;
 return pageHead('Dados e backup','Tudo fica salvo só neste navegador, neste computador. Limpar os dados do navegador apaga o sistema, então exporte um backup com frequência.')
  +`<div class="grid-2"><section class="block"><h3>Backup</h3><p class="muted">Último backup: ${lb?esc(new Date(lb).toLocaleString('pt-BR')):'nenhum'}.</p><div class="btn-row"><button class="btn btn--primary" data-a="export">${icon('download')} Exportar backup (.json)</button><button class="btn" data-a="import">Importar backup</button><input type="file" id="imp" accept="application/json,.json" hidden></div></section>`
  +`<section class="block"><h3>Exemplos e limpeza</h3><p class="muted">Carregue dados fictícios para conhecer as telas. Depois, apague tudo para começar com os seus.</p><div class="btn-row"><button class="btn" data-a="seed">Carregar exemplos</button><button class="btn btn--danger" data-a="wipe">Apagar todos os dados</button></div></section></div>`;
}
