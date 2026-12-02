'use strict';
/* ===================== painel lateral e formulários ===================== */
function openDrawer(title,body,foot,asForm){
 const d=$('#dlg');
 const head=`<header class="drawer__head"><h2>${esc(title)}</h2><button type="button" class="btn btn--quiet btn--sm" data-a="close" aria-label="Fechar">${icon('x')}</button></header>`;
 const inner=`${head}<div class="drawer__body">${body}</div><footer class="drawer__foot">${foot}</footer>`;
 d.innerHTML=asForm?`<form id="frm" class="drawer__form" novalidate>${inner}</form>`:inner;
 if(!d.open)d.showModal();
}
const defOf=f=>f.def==='@today'?today():(f.def!==undefined?f.def:(f.t==='select'&&f.options?f.options[0]:undefined));
function fieldHTML(f,v){
 const id='f_'+f.k,w=(f.wide||f.t==='textarea')?' field--wide':'';let c='';
 if(f.t==='textarea')c=`<textarea id="${id}" rows="${f.rows||3}">${esc(v)}</textarea>`;
 else if(f.t==='select')c=`<select id="${id}">${f.req?'':'<option value=""></option>'}${f.options.map(o=>`<option${o===v?' selected':''}>${esc(o)}</option>`).join('')}</select>`;
 else if(f.t==='ref'){const E=ENT[f.ref];const list=db[f.ref].slice().sort((a,b)=>E.label(a).localeCompare(E.label(b)));c=`<select id="${id}"><option value=""></option>${list.map(r=>`<option value="${r.id}"${r.id===v?' selected':''}>${esc(E.label(r))}</option>`).join('')}</select>`}
 else if(f.t==='bool')c=`<label class="check"><input type="checkbox" id="${id}"${v?' checked':''}> ${esc(f.cl||'Sim')}</label>`;
 else if(f.t==='tags')c=`<input id="${id}" value="${esc((v||[]).join(', '))}">`;
 else if(f.t==='checks')c=`<div id="${id}">${f.options.map(o=>`<label class="check"><input type="checkbox" value="${esc(o)}"${(v||[]).includes(o)?' checked':''}> ${esc(o)}</label>`).join('')}</div>`;
 else c=`<input id="${id}" type="${f.t}"${f.min!=null?` min="${f.min}"`:''}${f.max!=null?` max="${f.max}"`:''}${f.t==='number'?' step="any"':''} value="${esc(v)}">`;
 return `<div class="field${w}"><label for="${id}">${esc(f.l)}${f.req?' *':''}</label>${c}</div>`;
}
function readForm(E,rec){
 const out=Object.assign({},rec);
 for(const f of E.fields){
  const el=$('#f_'+f.k);let v;
  if(f.t==='bool')v=el.checked;
  else if(f.t==='tags')v=el.value.split(',').map(s=>s.trim()).filter(Boolean);
  else if(f.t==='checks')v=[...el.querySelectorAll('input:checked')].map(i=>i.value);
  else if(f.t==='number')v=el.value===''?null:parseFloat(el.value);
  else v=el.value.trim();
  out[f.k]=v;
 }
 return out;
}
function openForm(coll,id){
 const E=ENT[coll];const rec=id?Object.assign({},byId(coll,id)):{};
 openDrawer((id?'Editar ':'Novo ')+E.single,
  `<div class="form-grid">${E.fields.map(f=>fieldHTML(f,rec[f.k]!==undefined?rec[f.k]:defOf(f))).join('')}</div><p class="form-error" id="err" role="alert"></p>`,
  `<button type="button" class="btn" data-a="close">Cancelar</button><button type="submit" class="btn btn--primary">Salvar</button>`,true);
 $('#frm').onsubmit=e=>{
  e.preventDefault();
  const out=readForm(E,rec);let err=null;
  for(const f of E.fields){
   const v=out[f.k];
   if(f.req&&(v===''||v==null||(typeof v==='number'&&isNaN(v)))){err=`Preencha o campo “${f.l}”.`;break}
   if(f.t==='number'&&v!=null){if(f.min!=null&&v<f.min){err=`“${f.l}”: o valor mínimo é ${f.min}.`;break}if(f.max!=null&&v>f.max){err=`“${f.l}”: o valor máximo é ${f.max}.`;break}}
  }
  if(!err&&E.validate)err=E.validate(out);
  if(err){$('#err').textContent=err;return}
  if(id)db[coll][db[coll].findIndex(x=>x.id===id)]=out;else{out.id=uid();db[coll].push(out)}
  save();$('#dlg').close();render();toast('Salvo.');
 };
}
function delRec(coll,id){const r=byId(coll,id);if(!r||!confirm('Excluir “'+ENT[coll].label(r)+'”?'))return;db[coll]=db[coll].filter(x=>x.id!==id);save();render();toast('Excluído.')}

