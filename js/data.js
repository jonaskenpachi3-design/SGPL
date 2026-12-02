'use strict';
/* ===================== dados ===================== */
const COLLS=['labs','instrutores','turmas','visitas','evasao','planos','propostas','metas','compras','contratos'];
let db;
const state={q:{},occ:null,mes:null,intro:true};
function emptyDb(){const o={meta:{lastBackup:null}};COLLS.forEach(c=>o[c]=[]);return o}
function load(){let raw=null;try{raw=JSON.parse(localStorage.getItem(KEY))}catch(e){}db=emptyDb();if(raw&&typeof raw==='object'){COLLS.forEach(c=>{if(Array.isArray(raw[c]))db[c]=raw[c]});if(raw.meta)Object.assign(db.meta,raw.meta)}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){toast('Não foi possível salvar no navegador. Exporte um backup em Dados.')}}
const byId=(c,id)=>db[c].find(x=>x.id===id);
const refLabel=(c,id)=>{const r=byId(c,id);return r?ENT[c].label(r):''};
const vivas=()=>db.turmas.filter(x=>x.status!=='Cancelada');
const overlap=(a,b)=>a.inicio<=b.fim&&b.inicio<=a.fim;
const shareDays=(a,b)=>{const A=(a.dias&&a.dias.length)?a.dias:DIAS,B=(b.dias&&b.dias.length)?b.dias:DIAS;return A.some(d=>B.includes(d))};
const diaOk=(t,date)=>!(t.dias&&t.dias.length)||t.dias.includes(WD[parse(date).getDay()]);
const nowTurno=()=>{const h=new Date().getHours();return h<12?'Manhã':h<18?'Tarde':'Noite'};
function setupInfo(t){const lab=byId('labs',t.lab);const have=((lab&&lab.softwares)||[]).map(s=>s.toLowerCase());return {lab,falt:(t.softwares||[]).filter(s=>!have.includes(s.toLowerCase()))}}
const completude=p=>['objetivo','justificativa','conteudo','metodologia','recursos','avaliacao','bibliografia'].filter(k=>p[k]&&p[k].trim()).length;
const pct=m=>m.meta?Math.round(100*(m.atual||0)/m.meta):0;
function contratoSit(c){if(!c.fim)return badge('Sem vigência','');const d=diffDays(c.fim,today());return d<0?badge('Vencido','bad'):d<=60?badge('Vence em '+d+' d','warn'):badge('Vigente','ok')}

