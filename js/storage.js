'use strict';
/* ===================== backup e exemplos ===================== */
function exportDb(){
 db.meta.lastBackup=new Date().toISOString();save();
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'}));
 a.download='sgpl-backup-'+today()+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 toast('Backup exportado.');render();
}
function importDb(file){
 const rd=new FileReader();
 rd.onload=()=>{
  try{
   const raw=JSON.parse(rd.result);
   if(!raw||typeof raw!=='object'||!COLLS.some(c=>Array.isArray(raw[c])))throw new Error('formato');
   if(!confirm('Substituir todos os dados atuais pelos do arquivo?'))return;
   const n=emptyDb();COLLS.forEach(c=>{if(Array.isArray(raw[c]))n[c]=raw[c]});if(raw.meta)Object.assign(n.meta,raw.meta);
   db=n;save();render();toast('Backup importado.');
  }catch(e){toast('Arquivo inválido.')}
 };
 rd.readAsText(file);
}
function seedDemo(){
 const t=today(),I=()=>uid();
 const L1={id:I(),nome:'Lab 01',capacidade:20,status:'Ativo',softwares:['Windows 11','VS Code','Node.js','Git']};
 const L2={id:I(),nome:'Lab 02',capacidade:16,status:'Ativo',softwares:['Windows 11','Packet Tracer','Wireshark']};
 const A={id:I(),nome:'Instrutor Exemplo A',email:'a@exemplo.com',telefone:'',regime:'CLT',reserva:false,areas:['Programação'],disp:['Manhã','Tarde']};
 const B={id:I(),nome:'Instrutor Exemplo B',email:'b@exemplo.com',telefone:'',regime:'Horista',reserva:true,areas:['Redes'],disp:[]};
 const P={id:I(),titulo:'Lógica de Programação',area:'Informática',carga:20,status:'Rascunho',objetivo:'Desenvolver o raciocínio lógico para resolver problemas com algoritmos.',justificativa:'',conteudo:'',metodologia:'',recursos:'',avaliacao:'',bibliografia:''};
 const T1={id:I(),codigo:'EX-001',curso:'Lógica de Programação',turno:'Manhã',status:'Em andamento',inicio:addDays(t,-10),fim:addDays(t,20),dias:[],carga:40,instrutor:A.id,lab:L1.id,plano:P.id,ptd:true,softwares:['VS Code'],swval:true,obs:''};
 const T2={id:I(),codigo:'EX-002',curso:'Redes de Computadores – Introdução',turno:'Tarde',status:'Planejada',inicio:addDays(t,9),fim:addDays(t,40),dias:['Seg','Qua'],carga:40,instrutor:B.id,lab:L2.id,ptd:false,softwares:['Packet Tracer','Wireshark','GNS3'],swval:false,obs:''};
 db.labs.push(L1,L2);db.instrutores.push(A,B);db.planos.push(P);db.turmas.push(T1,T2);
 db.visitas.push({id:I(),data:addDays(t,-3),turma:T1.id,dominio:4,didatica:4,engaj:5,fortes:'Boa condução das atividades práticas.',melhorias:'',obs:''});
 db.evasao.push({id:I(),aluno:'Aluno Exemplo',turma:T1.id,faltas:2,data:addDays(t,-1),status:'Aberto',interv:'Contato com o aluno pela equipe pedagógica.'});
 db.propostas.push({id:I(),empresa:'Empresa Exemplo Ltda',contato:'',demanda:'Capacitação em informática básica para 15 colaboradores.',curso:'Informática Básica (in company)',carga:20,part:15,valor:6000,status:'Proposta enviada',prazo:addDays(t,5),obs:''});
 db.metas.push({id:I(),indicador:'Alunos matriculados em Informática',meta:200,atual:84,unid:'alunos',periodo:'2026',obs:''});
 db.compras.push({id:I(),item:'Cabos de rede (caixa)',qtd:2,valor:450,turma:T2.id,prazo:addDays(t,7),status:'Em cotação',obs:''});
 db.contratos.push({id:I(),objeto:'Manutenção de equipamentos de informática',fornecedor:'Fornecedor Exemplo',valor:12000,inicio:addDays(t,-300),fim:addDays(t,40),obs:''});
 save();render();toast('Exemplos carregados.');
}