/* ===================== ações específicas ===================== */
const closeBtn=`<button type="button" class="btn" data-a="close">Fechar</button>`;
const ACT={
 chamado(id){
  const t=byId('turmas',id),{lab,falt}=setupInfo(t);
  const txt=[`Assunto: Preparação do laboratório – ${lab?lab.nome:'(definir)'} – turma ${t.codigo}`,'',
   'Olá, equipe de TI.','',
   `Solicito a validação do ${lab?lab.nome:'laboratório (definir)'} para a turma ${t.codigo} – ${t.curso}, turno da ${t.turno.toLowerCase()}, com início em ${br(t.inicio)}.`,
   `Prazo para conclusão: ${br(addDays(t.inicio,-3))}.`,'',
   'Softwares a validar:',...((t.softwares||[]).length?t.softwares.map(s=>'- '+s):['- (nenhum informado)'])].concat(
   falt.length?['','Atenção: os itens abaixo não constam no cadastro de softwares deste laboratório e podem precisar de instalação:',...falt.map(s=>'- '+s)]:[],
   ['','Obrigado.']).join('\n');
  openDrawer('Chamado para o suporte de TI',`<pre class="textblock" id="ctxt">${esc(txt)}</pre>`,closeBtn+`<button type="button" class="btn btn--primary" data-a="copy|ctxt">${icon('copy')} Copiar texto</button>`);
 },
 subst(id){
  const t=byId('turmas',id);
  const area=i=>(i.areas||[]).some(a=>t.curso.toLowerCase().includes(a.toLowerCase()));
  const c=db.instrutores.filter(i=>i.id!==t.instrutor).filter(i=>(!(i.disp&&i.disp.length)||i.disp.includes(t.turno))&&!db.turmas.some(o=>o.id!==t.id&&o.instrutor===i.id&&o.status!=='Cancelada'&&o.turno===t.turno&&overlap(o,t)&&shareDays(o,t)))
   .sort((a,b)=>(area(b)-area(a))||((b.reserva?1:0)-(a.reserva?1:0))||a.nome.localeCompare(b.nome));
  openDrawer('Substitutos para '+t.codigo,
   `<p class="muted">Instrutores livres no turno da ${esc(t.turno.toLowerCase())} entre ${br(t.inicio)} e ${br(t.fim)}.</p>${c.length?`<ul class="roster">${c.map(i=>`<li><strong>${esc(i.nome)}</strong> ${i.reserva?badge('Reserva','info'):''} ${area(i)?badge('Área compatível','ok'):''}<small>${esc(i.regime)} · ${esc((i.areas||[]).join(', ')||'sem áreas')}${[i.email,i.telefone].filter(Boolean).length?' · '+esc([i.email,i.telefone].filter(Boolean).join(' · ')):''}</small></li>`).join('')}</ul>`:'<p>Nenhum instrutor cadastrado está livre nesse turno e período.</p>'}`,closeBtn);
 },
 planover(id){
  const p=byId('planos',id);
  const S=(h,v)=>`${h.toUpperCase()}\n${v&&v.trim()?v.trim():'(preencher)'}\n`;
  const txt=['PLANO DE CURSO','',`Título do curso: ${p.titulo}`,`Carga horária: ${p.carga!=null?p.carga+'h':'(preencher)'}`,'',S('Objetivo',p.objetivo),S('Justificativa',p.justificativa),S('Conteúdo programático',p.conteudo),S('Metodologia',p.metodologia),S('Recursos didáticos',p.recursos),S('Avaliação',p.avaliacao),S('Bibliografia',p.bibliografia)].join('\n');
  openDrawer(p.titulo,`<pre class="textblock" id="ptxt">${esc(txt)}</pre>`,closeBtn+`<button type="button" class="btn" data-a="copy|ptxt">${icon('copy')} Copiar texto</button><button type="button" class="btn btn--primary" data-a="printdlg">${icon('printer')} Imprimir ou salvar PDF</button>`);
 }
};
function copyEl(id){
 const el=document.getElementById(id);const text=el.textContent;
 const done=()=>toast('Copiado.');
 if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(text).then(done,()=>fallbackCopy(el,done));else fallbackCopy(el,done);
}
function fallbackCopy(el,done){const r=document.createRange();r.selectNodeContents(el);const s=getSelection();s.removeAllRanges();s.addRange(r);try{document.execCommand('copy');done()}catch(e){toast('Selecione o texto e copie com Ctrl+C.')}}
