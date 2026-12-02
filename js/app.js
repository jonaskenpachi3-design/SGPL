'use strict';
/* ===================== navegação e eventos ===================== */
const NAV=[['Operação',[['dash','Painel','dash'],['turmas','Turmas','layers'],['ocupacao','Ocupação semanal','calendar'],['labs','Laboratórios','monitor'],['instrutores','Instrutores','users']]],['Pedagógico',[['visitas','Visitas de aula','eye'],['evasao','Risco de evasão','alert'],['planos','Planos de curso','book']]],['Gestão',[['propostas','Propostas para empresas','briefcase'],['metas','Indicadores e metas','target'],['compras','Compras','cart'],['contratos','Contratos','file'],['relatorio','Relatório mensal','chart']]],['',[['dados','Dados e backup','database']]]];
const VIEWS={dash:viewDash,ocupacao:viewOcup,relatorio:viewRel,dados:viewDados};
function render(){
 let r=(location.hash||'#dash').slice(1);if(!VIEWS[r]&&!ENT[r])r='dash';
 const item=NAV.flatMap(g=>g[1]).find(i=>i[0]===r);
 $('#nav').innerHTML=`<div class="rail__brand"><div class="rail__name">SGPL-TI</div><div class="rail__sub">Supervisão educacional de informática</div></div>`+NAV.map(g=>(g[0]?`<div class="rail__group">${g[0]}</div>`:'')+g[1].map(i=>`<a class="rail__link${i[0]===r?' is-on':''}" href="#${i[0]}"${i[0]===r?' aria-current="page"':''}>${icon(i[2])}<span>${i[1]}</span></a>`).join('')).join('');
 $('#main').innerHTML=VIEWS[r]?VIEWS[r]():listView(r);
 document.title=(item?item[1]+' · ':'')+'SGPL-TI';
}
addEventListener('hashchange',render);
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-a]');if(!el)return;
 const [a,...p]=el.dataset.a.split('|');
 switch(a){
  case 'new':openForm(p[0]);break;
  case 'edit':openForm(p[0],p[1]);break;
  case 'del':delRec(p[0],p[1]);break;
  case 'act':ACT[p[0]](p[1]);break;
  case 'close':$('#dlg').close();break;
  case 'copy':copyEl(p[0]);break;
  case 'print':window.print();break;
  case 'printdlg':document.body.classList.add('pd');window.print();break;
  case 'occ':state.occ=p[0]==='prev'?addDays(state.occ||today(),-7):p[0]==='next'?addDays(state.occ||today(),7):today();render();break;
  case 'export':exportDb();break;
  case 'import':$('#imp').click();break;
  case 'seed':if(confirm('Adicionar dados de exemplo aos dados atuais?'))seedDemo();break;
  case 'wipe':if(confirm('Apagar TODOS os dados? Exporte um backup antes se precisar.')&&confirm('Tem certeza? Isso não pode ser desfeito.')){db=emptyDb();save();render();toast('Dados apagados.')}break;
 }
});
$('#dlg').addEventListener('click',e=>{if(e.target===e.currentTarget)e.currentTarget.close()});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.id==='imp'&&el.files[0]){importDb(el.files[0]);el.value=''}
 else if(el.dataset.chg==='occ'&&el.value){state.occ=el.value;render()}
 else if(el.dataset.chg==='mes'&&el.value){state.mes=el.value;render()}
});
document.addEventListener('input',e=>{
 const el=e.target;if(!el.dataset||!el.dataset.q)return;
 state.q[el.dataset.q]=el.value;$('#tb').innerHTML=rowsHTML(el.dataset.q);
});
addEventListener('afterprint',()=>document.body.classList.remove('pd'));
load();render();
