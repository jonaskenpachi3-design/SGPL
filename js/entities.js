'use strict';
/* ===================== entidades ===================== */
const T=(k,l,o={})=>Object.assign({k,l,t:'text'},o);
const ENT={
labs:{title:'Laboratórios',single:'laboratório',label:r=>r.nome,cmp:(a,b)=>a.nome.localeCompare(b.nome),
 fields:[T('nome','Nome',{req:1}),T('capacidade','Capacidade (máquinas)',{t:'number',min:1}),T('status','Status',{t:'select',options:['Ativo','Em manutenção','Inativo'],req:1}),T('softwares','Softwares instalados (separe por vírgula)',{t:'tags',wide:1}),T('obs','Observações',{t:'textarea'})],
 cols:[['Nome',r=>esc(r.nome)],['Máquinas',r=>esc(r.capacidade==null?'':r.capacidade)],['Status',r=>badge(r.status)],['Softwares',r=>esc((r.softwares||[]).join(', '))]]},
instrutores:{title:'Instrutores',single:'instrutor',label:r=>r.nome,cmp:(a,b)=>a.nome.localeCompare(b.nome),
 fields:[T('nome','Nome',{req:1}),T('email','E-mail',{t:'email'}),T('telefone','Telefone'),T('regime','Regime de contratação',{t:'select',options:['CLT','Horista','Bolsista','Terceirizado','Outro'],req:1}),T('reserva','Banco de reserva',{t:'bool',cl:'Faz parte do banco de reserva / horistas'}),T('areas','Áreas de domínio (separe por vírgula)',{t:'tags',wide:1}),T('disp','Disponibilidade por turno (vazio = sem restrição)',{t:'checks',options:TURNOS,wide:1}),T('obs','Observações',{t:'textarea'})],
 cols:[['Nome',r=>esc(r.nome)],['Regime',r=>esc(r.regime)+(r.reserva?' '+badge('Reserva','info'):'')],['Áreas',r=>esc((r.areas||[]).join(', '))],['Turnos',r=>esc((r.disp||[]).join(', ')||'Todos')],['Contato',r=>esc([r.email,r.telefone].filter(Boolean).join(' · '))]]},
turmas:{title:'Turmas',single:'turma',label:r=>r.codigo+' – '+r.curso,cmp:(a,b)=>(b.inicio||'').localeCompare(a.inicio||''),
 acts:[['chamado','Chamado TI'],['subst','Substituto']],
 fields:[T('codigo','Código',{req:1}),T('curso','Nome do curso',{req:1}),T('turno','Turno',{t:'select',options:TURNOS,req:1}),T('status','Status',{t:'select',options:['Planejada','Em andamento','Concluída','Cancelada'],req:1}),T('inicio','Início',{t:'date',req:1}),T('fim','Fim',{t:'date',req:1}),T('dias','Dias da semana (vazio = todos)',{t:'checks',options:DIAS,wide:1}),T('carga','Carga horária total (h)',{t:'number',min:1}),T('instrutor','Instrutor',{t:'ref',ref:'instrutores'}),T('lab','Laboratório',{t:'ref',ref:'labs'}),T('plano','Plano de curso',{t:'ref',ref:'planos'}),T('ptd','PTD',{t:'bool',cl:'Plano de Trabalho Docente entregue'}),T('softwares','Softwares exigidos (separe por vírgula)',{t:'tags',wide:1}),T('swval','Validação',{t:'bool',cl:'Softwares validados com o suporte de TI'}),T('obs','Observações',{t:'textarea'})],
 validate(r){
  if(r.fim<r.inicio)return 'A data de fim não pode ser anterior à de início.';
  if(db.turmas.some(o=>o.id!==r.id&&o.codigo.toLowerCase()===r.codigo.toLowerCase()))return 'Já existe uma turma com esse código.';
  if(r.status==='Cancelada')return null;
  for(const o of db.turmas){
   if(o.id===r.id||o.status==='Cancelada'||o.turno!==r.turno||!overlap(o,r)||!shareDays(o,r))continue;
   const d=` a turma ${o.codigo} (${br(o.inicio)} a ${br(o.fim)}, ${o.turno}).`;
   if(r.lab&&o.lab===r.lab)return 'Conflito: o laboratório já está alocado à'+d;
   if(r.instrutor&&o.instrutor===r.instrutor)return 'Conflito: o instrutor já está alocado à'+d;
  }
  return null},
 cols:[['Código',r=>esc(r.codigo)],['Curso',r=>esc(r.curso)],['Turno',r=>esc(r.turno)],['Período',r=>br(r.inicio)+' a '+br(r.fim)],['Instrutor',r=>esc(refLabel('instrutores',r.instrutor)||'—')],['Lab',r=>esc(refLabel('labs',r.lab)||'—')],['PTD',r=>r.ptd?badge('Entregue','ok'):badge('Pendente','warn')],['Status',r=>badge(r.status)]]},
visitas:{title:'Visitas de aula',single:'visita',label:r=>br(r.data)+' – '+(refLabel('turmas',r.turma)||'turma removida'),cmp:(a,b)=>(b.data||'').localeCompare(a.data||''),
 fields:[T('data','Data da visita',{t:'date',req:1,def:'@today'}),T('turma','Turma',{t:'ref',ref:'turmas',req:1}),T('dominio','Domínio de conteúdo (1 a 5)',{t:'number',min:1,max:5,req:1}),T('didatica','Didática (1 a 5)',{t:'number',min:1,max:5,req:1}),T('engaj','Engajamento da turma (1 a 5)',{t:'number',min:1,max:5,req:1}),T('fortes','Pontos fortes',{t:'textarea'}),T('melhorias','Pontos a melhorar / combinados',{t:'textarea'}),T('obs','Observações',{t:'textarea'})],
 cols:[['Data',r=>br(r.data)],['Turma',r=>esc(refLabel('turmas',r.turma)||'—')],['Instrutor',r=>{const t=byId('turmas',r.turma);return esc((t&&refLabel('instrutores',t.instrutor))||'—')}],['Média',r=>((r.dominio+r.didatica+r.engaj)/3).toFixed(1)]]},
evasao:{title:'Risco de evasão',single:'registro de evasão',label:r=>r.aluno,cmp:(a,b)=>(b.data||'').localeCompare(a.data||''),
 fields:[T('aluno','Aluno',{req:1}),T('turma','Turma',{t:'ref',ref:'turmas',req:1}),T('faltas','Faltas consecutivas (mínimo 2)',{t:'number',min:2,req:1}),T('data','Data do registro',{t:'date',req:1,def:'@today'}),T('status','Status',{t:'select',options:['Aberto','Em acompanhamento','Resolvido'],req:1}),T('interv','Intervenção combinada com a equipe pedagógica',{t:'textarea'})],
 cols:[['Aluno',r=>esc(r.aluno)],['Turma',r=>esc(refLabel('turmas',r.turma)||'—')],['Faltas',r=>esc(r.faltas)],['Data',r=>br(r.data)],['Status',r=>badge(r.status)]]},
planos:{title:'Planos de curso',single:'plano de curso',label:r=>r.titulo,cmp:(a,b)=>a.titulo.localeCompare(b.titulo),
 acts:[['planover','Ver / imprimir']],
 fields:[T('titulo','Título do curso',{req:1,wide:1}),T('area','Área / eixo'),T('carga','Carga horária (h)',{t:'number',min:1,def:20}),T('status','Situação',{t:'select',options:['Rascunho','Em revisão','Aprovado','Cadastrado no sistema escolar'],req:1}),T('objetivo','Objetivo',{t:'textarea',rows:3}),T('justificativa','Justificativa',{t:'textarea',rows:3}),T('conteudo','Conteúdo programático',{t:'textarea',rows:6}),T('metodologia','Metodologia (metodologias ativas)',{t:'textarea',rows:4}),T('recursos','Recursos didáticos',{t:'textarea',rows:3}),T('avaliacao','Avaliação',{t:'textarea',rows:3}),T('bibliografia','Bibliografia',{t:'textarea',rows:3})],
 cols:[['Título',r=>esc(r.titulo)],['Área',r=>esc(r.area)],['CH',r=>esc(r.carga==null?'':r.carga+'h')],['Seções preenchidas',r=>completude(r)+' / 7'],['Situação',r=>badge(r.status)]]},
propostas:{title:'Propostas para empresas',single:'proposta',label:r=>r.empresa+' – '+(r.curso||''),cmp:(a,b)=>(a.prazo||'9999').localeCompare(b.prazo||'9999'),
 fields:[T('empresa','Empresa / cliente',{req:1}),T('contato','Contato'),T('demanda','Demanda do cliente',{t:'textarea'}),T('curso','Curso ou serviço proposto',{req:1}),T('carga','Carga horária (h)',{t:'number',min:1}),T('part','Nº de participantes',{t:'number',min:1}),T('valor','Valor proposto (R$)',{t:'number',min:0}),T('status','Etapa',{t:'select',options:['Prospecção','Proposta enviada','Negociação','Fechada','Perdida'],req:1}),T('prazo','Próximo passo até',{t:'date'}),T('obs','Observações',{t:'textarea'})],
 cols:[['Empresa',r=>esc(r.empresa)],['Curso / serviço',r=>esc(r.curso)],['CH',r=>esc(r.carga==null?'':r.carga+'h')],['Part.',r=>esc(r.part==null?'':r.part)],['Valor',r=>money(r.valor)],['Etapa',r=>badge(r.status)],['Próximo passo',r=>br(r.prazo)]]},
metas:{title:'Indicadores e metas',single:'indicador',label:r=>r.indicador,cmp:(a,b)=>a.indicador.localeCompare(b.indicador),
 fields:[T('indicador','Indicador',{req:1,wide:1}),T('meta','Meta',{t:'number',req:1}),T('atual','Valor atual',{t:'number'}),T('unid','Unidade (ex.: alunos, %, turmas)'),T('periodo','Período (ex.: 2026, 1º semestre)'),T('obs','Observações / como é medido',{t:'textarea'})],
 cols:[['Indicador',r=>esc(r.indicador)],['Meta',r=>esc(r.meta+(r.unid?' '+r.unid:''))],['Atual',r=>esc(r.atual==null?'':r.atual)],['Progresso',r=>`<div class="meter"><i style="width:${Math.min(100,pct(r))}%"></i></div><small>${pct(r)}%</small>`],['Período',r=>esc(r.periodo)]]},
compras:{title:'Compras',single:'solicitação de compra',label:r=>r.item,cmp:(a,b)=>(a.prazo||'9999').localeCompare(b.prazo||'9999'),
 fields:[T('item','Item / insumo / equipamento',{req:1,wide:1}),T('qtd','Quantidade',{t:'number',min:1}),T('valor','Valor estimado (R$)',{t:'number',min:0}),T('turma','Turma ou curso relacionado',{t:'ref',ref:'turmas'}),T('prazo','Necessário até',{t:'date'}),T('status','Situação',{t:'select',options:['Solicitado','Em cotação','Aprovado','Recebido'],req:1}),T('obs','Observações',{t:'textarea'})],
 cols:[['Item',r=>esc(r.item)],['Qtd',r=>esc(r.qtd==null?'':r.qtd)],['Turma',r=>esc(refLabel('turmas',r.turma)||'—')],['Valor',r=>money(r.valor)],['Necessário até',r=>br(r.prazo)],['Situação',r=>badge(r.status)]]},
contratos:{title:'Contratos',single:'contrato',label:r=>r.objeto,cmp:(a,b)=>(a.fim||'9999').localeCompare(b.fim||'9999'),
 fields:[T('objeto','Objeto do contrato',{req:1,wide:1}),T('fornecedor','Fornecedor / contratado'),T('valor','Valor (R$)',{t:'number',min:0}),T('inicio','Início da vigência',{t:'date'}),T('fim','Fim da vigência',{t:'date'}),T('obs','Observações / cláusulas a fiscalizar',{t:'textarea'})],
 cols:[['Objeto',r=>esc(r.objeto)],['Fornecedor',r=>esc(r.fornecedor)],['Vigência',r=>r.inicio||r.fim?br(r.inicio)+' a '+br(r.fim):''],['Valor',r=>money(r.valor)],['Situação',r=>contratoSit(r)]]}
};

