/* VIGIA - central e módulos: B.O. online, Radar, Disparos de alarmes, Patrimônio, Registros de Ocorrências, Serviços de preservação, Contatos de lojas, Análise de chamados, Usuários e Acessos. */
(()=>{"use strict";
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fD=iso=>iso?String(iso).slice(0,10).split('-').reverse().join('/'):'—';
const fDH=iso=>{try{return new Date(iso).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});}catch(e){return '—';}};
const isoLocal=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const HOJE=isoLocal(new Date());
const dias=(de,ate)=>Math.round((new Date(String(ate).slice(0,10)+'T12:00:00')-new Date(String(de).slice(0,10)+'T12:00:00'))/864e5);
const so=v=>String(v??'').replace(/\D/g,'');
const fCPF=v=>{const d=so(v).slice(0,11);return d.replace(/^(\d{3})(\d)/,'$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/,'$1.$2.$3').replace(/\.(\d{3})(\d)/,'.$1-$2');};
const fTel=v=>{const d=so(v).slice(0,11);if(d.length<=2)return d;if(d.length<=6)return `(${d.slice(0,2)}) ${d.slice(2)}`;if(d.length<=10)return `(${d.slice(0,2)}) ${d.slice(2,6)}-${d.slice(6)}`;return `(${d.slice(0,2)}) ${d.slice(2,7)}-${d.slice(7)}`;};
function cpfOk(v){const c=so(v);if(c.length!==11||/^(\d)\1{10}$/.test(c))return false;
  for(const t of [9,10]){let s=0;for(let i=0;i<t;i++)s+=+c[i]*(t+1-i);const d=(s*10)%11%10;if(d!==+c[t])return false;}return true;}

/* ===== cadastro ===== */
const LOJAS=[{num:1,nome:'Franca',distrito:'SP Interior e MG'},{num:8,nome:'Jundiaí',distrito:'SP Interior e MG'},{num:9,nome:'Belo Horizonte',distrito:'SP Interior e MG'},{num:11,nome:'Limeira',distrito:'SP Interior e MG'},{num:12,nome:'Ribeirão Preto',distrito:'SP Interior e MG'},{num:15,nome:'Praia Grande',distrito:'Grande São Paulo'},{num:16,nome:'Sorocaba',distrito:'SP Interior e MG'},{num:17,nome:'Campinas',distrito:'SP Interior e MG'},{num:19,nome:'Araraquara',distrito:'SP Interior e MG'},{num:21,nome:'Jacareí',distrito:'Grande São Paulo'},{num:22,nome:'Presidente Prudente',distrito:'SP Interior e MG'},{num:23,nome:'Mogi das Cruzes',distrito:'Grande São Paulo'},{num:24,nome:'Guarulhos',distrito:'Grande São Paulo'},{num:25,nome:'Marília',distrito:'SP Interior e MG'},{num:26,nome:'Barueri',distrito:'Grande São Paulo'},{num:27,nome:'Embu das Artes',distrito:'Grande São Paulo'},{num:28,nome:'Osasco',distrito:'Grande São Paulo'},{num:29,nome:'Piracicaba',distrito:'SP Interior e MG'},{num:31,nome:'Interlagos',distrito:'Grande São Paulo'},{num:32,nome:'Outlet',distrito:'Grande São Paulo'}];
const lojaDe=n=>LOJAS.find(l=>l.num===+n);
const LOJAS_AZ=LOJAS.slice().sort((a,b)=>a.nome.localeCompare(b.nome));
const DISTRITOS=[...new Set(LOJAS.map(l=>l.distrito))];
const UFS=['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];
const FORMAS={arrombamento:'Arrombamento',pernoite:'Pernoite',clientes:'Adentraram como clientes (loja aberta)',coacao:'Coação de associado'};
const SN={s:'Sim',n:'Não'};

/* ===== Etapa 1: perguntas do formulário (mesma ordem do formulário atual) ===== */
const Q=[
 {n:1,k:'loja',t:'Loja',tipo:'loja',bloco:'sol'},
 {n:2,k:'nome',t:'Nome',tipo:'nome',bloco:'sol'},
 {n:3,k:'rg',t:'RG',tipo:'txt',pii:true,bloco:'sol',max:20},
 {n:4,k:'rgEmissao',t:'Data de emissão (RG)',tipo:'data',pii:true,bloco:'sol'},
 {n:5,k:'rgUf',t:'Estado de emissão (RG)',tipo:'uf',pii:true,bloco:'sol'},
 {n:6,k:'cpf',t:'CPF',tipo:'cpf',pii:true,bloco:'sol'},
 {n:7,k:'nascimento',t:'Data de nascimento',tipo:'data',pii:true,bloco:'sol'},
 {n:8,k:'naturalidade',t:'Naturalidade',tipo:'txt',pii:true,bloco:'sol',max:60,padrao:'Brasileiro (a)'},
 {n:9,k:'telefone',t:'Telefone de contato',tipo:'tel',pii:true,bloco:'sol',dica:'Com DDD. Ex.: (16) 94012-3327'},
 {n:10,k:'mae',t:'Nome da mãe do solicitante',tipo:'txt',pii:true,bloco:'sol',max:120},
 {n:11,k:'data',t:'Data da ocorrência',tipo:'data',bloco:'oc'},
 {n:12,k:'hora',t:'Hora da ocorrência',tipo:'hora',bloco:'oc',dica:'Ex.: 17:50'},
 {n:13,k:'forma',t:'Forma de entrada dos suspeitos',tipo:'forma',bloco:'oc'},
 {n:14,k:'dano',t:'Houve dano patrimonial?',tipo:'sn',bloco:'oc'},
 {n:15,k:'cftv',t:'Houve confirmação por imagem (CFTV) dos fatos?',tipo:'sn',bloco:'oc'},
 {n:16,k:'presenciada',t:'A ação foi presenciada por associados da loja?',tipo:'sn',bloco:'oc'}];
const PII=Q.filter(q=>q.pii).map(q=>q.k);
/* regra do B.O. online */
function bloqueio(r){
  if(r.forma==='coacao')return {t:'Não solicite o B.O. online: coação caracteriza roubo.',x:'Roubo envolve violência, intimidação ou ameaça. O B.O. tem que ser feito pela loja, acionando a autoridade policial no local.'};
  if(r.forma==='arrombamento'||r.forma==='pernoite')return {t:'Não solicite o B.O. online: furto com a loja fechada.',x:'O B.O. tem que ser feito pela loja, acionando a autoridade policial no local para a perícia técnica.'};
  if(r.cftv==='n'&&r.presenciada==='n')return {t:'Não solicite o B.O. online: o furto não foi identificado.',x:'Sem constatação ocular pela equipe e sem imagens confirmando o fato, não há como registrar furto. Se a única informação é um relato de terceiro, considere como perda da loja.'};
  return null;}

/* ===== Etapa 2: situação ===== */
const LIM={boDias:2,ajusteDias:5};
function situacao(s){const m=MON[s.id]||{};
  if(m.boAberto==='s'&&m.ajuste==='s')return {k:'fim',t:'Concluído',sev:'v',passo:3};
  if(m.boAberto==='s')return {k:'ajuste',t:`B.O. ${m.boNum?'nº '+m.boNum:''} aberto, ajuste de estoque pendente`.replace('  ',' '),sev:dias(m.boEm||s.enviadoEm,HOJE)>LIM.ajusteDias?'c':'a',passo:2};
  return {k:'bo',t:'Aguardando abertura do B.O. pelo Jurídico',sev:dias(s.enviadoEm,HOJE)>LIM.boDias?'c':'a',passo:1};}
const aberta=s=>situacao(s).k!=='fim';
function motivoCrit(s){const st=situacao(s),m=MON[s.id]||{};if(st.sev!=='c')return '';
  return st.k==='bo'?`${dias(s.enviadoEm,HOJE)} dias sem B.O. aberto`:`${dias(m.boEm||s.enviadoEm,HOJE)} dias sem pedido de ajuste`;}

/* ===== estado ===== */
let SOL={},MON={};let DB=null,USER=null,MEU_ID=null,PODE=null,EDITOR=false;const NOMES={},PIIC={};
const ST={sol:'carregando',cod:''};
const S={view:'inicio',tab:'solicitacoes',loja:null,dist:'',sit:''};
let RASC=null;

function lista(){return Object.values(SOL).sort((a,b)=>String(b.enviadoEm).localeCompare(String(a.enviadoEm)));}
function contagem(){const ab=lista().filter(aberta);return {bo:ab.filter(s=>situacao(s).k==='bo').length,aj:ab.filter(s=>situacao(s).k==='ajuste').length,crit:ab.filter(s=>situacao(s).sev==='c').length};}

/* ===== torre ===== */
function renderPlaca(){const k=contagem();
  $('#placa').innerHTML=`
   <button class="c" data-ir="solicitacoes" data-sit="crit"><span class="q">${k.crit}</span><span class="t">fora do prazo</span></button>
   <button class="a" data-ir="monitoramento"><span class="q">${k.bo}</span><span class="t">aguardando abertura do B.O.</span></button>
   <button class="v" data-ir="monitoramento"><span class="q">${k.aj}</span><span class="t">com ajuste de estoque pendente</span></button>`;
  const n=Object.keys(SOL).length;
  $('#estado').innerHTML=ST.sol==='carregando'?'<span class="pt"></span><span>Conectando à base do VIGIA…</span>'
    :ST.sol==='semdb'?'<span class="pt r"></span><span>A base do VIGIA não respondeu. Confira a conexão e o arquivo js/config.js.</span>'
    :ST.sol==='erro'?`<span class="pt r"></span><span>Não foi possível ler a base do VIGIA${ST.cod?` (${esc(ST.cod)})`:''}.</span>`
    :`<span class="pt ok"></span><span>${n} solicitaç${n===1?'ão':'ões'} de B.O. online. Atualiza em tempo real.</span>`;}
function sevLoja(){const P={};for(const s of lista()){if(!aberta(s))continue;const v=situacao(s).sev;if(!P[s.loja]||v==='c')P[s.loja]=v;}return P;}
function renderRadar(){
  const P=sevLoja(),cx=180,cy=180,R={c:84,a:124,v:156};
  const grupos=[{d:'Grande São Paulo',a0:188,a1:352},{d:'SP Interior e MG',a0:8,a1:172}];let blips='';
  for(const g of grupos){const ls=LOJAS.filter(l=>l.distrito===g.d).sort((a,b)=>a.num-b.num);
    ls.forEach((l,i)=>{const s=P[l.num]||'v';const ang=(g.a0+(g.a1-g.a0)*(i+.5)/ls.length)*Math.PI/180;const rr=R[s]+(i%2?9:-9);const x=(cx+rr*Math.cos(ang)).toFixed(1),y=(cy+rr*Math.sin(ang)).toFixed(1);
      blips+=`<g class="blip ${s}${S.loja===l.num?' sel':''}" tabindex="0" role="button" data-loja="${l.num}" aria-label="${esc(l.nome)}: ${s==='c'?'solicitação fora do prazo':s==='a'?'solicitação em andamento':'sem solicitação em aberto'}"><title>${esc(l.nome)} (filial ${l.num})</title><circle class="halo" cx="${x}" cy="${y}" r="9"/><circle class="p" cx="${x}" cy="${y}" r="9.5"/><text x="${x}" y="${(+y+3.3).toFixed(1)}" text-anchor="middle">${l.num}</text></g>`;});}
  $('#radar').innerHTML=`<svg viewBox="0 0 360 360" role="img" aria-label="Radar das filiais: no centro, as lojas com solicitação fora do prazo">
   <defs><linearGradient id="fx" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FE5000" stop-opacity="0"/><stop offset="1" stop-color="#FE5000" stop-opacity=".45"/></linearGradient></defs>
   <circle class="anel" cx="180" cy="180" r="174"/><circle class="anel" cx="180" cy="180" r="${(R.a+R.v)/2}"/><circle class="anel c" cx="180" cy="180" r="${(R.c+R.a)/2}"/><circle class="anel c" cx="180" cy="180" r="${R.c-26}"/>
   <line class="eixo" x1="8" y1="180" x2="352" y2="180"/><line class="eixo" x1="180" y1="8" x2="180" y2="352"/>
   <g class="feixe" aria-hidden="true"><path d="M180 180 L352 180 A172 172 0 0 0 301.6 58.4 Z" fill="url(#fx)" opacity=".55"/><line x1="180" y1="180" x2="352" y2="180" stroke="#FE5000" stroke-width="1.5"/></g>
   <circle cx="180" cy="180" r="4" fill="#FE5000"/>
   <text class="setor" x="4" y="12">Grande São Paulo</text><text class="setor" x="4" y="356">SP Interior e MG</text>${blips}</svg>
   <p class="rleg"><span><i class="luz c"></i>Fora do prazo, no centro</span><span><i class="luz a"></i>Em andamento</span><span><i class="luz v"></i>Nada em aberto</span></p>`;}

/* ===== abas ===== */
function renderAbas(){const k=contagem();
  const t=[['solicitacoes','Solicitações',Object.keys(SOL).length,k.crit?'r':''],['nova','Solicitar B.O. online',null],['monitoramento','Monitoramento',k.bo+k.aj,k.crit?'r':''],['lojas','Lojas',null],['regras','Quando solicitar',null]];
  $('#abas').innerHTML=t.map(([id,n,c,r])=>`<button role="tab" aria-selected="${S.tab===id}" data-tab="${id}">${n}${c!=null?`<span class="n ${r||''}">${c}</span>`:''}</button>`).join('');}
/* ===== portal: módulos e navegação na mesma tela ===== */
const IC={
 bo:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3v4a1 1 0 0 0 1 1h4"/><path d="M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2z"/><path d="M12 11v3"/><path d="M12 17h.01"/></svg>',
 radar:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12h-8a1 1 0 1 0-1 1v8a9 9 0 0 0 9-9"/><path d="M16 9a5 5 0 1 0-7 7"/><path d="M20.486 9A9 9 0 1 0 9.004 20.495"/></svg>',
 check:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="m9 14 2 2 4-4"/></svg>',
 banco:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.657 3.582 3 8 3s8-1.343 8-3V6"/><path d="M4 12v6c0 1.657 3.582 3 8 3s8-1.343 8-3v-6"/></svg>',
 acesso:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a12 12 0 0 0 8.5 3A12 12 0 0 1 12 21 12 12 0 0 1 3.5 6 12 12 0 0 0 12 3"/><circle cx="12" cy="11" r="2"/><path d="M12 13v3"/></svg>',
 seta:'<svg class="seta" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 18 6-6-6-6"/></svg>'};
/* ===== módulos e perfis ===== */
IC.alarme='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 18v-6a5 5 0 1 1 10 0v6"/><path d="M5 21a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-1a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2z"/><path d="M21 12h1"/><path d="M18.5 4.5 18 5"/><path d="M2 12h1"/><path d="M12 2v1"/><path d="m4.929 4.929.707.707"/><path d="M12 12v6"/></svg>';
IC.pat='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16.75 12h3.632a1 1 0 0 1 .894 1.447l-2.034 4.069a1 1 0 0 1-1.708.134l-2.124-2.97"/><path d="M17.106 9.053a1 1 0 0 1 .447 1.341l-.894 1.79a1 1 0 0 1-1.341.447L3.61 6.574a1 1 0 0 1-.447-1.341l.894-1.79a1 1 0 0 1 1.341-.447z"/><path d="M2 19h3.76a2 2 0 0 0 1.8-1.1L9 15"/><path d="M2 21v-4"/><path d="M7 9h.01"/></svg>';
IC.cont='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0"/><path d="M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/><path d="M21 21v-2a4 4 0 0 0 -3 -3.85"/></svg>';
IC.pres='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21h18"/><path d="M5 21V8l7-4 7 4v13"/><rect x="9" y="12" width="6" height="5" rx="1"/><path d="M10.5 12v-1.5a1.5 1.5 0 0 1 3 0V12"/></svg>';
IC.cham='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/></svg>';
const PERFIL_NOME={moderador:'Moderador',vigia:'Vigia',sentinela:'Sentinela',lojas:'Lojas'};
const PERFIL_DESC={moderador:'Acesso completo, inclusive aos perfis de acesso.',vigia:'Faz os checklists e atualiza os dados dos módulos. Não vê os perfis de acesso.',sentinela:'Apenas visualiza os módulos.',lojas:'Faz o B.O. online (etapa 1).'};
const TODOS=['moderador','vigia','sentinela','lojas'],TIME=['moderador','vigia','sentinela'];
const MODS=[
 {id:'bo',nome:'B.O. online',desc:'Furto com a loja aberta, em 2 etapas',ic:'bo',href:'#bo-solicitacoes',perfis:TODOS},
 {id:'radar',nome:'Radar por filial',desc:'Mapa de calor e cruzamento dos indicadores',ic:'radar',href:'#radar',perfis:TIME},
 {id:'alarmes',nome:'Disparos de alarmes',desc:'Ocorrências da central de alarmes',ic:'alarme',href:'#alarmes',perfis:TIME},
 {id:'patrimonio',nome:'Patrimônio',desc:'Câmeras, DVRs e zonas por filial',ic:'pat',href:'#patrimonio',perfis:TIME},
 {id:'registros',nome:'Registros de Ocorrências',desc:'Processos, furtos evitados e manutenções',ic:'check',href:'#registros',perfis:TIME},
 {id:'preservacao',nome:'Serviços de preservação',desc:'Solicitações, plantões, multas e faturamento',ic:'pres',href:'#preservacao',perfis:TIME},
 {id:'contatos',nome:'Contatos de lojas',desc:'Cartão de cada loja com seus gestores',ic:'cont',href:'#contatos',perfis:TODOS},
 {id:'chamados',nome:'Análise de chamados',desc:'Tempo e prazo das solicitações internas',ic:'cham',href:'#chamados',perfis:TIME},
 {id:'banco',nome:'Banco de dados',desc:'Consulta e atualizações',ic:'banco',href:'#banco',perfis:TIME,obra:true},
 {id:'acessos',nome:'Perfis de acesso',desc:'Moderador, Vigia, Sentinela e Lojas',ic:'acesso',href:'#acessos',perfis:['moderador']},
 {id:'telemetria',nome:'Acessos',desc:'Quem usa cada módulo, quando e onde há oportunidade',ic:'radar',href:'#telemetria',perfis:['moderador']}];
const BO_TABS=['solicitacoes','nova','monitoramento','lojas','regras'];
const ALM_TABS=['painel','procedimentos','recuperacao','eventos','zonas','incluir','centrais'];
const modDe=id=>MODS.find(m=>m.id===id);
const liberado=id=>{const m=modDe(id);return !!m&&m.perfis.includes(PERFIL);};

let PERFIL='lojas',DONO=false,PLAT_EDIT=false,PLAT_ESC=null,NOME_EU=null,PERFIS={};
function calcPerfil(){const p=PERFIS[MEU_ID]?.perfil,VP=window.VIGIA_PERFIL;
  if(VP&&PERFIL_NOME[VP.papel]){PERFIL=VP.papel;if(VP.nome&&!NOME_EU)NOME_EU=VP.nome;if(!VP.local){MODS.find(m=>m.id==='acessos').nome='Usuários';MODS.find(m=>m.id==='acessos').desc='Liberar acessos, papel e filial de cada pessoa';}}
  else PERFIL=DONO?'moderador':(PERFIL_NOME[p]?p:(PLAT_EDIT?'vigia':PLAT_ESC===false?'sentinela':'lojas'));
  EDITOR=PERFIL==='moderador'||PERFIL==='vigia';if(typeof assinarContatos==='function')assinarContatos();PODE=PERFIL==='sentinela'?false:PLAT_ESC;
  if(NOME_EU!=null)$('#eu').textContent=`${NOME_EU?NOME_EU+', ':''}perfil ${PERFIL_NOME[PERFIL]}`;}

function lerHash(){const h=decodeURIComponent((location.hash||'').slice(1));const i=h.indexOf('-');
  const base=i<0?h:h.slice(0,i),sub=i<0?'':h.slice(i+1);S.pConf=null;
  if(base==='bo'){S.view='bo';S.tab=BO_TABS.includes(sub)?sub:'solicitacoes';}
  else if(base==='alarmes'){S.view='alarmes';S.asub=ALM_TABS.includes(sub)?sub:'painel';}
  else if(base==='patrimonio'){S.view='patrimonio';S.pLoja=sub&&lojaDe(sub)?+sub:null;}
  else if(base==='contatos'||(base==='registros'&&sub==='contatos')){S.view='contatos';S.ksub=K_TABS.includes(sub)?sub:'lojas';}
  else if(base==='preservacao'){S.view='preservacao';S.psub=PR_TABS.includes(sub)?sub:'painel';}
  else if(base==='chamados'){S.view='chamados';S.csub=CH_TABS.includes(sub)?sub:'painel';}
  else if(base==='registros'||base==='checklists'){S.view='registros';S.rsub=REG_TABS.includes(sub)?sub:'painel';}
  else if(MODS.some(m=>m.id===base))S.view=base;
  else S.view='inicio';}
function trilha(){const m=modDe(S.view);if(!m)return '';const pl=S.view==='patrimonio'&&S.pLoja?lojaDe(S.pLoja):null;
  return `<nav class="trilha" aria-label="Você está em"><a href="#inicio">Início</a><span aria-hidden="true">›</span>${pl?`<a href="#patrimonio">${esc(m.nome)}</a><span aria-hidden="true">›</span><b>${esc(pl.nome)}</b>`:`<b>${esc(m.nome)}</b>`}</nav>`;}
function subabas(base,tabs,atual){return `<nav class="subabas" aria-label="Seções">${tabs.map(([id,n])=>`<a href="#${base}-${id}"${atual===id?' aria-current="page"':''}>${esc(n)}</a>`).join('')}</nav>`;}
function vInicio(){const k=contagem(),ab=k.bo+k.aj;const ms=MODS.filter(m=>m.perfis.includes(PERFIL)&&(m.id!=='telemetria'||AUTHV()));
  let pend=0;for(const l of LOJAS)pend+=pendPat(l.num);
  const txt=PERFIL==='lojas'?'Abra o B.O. online para solicitar o registro de um furto ou acompanhar as solicitações da sua loja.':PERFIL==='sentinela'?'Você acompanha todos os módulos em modo de visualização. Cada módulo abre aqui mesmo.':'Escolha a frente de trabalho. Cada módulo abre aqui mesmo, sem sair do VIGIA.';
  const chab=Object.keys(CH_CAM).length+Object.keys(CH_ZONA).length;
  const prab=presList().filter(prAberta).length;
  const cnt=m=>m.id==='preservacao'&&prab?`<span class="cnt" title="Solicitações de preservação em aberto">${prab}</span>`:m.id==='registros'&&chab?`<span class="cnt" title="Chamados de manutenção abertos">${chab}</span>`:m.id==='acessos'&&AUTHV()&&Object.values(USU).some(u=>u.status==='pendente')?`<span class="cnt" title="Pedidos de acesso aguardando liberação">${Object.values(USU).filter(u=>u.status==='pendente').length}</span>`:m.id==='bo'&&ab?`<span class="cnt" title="Solicitações em aberto">${ab}</span>`:m.id==='patrimonio'&&pend?`<span class="cnt" title="Pendências do patrimônio: chamados de câmera ou zona abertos e linhas da ficha na triagem">${pend}</span>`:'';
  return `<h2 class="tit">Módulos</h2><p class="sub">${txt}</p>
  <div class="mods">${ms.map(m=>`<a class="mbtn" href="${m.href}">${IC[m.ic]}<span class="tx"><b>${esc(m.nome)}</b><small>${esc(m.desc)}</small>${m.obra?'<span class="obra" style="align-self:flex-start;margin-top:4px">Em construção</span>':''}</span><span class="fim">${cnt(m)}${IC.seta}</span></a>`).join('')}</div>`;}
function vObra(id){const m=modDe(id);const T={
  checklists:['Checklists do atendimento preventivo','Perguntas do material “Controle e Prevenção – Atendimento Preventivo”, sem pesos, aplicadas por filial pelo Vigia.',['Resposta da loja','Atualização do monitoramento','Indicador no Pit Stop das filiais']],
  banco:['Banco de dados do VIGIA','Consulta única de tudo o que entra no VIGIA, com as atualizações do time.',['Busca por filial, período e situação','Registro de atualizações','Exportação para planilha']]}[id];
  if(!T)return vBloqueado();
  return `<h2 class="tit">${esc(m.nome)}</h2><p class="sub">${esc(m.desc)}.</p><div class="obra-box"><h3>${esc(T[0])}</h3><p>${esc(T[1])} Este módulo está em construção; o que ele vai cobrir:</p><ul>${T[2].map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>
  <p style="margin-top:16px"><a class="btn" href="#inicio">Voltar ao início</a></p>`;}
function vBloqueado(){return `<div class="vazio">Este módulo não está liberado para o perfil ${esc(PERFIL_NOME[PERFIL])}.<p style="margin:12px 0 0"><a class="btn pri" href="#inicio">Voltar ao início</a></p></div>`;}

/* ===== Disparos de alarmes ===== */
let LOTES={},MANU={},ZDOCS={},CENT={},ALR=[],ALR_KEYS=new Set(),ZON=[],ALR_ST='carregando';
const EVN={'122':'ASSALTO','130':'DISPARO','133':'DISPARO ZONA 24HS','301':'PERDA DE REDE AC','302':'BATERIA PRINCIPAL BAIXA OU EM CURTO CIRCUITO','361':'Falha Keep Alive Ethernet','997':'FALHA (não ocorreu fechamento)','999':'Conexão Internet'};
S.af={loja:'',cat:'',de:'',ate:''};S.alim=200;S.asub='painel';S.pLoja=null;S.pConf=null;
const CAT={disparo:'Disparo',panico:'Pânico ou assalto',comunicacao:'Falha de comunicação',energia:'Energia e bateria',fechamento:'Sem fechamento',tecnico:'Falha técnica',acesso:'Acesso e serviço',outro:'Outros',restauracao:'Restauração'};
const CAT_TAG={disparo:'a',panico:'c',comunicacao:'i',energia:'i',fechamento:'a',tecnico:'i',restauracao:'ok'};
function categoria(r){const e=+r.ev,p=r.p||'';if(/^Restaura/i.test(p))return 'restauracao';
  if(p==='Pânico'||e===122)return 'panico';if(e>=130&&e<=139)return 'disparo';
  if([999,361,602].includes(e))return 'comunicacao';if([301,302,311,342].includes(e))return 'energia';
  if(e===997)return 'fechamento';if([300,333,372,145,531].includes(e))return 'tecnico';
  if([401,407,410,991,625].includes(e)||p==='Abertura'||p==='Serviço')return 'acesso';return 'outro';}
function foraHorario(r){if(!r.agA||!r.agF)return null;const h=r.t.slice(11,16);if(r.agA==='00:00'&&r.agF==='00:00')return true;return h<r.agA||h>r.agF;}
function chaveDe(r){const u=r.c?CENT[r.c]?.unidade:'';return +r.loja>0?'L'+(+r.loja):u?'U'+u:r.c?'C'+r.c:'L?';}
function curtoCliente(c){const cl=CENT[c]?.cliente||'';const m=cl.match(/\(([^)]+)\)/);return (m?m[1]:cl.replace(/^GURGELMIX\s+/i,'')).trim()||c;}
function rotuloChave(k){if(k[0]==='U')return k.slice(1);if(k[0]==='L'){const l=lojaDe(k.slice(1));return l?l.nome:'Sem filial';}const c=k.slice(1);return `${curtoCliente(c)} (central ${c})`;}
function linhaAlr(p,extra){const [c,ev,pr,t,agA,agF,o]=p;const r={c:c||'',ev:String(ev||''),p:pr||'',t:t||'',agA:agA||'',agF:agF||'',o:o||''};
  r.loja=extra&&extra.loja!=null?+extra.loja:(CENT[r.c]?.loja??null);r.cat=categoria(r);
  r.fora=extra?(extra.fora==null?null:!!extra.fora):foraHorario(r);r.k=chaveDe(r);if(extra)r.manual=true;return r;}
function montarAlarmes(){const vis=new Set(),L=[];
  for(const d of Object.values(LOTES)){Object.assign(EVN,d.ev||{});for(const ln of (d.linhas||[])){const p=String(ln).split('|');const k=p.slice(0,4).join('|');if(vis.has(k))continue;vis.add(k);L.push(linhaAlr(p));}}
  for(const d of Object.values(MANU)){if(d.ev&&d.evNome&&!EVN[d.ev])EVN[d.ev]=d.evNome;L.push(linhaAlr([d.c||'',d.ev,d.p,d.t,'','',d.obs||''],{loja:d.loja,fora:d.fora}));}
  L.sort((a,b)=>b.t.localeCompare(a.t));ALR=L;ALR_KEYS=vis;parear(L);}
function montarZonas(){const Z=[];for(const d of Object.values(ZDOCS))for(const ln of (d.linhas||[])){const [c,ev,p,zona,q]=String(ln).split('|');const r={c,ev,p,zona,q:+q||0,loja:CENT[c]?.loja??null};r.k=chaveDe(r);Z.push(r);}ZON=Z;}
function filtrarAlr(semCat){const f=S.af;return ALR.filter(r=>(!f.loja||r.k===f.loja)&&(!f.de||r.t.slice(0,10)>=f.de)&&(!f.ate||r.t.slice(0,10)<=f.ate)
  &&(semCat||(f.cat==='fora'?r.cat==='disparo'&&r.fora:!f.cat?r.cat!=='restauracao':r.cat===f.cat)));}
function chavesAlr(){const ks=new Set(ALR.map(r=>r.k));ZON.forEach(z=>ks.add(z.k));return [...ks].sort((a,b)=>rotuloChave(a).localeCompare(rotuloChave(b)));}
function filtrosAlr(comCat,semDatas){const f=S.af;const opt=(v,t,c)=>`<option value="${esc(v)}"${c===v?' selected':''}>${esc(t)}</option>`;
  return `<div class="filtros"><label>Filial ou central<select data-af="loja">${opt('','Todas',f.loja)}${chavesAlr().map(k=>opt(k,rotuloChave(k),f.loja)).join('')}</select></label>
  ${comCat?`<label>Tipo<select data-af="cat">${opt('','Todos, sem restaurações',f.cat)}${opt('fora','Disparos fora do horário',f.cat)}${Object.entries(CAT).map(([k,t])=>opt(k,t,f.cat)).join('')}</select></label>`:''}
  ${semDatas?'':`<label>De<input type="date" data-af="de" value="${esc(f.de)}"></label><label>Até<input type="date" data-af="ate" value="${esc(f.ate)}"></label>`}
  ${f.loja||f.cat||(!semDatas&&(f.de||f.ate))?'<button class="limpar" data-a="limpaf">Limpar filtros</button>':''}</div>`;}
function periodoAlr(){if(!ALR.length)return '';return `${fD(ALR[ALR.length-1].t)} a ${fD(ALR[0].t)}`;}
function contar(L){const o={disparo:0,fora:0,panico:0,comunicacao:0,energia:0,fechamento:0,tecnico:0};for(const r of L){if(r.cat in o)o[r.cat]++;if(r.cat==='disparo'&&r.fora)o.fora++;}return o;}
function agTxt(r){return !r.agA?'—':r.agA==='00:00'&&r.agF==='00:00'?'Sem expediente':`${esc(r.agA)} às ${esc(r.agF)}`;}
function vazioAlr(){return `<div class="vazio">Nenhuma ocorrência no VIGIA ainda.${EDITOR?'<p style="margin:12px 0 0"><a class="btn pri" href="#alarmes-incluir">Incluir dados</a></p>':''}</div>`;}
function vAlarmes(){if(S.asub==='incluir'&&!EDITOR)S.asub='painel';
  const tabs=[['painel','Painel'],['procedimentos','Procedimentos'],['recuperacao','Tempo de restauração'],['eventos','Eventos'],['zonas','Zonas'],...(EDITOR?[['incluir','Incluir dados']]:[]),['centrais','Centrais e filiais']];
  const semC=Object.keys(CENT).filter(c=>CENT[c]?.loja==null&&!CENT[c]?.unidade).length;
  const head=`<h2 class="tit">Disparos de alarmes</h2><p class="sub">Ocorrências da central de alarmes, organizadas por filial.${ALR.length?` Período nos dados: ${periodoAlr()}.`:''}</p>${subabas('alarmes',tabs,S.asub)}`;
  if(ALR_ST==='carregando')return head+'<div class="vazio">Lendo as ocorrências…</div>';
  if(ALR_ST!=='ok')return head+'<div class="vazio">A base do VIGIA não respondeu.</div>';
  const aviso=semC&&S.asub!=='centrais'?`<p class="ro">${semC} ${semC===1?'central':'centrais'} ainda sem filial vinculada; os eventos dela${semC===1?'':'s'} aparecem pelo nome da central. <a href="#alarmes-centrais">${EDITOR?'Vincular agora':'Ver centrais'}</a></p>`:'';
  return head+aviso+({painel:vAlmPainel,procedimentos:vAlmProc,recuperacao:vAlmRecup,eventos:vAlmEventos,zonas:vAlmZonas,incluir:vAlmIncluir,centrais:vAlmCentrais})[S.asub]();}
function grafDias(L){const D=L.filter(r=>r.cat==='disparo');if(!D.length)return '';const m={};
  for(const r of D){const d=r.t.slice(0,10);m[d]=m[d]||{n:0,f:0};m[d].n++;if(r.fora)m[d].f++;}
  const ds=Object.keys(m).sort(),dias=[];for(let d=new Date(ds[0]+'T12:00:00'),f=new Date(ds[ds.length-1]+'T12:00:00');d<=f;d.setDate(d.getDate()+1))dias.push(isoLocal(d));
  const max=Math.max(...dias.map(d=>m[d]?.n||0)),W=dias.length*22+6,H=150;
  const bars=dias.map((d,i)=>{const v=m[d]||{n:0,f:0},h=v.n/max*(H-34),hf=v.f/max*(H-34),x=i*22+5;
    return `<g><title>${fD(d)}: ${v.n} disparo${v.n===1?'':'s'}, ${v.f} fora do horário</title><rect x="${x}" y="${(H-20-h).toFixed(1)}" width="16" height="${h.toFixed(1)}" rx="2" class="b-in"/><rect x="${x}" y="${(H-20-hf).toFixed(1)}" width="16" height="${hf.toFixed(1)}" rx="2" class="b-fora"/>${v.n?`<text x="${x+8}" y="${(H-24-h).toFixed(1)}" text-anchor="middle">${v.n}</text>`:''}<text x="${x+8}" y="${H-6}" text-anchor="middle">${d.slice(8,10)}</text></g>`;}).join('');
  return `<section class="bloco"><header><h3>Disparos por dia</h3><p><span class="luz" style="background:var(--laranja);width:9px;height:9px"></span> fora do horário da loja &nbsp; <span class="luz" style="background:var(--info);width:9px;height:9px"></span> no horário</p></header>
  <div style="overflow-x:auto;padding:8px 10px"><svg class="gd" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="max-width:none;display:block" role="img" aria-label="Disparos por dia">${bars}</svg></div></section>`;}
function vAlmPainel(){if(!ALR.length)return vazioAlr();const L=filtrarAlr(true).filter(r=>r.cat!=='restauracao'),k=contar(L);
  const kp=(cls,cat,n,t)=>`<button class="kpi ${cls}" data-a="kpi" data-v="${cat}"><b>${n}</b><span>${t}</span></button>`;
  const g={};for(const r of L)(g[r.k]=g[r.k]||[]).push(r);
  const rows=Object.entries(g).map(([key,rs])=>({key,...contar(rs)})).sort((a,b)=>b.fora-a.fora||b.disparo-a.disparo||b.panico-a.panico);
  const n=v=>v||'—';
  return `${filtrosAlr(false)}
  <div class="kpis">${kp('l','disparo',k.disparo,'disparos')}${kp('c','fora',k.fora,'disparos fora do horário da loja')}${kp('c','panico',k.panico,'pânico ou assalto')}${kp('a','comunicacao',k.comunicacao,'falhas de comunicação')}${kp('a','energia',k.energia,'energia e bateria')}${kp('a','fechamento',k.fechamento,'sem fechamento')}</div>
  ${grafDias(L)}
  <h3 style="font-size:15px;margin:18px 0 8px">Por filial</h3>
  <div class="tw"><table><thead><tr><th>Filial</th><th class="n">Disparos</th><th class="n">Fora do horário</th><th class="n">Pânico</th><th class="n">Comunicação</th><th class="n">Energia</th><th class="n">Sem fechamento</th><th class="n">Técnicas</th></tr></thead><tbody>
  ${rows.map(r=>`<tr class="clic" tabindex="0" data-a="afl" data-v="${esc(r.key)}"><td><b>${esc(rotuloChave(r.key))}</b>${r.key[0]==='C'?' <span class="tag a">sem filial</span>':r.key[0]==='U'?' <span class="tag">não é loja</span>':''}</td><td class="n">${n(r.disparo)}</td><td class="n">${r.fora?`<b style="color:var(--bad)">${r.fora}</b>`:'—'}</td><td class="n">${n(r.panico)}</td><td class="n">${n(r.comunicacao)}</td><td class="n">${n(r.energia)}</td><td class="n">${n(r.fechamento)}</td><td class="n">${n(r.tecnico)}</td></tr>`).join('')||'<tr><td colspan="8">Nenhum evento com esses filtros.</td></tr>'}
  </tbody></table></div>
  <div class="legenda"><span>Fora do horário: disparo antes da abertura, depois do fechamento ou em dia sem expediente, pela agenda da central.</span><span>Restaurações não entram nas contagens. Clique numa filial para ver os eventos.</span></div>`;}
function vAlmEventos(){if(!ALR.length)return vazioAlr();const L=filtrarAlr(false),vis=L.slice(0,S.alim);
  return `${filtrosAlr(true)}<p class="sub">${L.length} evento${L.length===1?'':'s'}${L.length>vis.length?`, mostrando os ${vis.length} mais recentes`:''}.</p>
  ${L.length?`<div class="tw"><table><thead><tr><th>Data e hora</th><th>Filial</th><th>Evento</th><th>Procedimento</th><th>Tipo</th><th>Agenda do dia</th><th>Obs.</th></tr></thead><tbody>${vis.map(r=>`<tr><td>${fD(r.t)} ${esc(r.t.slice(11,19))}</td><td>${esc(rotuloChave(r.k))}</td><td>${esc(r.ev)} ${esc(EVN[r.ev]||'')}</td><td>${esc(r.p)}</td><td><span class="tag ${CAT_TAG[r.cat]||''}">${esc(CAT[r.cat]||'')}</span>${r.cat==='disparo'&&r.fora?' <span class="tag c">fora do horário</span>':''}${r.manual?' <span class="tag">manual</span>':''}</td><td>${agTxt(r)}</td><td style="white-space:normal;min-width:150px">${esc(r.o)}</td></tr>`).join('')}</tbody></table></div>
  ${L.length>vis.length?'<p style="margin-top:12px"><button class="btn" data-a="mais">Mostrar mais 200</button></p>':''}`:'<div class="vazio">Nenhum evento com esses filtros.</div>'}`;}
function vAlmZonas(){if(!ZON.length)return `<div class="vazio">Nenhuma estatística por zona no VIGIA ainda.${EDITOR?' Inclua o relatório “Estatística de Ocorrências” em Incluir dados.':''}</div>`;
  const f=S.af,Z=ZON.filter(z=>+z.ev>=130&&+z.ev<=139&&z.p==='Alarme'&&(!f.loja||z.k===f.loja)),g={};
  for(const z of Z){const k=z.k+'§'+z.zona;g[k]=g[k]||{k:z.k,zona:z.zona,q:0};g[k].q+=z.q;}
  const rows=Object.values(g).sort((a,b)=>b.q-a.q),tot=rows.reduce((s,r)=>s+r.q,0),per=Object.values(ZDOCS).map(d=>`${fD(d.de)} a ${fD(d.ate)}`).join(', ');
  return `${filtrosAlr(false,true)}<p class="sub">Disparos por zona segundo a estatística da central (${esc(per)}). Zona que dispara muito costuma indicar sensor com defeito, mal posicionado ou um ponto vulnerável da loja.</p>
  ${rows.length?`<div class="tw"><table><thead><tr><th>Filial</th><th>Zona</th><th class="n">Disparos</th><th class="n">Parte do total</th></tr></thead><tbody>${rows.slice(0,80).map(r=>`<tr><td>${esc(rotuloChave(r.k))}</td><td>${esc(r.zona)}</td><td class="n"><b>${r.q}</b></td><td class="n">${tot?(r.q/tot*100).toFixed(1).replace('.',','):'0'}%</td></tr>`).join('')}</tbody></table></div>`:'<div class="vazio">Nenhum disparo por zona com esse filtro.</div>'}`;}
const IMP={};
function vAlmIncluir(){const lotes={};for(const d of Object.values(LOTES)){const k=(d.arquivo||d.origem||'')+'§'+d.de+'§'+d.ate+'§'+(d.importadoEm||'').slice(0,16);lotes[k]=lotes[k]||{arq:d.arquivo||d.origem||'Arquivo',de:d.de,ate:d.ate,n:0,em:d.importadoEm};lotes[k].n+=(d.linhas||[]).length;}
  for(const d of Object.values(ZDOCS))lotes['z'+d.de+d.ate]={arq:d.arquivo||d.origem||'Estatística',de:d.de,ate:d.ate,n:(d.linhas||[]).length,em:d.importadoEm,z:true};
  const evs=Object.entries(EVN).sort((a,b)=>+a[0]-+b[0]).map(([c,t])=>`<option value="${esc(c)}">${esc(c)} - ${esc(t)}</option>`).join('');
  const procs=['Alarme','Restauração','Pânico','Falha Conexão Internet','Falha Fechamento','Abertura','Serviço','Teste'];
  const card=(k,t,d,dica)=>`<section class="bloco"><header><h3>${t}</h3><p>${d}</p></header><div><label class="btn pri" style="align-self:flex-start;cursor:pointer">Escolher arquivo .xlsx<input type="file" accept=".xlsx,.xls" data-imp="${k}" hidden></label><p class="res ${IMP[k]?.cls||''}">${esc(IMP[k]?.txt||dica)}</p></div></section>`;
  return `<div class="imp">${card('analise','Análise de Ocorrências','Relatório da central com todos os eventos, um por linha.','Eventos que já estão no VIGIA são ignorados, então pode incluir relatórios com períodos sobrepostos.')}${card('estatistica','Estatística de Ocorrências','Relatório da central com a quantidade de eventos por zona.','Um relatório do mesmo período substitui o anterior.')}</div>
  <form class="bloco" data-form="manual" data-keep style="margin-top:14px" novalidate><header><h3>Incluir uma ocorrência</h3><p>Para registrar um evento que não veio no relatório da central.</p></header>
   <div class="grade">
    <label class="campo">Filial<select name="loja"><option value="">Selecione</option>${LOJAS_AZ.map(l=>`<option value="${l.num}">${esc(l.nome)} (filial ${l.num})</option>`).join('')}</select></label>
    <label class="campo">Evento<select name="ev"><option value="">Selecione</option>${evs}</select></label>
    <label class="campo">Procedimento<select name="p">${procs.map(p=>`<option>${p}</option>`).join('')}</select></label>
    <label class="campo">Data<input type="date" name="data" max="${HOJE}"></label>
    <label class="campo">Hora<input type="time" name="hora" step="1"></label>
    <label class="campo">A loja estava<select name="fora"><option value="">Não sei</option><option value="n">Aberta</option><option value="s">Fechada</option></select></label>
    <label class="campo full">Observação<input name="obs" maxlength="200"></label>
   </div><div class="dl-pe" style="position:static"><span class="msg erro" id="manMsg"></span><button class="btn pri" type="submit">Incluir ocorrência</button></div></form>
  ${Object.keys(lotes).length?`<h3 style="font-size:15px;margin:18px 0 8px">Relatórios no VIGIA</h3><div class="tw"><table><thead><tr><th>Arquivo</th><th>Período</th><th class="n">Linhas</th><th>Incluído em</th></tr></thead><tbody>${Object.values(lotes).map(l=>`<tr><td>${esc(l.arq)}${l.z?' <span class="tag">por zona</span>':''}</td><td>${fD(l.de)} a ${fD(l.ate)}</td><td class="n">${l.n}</td><td>${fDH(l.em)}</td></tr>`).join('')}</tbody></table></div>`:''}`;}
function vAlmCentrais(){const cs=Object.keys(CENT).sort();if(!cs.length)return '<div class="vazio">Nenhuma central no VIGIA ainda. Elas entram com o primeiro relatório incluído.</div>';
  const cont={};for(const r of ALR)if(r.c)cont[r.c]=(cont[r.c]||0)+1;
  const uns=[...new Set([...UNIDADES,...Object.values(CENT).map(x=>x.unidade).filter(Boolean)])];const sel=c=>{const v=CENT[c]?.loja,u=CENT[c]?.unidade,cur=u?'U:'+u:v===0?'0':v?String(v):'';return `<select data-cent="${esc(c)}"${EDITOR?'':' disabled'} aria-label="Filial da central ${esc(c)}"><option value=""${cur===''?' selected':''}>Sem vínculo</option><optgroup label="Unidades que não são loja">${uns.map(x=>`<option value="${esc('U:'+x)}"${cur==='U:'+x?' selected':''}>${esc(x)}</option>`).join('')}<option value="0"${cur==='0'?' selected':''}>Outra (não é loja)</option></optgroup><optgroup label="Lojas">${LOJAS_AZ.map(l=>`<option value="${l.num}"${cur===String(l.num)?' selected':''}>${esc(l.nome)} (filial ${l.num})</option>`).join('')}</optgroup></select>`;};
  return `<p class="sub">Cada central da empresa de alarmes precisa estar ligada a uma filial para os números entrarem no painel e no Pit Stop. ${EDITOR?'A troca é salva na hora.':''}</p>
  <div class="tw"><table><thead><tr><th>Central</th><th>Cliente na central</th><th>Filial</th><th class="n">Eventos</th></tr></thead><tbody>${cs.map(c=>`<tr><td><b>${esc(c)}</b></td><td style="white-space:normal;min-width:220px">${esc(CENT[c].cliente||'')}</td><td>${sel(c)}</td><td class="n">${cont[c]||'—'}</td></tr>`).join('')}</tbody></table></div>`;}
async function salvarCentral(c,v){const lista=JSON.parse(JSON.stringify(CENT));lista[c]={...(lista[c]||{}),loja:v===''?null:v.startsWith('U:')?0:+v,unidade:v.startsWith('U:')?v.slice(2):null};
  try{await DB.collection('config').doc('centrais').set({lista,atualizadoEm:new Date().toISOString(),atualizadoPor:MEU_ID});toast('Vínculo salvo.');}
  catch(e){toast(e?.code==='not_granted'?'Seu perfil não pode alterar este vínculo.':'Não foi possível salvar. Tente de novo.');render();}}

/* tempo de restauração e participação por procedimento */
let PARES=[],ORF=[];
const UNIDADES=['Escritório Franca','Escritório Barueri','CD'];
const ehDisp=r=>+r.ev>=130&&+r.ev<=139;
function parear(L){const asc=L.filter(r=>ehDisp(r)&&(r.cat==='disparo'||r.cat==='restauracao')).sort((a,b)=>a.t.localeCompare(b.t)||(a.cat==='disparo'?-1:1));
  const pil={},P=[],O=[];
  for(const r of asc){const g=r.c||r.k;
    if(r.cat==='disparo'){const p={k:r.k,c:r.c,tA:r.t,fora:r.fora,tR:null,seg:null};(pil[g]=pil[g]||[]).push(p);P.push(p);}
    else{const s=pil[g];if(s&&s.length){const p=s.pop();p.tR=r.t;p.seg=Math.max(0,(new Date(r.t)-new Date(p.tA))/1000);}else O.push({k:r.k,t:r.t});}}
  PARES=P;ORF=O;}
function durTxt(s){if(s==null)return '—';s=Math.round(s);if(s<60)return `${s} s`;const m=Math.floor(s/60);if(s<3600)return `${m} min`;const h=Math.floor(s/3600),mm=Math.floor((s%3600)/60);if(s<86400)return `${h} h${mm?` ${mm} min`:''}`;const d=Math.floor(s/86400),hh=Math.floor((s%86400)/3600);return `${d} d${hh?` ${hh} h`:''}`;}
function mediana(a){if(!a.length)return null;const s=a.slice().sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;}
const pct=(n,t)=>t?(n/t*100).toFixed(1).replace('.',',')+'%':'0%';
function barras(itens,tot){const max=Math.max(1,...itens.map(x=>x.n));
  return `<div class="fx">${itens.map(x=>`<span>${esc(x.t)}</span><span class="bar"><i class="${x.c||''}" style="width:${(x.n/max*100).toFixed(1)}%"></i></span><b>${x.n}</b><span>${pct(x.n,tot)}</span>`).join('')}</div>`;}
const FAIXAS=[[60,'Até 1 min'],[900,'De 1 a 15 min'],[3600,'De 15 min a 1 h'],[14400,'De 1 a 4 h','a'],[86400,'De 4 a 24 h','a'],[Infinity,'Mais de 24 h','c']];
function noFiltro(k,t){const f=S.af;return (!f.loja||k===f.loja)&&(!f.de||t.slice(0,10)>=f.de)&&(!f.ate||t.slice(0,10)<=f.ate);}
function vAlmRecup(){if(!ALR.length)return vazioAlr();
  const P=PARES.filter(p=>noFiltro(p.k,p.tA)),R=P.filter(p=>p.seg!=null),N=P.filter(p=>p.seg==null),orf=ORF.filter(o=>noFiltro(o.k,o.t)).length;
  const segs=R.map(p=>p.seg),med=mediana(segs),media=segs.length?segs.reduce((a,b)=>a+b,0)/segs.length:null,h1=R.filter(p=>p.seg>3600).length,h24=R.filter(p=>p.seg>86400).length;
  const fx=FAIXAS.map(([lim,t,c],i)=>({t,c,n:R.filter(p=>p.seg<=lim&&(i===0||p.seg>FAIXAS[i-1][0])).length}));fx.push({t:'Sem restauração',c:'c',n:N.length});
  const g={};for(const p of P){const o=g[p.k]=g[p.k]||{n:0,segs:[],h1:0,sem:0,max:0};o.n++;if(p.seg==null)o.sem++;else{o.segs.push(p.seg);if(p.seg>3600)o.h1++;if(p.seg>o.max)o.max=p.seg;}}
  const rows=Object.entries(g).map(([k,o])=>({k,...o,med:mediana(o.segs),media:o.segs.length?o.segs.reduce((a,b)=>a+b,0)/o.segs.length:null})).sort((a,b)=>(b.sem+b.h1)-(a.sem+a.h1)||b.max-a.max);
  const crit=P.filter(p=>p.seg==null||p.seg>3600).sort((a,b)=>b.tA.localeCompare(a.tA)),vis=crit.slice(0,S.alim);
  const kp=(cls,v,t)=>`<div class="kpi ${cls}"><b>${v}</b><span>${t}</span></div>`;
  return `${filtrosAlr(false)}
  <p class="sub">Tempo entre cada disparo e a restauração dele. O relatório não traz a zona, então cada restauração é ligada ao disparo mais recente ainda aberto na mesma central; disparos das últimas horas do período podem ter sido restaurados depois do fim do relatório.</p>
  <div class="kpis">${kp('l',R.length,`disparos restaurados, de ${P.length}`)}${kp('',durTxt(med),'tempo mediano de restauração')}${kp('',durTxt(media),'tempo médio (puxado pelos casos longos)')}${kp('a',h1,'restaurados depois de 1 h')}${kp('c',h24,'restaurados depois de 24 h')}${kp('c',N.length,'disparos sem restauração')}</div>
  ${orf?`<p class="ro">${orf} restauraç${orf===1?'ão':'ões'} sem disparo anterior no período, provavelmente de disparos ocorridos antes do início do relatório.</p>`:''}
  <section class="bloco"><header><h3>Tempo até a restauração</h3><p>Quantidade de disparos em cada faixa de tempo.</p></header>${barras(fx,P.length)}</section>
  <h3 style="font-size:15px;margin:18px 0 8px">Por filial</h3>
  <div class="tw"><table><thead><tr><th>Filial</th><th class="n">Disparos</th><th class="n">Tempo mediano</th><th class="n">Tempo médio</th><th class="n">Maior tempo</th><th class="n">Depois de 1 h</th><th class="n">Sem restauração</th></tr></thead><tbody>
  ${rows.map(r=>`<tr class="clic" tabindex="0" data-a="afl-rec" data-v="${esc(r.k)}"><td><b>${esc(rotuloChave(r.k))}</b>${r.k[0]==='C'?' <span class="tag a">sem filial</span>':r.k[0]==='U'?' <span class="tag">não é loja</span>':''}</td><td class="n">${r.n}</td><td class="n">${durTxt(r.med)}</td><td class="n">${durTxt(r.media)}</td><td class="n">${durTxt(r.max||null)}</td><td class="n">${r.h1?`<b style="color:var(--warn)">${r.h1}</b>`:'—'}</td><td class="n">${r.sem?`<b style="color:var(--bad)">${r.sem}</b>`:'—'}</td></tr>`).join('')||'<tr><td colspan="7">Nenhum disparo com esses filtros.</td></tr>'}
  </tbody></table></div>
  <h3 style="font-size:15px;margin:18px 0 8px">Disparos para olhar de perto <span class="tag">${crit.length}</span></h3><p class="sub">Restaurados depois de 1 hora ou ainda sem restauração, do mais recente para o mais antigo.</p>
  ${crit.length?`<div class="tw"><table><thead><tr><th>Disparo</th><th>Filial</th><th>Restauração</th><th class="n">Tempo</th><th></th></tr></thead><tbody>${vis.map(p=>`<tr><td>${fD(p.tA)} ${esc(p.tA.slice(11,19))}</td><td>${esc(rotuloChave(p.k))}</td><td>${p.tR?`${fD(p.tR)} ${esc(p.tR.slice(11,19))}`:'<span class="tag c">sem restauração</span>'}</td><td class="n">${p.seg==null?'—':`<b>${durTxt(p.seg)}</b>`}</td><td>${p.fora?'<span class="tag c">fora do horário</span>':''}</td></tr>`).join('')}</tbody></table></div>
  ${crit.length>vis.length?'<p style="margin-top:12px"><button class="btn" data-a="mais">Mostrar mais 200</button></p>':''}`:'<div class="vazio">Nenhum disparo demorado ou sem restauração com esses filtros.</div>'}`;}
const COR_PROC=p=>/^Restaura/.test(p)?'v':p==='Alarme'?'l':p==='Pânico'?'c':/^Falha/.test(p)?'a':'';
function vAlmProc(){if(!ALR.length)return vazioAlr();const L=filtrarAlr(true),tot=L.length,cont={};
  for(const r of L){const p=r.p||'Sem procedimento';cont[p]=(cont[p]||0)+1;}
  const procs=Object.keys(cont).sort((a,b)=>cont[b]-cont[a]);
  const g={};for(const r of L){const o=g[r.k]=g[r.k]||{n:0};o.n++;const p=r.p||'Sem procedimento';o[p]=(o[p]||0)+1;}
  const rows=Object.entries(g).sort((a,b)=>b[1].n-a[1].n);
  return `${filtrosAlr(false)}
  <p class="sub">Quanto cada procedimento representa no total de eventos da central, restaurações incluídas. ${tot} evento${tot===1?'':'s'} no filtro.</p>
  <section class="bloco"><header><h3>Participação por procedimento</h3></header>${barras(procs.map(p=>({t:p,n:cont[p],c:COR_PROC(p)})),tot)}</section>
  <h3 style="font-size:15px;margin:18px 0 8px">Por filial</h3><p class="sub">Participação de cada procedimento nos eventos da filial.</p>
  <div class="tw"><table><thead><tr><th>Filial</th><th class="n">Eventos</th>${procs.map(p=>`<th class="n">${esc(p)}</th>`).join('')}</tr></thead><tbody>
  ${rows.map(([k,o])=>`<tr class="clic" tabindex="0" data-a="afl" data-v="${esc(k)}"><td><b>${esc(rotuloChave(k))}</b></td><td class="n">${o.n}</td>${procs.map(p=>`<td class="n"${o[p]?` title="${o[p]} evento${o[p]===1?'':'s'}"`:''}>${o[p]?pct(o[p],o.n):'—'}</td>`).join('')}</tr>`).join('')}
  </tbody></table></div>`;}

/* leitura das planilhas da central */
const XLSX_URL='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
function carregarXLSX(){if(window.XLSX)return Promise.resolve(window.XLSX);return new Promise((ok,ko)=>{const s=document.createElement('script');s.src=XLSX_URL;s.onload=()=>ok(window.XLSX);s.onerror=()=>ko(new Error('xlsx'));document.head.appendChild(s);});}
async function lerPlanilha(file){const X=await carregarXLSX();const wb=X.read(new Uint8Array(await file.arrayBuffer()),{type:'array'});return X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true,defval:''});}
function cabecalho(rows){const h=rows.findIndex(r=>String(r[0]).trim()==='Central');if(h<0)return null;const col={};rows[h].forEach((v,i)=>{const t=String(v).trim();if(t&&!(t in col))col[t]=i;});
  const tit=rows.slice(0,h).map(r=>r.join(' ')).join(' ');const m=tit.match(/(\d{2})\/(\d{2})\/(\d{4})\s+AT[ÉE]\s+(\d{2})\/(\d{2})\/(\d{4})/i);
  return {h,col,de:m?`${m[3]}-${m[2]}-${m[1]}`:'',ate:m?`${m[6]}-${m[5]}-${m[4]}`:''};}
const txt=v=>String(v??'').trim().replace(/\|/g,'/');
function dataHora(v){if(typeof v==='number')return new Date(Math.round((v-25569)*864e5)).toISOString().slice(0,19);const m=String(v).match(/(\d{2})\/(\d{2})\/(\d{4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?/);return m?`${m[3]}-${m[2]}-${m[1]}T${m[4].padStart(2,'0')}:${m[5]}:${m[6]||'00'}`:'';}
function hhmm(v){if(v===''||v==null)return '';if(typeof v==='number'){const t=Math.round((v%1)*1440);return `${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`;}const m=String(v).match(/(\d{1,2}):(\d{2})/);return m?`${m[1].padStart(2,'0')}:${m[2]}`:'';}
const semAcento=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function lojaPorNome(cl){const n=semAcento(cl);if(n.includes('escritorio'))return null;if(/\bb\.\s?h\b/.test(n))return 9;for(const l of LOJAS)if(n.includes(semAcento(l.nome)))return l.num;return null;}
function centraisNovas(rows,c,C,acc){for(const r of rows.slice(c.h+1)){const cen=txt(r[C.Central]);if(/^\d/.test(cen)&&!CENT[cen]&&!acc[cen]){const cl=txt(r[C.Cliente]);acc[cen]={cliente:cl,loja:lojaPorNome(cl)};}}return acc;}
async function salvarCentraisNovas(novas){if(Object.keys(novas).length)await DB.collection('config').doc('centrais').set({lista:{...CENT,...novas},atualizadoEm:new Date().toISOString(),atualizadoPor:MEU_ID});}
async function importarAnalise(file){const rows=await lerPlanilha(file),c=cabecalho(rows);
  if(!c||!('Hora Oco.' in c.col)||!('Evento' in c.col))throw new Error('formato');
  const C=c.col,ev={},novas=[],vis=new Set(ALR_KEYS);let rep=0;
  for(const r of rows.slice(c.h+1)){const cen=txt(r[C.Central]);if(!/^\d/.test(cen))continue;
    const e=txt(r[C.Evento]),i=e.indexOf(' - '),code=(i>0?e.slice(0,i):e).trim();if(i>0)ev[code]=e.slice(i+3).replace(/\s+/g,' ').replace(/^[\s-]+|[\s-]+$/g,'');
    const t=dataHora(r[C['Hora Oco.']]);if(!t)continue;const p=txt(r[C.Procedimento]),k=[cen,code,p,t].join('|');
    if(vis.has(k)){rep++;continue;}vis.add(k);
    novas.push([cen,code,p,t,hhmm(r[C['Ag A']]),hhmm(r[C['Ag F']]),txt(r[C['Obs.']])].join('|'));}
  const base=Date.now().toString(36),agora=new Date().toISOString();
  for(let i=0,n=0;i<novas.length;i+=1400,n++)await DB.collection('alarmes').doc(`l${base}-${n}`).set({de:c.de,ate:c.ate,origem:'Análise de Ocorrências',arquivo:file.name,importadoEm:agora,importadoPor:MEU_ID,ev,linhas:novas.slice(i,i+1400)});
  const nc=centraisNovas(rows,c,C,{});await salvarCentraisNovas(nc);
  return {novas:novas.length,rep,cent:Object.keys(nc).length};}
async function importarEstatistica(file){const rows=await lerPlanilha(file),c=cabecalho(rows);if(!c||!('Zona' in c.col))throw new Error('formato');
  const C=c.col,L=[];for(const r of rows.slice(c.h+1)){const cen=txt(r[C.Central]);if(!/^\d/.test(cen))continue;L.push([cen,txt(r[C.Evento]).split(' - ')[0].trim(),txt(r[C.Procedimento]),txt(r[C.Zona]).replace(/\s+/g,' '),txt(r[C['Qtd.']])].join('|'));}
  if(!L.length)throw new Error('formato');
  await DB.collection('alarmes_zonas').doc(`z${c.de.replace(/-/g,'')}-${c.ate.replace(/-/g,'')}`).set({de:c.de,ate:c.ate,origem:'Estatística de Ocorrências',arquivo:file.name,importadoEm:new Date().toISOString(),importadoPor:MEU_ID,linhas:L});
  const nc=centraisNovas(rows,c,C,{});await salvarCentraisNovas(nc);return {n:L.length,cent:Object.keys(nc).length};}

/* ===== Patrimônio ===== */
let PAT={};const PADRAO_DVR=4,PADRAO_CAM=16;
const rid=()=>Math.random().toString(36).slice(2,9);
const camsPadrao=(n,novo)=>Array.from({length:n},(_,i)=>({id:novo?rid():'c'+(i+1),nome:`Câmera ${String(i+1).padStart(2,'0')}`,on:true}));
function patDe(n){const d=PAT[n]?JSON.parse(JSON.stringify(PAT[n])):{};
  if(!Array.isArray(d.dvrs)){d._padrao=true;d.dvrs=Array.from({length:PADRAO_DVR},(_,i)=>({id:'d'+(i+1),nome:`DVR ${i+1}`,cams:camsPadrao(PADRAO_CAM)}));}
  if(!Array.isArray(d.zonas))d.zonas=[];if(!Array.isArray(d.triagem))d.triagem=[];return d;}
function resumoPat(n){const p=PAT[n];if(!p||!Array.isArray(p.dvrs))return {dvr:PADRAO_DVR,cam:PADRAO_DVR*PADRAO_CAM,off:0,zon:(p?.zonas||[]).length,tri:(p?.triagem||[]).length};
  let cam=0,off=0;for(const v of p.dvrs)for(const c of (v.cams||[])){cam++;if(!c.on)off++;}return {dvr:p.dvrs.length,cam,off,zon:(p.zonas||[]).length,tri:(p.triagem||[]).length};}
function zonasRel(n){const m=new Map();for(const z of ZON){if(+z.loja!==+n)continue;const mm=String(z.zona).match(/Zona\s+(\d+)\s*\((.*)\)/i);
  if(!mm||+mm[1]===0||/n[ãa]o cadastrad/i.test(mm[2]))continue;if(!m.has(+mm[1]))m.set(+mm[1],{n:+mm[1],nome:mm[2].trim()});}return [...m.values()].sort((a,b)=>a.n-b.n);}
function vPatrimonio(){if(S.pLoja)return vPatLoja(S.pLoja);
  const rows=LOJAS_AZ.map(l=>({l,...resumoPat(l.num)})),tot=rows.reduce((a,r)=>({dvr:a.dvr+r.dvr,cam:a.cam+r.cam,off:a.off+r.off,zon:a.zon+r.zon,tri:a.tri+(r.tri||0)}),{dvr:0,cam:0,off:0,zon:0,tri:0});
  return `<h2 class="tit">Patrimônio</h2><p class="sub">Câmeras, gravadores (DVR) e zonas de alarme de cada filial. Toda filial começa com ${PADRAO_DVR} DVRs de ${PADRAO_CAM} câmeras; ${EDITOR?'abra a filial para ajustar ao que existe na loja.':'o Moderador e o Vigia ajustam ao que existe na loja.'}</p>
  <div class="kpis"><div class="kpi"><b>${tot.dvr}</b><span>DVRs</span></div><div class="kpi l"><b>${tot.cam}</b><span>câmeras</span></div>${(()=>{let q=0;for(const l of LOJAS)q+=pendPat(l.num);return `<div class="kpi ${q?'a':''}"><b>${q}</b><span>pendências (chamados abertos e triagem)</span></div>`;})()}<div class="kpi"><b>${tot.off}</b><span>câmeras sem imagem, que nunca tiveram</span></div><div class="kpi"><b>${tot.zon}</b><span>zonas de alarme cadastradas</span></div>${tot.tri?`<div class="kpi a"><b>${tot.tri}</b><span>linhas da ficha na triagem</span></div>`:''}</div>
  <div class="tw"><table><thead><tr><th>Filial</th><th>Distrito</th><th class="n">DVRs</th><th class="n">Câmeras</th><th class="n">Sem imagem</th><th class="n">Chamados abertos</th><th class="n">Zonas de alarme</th><th class="n">Triagem</th><th>Câmeras</th></tr></thead><tbody>
  ${rows.map(r=>`<tr class="clic" tabindex="0" data-a="patloja" data-v="${r.l.num}"><td><b>${esc(r.l.nome)}</b> <small style="color:var(--muted)">${r.l.num}</small></td><td>${esc(r.l.distrito)}</td><td class="n">${r.dvr}</td><td class="n">${r.cam}</td><td class="n">${r.off||'—'}</td><td class="n">${(()=>{const q=chAbertosLoja(r.l.num);return q?`<b style="color:var(--warn)">${q}</b>`:'—';})()}</td><td class="n">${r.zon||'—'}</td><td class="n">${r.tri?`<span class="tag a">${r.tri}</span>`:'—'}</td><td>${Array.isArray(PAT[r.l.num]?.dvrs)?`<span class="tag ok">Conferidas em ${fD(PAT[r.l.num].camerasEm||PAT[r.l.num].atualizadoEm)}</span>`:'<span class="tag">Padrão, a conferir</span>'}</td></tr>`).join('')}
  </tbody></table></div>`;}
function vPatLoja(n){const l=lojaDe(n);if(!l)return '<div class="vazio">Filial não encontrada.</div>';
  const d=patDe(n),r=resumoPat(n),ed=EDITOR&&!!DB,rel=zonasRel(n).filter(z=>!d.zonas.some(x=>+x.n===z.n)&&!d.triagem.some(t=>t.n===z.n));
  return `<h2 class="tit">${esc(l.nome)} <small style="color:var(--muted);font-weight:600">filial ${l.num}</small></h2>
  <p class="sub">${r.dvr} DVR${r.dvr===1?'':'s'}, ${r.cam} câmera${r.cam===1?'':'s'}${r.off?`, ${r.off} sem imagem`:''} e ${r.zon} zona${r.zon===1?'':'s'} de alarme. ${PAT[n]?`Atualizado em ${fDH(PAT[n].atualizadoEm)}.`:'Cadastro padrão, ainda não conferido.'}${ed?' Clique numa câmera para mudar o nome, a situação ou removê-la.':''}</p>
  <div class="legenda" style="margin:0 2px 12px"><span><i class="luz v"></i>Câmera com imagem</span><span><i class="luz a"></i>Chamado de manutenção aberto</span><span><i class="luz g"></i>Chamado de instalação de câmera nova</span><span><i class="luz x"></i>Sem imagem (nunca teve, não é pendência)</span></div>
  ${ed?'':'<p class="ro">Somente o Moderador e o Vigia alteram o patrimônio.</p>'}
  <div style="display:flex;flex-direction:column;gap:14px">${vTriagem(n,d,ed)}
  ${d.dvrs.map((v,i)=>{const off=v.cams.filter(c=>!c.on).length;return `<section class="bloco"><header class="dvr-top"><h3>${esc(v.nome)}</h3><span class="tag">${v.cams.length} câmera${v.cams.length===1?'':'s'}</span>${off?`<span class="tag">${off} sem imagem</span>`:''}${ed?`<button class="btn peq" data-a="dvr-nome" data-i="${i}">Renomear</button><button class="btn peq" data-a="cam-add" data-i="${i}">Adicionar câmera</button><button class="btn peq perigo" data-a="dvr-del" data-i="${i}">${S.pConf===v.id?'Confirmar remoção':'Remover DVR'}</button>`:''}</header>
   ${v.cams.length?`<div class="cams">${v.cams.map((c,j)=>{const ch=chCam(n,v.id,c.id);const inst=ch&&ch.natureza==='instalacao';return `<button class="cam${inst?' inst':ch?' ch':c.on?'':' off'}" data-a="cam" data-i="${i}" data-j="${j}"${ed?'':' disabled'} title="${esc(c.nome)}${inst?`, chamado ${esc(ch.chamado)} de instalação de câmera nova`:ch?`, chamado ${esc(ch.chamado)} aberto`:c.on?'':', sem imagem'}"><b><span class="luz ${inst?'g':ch?'a':c.on?'v':'x'}" style="width:8px;height:8px"></span>${String(j+1).padStart(2,'0')}</b><small>${inst?`Instalação ${esc(ch.chamado)}`:ch?`Chamado ${esc(ch.chamado)}`:esc(c.nome)}</small></button>`;}).join('')}</div>`:'<p class="sub" style="padding:12px 16px;margin:0">Nenhuma câmera neste DVR.</p>'}</section>`;}).join('')}
  ${ed?'<p style="margin:0"><button class="btn pri" data-a="dvr-add">Adicionar DVR</button></p>':''}
  <section class="bloco"><header><h3>Zonas de alarme</h3><p>A ficha resumida da central é a referência das zonas. Zonas sem ficha podem ser cadastradas aqui ou aproveitadas dos relatórios de ocorrência.</p></header>
   ${d.zonas.length?`<div class="tw" style="border:0;border-radius:0"><table><thead><tr><th class="n">Zona</th><th>Descrição</th><th>Tipo</th><th>Origem</th>${ed?'<th></th>':''}</tr></thead><tbody>${d.zonas.slice().sort((a,b)=>a.n-b.n).map(z=>`<tr><td class="n" style="width:80px"><b>${String(z.n).padStart(3,'0')}</b></td><td>${esc(z.nome)}${(()=>{const ch=chZona(n,z.n);return ch?` <span class="tag a">Chamado ${esc(ch.chamado)} aberto</span>`:'';})()}</td><td>${esc(z.tipo||'—')}</td><td><span class="tag${z.origem==='ficha'?' ok':''}">${z.origem==='ficha'?'Ficha resumida':z.origem==='relatório'?'Relatório':'Manual'}${z.editada?', renomeada':''}</span></td>${ed?`<td class="n" style="white-space:nowrap"><button class="btn lnk" data-a="zona-ren" data-v="${z.n}">Renomear</button>${chZona(n,z.n)?'':`<button class="btn lnk" data-a="zona-ch" data-v="${z.n}">Abrir chamado</button>`}<button class="btn lnk" data-a="zona-del" data-v="${z.n}" style="color:var(--bad)">Remover</button></td>`:''}</tr>`).join('')}</tbody></table></div>`:'<p class="sub" style="padding:12px 16px;margin:0">Nenhuma zona cadastrada.</p>'}
   ${rel.length?`<div style="padding:12px 16px;border-top:1px solid var(--line)"><p style="margin:0 0 8px;font-size:13.5px;color:var(--muted)">${rel.length} zona${rel.length===1?' aparece':'s aparecem'} nos relatórios desta filial: ${rel.slice(0,8).map(z=>esc(`${String(z.n).padStart(3,'0')} ${z.nome}`)).join(', ')}${rel.length>8?'…':''}</p>${ed?`<button class="btn" data-a="zona-rel">Cadastrar ${rel.length===1?'esta zona':`as ${rel.length} zonas`}</button>`:''}</div>`:''}
   ${ed?`<form data-form="zona" data-keep class="grade" style="border-top:1px solid var(--line)" novalidate><label class="campo">Número da zona<input name="n" type="number" min="0" max="999"></label><label class="campo" style="grid-column:span 2">Descrição<input name="nome" maxlength="80" placeholder="Ex.: Portão do estoque"></label><div class="full"><button class="btn" type="submit">Adicionar zona</button></div></form>`:''}
  </section></div>
  ${ed?cardFicha():''}${vDecisoes(d)}<p style="margin-top:16px"><a class="btn" href="#patrimonio">Voltar ao patrimônio</a></p>`;}
async function salvarPat(n,d,ok,dvr){if(!DB)return;const doc={...d,atualizadoEm:new Date().toISOString(),atualizadoPor:MEU_ID};delete doc._padrao;if(d._padrao&&!dvr)delete doc.dvrs;
  if(dvr)doc.camerasEm=doc.atualizadoEm;
  try{await DB.collection('patrimonio').doc(String(n)).set(doc);PAT[n]=doc;if(ok){document.activeElement?.blur?.();render();toast(ok);}}
  catch(e){if(ok===null)throw e;toast(e?.code==='not_granted'?'Seu perfil não pode alterar o patrimônio.':'Não foi possível salvar. Tente de novo.');}}
function acaoPat(a,t){const n=S.pLoja;if(!n||!EDITOR)return;const d=patDe(n),i=+t.dataset.i;
  if(a==='dvr-add'){d.dvrs.push({id:rid(),nome:`DVR ${d.dvrs.length+1}`,cams:camsPadrao(PADRAO_CAM,true)});return salvarPat(n,d,'DVR adicionado com 16 câmeras.',true);}
  if(a==='cam-add'){const v=d.dvrs[i];v.cams.push({id:rid(),nome:`Câmera ${String(v.cams.length+1).padStart(2,'0')}`,on:true});return salvarPat(n,d,'Câmera adicionada.',true);}
  if(a==='dvr-del'){const v=d.dvrs[i];if(S.pConf!==v.id){S.pConf=v.id;render();return;}S.pConf=null;d.dvrs.splice(i,1);return salvarPat(n,d,`${v.nome} removido.`,true);}
  if(a==='zona-del'){d.zonas=d.zonas.filter(z=>+z.n!==+t.dataset.v);return salvarPat(n,d,'Zona removida.');}
  if(a==='zona-rel'){for(const z of zonasRel(n))if(!d.zonas.some(x=>+x.n===z.n))d.zonas.push({n:z.n,nome:z.nome,origem:'relatório'});return salvarPat(n,d,'Zonas cadastradas.');}
  if(a==='cam'||a==='dvr-nome')abrirPat(a,i,+t.dataset.j);}
function abrirZona(nz){const d=patDe(S.pLoja),z=d.zonas.find(x=>+x.n===+nz);if(!z)return;
  $('#dlg2').innerHTML=`<form data-form="zren" data-zn="${z.n}" novalidate><div class="dl-top"><div><h3 id="dlg2Tit">Zona ${pad3(z.n)}</h3><p>${esc(lojaDe(S.pLoja).nome)}</p></div><button type="button" class="fechar" data-fechar2>Fechar</button></div>
  <div class="dl-body"><label class="campo">Descrição da zona<input name="nome" maxlength="80" value="${esc(z.nome)}"></label><label class="campo">Tipo do sensor<input name="tipo" maxlength="40" value="${esc(z.tipo||'')}" placeholder="Ex.: 5301, Mag pesado"></label></div>
  <div class="dl-pe"><button class="btn pri" type="submit">Salvar</button></div></form>`;$('#dlg2').showModal();}
function abrirPat(tipo,i,j){const d=patDe(S.pLoja),v=d.dvrs[i];if(!v)return;const c=tipo==='cam'?v.cams[j]:null;
  $('#dlg2').innerHTML=`<form data-form="pat" data-tipo="${tipo}" data-i="${i}" data-j="${c?j:''}" novalidate><div class="dl-top"><div><h3 id="dlg2Tit">${c?`${esc(v.nome)}, câmera ${String(j+1).padStart(2,'0')}`:`Renomear ${esc(v.nome)}`}</h3><p>${esc(lojaDe(S.pLoja).nome)}</p></div><button type="button" class="fechar" data-fechar2>Fechar</button></div>
  <div class="dl-body"><label class="campo">${c?'Nome ou local da câmera':'Nome do DVR'}<input name="nome" maxlength="60" value="${esc(c?c.nome:v.nome)}"></label>
  ${c?`<div class="campo"><span>Situação</span><span class="op"><label><input type="radio" name="on" value="s"${c.on?' checked':''}><span>Com imagem</span></label><label><input type="radio" name="on" value="n"${c.on?'':' checked'}><span>Sem imagem</span></label></span></div>`:''}</div>
  ${c?(()=>{const ch=chCam(S.pLoja,v.id,c.id);return ch?`<p class="ro" style="margin:0">${ch.natureza==='instalacao'?'Chamado de instalação de câmera nova':'Chamado'} ${esc(ch.chamado)} aberto em ${fD(ch.data)}. <a href="#registros-lista" data-fechar2>Ver nos Registros de Ocorrências</a></p>`:`<button type="button" class="btn" data-chcam="${i}:${j}" style="align-self:flex-start">${c.on?'Abrir chamado de manutenção':'Abrir chamado de instalação de câmera nova'}</button>`;})():''}</div>
  <div class="dl-pe">${c?'<button type="button" class="btn perigo" data-remcam style="margin-right:auto">Remover câmera</button>':''}<button class="btn pri" type="submit">Salvar</button></div></form>`;
  $('#dlg2').showModal();}
$('#dlg2').addEventListener('click',e=>{if(e.target.closest('[data-fechar2]')){$('#dlg2').close();return;}
  if(e.target.closest('[data-addlinha]')){$('#contLinhas').insertAdjacentHTML('beforeend',linhaCont({}));return;}
  const tl=e.target.closest('[data-tira-linha]');if(tl){tl.closest('.cont-l').remove();return;}
  if(e.target.closest('[data-confinst]')){$('#dlg2').close();if(S.rf){S.rf.confInst=true;salvarReg();}return;}
  const cc=e.target.closest('[data-chcam]');if(cc){const [i,j]=cc.dataset.chcam.split(':').map(Number);const v=patDe(S.pLoja).dvrs[i];S.rf={tipo:'camera',loja:String(S.pLoja),dvrId:v.id,camId:v.cams[j].id,data:HOJE};$('#dlg2').close();location.hash='#registros-novo';return;}
  if(e.target.closest('[data-remcam]')){const f=$('#dlg2 form'),d=patDe(S.pLoja);d.dvrs[+f.dataset.i].cams.splice(+f.dataset.j,1);$('#dlg2').close();salvarPat(S.pLoja,d,'Câmera removida.',true);}});

/* ficha resumida: zonas de alarme com triagem */
const normN=s=>semAcento(String(s||'')).replace(/\s+/g,' ').trim();
const MOTIVO={erro:'Erro na linha',duplicada:'Duplicada na ficha',conflito:'Nome diferente'};
async function lerFicha(file){const X=await carregarXLSX();const wb=X.read(new Uint8Array(await file.arrayBuffer()),{type:'array'});const res=[];
  for(const nome of wb.SheetNames){const rows=X.utils.sheet_to_json(wb.Sheets[nome],{header:1,raw:false,defval:''});let central='',cliente='';
    for(let i=0;i<rows.length;i++){const r=rows[i].map(v=>String(v).trim()),j=r.indexOf('CENTRAL');if(j>=0){const prox=(rows[i+1]||[]).map(v=>String(v).trim());central=prox[j]||'';const k=r.indexOf('CLIENTE');if(k>=0)cliente=prox[k]||'';break;}}
    const zi=rows.findIndex(r=>r.some(v=>String(v).trim().toUpperCase()==='ZONAS'));if(zi<0||!central)continue;
    const linhas=[];for(let i=zi+1;i<rows.length;i++){const cel=rows[i].map(v=>String(v).trim()).filter(Boolean);if(!cel.length)continue;if(/^USU[ÁA]RIOS$/i.test(cel[0]))break;
      const bruto=cel[0],tipo=cel.slice(1).join(' '),m=bruto.match(/^(\d+)\s*-\s*(.*)$/);linhas.push(m?{n:+m[1],nome:m[2].trim(),tipo,bruto}:{n:null,nome:bruto,tipo,bruto});}
    res.push({central,cliente,linhas});}
  if(!res.length)throw new Error('formato');return res;}
function aplicarFicha(loja,f,arquivo){const d=patDe(loja),agora=new Date().toISOString(),cont={};d.triagem=d.triagem||[];
  const rel=new Map(zonasRel(loja).map(z=>[z.n,z.nome]));for(const l of f.linhas)if(l.n!=null)cont[l.n]=(cont[l.n]||0)+1;
  let ok=0,igual=0,nt=0,ja=0;
  for(const l of f.linhas){const ruim=l.n==null||!l.nome||/^\d+$/.test(l.nome);
    const motivo=l.n==null||ruim?'erro':cont[l.n]>1?'duplicada':null;const atual=l.n==null?null:d.zonas.find(z=>+z.n===l.n);
    if(!motivo&&atual&&normN(atual.nome)===normN(l.nome)){Object.assign(atual,{nome:l.nome,tipo:l.tipo,origem:'ficha',central:f.central});igual++;continue;}
    let conf=null;if(!motivo){if(atual)conf={nome:atual.nome,onde:atual.origem==='ficha'?'cadastro (ficha anterior)':atual.origem==='relatório'?'cadastro (vindo do relatório)':'cadastro do VIGIA'};
      else if(rel.has(l.n)&&normN(rel.get(l.n))!==normN(l.nome))conf={nome:rel.get(l.n),onde:'relatório de ocorrências'};}
    if(!motivo&&!conf){d.zonas.push({n:l.n,nome:l.nome,tipo:l.tipo,origem:'ficha',central:f.central});ok++;continue;}
    const mot=motivo||'conflito';if(d.triagem.some(t=>t.n===l.n&&t.nomeFicha===l.nome&&t.motivo===mot))continue;
    if((d.decisoes||[]).some(x=>x.decisao==='reprovada'&&x.n===l.n&&x.nomeFicha===l.nome&&x.motivo===mot)){ja++;continue;}
    const det=mot==='conflito'?`Na ficha: “${l.nome}”. No ${conf.onde}: “${conf.nome}”.`:mot==='duplicada'?`A zona ${l.n} aparece ${cont[l.n]} vezes na ficha.`:l.n==null?`Linha sem número de zona: “${l.bruto}”.`:`Descrição vazia ou só com número: “${l.bruto}”.`;
    d.triagem.push({id:rid(),n:l.n,nomeFicha:l.nome,tipo:l.tipo,motivo:mot,atual:conf?.nome||'',detalhe:det,central:f.central,arquivo,em:agora});nt++;}
  d.fichas=[...(d.fichas||[]),{arquivo,central:f.central,em:agora,por:MEU_ID,linhas:f.linhas.length}].slice(-20);
  return {d,ok,igual,nt,ja};}
async function importarFicha(file){const fs=await lerFicha(file),msgs=[];let erro=false;
  for(const f of fs){let loja=+CENT[f.central]?.loja>0?+CENT[f.central].loja:null;if(!loja&&!CENT[f.central])loja=lojaPorNome(f.cliente);
    if(!loja){erro=true;msgs.push(`Central ${f.central}: não está ligada a uma loja. Vincule em Disparos de alarmes, Centrais e filiais, e inclua a ficha de novo.`);continue;}
    const r=aplicarFicha(loja,f,file.name);await salvarPat(loja,r.d,null);
    msgs.push(`${lojaDe(loja).nome} (central ${f.central}): ${r.ok} zona${r.ok===1?' nova':'s novas'}, ${r.igual} já igua${r.igual===1?'l':'is'} ao cadastro, ${r.nt} na triagem${r.ja?`, ${r.ja} já reprovada${r.ja===1?'':'s'} antes`:''}.`);}
  return {txt:msgs.join(' '),erro,lojas:fs.map(f=>+CENT[f.central]?.loja||lojaPorNome(f.cliente)).filter(Boolean)};}
function decidir(n,ids,aprovar){const d=patDe(n),log=d.decisoes||[],agora=new Date().toISOString();d.triagem=d.triagem||[];
  for(const id of ids){const t=d.triagem.find(x=>x.id===id);if(!t)continue;const ok=aprovar&&t.n!=null;
    if(ok){d.zonas=d.zonas.filter(z=>+z.n!==t.n);d.zonas.push({n:t.n,nome:t.nomeFicha||String(t.n),tipo:t.tipo||'',origem:'ficha',central:t.central||''});
      if(t.motivo==='duplicada')for(const o of d.triagem.filter(x=>x.id!==id&&x.n===t.n&&x.motivo==='duplicada')){log.push({n:o.n,nomeFicha:o.nomeFicha,motivo:o.motivo,decisao:'reprovada',auto:true,por:MEU_ID,em:agora});d.triagem=d.triagem.filter(x=>x.id!==o.id);}}
    log.push({n:t.n,nomeFicha:t.nomeFicha,atual:t.atual,motivo:t.motivo,decisao:ok?'aprovada':'reprovada',por:MEU_ID,em:agora});d.triagem=d.triagem.filter(x=>x.id!==id);}
  d.decisoes=log.slice(-100);salvarPat(n,d,ids.length>1?'Triagem concluída.':aprovar?'Linha aprovada.':'Linha reprovada.');}
function vTriagem(n,d,ed){const T=d.triagem||[];if(!T.length)return '';
  const atual=t=>t.n==null?null:d.zonas.find(z=>+z.n===t.n);
  const prob=t=>{const a=atual(t);if(t.motivo==='conflito')return `Na ficha a zona está como “${esc(t.nomeFicha)}”; ${a?'no cadastro':'no relatório de ocorrências'} está como “${esc(a?a.nome:t.atual)}”.`;
    if(t.motivo==='duplicada')return `A zona ${pad3(t.n)} aparece mais de uma vez na ficha. Aprove só a linha certa; as outras são reprovadas.`;
    return t.n==null?`Linha sem número de zona na ficha.`:`Na ficha a descrição é só o número (“${esc(t.n+' - '+t.nomeFicha)}”).`;};
  return `<section class="bloco tri"><header><h3>Triagem da ficha resumida <span class="tag c">${T.length}</span></h3><p>Cada linha mostra o que fica cadastrado em cada decisão. O tipo do sensor vem da ficha e acompanha a zona aprovada.</p></header>
  <div class="tw" style="border:0;border-radius:0"><table class="tri-t"><thead><tr><th class="n">Zona</th><th>Problema</th><th>Se aprovar, fica cadastrado</th><th>Se reprovar, fica</th>${ed?'<th></th>':''}</tr></thead><tbody>
  ${T.map(t=>{const a=atual(t);return `<tr><td class="n"><b>${pad3(t.n)}</b></td><td style="white-space:normal;min-width:220px"><span class="tag ${t.motivo==='conflito'?'a':'c'}">${MOTIVO[t.motivo]}</span><div style="margin-top:4px">${prob(t)}</div></td>
   <td>${t.n==null?'<span style="color:var(--muted)">Não dá para cadastrar sem número</span>':`<div class="apr"><b>${pad3(t.n)} ${esc(t.nomeFicha||String(t.n))}</b><small>Tipo do sensor: ${esc(t.tipo||'—')}</small></div>`}</td>
   <td>${a?`<div class="rep"><b>${pad3(a.n)} ${esc(a.nome)}</b><small>Continua como está${a.tipo?`, tipo ${esc(a.tipo)}`:''}</small></div>`:'<div class="rep"><b>Zona sem cadastro</b><small>A linha da ficha é descartada</small></div>'}</td>
   ${ed?`<td class="n" style="white-space:nowrap"><button class="btn peq pri" data-a="tri-ok" data-v="${esc(t.id)}"${t.n==null?' disabled':''}>Aprovar</button> <button class="btn peq" data-a="tri-no" data-v="${esc(t.id)}">Reprovar</button></td>`:''}</tr>`;}).join('')}
  </tbody></table></div>${ed&&T.length>1?`<div class="linha-acoes" style="padding:12px 16px;border-top:1px solid var(--line)"><button class="btn peq" data-a="tri-ok-todas">Aprovar todas</button><button class="btn peq" data-a="tri-no-todas">Reprovar todas</button></div>`:''}</section>`;}
function vDecisoes(d){const L=(d.decisoes||[]).slice().reverse();if(!L.length)return '';
  return `<details class="bloco" style="padding:0"><summary style="padding:12px 16px;cursor:pointer;font-weight:700">Decisões da triagem <span class="tag">${L.length}</span></summary><div class="tw" style="border:0;border-radius:0"><table><thead><tr><th class="n">Zona</th><th>Na ficha</th><th>Problema</th><th>Decisão</th><th>Quando</th></tr></thead><tbody>${L.slice(0,40).map(x=>`<tr><td class="n">${x.n==null?'—':String(x.n).padStart(3,'0')}</td><td>${esc(x.nomeFicha||'')}</td><td>${esc(MOTIVO[x.motivo]||'')}</td><td><span class="tag ${x.decisao==='aprovada'?'ok':''}">${x.decisao==='aprovada'?'Aprovada':'Reprovada'}${x.auto?' (automática)':''}</span></td><td>${fDH(x.em)}${x.por?`, <span data-uid="${esc(x.por)}">${esc(NOMES[x.por]||'')}</span>`:''}</td></tr>`).join('')}</tbody></table></div></details>`;}
function cardFicha(){return `<section class="bloco" style="margin-bottom:14px"><header><h3>Ficha resumida da central</h3><p>Importa as zonas de alarme da ficha resumida da Scala. Só as zonas são lidas; senha, contra-senha, contatos e usuários da ficha não entram no VIGIA.</p></header><div style="padding:14px 16px;display:flex;flex-direction:column;gap:10px"><label class="btn pri" style="align-self:flex-start;cursor:pointer">Importar ficha resumida (.xlsx)<input type="file" accept=".xlsx,.xls" data-imp="ficha" hidden></label><p class="res ${IMP.ficha?.cls||''}">${esc(IMP.ficha?.txt||'Zonas iguais ao cadastro são confirmadas, novas são cadastradas e as linhas com problema vão para a triagem da filial.')}</p></div></section>`;}

/* ===== Registros de Ocorrências ===== */
let REG={},REG_ST='carregando',PROCS=null,CONTATOS={},ASSETS=null,CH_CAM={},CH_ZONA={},REG_IMG=null,REG_IMG_URL='';
const PROCS_PADRAO=['Retira','Frente de loja','Recebimento de mercadorias','Trocas e devoluções','Abertura da loja','Fechamento da loja'];
const TIPO_REG={processo:'Processos loja',furto:'Furtos',camera:'Manutenção câmera',alarme:'Manutenção alarme'};
const ST_REG={registrado:'Registrado',aberto:'Chamado aberto',concluido:'Concluído',cancelado:'Cancelado'};
const ST_TAG={registrado:'i',aberto:'a',concluido:'ok',cancelado:''};
const REG_TABS=['painel','novo','lista','processos','contatos'];
S.rsub='painel';S.rf=null;S.rfl={tipo:'',loja:'',status:'',de:'',ate:''};S.pConfProc=null;
const pad3=n=>n==null||n===''?'—':String(n).padStart(3,'0');
const pad2=n=>String(n).padStart(2,'0');
const moedaBR=v=>(+v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const procs=()=>PROCS&&Array.isArray(PROCS.lista)?PROCS.lista:PROCS_PADRAO.map((n,i)=>({id:'p'+(i+1),nome:n}));
const regs=()=>Object.entries(REG).map(([id,r])=>({...r,id})).sort((a,b)=>String(b.data+b.criadoEm).localeCompare(String(a.data+a.criadoEm)));
function montarReg(){CH_CAM={};CH_ZONA={};for(const [id,r] of Object.entries(REG)){if(r.status!=='aberto')continue;
  if(r.tipo==='camera')CH_CAM[`${r.loja}|${r.dvrId}|${r.camId}`]={...r,id};if(r.tipo==='alarme'&&r.zonaN!=null)CH_ZONA[`${r.loja}|${r.zonaN}`]={...r,id};}}
const tipoNome=r=>r.tipo==='camera'&&r.natureza==='instalacao'?'Instalação de câmera nova':TIPO_REG[r.tipo];
const stTag=r=>r.natureza==='instalacao'&&r.status==='aberto'?'':(ST_TAG[r.status]||'');
const stNome=r=>r.natureza==='instalacao'&&r.status==='aberto'?'Instalação aberta':(ST_REG[r.status]||r.status);
const chAbertosLoja=l=>Object.values(CH_CAM).concat(Object.values(CH_ZONA)).filter(x=>+x.loja===+l).length;
const pendPat=l=>chAbertosLoja(l)+((PAT[l]?.triagem)||[]).length;
const chCam=(l,d,c)=>CH_CAM[`${l}|${d}|${c}`];const chZona=(l,z)=>CH_ZONA[`${l}|${z}`];
function resumoReg(r){if(r.tipo==='processo')return `${r.processo?.nome||''}: ${r.resultado==='conforme'?'cumprido':'não cumprido'}`;
  if(r.tipo==='furto')return `${r.relato||''}${+r.valor?` (${moedaBR(r.valor)})`:''}`;
  if(r.tipo==='camera')return `${r.natureza==='instalacao'?'Instalação de câmera nova: ':''}${r.dvrNome||''}, câmera ${pad2(r.camNum||0)} ${r.camNome?`(${r.camNome})`:''}, chamado ${r.chamado}`;
  return `Zona ${pad3(r.zonaN)} ${r.zonaNome||''}, chamado ${r.chamado} por ${r.modo==='compras'?'Compras':'e-mail'}`;}
function saudacao(n){const h=new Date().getHours(),s=h<12?'Bom dia':h<18?'Boa tarde':'Boa noite';return n?`${s}, ${n}!`:`${s}!`;}
const ponto=s=>{s=String(s||'').trim();return s&&!/[.!?]$/.test(s)?s+'.':s;};
function emailDe(r,temImg){const l=lojaDe(r.loja)?.nome||'',img=temImg??!!r.imagem,nm=nomesTxt(r.nomes||r.email?.nomes||[]);
  if(r.tipo==='processo'){const p=r.processo?.nome||'[processo]';
    const corpo=r.resultado==='conforme'
      ?`${saudacao(nm)}\n\nDurante a realização da Tele Checagem do processo de ${p}, observamos que os procedimentos de controle estão sendo executados corretamente.${r.obs?`\n\n${ponto(r.obs)}`:''}\n\nAgradecemos o empenho da equipe: os procedimentos de controle e prevenção reduzem os impactos das perdas em sua loja.${img?'\n\nSegue anexa a imagem da constatação.':''}`
      :`${saudacao(nm)}\n\nDurante a realização da Tele Checagem do processo de ${p}, observamos a desconformidade na execução dos procedimentos de controle após o comunicado.${r.obs?`\n\nPonto observado: ${ponto(r.obs)}`:''}\n\nReforçamos que os procedimentos de controle e prevenção visam reduzir os impactos das perdas em sua loja. Solicitamos rever o ponto apresentado e reorientar a equipe sobre a correta realização.${img?'\n\nSegue anexa a imagem da constatação.':''}`;
    return {assunto:`Tele Checagem do processo de ${p}: ${l}, ${fD(r.data)}`,corpo};}
  if(r.tipo==='furto')return {assunto:`Tentativa de furto evitada: ${l}, ${fD(r.data)}`,
    corpo:`${saudacao(nm)}\n\nTentativa de furto monitorada em ${l}. ${ponto(r.relato)||'[breve relato]'}\n\nAções como essa reforçam a importância da comunicação entre loja e monitoramento e também a presença de colaboradores na frente de loja, com o objetivo de mitigar perdas.${img?`\n\nSegue anexa a imagem da constatação da ação em ${fD(r.data)}.`:''}`};
  return null;}
function blocoEmail(r,para,imgSrc){const e=emailDe(r,!!imgSrc);if(!e)return '';
  return `<div class="email"><div class="em-h"><div><small>Para</small>${para.length?esc(para.join(', ')):'<span style="color:var(--bad)">Nenhum e-mail cadastrado para esta loja.</span>'}</div><div><small>Assunto</small>${esc(e.assunto)}</div></div><pre class="em-b">${esc(e.corpo)}</pre>${imgSrc?`<div class="em-img"><small>Anexo</small><img src="${esc(imgSrc)}" alt="Imagem da constatação"></div>`:''}</div>`;}
const mailto=(r,para)=>{const e=emailDe(r);return `mailto:${para.join(',')}?subject=${encodeURIComponent(e.assunto)}&body=${encodeURIComponent(e.corpo)}`;};
const imgSrc=r=>!r.imagem?'':r.imagem.url&&!String(r.imagem.url).startsWith('/_blob/')?r.imagem.url:window.VIGIA_ASSET_URL?window.VIGIA_ASSET_URL(r.imagem.id):`/_blob/${r.imagem.id}`;

function vRegistros(){if(!EDITOR&&S.rsub==='novo')S.rsub='painel';
  const tabs=[['painel','Painel'],...(EDITOR?[['novo','Novo registro']]:[]),['lista','Registros'],['processos','Processos verificados']];
  const head=`<h2 class="tit">Registros de Ocorrências</h2><p class="sub">Verificação de processos nas lojas, furtos evitados e chamados de manutenção de câmeras e alarmes.</p>${subabas('registros',tabs,S.rsub)}`;
  if(REG_ST==='carregando')return head+'<div class="vazio">Lendo os registros…</div>';
  if(REG_ST!=='ok')return head+'<div class="vazio">A base do VIGIA não respondeu.</div>';
  return head+({painel:vRegPainel,novo:vRegNovo,lista:vRegLista,processos:vRegProcs,contatos:vRegContatos})[S.rsub]();}

/* --- novo registro --- */
function vRegNovo(){const f=S.rf||(S.rf={tipo:'',data:HOJE});
  const op=(name,v,t,cur)=>`<label><input type="radio" name="${name}" value="${v}"${cur===v?' checked':''}><span>${t}</span></label>`;
  const lojaSel=`<label class="campo">Loja<select name="loja"><option value="">Selecione</option>${LOJAS_AZ.map(l=>`<option value="${l.num}"${String(f.loja)===String(l.num)?' selected':''}>${esc(l.nome)} (filial ${l.num})</option>`).join('')}</select></label>`;
  const data=(t)=>`<label class="campo">${t}<input type="date" name="data" max="${HOJE}" value="${esc(f.data||'')}"></label>`;
  const img=(t)=>`<label class="campo full">${t}<span class="linha-acoes"><span class="btn" style="cursor:pointer">Escolher imagem<input type="file" name="img" accept="image/*" hidden></span><span id="imgNome" style="font-weight:500">${REG_IMG?esc(REG_IMG.name):'Nenhuma imagem escolhida'}</span>${REG_IMG?'<button type="button" class="btn lnk" data-tira-img>Tirar</button>':''}</span></label>`;
  let campos='';
  if(f.tipo==='processo')campos=`${lojaSel}${data('Data da verificação')}<label class="campo">Processo verificado<select name="procId"><option value="">Selecione</option>${procs().map(p=>`<option value="${esc(p.id)}"${f.procId===p.id?' selected':''}>${esc(p.nome)}</option>`).join('')}</select></label>
    <div class="campo full"><span>O processo está sendo cumprido?</span><span class="op">${op('resultado','nao_conforme','Não cumprido',f.resultado)}${op('resultado','conforme','Cumprido',f.resultado)}</span></div>
    <label class="campo full">O que foi observado<textarea name="obs" maxlength="600" placeholder="Opcional. Entra no e-mail.">${esc(f.obs||'')}</textarea></label>${img('Imagem da constatação')}`;
  else if(f.tipo==='furto')campos=`${lojaSel}${data('Data da ocorrência')}<label class="campo">Valor preservado (R$)<input name="valor" type="number" min="0" step="0.01" value="${esc(f.valor||'')}" placeholder="Opcional"></label>
    <label class="campo full">Breve relato<textarea name="relato" maxlength="600" placeholder="Ex.: Supervisor e gerente agiram rapidamente e impediram o furto de uma ferramenta.">${esc(f.relato||'')}</textarea></label>${img('Imagem do ocorrido')}`;
  else if(f.tipo==='camera'){const d=f.loja?patDe(f.loja):null,v=d?d.dvrs.find(x=>x.id===f.dvrId):null;
    campos=`${lojaSel}<label class="campo">DVR<select name="dvrId"${d?'':' disabled'}><option value="">${d?'Selecione':'Escolha a loja'}</option>${d?d.dvrs.map(x=>`<option value="${esc(x.id)}"${f.dvrId===x.id?' selected':''}>${esc(x.nome)}</option>`).join(''):''}</select></label>
    <label class="campo">Câmera<select name="camId"${v?'':' disabled'}><option value="">${v?'Selecione':'Escolha o DVR'}</option>${v?v.cams.map((c,j)=>{const ch=chCam(f.loja,v.id,c.id);return `<option value="${esc(c.id)}"${f.camId===c.id?' selected':''}${ch?' disabled':''}>${pad2(j+1)} ${esc(c.nome)}${ch?` (chamado ${esc(ch.chamado)} já aberto)`:c.on?'':' (sem imagem: chamado de instalação)'}</option>`;}).join(''):''}</select></label>
    <label class="campo">Número do chamado<input name="chamado" maxlength="40" value="${esc(f.chamado||'')}"></label>${data('Data de abertura')}
    ${v&&f.camId&&v.cams.find(c=>c.id===f.camId)&&!v.cams.find(c=>c.id===f.camId).on?`<div class="full aviso-inst"><b>Esta câmera está marcada como sem imagem.</b> O chamado será para instalar uma câmera nova, e não para manutenção da atual. Ele aparece em cinza no Patrimônio e nos registros.</div>`:''}
    <label class="campo full">Problema<textarea name="obs" maxlength="400" placeholder="Opcional. Ex.: sem imagem desde a madrugada.">${esc(f.obs||'')}</textarea></label>`;}
  else if(f.tipo==='alarme'){const d=f.loja?patDe(f.loja):null,zs=d?d.zonas.slice().sort((a,b)=>a.n-b.n):[];
    campos=`${lojaSel}<label class="campo">Zona<select name="zonaN"${d?'':' disabled'}><option value="">${d?(zs.length?'Selecione':'Nenhuma zona cadastrada'):'Escolha a loja'}</option>${zs.map(z=>{const ch=chZona(f.loja,z.n);return `<option value="${z.n}"${String(f.zonaN)===String(z.n)?' selected':''}${ch?' disabled':''}>${pad3(z.n)} ${esc(z.nome)}${ch?` (chamado ${esc(ch.chamado)} já aberto)`:''}</option>`;}).join('')}</select></label>
    <label class="campo">Número do chamado<input name="chamado" maxlength="40" value="${esc(f.chamado||'')}"></label>
    <div class="campo"><span>Modo de solicitação</span><span class="op">${op('modo','compras','Compras',f.modo)}${op('modo','email','E-mail',f.modo)}</span></div>${data('Data de abertura')}
    <label class="campo full">Problema<textarea name="obs" maxlength="400" placeholder="Opcional.">${esc(f.obs||'')}</textarea></label>`;}
  const temEmail=f.tipo==='processo'||f.tipo==='furto';
  const cs=f.loja?contatosDe(f.loja):[];
  const semMail=f.loja?contatosLoja(f.loja).filter(p=>!p.email):[];
  const dest=temEmail&&f.loja?`<div class="campo full"><span>Destinatários (Contatos de lojas)</span>${cs.length?`<span class="op">${cs.map(c=>`<label><input type="checkbox" name="para" value="${esc(c.email)}"${(f.para||cs.map(x=>x.email)).includes(c.email)?' checked':''}><span>${esc(c.nome||c.email)}${c.cargo?`, ${esc(c.cargo)}`:''}</span></label>`).join('')}</span>`:`<span style="font-weight:500">Nenhum contato com e-mail em ${esc(lojaDe(f.loja)?.nome||'esta loja')}. <a href="#contatos">Abrir Contatos de lojas</a></span>`}${semMail.length?`<span style="font-weight:500;color:var(--muted)">Sem e-mail cadastrado: ${esc(semMail.map(p=>`${p.nome} (${posAtual(p).cargo})`).join(', '))}.</span>`:''}</div>`:'';
  return `<form class="form" data-form="reg" data-keep novalidate style="max-width:none">
   <section class="bloco"><header><h3>Pergunta 01: tipo de ocorrência</h3></header><div style="padding:14px 16px"><span class="op tipos">${Object.entries(TIPO_REG).map(([k,t])=>op('tipo',k,t,f.tipo)).join('')}</span></div></section>
   ${f.tipo?`<section class="bloco"><header><h3>${esc(TIPO_REG[f.tipo])}</h3><p>${f.tipo==='processo'?'O e-mail para a loja é montado com o que você preencher.':f.tipo==='furto'?'O e-mail para a loja é montado com o que você preencher.':'O chamado fica pendente até ser concluído ou cancelado, e aparece em amarelo no Patrimônio.'}</p></header><div class="grade">${campos}${dest}</div></section>
   ${temEmail?`<section class="bloco"><header><h3>Prévia do e-mail</h3><p>Depois de salvar, você abre o e-mail pronto no seu programa de e-mail ou copia o texto.</p></header><div id="prevEmail" style="padding:14px 16px">${prevEmail()}</div></section>`:''}
   <div class="rodape"><span class="msg" id="regMsg"></span><button type="button" class="btn" data-limpa-reg>Limpar</button><button class="btn pri" type="submit" id="regSalvar">Salvar registro</button></div>`:''}
  </form>`;}
function prevEmail(){const f=S.rf||{};if(!f.loja)return '<p class="sub" style="margin:0">Escolha a loja para ver o e-mail.</p>';
  const cs=contatosDe(f.loja).map(c=>c.email);const para=(f.para||cs).filter(e=>cs.includes(e));const r={...f,processo:procs().find(p=>p.id===f.procId),nomes:nomesPorEmail(f.loja,para)};
  return blocoEmail(r,para,REG_IMG?REG_IMG_URL:'');}
async function comprimir(file){try{const bmp=await createImageBitmap(file),k=Math.min(1,1600/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');
  c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(b=>r(b||file),'image/jpeg',.85));}catch(e){return file;}}
async function salvarReg(form){const f=S.rf,msg=$('#regMsg');msg.textContent='';const falta=[];
  if(!f.loja)falta.push('loja');if(!f.data)falta.push('data');
  if(f.tipo==='processo'){if(!f.procId)falta.push('processo');if(!f.resultado)falta.push('se está sendo cumprido');}
  if(f.tipo==='furto'&&!String(f.relato||'').trim())falta.push('breve relato');
  if(f.tipo==='camera'){if(!f.dvrId)falta.push('DVR');if(!f.camId)falta.push('câmera');if(!String(f.chamado||'').trim())falta.push('número do chamado');}
  if(f.tipo==='alarme'){if(f.zonaN===''||f.zonaN==null)falta.push('zona');if(!String(f.chamado||'').trim())falta.push('número do chamado');if(!f.modo)falta.push('modo de solicitação');}
  if(falta.length){msg.textContent=`Preencha: ${falta.join(', ')}.`;return;}
  if(!DB){msg.textContent='A base do VIGIA não respondeu.';return;}
  if(f.tipo==='camera'&&!f.confInst){const v=patDe(f.loja).dvrs.find(x=>x.id===f.dvrId),c=v?.cams.find(x=>x.id===f.camId);
    if(c&&!c.on){$('#dlg2').innerHTML=`<div class="dl-top"><div><h3 id="dlg2Tit">Chamado de instalação de câmera nova</h3><p>${esc(lojaDe(f.loja)?.nome||'')}, ${esc(v.nome)}, câmera ${pad2(v.cams.indexOf(c)+1)}</p></div><button type="button" class="fechar" data-fechar2>Voltar</button></div>
      <div class="dl-body"><div class="aviso-inst" style="font-size:15px"><b>Esta câmera está marcada como sem imagem no Patrimônio.</b><br>O chamado ${esc(String(f.chamado||'').trim())} vai ser registrado como <b>instalação de uma câmera nova</b>, e não como manutenção da câmera atual.</div><p class="sub" style="margin:0">Chamados de instalação ficam em cinza no Patrimônio e nos Registros de Ocorrências até serem concluídos. Se a câmera na verdade tem imagem, volte e corrija a situação dela no Patrimônio antes.</p></div>
      <div class="dl-pe"><button type="button" class="btn" data-fechar2>Voltar</button><button type="button" class="btn pri" data-confinst>Registrar chamado de instalação</button></div>`;$('#dlg2').showModal();return;}}
  const b=$('#regSalvar');b.disabled=true;b.textContent='Salvando…';const agora=new Date().toISOString();
  try{const doc={tipo:f.tipo,loja:+f.loja,data:f.data,criadoEm:agora,criadoPor:MEU_ID,status:f.tipo==='camera'||f.tipo==='alarme'?'aberto':'registrado',obs:String(f.obs||'').trim(),hist:[{em:agora,por:MEU_ID,txt:'Registro criado.'}]};
    if(f.tipo==='processo'){const p=procs().find(x=>x.id===f.procId);doc.processo={id:p.id,nome:p.nome};doc.resultado=f.resultado;}
    if(f.tipo==='furto'){doc.relato=String(f.relato).trim();doc.valor=+f.valor||0;}
    if(f.tipo==='processo'||f.tipo==='furto'){const cs=contatosDe(f.loja).map(c=>c.email);const para=(f.para||cs).filter(e=>cs.includes(e)),C=contatosDe(f.loja).filter(c=>para.includes(c.email));doc.email={para,paraIds:C.map(c=>c.id),nomes:C.map(c=>c.nome),enviadoEm:null};}
    if(f.tipo==='camera'){const d=patDe(f.loja),v=d.dvrs.find(x=>x.id===f.dvrId),j=v.cams.findIndex(c=>c.id===f.camId);Object.assign(doc,{dvrId:v.id,dvrNome:v.nome,camId:f.camId,camNum:j+1,camNome:v.cams[j]?.nome||'',chamado:String(f.chamado).trim(),natureza:v.cams[j]&&!v.cams[j].on?'instalacao':'manutencao'});if(doc.natureza==='instalacao')doc.hist[0].txt='Registro criado: câmera sem imagem, chamado de instalação de câmera nova.';}
    if(f.tipo==='alarme'){const z=patDe(f.loja).zonas.find(x=>+x.n===+f.zonaN);Object.assign(doc,{zonaN:+f.zonaN,zonaNome:z?.nome||'',chamado:String(f.chamado).trim(),modo:f.modo});}
    if(REG_IMG&&(f.tipo==='processo'||f.tipo==='furto')){if(!ASSETS)throw {code:'sem_assets'};const up=await ASSETS.upload(await comprimir(REG_IMG));doc.imagem={id:up.id,nome:REG_IMG.name,...(up.url&&!String(up.url).startsWith('/_blob/')?{url:up.url}:{})};}
    const id='r'+Date.now().toString(36)+rid();await DB.collection('registros').doc(id).set(doc);REG[id]=doc;montarReg();
    S.rf=null;REG_IMG=null;REG_IMG_URL='';document.activeElement?.blur?.();toast(doc.natureza==='instalacao'?'Chamado de instalação registrado.':'Registro salvo.');
    location.hash='#registros-lista';setTimeout(()=>abrirReg(id),60);}
  catch(err){b.disabled=false;b.textContent='Tentar de novo';msg.textContent=err?.code==='not_granted'?'Seu perfil não pode salvar registros.':err?.code==='sem_assets'?'Seu perfil não pode anexar imagens; tire a imagem ou peça ao Moderador.':'Não foi possível salvar. Tente de novo.';}}

/* --- detalhe --- */
function abrirReg(id){const r=REG[id];if(!r)return;S.regAtual=id;const l=lojaDe(r.loja),pode=EDITOR&&!!DB,para=r.email?.para||[];
  const lin=(t,v)=>`<div><small>${t}</small>${v}</div>`;
  let esp='';
  if(r.tipo==='processo')esp=lin('Processo',esc(r.processo?.nome||''))+lin('Resultado',r.resultado==='conforme'?'<span class="tag ok">Cumprido</span>':'<span class="tag c">Não cumprido</span>');
  if(r.tipo==='furto')esp=lin('Valor preservado',+r.valor?moedaBR(r.valor):'—');
  if(r.tipo==='camera')esp=lin('DVR',esc(r.dvrNome||''))+lin('Câmera',`${pad2(r.camNum||0)} ${esc(r.camNome||'')}`)+lin('Chamado',esc(r.chamado||''));
  if(r.tipo==='alarme')esp=lin('Zona',`${pad3(r.zonaN)} ${esc(r.zonaNome||'')}`)+lin('Chamado',esc(r.chamado||''))+lin('Solicitado por',r.modo==='compras'?'Compras':'E-mail');
  const hist=(r.hist||[]).slice().reverse();
  const email=(r.tipo==='processo'||r.tipo==='furto')?`<section class="bloco"><header><h3>E-mail para a loja</h3><p>${r.email?.enviadoEm?`Marcado como enviado em ${fDH(r.email.enviadoEm)}.`:'Ainda não marcado como enviado.'}${r.imagem?' A imagem não vai pelo link de e-mail: salve a imagem abaixo e anexe.':''}</p></header><div style="padding:14px 16px">${blocoEmail(r,para,imgSrc(r))}</div>
    <div class="linha-acoes" style="padding:0 16px 14px">${para.length&&r.status!=='cancelado'?`<a class="btn pri" href="${esc(mailto(r,para))}" target="_blank" rel="noopener">Abrir no e-mail</a>`:''}<button class="btn" data-r="copiar">Copiar texto</button>${r.imagem?`<a class="btn" href="${esc(imgSrc(r))}" target="_blank" rel="noopener">Abrir imagem</a>`:''}${pode&&!r.email?.enviadoEm&&r.status!=='cancelado'?'<button class="btn" data-r="enviado">Marcar como enviado</button>':''}</div></section>`:'';
  const concluir=pode&&r.status==='aberto'?`<section class="bloco"><header><h3>Concluir chamado</h3><p>Quando a manutenção for feita.${r.tipo==='camera'?' Lembre de conferir a situação da câmera no Patrimônio.':''}</p></header><div style="padding:14px 16px;display:flex;flex-direction:column;gap:10px"><label class="campo">Observação da conclusão<textarea id="rConc" maxlength="400"></textarea></label><button class="btn pri" data-r="concluir" style="align-self:flex-start">Concluir chamado</button></div></section>`:'';
  const cancelar=pode&&r.status!=='cancelado'?`<details class="bloco" style="padding:0"><summary style="padding:12px 16px;cursor:pointer;font-weight:700">Cancelar registro</summary><div style="padding:0 16px 14px;display:flex;flex-direction:column;gap:10px"><p class="sub" style="margin:0">O registro não é apagado: fica na lista como cancelado, com o motivo.</p><label class="campo">Motivo do cancelamento<textarea id="rCanc" maxlength="400"></textarea></label><button class="btn perigo" data-r="cancelar" style="align-self:flex-start">Cancelar registro</button></div></details>`:'';
  $('#dlg3').innerHTML=`<div class="dl-top"><div><h3 id="dlg3Tit">${esc(tipoNome(r))}: ${esc(l?.nome||'')}</h3><p>${fD(r.data)}. <span class="tag ${stTag(r)}">${esc(stNome(r))}</span></p></div><button type="button" class="fechar" data-r="fechar">Fechar</button></div>
  <div class="dl-body"><section class="bloco"><div class="resumo">${lin('Filial',`${esc(l?.nome||'')} (${r.loja})`)}${lin('Data',fD(r.data))}${esp}${lin('Registrado por',`<span data-uid="${esc(r.criadoPor||'')}">${esc(NOMES[r.criadoPor]||'')}</span>`)}</div>
   ${r.relato?`<div class="resp-lida"><span>Relato</span><b style="white-space:normal;font-weight:500">${esc(r.relato)}</b></div>`:''}${r.obs?`<div class="resp-lida"><span>${r.tipo==='processo'?'Observado':'Problema'}</span><b style="white-space:normal;font-weight:500">${esc(r.obs)}</b></div>`:''}
   ${r.cancelamento?`<div class="resp-lida desvio"><span>Cancelado em ${fDH(r.cancelamento.em)}</span><b style="white-space:normal;font-weight:500">${esc(r.cancelamento.motivo)}</b></div>`:''}${r.conclusao?`<div class="resp-lida"><span>Concluído em ${fDH(r.conclusao.em)}</span><b style="white-space:normal;font-weight:500">${esc(r.conclusao.obs||'—')}</b></div>`:''}</section>
   ${email}${!email&&r.imagem?`<img src="${esc(imgSrc(r))}" alt="" style="max-width:100%;border-radius:10px">`:''}${concluir}${cancelar}
   ${hist.length?`<section class="bloco"><header><h3>Histórico</h3></header><ol class="hist" style="padding-top:10px">${hist.map(h=>`<li>${esc(h.txt)}<small>${fDH(h.em)}${h.por?`, <span data-uid="${esc(h.por)}">${esc(NOMES[h.por]||'')}</span>`:''}</small></li>`).join('')}</ol></section>`:''}</div>`;
  if(!$('#dlg3').open)$('#dlg3').showModal();nomes([r.criadoPor,...(r.hist||[]).map(h=>h.por)].filter(Boolean));}
async function mudarReg(id,mud,txt){const r=REG[id];const agora=new Date().toISOString();const doc={...r,...mud,hist:[...(r.hist||[]),{em:agora,por:MEU_ID,txt}].slice(-50)};
  try{await DB.collection('registros').doc(id).set(doc);REG[id]=doc;montarReg();abrirReg(id);render();toast(txt);}catch(e){toast(e?.code==='not_granted'?'Seu perfil não pode alterar registros.':'Não foi possível salvar. Tente de novo.');}}
$('#dlg3').addEventListener('click',async e=>{const b=e.target.closest('[data-r]');if(!b)return;const a=b.dataset.r,id=S.regAtual,r=REG[id];
  if(a==='fechar'){$('#dlg3').close();return;}if(!r)return;
  if(a==='copiar'){const em=emailDe(r);const t=`Para: ${(r.email?.para||[]).join(', ')}\nAssunto: ${em.assunto}\n\n${em.corpo}`;try{await navigator.clipboard.writeText(t);toast('Texto copiado.');}catch(err){const pre=$('#dlg3 .em-b');if(pre){const rg=document.createRange();rg.selectNodeContents(pre);const s=getSelection();s.removeAllRanges();s.addRange(rg);}toast('Texto selecionado: use Ctrl+C.');}return;}
  if(a==='enviado'){mudarReg(id,{email:{...(r.email||{}),enviadoEm:new Date().toISOString(),enviadoPor:MEU_ID}},'E-mail marcado como enviado.');return;}
  if(a==='concluir'){const obs=String($('#rConc')?.value||'').trim();mudarReg(id,{status:'concluido',conclusao:{em:new Date().toISOString(),por:MEU_ID,obs}},'Chamado concluído.');return;}
  if(a==='cancelar'){const m=String($('#rCanc')?.value||'').trim();if(!m){toast('Informe o motivo do cancelamento.');$('#rCanc')?.focus();return;}mudarReg(id,{status:'cancelado',cancelamento:{em:new Date().toISOString(),por:MEU_ID,motivo:m}},'Registro cancelado.');}});

/* --- lista e painel --- */
function filtrarReg(semStatus){const f=S.rfl;return regs().filter(r=>(!f.tipo||r.tipo===f.tipo)&&(!f.loja||+r.loja===+f.loja)&&(semStatus||!f.status||r.status===f.status)&&(!f.de||r.data>=f.de)&&(!f.ate||r.data<=f.ate));}
function filtrosReg(comTipo,comStatus){const f=S.rfl,opt=(v,t,c)=>`<option value="${esc(v)}"${String(c)===String(v)?' selected':''}>${esc(t)}</option>`;
  return `<div class="filtros"><label>Filial<select data-rfl="loja">${opt('','Todas',f.loja)}${LOJAS_AZ.map(l=>opt(l.num,l.nome,f.loja)).join('')}</select></label>
  ${comTipo?`<label>Tipo<select data-rfl="tipo">${opt('','Todos',f.tipo)}${Object.entries(TIPO_REG).map(([k,t])=>opt(k,t,f.tipo)).join('')}</select></label>`:''}
  ${comStatus?`<label>Situação<select data-rfl="status">${opt('','Todas',f.status)}${Object.entries(ST_REG).map(([k,t])=>opt(k,t,f.status)).join('')}</select></label>`:''}
  <label>De<input type="date" data-rfl="de" value="${esc(f.de)}"></label><label>Até<input type="date" data-rfl="ate" value="${esc(f.ate)}"></label>
  ${f.loja||f.tipo||f.status||f.de||f.ate?'<button class="limpar" data-a="limparfl">Limpar filtros</button>':''}</div>`;}
function linhaReg(r){return `<tr class="clic" tabindex="0" data-a="reg" data-v="${esc(r.id)}"><td>${fD(r.data)}</td><td>${esc(tipoNome(r))}</td><td><b>${esc(lojaDe(r.loja)?.nome||'')}</b></td><td style="white-space:normal;min-width:240px">${esc(resumoReg(r))}</td><td><span class="tag ${stTag(r)}">${esc(stNome(r))}</span>${r.tipo==='processo'&&r.resultado==='nao_conforme'&&r.status!=='cancelado'?' <span class="tag c">não cumprido</span>':''}${r.email&&!r.email.enviadoEm&&r.status!=='cancelado'?' <span class="tag">e-mail não enviado</span>':''}</td></tr>`;}
function vRegLista(){const L=filtrarReg();
  return `${filtrosReg(true,true)}<p class="sub">${L.length} registro${L.length===1?'':'s'}. Clique para ver o detalhe, o e-mail e as ações.</p>
  ${L.length?`<div class="tw"><table><thead><tr><th>Data</th><th>Tipo</th><th>Filial</th><th>Resumo</th><th>Situação</th></tr></thead><tbody>${L.map(linhaReg).join('')}</tbody></table></div>`:`<div class="vazio">${Object.keys(REG).length?'Nenhum registro com esses filtros.':'Nenhum registro ainda.'}${EDITOR&&!Object.keys(REG).length?'<p style="margin:12px 0 0"><a class="btn pri" href="#registros-novo">Novo registro</a></p>':''}</div>`}`;}
function vRegPainel(){const L=filtrarReg(true).filter(r=>r.status!=='cancelado'),canc=filtrarReg(true).length-L.length;
  const P=L.filter(r=>r.tipo==='processo'),nc=P.filter(r=>r.resultado==='nao_conforme').length,F=L.filter(r=>r.tipo==='furto'),val=F.reduce((s,r)=>s+(+r.valor||0),0);
  const C=L.filter(r=>r.tipo==='camera'),A=L.filter(r=>r.tipo==='alarme'),ab=[...C,...A].filter(r=>r.status==='aberto'),conc=[...C,...A].filter(r=>r.status==='concluido'&&r.conclusao);
  const tm=conc.length?conc.reduce((s,r)=>s+Math.max(0,dias(r.data,r.conclusao.em)),0)/conc.length:null;
  const kp=(cls,v,t)=>`<div class="kpi ${cls}"><b>${v}</b><span>${t}</span></div>`;
  const g={};for(const r of L){const o=g[r.loja]=g[r.loja]||{p:0,nc:0,f:0,v:0,ca:0,aa:0,cc:0};if(r.tipo==='processo'){o.p++;if(r.resultado==='nao_conforme')o.nc++;}if(r.tipo==='furto'){o.f++;o.v+=+r.valor||0;}if(r.tipo==='camera'&&r.status==='aberto')o.ca++;if(r.tipo==='alarme'&&r.status==='aberto')o.aa++;if(r.status==='concluido')o.cc++;}
  const rows=Object.entries(g).sort((a,b)=>(b[1].nc+b[1].ca+b[1].aa)-(a[1].nc+a[1].ca+a[1].aa)||b[1].f-a[1].f);
  const gp={};for(const r of P){const k=r.processo?.nome||'—';gp[k]=gp[k]||{n:0,nc:0};gp[k].n++;if(r.resultado==='nao_conforme')gp[k].nc++;}
  const n=v=>v||'—';
  return `${filtrosReg(false,false)}
  <div class="kpis">${kp('',P.length,'processos verificados')}${kp('c',nc,`não cumpridos${P.length?`, ${pct(nc,P.length)} das verificações`:''}`)}${kp('l',F.length,`furtos evitados${val?`, ${moedaBR(val)} preservados`:''}`)}${kp('a',C.filter(r=>r.status==='aberto').length,`chamados de câmera abertos${C.some(r=>r.status==='aberto'&&r.natureza==='instalacao')?`, ${C.filter(r=>r.status==='aberto'&&r.natureza==='instalacao').length} de instalação`:''}`)}${kp('a',A.filter(r=>r.status==='aberto').length,'chamados de alarme abertos')}${kp('',tm==null?'—':`${tm.toFixed(1).replace('.',',')} d`,'tempo médio até concluir um chamado')}</div>
  ${canc?`<p class="ro">${canc} registro${canc===1?' cancelado fica':'s cancelados ficam'} fora destes números. <a href="#registros-lista" data-a="vercanc">Ver cancelados</a></p>`:''}
  <h3 style="font-size:15px;margin:18px 0 8px">Chamados pendentes <span class="tag a">${ab.length}</span></h3>
  ${ab.length?`<div class="tw"><table><thead><tr><th>Aberto em</th><th class="n">Dias</th><th>Tipo</th><th>Filial</th><th>Item</th><th>Chamado</th></tr></thead><tbody>${ab.sort((a,b)=>a.data.localeCompare(b.data)).map(r=>{const d=dias(r.data,HOJE);return `<tr class="clic" tabindex="0" data-a="reg" data-v="${esc(r.id)}"><td>${fD(r.data)}</td><td class="n">${d>7?`<b style="color:var(--bad)">${d}</b>`:d}</td><td>${esc(tipoNome(r))}</td><td><b>${esc(lojaDe(r.loja)?.nome||'')}</b></td><td>${r.tipo==='camera'?`${esc(r.dvrNome)}, câmera ${pad2(r.camNum)}`:`Zona ${pad3(r.zonaN)} ${esc(r.zonaNome||'')}`}</td><td>${esc(r.chamado)}${r.modo?` <span class="tag">${r.modo==='compras'?'Compras':'E-mail'}</span>`:''}</td></tr>`;}).join('')}</tbody></table></div>`:'<div class="vazio">Nenhum chamado pendente.</div>'}
  ${rows.length?`<h3 style="font-size:15px;margin:18px 0 8px">Por filial</h3><div class="tw"><table><thead><tr><th>Filial</th><th class="n">Processos verificados</th><th class="n">Não cumpridos</th><th class="n">Furtos evitados</th><th class="n">Valor preservado</th><th class="n">Câmera, abertos</th><th class="n">Alarme, abertos</th><th class="n">Chamados concluídos</th></tr></thead><tbody>${rows.map(([l,o])=>`<tr class="clic" tabindex="0" data-a="regloja" data-v="${l}"><td><b>${esc(lojaDe(l)?.nome||l)}</b></td><td class="n">${n(o.p)}</td><td class="n">${o.nc?`<b style="color:var(--bad)">${o.nc}</b>`:'—'}</td><td class="n">${n(o.f)}</td><td class="n">${o.v?moedaBR(o.v):'—'}</td><td class="n">${o.ca?`<b style="color:var(--warn)">${o.ca}</b>`:'—'}</td><td class="n">${o.aa?`<b style="color:var(--warn)">${o.aa}</b>`:'—'}</td><td class="n">${n(o.cc)}</td></tr>`).join('')}</tbody></table></div>`:''}
  ${P.length?`<h3 style="font-size:15px;margin:18px 0 8px">Por processo</h3><div class="tw"><table><thead><tr><th>Processo</th><th class="n">Verificações</th><th class="n">Não cumpridos</th><th class="n">Cumprimento</th></tr></thead><tbody>${Object.entries(gp).sort((a,b)=>b[1].nc-a[1].nc||b[1].n-a[1].n).map(([k,o])=>`<tr><td><b>${esc(k)}</b></td><td class="n">${o.n}</td><td class="n">${o.nc?`<b style="color:var(--bad)">${o.nc}</b>`:'—'}</td><td class="n">${pct(o.n-o.nc,o.n)}</td></tr>`).join('')}</tbody></table></div>`:''}
  ${!L.length?`<div class="vazio" style="margin-top:14px">Nenhum registro no filtro.${EDITOR?' <a href="#registros-novo">Fazer o primeiro registro</a>':''}</div>`:''}`;}

/* --- processos e e-mails das lojas --- */
function vRegProcs(){const ps=procs(),mod=PERFIL==='moderador'&&!!DB;
  return `<p class="sub">Lista de processos que o monitoramento pode verificar nas lojas. ${mod?'Os registros já feitos guardam o nome do processo da época, então renomear ou remover não muda o histórico.':'Somente o Moderador altera esta lista.'}</p>
  <div class="tw"><table><thead><tr><th>Processo</th><th class="n">Verificações</th>${mod?'<th></th>':''}</tr></thead><tbody>${ps.map(p=>`<tr><td><b>${esc(p.nome)}</b></td><td class="n">${Object.values(REG).filter(r=>r.processo?.id===p.id&&r.status!=='cancelado').length||'—'}</td>${mod?`<td class="n" style="white-space:nowrap"><button class="btn lnk" data-a="proc-ren" data-v="${esc(p.id)}">Renomear</button><button class="btn lnk" data-a="proc-del" data-v="${esc(p.id)}" style="color:var(--bad)">${S.pConfProc===p.id?'Confirmar remoção':'Remover'}</button></td>`:''}</tr>`).join('')}</tbody></table></div>
  ${mod?`<form class="linha-acoes" data-form="proc" data-keep style="margin-top:12px" novalidate><input name="nome" maxlength="60" placeholder="Novo processo" aria-label="Novo processo" style="min-width:260px"><button class="btn pri" type="submit">Adicionar processo</button></form>`:''}`;}
async function salvarProcs(lista,ok){try{await DB.collection('config').doc('procedimentos').set({lista,atualizadoEm:new Date().toISOString(),atualizadoPor:MEU_ID});PROCS={lista};S.pConfProc=null;document.activeElement?.blur?.();render();toast(ok);}catch(e){toast(e?.code==='not_granted'?'Seu perfil não pode alterar a lista.':'Não foi possível salvar. Tente de novo.');}}
function vRegContatos(){const mod=PERFIL==='moderador'&&!!DB;
  return `<p class="sub">Responsáveis de cada loja que recebem os e-mails de Tele Checagem e de furto evitado. ${mod?'':'Somente o Moderador altera esta lista.'}</p>
  <div class="tw"><table><thead><tr><th>Filial</th><th>Responsáveis</th>${mod?'<th></th>':''}</tr></thead><tbody>${LOJAS_AZ.map(l=>{const cs=contatosDe(l.num);return `<tr><td><b>${esc(l.nome)}</b> <small style="color:var(--muted)">${l.num}</small></td><td style="white-space:normal">${cs.length?cs.map(c=>`<div>${esc(c.nome||'')}${c.cargo?` <small style="color:var(--muted)">${esc(c.cargo)}</small>`:''} <span style="color:var(--muted)">${esc(c.email)}</span></div>`).join(''):'<span style="color:var(--muted)">Nenhum e-mail cadastrado</span>'}</td>${mod?`<td class="n"><button class="btn peq" data-a="cont-ed" data-v="${l.num}">Editar</button></td>`:''}</tr>`;}).join('')}</tbody></table></div>`;}
function linhaCont(c){return `<div class="cont-l"><input name="cn" placeholder="Nome" maxlength="80" value="${esc(c.nome||'')}" aria-label="Nome"><input name="cc" placeholder="Cargo" maxlength="60" value="${esc(c.cargo||'')}" aria-label="Cargo"><input name="ce" type="email" placeholder="e-mail@lojadomecanico.com.br" maxlength="120" value="${esc(c.email||'')}" aria-label="E-mail"><button type="button" class="btn lnk" data-tira-linha aria-label="Remover">Remover</button></div>`;}
function abrirContatos(l){const cs=CONTATOS[l]||[];
  $('#dlg2').innerHTML=`<form data-form="cont" data-loja="${l}" novalidate><div class="dl-top"><div><h3 id="dlg2Tit">E-mails de ${esc(lojaDe(l)?.nome||'')}</h3><p>Quem recebe os e-mails dos Registros de Ocorrências.</p></div><button type="button" class="fechar" data-fechar2>Fechar</button></div>
  <div class="dl-body"><div id="contLinhas" style="display:flex;flex-direction:column;gap:8px">${[...cs,{}].map(linhaCont).join('')}</div><button type="button" class="btn" data-addlinha style="align-self:flex-start">Adicionar pessoa</button><span class="msg erro" id="contMsg" style="color:var(--bad);font-size:13px"></span></div>
  <div class="dl-pe"><button class="btn pri" type="submit">Salvar</button></div></form>`;$('#dlg2').showModal();}

/* ===== Análise de chamados ===== */
let CHDOCS={},CH_ST='carregando',CHS=[];
const CH_TABS=['painel','solicitacoes','incluir'];
S.csub='painel';S.cf={grupo:'',tipo:'',res:'',de:'',ate:'',q:''};S.clim=100;
const CH_COLS=['Número da solicitação','Tipo de solicitação','Data da solicitação','Horário solicitação','Data de conclusão','Horário de finalização','Status da solicitação','Resultado da solicitação','Solicitante / Nome','Time do solicitante','Lead time (em dias)','Responsável pelo cancelamento / Nome'];
const GRUPOS=['Manutenção e Facilities','CSC','T.I','Gente e Gestão','Jurídico','Outros'];
const COR_GR={'Manutenção e Facilities':'var(--laranja)','CSC':'var(--info)','T.I':'#6F7DD6','Gente e Gestão':'var(--amb)','Jurídico':'var(--ok)','Outros':'var(--soft)'};
function grupoDe(t){t=semAcento(t);if(/^chamados de t\.?i/.test(t))return 'T.I';if(/manuten|facilit/.test(t))return 'Manutenção e Facilities';if(/^csc|compras corporativ/.test(t))return 'CSC';
  if(/remunera|jornada|benef|folha|ferias/.test(t))return 'Gente e Gestão';if(/juridic/.test(t))return 'Jurídico';return 'Outros';}
const situacaoCh=s=>s.status!=='Finalizado'?'Em andamento':(s.res||'Finalizado');
function diasTxt(d){if(d==null||isNaN(d))return '—';if(d<0.01)return 'menos de 15 min';if(d<1/24)return `${Math.round(d*1440)} min`;if(d<1)return `${(d*24).toFixed(1).replace('.',',')} h`;return `${d.toFixed(1).replace('.',',')} d`;}
function montarCham(){const g={};
  const docs=Object.values(CHDOCS).filter(d=>d.versao===2).sort((a,b)=>String(a.importadoEm).localeCompare(String(b.importadoEm)));
  for(const doc of docs)for(const ln of (doc.linhas||[])){const p=String(ln).split('|');
    const s={num:p[0],tipo:p[1],dSol:p[2],dConc:p[3],status:p[4],res:p[5],sol:p[6],time:p[7],lead:p[8]===''?null:parseFloat(p[8]),cancel:p[9]};
    s.tipo=s.tipo.trim();s.grupo=grupoDe(s.tipo);s.sit=situacaoCh(s);
    s.idade=s.sit==='Em andamento'&&s.dSol?Math.max(0,(Date.now()-new Date(s.dSol))/864e5):null;g[s.num]=s;}
  CHS=Object.values(g).sort((a,b)=>String(b.dSol).localeCompare(String(a.dSol))||(+b.num)-(+a.num));CH_ST='ok';}
function filtrarCh(){const f=S.cf,q=f.q.trim();return CHS.filter(s=>(!f.grupo||s.grupo===f.grupo)&&(!f.tipo||s.tipo===f.tipo)&&(!f.res||s.sit===f.res)&&(!f.de||s.dSol.slice(0,10)>=f.de)&&(!f.ate||s.dSol.slice(0,10)<=f.ate)&&(!q||s.num.includes(q)));}
function filtrosCh(comBusca){const f=S.cf,opt=(v,t,c)=>`<option value="${esc(v)}"${c===v?' selected':''}>${esc(t)}</option>`;
  const tipos=[...new Set(CHS.filter(s=>!f.grupo||s.grupo===f.grupo).map(s=>s.tipo))].sort();
  return `<div class="filtros"><label>Área atendente<select data-cf="grupo">${opt('','Todas',f.grupo)}${GRUPOS.filter(g=>CHS.some(s=>s.grupo===g)).map(g=>opt(g,g,f.grupo)).join('')}</select></label>
  <label>Tipo<select data-cf="tipo">${opt('','Todos',f.tipo)}${tipos.map(t=>opt(t,t,f.tipo)).join('')}</select></label>
  <label>Situação<select data-cf="res">${opt('','Todas',f.res)}${['Em andamento','Concluído','Cancelado'].map(x=>opt(x,x,f.res)).join('')}</select></label>
  <label>Aberto de<input type="date" data-cf="de" value="${esc(f.de)}"></label><label>Até<input type="date" data-cf="ate" value="${esc(f.ate)}"></label>
  ${comBusca?`<label>Número<input data-cf="q" value="${esc(f.q)}" inputmode="numeric" placeholder="Ex.: 309405" style="width:130px"></label>`:''}
  ${f.grupo||f.tipo||f.res||f.de||f.ate||f.q?'<button class="limpar" data-a="limpacf">Limpar filtros</button>':''}</div>`;}
function vChamados(){if(S.csub==='incluir'&&!EDITOR)S.csub='painel';
  const tabs=[['painel','Painel'],['solicitacoes','Solicitações'],...(EDITOR?[['incluir','Incluir dados']]:[])];
  const per=CHS.length?`${fD(CHS[CHS.length-1].dSol)} a ${fD(CHS[0].dSol)}`:'';
  const head=`<h2 class="tit">Análise de chamados</h2><p class="sub">Solicitações abertas nos sistemas internos (manutenção, facilities, CSC, T.I e outras áreas): volume, tempo de atendimento e o que segue em andamento.${per?` Dados de ${per}.`:''}</p>${subabas('chamados',tabs,S.csub)}`;
  if(CH_ST==='carregando')return head+'<div class="vazio">Lendo os chamados…</div>';
  if(CH_ST!=='ok')return head+'<div class="vazio">A base do VIGIA não respondeu.</div>';
  if(!CHS.length&&S.csub!=='incluir')return head+`<div class="vazio">Nenhum chamado no VIGIA ainda.${EDITOR?'<p style="margin:12px 0 0"><a class="btn pri" href="#chamados-incluir">Incluir dados</a></p>':''}</div>`;
  return head+({painel:vChPainel,solicitacoes:vChLista,incluir:vChIncluir})[S.csub]();}
function grafMeses(L){const m={};for(const s of L){const k=String(s.dSol).slice(0,7);if(!k)continue;m[k]=m[k]||{};m[k][s.grupo]=(m[k][s.grupo]||0)+1;}
  const ks=Object.keys(m).sort();if(!ks.length)return '';const meses=[];{let [y,mo]=ks[0].split('-').map(Number);const [y2,m2]=ks[ks.length-1].split('-').map(Number);while(y<y2||(y===y2&&mo<=m2)){meses.push(`${y}-${pad2(mo)}`);mo++;if(mo>12){mo=1;y++;}}}
  const tot=k=>Object.values(m[k]||{}).reduce((a,b)=>a+b,0),max=Math.max(1,...meses.map(tot)),W=meses.length*48+10,H=180;
  const NM=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
  const bars=meses.map((k,i)=>{let y=H-22;const x=i*48+10;const seg=GRUPOS.map(g=>{const v=(m[k]||{})[g]||0;if(!v)return '';const h=v/max*(H-46);y-=h;return `<rect x="${x}" y="${y.toFixed(1)}" width="32" height="${h.toFixed(1)}" style="fill:${COR_GR[g]}"><title>${g}: ${v}</title></rect>`;}).join('');
    const t=tot(k);return `<g>${seg}${t?`<text x="${x+16}" y="${(y-4).toFixed(1)}" text-anchor="middle">${t}</text>`:''}<text x="${x+16}" y="${H-8}" text-anchor="middle">${NM[+k.slice(5)-1]}/${k.slice(2,4)}</text></g>`;}).join('');
  return `<section class="bloco"><header><h3>Solicitações abertas por mês</h3><p>${GRUPOS.filter(g=>L.some(s=>s.grupo===g)).map(g=>`<span class="luz" style="background:${COR_GR[g]};width:9px;height:9px"></span> ${g}`).join(' &nbsp; ')}</p></header><div style="overflow-x:auto;padding:8px 10px"><svg class="gd" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="max-width:none;display:block" role="img" aria-label="Solicitações por mês">${bars}</svg></div></section>`;}
const FX_CH=[[1,'No mesmo dia'],[3,'De 1 a 3 dias'],[7,'De 3 a 7 dias'],[15,'De 7 a 15 dias','a'],[30,'De 15 a 30 dias','a'],[Infinity,'Mais de 30 dias','c']];
function vChPainel(){const L=filtrarCh(),conc=L.filter(s=>s.sit==='Concluído'),canc=L.filter(s=>s.sit==='Cancelado'),and=L.filter(s=>s.sit==='Em andamento').sort((a,b)=>b.idade-a.idade);
  const d=conc.map(s=>s.lead).filter(x=>x!=null),med=mediana(d),media=d.length?d.reduce((a,b)=>a+b,0)/d.length:null,velhos=and.filter(s=>s.idade>30).length;
  const kp=(cls,v,t)=>`<div class="kpi ${cls}"><b>${v}</b><span>${t}</span></div>`;
  const fx=FX_CH.map(([lim,t,c],i)=>({t,c,n:d.filter(x=>x<lim&&(i===0||x>=FX_CH[i-1][0])).length}));
  const g={};for(const s of L){const o=g[s.tipo]=g[s.tipo]||{n:0,c:0,x:0,a:0,d:[],g:s.grupo};o.n++;if(s.sit==='Cancelado')o.x++;if(s.sit==='Em andamento')o.a++;if(s.sit==='Concluído'){o.c++;if(s.lead!=null)o.d.push(s.lead);}}
  const rows=Object.entries(g).sort((a,b)=>b[1].n-a[1].n),longos=conc.filter(s=>s.lead!=null).sort((a,b)=>b.lead-a.lead).slice(0,10);
  return `${filtrosCh(false)}
  <div class="kpis">${kp('l',L.length,'solicitações')}${kp('',conc.length,'concluídas')}${kp('c',canc.length,`canceladas${L.length?`, ${pct(canc.length,L.length)}`:''}`)}${kp('a',and.length,`em andamento${velhos?`, ${velhos} há mais de 30 dias`:''}`)}${kp('',diasTxt(med),`tempo mediano até concluir${media!=null?` (média ${diasTxt(media)})`:''}`)}${kp('',d.length?pct(fx[0].n,d.length):'—','das concluídas resolvidas no mesmo dia')}</div>
  ${grafMeses(L)}
  ${d.length?`<section class="bloco"><header><h3>Tempo até concluir</h3><p>Solicitações concluídas em cada faixa de tempo, pelo lead time do sistema.</p></header>${barras(fx,d.length)}</section>`:''}
  <h3 style="font-size:15px;margin:18px 0 8px">Em andamento <span class="tag a">${and.length}</span></h3>
  ${and.length?`<div class="tw"><table><thead><tr><th>Número</th><th>Tipo</th><th>Aberta em</th><th class="n">Dias em aberto</th></tr></thead><tbody>${and.map(s=>`<tr class="clic" tabindex="0" data-a="chsol" data-v="${esc(s.num)}"><td><b>${esc(s.num)}</b></td><td>${esc(s.tipo)}</td><td>${fD(s.dSol)} ${esc(s.dSol.slice(11,16))}</td><td class="n">${s.idade>30?`<b style="color:var(--bad)">${Math.floor(s.idade)}</b>`:s.idade>7?`<b style="color:var(--warn)">${Math.floor(s.idade)}</b>`:Math.floor(s.idade)}</td></tr>`).join('')}</tbody></table></div>`:'<div class="vazio">Nenhuma solicitação em andamento.</div>'}
  <h3 style="font-size:15px;margin:18px 0 8px">Por tipo de solicitação</h3>
  <div class="tw"><table><thead><tr><th>Tipo</th><th class="n">Solicitações</th><th class="n">Concluídas</th><th class="n">Canceladas</th><th class="n">Em andamento</th><th class="n">Tempo mediano</th><th class="n">Tempo médio</th><th class="n">Maior tempo</th></tr></thead><tbody>
  ${rows.map(([t,o])=>`<tr class="clic" tabindex="0" data-a="chtipo" data-v="${esc(t)}"><td><span class="luz" style="background:${COR_GR[o.g]};width:9px;height:9px"></span> <b>${esc(t)}</b></td><td class="n">${o.n}</td><td class="n">${o.c||'—'}</td><td class="n">${o.x?`${o.x} <small style="color:var(--muted)">(${pct(o.x,o.n)})</small>`:'—'}</td><td class="n">${o.a?`<b style="color:var(--warn)">${o.a}</b>`:'—'}</td><td class="n">${diasTxt(mediana(o.d))}</td><td class="n">${o.d.length?diasTxt(o.d.reduce((a,b)=>a+b,0)/o.d.length):'—'}</td><td class="n">${o.d.length?diasTxt(Math.max(...o.d)):'—'}</td></tr>`).join('')}
  </tbody></table></div>
  ${longos.length?`<h3 style="font-size:15px;margin:18px 0 8px">Concluídas que mais demoraram</h3><div class="tw"><table><thead><tr><th>Número</th><th>Tipo</th><th>Aberta em</th><th>Concluída em</th><th class="n">Tempo</th></tr></thead><tbody>${longos.map(s=>`<tr class="clic" tabindex="0" data-a="chsol" data-v="${esc(s.num)}"><td><b>${esc(s.num)}</b></td><td>${esc(s.tipo)}</td><td>${fD(s.dSol)}</td><td>${fD(s.dConc)}</td><td class="n"><b>${diasTxt(s.lead)}</b></td></tr>`).join('')}</tbody></table></div>`:''}
  <div class="legenda"><span>Tempo até concluir: lead time informado pelo sistema, em dias corridos. Canceladas e em andamento ficam fora dos tempos.</span></div>`;}
function vChLista(){const L=filtrarCh(),vis=L.slice(0,S.clim);
  return `${filtrosCh(true)}<p class="sub">${L.length} solicitaç${L.length===1?'ão':'ões'}.</p>
  ${L.length?`<div class="tw"><table><thead><tr><th>Número</th><th>Tipo</th><th>Aberta em</th><th>Concluída em</th><th>Situação</th><th class="n">Tempo</th></tr></thead><tbody>${vis.map(s=>`<tr class="clic" tabindex="0" data-a="chsol" data-v="${esc(s.num)}"><td><b>${esc(s.num)}</b></td><td style="white-space:normal;min-width:200px">${esc(s.tipo)}</td><td>${fD(s.dSol)} ${esc(s.dSol.slice(11,16))}</td><td>${s.dConc?`${fD(s.dConc)} ${esc(s.dConc.slice(11,16))}`:'—'}</td><td><span class="tag ${s.sit==='Concluído'?'ok':s.sit==='Em andamento'?'a':''}">${esc(s.sit)}</span></td><td class="n">${s.sit==='Em andamento'?`${Math.floor(s.idade)} d em aberto`:diasTxt(s.lead)}</td></tr>`).join('')}</tbody></table></div>
  ${L.length>vis.length?'<p style="margin-top:12px"><button class="btn" data-a="chmais">Mostrar mais 100</button></p>':''}`:'<div class="vazio">Nenhuma solicitação com esses filtros.</div>'}`;}
function abrirCh(num){const s=CHS.find(x=>x.num===num);if(!s)return;const lin=(t,v)=>`<div><small>${t}</small>${v}</div>`;
  $('#dlg2').innerHTML=`<div class="dl-top"><div><h3 id="dlg2Tit">Solicitação ${esc(s.num)}</h3><p>${esc(s.tipo)}. <span class="tag ${s.sit==='Concluído'?'ok':s.sit==='Em andamento'?'a':''}">${esc(s.sit)}</span></p></div><button type="button" class="fechar" data-fechar2>Fechar</button></div>
  <div class="dl-body"><section class="bloco"><div class="resumo">${lin('Aberta em',`${fD(s.dSol)} ${esc(s.dSol.slice(11,16))}`)}${lin('Concluída em',s.dConc?`${fD(s.dConc)} ${esc(s.dConc.slice(11,16))}`:'—')}${lin(s.sit==='Em andamento'?'Em aberto há':'Tempo até concluir',s.sit==='Em andamento'?diasTxt(s.idade):diasTxt(s.lead))}${lin('Área atendente',esc(s.grupo))}${lin('Solicitante',esc(s.sol||'—'))}${lin('Time do solicitante',esc(s.time||'—'))}</div>
  ${s.cancel?`<div class="resp-lida desvio"><span>Cancelada por</span><b>${esc(s.cancel)}</b></div>`:''}</section>
  <p class="sub" style="margin:0">Esta exportação traz a solicitação inteira, sem as etapas internas do fluxo.</p></div>`;$('#dlg2').showModal();}
const IMPCH={};
function vChIncluir(){const docs=Object.values(CHDOCS).filter(d=>d.versao===2),arqs={};for(const d of docs){const k=d.arquivo+'§'+String(d.importadoEm).slice(0,16);arqs[k]=arqs[k]||{arq:d.arquivo,em:d.importadoEm,n:0};arqs[k].n+=(d.linhas||[]).length;}
  return `<section class="bloco"><header><h3>Exportação de solicitações</h3><p>CSV “Solicitações” do sistema, uma linha por solicitação. Uma solicitação que já está no VIGIA é atualizada pela versão mais nova, então as que estavam em andamento passam a concluídas na próxima exportação. Os e-mails das pessoas não são guardados.</p></header><div style="padding:14px 16px;display:flex;flex-direction:column;gap:10px">
  <label class="btn pri" style="align-self:flex-start;cursor:pointer">Escolher arquivo .csv<input type="file" accept=".csv,text/csv" data-impch hidden></label><p class="res ${IMPCH.cls||''}">${esc(IMPCH.txt||'A exportação do sistema costuma parar em 1.000 linhas: para períodos longos, exporte em partes.')}</p></div></section>
  ${Object.keys(arqs).length?`<h3 style="font-size:15px;margin:18px 0 8px">Arquivos no VIGIA</h3><div class="tw"><table><thead><tr><th>Arquivo</th><th class="n">Solicitações</th><th>Incluído em</th></tr></thead><tbody>${Object.values(arqs).map(a=>`<tr><td>${esc(a.arq)}</td><td class="n">${a.n}</td><td>${fDH(a.em)}</td></tr>`).join('')}</tbody></table></div>`:''}`;}
function lerCSV(txt){txt=txt.replace(/^\uFEFF/,'');const rows=[];let row=[],cur='',q=false;
  for(let i=0;i<txt.length;i++){const c=txt[i];if(q){if(c==='"'){if(txt[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=c;}
    else if(c==='"')q=true;else if(c===';'){row.push(cur);cur='';}else if(c==='\n'){row.push(cur);rows.push(row);row=[];cur='';}else if(c!=='\r')cur+=c;}
  if(cur||row.length){row.push(cur);rows.push(row);}return rows;}
async function importarChamados(file){const buf=await file.arrayBuffer();let txt=new TextDecoder('utf-8').decode(buf);if(txt.includes('\uFFFD'))txt=new TextDecoder('windows-1252').decode(buf);
  const rows=lerCSV(txt);const h=(rows[0]||[]).map(x=>x.trim()),ix=CH_COLS.map(c=>h.indexOf(c));
  if(ix[0]<0||ix[1]<0||ix[2]<0||ix[6]<0)throw new Error('formato');
  const isoD=(d,hr)=>{const m=String(d||'').match(/(\d{2})\/(\d{2})\/(\d{4})/);return m?`${m[3]}-${m[2]}-${m[1]}${hr&&/\d{1,2}:\d{2}/.test(hr)?'T'+hr.trim().padStart(5,'0'):''}`:'';};
  const g=(r,i)=>i<0?'':String(r[i]??'').trim().replace(/\|/g,'/');const linhas=[];let novas=0,atual=0;const ja=new Set(CHS.map(s=>s.num));
  for(const r of rows.slice(1)){const num=g(r,ix[0]);if(!num)continue;if(ja.has(num))atual++;else novas++;
    linhas.push([num,g(r,ix[1]),isoD(g(r,ix[2]),g(r,ix[3])),isoD(g(r,ix[4]),g(r,ix[5])),g(r,ix[6]),g(r,ix[7]),g(r,ix[8]),g(r,ix[9]),g(r,ix[10]).replace(',','.'),g(r,ix[11])].join('|'));}
  if(!linhas.length)throw new Error('formato');const base=Date.now().toString(36),agora=new Date().toISOString();
  for(let i=0,n=0;i<linhas.length;i+=500,n++)await DB.collection('chamados').doc(`s${base}-${n}`).set({arquivo:file.name,importadoEm:agora,importadoPor:MEU_ID,versao:2,linhas:linhas.slice(i,i+500)});
  return {novas,atual,total:linhas.length};}

/* ===== Contatos de lojas ===== */
let PES={},PES_ST='carregando';
const CARGOS=['Gerente','Supervisor','Líder Multicanal'];
const NIVEL={'Líder Multicanal':1,'Supervisor':2,'Gerente':3};
const MOV={entrada:'Início no cargo',promocao:'Promoção',transferencia:'Transferência de loja',mudanca:'Mudança de cargo',saida:'Saída da empresa'};
const MOV_TAG={entrada:'',promocao:'ok',transferencia:'i',mudanca:'i',saida:'c'};
const SAIDA={pedido:'Pedido de demissão',empresa:'Desligado pela empresa',outro:'Outro motivo'};
const K_TABS=['lojas','painel','pessoas','movimentacoes','novo'];
S.ksub='lojas';S.kf={loja:'',cargo:'',q:'',saiu:false};S.kmf={loja:'',tipo:'',de:'',ate:''};S.kn=null;S.kAtual=null;S.kModo='ver';S.kDel=false;
const posAtual=p=>(p.pos||[]).find(x=>!x.fim)||null;
const pessoas=()=>Object.entries(PES).map(([id,p])=>({...p,id}));
const ativos=()=>pessoas().filter(p=>!!posAtual(p));
const LIM12=()=>isoLocal(new Date(Date.now()-365*864e5));
function diasEntre(a,b){if(!a)return null;const x=new Date(String(a).slice(0,10)+'T12:00:00'),y=new Date(String(b||HOJE).slice(0,10)+'T12:00:00');return isNaN(x)||isNaN(y)?null:Math.max(0,(y-x)/864e5);}
function idadeTxt(d){if(d==null)return '—';d=Math.floor(d);if(d<31)return `${d} ${d===1?'dia':'dias'}`;const m=Math.floor(d/30.44);if(m<12)return `${m} ${m===1?'mês':'meses'}`;const a=Math.floor(m/12),r=m%12;return `${a} ${a===1?'ano':'anos'}${r?` e ${r} ${r===1?'mês':'meses'}`:''}`;}
function inicioNaLoja(p){const L=p.pos||[],a=posAtual(p);if(!a)return null;let i=L.indexOf(a),ini=a.inicio;while(i>0&&+L[i-1].loja===+a.loja&&L[i-1].inicio){i--;ini=L[i].inicio;}return ini||null;}
const tempoLoja=p=>diasEntre(inicioNaLoja(p));
const tempoCargo=p=>{const a=posAtual(p);return a?diasEntre(a.inicio):null;};
const contatosLoja=l=>ativos().filter(p=>+posAtual(p).loja===+l).sort((a,b)=>(NIVEL[posAtual(b).cargo]||0)-(NIVEL[posAtual(a).cargo]||0)||a.nome.localeCompare(b.nome));
const contatosDe=l=>contatosLoja(l).filter(p=>p.email).map(p=>({id:p.id,nome:p.nome,cargo:posAtual(p).cargo,email:p.email}));
const nomeCurto=n=>{const s=String(n||'').trim().split(/\s+/)[0]||'';return s?s.charAt(0).toUpperCase()+s.slice(1).toLowerCase():'';};
function nomesTxt(L){const n=[...new Set((L||[]).map(nomeCurto).filter(Boolean))];return n.length<2?(n[0]||''):`${n.slice(0,-1).join(', ')} e ${n[n.length-1]}`;}
const nomesPorEmail=(l,emails)=>contatosLoja(l).filter(p=>p.email&&(emails||[]).includes(p.email)).map(p=>p.nome);
const telLinks=t=>{const d=so(t);if(d.length<10)return '';return `<a href="tel:+55${d}">${esc(fTel(d))}</a> <a class="tag ok" href="https://wa.me/55${d}" target="_blank" rel="noopener">WhatsApp</a>`;};
function movimentos(){const M=[];for(const p of pessoas()){const L=p.pos||[];L.forEach((x,i)=>{if(i===0&&x.inicio)M.push({data:x.inicio,p,tipo:'entrada',para:x});if(x.fim)M.push({data:x.fim,p,tipo:x.mov||'mudanca',de:x,para:L[i+1]||null,motivo:x.motivo||'',obs:x.obs||''});});}
  return M.sort((a,b)=>String(b.data).localeCompare(String(a.data)));}
const posTxt=x=>x?`${esc(x.cargo)}, ${esc(lojaDe(x.loja)?.nome||'filial '+x.loja)}`:'—';

function vContatos(){if(S.ksub==='novo'&&!EDITOR)S.ksub='lojas';if(!RETAG())S.ksub='lojas';
  const tabs=[['lojas','Lojas'],...(RETAG()?[['painel','Painel'],['pessoas','Pessoas'],['movimentacoes','Movimentações']]:[]),...(EDITOR?[['novo','Cadastrar']]:[])];
  if(!RETAG())return `<h2 class="tit">Contatos de lojas</h2><p class="sub">Gerente, supervisor e líder multicanal de cada loja. Abra o cartão da loja para ver telefone e e-mail.</p>${vKLojas()}`;
  if(S.ksub==='lojas')return `<h2 class="tit">Contatos de lojas</h2><p class="sub">O cartão de cada loja, com foto e contatos, é a tela que todos os perfis consultam. Painel, pessoas e movimentações ficam só para a retaguarda.</p>${subabas('contatos',tabs,S.ksub)}${PES_ST==='ok'||DIR_ST==='ok'?vKLojas():'<div class="vazio">Lendo os contatos…</div>'}`;
  const head=`<h2 class="tit">Contatos de lojas</h2><p class="sub">Retaguarda. Cada troca de cargo ou de loja fica registrada em Movimentações, para acompanhar o tempo de cada gestor na loja, a rotatividade e o plano de carreira. Os e-mails dos Registros de Ocorrências usam estes contatos.</p>${subabas('contatos',tabs,S.ksub)}`;
  if(PES_ST==='carregando')return head+'<div class="vazio">Lendo os contatos…</div>';
  if(PES_ST!=='ok')return head+'<div class="vazio">A base do VIGIA não respondeu.</div>';
  return head+({painel:vKPainel,pessoas:vKPessoas,movimentacoes:vKMov,novo:vKNovo})[S.ksub]();}
function celulaK(l,c){const ps=ativos().filter(p=>+posAtual(p).loja===l.num&&(c?posAtual(p).cargo===c:!CARGOS.includes(posAtual(p).cargo)));
  if(!ps.length)return c?`<td class="kq vago">Sem titular${EDITOR?`<br><button class="btn lnk" data-a="kp-novo" data-v="${l.num}|${esc(c)}">Cadastrar</button>`:''}</td>`:'<td class="kq vago">—</td>';
  return `<td class="kq">${ps.map(p=>`<button class="kpes" data-a="kp" data-v="${esc(p.id)}"><b>${esc(p.nome)}</b>${c?'':`<small>${esc(posAtual(p).cargo)}</small>`}<small>${tempoLoja(p)!=null?`há ${idadeTxt(tempoLoja(p))} na loja`:'início não informado'}</small><small>${p.telefone?esc(fTel(p.telefone)):'sem telefone'}${p.email?'':', sem e-mail'}</small></button>`).join('')}</td>`;}
function vKPainel(){const A=ativos(),M=movimentos(),lim=LIM12(),m12=M.filter(m=>m.tipo!=='entrada'&&m.data>=lim);
  let vagos=0;for(const l of LOJAS)for(const c of CARGOS)if(!A.some(p=>+posAtual(p).loja===l.num&&posAtual(p).cargo===c))vagos++;
  const G=A.filter(p=>posAtual(p).cargo==='Gerente').map(tempoLoja).filter(x=>x!=null),gm=G.length?G.reduce((a,b)=>a+b,0)/G.length:null;
  const kp=(cls,v,t)=>`<div class="kpi ${cls}"><b>${v}</b><span>${t}</span></div>`;
  const sem=A.filter(p=>!p.email).length;
  const tr={};for(const m of m12)tr[m.de.loja]=(tr[m.de.loja]||0)+1;
  const temOutros=A.some(p=>!CARGOS.includes(posAtual(p).cargo));
  const porCargo=[...CARGOS,...(temOutros?['Outros']:[])].map(c=>{const eh=x=>c==='Outros'?!CARGOS.includes(x):x===c;const tit=A.filter(p=>eh(posAtual(p).cargo)),tc=tit.map(tempoCargo).filter(x=>x!=null);
    return {c,n:tit.length,tm:tc.length?tc.reduce((a,b)=>a+b,0)/tc.length:null,tr:m12.filter(m=>eh(m.de.cargo)).length,sa:m12.filter(m=>m.tipo==='saida'&&eh(m.de.cargo)).length,pr:m12.filter(m=>m.tipo==='promocao'&&eh(m.de.cargo)).length};});
  const promo=m12.filter(m=>m.tipo==='promocao');
  const longos=A.filter(p=>['Líder Multicanal','Supervisor'].includes(posAtual(p).cargo)&&tempoCargo(p)!=null).sort((a,b)=>tempoCargo(b)-tempoCargo(a)).slice(0,10);
  return `<div class="kpis">${kp('l',A.length,'contatos ativos nas lojas')}${kp(vagos?'a':'',vagos,`cargos sem titular, de ${LOJAS.length*CARGOS.length}`)}${kp('',gm==null?'—':idadeTxt(gm),'tempo médio do gerente na loja')}${kp(m12.filter(m=>m.tipo==='saida').length?'c':'',m12.filter(m=>m.tipo==='saida').length,'saídas da empresa em 12 meses')}${kp('',promo.length,'promoções em 12 meses')}</div>
  ${sem?`<p class="ro">${sem} contato${sem===1?' está':'s estão'} sem e-mail e não ${sem===1?'aparece':'aparecem'} como destinatário${sem===1?'':'s'} nos Registros de Ocorrências. <a href="#contatos-pessoas" data-a="ksememail">Ver quem</a></p>`:''}
  <h3 style="font-size:15px;margin:4px 0 8px">Quadro das lojas</h3>
  <div class="tw"><table class="kquadro"><thead><tr><th>Filial</th>${CARGOS.map(c=>`<th>${c}</th>`).join('')}${temOutros?'<th>Outros contatos</th>':''}</tr></thead><tbody>
  ${LOJAS_AZ.map(l=>`<tr><td><b>${esc(l.nome)}</b> <small style="color:var(--muted)">${l.num}</small></td>${CARGOS.map(c=>celulaK(l,c)).join('')}${temOutros?celulaK(l,null):''}</tr>`).join('')}
  </tbody></table></div>
  <h3 style="font-size:15px;margin:18px 0 8px">Por cargo</h3>
  <div class="tw"><table><thead><tr><th>Cargo</th><th class="n">Titulares</th><th class="n">Tempo médio no cargo</th><th class="n">Saídas da empresa</th><th class="n">Promovidos</th></tr></thead><tbody>${porCargo.map(r=>`<tr><td><b>${esc(r.c)}</b></td><td class="n">${r.n}</td><td class="n">${r.tm==null?'—':idadeTxt(r.tm)}</td><td class="n">${r.sa?`<b style="color:var(--bad)">${r.sa}</b>`:'—'}</td><td class="n">${r.pr||'—'}</td></tr>`).join('')}</tbody></table></div>
  <h3 style="font-size:15px;margin:18px 0 8px">Plano de carreira</h3>
  <div class="cols2"><section class="bloco"><header><h3>Promoções nos últimos 12 meses</h3></header>${promo.length?`<div class="tw" style="border:0;border-radius:0"><table><tbody>${promo.map(m=>`<tr class="clic" tabindex="0" data-a="kp" data-v="${esc(m.p.id)}"><td>${fD(m.data)}</td><td><b>${esc(m.p.nome)}</b><br><small style="color:var(--muted)">${posTxt(m.de)} → ${posTxt(m.para)}</small></td></tr>`).join('')}</tbody></table></div>`:'<p class="sub" style="padding:12px 16px;margin:0">Nenhuma promoção registrada no período.</p>'}</section>
  <section class="bloco"><header><h3>Mais tempo no cargo atual</h3><p>Líderes multicanal e supervisores, para apoiar as conversas de carreira.</p></header>${longos.length?`<div class="tw" style="border:0;border-radius:0"><table><tbody>${longos.map(p=>`<tr class="clic" tabindex="0" data-a="kp" data-v="${esc(p.id)}"><td><b>${esc(p.nome)}</b><br><small style="color:var(--muted)">${posTxt(posAtual(p))}</small></td><td class="n">${idadeTxt(tempoCargo(p))}</td></tr>`).join('')}</tbody></table></div>`:'<p class="sub" style="padding:12px 16px;margin:0">Sem líderes ou supervisores cadastrados.</p>'}</section></div>
  <div class="legenda"><span>Os tempos contam a partir da data de início informada no cadastro.</span></div>`;}
function vKPessoas(){const f=S.kf,q=semAcento(f.q.trim()),opt=(v,t,c)=>`<option value="${esc(v)}"${String(c)===String(v)?' selected':''}>${esc(t)}</option>`;
  const L=pessoas().filter(p=>{const a=posAtual(p),u=a||(p.pos||[]).slice(-1)[0]||{};return (f.saiu?!a:!!a)&&(!f.loja||+u.loja===+f.loja)&&(!f.cargo||(f.cargo==='Outros'?!CARGOS.includes(u.cargo):u.cargo===f.cargo))&&(!f.semEmail||!p.email)&&(!q||semAcento(p.nome).includes(q)||so(p.telefone).includes(so(f.q))&&so(f.q).length>2);})
    .sort((a,b)=>a.nome.localeCompare(b.nome));
  return `<div class="filtros"><label>Filial<select data-kf="loja">${opt('','Todas',f.loja)}${LOJAS_AZ.map(l=>opt(l.num,l.nome,f.loja)).join('')}</select></label>
  <label>Cargo<select data-kf="cargo">${opt('','Todos',f.cargo)}${[...CARGOS,'Outros'].map(c=>opt(c,c,f.cargo)).join('')}</select></label>
  <label>Nome ou telefone<input data-kf="q" value="${esc(f.q)}" placeholder="Ex.: Wendel"></label>
  <label class="chk" style="align-self:flex-end;padding-bottom:9px"><input type="checkbox" data-kf="saiu"${f.saiu?' checked':''}> Quem saiu</label>
  <label class="chk" style="align-self:flex-end;padding-bottom:9px"><input type="checkbox" data-kf="semEmail"${f.semEmail?' checked':''}> Sem e-mail</label>
  ${f.loja||f.cargo||f.q||f.saiu||f.semEmail?'<button class="limpar" data-a="klimpa">Limpar filtros</button>':''}</div>
  <p class="sub">${L.length} pessoa${L.length===1?'':'s'}.</p>
  ${L.length?`<div class="tw"><table><thead><tr><th>Nome</th><th>Cargo</th><th>Filial</th><th class="n">Na loja há</th><th class="n">No cargo há</th><th>Telefone</th><th>E-mail</th></tr></thead><tbody>${L.map(p=>{const a=posAtual(p),u=a||(p.pos||[]).slice(-1)[0]||{};return `<tr class="clic" tabindex="0" data-a="kp" data-v="${esc(p.id)}"><td><b>${esc(p.nome)}</b>${a?'':` <span class="tag">saiu em ${fD(u.fim)}</span>`}</td><td>${esc(u.cargo||'')}</td><td>${esc(lojaDe(u.loja)?.nome||'')}</td><td class="n">${a?idadeTxt(tempoLoja(p)):'—'}</td><td class="n">${a?idadeTxt(tempoCargo(p)):'—'}</td><td>${p.telefone?esc(fTel(p.telefone)):'<span style="color:var(--muted)">—</span>'}</td><td>${p.email?esc(p.email):'<span class="tag a">sem e-mail</span>'}</td></tr>`;}).join('')}</tbody></table></div>`
  :`<div class="vazio">${pessoas().length?'Ninguém com esses filtros.':'Nenhum contato cadastrado ainda.'}${EDITOR&&!pessoas().length?'<p style="margin:12px 0 0"><a class="btn pri" href="#contatos-novo">Cadastrar o primeiro</a></p>':''}</div>`}`;}
function vKMov(){const f=S.kmf,opt=(v,t,c)=>`<option value="${esc(v)}"${String(c)===String(v)?' selected':''}>${esc(t)}</option>`;
  const L=movimentos().filter(m=>{const lj=(m.de||m.para||{}).loja,lj2=m.para?.loja;return (!f.loja||+lj===+f.loja||+lj2===+f.loja)&&(!f.tipo||m.tipo===f.tipo)&&(!f.de||m.data>=f.de)&&(!f.ate||m.data<=f.ate);});
  return `<div class="filtros"><label>Filial<select data-kmf="loja">${opt('','Todas',f.loja)}${LOJAS_AZ.map(l=>opt(l.num,l.nome,f.loja)).join('')}</select></label>
  <label>Movimento<select data-kmf="tipo">${opt('','Todos',f.tipo)}${Object.entries(MOV).map(([k,t])=>opt(k,t,f.tipo)).join('')}</select></label>
  <label>De<input type="date" data-kmf="de" value="${esc(f.de)}"></label><label>Até<input type="date" data-kmf="ate" value="${esc(f.ate)}"></label>
  ${f.loja||f.tipo||f.de||f.ate?'<button class="limpar" data-a="kmlimpa">Limpar filtros</button>':''}</div>
  <p class="sub">Histórico de entradas, promoções, transferências, mudanças de cargo e saídas, do mais recente para o mais antigo.</p>
  ${L.length?`<div class="tw"><table><thead><tr><th>Data</th><th>Pessoa</th><th>Movimento</th><th>De</th><th>Para</th></tr></thead><tbody>${L.map(m=>`<tr class="clic" tabindex="0" data-a="kp" data-v="${esc(m.p.id)}"><td>${fD(m.data)}</td><td><b>${esc(m.p.nome)}</b></td><td><span class="tag ${MOV_TAG[m.tipo]||''}">${esc(MOV[m.tipo]||m.tipo)}</span></td><td>${m.tipo==='entrada'?'—':posTxt(m.de)}</td><td>${m.tipo==='saida'?esc(SAIDA[m.motivo]||'Saiu da empresa'):posTxt(m.para)}</td></tr>`).join('')}</tbody></table></div>`:'<div class="vazio">Nenhuma movimentação com esses filtros.</div>'}`;}
function camposCargo(cargo,outro,nome){const ehOutro=cargo&&!CARGOS.includes(cargo);
  return `<label class="campo">Cargo<select name="${nome}"><option value="">Selecione</option>${CARGOS.map(c=>`<option${cargo===c?' selected':''}>${c}</option>`).join('')}<option value="__outro"${ehOutro||cargo==='__outro'?' selected':''}>Outro cargo</option></select></label>
  <label class="campo so-outro">Qual cargo<input name="${nome}Outro" maxlength="50" value="${esc(ehOutro?cargo:outro||'')}" placeholder="Ex.: Gerente Regional"></label>`;}
const lojaSelK=(nome,v)=>`<label class="campo">Filial<select name="${nome}"><option value="">Selecione</option>${LOJAS_AZ.map(l=>`<option value="${l.num}"${String(v)===String(l.num)?' selected':''}>${esc(l.nome)} (filial ${l.num})</option>`).join('')}</select></label>`;
function vKNovo(){const f=S.kn||{};
  return `<form class="form" data-form="knovo" data-keep data-cargo="${f.cargo&&!CARGOS.includes(f.cargo)?'__outro':''}" novalidate style="max-width:900px">
  <section class="bloco"><header><h3>Cadastrar contato</h3><p>Um cadastro por pessoa. Quando ela mudar de cargo, de loja ou sair da empresa, registre a movimentação na ficha dela em vez de criar outro cadastro: é assim que o tempo e a trajetória ficam certos.</p></header>
  <div class="grade"><label class="campo full">Nome completo<input name="nome" maxlength="100" value="${esc(f.nome||'')}" autocomplete="off"></label>
  ${camposCargo(f.cargo||'','', 'cargo')}${lojaSelK('loja',f.loja)}
  <label class="campo">Neste cargo, nesta loja desde<input type="date" name="inicio" max="${HOJE}" value="${esc(f.inicio||'')}"><span style="font-weight:500">Sem o dia exato, use o primeiro dia do mês.</span></label>
  <label class="campo">Telefone<input name="ktel" inputmode="tel" maxlength="15" placeholder="(16) 94012-3327" value="${esc(f.telefone?fTel(f.telefone):'')}"></label>
  <label class="campo">E-mail corporativo<input name="email" type="email" maxlength="120" placeholder="nome@lojadomecanico.com.br" value="${esc(f.email||'')}"></label></div></section>
  <div class="rodape"><span class="msg" id="kMsg"></span><button type="button" class="btn" data-a="klimpanovo">Limpar</button><button class="btn pri" type="submit">Cadastrar</button></div></form>`;}
function lerCargo(fd,nome){const c=String(fd.get(nome)||'');return c==='__outro'?String(fd.get(nome+'Outro')||'').trim():c;}
const emailOk=e=>!e||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
async function salvarPes(id,doc,msg){try{await DB.collection('contatos').doc(id).set(doc);PES[id]=doc;document.activeElement?.blur?.();toast(msg);return true;}
  catch(e){toast(e?.code==='not_granted'?'Seu perfil não pode alterar contatos.':'Não foi possível salvar. Tente de novo.');return false;}}
async function cadastrarPes(f){const fd=new FormData(f),msg=$('#kMsg');msg.textContent='';
  const nome=String(fd.get('nome')||'').trim().replace(/\s+/g,' '),cargo=lerCargo(fd,'cargo'),loja=+fd.get('loja'),inicio=String(fd.get('inicio')||''),tel=so(fd.get('ktel')),email=String(fd.get('email')||'').trim().toLowerCase();
  const falta=[];if(!nome)falta.push('nome');if(!cargo)falta.push('cargo');if(!loja)falta.push('filial');if(!inicio)falta.push('data de início');if(tel.length<10)falta.push('telefone com DDD');
  if(falta.length){msg.textContent=`Preencha: ${falta.join(', ')}.`;return;}
  if(!emailOk(email)){msg.textContent='E-mail inválido.';return;}if(inicio>HOJE){msg.textContent='A data de início não pode ser futura.';return;}
  const dup=pessoas().find(p=>semAcento(p.nome)===semAcento(nome)||(tel&&so(p.telefone)===tel)||(email&&p.email===email));
  if(dup&&!f.dataset.confDup){msg.textContent=`Já existe o cadastro de ${dup.nome}${posAtual(dup)?` (${posAtual(dup).cargo}, ${lojaDe(posAtual(dup).loja)?.nome||''})`:''}. Se for a mesma pessoa, registre uma movimentação na ficha dela. Se não for, clique em Cadastrar de novo.`;f.dataset.confDup='1';return;}
  if(!DB){msg.textContent='A base do VIGIA não respondeu.';return;}
  const agora=new Date().toISOString(),id='p'+Date.now().toString(36)+rid();
  const doc={nome,telefone:tel,email,pos:[{loja,cargo,inicio,fim:null}],criadoEm:agora,criadoPor:MEU_ID,atualizadoEm:agora,atualizadoPor:MEU_ID,log:[{em:agora,por:MEU_ID,txt:`Cadastro: ${cargo} em ${lojaDe(loja)?.nome||loja}, desde ${fD(inicio)}.`}]};
  if(await salvarPes(id,doc,'Contato cadastrado.')){S.kn=null;location.hash='#contatos-painel';setTimeout(()=>abrirPes(id),80);}}
function abrirPes(id,modo){const p0=PES[id];if(!p0)return;S.kAtual=id;S.kModo=modo||'ver';if(S.kModo!=='ver')S.kDel=false;const p={...p0,id},a=posAtual(p),ed=EDITOR&&!!DB,mod=PERFIL==='moderador'&&!!DB,L=p.pos||[];
  const top=t=>`<div class="dl-top">${S.kCard?'<button type="button" class="fechar" data-kc="voltar" style="margin:0 4px 0 0">Voltar</button>':''}<div><h3 id="dlg2Tit">${esc(p.nome)}</h3><p>${a?posTxt(a):`Saiu da empresa em ${fD((L.slice(-1)[0]||{}).fim)}`}</p></div><button type="button" class="fechar" data-fechar2>Fechar</button></div>`;
  let h='';
  if(S.kModo==='editar'){h=`<form data-form="kedit" data-kdlg novalidate>${top()}<div class="dl-body"><div class="grade" style="padding:0">
    <label class="campo full">Nome completo<input name="nome" maxlength="100" value="${esc(p.nome)}"></label>
    <label class="campo">Telefone<input name="ktel" inputmode="tel" maxlength="15" value="${esc(fTel(p.telefone||''))}"></label>
    <label class="campo">E-mail corporativo<input name="email" type="email" maxlength="120" value="${esc(p.email||'')}"></label>
    ${a?`<label class="campo">Início no cargo atual<input type="date" name="inicio" max="${HOJE}" value="${esc(a.inicio||'')}"><span style="font-weight:500">Só para corrigir a data. Troca de cargo ou de loja é uma movimentação.</span></label>`:''}</div><span class="msg erro" id="kdMsg" style="color:var(--bad);font-size:13px"></span></div>
    <div class="dl-pe"><button type="button" class="btn" data-k="ver">Voltar</button><button class="btn pri" type="submit">Salvar</button></div></form>`;}
  else if(S.kModo==='mov'&&a){h=`<form data-form="kmov" data-kdlg data-tipo="promocao" data-cargo="${CARGOS.includes(a.cargo)?'':'__outro'}" novalidate>${top()}<div class="dl-body">
    <div class="campo"><span>Movimento</span><span class="op">${['promocao','transferencia','mudanca','saida'].map((k,i)=>`<label><input type="radio" name="tipo" value="${k}"${i===0?' checked':''}><span>${MOV[k]}</span></label>`).join('')}</span></div>
    <div class="grade" style="padding:0"><label class="campo">Data<input type="date" name="data" min="${esc(a.inicio||'')}" max="${HOJE}" value="${HOJE}"></label>
    <div class="so-mov" style="display:contents">${lojaSelK('loja',a.loja)}${camposCargo(a.cargo,'','cargo')}</div>
    <div class="campo so-saida full"><span>Motivo da saída</span><span class="op">${Object.entries(SAIDA).map(([k,t])=>`<label><input type="radio" name="motivo" value="${k}"><span>${t}</span></label>`).join('')}</span></div>
    <label class="campo full">Observação<input name="obs" maxlength="200" placeholder="Opcional"></label></div>
    <p class="sub" style="margin:0">Hoje: ${posTxt(a)}, desde ${fD(a.inicio)}. A posição atual é encerrada na data informada.</p><span class="msg erro" id="kdMsg" style="color:var(--bad);font-size:13px"></span></div>
    <div class="dl-pe"><button type="button" class="btn" data-k="ver">Voltar</button><button class="btn pri" type="submit">Registrar movimentação</button></div></form>`;}
  else{const rec=Object.entries(REG).map(([rid2,r])=>({...r,id:rid2})).filter(r=>r.email&&((r.email.paraIds||[]).includes(id)||(p.email&&(r.email.para||[]).includes(p.email)))).sort((x,y)=>String(y.data).localeCompare(String(x.data)));
    h=`${top()}<div class="dl-body"><section class="bloco"><div class="resumo">
      <div><small>Na loja há</small>${a?idadeTxt(tempoLoja(p)):'—'}</div><div><small>No cargo há</small>${a?idadeTxt(tempoCargo(p)):'—'}</div>
      <div><small>Telefone</small>${p.telefone?telLinks(p.telefone):'—'}</div><div><small>E-mail</small>${p.email?`<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>`:'<span class="tag a">sem e-mail</span>'}</div></div></section>
     <section class="bloco"><header><h3>Trajetória</h3></header><div class="tw" style="border:0;border-radius:0"><table><thead><tr><th>Cargo</th><th>Filial</th><th>De</th><th>Até</th><th class="n">Tempo</th><th>Como terminou</th></tr></thead><tbody>${L.slice().reverse().map(x=>`<tr><td><b>${esc(x.cargo)}</b></td><td>${esc(lojaDe(x.loja)?.nome||x.loja)}</td><td>${x.inicio?fD(x.inicio):'não informado'}</td><td>${x.fim?fD(x.fim):'<span class="tag ok">atual</span>'}</td><td class="n">${idadeTxt(diasEntre(x.inicio,x.fim))}</td><td>${x.fim?`<span class="tag ${MOV_TAG[x.mov]||''}">${esc(MOV[x.mov]||'')}</span>${x.mov==='saida'&&x.motivo?` ${esc(SAIDA[x.motivo]||'')}`:''}${x.obs?`<br><small style="color:var(--muted)">${esc(x.obs)}</small>`:''}`:'—'}</td></tr>`).join('')}</tbody></table></div></section>
     <section class="bloco"><header><h3>E-mails do VIGIA recebidos <span class="tag">${rec.length}</span></h3><p>Registros de Ocorrências em que a pessoa estava entre os destinatários.</p></header>${rec.length?`<div class="tw" style="border:0;border-radius:0"><table><tbody>${rec.slice(0,8).map(r=>`<tr><td>${fD(r.data)}</td><td>${esc(tipoNome(r))}</td><td style="white-space:normal">${esc(resumoReg(r))}</td><td>${r.email.enviadoEm?'<span class="tag ok">enviado</span>':'<span class="tag">não enviado</span>'}</td></tr>`).join('')}</tbody></table></div>`:'<p class="sub" style="padding:12px 16px;margin:0">Nenhum e-mail ainda.</p>'}</section>
     ${(p.log||[]).length?`<details class="bloco" style="padding:0"><summary style="padding:12px 16px;cursor:pointer;font-weight:700">Histórico do cadastro</summary><ol class="hist">${(p.log||[]).slice().reverse().map(x=>`<li>${esc(x.txt)}<small>${fDH(x.em)}${x.por?`, <span data-uid="${esc(x.por)}">${esc(NOMES[x.por]||'')}</span>`:''}</small></li>`).join('')}</ol></details>`:''}</div>
     ${ed?`<div class="dl-pe">${mod?`<button type="button" class="btn perigo" data-k="del" style="margin-right:auto">${S.kDel?'Confirmar exclusão do cadastro':'Excluir cadastro'}</button>`:''}<button type="button" class="btn" data-k="editar">Editar dados</button>${a?'<button type="button" class="btn pri" data-k="mov">Registrar movimentação</button>':''}</div>`:''}`;
    nomes((p.log||[]).map(x=>x.por).filter(Boolean));}
  $('#dlg2').innerHTML=`<div data-kdlg="${esc(id)}">${h}</div>`;if(!$('#dlg2').open)$('#dlg2').showModal();}
async function editarPes(f){const id=S.kAtual,p=JSON.parse(JSON.stringify(PES[id]||{})),fd=new FormData(f),msg=$('#kdMsg');msg.textContent='';
  const nome=String(fd.get('nome')||'').trim().replace(/\s+/g,' '),tel=so(fd.get('ktel')),email=String(fd.get('email')||'').trim().toLowerCase(),ini=fd.get('inicio');
  if(!nome){msg.textContent='Informe o nome.';return;}if(tel.length<10){msg.textContent='Informe o telefone com DDD.';return;}if(!emailOk(email)){msg.textContent='E-mail inválido.';return;}
  const a=posAtual(p),mud=[];if(nome!==p.nome)mud.push('nome');if(tel!==so(p.telefone))mud.push('telefone');if(email!==(p.email||''))mud.push('e-mail');
  if(a&&ini!=null&&String(ini)!==String(a.inicio||'')){if(!ini||ini>HOJE){msg.textContent='Data de início inválida.';return;}const i=p.pos.indexOf(a);if(i>0&&p.pos[i-1].fim&&ini<p.pos[i-1].inicio){msg.textContent='A data fica antes do cargo anterior.';return;}a.inicio=ini;if(i>0)p.pos[i-1].fim=ini;mud.push('data de início no cargo');}
  if(!mud.length){abrirPes(id);return;}const agora=new Date().toISOString();
  Object.assign(p,{nome,telefone:tel,email,atualizadoEm:agora,atualizadoPor:MEU_ID,log:[...(p.log||[]),{em:agora,por:MEU_ID,txt:`Dados atualizados: ${mud.join(', ')}.`}].slice(-80)});
  if(await salvarPes(id,p,'Dados atualizados.')){abrirPes(id);render();}}
async function moverPes(f){const id=S.kAtual,p=JSON.parse(JSON.stringify(PES[id]||{})),fd=new FormData(f),msg=$('#kdMsg');msg.textContent='';const a=posAtual(p);if(!a)return;
  const tipo=String(fd.get('tipo')||''),data=String(fd.get('data')||''),obs=String(fd.get('obs')||'').trim();
  if(!data||data>HOJE){msg.textContent='Informe a data da movimentação.';return;}if(a.inicio&&data<a.inicio){msg.textContent=`A data não pode ser antes do início no cargo atual (${fD(a.inicio)}).`;return;}
  let novo=null,txt='';
  if(tipo==='saida'){const mot=String(fd.get('motivo')||'');if(!mot){msg.textContent='Escolha o motivo da saída.';return;}a.motivo=mot;txt=`Saída da empresa em ${fD(data)} (${SAIDA[mot]}).`;}
  else{const loja=+fd.get('loja'),cargo=lerCargo(fd,'cargo');if(!loja||!cargo){msg.textContent='Informe a filial e o cargo novos.';return;}
    if(loja===+a.loja&&cargo===a.cargo){msg.textContent='A filial e o cargo são os mesmos de hoje.';return;}
    if(tipo==='transferencia'&&loja===+a.loja){msg.textContent='Na transferência, escolha outra filial.';return;}
    novo={loja,cargo,inicio:data,fim:null};txt=`${MOV[tipo]} em ${fD(data)}: ${a.cargo}, ${lojaDe(a.loja)?.nome||a.loja} → ${cargo}, ${lojaDe(loja)?.nome||loja}.`;}
  a.fim=data;a.mov=tipo;if(obs)a.obs=obs;if(novo)p.pos.push(novo);const agora=new Date().toISOString();
  Object.assign(p,{atualizadoEm:agora,atualizadoPor:MEU_ID,log:[...(p.log||[]),{em:agora,por:MEU_ID,txt}].slice(-80)});
  if(await salvarPes(id,p,'Movimentação registrada.')){abrirPes(id);render();}}
$('#dlg2').addEventListener('click',async e=>{const b=e.target.closest('[data-k]');if(!b||!S.kAtual)return;const k=b.dataset.k;
  if(k==='ver'||k==='editar'||k==='mov'){abrirPes(S.kAtual,k);return;}
  if(k==='del'){if(PERFIL!=='moderador')return;if(!S.kDel){S.kDel=true;abrirPes(S.kAtual);return;}
    try{await DB.collection('contatos').doc(S.kAtual).delete();delete PES[S.kAtual];S.kDel=false;$('#dlg2').close();render();toast('Cadastro excluído.');}catch(err){toast(err?.code==='not_granted'?'Seu perfil não pode excluir contatos.':'Não foi possível excluir.');}}});
$('#dlg2').addEventListener('change',e=>{const t=e.target,f=t.closest('form');if(!f)return;if(t.name==='tipo')f.dataset.tipo=t.value;if(t.name==='cargo')f.dataset.cargo=t.value;});
$('#dlg2').addEventListener('close',()=>{S.kDel=false;});

/* ===== Contatos de lojas: cartões das lojas (consulta de todos os perfis) ===== */
let DIR={},DIRF={},DIR_ST='carregando',PES_ASS=false;S.kq2='';S.kCard=null;
const RETAG=()=>PERFIL!=='lojas';
const ENDERECOS={1:'Av. Dr. Ismael Alonso Y Alonso, 1077, Centro, Franca-SP, 14400-770',19:'Av. Maria Antonia Camargo de Oliveira, 500, Vila Suconasa, Araraquara-SP, 14807-120',26:'Av. Vinte e Seis de Março, 701, Centro, Barueri-SP, 06401-050',9:'Av. Tereza Cristina, 244, Carlos Prates, Belo Horizonte-MG, 30710-640',17:'Rua Carolina Florence, 1370, Jardim Guanabara, Campinas-SP, 13073-076',27:'Av. Elias Yazbek, 1276, Centro, Embu das Artes-SP, 06803-000',24:'Av. Santos Dumont, 2571, Cumbica, Guarulhos-SP, 07220-000',31:'Av. Interlagos, 3060, São Paulo-SP, 04660-005',21:'Av. Getúlio Dorneles Vargas, 2451, Jardim Califórnia, Jacareí-SP, 12305-010',8:'Av. Antonio Frederico Ozanan, 4700, Jardim Liberdade, Jundiaí-SP, 13215-485',11:'Av. Marechal Arthur da Costa e Silva, 1561, Jardim Glória, Limeira-SP, 13487-220',25:'Av. Castro Alves, 447, Centro, Marília-SP, 17506-000',23:'Av. Francisco Ferreira Lopes, 101, Vila Lavinia, Mogi das Cruzes-SP, 08735-410',28:'Av. dos Autonomistas, 5600, km 18, Osasco-SP, 06194-060',32:'Av. Professor Luiz Ignácio Anhaia Mello, 1740, Vila Prudente, São Paulo-SP, 03154-000',29:'Av. Independência, 1200, Cidade Alta, Piracicaba-SP, 13419-155',15:'Av. Dr. Roberto de Almeida Vinhas, 7659, Ocian, Praia Grande-SP, 11704-270',22:'Av. Antônio Canhetti, 793, Jardim Cambuí, Presidente Prudente-SP, 19061-545',12:'Av. Dr. Francisco Junqueira, 1500, Centro, Ribeirão Preto-SP, 14010-030',16:'Av. Ipanema, 1126, Vila Angélica, Sorocaba-SP, 18070-671'};
function dirCalc(){const o={};for(const p of ativos()){const a=posAtual(p);(o[a.loja]=o[a.loja]||[]).push({id:p.id,nome:p.nome,cargo:a.cargo,telefone:p.telefone||'',email:p.email||''});}
  for(const k of Object.keys(o))o[k].sort((x,y)=>(NIVEL[y.cargo]||0)-(NIVEL[x.cargo]||0)||x.nome.localeCompare(y.nome));return o;}
const dirLoja=l=>(RETAG()&&PES_ST==='ok'?dirCalc():(DIR.lojas||{}))[l]||[];
let DIR_T=null;
function sincDir(){if(!EDITOR||!DB||PES_ST!=='ok'||DIR_ST!=='ok')return;clearTimeout(DIR_T);DIR_T=setTimeout(async()=>{const novo=dirCalc();
  const can=o=>JSON.stringify(Object.keys(o||{}).sort().map(k=>[k,(o[k]||[]).map(p=>[p.id,p.nome,p.cargo,p.telefone||'',p.email||''])]));if(can(novo)===can(DIR.lojas))return;try{await DB.collection('diretorio').doc('atual').set({lojas:novo,atualizadoEm:new Date().toISOString(),atualizadoPor:MEU_ID});}catch(e){}},400);}
function assinarContatos(){if(PES_ASS||!DB||!RETAG())return;PES_ASS=true;
  DB.collection('contatos').onSnapshot(s=>{const O={};s.docs.forEach(d=>{if(d.exists)O[d.id]=d.data();});PES=O;PES_ST='ok';render();sincDir();const dk=$('#dlg2 [data-kdlg]');if($('#dlg2').open&&dk&&S.kModo==='ver'&&S.kAtual&&PES[S.kAtual])abrirPes(S.kAtual);},()=>{PES_ST='erro';render();});}
const fotoSrc=l=>{const f=DIRF[l];return f&&f.id?imgSrc({imagem:f}):'';};
const bgFoto=l=>{const s=fotoSrc(l);return s?` style="background-image:url('${esc(s).replace(/'/g,'%27')}')"`:'';};
function vKLojas(){const q=semAcento(S.kq2.trim());
  const L=LOJAS_AZ.filter(l=>!q||semAcento(l.nome).includes(q)||String(l.num)===q||dirLoja(l.num).some(p=>semAcento(p.nome).includes(q)));
  return `<div class="filtros"><label>Loja ou nome<input data-kq2 value="${esc(S.kq2)}" placeholder="Ex.: Interlagos ou Wendel" style="min-width:260px"></label></div>
  ${DIR_ST==='carregando'&&!RETAG()?'<div class="vazio">Lendo os contatos…</div>':L.length?`<div class="kcards">${L.map(l=>{const ps=dirLoja(l.num),g=ps.find(p=>p.cargo==='Gerente');return `<button class="kcard${fotoSrc(l.num)?' foto':''}" data-a="kcard" data-v="${l.num}"${bgFoto(l.num)}><span class="kc-num" aria-hidden="true">${l.num}</span><span class="kc-txt"><b>${esc(l.nome)}</b><small>${g?`Gerente: ${esc(g.nome)}`:ps.length?`${ps.length} contato${ps.length===1?'':'s'}`:'Sem contatos cadastrados'}</small></span></button>`;}).join('')}</div>`:'<div class="vazio">Nenhuma loja com essa busca.</div>'}`;}
function abrirCartao(n){const l=lojaDe(n);if(!l)return;S.kCard=n;S.kAtual=null;const ps=dirLoja(n),ed=EDITOR&&!!DB,end=ENDERECOS[n]||'',src=fotoSrc(n);
  $('#dlg2').innerHTML=`<div data-kcard="${n}" class="cartao"><div class="cv-foto${src?' tem':''}"${bgFoto(n)}>
   <button type="button" class="fechar cv-fechar" data-fechar2>Fechar</button>${src?'':`<span class="cv-num" aria-hidden="true">${n}</span>`}
   <div class="cv-cab"><span class="cv-marca">Loja do Mecânico</span><h3 id="dlg2Tit">${esc(l.nome)}</h3><p>Filial ${n}, ${esc(l.distrito)}</p>${end?`<p class="cv-end">${esc(end)} <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Loja do Mecânico '+end)}" target="_blank" rel="noopener">Ver no mapa</a></p>`:''}</div></div>
  <div class="dl-body">${ps.length?`<div class="cv-pessoas">${ps.map(p=>`<div class="cv-p"><span class="cv-cargo">${esc(p.cargo)}</span><b>${esc(p.nome)}</b>
     ${p.telefone?`<span>${telLinks(p.telefone)}</span>`:'<span class="cv-sem">Sem telefone</span>'}${p.email?`<span><a href="mailto:${esc(p.email)}">${esc(p.email)}</a></span>`:'<span class="cv-sem">Sem e-mail</span>'}
     ${RETAG()&&PES[p.id]?`<button type="button" class="btn lnk" data-kc="traj" data-v="${esc(p.id)}" style="align-self:flex-start;padding:2px 0">Ver trajetória</button>`:''}</div>`).join('')}</div>`:'<p class="sub" style="margin:0">Nenhum contato cadastrado para esta loja.</p>'}
   ${!src&&!ed?'<p class="sub" style="margin:0">A foto da loja ainda não foi enviada.</p>':''}</div>
  ${ed?`<div class="dl-pe"><span class="res" id="kfMsg" style="margin-right:auto"></span><label class="btn" style="cursor:pointer">${src?'Trocar foto da loja':'Enviar foto da loja'}<input type="file" accept="image/*" data-kfoto="${n}" hidden></label><button type="button" class="btn pri" data-kc="novo" data-v="${n}">Cadastrar contato</button></div>`:''}</div>`;
  if(!$('#dlg2').open)$('#dlg2').showModal();}
$('#dlg2').addEventListener('click',e=>{const b=e.target.closest('[data-kc]');if(!b)return;const k=b.dataset.kc;
  if(k==='traj'){abrirPes(b.dataset.v);return;}
  if(k==='voltar'&&S.kCard){abrirCartao(S.kCard);return;}
  if(k==='novo'){S.kn={loja:b.dataset.v};$('#dlg2').close();location.hash='#contatos-novo';}});
$('#dlg2').addEventListener('change',async e=>{const t=e.target;if(t.dataset.kfoto==null)return;const fl=t.files&&t.files[0],n=+t.dataset.kfoto,msg=$('#kfMsg');if(!fl)return;
  if(!/^image\//.test(fl.type)){if(msg)msg.textContent='Escolha um arquivo de imagem.';return;}
  if(!ASSETS||!DB){if(msg)msg.textContent='Seu perfil não pode enviar fotos.';return;}
  if(msg)msg.textContent='Enviando a foto…';
  try{const up=await ASSETS.upload(await comprimir(fl));const reg={id:up.id,em:new Date().toISOString(),por:MEU_ID,...(up.url&&!String(up.url).startsWith('/_blob/')?{url:up.url}:{})};
    await DB.collection('diretorio').doc('fotos').set({lojas:{...DIRF,[n]:reg},atualizadoEm:reg.em,atualizadoPor:MEU_ID});DIRF={...DIRF,[n]:reg};abrirCartao(n);render();toast('Foto da loja atualizada.');}
  catch(err){if(msg)msg.textContent=err?.code==='not_granted'?'Seu perfil não pode enviar fotos.':'Não foi possível enviar a foto. Tente de novo.';}});
$('#dlg2').addEventListener('close',()=>{S.kCard=null;});

/* ===== Serviços de preservação ===== */
let PRES={},PRES_ST='carregando';
const PR_TABS=['painel','lista','nova','regras'];
S.psub='painel';S.pf={loja:'',sit:'',mod:'',de:'',ate:''};S.pn=null;S.pAtual=null;S.pEtapa=null;
const MOTIVOS_PR={obra:'Obra ou intervenção no imóvel',manutencao:'Manutenção',incidente:'Incidente (arrombamento, sinistro, dano)',seguranca:'Alarme ou CFTV indisponível',fechamento:'Fechamento temporário da loja',outro:'Outro'};
const SIT_PR={analise:'Em análise',complemento:'Aguardando complemento da loja',recusada:'Recusada',autorizada:'Autorizada, falta enviar à prestadora',prestadora:'Aguardando confirmação da prestadora',contratada:'Contratada',execucao:'Em execução',executada:'Executada, falta validar',validada:'Validada',cancelada:'Cancelada'};
const SIT_TAG={analise:'i',complemento:'a',recusada:'',autorizada:'a',prestadora:'a',contratada:'i',execucao:'i',executada:'a',validada:'ok',cancelada:''};
const FALHA_PR={atraso:'Atraso do profissional',falta:'Profissional não compareceu',substituicao:'Substituição do profissional'};
if(!document.getElementById('dlg4'))document.body.insertAdjacentHTML('beforeend','<dialog id="dlg4" aria-labelledby="dlg4Tit"></dialog>');
const fDHl=s=>s?`${fD(s)} ${String(s).slice(11,16)}`:'—';
const horasEntre=(a,b)=>{if(!a||!b)return null;const x=new Date(a),y=new Date(b);return isNaN(x)||isNaN(y)?null:(y-x)/36e5;};
const hTxt=h=>h==null||isNaN(h)?'—':`${String(Math.round(h*10)/10).replace('.',',')} h`;
const agoraLocal=()=>{const d=new Date();return `${isoLocal(d)}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;};
const modalidadePr=r=>{const h=horasEntre(r.solicitadoEm,r.inicioPrev);return h==null?null:(h>=24?'programado':'emergencial');};
const presList=()=>Object.entries(PRES).map(([id,r])=>({...r,id})).sort((a,b)=>String(b.inicioPrev||'').localeCompare(String(a.inicioPrev||'')));
function sitPr(r){if(r.cancelamento)return 'cancelada';const a=r.analise||{},f=r.faturamento||{},e=r.execucao||{},p=r.prestadora||{};
  if(a.decisao==='recusada')return 'recusada';if(f.validadoEm)return 'validada';if(e.fimReal)return 'executada';if(e.inicioReal)return 'execucao';
  if(p.confirmadoEm)return 'contratada';if(p.enviadoEm)return 'prestadora';if(a.decisao==='autorizada')return 'autorizada';if(a.aguardando)return 'complemento';return 'analise';}
const prAberta=r=>!['recusada','validada','cancelada'].includes(sitPr(r));
function horasContratadas(r){const p=r.prestadora||{};let h=+p.horas||horasEntre(p.inicio||r.inicioPrev,p.fim||r.fimPrev)||0;for(const m of (r.mudancas||[]))if(m.autorizado==='s'&&m.confirmado==='s')h+=+m.horasAdic||0;return h;}
function valorContratado(r){let v=+(r.prestadora||{}).valor||0;for(const m of (r.mudancas||[]))if(m.autorizado==='s'&&m.confirmado==='s')v+=+m.valorAdic||0;return v;}
function multaPr(r){const c=r.cancelamento;if(!c)return {pct:0,valor:0,ant:null,lim:null};const ini=(r.prestadora||{}).inicio||r.inicioPrev,ant=horasEntre(c.comunicadoEm,ini),lim=modalidadePr(r)==='emergencial'?2:24;
  if(c.falhaPrestadora==='s')return {pct:0,valor:0,ant,lim,isento:true};const pct=ant!=null&&ant<lim?30:0;return {pct,valor:pct?valorContratado(r)*.3:0,ant,lim};}
const custoPr=r=>{const f=r.faturamento||{};if(f.validadoEm)return (+f.valorFaturado||0)+(+f.multaFaturada||0);return r.cancelamento?multaPr(r).valor:(sitPr(r)==='recusada'?0:valorContratado(r));};
function alertasPr(r){const A=[],e=r.execucao||{},f=r.faturamento||{};
  if(!String(r.zeev||'').trim())A.push(['c','Sem número do chamado no Zeev: a solicitação não é reconhecida pelo procedimento.']);
  if(e.inicioReal&&e.representante==='n'&&!(e.grNome&&e.grEm))A.push(['c','Plantão sem representante da empresa e sem autorização do Gerente Regional.']);
  if(e.inicioReal&&e.representante==='n'&&e.grNome&&e.grEm&&e.grEm>e.inicioReal)A.push(['a','Autorização do Gerente Regional registrada depois do início do plantão (precisa ser prévia).']);
  const hx=horasEntre(e.inicioReal,e.fimReal),hc=horasContratadas(r);if(hx!=null&&hc&&hx>hc+0.25)A.push(['a',`Executado ${hTxt(hx)} para ${hTxt(hc)} contratadas: o excedente precisa de autorização ou ratificação.`]);
  for(const m of (r.mudancas||[]))if(m.autorizado!=='s')A.push(['a',`${m.tipo==='prorrogacao'?'Prorrogação':'Alteração'} pedida em ${fDHl(m.pedidoEm)} sem autorização da Prevenção.`]);
  if(e.prestFalha)A.push(['a',`${FALHA_PR[e.prestFalha]||'Falha da prestadora'}${e.atrasoMin?` (${e.atrasoMin} min)`:''}${e.contingencia==='s'?', com contingência':', sem contingência'}. Esse período não pode ser cobrado.`]);
  if(e.fimReal&&e.registroConfirmado!=='s')A.push(['i','Início e término sem confirmação do responsável pela loja.']);
  if(f.validadoEm){const prev=valorContratado(r)+multaPr(r).valor,fat=(+f.valorFaturado||0)+(+f.multaFaturada||0);if(fat>prev+0.5)A.push(['c',`Faturado ${moedaBR(fat)}, acima do previsto (${moedaBR(prev)}).`]);
    if(+f.multaFaturada>0&&r.cancelamento&&!multaPr(r).pct)A.push(['c',multaPr(r).isento?'Multa cobrada em cancelamento por falha da prestadora.':'Multa cobrada com cancelamento dentro do prazo.']);}
  return A;}
const opt=(v,t,c)=>`<option value="${esc(v)}"${String(c)===String(v)?' selected':''}>${esc(t)}</option>`;
const snOp=(nome,v,dis)=>`<span class="op"><label><input type="radio" name="${nome}" value="s"${v==='s'?' checked':''}${dis}><span>Sim</span></label><label><input type="radio" name="${nome}" value="n"${v==='n'?' checked':''}${dis}><span>Não</span></label></span>`;

function vPreservacao(){if(S.psub==='nova'&&!EDITOR)S.psub='painel';
  const ab=presList().filter(prAberta).length;
  const tabs=[['painel','Painel'],['lista',`Solicitações${ab?` (${ab} em aberto)`:''}`],...(EDITOR?[['nova','Registrar solicitação']]:[]),['regras','Regras do procedimento']];
  const head=`<h2 class="tit">Serviços de preservação</h2><p class="sub">A loja continua abrindo o chamado no Zeev. Aqui a Prevenção e Perdas registra cada solicitação e acompanha as 6 etapas do fluxo, da análise à validação do faturamento, para termos a nossa própria base.</p>${subabas('preservacao',tabs,S.psub)}`;
  if(PRES_ST==='carregando')return head+'<div class="vazio">Lendo as solicitações…</div>';
  if(PRES_ST!=='ok')return head+'<div class="vazio">A base do VIGIA não respondeu.</div>';
  return head+({painel:vPrPainel,lista:vPrLista,nova:vPrNova,regras:vPrRegras})[S.psub]();}
function filtrarPr(){const f=S.pf;return presList().filter(r=>(!f.loja||+r.loja===+f.loja)&&(!f.sit||(f.sit==='aberta'?prAberta(r):sitPr(r)===f.sit))&&(!f.mod||modalidadePr(r)===f.mod)&&(!f.de||String(r.inicioPrev).slice(0,10)>=f.de)&&(!f.ate||String(r.inicioPrev).slice(0,10)<=f.ate));}
function filtrosPr(comSit){const f=S.pf;
  return `<div class="filtros"><label>Filial<select data-pf="loja">${opt('','Todas',f.loja)}${LOJAS_AZ.map(l=>opt(l.num,l.nome,f.loja)).join('')}</select></label>
  <label>Modalidade<select data-pf="mod">${opt('','Todas',f.mod)}${opt('programado','Programado',f.mod)}${opt('emergencial','Emergencial',f.mod)}</select></label>
  ${comSit?`<label>Situação<select data-pf="sit">${opt('','Todas',f.sit)}${opt('aberta','Em aberto',f.sit)}${Object.entries(SIT_PR).map(([k,t])=>opt(k,t,f.sit)).join('')}</select></label>`:''}
  <label>Início de<input type="date" data-pf="de" value="${esc(f.de)}"></label><label>Até<input type="date" data-pf="ate" value="${esc(f.ate)}"></label>
  ${f.loja||f.sit||f.mod||f.de||f.ate?'<button class="limpar" data-a="prlimpa">Limpar filtros</button>':''}</div>`;}
function vPrLista(){const L=filtrarPr();
  return `${filtrosPr(true)}<p class="sub">${L.length} solicitaç${L.length===1?'ão':'ões'}. Clique para abrir as etapas.</p>
  ${L.length?`<div class="tw"><table><thead><tr><th>Zeev</th><th>Filial</th><th>Início previsto</th><th>Modalidade</th><th>Motivo</th><th>Situação</th><th class="n">Horas</th><th class="n">Custo</th><th>Atenção</th></tr></thead><tbody>${L.map(r=>{const al=alertasPr(r),m=modalidadePr(r),s=sitPr(r);return `<tr class="clic" tabindex="0" data-a="pr" data-v="${esc(r.id)}"><td><b>${esc(r.zeev||'sem nº')}</b></td><td>${esc(lojaDe(r.loja)?.nome||'')}</td><td>${fDHl(r.inicioPrev)}</td><td>${m?`<span class="tag ${m==='emergencial'?'c':'i'}">${m==='emergencial'?'Emergencial':'Programado'}</span>`:'—'}</td><td>${esc(MOTIVOS_PR[r.motivo]||'')}</td><td><span class="tag ${SIT_TAG[s]}">${esc(SIT_PR[s])}</span></td><td class="n">${s==='recusada'?'—':hTxt(horasEntre(r.execucao?.inicioReal,r.execucao?.fimReal)??horasContratadas(r))}</td><td class="n">${custoPr(r)?moedaBR(custoPr(r)):'—'}</td><td>${al.length?`<span class="tag ${al.some(a=>a[0]==='c')?'c':'a'}">${al.length} ponto${al.length===1?'':'s'}</span>`:'—'}</td></tr>`;}).join('')}</tbody></table></div>`
  :`<div class="vazio">${Object.keys(PRES).length?'Nenhuma solicitação com esses filtros.':'Nenhuma solicitação registrada ainda.'}${EDITOR&&!Object.keys(PRES).length?'<p style="margin:12px 0 0"><a class="btn pri" href="#preservacao-nova">Registrar a primeira</a></p>':''}</div>`}`;}
function vPrPainel(){const L=filtrarPr(),val=L.filter(r=>!['recusada'].includes(sitPr(r))),em=L.filter(r=>modalidadePr(r)==='emergencial').length;
  const dec=L.filter(r=>r.analise?.decididoEm),tAn=dec.map(r=>horasEntre(r.solicitadoEm,r.analise.decididoEm)).filter(x=>x!=null&&x>=0);
  const hEx=L.reduce((s,r)=>s+(horasEntre(r.execucao?.inicioReal,r.execucao?.fimReal)||0),0),custo=L.reduce((s,r)=>s+custoPr(r),0);
  const canc=L.filter(r=>r.cancelamento),multas=canc.reduce((s,r)=>s+((r.faturamento?.validadoEm?+r.faturamento.multaFaturada:multaPr(r).valor)||0),0),cm=canc.filter(r=>multaPr(r).pct).length;
  const semRep=L.filter(r=>r.execucao?.inicioReal&&r.execucao.representante==='n'),semAut=semRep.filter(r=>!(r.execucao.grNome&&r.execucao.grEm)).length;
  const falhas=L.filter(r=>r.execucao?.prestFalha).length,rec=L.filter(r=>sitPr(r)==='recusada').length;
  const kp=(cls,v,t)=>`<div class="kpi ${cls}"><b>${v}</b><span>${t}</span></div>`;
  const mes={};for(const r of L){const k=String(r.inicioPrev||'').slice(0,7);if(!k)continue;mes[k]=mes[k]||{p:0,e:0};mes[k][modalidadePr(r)==='emergencial'?'e':'p']++;}
  const ks=Object.keys(mes).sort(),NM=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'],mx=Math.max(1,...ks.map(k=>mes[k].p+mes[k].e));
  const g={};for(const r of L){const o=g[r.loja]=g[r.loja]||{n:0,e:0,h:0,c:0,m:0,sr:0,f:0,al:0};o.n++;if(modalidadePr(r)==='emergencial')o.e++;o.h+=horasEntre(r.execucao?.inicioReal,r.execucao?.fimReal)||0;o.c+=custoPr(r);o.m+=multaPr(r).valor;if(r.execucao?.representante==='n'&&!(r.execucao.grNome&&r.execucao.grEm))o.sr++;if(r.execucao?.prestFalha)o.f++;o.al+=alertasPr(r).length;}
  const gm={};for(const r of L){gm[r.motivo]=(gm[r.motivo]||0)+1;}
  const pts=L.flatMap(r=>alertasPr(r).filter(a=>a[0]!=='i').map(a=>({r,a}))).slice(0,30);
  if(!L.length)return `${filtrosPr(false)}<div class="vazio">${Object.keys(PRES).length?'Nenhuma solicitação com esses filtros.':'Nenhuma solicitação registrada ainda.'}${EDITOR&&!Object.keys(PRES).length?'<p style="margin:12px 0 0"><a class="btn pri" href="#preservacao-nova">Registrar a primeira</a></p>':''}</div>`;
  return `${filtrosPr(false)}
  <div class="kpis">${kp('l',L.length,`solicitações, ${L.filter(prAberta).length} em aberto`)}${kp(em/L.length>.3?'a':'',pct(em,L.length),'emergenciais (menos de 24 h de antecedência)')}${kp('',tAn.length?hTxt(mediana(tAn)):'—','tempo mediano da solicitação à decisão')}${kp('',hTxt(hEx),'horas de plantão executadas')}${kp('',moedaBR(custo),'custo, validado ou previsto')}${kp(cm?'c':'',moedaBR(multas),`em multas${cm?`, ${cm} cancelamento${cm===1?'':'s'} fora do prazo`:''}`)}${kp(semAut?'c':'',semRep.length,`plantões sem representante${semAut?`, ${semAut} sem autorização do GR`:''}`)}${kp(falhas?'a':'',falhas,'falhas da prestadora (atraso, falta, substituição)')}${kp('',rec,'recusadas')}</div>
  ${ks.length?`<section class="bloco"><header><h3>Solicitações por mês de início</h3><p><span class="luz i" style="width:9px;height:9px"></span> programado &nbsp; <span class="luz" style="background:var(--laranja);width:9px;height:9px"></span> emergencial</p></header><div class="prmes">${ks.map(k=>{const o=mes[k];return `<div class="pm"><span class="pm-b" title="${o.p} programado, ${o.e} emergencial"><i style="height:${(o.e/mx*100).toFixed(1)}%;background:var(--laranja)"></i><i style="height:${(o.p/mx*100).toFixed(1)}%;background:var(--info)"></i></span><b>${o.p+o.e}</b><small>${NM[+k.slice(5)-1]}/${k.slice(2,4)}</small></div>`;}).join('')}</div></section>`:''}
  <h3 style="font-size:15px;margin:18px 0 8px">Por filial</h3>
  <div class="tw"><table><thead><tr><th>Filial</th><th class="n">Solicitações</th><th class="n">Emergenciais</th><th class="n">Horas executadas</th><th class="n">Custo</th><th class="n">Multas</th><th class="n">Sem representante e sem GR</th><th class="n">Falhas da prestadora</th><th class="n">Pontos de atenção</th></tr></thead><tbody>
  ${Object.entries(g).sort((a,b)=>b[1].c-a[1].c).map(([l,o])=>`<tr class="clic" tabindex="0" data-a="prloja" data-v="${l}"><td><b>${esc(lojaDe(l)?.nome||l)}</b></td><td class="n">${o.n}</td><td class="n">${o.e?`${o.e} <small style="color:var(--muted)">(${pct(o.e,o.n)})</small>`:'—'}</td><td class="n">${o.h?hTxt(o.h):'—'}</td><td class="n">${o.c?moedaBR(o.c):'—'}</td><td class="n">${o.m?`<b style="color:var(--bad)">${moedaBR(o.m)}</b>`:'—'}</td><td class="n">${o.sr?`<b style="color:var(--bad)">${o.sr}</b>`:'—'}</td><td class="n">${o.f||'—'}</td><td class="n">${o.al?`<span class="tag a">${o.al}</span>`:'—'}</td></tr>`).join('')}</tbody></table></div>
  <div class="cols2" style="margin-top:14px"><section class="bloco"><header><h3>Por motivo</h3></header>${barras(Object.entries(gm).sort((a,b)=>b[1]-a[1]).map(([k,n])=>({t:MOTIVOS_PR[k]||k,n})),L.length)}</section>
  <section class="bloco"><header><h3>Pontos de atenção</h3><p>Desvios do procedimento encontrados nos registros.</p></header>${pts.length?`<div class="tw" style="border:0;border-radius:0"><table><tbody>${pts.map(({r,a})=>`<tr class="clic" tabindex="0" data-a="pr" data-v="${esc(r.id)}"><td style="white-space:normal"><span class="luz ${a[0]==='c'?'c':'a'}" style="width:9px;height:9px"></span> <b>${esc(lojaDe(r.loja)?.nome||'')}</b>, Zeev ${esc(r.zeev||'sem nº')}<br><small style="color:var(--muted)">${esc(a[1])}</small></td></tr>`).join('')}</tbody></table></div>`:'<p class="sub" style="padding:12px 16px;margin:0">Nenhum desvio encontrado.</p>'}</section></div>`;}
function vPrRegras(){return `<p class="sub">Resumo do Procedimento dos Serviços de Preservação (LDM-PO-LOW, revisão 00) e do informativo às lojas. O VIGIA aplica estas regras nos alertas e no cálculo da multa.</p>
  <div class="cols2"><section class="bloco"><header><h3>Classificação (item 6.2)</h3></header><div class="tw" style="border:0;border-radius:0"><table><tbody><tr><td><b>Programado</b></td><td style="white-space:normal">Pedido com 24 horas ou mais de antecedência do início do plantão.</td></tr><tr><td><b>Emergencial</b></td><td style="white-space:normal">Necessidade identificada com menos de 24 horas do início, por ocorrência não programada ou intervenção imediata.</td></tr></tbody></table></div></section>
  <section class="bloco"><header><h3>Cancelamento e multa (item 6.6)</h3><p>O prazo conta do recebimento da comunicação pela prestadora.</p></header><div class="tw" style="border:0;border-radius:0"><table><thead><tr><th>Modalidade</th><th>Sem multa</th><th>Multa de 30% do plantão</th></tr></thead><tbody><tr><td><b>Programado</b></td><td>24 h antes ou mais</td><td>Menos de 24 h</td></tr><tr><td><b>Emergencial</b></td><td>2 h antes ou mais</td><td>Menos de 2 h</td></tr></tbody></table></div><p class="sub" style="padding:0 16px 12px;margin:0">Sem multa quando o cancelamento vem de falha ou indisponibilidade da prestadora.</p></section></div>
  <section class="bloco" style="margin-top:14px"><header><h3>O chamado no Zeev precisa trazer (item 6.1)</h3></header><ol style="margin:0;padding:12px 16px 14px 36px;font-size:14px;display:flex;flex-direction:column;gap:4px"><li>Identificação e endereço da loja.</li><li>Justificativa, com breve descrição da ocorrência ou atividade.</li><li>Data e horário previstos de início e término.</li><li>Plantão de 8 ou 12 horas, quando aplicável.</li><li>Nome e contato do responsável pela loja durante o atendimento.</li></ol></section>
  <section class="bloco" style="margin-top:14px"><header><h3>Regras que viram alerta no VIGIA</h3></header><ul style="margin:0;padding:12px 16px 14px 34px;font-size:14px;display:flex;flex-direction:column;gap:6px">
   <li>Sem chamado no Zeev e sem autorização da Prevenção, a contratação não é reconhecida.</li><li>Um representante da empresa fica na loja durante todo o plantão; a exceção exige autorização expressa e prévia do Gerente Regional, comunicada à Prevenção (item 6.7).</li>
   <li>Alteração de horário, duração ou prorrogação precisa de autorização prévia da Prevenção e confirmação da prestadora; período excedente sem autorização não é reconhecido (item 6.5).</li>
   <li>Atraso, falta ou substituição do profissional é comunicado pela prestadora, que providencia contingência; período sem profissional não é cobrado (item 6.8).</li><li>A cobrança corresponde ao contratado e prestado; multas vêm discriminadas por solicitação (item 6.9).</li></ul></section>`;}
function vPrNova(){const f=S.pn||(S.pn={solicitadoEm:agoraLocal()}),cs=f.loja?contatosLoja(f.loja):[];
  return `<form class="form" data-form="prnova" data-keep novalidate style="max-width:960px">
  <section class="bloco"><header><h3>Etapa 1: solicitação da loja</h3><p>Copie do chamado aberto no Zeev. Os campos seguem o item 6.1 do procedimento.</p></header><div class="grade">
   <label class="campo">Nº do chamado no Zeev<input name="zeev" maxlength="30" value="${esc(f.zeev||'')}" inputmode="numeric"></label>
   <label class="campo">Chamado aberto em<input type="datetime-local" name="solicitadoEm" value="${esc(f.solicitadoEm||'')}"></label>
   ${lojaSelK('loja',f.loja)}
   ${f.loja&&ENDERECOS[f.loja]?`<p class="full" style="margin:-4px 0 0;font-size:13px;color:var(--muted)">Endereço: ${esc(ENDERECOS[f.loja])}</p>`:''}
   <label class="campo">Motivo<select name="motivo">${opt('','Selecione',f.motivo)}${Object.entries(MOTIVOS_PR).map(([k,t])=>opt(k,t,f.motivo)).join('')}</select></label>
   <label class="campo full">Justificativa<textarea name="justificativa" maxlength="800" placeholder="Breve descrição da ocorrência ou atividade que motivou a preservação">${esc(f.justificativa||'')}</textarea></label>
   <label class="campo">Início previsto<input type="datetime-local" name="inicioPrev" value="${esc(f.inicioPrev||'')}"></label>
   <label class="campo">Término previsto<input type="datetime-local" name="fimPrev" value="${esc(f.fimPrev||'')}"></label>
   <div class="campo"><span>Plantão</span><span class="op">${[['8','8 horas'],['12','12 horas'],['na','Não se aplica']].map(([v,t])=>`<label><input type="radio" name="plantao" value="${v}"${f.plantao===v?' checked':''}><span>${t}</span></label>`).join('')}</span></div>
   <div class="full" id="prModPrev">${prevModalidade(f)}</div>
   <label class="campo">Responsável pela loja no atendimento<select name="respId">${opt('','Selecione',f.respId)}${cs.map(p=>opt(p.id,`${p.nome} (${posAtual(p).cargo})`,f.respId)).join('')}${opt('outro','Outra pessoa',f.respId)}</select></label>
   ${f.respId==='outro'?`<label class="campo">Nome do responsável<input name="respNome" maxlength="100" value="${esc(f.respNome||'')}"></label><label class="campo">Telefone do responsável<input name="ktel" inputmode="tel" maxlength="15" value="${esc(f.respTel?fTel(f.respTel):'')}"></label>`:''}
  </div></section>
  <div class="rodape"><span class="msg" id="prMsg"></span><button type="button" class="btn" data-a="prlimpanova">Limpar</button><button class="btn pri" type="submit">Registrar solicitação</button></div></form>`;}
function prevModalidade(f){const h=horasEntre(f.solicitadoEm,f.inicioPrev),d=horasEntre(f.inicioPrev,f.fimPrev);if(h==null)return '<p class="sub" style="margin:0">Informe quando o chamado foi aberto e o início previsto para ver a modalidade.</p>';
  const m=h>=24?'programado':'emergencial';
  return `<div class="aviso-mod ${m}"><b>${m==='programado'?'Programado':'Emergencial'}</b>: ${h<0?'o início previsto é anterior à abertura do chamado.':`${hTxt(h)} entre a abertura do chamado e o início previsto.`}${d!=null?` Duração prevista: ${hTxt(d)}${f.plantao&&f.plantao!=='na'&&Math.abs(d-+f.plantao)>0.25?`, diferente do plantão de ${f.plantao} h informado`:''}.`:''}${m==='emergencial'?' Cancelamento sem multa só com 2 horas ou mais de antecedência.':' Cancelamento sem multa só com 24 horas ou mais de antecedência.'}</div>`;}
async function salvarPr(id,doc,msg){try{await DB.collection('preservacao').doc(id).set(doc);PRES[id]=doc;toast(msg);return true;}catch(e){toast(e?.code==='not_granted'?'Seu perfil não pode alterar este registro.':'Não foi possível salvar. Tente de novo.');return false;}}
async function registrarPr(form){const f=S.pn||{},msg=$('#prMsg');msg.textContent='';const fd=new FormData(form);
  for(const k of ['zeev','solicitadoEm','motivo','justificativa','inicioPrev','fimPrev','respNome'])if(fd.has(k))f[k]=String(fd.get(k)||'').trim();
  f.plantao=String(fd.get('plantao')||f.plantao||'');if(fd.has('ktel'))f.respTel=so(fd.get('ktel'));
  const falta=[];if(!f.zeev)falta.push('nº do chamado no Zeev');if(!f.solicitadoEm)falta.push('abertura do chamado');if(!f.loja)falta.push('filial');if(!f.motivo)falta.push('motivo');if(!f.justificativa)falta.push('justificativa');
  if(!f.inicioPrev)falta.push('início previsto');if(!f.fimPrev)falta.push('término previsto');if(!f.plantao)falta.push('plantão');if(!f.respId)falta.push('responsável');
  if(f.respId==='outro'&&(!f.respNome||String(f.respTel||'').length<10))falta.push('nome e telefone do responsável');
  if(falta.length){msg.textContent=`Preencha: ${falta.join(', ')}.`;return;}
  if(f.fimPrev<=f.inicioPrev){msg.textContent='O término previsto precisa ser depois do início.';return;}
  const dup=presList().find(r=>String(r.zeev).trim()===f.zeev);if(dup&&!form.dataset.confDup){msg.textContent=`O chamado ${f.zeev} já está registrado (${lojaDe(dup.loja)?.nome||''}). Clique em Registrar de novo se for outro atendimento do mesmo chamado.`;form.dataset.confDup='1';return;}
  if(!DB){msg.textContent='A base do VIGIA não respondeu.';return;}
  const p=f.respId!=='outro'?PES[f.respId]:null,agora=new Date().toISOString(),id='v'+Date.now().toString(36)+rid();
  const doc={zeev:f.zeev,solicitadoEm:f.solicitadoEm,loja:+f.loja,motivo:f.motivo,justificativa:f.justificativa,inicioPrev:f.inicioPrev,fimPrev:f.fimPrev,plantao:f.plantao,
    resp:p?{contatoId:f.respId,nome:p.nome,tel:p.telefone||'',cargo:posAtual(p)?.cargo||''}:{nome:f.respNome,tel:f.respTel},modalidade:modalidadePr(f),criadoEm:agora,criadoPor:MEU_ID,hist:[{em:agora,por:MEU_ID,txt:`Solicitação registrada (${modalidadePr(f)==='emergencial'?'emergencial':'programado'}).`}]};
  if(await salvarPr(id,doc,'Solicitação registrada.')){S.pn=null;location.hash='#preservacao-lista';setTimeout(()=>abrirPr(id),80);}}

/* --- detalhe com as etapas --- */
function etapaPr(n,tit,feito,corpo,form,quando){const ed=EDITOR&&!!DB,aberto=S.pEtapa!=null&&String(S.pEtapa)===String(n);
  return `<section class="bloco etapa-pr ${feito?'feita':''}"><header class="ep-h"><span class="ep-n">${n}</span><div><h3>${tit}</h3>${quando?`<p>${quando}</p>`:''}</div>${ed&&form&&!aberto?`<button type="button" class="btn peq" data-pe="${n}">${feito?'Editar':'Preencher'}</button>`:''}</header>
  ${aberto&&form?`<form data-form="pretapa" data-etapa="${n}" novalidate><div class="grade">${form}</div><div class="linha-acoes" style="padding:0 16px 14px"><span class="msg erro" data-pemsg style="color:var(--bad);font-size:13px;margin-right:auto"></span><button type="button" class="btn" data-pe="">Cancelar</button><button class="btn pri" type="submit">Salvar etapa</button></div></form>`:corpo?`<div class="ep-c">${corpo}</div>`:''}</section>`;}
const lin=(t,v)=>`<div><small>${t}</small>${v}</div>`;
function abrirPr(id){const r0=PRES[id];if(!r0)return;if(S.pAtual!==id)S.pEtapa=null;S.pAtual=id;const r={...r0,id},s=sitPr(r),m=modalidadePr(r),a=r.analise||{},p=r.prestadora||{},e=r.execucao||{},f=r.faturamento||{},c=r.cancelamento,al=alertasPr(r),mt=multaPr(r);
  const aut=a.decisao==='autorizada',dt=(n,v,t)=>`<label class="campo">${t}<input type="datetime-local" name="${n}" value="${esc(v||'')}"></label>`;
  const e1=`<div class="resumo">${lin('Chamado no Zeev',esc(r.zeev||'sem nº'))}${lin('Aberto em',fDHl(r.solicitadoEm))}${lin('Início previsto',fDHl(r.inicioPrev))}${lin('Término previsto',fDHl(r.fimPrev))}${lin('Plantão',r.plantao==='na'?'Não se aplica':`${esc(r.plantao)} horas`)}${lin('Motivo',esc(MOTIVOS_PR[r.motivo]||''))}${lin('Responsável na loja',`${esc(r.resp?.nome||'')}${r.resp?.tel?`<br>${telLinks(r.resp.tel)}`:''}`)}${lin('Endereço',esc(ENDERECOS[r.loja]||'—'))}</div><p style="margin:10px 0 0;font-size:14px">${esc(r.justificativa||'')}</p>`;
  const f1=`<label class="campo">Nº do chamado no Zeev<input name="zeev" maxlength="30" value="${esc(r.zeev||'')}"></label>${dt('solicitadoEm',r.solicitadoEm,'Chamado aberto em')}<label class="campo">Motivo<select name="motivo">${Object.entries(MOTIVOS_PR).map(([k,t])=>opt(k,t,r.motivo)).join('')}</select></label>
    <label class="campo full">Justificativa<textarea name="justificativa" maxlength="800">${esc(r.justificativa||'')}</textarea></label>${dt('inicioPrev',r.inicioPrev,'Início previsto')}${dt('fimPrev',r.fimPrev,'Término previsto')}
    <label class="campo">Plantão<select name="plantao">${opt('8','8 horas',r.plantao)}${opt('12','12 horas',r.plantao)}${opt('na','Não se aplica',r.plantao)}</select></label>`;
  const comp=(a.complementos||[]).map(x=>`<li>${esc(x.txt)}<small>Pedido em ${fDHl(x.em)}${x.respEm?`, recebido em ${fDHl(x.respEm)}`:', aguardando a loja'}</small></li>`).join('');
  const e2=a.decisao?`<div class="resumo">${lin('Decisão',a.decisao==='autorizada'?'<span class="tag ok">Autorizada</span>':'<span class="tag c">Recusada</span>')}${lin('Decidido em',fDHl(a.decididoEm))}${lin('Tempo de análise',hTxt(horasEntre(r.solicitadoEm,a.decididoEm)))}</div>${a.motivoRecusa?`<p style="margin:8px 0 0;font-size:14px">Motivo: ${esc(a.motivoRecusa)}</p>`:''}${comp?`<ol class="hist" style="padding:10px 0 0">${comp}</ol>`:''}`
    :`<p class="sub" style="margin:0">${a.aguardando?'Aguardando a loja complementar as informações.':'Aguardando a análise da Prevenção e Perdas.'}</p>${comp?`<ol class="hist" style="padding:10px 0 0">${comp}</ol>`:''}`;
  const f2=`<div class="campo full"><span>As informações são suficientes?</span>${snOp('suficiente',a.decisao?'s':a.aguardando?'n':'','')}</div>
    <label class="campo full so-comp">O que falta (vai para o histórico)<input name="complemento" maxlength="300" placeholder="Ex.: horário de término e contato do responsável"></label>
    ${a.aguardando?'<label class="chk full"><input type="checkbox" name="compRecebido" value="s"> A loja enviou o complemento</label>':''}
    <div class="campo full so-dec"><span>Decisão</span><span class="op"><label><input type="radio" name="decisao" value="autorizada"${a.decisao==='autorizada'?' checked':''}><span>Autorizar</span></label><label><input type="radio" name="decisao" value="recusada"${a.decisao==='recusada'?' checked':''}><span>Recusar</span></label></span></div>
    <div class="so-dec" style="display:contents">${dt('decididoEm',a.decididoEm||agoraLocal(),'Decidido em')}<label class="campo" style="grid-column:span 2">Motivo da recusa<input name="motivoRecusa" maxlength="300" value="${esc(a.motivoRecusa||'')}" placeholder="Só se recusar"></label></div>`;
  const prests=[...new Set(presList().map(x=>x.prestadora?.nome).filter(Boolean))];
  const e3=p.enviadoEm?`<div class="resumo">${lin('Prestadora',esc(p.nome||''))}${lin('Pedido enviado em',fDHl(p.enviadoEm))}</div>`:'';
  const f3=`<label class="campo">Prestadora<input name="nome" list="prestList" maxlength="80" value="${esc(p.nome||'')}"><datalist id="prestList">${prests.map(x=>`<option value="${esc(x)}">`).join('')}</datalist></label>${dt('enviadoEm',p.enviadoEm||agoraLocal(),'Pedido enviado em')}`;
  const e4=p.confirmadoEm?`<div class="resumo">${lin('Confirmado em',fDHl(p.confirmadoEm))}${lin('Profissional disponível',p.disponivel==='n'?'<span class="tag c">Não</span>':'Sim')}${lin('Início',fDHl(p.inicio))}${lin('Término',fDHl(p.fim))}${lin('Duração',hTxt(+p.horas||horasEntre(p.inicio,p.fim)))}${lin('Valor',p.valor?moedaBR(p.valor):'—')}</div>`:'';
  const f4=`${dt('confirmadoEm',p.confirmadoEm||agoraLocal(),'Prestadora confirmou em')}<div class="campo"><span>Profissional disponível</span>${snOp('disponivel',p.disponivel||'s','')}</div>${dt('inicio',p.inicio||r.inicioPrev,'Início confirmado')}${dt('fim',p.fim||r.fimPrev,'Término confirmado')}
    <label class="campo">Duração do plantão (h)<input type="number" name="horas" min="0" step="0.5" value="${esc(p.horas||(r.plantao!=='na'?r.plantao:''))}"></label><label class="campo">Valor do serviço (R$)<input type="number" name="valor" min="0" step="0.01" value="${esc(p.valor||'')}"></label>`;
  const mud=(r.mudancas||[]).map(x=>`<tr><td>${x.tipo==='prorrogacao'?'Prorrogação':'Alteração'}</td><td>${fDHl(x.pedidoEm)}</td><td style="white-space:normal">${esc(x.descricao||'')}</td><td class="n">${x.horasAdic?hTxt(+x.horasAdic):'—'}</td><td class="n">${x.valorAdic?moedaBR(x.valorAdic):'—'}</td><td>${x.autorizado==='s'?'<span class="tag ok">autorizada</span>':'<span class="tag c">sem autorização</span>'} ${x.confirmado==='s'?'<span class="tag">prestadora confirmou</span>':'<span class="tag a">sem confirmação</span>'}</td></tr>`).join('');
  const eM=mud?`<div class="tw" style="border:0"><table><thead><tr><th>Tipo</th><th>Pedido em</th><th>O que muda</th><th class="n">Horas</th><th class="n">Valor</th><th>Situação</th></tr></thead><tbody>${mud}</tbody></table></div>`:'<p class="sub" style="margin:0">Nenhuma alteração ou prorrogação.</p>';
  const fM=`<div class="campo"><span>Tipo</span><span class="op"><label><input type="radio" name="tipo" value="prorrogacao" checked><span>Prorrogação</span></label><label><input type="radio" name="tipo" value="alteracao"><span>Alteração de horário ou duração</span></label></span></div>${dt('pedidoEm',agoraLocal(),'Pedido em')}
    <label class="campo full">O que muda<input name="descricao" maxlength="300" placeholder="Ex.: estender até 08:00 do dia seguinte"></label><label class="campo">Horas adicionais<input type="number" name="horasAdic" step="0.5" value=""></label><label class="campo">Valor adicional (R$)<input type="number" name="valorAdic" min="0" step="0.01"></label>
    <div class="campo"><span>Autorizada pela Prevenção</span>${snOp('autorizado','s','')}</div><div class="campo"><span>Prestadora confirmou</span>${snOp('confirmado','s','')}</div>`;
  const eC=c?`<div class="resumo">${lin('Prestadora recebeu em',fDHl(c.comunicadoEm))}${lin('Antecedência',hTxt(mt.ant))}${lin('Regra',`${mt.lim} h (${m==='emergencial'?'emergencial':'programado'})`)}${lin('Multa',mt.isento?'Isento: falha da prestadora':mt.pct?`<b style="color:var(--bad)">30%, ${moedaBR(mt.valor)}</b>`:'Sem multa')}</div>${c.motivo?`<p style="margin:8px 0 0;font-size:14px">${esc(c.motivo)}</p>`:''}`:'<p class="sub" style="margin:0">Sem cancelamento.</p>';
  const fC=`${dt('comunicadoEm',c?.comunicadoEm||agoraLocal(),'Prestadora recebeu o cancelamento em')}<div class="campo"><span>Cancelamento por falha da prestadora</span>${snOp('falhaPrestadora',c?.falhaPrestadora||'n','')}</div><label class="campo full">Motivo<input name="motivo" maxlength="300" value="${esc(c?.motivo||'')}"></label>${c?'<label class="chk full"><input type="checkbox" name="desfazer" value="s"> Desfazer o cancelamento</label>':''}`;
  const hx=horasEntre(e.inicioReal,e.fimReal);
  const e5=e.inicioReal?`<div class="resumo">${lin('Início',fDHl(e.inicioReal))}${lin('Término',e.fimReal?fDHl(e.fimReal):'em andamento')}${lin('Executado',hTxt(hx))}${lin('Agente',esc(e.agente||'—'))}${lin('Representante da empresa',e.representante==='n'?(e.grNome&&e.grEm?`Não, autorizado por ${esc(e.grNome)} (GR) em ${fDHl(e.grEm)}`:'<b style="color:var(--bad)">Não, sem autorização do GR</b>'):'Sim')}${lin('Registro confirmado pela loja',e.registroConfirmado==='s'?'Sim':'Não')}${lin('Falha da prestadora',e.prestFalha?`${esc(FALHA_PR[e.prestFalha])}${e.atrasoMin?`, ${e.atrasoMin} min`:''}`:'Nenhuma')}</div>${e.ocorrencias?`<p style="margin:8px 0 0;font-size:14px">Ocorrências: ${esc(e.ocorrencias)}</p>`:''}`:'';
  const f5=`${dt('inicioReal',e.inicioReal||p.inicio||r.inicioPrev,'Início real')}${dt('fimReal',e.fimReal||'','Término real')}<label class="campo">Agente de preservação<input name="agente" maxlength="100" value="${esc(e.agente||'')}"></label>
    <div class="campo"><span>Representante da empresa na loja o plantão todo</span>${snOp('representante',e.representante||'s','')}</div><div class="campo"><span>Início e término confirmados pela loja</span>${snOp('registroConfirmado',e.registroConfirmado||'','')}</div>
    <div class="so-gr" style="display:contents"><label class="campo">Gerente Regional que autorizou<input name="grNome" maxlength="100" value="${esc(e.grNome||'')}" placeholder="Em branco se não houve autorização"></label>${dt('grEm',e.grEm,'Autorização do GR em')}</div>
    <label class="campo">Falha da prestadora<select name="prestFalha">${opt('','Nenhuma',e.prestFalha||'')}${Object.entries(FALHA_PR).map(([k,t])=>opt(k,t,e.prestFalha)).join('')}</select></label><label class="campo">Atraso (min)<input type="number" name="atrasoMin" min="0" value="${esc(e.atrasoMin||'')}"></label><div class="campo"><span>Houve contingência</span>${snOp('contingencia',e.contingencia||'','')}</div>
    <label class="campo full">Ocorrências durante o plantão<textarea name="ocorrencias" maxlength="800">${esc(e.ocorrencias||'')}</textarea></label>`;
  const prev=valorContratado(r)+mt.valor;
  const e6=f.validadoEm?`<div class="resumo">${lin('Previsto',moedaBR(prev))}${lin('Faturado',moedaBR(+f.valorFaturado||0))}${lin('Multa faturada',+f.multaFaturada?moedaBR(f.multaFaturada):'—')}${lin('Validado em',fDHl(f.validadoEm))}</div>${f.obs?`<p style="margin:8px 0 0;font-size:14px">${esc(f.obs)}</p>`:''}`:`<p class="sub" style="margin:0">Previsto para conferência: ${moedaBR(prev)}${mt.valor?` (inclui multa de ${moedaBR(mt.valor)})`:''}.</p>`;
  const f6=`<label class="campo">Valor faturado do serviço (R$)<input type="number" name="valorFaturado" min="0" step="0.01" value="${esc(f.valorFaturado??(c?'':valorContratado(r)||''))}"></label><label class="campo">Multa faturada (R$)<input type="number" name="multaFaturada" min="0" step="0.01" value="${esc(f.multaFaturada??(mt.valor?mt.valor.toFixed(2):''))}"></label>${dt('validadoEm',f.validadoEm||agoraLocal(),'Validado em')}<label class="campo full">Observação da conferência<input name="obs" maxlength="300" value="${esc(f.obs||'')}"></label>`;
  const recusada=s==='recusada',cancel=!!c;
  const blocos=[etapaPr(1,'Solicitação da loja (Zeev)',true,e1,f1,`Registrada em ${fDH(r.criadoEm)}`),etapaPr(2,'Análise da Prevenção e Perdas',!!a.decisao,e2,f2)];
  if(aut){blocos.push(etapaPr(3,'Encaminhamento à prestadora',!!p.enviadoEm,e3,f3));
    if(p.enviadoEm)blocos.push(etapaPr(4,'Confirmação da prestadora',!!p.confirmadoEm,e4,f4,'Contratação efetivada só com a autorização e a confirmação de disponibilidade'));
    blocos.push(etapaPr('M','Alterações e prorrogações (item 6.5)',!!mud,eM,fM));blocos.push(etapaPr('C','Cancelamento (item 6.6)',cancel,eC,fC));
    if(p.confirmadoEm&&!cancel)blocos.push(etapaPr(5,'Execução do plantão',!!e.fimReal,e5,f5));
    if(e.fimReal||cancel)blocos.push(etapaPr(6,'Validação e faturamento',!!f.validadoEm,e6,f6));}
  const hist=(r.hist||[]).slice().reverse();
  $('#dlg4').innerHTML=`<div class="dl-top"><div><h3 id="dlg4Tit">${esc(lojaDe(r.loja)?.nome||'')}: Zeev ${esc(r.zeev||'sem nº')}</h3><p><span class="tag ${SIT_TAG[s]}">${esc(SIT_PR[s])}</span> ${m?`<span class="tag ${m==='emergencial'?'c':'i'}">${m==='emergencial'?'Emergencial':'Programado'}</span>`:''} Início previsto ${fDHl(r.inicioPrev)}</p></div><button type="button" class="fechar" data-pfechar>Fechar</button></div>
  <div class="dl-body">${al.length?`<div class="pr-al">${al.map(x=>`<p class="${x[0]}"><span class="luz ${x[0]==='i'?'i':x[0]}" style="width:9px;height:9px"></span> ${esc(x[1])}</p>`).join('')}</div>`:''}
  ${blocos.join('')}${recusada?'<p class="sub" style="margin:0">Solicitação recusada: o fluxo termina aqui.</p>':''}
  ${hist.length?`<details class="bloco" style="padding:0"><summary style="padding:12px 16px;cursor:pointer;font-weight:700">Histórico</summary><ol class="hist">${hist.map(h=>`<li>${esc(h.txt)}<small>${fDH(h.em)}${h.por?`, <span data-uid="${esc(h.por)}">${esc(NOMES[h.por]||'')}</span>`:''}</small></li>`).join('')}</ol></details>`:''}</div>`;
  if(!$('#dlg4').open)$('#dlg4').showModal();const sc=$('#dlg4 form[data-form="pretapa"]');if(sc)sc.scrollIntoView({block:'nearest'});ajustaFormPr();nomes(hist.map(h=>h.por).filter(Boolean));}
function ajustaFormPr(){const f=$('#dlg4 form[data-form="pretapa"]');if(!f)return;const v=n=>f.querySelector(`input[name="${n}"]:checked`)?.value||'';
  f.querySelectorAll('.so-comp').forEach(x=>x.style.display=v('suficiente')==='n'?'':'none');f.querySelectorAll('.so-dec').forEach(x=>x.style.display=v('suficiente')==='s'?'':'none');
  f.querySelectorAll('.so-gr').forEach(x=>x.style.display=v('representante')==='n'?'contents':'none');}
async function salvarEtapaPr(form){const id=S.pAtual,r=JSON.parse(JSON.stringify(PRES[id]||{})),n=form.dataset.etapa,fd=new FormData(form),g=k=>String(fd.get(k)??'').trim(),msg=form.querySelector('[data-pemsg]');msg.textContent='';
  const agora=new Date().toISOString();let txt='';const erro=t=>{msg.textContent=t;return false;};
  if(n==='1'){if(!g('zeev'))return erro('Informe o nº do chamado.');if(!g('inicioPrev')||!g('fimPrev')||g('fimPrev')<=g('inicioPrev'))return erro('Confira o início e o término previstos.');
    Object.assign(r,{zeev:g('zeev'),solicitadoEm:g('solicitadoEm'),motivo:g('motivo'),justificativa:g('justificativa'),inicioPrev:g('inicioPrev'),fimPrev:g('fimPrev'),plantao:g('plantao')});r.modalidade=modalidadePr(r);txt='Solicitação corrigida.';}
  if(n==='2'){const a=r.analise=r.analise||{};a.complementos=a.complementos||[];const suf=g('suficiente');
    if(fd.get('compRecebido')){const u=a.complementos.slice().reverse().find(x=>!x.respEm);if(u)u.respEm=agoraLocal();a.aguardando=false;txt='Complemento recebido da loja.';}
    if(suf==='n'){if(!g('complemento')&&!txt)return erro('Diga o que falta.');if(g('complemento')){a.complementos.push({em:agoraLocal(),txt:g('complemento')});a.aguardando=true;delete a.decisao;txt='Pedido de complemento à loja.';}}
    else if(suf==='s'){const d=g('decisao');if(!d)return erro('Escolha autorizar ou recusar.');if(d==='recusada'&&!g('motivoRecusa'))return erro('Informe o motivo da recusa.');
      Object.assign(a,{decisao:d,decididoEm:g('decididoEm'),motivoRecusa:d==='recusada'?g('motivoRecusa'):'',aguardando:false});txt=d==='autorizada'?'Solicitação autorizada.':`Solicitação recusada: ${g('motivoRecusa')}.`;}
    else if(!txt)return erro('Responda se as informações são suficientes.');}
  if(n==='3'){if(!g('nome'))return erro('Informe a prestadora.');r.prestadora={...(r.prestadora||{}),nome:g('nome'),enviadoEm:g('enviadoEm')};txt=`Pedido enviado à ${g('nome')}.`;}
  if(n==='4'){if(!g('confirmadoEm'))return erro('Informe quando a prestadora confirmou.');if(g('fim')&&g('inicio')&&g('fim')<=g('inicio'))return erro('Confira início e término.');
    r.prestadora={...(r.prestadora||{}),confirmadoEm:g('confirmadoEm'),disponivel:g('disponivel'),inicio:g('inicio'),fim:g('fim'),horas:+g('horas')||null,valor:+g('valor')||0};txt=g('disponivel')==='n'?'Prestadora sem profissional disponível.':`Contratação efetivada${+g('valor')?` (${moedaBR(+g('valor'))})`:''}.`;}
  if(n==='M'){if(!g('descricao'))return erro('Descreva o que muda.');(r.mudancas=r.mudancas||[]).push({tipo:g('tipo'),pedidoEm:g('pedidoEm'),descricao:g('descricao'),horasAdic:+g('horasAdic')||0,valorAdic:+g('valorAdic')||0,autorizado:g('autorizado'),confirmado:g('confirmado')});
    txt=`${g('tipo')==='prorrogacao'?'Prorrogação':'Alteração'} registrada${g('autorizado')==='s'?', autorizada':', sem autorização'}.`;}
  if(n==='C'){if(fd.get('desfazer')){delete r.cancelamento;txt='Cancelamento desfeito.';}else{if(!g('comunicadoEm'))return erro('Informe quando a prestadora recebeu o cancelamento.');
    r.cancelamento={comunicadoEm:g('comunicadoEm'),falhaPrestadora:g('falhaPrestadora'),motivo:g('motivo')};const mt=multaPr(r);txt=`Cancelamento registrado${mt.pct?`, multa de 30% (${moedaBR(mt.valor)})`:mt.isento?', sem multa por falha da prestadora':', dentro do prazo'}.`;}}
  if(n==='5'){if(!g('inicioReal'))return erro('Informe o início real.');if(g('fimReal')&&g('fimReal')<=g('inicioReal'))return erro('O término precisa ser depois do início.');
    r.execucao={inicioReal:g('inicioReal'),fimReal:g('fimReal'),agente:g('agente'),representante:g('representante'),registroConfirmado:g('registroConfirmado'),grNome:g('representante')==='n'?g('grNome'):'',grEm:g('representante')==='n'?g('grEm'):'',prestFalha:g('prestFalha'),atrasoMin:+g('atrasoMin')||0,contingencia:g('contingencia'),ocorrencias:g('ocorrencias')};
    txt=g('fimReal')?`Plantão executado (${hTxt(horasEntre(g('inicioReal'),g('fimReal')))}).`:'Plantão iniciado.';}
  if(n==='6'){if(!g('validadoEm'))return erro('Informe a data da validação.');r.faturamento={valorFaturado:+g('valorFaturado')||0,multaFaturada:+g('multaFaturada')||0,validadoEm:g('validadoEm'),obs:g('obs')};txt=`Faturamento validado: ${moedaBR((+g('valorFaturado')||0)+(+g('multaFaturada')||0))}.`;}
  r.hist=[...(r.hist||[]),{em:agora,por:MEU_ID,txt}].slice(-80);r.atualizadoEm=agora;r.atualizadoPor=MEU_ID;
  if(await salvarPr(id,r,'Etapa salva.')){S.pEtapa=null;abrirPr(id);render();}}
$('#dlg4').addEventListener('click',e=>{if(e.target.closest('[data-pfechar]')){$('#dlg4').close();return;}const b=e.target.closest('[data-pe]');if(b&&S.pAtual){S.pEtapa=b.dataset.pe||null;abrirPr(S.pAtual);}});
$('#dlg4').addEventListener('change',e=>{if(e.target.type==='radio')ajustaFormPr();});
$('#dlg4').addEventListener('submit',e=>{const f=e.target;if(f.dataset.form!=='pretapa')return;e.preventDefault();e.stopPropagation();salvarEtapaPr(f);});
$('#dlg4').addEventListener('close',()=>{S.pEtapa=null;});

/* ===== Radar das filiais: cruzamento dos indicadores ===== */
S.rsort=null;S.rx='dispFora';S.ry='prEm';
const IND=[
 {k:'boAb',g:'B.O. online',n:'B.O. em aberto'},{k:'boCr',g:'B.O. online',n:'B.O. fora do prazo'},
 {k:'disp',g:'Alarmes',n:'Disparos'},{k:'dispFora',g:'Alarmes',n:'Disparos fora do horário'},{k:'semRest',g:'Alarmes',n:'Disparos sem restauração'},{k:'com',g:'Alarmes',n:'Falhas de comunicação'},
 {k:'pend',g:'Patrimônio',n:'Pendências do patrimônio'},
 {k:'procNC',g:'Registros',n:'Processos não cumpridos'},{k:'furtos',g:'Registros',n:'Furtos evitados',pos:true},{k:'chAb',g:'Registros',n:'Chamados de manutenção abertos'},
 {k:'prN',g:'Preservação',n:'Solicitações de preservação'},{k:'prEm',g:'Preservação',n:'Preservações emergenciais'},{k:'prCusto',g:'Preservação',n:'Custo de preservação',fmt:'moeda'},{k:'prNC',g:'Preservação',n:'Plantões sem representante e sem GR'},
 {k:'gerDias',g:'Gestores',n:'Gerente na loja há',fmt:'tempo',info:true}];
const PRESETS=[
 {x:'dispFora',y:'prEm',t:'Alarme fora do horário × preservação emergencial',d:'Loja com alarme instável fora do expediente pede mais preservação de última hora?'},
 {x:'semRest',y:'chAb',t:'Disparo sem restauração × chamado de manutenção',d:'Onde a zona não restaura, já existe chamado de manutenção aberto?'},
 {x:'procNC',y:'furtos',t:'Processo não cumprido × furto evitado',d:'Onde o processo falha e onde a equipe consegue evitar o furto.'},
 {x:'gerDias',y:'procNC',t:'Tempo do gerente × processo não cumprido',d:'Gestão recente coincide com mais desconformidade nos processos?'},
 {x:'pend',y:'boAb',t:'Pendência do patrimônio × B.O. em aberto',d:'Câmera ou zona com chamado aberto onde há furto em tratativa.'}];
function indicadoresLoja(){const L=lista(),V={};for(const l of LOJAS)V[l.num]={};const set=(l,k,v)=>{if(V[l])V[l][k]=(V[l][k]||0)+v;};
  for(const s of L){if(aberta(s))set(s.loja,'boAb',1);if(aberta(s)&&situacao(s).sev==='c')set(s.loja,'boCr',1);}
  for(const r of ALR){if(!(+r.loja>0)||r.cat==='restauracao')continue;if(r.cat==='disparo'){set(r.loja,'disp',1);if(r.fora)set(r.loja,'dispFora',1);}if(r.cat==='comunicacao')set(r.loja,'com',1);}
  for(const p of PARES)if(p.seg==null&&p.k[0]==='L')set(+p.k.slice(1),'semRest',1);
  for(const l of LOJAS){const q=pendPat(l.num);if(q)set(l.num,'pend',q);}
  for(const r of Object.values(REG)){if(r.status==='cancelado')continue;if(r.tipo==='processo'&&r.resultado==='nao_conforme')set(r.loja,'procNC',1);if(r.tipo==='furto')set(r.loja,'furtos',1);if(r.status==='aberto')set(r.loja,'chAb',1);}
  for(const r of Object.values(PRES)){if(sitPr(r)==='recusada')continue;set(r.loja,'prN',1);if(modalidadePr(r)==='emergencial')set(r.loja,'prEm',1);set(r.loja,'prCusto',custoPr(r));if(r.execucao?.inicioReal&&r.execucao.representante==='n'&&!(r.execucao.grNome&&r.execucao.grEm))set(r.loja,'prNC',1);}
  for(const p of ativos()){const a=posAtual(p);if(a.cargo!=='Gerente')continue;const t=tempoLoja(p);if(t!=null&&V[a.loja])V[a.loja].gerDias=Math.max(V[a.loja].gerDias||0,t);}
  return V;}
const fmtInd=(i,v)=>v==null||v===0&&i.info?'—':i.fmt==='moeda'?(v?moedaBR(v):'—'):i.fmt==='tempo'?idadeTxt(v):(v||'—');
function vRadar(){const V=indicadoresLoja(),heat=IND.filter(i=>!i.info),mx={};for(const i of IND)mx[i.k]=Math.max(0,...LOJAS.map(l=>V[l.num][i.k]||0));
  const top3={};for(const i of heat.filter(i=>!i.pos)){const vs=LOJAS.map(l=>V[l.num][i.k]||0).filter(v=>v>0).sort((a,b)=>b-a),cut=vs[Math.min(2,vs.length-1)];for(const l of LOJAS){const v=V[l.num][i.k]||0;if(v>0&&v>=cut)(top3[l.num]=top3[l.num]||[]).push(i.n);}}
  const rows=LOJAS.slice();const sk=S.rsort;
  rows.sort((a,b)=>sk?((V[b.num][sk]||0)-(V[a.num][sk]||0)):((top3[b.num]||[]).length-(top3[a.num]||[]).length||a.nome.localeCompare(b.nome)));
  const grupos=[...new Set(IND.map(i=>i.g))];
  const cel=(i,v)=>{if(i.info)return `<td class="n">${fmtInd(i,v)}</td>`;const r=mx[i.k]?(v||0)/mx[i.k]:0;return `<td class="n hm${i.pos?' pos':''}" style="--h:${(r*100).toFixed(0)}%"${v?` title="${esc(i.n)}: ${esc(String(fmtInd(i,v)))}"`:''}>${fmtInd(i,v)}</td>`;};
  return `<h2 class="tit">Radar das filiais</h2><p class="sub">Todos os indicadores do VIGIA por loja, num mapa de calor: quanto mais forte a cor, mais perto a loja está do maior valor da rede naquele indicador. Abaixo, cruze dois indicadores para ver se andam juntos.</p>
  <div class="tw"><table class="radar-t"><thead><tr><th rowspan="2">Filial</th><th rowspan="2" class="n"><button class="th-b${!sk?' on':''}" data-a="rsort" data-v="">No topo 3</button></th>${grupos.map(g=>`<th colspan="${IND.filter(i=>i.g===g).length}" class="c gr">${esc(g)}</th>`).join('')}</tr>
  <tr>${IND.map(i=>`<th class="n">${i.info?esc(i.n):`<button class="th-b${sk===i.k?' on':''}" data-a="rsort" data-v="${i.k}" title="Ordenar por ${esc(i.n)}">${esc(i.n)}</button>`}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(l=>{const t=top3[l.num]||[];return `<tr><td><b>${esc(l.nome)}</b> <small style="color:var(--muted)">${l.num}</small></td><td class="n">${t.length?`<span class="tag ${t.length>=3?'c':'a'}" title="${esc(t.join(', '))}">${t.length}</span>`:'—'}</td>${IND.map(i=>cel(i,V[l.num][i.k])).join('')}</tr>`;}).join('')}</tbody></table></div>
  <div class="legenda"><span>No topo 3: em quantos indicadores de risco a loja está entre as três maiores da rede. Furtos evitados aparecem em verde e não contam como risco.</span><span>Alarmes: período dos relatórios incluídos${ALR.length?` (${periodoAlr()})`:''}. Os demais módulos: tudo o que está registrado; preservação recusada fica fora.</span></div>
  ${vCruzamento(V)}`;}
function vCruzamento(V){const ix=IND.find(i=>i.k===S.rx)||IND[0],iy=IND.find(i=>i.k===S.ry)||IND[1],sel=(nome,c)=>`<select data-rx="${nome}">${IND.map(i=>opt(i.k,`${i.g}: ${i.n}`,c)).join('')}</select>`;
  const pts=LOJAS.map(l=>({l,x:V[l.num][ix.k]||0,y:V[l.num][iy.k]||0})),comDado=pts.filter(p=>p.x||p.y);
  const med=a=>{const s=a.filter(v=>v>0);return s.length?mediana(s):0;},mxx=med(pts.map(p=>p.x)),myy=med(pts.map(p=>p.y));
  const ambos=pts.filter(p=>p.x>=mxx&&p.y>=myy&&p.x>0&&p.y>0).sort((a,b)=>(b.x/(Math.max(1,...pts.map(q=>q.x))))+(b.y/(Math.max(1,...pts.map(q=>q.y))))-(a.x/(Math.max(1,...pts.map(q=>q.x))))-(a.y/(Math.max(1,...pts.map(q=>q.y)))));
  const W=640,H=340,pl=48,pr=16,pt=16,pb=40,X=Math.max(1,...pts.map(p=>p.x)),Y=Math.max(1,...pts.map(p=>p.y));
  const sx=v=>pl+Math.sqrt(Math.max(0,v)/X)*(W-pl-pr),sy=v=>H-pb-Math.sqrt(Math.max(0,v)/Y)*(H-pt-pb),fx=v=>ix.fmt==='moeda'?moedaBR(v):ix.fmt==='tempo'?idadeTxt(v):String(Math.round(v)),fy=v=>iy.fmt==='moeda'?moedaBR(v):iy.fmt==='tempo'?idadeTxt(v):String(Math.round(v));
  const pre=PRESETS.find(p=>p.x===ix.k&&p.y===iy.k);
  const svg=`<svg viewBox="0 0 ${W} ${H}" class="cz" role="img" aria-label="Cruzamento de ${esc(ix.n)} e ${esc(iy.n)} por loja">
   <rect x="${sx(mxx)}" y="${pt}" width="${W-pr-sx(mxx)}" height="${sy(myy)-pt}" class="cz-q"/>
   <line x1="${pl}" y1="${H-pb}" x2="${W-pr}" y2="${H-pb}" class="cz-ax"/><line x1="${pl}" y1="${pt}" x2="${pl}" y2="${H-pb}" class="cz-ax"/>
   <line x1="${sx(mxx)}" y1="${pt}" x2="${sx(mxx)}" y2="${H-pb}" class="cz-md"/><line x1="${pl}" y1="${sy(myy)}" x2="${W-pr}" y2="${sy(myy)}" class="cz-md"/>
   <text x="${W-pr}" y="${pt+14}" text-anchor="end" class="cz-tq">alto nos dois</text>
   <text x="${pl}" y="${H-pb+16}" class="cz-t">0</text><text x="${W-pr}" y="${H-pb+16}" text-anchor="end" class="cz-t">${esc(fx(X))}</text><text x="${pl-6}" y="${pt+4}" text-anchor="end" class="cz-t">${esc(fy(Y))}</text>
   <text x="${(W+pl)/2}" y="${H-6}" text-anchor="middle" class="cz-l">${esc(ix.n)}</text><text x="12" y="${(H-pb+pt)/2}" text-anchor="middle" class="cz-l" transform="rotate(-90 12 ${(H-pb+pt)/2})">${esc(iy.n)}</text>
   ${pts.map(p=>{const on=ambos.includes(p);return `<g class="cz-p${on?' on':''}"><title>${esc(p.l.nome)}: ${esc(ix.n)} ${esc(fx(p.x))}, ${esc(iy.n)} ${esc(fy(p.y))}</title><circle cx="${sx(p.x).toFixed(1)}" cy="${sy(p.y).toFixed(1)}" r="11"/><text x="${sx(p.x).toFixed(1)}" y="${(sy(p.y)+3.5).toFixed(1)}" text-anchor="middle">${p.l.num}</text></g>`;}).join('')}</svg>`;
  return `<h3 style="font-size:16px;margin:22px 0 4px">Cruzamento de indicadores</h3><p class="sub">Cada ponto é uma loja. As linhas tracejadas marcam a mediana das lojas que têm o indicador; o canto de cima à direita reúne as lojas na mediana ou acima dela nos dois. Os eixos usam escala de raiz quadrada, para que valores pequenos não fiquem colados no zero.</p>
  <div class="cz-pre">${PRESETS.map(p=>`<button class="btn peq${p.x===ix.k&&p.y===iy.k?' pri':''}" data-a="rpre" data-v="${p.x}|${p.y}">${esc(p.t)}</button>`).join('')}</div>
  <div class="filtros"><label>Eixo horizontal${sel('x',ix.k)}</label><label>Eixo vertical${sel('y',iy.k)}</label></div>
  <div class="cz-wrap"><section class="bloco" style="padding:8px">${comDado.length?svg:'<p class="sub" style="padding:12px;margin:0">Nenhuma loja tem dados nestes dois indicadores ainda.</p>'}</section>
  <section class="bloco"><header><h3>Alto nos dois <span class="tag ${ambos.length?'a':''}">${ambos.length}</span></h3>${pre?`<p>${esc(pre.d)}</p>`:''}</header>${ambos.length?`<div class="tw" style="border:0;border-radius:0"><table><thead><tr><th>Filial</th><th class="n">${esc(ix.n)}</th><th class="n">${esc(iy.n)}</th></tr></thead><tbody>${ambos.map(p=>`<tr><td><b>${esc(p.l.nome)}</b></td><td class="n">${esc(fx(p.x))}</td><td class="n">${esc(fy(p.y))}</td></tr>`).join('')}</tbody></table></div>`:'<p class="sub" style="padding:12px 16px;margin:0">Nenhuma loja alta nos dois indicadores.</p>'}
  <p class="sub" style="padding:0 16px 12px;margin:0">${comDado.length} de ${LOJAS.length} lojas com dados. Coincidir não prova causa: é um ponto de partida para investigar.</p></section></div>`;}

/* ===== Perfis de acesso ===== */
function vAcessos(){const ids=Object.keys(PERFIS);
  return `<h2 class="tit">Perfis de acesso</h2><p class="sub">O dono do VIGIA é sempre Moderador. Quem não tem perfil atribuído entra como Lojas, ou como Sentinela se só puder visualizar o VIGIA.</p>
  <div class="kpis">${Object.keys(PERFIL_NOME).map(k=>`<div class="kpi"><b style="font-size:19px">${PERFIL_NOME[k]}</b><span>${esc(PERFIL_DESC[k])}</span></div>`).join('')}</div>
  <section class="bloco" data-keep><header><h3>Atribuir perfil</h3><p>Busque a pessoa pelo nome e escolha o perfil.</p></header><div style="padding:14px 16px;display:flex;flex-direction:column;gap:10px"><input id="pBusca" placeholder="Nome da pessoa" autocomplete="off" aria-label="Buscar pessoa"><div id="pRes"></div></div></section>
  <h3 style="font-size:15px;margin:18px 0 8px">Perfis atribuídos</h3>
  ${ids.length?`<div class="tw"><table><thead><tr><th>Pessoa</th><th>Perfil</th><th>Desde</th><th></th></tr></thead><tbody>${ids.map(id=>`<tr><td><span data-uid="${esc(id)}">${esc(NOMES[id]||'')}</span></td><td><select data-perfil="${esc(id)}" aria-label="Perfil">${Object.keys(PERFIL_NOME).map(k=>`<option value="${k}"${PERFIS[id].perfil===k?' selected':''}>${PERFIL_NOME[k]}</option>`).join('')}</select></td><td>${fDH(PERFIS[id].em)}</td><td class="n"><button class="btn lnk" data-a="p-rem" data-v="${esc(id)}">Remover</button></td></tr>`).join('')}</tbody></table></div>`:'<div class="vazio">Nenhum perfil atribuído ainda.</div>'}
  <p class="lgpd" style="margin-top:14px" id="nota-perfis">Modo local (teste neste navegador). Com o Firebase ligado, esta tela vira Usuários: cada pessoa solicita acesso com e-mail e senha e o Moderador aprova, define o papel e a filial.</p>
  <section class="bloco" style="margin-top:14px"><header><h3>Cópia de segurança dos dados</h3><p>Exporta ou restaura em um arquivo JSON tudo o que está no VIGIA, menos os dados pessoais dos solicitantes do B.O. online. Guarde o arquivo em local restrito: ele não deve ir para o GitHub.</p></header><div class="linha-acoes" style="padding:14px 16px"><button class="btn" data-a="bkp-exp">Exportar cópia (.json)</button><label class="btn" style="cursor:pointer">Restaurar cópia<input type="file" accept=".json,application/json" data-bkp hidden></label><span class="res ${BKP.cls||''}">${esc(BKP.txt||'')}</span></div></section>`;}
const COLS_BKP=['solicitacoes','monitoramento','perfis','alarmes','alarmes_manual','alarmes_zonas','config','patrimonio','registros','chamados','contatos','diretorio','preservacao'];const BKP={};
async function exportarBackup(){const out={sistema:'VIGIA',versao:1,geradoEm:new Date().toISOString(),docs:{}};
  for(const c of COLS_BKP){const s=await DB.collection(c).get();s.docs.forEach(d=>{if(d.exists)out.docs[c+'/'+d.id]=d.data();});}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(out)],{type:'application/json'}));a.download=`vigia-copia-${HOJE}.json`;document.body.appendChild(a);a.click();a.remove();return Object.keys(out.docs).length;}
async function restaurarBackup(file){const j=JSON.parse(await file.text());if(j.sistema!=='VIGIA'||!j.docs)throw new Error('formato');let n=0;
  for(const [p,d] of Object.entries(j.docs)){const i=p.lastIndexOf('/'),c=p.slice(0,i);if(!COLS_BKP.includes(c)||(c==='perfis'&&AUTHV()))continue;await DB.collection(c).doc(p.slice(i+1)).set(d);n++;}return n;}
async function buscarPessoas(q){const el=$('#pRes');if(!el||!USER||!USER.search)return;let hs=[];try{hs=await USER.search(q);}catch(e){}
  if(!$('#pRes'))return;
  el.innerHTML=hs.length?hs.map(h=>`<div class="linha-acoes" style="justify-content:space-between;border-top:1px solid var(--line);padding-top:8px"><span><b data-nome></b> ${PERFIS[h.id]?`<span class="tag">${esc(PERFIL_NOME[PERFIS[h.id].perfil]||'')}</span>`:''}</span><span class="linha-acoes"><select data-novo="${esc(h.id)}" aria-label="Perfil">${Object.keys(PERFIL_NOME).map(k=>`<option value="${k}"${k===(PERFIS[h.id]?.perfil||'lojas')?' selected':''}>${PERFIL_NOME[k]}</option>`).join('')}</select><button class="btn pri peq" data-a="p-add" data-v="${esc(h.id)}">Atribuir</button></span></div>`).join(''):'<p class="res">Ninguém encontrado com esse nome.</p>';
  el.querySelectorAll('[data-nome]').forEach((b,i)=>{b.textContent=hs[i].name||'Sem nome';if(hs[i].name)NOMES[hs[i].id]=hs[i].name;});}
async function setPerfil(id,p){try{await DB.collection('perfis').doc(id).set({perfil:p,em:new Date().toISOString(),por:MEU_ID});document.activeElement?.blur?.();toast(`Perfil ${PERFIL_NOME[p]} atribuído.`);}
  catch(e){toast(e?.code==='not_granted'?'Seu perfil não pode alterar perfis de acesso.':'Não foi possível salvar. Tente de novo.');}}

/* ===== Usuários (liberação de acesso, igual ao S.E.N.N.A.) e Acessos (contador de uso) ===== */
let USU={},USU_ST='carregando';S.uf='';S.tper='30';
const AUTHV=()=>!!(window.VIGIA_PERFIL&&!window.VIGIA_PERFIL.local);
const filialEu=()=>{const f=window.VIGIA_PERFIL?.filial;return Number.isInteger(+f)&&+f>0?+f:null;};
const PAP_DESC={lojas:'Lojas: faz o B.O. online (etapa 1) e consulta os cartões das lojas. Com filial, o B.O. já abre na loja dele e ele acompanha só os da própria filial; sem filial, só os que ele mesmo enviou.',sentinela:'Sentinela: vê todos os módulos sem alterar nada.',vigia:'Vigia: faz os registros e atualiza os dados de todos os módulos. Não vê Usuários nem Acessos.',moderador:'Moderador: faz tudo, libera acessos e vê o contador de Acessos.'};
const ST_USU={pendente:'warn',aprovado:'ok',bloqueado:'err'},ST_TAGU={pendente:'a',aprovado:'ok',bloqueado:'c'};
function vUsuarios(){const L=Object.entries(USU).map(([id,u])=>({...u,id})),pend=L.filter(u=>u.status==='pendente').length;
  const f=S.uf,V=L.filter(u=>!f||u.status===f).sort((a,b)=>(a.status==='pendente'?0:1)-(b.status==='pendente'?0:1)||String(b.criadoEm||'').localeCompare(String(a.criadoEm||'')));
  const op=(v,t,c)=>`<option value="${esc(v)}"${String(c)===String(v)?' selected':''}>${esc(t)}</option>`;
  return `<h2 class="tit">Usuários</h2><p class="sub">Quem pede acesso entra como <b>Lojas</b>, pendente, e só vê dados depois que o Moderador aprova. Bloquear corta o acesso na hora, mesmo com a página aberta. A senha é de cada pessoa: para trocar, ela usa "Esqueci a senha" na tela de entrada.</p>
  <div class="kpis">${Object.keys(PAP_DESC).map(k=>`<div class="kpi"><b style="font-size:19px">${PERFIL_NOME[k]}</b><span>${esc(PAP_DESC[k].replace(/^[^:]+: /,''))}</span></div>`).join('')}</div>
  <div class="filtros"><label>Mostrar<select data-uf>${op('','Todos',f)}${op('pendente','Pendentes',f)}${op('aprovado','Aprovados',f)}${op('bloqueado','Bloqueados',f)}</select></label>${pend?`<span class="tag a" style="align-self:center">${pend} aguardando liberação</span>`:''}</div>
  ${USU_ST!=='ok'?`<div class="vazio">${USU_ST==='erro'?'Não foi possível ler os usuários. Confira se as regras novas do firestore.rules foram publicadas.':'Lendo os usuários…'}</div>`:V.length?`<div class="tw"><table><thead><tr><th>Nome</th><th>E-mail</th><th>Pedido em</th><th>Situação</th><th>Papel</th><th>Filial</th><th>Ações</th></tr></thead><tbody>${V.map(u=>{const eu=u.id===MEU_ID,dis=eu?' disabled':'';
    return `<tr><td><b>${esc(u.nome||'—')}</b>${eu?' <small style="color:var(--muted)">(você)</small>':''}</td><td>${esc(u.email||'')}</td><td>${u.criadoEm?fDH(u.criadoEm):'—'}</td><td><span class="tag ${ST_TAGU[u.status]||''}">${esc(u.status||'pendente')}</span></td>
    <td><select data-upapel="${esc(u.id)}"${dis} aria-label="Papel de ${esc(u.nome||u.email)}">${Object.keys(PERFIL_NOME).map(k=>op(k,PERFIL_NOME[k],u.papel||'lojas')).join('')}</select></td>
    <td><select data-ufilial="${esc(u.id)}"${dis} aria-label="Filial de ${esc(u.nome||u.email)}">${op('','—',u.filial||'')}${LOJAS.slice().sort((a,b)=>a.num-b.num).map(l=>op(l.num,`${l.num} · ${l.nome}`,u.filial||'')).join('')}</select>${(u.papel||'lojas')==='lojas'&&u.status==='aprovado'&&!u.filial?' <span class="tag a">sem filial</span>':''}</td>
    <td style="white-space:nowrap">${eu?'<span style="color:var(--muted);font-size:13px">—</span>':u.status==='aprovado'?`<button class="btn peq perigo" data-a="ust" data-v="${esc(u.id)}|bloqueado">Bloquear</button>`:u.status==='bloqueado'?`<button class="btn peq" data-a="ust" data-v="${esc(u.id)}|aprovado">Desbloquear</button>`:`<button class="btn peq pri" data-a="ust" data-v="${esc(u.id)}|aprovado">Aprovar</button> <button class="btn peq perigo" data-a="ust" data-v="${esc(u.id)}|bloqueado">Recusar</button>`}</td></tr>`;}).join('')}</tbody></table></div>`:'<div class="vazio">Ninguém com esse filtro.</div>'}
  <p class="lgpd" style="margin-top:14px">O primeiro Moderador é liberado direto no Firebase (Firestore › usuarios › o seu documento: status aprovado e papel moderador). Daqui para frente, os acessos são liberados nesta tela.</p>
  ${vBackup()}`;}
async function salvarUsu(id,mud,ok){try{await DB.collection('usuarios').doc(id).update({...mud,atualizadoEm:new Date().toISOString(),atualizadoPor:MEU_ID});toast(ok);}catch(e){toast(e?.code==='not_granted'?'Só o Moderador altera usuários.':'Não foi possível salvar. Tente de novo.');refazReg();}}
function vBackup(){return `<section class="bloco" style="margin-top:14px"><header><h3>Cópia de segurança dos dados</h3><p>Exporta ou restaura em um arquivo JSON tudo o que está no VIGIA, menos os dados pessoais dos solicitantes do B.O. online e os usuários. Guarde o arquivo em local restrito: ele não deve ir para o GitHub.</p></header><div class="linha-acoes" style="padding:14px 16px"><button class="btn" data-a="bkp-exp">Exportar cópia (.json)</button><label class="btn" style="cursor:pointer">Restaurar cópia<input type="file" accept=".json,application/json" data-bkp hidden></label><span class="res ${BKP.cls||''}">${esc(BKP.txt||'')}</span></div></section>`;}

/* --- Acessos: contador de uso (mesma lógica do S.E.N.N.A.) --- */
let TEL={docs:[],ini:null,st:'',err:''};
const MODS_TEL=()=>MODS.filter(m=>!['acessos','telemetria'].includes(m.id)&&!m.obra);
const diaISO=d=>`${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
function perTel(){const h=new Date(),n=+S.tper,i=new Date(h.getTime()-(n-1)*864e5);return {ini:diaISO(i),fim:diaISO(h),n};}
async function lerTel(){const p=perTel();if(TEL.st==='lendo'||(TEL.ini===p.ini&&TEL.st==='ok'))return;TEL.st='lendo';
  try{const q=await DB.collection('acessos').where('dia','>=',p.ini).get();TEL={docs:q.docs.map(d=>d.data()),ini:p.ini,st:'ok'};}catch(e){TEL={docs:[],ini:p.ini,st:'erro',err:e?.code||''};}
  if(S.view==='telemetria')refazReg();}
function vTelemetria(){if(!window.VIGIA_CONTAR)return `<h2 class="tit">Acessos</h2><div class="vazio">O contador de acessos funciona no VIGIA com login (endereço do GitHub, com o Firebase ligado). Sem login não há o que contar.</div>`;
  const p=perTel();if(TEL.ini!==p.ini&&TEL.st!=='lendo')setTimeout(lerTel,0);
  const op=(v,t)=>`<option value="${v}"${S.tper===v?' selected':''}>${t}</option>`;
  const head=`<h2 class="tit">Acessos</h2><p class="sub">Quem usa cada módulo do VIGIA, quando e onde há oportunidade. Acesso é abrir um módulo; voltar ao mesmo módulo em menos de 5 minutos não conta de novo. Uso é ficar 1 minuto ou mais com a tela à vista.</p>
  <div class="filtros"><label>Período<select data-tper>${op('7','Últimos 7 dias')}${op('30','Últimos 30 dias')}${op('90','Últimos 90 dias')}</select></label></div>`;
  if(TEL.st!=='ok')return head+`<div class="vazio">${TEL.st==='erro'?`Não foi possível ler os acessos${TEL.err?` (${esc(TEL.err)})`:''}. Confira se as regras novas do firestore.rules foram publicadas.`:'Lendo os acessos…'}</div>`;
  const D=TEL.docs.filter(d=>d.dia>=p.ini&&d.dia<=p.fim),R=D.flatMap(d=>Object.entries(d.m||{}).filter(([k])=>!['acessos','telemetria'].includes(k)).map(([k,x])=>({mod:k,uid:d.uid,nome:d.nome,papel:d.papel,filial:d.filial,dia:d.dia,n:x.n||0,u:Math.min(x.u||0,x.n||0)})));
  if(!R.length)return head+'<div class="vazio">Nenhum acesso registrado neste período. A contagem começa quando esta versão entra no ar.</div>';
  const sum=(L,k)=>L.reduce((t,x)=>t+x[k],0),dist=(L,f)=>new Set(L.map(f)).size,n=sum(R,'n'),aprov=Object.values(USU).filter(u=>u.status==='aprovado');
  const quemVe=(papel,mod)=>{const m=modDe(mod);return !!m&&m.perfis.includes(papel);};
  const nomeM=k=>modDe(k)?.nome||k,nomeP=id=>USU[id]?.nome||USU[id]?.email||(D.find(d=>d.uid===id)||{}).nome||'Usuário removido';
  const pm=MODS_TEL().map(m=>{const x=R.filter(r=>r.mod===m.id),nn=sum(x,'n'),pb=aprov.filter(u=>quemVe(u.papel||'lojas',m.id)).length,us=dist(x,r=>r.uid),uso=nn?sum(x,'u')/nn:null,top=[...new Set(x.map(r=>r.uid))].map(id=>[id,sum(x.filter(r=>r.uid===id),'n')]).sort((a,b)=>b[1]-a[1])[0];
    const ult=x.map(r=>r.dia).sort().pop()||null;let lt=['','Uso em dia','ok'];
    if(!nn)lt=pb?['','Ninguém abriu','c']:['','Sem público','']; else if(nn>=10&&uso<.4)lt=['','Entra e sai','a']; else if(pb>=4&&top&&top[1]/nn>=.7)lt=['','Depende de uma pessoa','a']; else if(pb>=4&&us/pb<.25)lt=['','Pouco alcance','a'];
    return {m,nn,pb,us,uso,ult,lt};}).sort((a,b)=>b.nn-a.nn);
  const pp=[...new Set(R.map(r=>r.uid))].map(id=>{const x=R.filter(r=>r.uid===id),mods=[...new Set(x.map(r=>r.mod))].map(k=>[k,sum(x.filter(r=>r.mod===k),'n')]).sort((a,b)=>b[1]-a[1]);return {id,papel:x[0].papel,filial:x[0].filial,n:sum(x,'n'),d:dist(x,r=>r.dia),u:sum(x,'u'),mods,ult:x.map(r=>r.dia).sort().pop()};}).sort((a,b)=>b.n-a.n);
  const usaram=new Set(pp.map(x=>x.id)),fora=aprov.filter(u=>!usaram.has(Object.keys(USU).find(k=>USU[k]===u)));
  const H={};D.forEach(d=>Object.entries(d.h||{}).forEach(([h,v])=>H[+h]=(H[+h]||0)+v));const hs=Array.from({length:24},(_,i)=>i).filter(h=>h>=6&&h<=22),mh=Math.max(1,...hs.map(h=>H[h]||0));
  const dias=[];for(let i=0;i<p.n;i++)dias.push(diaISO(new Date(new Date(p.ini+'T12:00:00').getTime()+i*864e5)));const pd={};R.forEach(r=>pd[r.dia]=(pd[r.dia]||0)+r.n);const md=Math.max(1,...dias.map(d=>pd[d]||0));
  const uteis=dias.filter(d=>{const w=new Date(d+'T12:00:00').getDay();return w>0&&w<6;}).length;
  const kp=(cls,v,t)=>`<div class="kpi ${cls}"><b>${v}</b><span>${t}</span></div>`;
  return head+`<div class="kpis">${kp('l',n,'acessos a módulos')}${kp('',uteis?(sum(R.filter(r=>{const w=new Date(r.dia+'T12:00:00').getDay();return w>0&&w<6;}),'n')/uteis).toFixed(1).replace('.',','):'—','acessos por dia útil')}${kp('',`${pp.length}`,`pessoas usaram${aprov.length?`, de ${aprov.length} aprovadas`:''}`)}${kp('',`${pm.filter(x=>x.nn).length} de ${pm.length}`,'módulos abertos')}${kp(pm.filter(x=>x.lt[2]==='c'||x.lt[2]==='a').length?'a':'',pm.filter(x=>x.lt[2]==='c'||x.lt[2]==='a').length,'pontos para olhar')}</div>
  <h3 style="font-size:15px;margin:4px 0 8px">Por módulo</h3>
  <div class="tw"><table><thead><tr><th>Módulo</th><th class="n">Acessos</th><th class="n">Pessoas</th><th class="n">Com acesso</th><th class="n">Ficaram 1 min ou mais</th><th>Último acesso</th><th>Leitura</th></tr></thead><tbody>${pm.map(x=>`<tr><td><b>${esc(x.m.nome)}</b></td><td class="n">${x.nn||'—'}</td><td class="n">${x.us||'—'}</td><td class="n">${x.pb||'—'}</td><td class="n">${x.uso==null?'—':pct(Math.round(x.uso*100),100)}</td><td>${x.ult?fD(x.ult):'—'}</td><td><span class="tag ${x.lt[2]}">${esc(x.lt[1])}</span></td></tr>`).join('')}</tbody></table></div>
  <div class="cols2" style="margin-top:14px"><section class="bloco"><header><h3>Acessos por dia (últimos 14)</h3></header><div class="prmes">${dias.slice(-14).map(d=>`<div class="pm" style="min-width:22px"><span class="pm-b" style="width:14px" title="${fD(d)}: ${pd[d]||0}"><i style="height:${((pd[d]||0)/md*100).toFixed(1)}%;background:var(--laranja)"></i></span><small>${d.slice(8,10)}</small></div>`).join('')}</div></section>
  <section class="bloco"><header><h3>Horário de maior uso</h3></header><div class="prmes">${hs.map(h=>`<div class="pm" style="min-width:22px"><span class="pm-b" style="width:14px" title="${h}h: ${H[h]||0}"><i style="height:${((H[h]||0)/mh*100).toFixed(1)}%;background:var(--info)"></i></span><small>${h}h</small></div>`).join('')}</div></section></div>
  <h3 style="font-size:15px;margin:18px 0 8px">Quem usa</h3>
  <div class="tw"><table><thead><tr><th>Pessoa</th><th>Papel</th><th>Filial</th><th class="n">Acessos</th><th class="n">Dias</th><th class="n">1 min ou mais</th><th>Último</th><th>Módulos mais usados</th></tr></thead><tbody>${pp.map(x=>`<tr><td><b>${esc(nomeP(x.id))}</b></td><td>${esc(PERFIL_NOME[x.papel]||x.papel||'')}</td><td>${x.filial?esc(lojaDe(x.filial)?.nome||x.filial):'—'}</td><td class="n">${x.n}</td><td class="n">${x.d}</td><td class="n">${pct(x.u,x.n)}</td><td>${fD(x.ult)}</td><td style="white-space:normal">${esc(x.mods.slice(0,3).map(([k,v])=>`${nomeM(k)} ${v}`).join(', '))}</td></tr>`).join('')}</tbody></table></div>
  ${fora.length?`<h3 style="font-size:15px;margin:18px 0 8px">Aprovados que não usaram nenhum módulo <span class="tag a">${fora.length}</span></h3><div class="tw"><table><tbody>${fora.map(u=>`<tr><td><b>${esc(u.nome||u.email)}</b></td><td>${esc(PERFIL_NOME[u.papel]||'Lojas')}</td><td>${u.filial?esc(lojaDe(u.filial)?.nome||u.filial):'—'}</td></tr>`).join('')}</tbody></table></div>`:''}
  <p class="lgpd" style="margin-top:14px">Use para melhorar o VIGIA e treinar quem precisa. Número de acessos não mede desempenho de ninguém. Vale avisar a equipe de que os acessos são registrados.</p>`;}

/* ===== render e navegação ===== */
let FORCAR=false;
function render(){renderPlaca();renderRadar();
  const v=S.view,ok=v==='inicio'||liberado(v),bo=v==='bo'&&ok;
  $('#torre').hidden=!(v==='inicio'||v==='radar');
  $('#navAbas').hidden=!bo;
  $('#modNome').textContent=v==='inicio'?'Central de monitoramento':(modDe(v)?.nome||'');
  if(bo)renderAbas();
  if(bo&&S.tab==='nova'&&document.getElementById('fSol')){atualizarNomes();return;}
  const ae=document.activeElement;if(!FORCAR&&ae&&ae!==document.body&&ae.closest&&ae.closest('#app [data-keep]'))return;
  const V={inicio:vInicio,radar:vRadar,alarmes:vAlarmes,patrimonio:vPatrimonio,acessos:()=>AUTHV()?vUsuarios():vAcessos(),telemetria:vTelemetria,registros:vRegistros,chamados:vChamados,contatos:vContatos,preservacao:vPreservacao};
  const corpo=!ok?vBloqueado():bo?({solicitacoes:vLista,nova:vNova,monitoramento:vMonit,lojas:vLojas,regras:vRegras})[S.tab]():V[v]?V[v]():vObra(v);
  $('#app').innerHTML=trilha()+corpo;
  if(bo&&S.tab==='nova')ligarForm();
  nomes([...lista().map(s=>s.enviadoPor),...(v==='acessos'?Object.keys(PERFIS):[]),...(v==='patrimonio'&&S.pLoja?(PAT[S.pLoja]?.decisoes||[]).map(x=>x.por):[])].filter(Boolean));}
function refazReg(){FORCAR=true;render();FORCAR=false;}
function trocarTela(){window.VIGIA_CONTAR?.(S.view);const app=$('#app');app.innerHTML='';FORCAR=true;render();FORCAR=false;app.classList.remove('entra');void app.offsetWidth;app.classList.add('entra');window.scrollTo(0,0);}
function irPara(tab){const h='#bo-'+tab;if(location.hash===h){S.view='bo';S.tab=tab;trocarTela();}else location.hash=h;}
window.addEventListener('hashchange',()=>{lerHash();trocarTela();});

/* ===== eventos dos módulos novos ===== */
document.addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(!t||t.closest('dialog'))return;const a=t.dataset.a;
  if(a==='kpi'){S.af.cat=t.dataset.v;S.alim=200;location.hash='#alarmes-eventos';return;}
  if(a==='afl-rec'){S.af.loja=t.dataset.v;S.alim=200;render();return;}
  if(a==='afl'){S.af.loja=t.dataset.v;S.af.cat='';S.alim=200;location.hash='#alarmes-eventos';return;}
  if(a==='mais'){S.alim+=200;render();return;}
  if(a==='limpaf'){S.af={loja:'',cat:'',de:'',ate:''};S.alim=200;render();return;}
  if(a==='patloja'){location.hash='#patrimonio-'+t.dataset.v;return;}
  if(a==='ust'){const [id,st]=t.dataset.v.split('|');salvarUsu(id,{status:st,...(USU[id]&&USU[id].papel?{}:{papel:'lojas'})},st==='aprovado'?'Acesso liberado.':'Acesso bloqueado.');return;}
  if(a==='p-add'){const id=t.dataset.v,sel=[...document.querySelectorAll('[data-novo]')].find(s=>s.dataset.novo===id);if(sel)setPerfil(id,sel.value);return;}
  if(a==='bkp-exp'){if(PERFIL!=='moderador'||!DB)return;BKP.txt='Gerando a cópia…';BKP.cls='';refazReg();exportarBackup().then(n=>{BKP.txt=`Cópia gerada com ${n} documentos.`;BKP.cls='ok';refazReg();},()=>{BKP.txt='Não foi possível gerar a cópia.';BKP.cls='erro';refazReg();});return;}
  if(a==='p-rem'){DB&&DB.collection('perfis').doc(t.dataset.v).delete().then(()=>toast('Perfil removido.'),err=>toast(err?.code==='not_granted'?'Seu perfil não pode alterar perfis de acesso.':'Não foi possível remover.'));return;}
  if(a==='reg'){abrirReg(t.dataset.v);return;}
  if(a==='kp'){abrirPes(t.dataset.v);return;}
  if(a==='kcard'){abrirCartao(+t.dataset.v);return;}
  if(a==='pr'){abrirPr(t.dataset.v);return;}
  if(a==='prloja'){S.pf.loja=t.dataset.v;location.hash='#preservacao-lista';return;}
  if(a==='prlimpa'){S.pf={loja:'',sit:'',mod:'',de:'',ate:''};refazReg();return;}
  if(a==='prlimpanova'){S.pn=null;refazReg();return;}
  if(a==='rsort'){S.rsort=t.dataset.v||null;refazReg();return;}
  if(a==='rpre'){const [x,y]=t.dataset.v.split('|');S.rx=x;S.ry=y;refazReg();return;}
  if(a==='kp-novo'){const [l,c]=t.dataset.v.split('|');S.kn={loja:l,cargo:c};location.hash='#contatos-novo';return;}
  if(a==='klimpa'){S.kf={loja:'',cargo:'',q:'',saiu:false};refazReg();return;}
  if(a==='kmlimpa'){S.kmf={loja:'',tipo:'',de:'',ate:''};refazReg();return;}
  if(a==='klimpanovo'){S.kn=null;refazReg();return;}
  if(a==='ksememail'){e.preventDefault();S.kf={loja:'',cargo:'',q:'',saiu:false,semEmail:true};location.hash='#contatos-pessoas';return;}
  if(a==='chsol'){abrirCh(t.dataset.v);return;}
  if(a==='chtipo'){S.cf.tipo=t.dataset.v;S.clim=100;location.hash='#chamados-solicitacoes';return;}
  if(a==='chmais'){S.clim+=100;render();return;}
  if(a==='limpacf'){S.cf={grupo:'',tipo:'',res:'',de:'',ate:'',q:''};render();return;}
  if(a==='regloja'){S.rfl.loja=t.dataset.v;S.rfl.status='';location.hash='#registros-lista';return;}
  if(a==='limparfl'){S.rfl={tipo:'',loja:'',status:'',de:'',ate:''};render();return;}
  if(a==='vercanc'){e.preventDefault();S.rfl.status='cancelado';location.hash='#registros-lista';return;}
  if(a==='cont-ed'){if(PERFIL==='moderador')abrirContatos(+t.dataset.v);return;}
  if(a==='proc-del'){if(PERFIL!=='moderador')return;const id=t.dataset.v;if(S.pConfProc!==id){S.pConfProc=id;render();return;}salvarProcs(procs().filter(p=>p.id!==id),'Processo removido.');return;}
  if(a==='proc-ren'){if(PERFIL!=='moderador')return;const p=procs().find(x=>x.id===t.dataset.v);if(!p)return;
    $('#dlg2').innerHTML=`<form data-form="procren" data-id="${esc(p.id)}" novalidate><div class="dl-top"><div><h3 id="dlg2Tit">Renomear processo</h3><p>Os registros já feitos mantêm o nome anterior.</p></div><button type="button" class="fechar" data-fechar2>Fechar</button></div><div class="dl-body"><label class="campo">Nome do processo<input name="nome" maxlength="60" value="${esc(p.nome)}"></label></div><div class="dl-pe"><button class="btn pri" type="submit">Salvar</button></div></form>`;$('#dlg2').showModal();return;}
  if(a==='zona-ren'){if(EDITOR&&S.pLoja)abrirZona(+t.dataset.v);return;}
  if(a==='zona-ch'){if(EDITOR&&S.pLoja){S.rf={tipo:'alarme',loja:String(S.pLoja),zonaN:t.dataset.v,data:HOJE};location.hash='#registros-novo';}return;}
  if(a==='tri-ok'||a==='tri-no'){if(EDITOR&&S.pLoja)decidir(S.pLoja,[t.dataset.v],a==='tri-ok');return;}
  if(a==='tri-ok-todas'||a==='tri-no-todas'){if(EDITOR&&S.pLoja)decidir(S.pLoja,patDe(S.pLoja).triagem.map(x=>x.id),a==='tri-ok-todas');return;}
  acaoPat(a,t);});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('tr[data-a]')){e.preventDefault();e.target.click();}});
document.addEventListener('change',async e=>{const t=e.target;
  if(t.dataset.af!=null){S.af[t.dataset.af]=t.value;S.alim=200;FORCAR=true;render();FORCAR=false;return;}
  if(t.dataset.cent!=null){salvarCentral(t.dataset.cent,t.value);return;}
  if(t.dataset.perfil!=null){setPerfil(t.dataset.perfil,t.value);return;}
  if(t.dataset.uf!=null){S.uf=t.value;refazReg();return;}
  if(t.dataset.tper!=null){S.tper=t.value;TEL.ini=null;TEL.st='';refazReg();return;}
  if(t.dataset.upapel!=null){const u=USU[t.dataset.upapel];salvarUsu(t.dataset.upapel,{papel:t.value},`Papel ${PERFIL_NOME[t.value]} salvo${t.value==='lojas'&&!u?.filial?'. Defina a filial':''}.`);return;}
  if(t.dataset.ufilial!=null){salvarUsu(t.dataset.ufilial,{filial:t.value?+t.value:null},t.value?`Filial ${t.value} salva.`:'Filial retirada.');return;}
  if(t.dataset.imp){const f=t.files&&t.files[0];if(!f)return;const k=t.dataset.imp;IMP[k]={txt:`Lendo ${f.name}…`,cls:''};FORCAR=true;render();FORCAR=false;
    try{if(!DB)throw new Error('semdb');
      if(k==='ficha'){const r=await importarFicha(f);IMP[k]={cls:r.erro?'erro':'ok',txt:r.txt};}
      else if(k==='analise'){const r=await importarAnalise(f);IMP[k]={cls:'ok',txt:`${f.name}: ${r.novas} evento${r.novas===1?' novo incluído':'s novos incluídos'}; ${r.rep} já estava${r.rep===1?'':'m'} no VIGIA.${r.cent?` ${r.cent} ${r.cent===1?'central nova':'centrais novas'}: confira o vínculo em Centrais e filiais.`:''}`};}
      else{const r=await importarEstatistica(f);IMP[k]={cls:'ok',txt:`${f.name}: ${r.n} linhas por zona incluídas.${r.cent?` ${r.cent} ${r.cent===1?'central nova':'centrais novas'}: confira o vínculo em Centrais e filiais.`:''}`};}}
    catch(err){IMP[k]={cls:'erro',txt:err?.code==='not_granted'?'Seu perfil não pode incluir dados.':err?.message==='formato'?'Esse arquivo não parece ser o relatório da central. A linha de cabeçalho precisa começar com “Central”.':err?.message==='xlsx'?'Não foi possível carregar o leitor de planilhas. Tente de novo.':err?.message==='semdb'?'A base do VIGIA não respondeu.':'Não foi possível incluir o arquivo. Tente de novo.'};}
    FORCAR=true;render();FORCAR=false;}});
document.addEventListener('input',e=>{if(e.target.id==='pBusca')buscarPessoas(e.target.value.trim());
  if(e.target.name==='ktel'){e.target.value=fTel(e.target.value);}
  {const pf=e.target.closest&&e.target.closest('form[data-form="prnova"]');if(pf&&e.target.name&&e.target.type!=='radio'){S.pn=S.pn||{};if(e.target.name==='ktel')S.pn.respTel=so(e.target.value);else S.pn[e.target.name]=e.target.value;}}
  if(e.target.dataset&&e.target.dataset.kq2!=null){S.kq2=e.target.value;clearTimeout(S.kq3);S.kq3=setTimeout(()=>{const pos=e.target.selectionStart;refazReg();const n=document.querySelector('[data-kq2]');if(n){n.focus();try{n.setSelectionRange(pos,pos);}catch(_){}}},250);}
  if(e.target.dataset&&e.target.dataset.kf==='q'){S.kf.q=e.target.value;clearTimeout(S.kq);S.kq=setTimeout(()=>{const el=document.activeElement,pos=el?.selectionStart;refazReg();const n=document.querySelector('[data-kf="q"]');if(n){n.focus();try{n.setSelectionRange(pos,pos);}catch(_){}}},250);}
  const t=e.target,f=t.closest&&t.closest('form[data-form="reg"]');if(!f||!t.name||t.type==='radio'||t.type==='checkbox'||t.type==='file'||t.tagName==='SELECT')return;S.rf[t.name]=t.value;const pv=$('#prevEmail');if(pv)pv.innerHTML=prevEmail();});
document.addEventListener('change',e=>{const t=e.target;
  if(t.dataset&&t.dataset.rfl!=null){S.rfl[t.dataset.rfl]=t.value;refazReg();return;}
  if(t.dataset&&t.dataset.bkp!=null){const fl=t.files&&t.files[0];if(!fl||PERFIL!=='moderador'||!DB)return;BKP.txt='Restaurando…';BKP.cls='';refazReg();
    restaurarBackup(fl).then(n=>{BKP.txt=`${n} documentos restaurados.`;BKP.cls='ok';refazReg();},err=>{BKP.txt=err?.message==='formato'?'Esse arquivo não é uma cópia do VIGIA.':err?.code==='not_granted'?'Seu perfil não pode restaurar dados.':'Não foi possível restaurar.';BKP.cls='erro';refazReg();});return;}
  if(t.dataset&&t.dataset.pf!=null){S.pf[t.dataset.pf]=t.value;refazReg();return;}
  if(t.dataset&&t.dataset.rx!=null){S[t.dataset.rx==='x'?'rx':'ry']=t.value;refazReg();return;}
  {const pf=t.closest&&t.closest('form[data-form="prnova"]');if(pf&&t.name){S.pn=S.pn||{};if(t.name==='ktel')S.pn.respTel=so(t.value);else S.pn[t.name]=t.value;delete pf.dataset.confDup;
    if(t.name==='loja'){S.pn.respId='';refazReg();return;}if(t.name==='respId'){refazReg();return;}
    if(['solicitadoEm','inicioPrev','fimPrev','plantao'].includes(t.name)){const pv=$('#prModPrev');if(pv)pv.innerHTML=prevModalidade(S.pn);}return;}}
  if(t.dataset&&t.dataset.kf!=null){S.kf[t.dataset.kf]=t.type==='checkbox'?t.checked:t.value;refazReg();return;}
  if(t.dataset&&t.dataset.kmf!=null){S.kmf[t.dataset.kmf]=t.value;refazReg();return;}
  {const kf=t.closest&&t.closest('form[data-form="knovo"]');if(kf){if(t.name==='cargo')kf.dataset.cargo=t.value;delete kf.dataset.confDup;return;}}
  if(t.dataset&&t.dataset.cf!=null){S.cf[t.dataset.cf]=t.value;if(t.dataset.cf==='grupo')S.cf.tipo='';S.clim=100;refazReg();return;}
  if(t.dataset&&t.dataset.impch!=null){const fl=t.files&&t.files[0];if(!fl)return;IMPCH.txt=`Lendo ${fl.name}…`;IMPCH.cls='';refazReg();
    (async()=>{try{if(!DB)throw new Error('semdb');const r=await importarChamados(fl);Object.assign(IMPCH,{cls:'ok',txt:`${fl.name}: ${r.novas} solicitaç${r.novas===1?'ão nova':'ões novas'} e ${r.atual} atualizada${r.atual===1?'':'s'}.${r.total>=1000?' O arquivo tem 1.000 linhas ou mais: confira se a exportação não foi cortada.':''}`});}
      catch(err){Object.assign(IMPCH,{cls:'erro',txt:err?.code==='not_granted'?'Seu perfil não pode incluir dados.':err?.message==='formato'?'Esse arquivo não parece ser a exportação de Solicitações: faltam as colunas de número, tipo, data ou status da solicitação.':'Não foi possível incluir o arquivo. Tente de novo.'});}refazReg();})();return;}
  const f=t.closest&&t.closest('form[data-form="reg"]');if(!f||!t.name)return;
  if(t.type==='file'){const fl=t.files&&t.files[0];if(fl){if(!/^image\//.test(fl.type)){toast('Escolha um arquivo de imagem.');return;}REG_IMG=fl;if(REG_IMG_URL)URL.revokeObjectURL(REG_IMG_URL);REG_IMG_URL=URL.createObjectURL(fl);}refazReg();return;}
  if(t.type==='checkbox'&&t.name==='para')S.rf.para=[...f.querySelectorAll('input[name="para"]:checked')].map(x=>x.value);else S.rf[t.name]=t.value;
  if(t.name==='loja'){S.rf.para=null;S.rf.dvrId='';S.rf.camId='';S.rf.zonaN='';}
  if(t.name==='dvrId')S.rf.camId='';
  if(['loja','dvrId','camId'].includes(t.name))S.rf.confInst=false;
  if(['tipo','loja','dvrId','camId'].includes(t.name)){refazReg();return;}
  const pv=$('#prevEmail');if(pv)pv.innerHTML=prevEmail();});
document.addEventListener('click',e=>{if(e.target.closest('[data-limpa-reg]')){S.rf=null;REG_IMG=null;refazReg();return;}if(e.target.closest('[data-tira-img]')){REG_IMG=null;refazReg();}});
document.addEventListener('focusin',e=>{if(e.target.id==='pBusca'&&!e.target.value)buscarPessoas('');});
document.addEventListener('submit',async e=>{const f=e.target;if(f.closest('#dlg'))return;const tipo=f.dataset.form;if(!tipo)return;e.preventDefault();
  if(tipo==='manual'){const v=Object.fromEntries(new FormData(f)),msg=$('#manMsg');msg.textContent='';
    if(!v.loja||!v.ev||!v.data||!v.hora){msg.textContent='Preencha filial, evento, data e hora.';return;}
    const doc={loja:+v.loja,c:'',ev:v.ev,evNome:EVN[v.ev]||'',p:v.p,t:`${v.data}T${v.hora.length===5?v.hora+':00':v.hora}`,fora:v.fora===''?null:v.fora==='s',obs:String(v.obs||'').trim(),em:new Date().toISOString(),por:MEU_ID};
    try{await DB.collection('alarmes_manual').doc('m'+Date.now().toString(36)+rid()).set(doc);f.reset();document.activeElement?.blur?.();toast('Ocorrência incluída.');render();}
    catch(err){msg.textContent=err?.code==='not_granted'?'Seu perfil não pode incluir dados.':'Não foi possível incluir. Tente de novo.';}return;}
  if(tipo==='reg'){salvarReg(f);return;}
  if(tipo==='knovo'){cadastrarPes(f);return;}
  if(tipo==='prnova'){registrarPr(f);return;}
  if(tipo==='kedit'){editarPes(f);return;}
  if(tipo==='kmov'){moverPes(f);return;}
  if(tipo==='proc'){const nome=String(f.elements.nome.value).trim();if(!nome)return;if(procs().some(p=>normN(p.nome)===normN(nome))){toast('Esse processo já está na lista.');return;}salvarProcs([...procs(),{id:'p'+rid(),nome}],'Processo adicionado.');return;}
  if(tipo==='procren'){const nome=String(f.elements.nome.value).trim();if(!nome)return;$('#dlg2').close();salvarProcs(procs().map(p=>p.id===f.dataset.id?{...p,nome}:p),'Processo renomeado.');return;}
  if(tipo==='cont'){const l=+f.dataset.loja,L=[],msg=$('#contMsg');msg.textContent='';
    for(const row of f.querySelectorAll('.cont-l')){const nome=row.querySelector('[name=cn]').value.trim(),cargo=row.querySelector('[name=cc]').value.trim(),email=row.querySelector('[name=ce]').value.trim().toLowerCase();
      if(!nome&&!cargo&&!email)continue;if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){msg.textContent=`E-mail inválido: ${email||'(vazio)'}`;return;}L.push({nome,cargo,email});}
    try{await DB.collection('config').doc('contatos').set({lojas:{...CONTATOS,[l]:L},atualizadoEm:new Date().toISOString(),atualizadoPor:MEU_ID});CONTATOS={...CONTATOS,[l]:L};$('#dlg2').close();render();toast('E-mails salvos.');}
    catch(err){msg.textContent=err?.code==='not_granted'?'Seu perfil não pode alterar os e-mails.':'Não foi possível salvar. Tente de novo.';}return;}
  if(tipo==='zren'){const d=patDe(S.pLoja),z=d.zonas.find(x=>+x.n===+f.dataset.zn),nome=String(f.elements.nome.value).trim();if(!z||!nome)return;
    if(nome!==z.nome)z.editada=true;z.nome=nome;z.tipo=String(f.elements.tipo.value).trim();$('#dlg2').close();salvarPat(S.pLoja,d,'Zona atualizada.');return;}
  if(tipo==='zona'){const nv=f.elements.n.value,nome=String(f.elements.nome.value).trim();if(nv===''||!nome){toast('Informe o número e a descrição da zona.');return;}
    const n=+nv,d=patDe(S.pLoja);d.zonas=d.zonas.filter(z=>+z.n!==n);d.zonas.push({n,nome});salvarPat(S.pLoja,d,'Zona adicionada.');return;}
  if(tipo==='pat'){const d=patDe(S.pLoja),v=d.dvrs[+f.dataset.i],nome=String(f.elements.nome.value).trim();if(!v||!nome)return;
    if(f.dataset.tipo==='cam'){const c=v.cams[+f.dataset.j];c.nome=nome;c.on=f.elements.on.value!=='n';}else v.nome=nome;
    $('#dlg2').close();salvarPat(S.pLoja,d,'Salvo.',true);}});


/* --- regras --- */
function guia(compacta){return `<section class="guia"><header><h3>Boletim de ocorrência online: quando solicitar</h3></header>
  <div class="cols"><div class="col sim"><h4>Solicite</h4><p>Apenas quando se tratar de <b>furto ocorrido com a loja aberta</b>, identificado pela equipe por constatação ocular ou por imagens com apoio do monitoramento.</p></div>
  <div class="col nao"><h4>Não solicite</h4><ol>
   <li><b>Roubo.</b> O B.O. tem que ser feito pela loja, acionando a autoridade policial no local.</li>
   <li><b>Furto com a loja fechada.</b> O B.O. tem que ser feito pela loja, acionando a autoridade policial no local para a perícia técnica.</li>
   <li><b>Furto não identificado</b> pela equipe por constatação ocular ou por imagens com apoio do monitoramento. Se a única informação é um relato de terceiro, considere como perda da loja.</li></ol></div></div>
  <details${compacta?'':' open'}><summary>Furto e roubo: a diferença</summary>
   <p><b>Furto</b> é retirar algo que pertence por direito a outra pessoa, contra a vontade dela, mas sem uso de violência e sem o conhecimento da vítima. Normalmente é praticado às escondidas, para que o autor não seja notado. Está previsto no artigo 155 do Código Penal.</p>
   <p><b>Roubo</b> é a apropriação ilegal da propriedade de outra pessoa por meio de violência, intimidação ou ameaça.</p></details></section>`;}
function vRegras(){return `<h2 class="tit">Quando solicitar</h2><p class="sub">A regra que o formulário aplica. Quando a resposta da loja cai num dos casos de “não solicite”, o envio é bloqueado e a orientação aparece no lugar.</p>${guia(false)}`;}

/* --- formulário (Etapa 1) --- */
function novoRasc(){const r={};for(const q of Q)r[q.k]=q.padrao||'';r.loja=(PERFIL==='lojas'&&filialEu())||S.loja||'';return r;}
function campo(q){const r=RASC,v=r[q.k]??'',id='f_'+q.k,rot=`<span><span class="nq">${q.n}</span>${esc(q.t)} <span class="obr" aria-hidden="true">*</span></span>`;let inp='';
  if(q.tipo==='loja')inp=`<select id="${id}" name="${q.k}" required>${PERFIL==='lojas'&&filialEu()?'':'<option value="">Selecione a loja</option>'}${(PERFIL==='lojas'&&filialEu()?LOJAS_AZ.filter(l=>l.num===filialEu()):LOJAS_AZ).map(l=>`<option value="${l.num}"${String(v)===String(l.num)?' selected':''}>${esc(l.nome)} (filial ${l.num})</option>`).join('')}</select>`;
  else if(q.tipo==='nome')inp=`<input id="${id}" name="${q.k}" maxlength="120" autocomplete="name" list="nomesLoja" value="${esc(v)}" required><datalist id="nomesLoja"></datalist>`;
  else if(q.tipo==='uf')inp=`<select id="${id}" name="${q.k}" required><option value="">Selecione</option>${UFS.map(u=>`<option${v===u?' selected':''}>${u}</option>`).join('')}</select>`;
  else if(q.tipo==='data')inp=`<input id="${id}" type="date" name="${q.k}" max="${HOJE}" value="${esc(v)}" required>`;
  else if(q.tipo==='hora')inp=`<input id="${id}" type="time" name="${q.k}" value="${esc(v)}" required>`;
  else if(q.tipo==='cpf')inp=`<input id="${id}" name="${q.k}" inputmode="numeric" maxlength="14" placeholder="000.000.000-00" value="${esc(fCPF(v))}" required>`;
  else if(q.tipo==='tel')inp=`<input id="${id}" name="${q.k}" inputmode="tel" maxlength="15" placeholder="(16) 94012-3327" value="${esc(fTel(v))}" required>`;
  else if(q.tipo==='forma'||q.tipo==='sn'){const ops=q.tipo==='forma'?FORMAS:SN;
    return `<div class="campo full" data-c="${q.k}" role="radiogroup" aria-labelledby="l_${q.k}"><span id="l_${q.k}">${rot.slice(6,-7)}</span><span class="op">${Object.entries(ops).map(([k,t])=>`<label><input type="radio" name="${q.k}" value="${k}"${v===k?' checked':''}><span>${esc(t)}</span></label>`).join('')}</span><span class="erro"></span></div>`;}
  else inp=`<input id="${id}" name="${q.k}" maxlength="${q.max||120}" value="${esc(v)}" required>`;
  const full=['nome','mae'].includes(q.k)?' full':'';
  return `<label class="campo${full}" data-c="${q.k}" for="${id}">${rot}${inp}${q.dica?`<span style="font-weight:500">${esc(q.dica)}</span>`:''}<span class="erro"></span></label>`;}
function vNova(){
  if(PERFIL==='sentinela')return '<div class="vazio">O perfil Sentinela só visualiza o VIGIA, então não envia solicitações de B.O. online.</div>';
  if(ST.sol!=='ok')return `<div class="vazio">${ST.sol==='carregando'?'Conectando…':'A base do VIGIA não respondeu, então não é possível enviar.'}</div>`;
  if(!RASC)RASC=novoRasc();
  return `<h2 class="tit">Solicitar B.O. online</h2><p class="sub">Etapa 1, preenchida pela loja. Ao enviar, o monitoramento recebe a solicitação, registra a abertura do B.O. pelo Jurídico e o pedido de ajuste de estoque.</p>
  <div class="form">${guia(true)}
  <form class="form" id="fSol" novalidate style="max-width:none">
   <section class="bloco"><header><h3>Solicitante</h3><p>Dados de quem vai constar no boletim. Ficam numa área restrita, visível só para o monitoramento.</p></header><div class="grade">${Q.filter(q=>q.bloco==='sol').map(campo).join('')}</div></section>
   <section class="bloco"><header><h3>Ocorrência</h3><p>Quando aconteceu e como foi identificada.</p></header><div class="grade">${Q.filter(q=>q.bloco==='oc').map(campo).join('')}</div><div class="bloqueio" id="bloq" role="alert" style="margin:0 16px 16px"></div></section>
   <div class="rodape"><span class="msg" id="fMsg"></span><button type="button" class="btn" data-limparform>Limpar</button><button class="btn pri" type="submit" id="fEnviar">Enviar solicitação</button></div>
  </form></div>`;}
function atualizarNomes(){const dl=$('#nomesLoja');if(!dl||!RASC)return;const ns=[...new Set(lista().filter(s=>!RASC.loja||s.loja===+RASC.loja).map(s=>s.nome).filter(Boolean))].sort((a,b)=>a.localeCompare(b));dl.innerHTML=ns.map(n=>`<option value="${esc(n)}">`).join('');}
function checarBloqueio(){const b=bloqueio(RASC),el=$('#bloq');if(!el)return b;el.classList.toggle('on',!!b);el.innerHTML=b?`<b>${esc(b.t)}</b>${esc(b.x)}`:'';$('#fEnviar').disabled=!!b;return b;}
function validar(){const r=RASC,E={};
  for(const q of Q){const v=String(r[q.k]??'').trim();if(!v){E[q.k]='Obrigatória.';continue;}
    if(q.tipo==='cpf'&&!cpfOk(v))E[q.k]='CPF inválido.';
    if(q.tipo==='tel'&&![10,11].includes(so(v).length))E[q.k]='Informe DDD e número.';
    if(q.tipo==='data'&&v>HOJE)E[q.k]='Não pode ser data futura.';}
  if(r.nascimento&&r.nascimento<=HOJE&&dias(r.nascimento,HOJE)<18*365)E.nascimento=E.nascimento||'O solicitante precisa ser maior de idade.';
  if(r.rgEmissao&&r.nascimento&&r.rgEmissao<r.nascimento)E.rgEmissao='Anterior ao nascimento.';
  if(r.data&&dias(r.data,HOJE)>180)E.data=E.data||'Ocorrência com mais de 180 dias: fale com o Supervisor de PP.';
  return E;}
function mostrarErros(E){document.querySelectorAll('#fSol [data-c]').forEach(el=>{const e=E[el.dataset.c];el.classList.toggle('invalido',!!e);el.querySelector('.erro').textContent=e||'';});}
function ligarForm(){const f=$('#fSol');if(!f)return;atualizarNomes();checarBloqueio();
  f.addEventListener('input',e=>{const t=e.target;if(!t.name)return;let v=t.value;
    if(t.name==='cpf'){v=fCPF(v);t.value=v;}if(t.name==='telefone'){v=fTel(v);t.value=v;}
    RASC[t.name]=t.name==='loja'?(v?+v:''):v;
    const c=t.closest('[data-c]');if(c&&c.classList.contains('invalido')){c.classList.remove('invalido');c.querySelector('.erro').textContent='';}
    if(t.name==='loja')atualizarNomes();
    if(['forma','cftv','presenciada'].includes(t.name))checarBloqueio();});
  f.addEventListener('change',e=>{if(e.target.type==='radio')f.dispatchEvent(new Event('input',{bubbles:true}));});
  f.querySelectorAll('input[type=radio]').forEach(r=>r.addEventListener('change',()=>{RASC[r.name]=r.value;const c=r.closest('[data-c]');c.classList.remove('invalido');c.querySelector('.erro').textContent='';if(['forma','cftv','presenciada'].includes(r.name))checarBloqueio();}));
  f.addEventListener('click',e=>{if(e.target.closest('[data-limparform]')){RASC=novoRasc();irPara('nova');}});
  f.addEventListener('submit',async e=>{e.preventDefault();const msg=$('#fMsg');msg.textContent='';
    if(checarBloqueio()){msg.textContent='Este caso não é de B.O. online.';return;}
    const E=validar();mostrarErros(E);const n=Object.keys(E).length;
    if(n){msg.textContent=`Confira ${n} campo${n===1?'':'s'} destacado${n===1?'':'s'}.`;document.querySelector('#fSol .invalido')?.scrollIntoView({behavior:'smooth',block:'center'});return;}
    if(!DB||PODE===false){msg.textContent='Você não tem permissão para enviar neste VIGIA.';return;}
    const r=RASC,agora=new Date().toISOString();
    const id=`${r.data.replace(/-/g,'')}-${String(r.loja).padStart(2,'0')}-${Math.random().toString(36).slice(2,8)}`;
    const pii={};for(const k of PII)pii[k]=String(r[k]).trim();pii.cpf=so(pii.cpf);pii.telefone=so(pii.telefone);pii.enviadoEm=agora;
    const sol={loja:+r.loja,nome:String(r.nome).trim(),data:r.data,hora:r.hora,forma:r.forma,dano:r.dano,cftv:r.cftv,presenciada:r.presenciada,enviadoEm:agora,enviadoPor:MEU_ID};
    const b=$('#fEnviar');b.disabled=true;b.textContent='Enviando…';
    try{if(!MEU_ID)throw {code:'sem_id'};await DB.collection(`dados/${MEU_ID}/sol`).doc(id).set(pii);await DB.collection('solicitacoes').doc(id).set(sol);
      RASC=null;S.loja=null;S.sit='';irPara('solicitacoes');toast('Solicitação enviada ao monitoramento.');}
    catch(err){b.disabled=false;b.textContent='Tentar de novo';msg.textContent=err&&err.code==='sem_id'?'Não foi possível identificar seu usuário. Abra o VIGIA conectado à sua conta.':err&&err.code==='not_granted'?'Sem permissão para enviar solicitações.':'Não foi possível enviar. Confira a conexão e tente de novo.';}});}

/* --- lista --- */
function passos(s){const p=situacao(s).passo;return `<span class="mini" aria-label="Passo ${p} de 3">${[0,1,2].map(i=>`<i class="${i<p?'f':i===p?'at':''}"></i>`).join('')}</span>`;}
function cartao(s){const l=lojaDe(s.loja),st=situacao(s),mc=motivoCrit(s);
  return `<button class="oc ${st.sev}" data-sol="${esc(s.id)}"><span class="barra"></span><span class="corpo">
   <span class="l1"><span class="onde">${esc(l?.nome||'Filial '+s.loja)}</span><span class="quando">Furto em ${fD(s.data)} às ${esc(s.hora)}</span></span>
   <span class="oque" style="display:block">${esc(s.nome)}</span>
   <span class="flags">${mc?`<span class="tag c">${esc(mc)}</span>`:''}<span class="tag">${s.cftv==='s'?'Confirmado por imagem':'Sem imagem'}</span><span class="tag">${s.presenciada==='s'?'Presenciado pela equipe':'Não presenciado'}</span>${s.dano==='s'?'<span class="tag a">Dano patrimonial</span>':''}</span></span>
   <span class="lado"><b>${esc(st.t)}</b>${passos(s)}<small>Enviado em ${fDH(s.enviadoEm)}</small></span></button>`;}
function filtrar(L){return L.filter(s=>(!S.loja||s.loja===S.loja)&&(!S.dist||lojaDe(s.loja)?.distrito===S.dist)&&(!S.sit||(S.sit==='aberta'?aberta(s):S.sit==='crit'?situacao(s).sev==='c':S.sit===situacao(s).k)));}
function filtros(){const opt=(v,t,c)=>`<option value="${v}"${c===v?' selected':''}>${esc(t)}</option>`;const f=S.loja||S.dist||S.sit;
  return `<div class="filtros">
   <label>Loja<select data-f="loja">${opt('','Todas',S.loja?'x':'')}${LOJAS_AZ.map(l=>`<option value="${l.num}"${S.loja===l.num?' selected':''}>${esc(l.nome)}</option>`).join('')}</select></label>
   <label>Distrito<select data-f="dist">${opt('','Todos',S.dist)}${DISTRITOS.map(d=>opt(d,d,S.dist)).join('')}</select></label>
   <label>Situação<select data-f="sit">${opt('','Todas',S.sit)}${opt('aberta','Em aberto',S.sit)}${opt('crit','Fora do prazo',S.sit)}${opt('bo','Aguardando B.O.',S.sit)}${opt('ajuste','Ajuste pendente',S.sit)}${opt('fim','Concluídas',S.sit)}</select></label>
   ${f?'<button class="limpar" data-limpar>Limpar filtros</button>':''}</div>`;}
function vLista(){
  if(ST.sol==='carregando')return '<div class="vazio">Lendo as solicitações…</div>';
  if(ST.sol!=='ok')return '<div class="vazio">A base do VIGIA não respondeu.</div>';
  const L=filtrar(lista());
  return `<h2 class="tit">Solicitações de B.O. online</h2><p class="sub">Tudo o que as lojas enviaram, com a situação de cada uma. Clique para ver o preenchimento completo.</p>${filtros()}
   ${L.length?`<div class="lista">${L.map(cartao).join('')}</div>`:`<div class="vazio">${Object.keys(SOL).length?'Nenhuma solicitação com esses filtros.':'Nenhuma solicitação enviada ainda.'}<p style="margin:12px 0 0"><button class="btn pri" data-tab="nova">Solicitar B.O. online</button></p></div>`}`;}

/* --- monitoramento (Etapa 2) --- */
function vMonit(){
  if(ST.sol!=='ok')return `<div class="vazio">${ST.sol==='carregando'?'Conectando…':'A base do VIGIA não respondeu.'}</div>`;
  const L=lista().sort((a,b)=>(situacao(a).sev==='c'?0:1)-(situacao(b).sev==='c'?0:1)||String(a.enviadoEm).localeCompare(String(b.enviadoEm)));
  const g=[['bo','Aguardando abertura do B.O. pelo Jurídico'],['ajuste','B.O. aberto, falta pedir o ajuste de estoque'],['fim','Concluídas']];
  return `<h2 class="tit">Monitoramento</h2><p class="sub">Etapa 2. ${EDITOR?'Abra a solicitação para ver os dados do solicitante e registrar o B.O. e o ajuste de estoque.':'Somente o time de monitoramento registra esta etapa e vê os dados pessoais; aqui você acompanha a situação.'}</p>
   ${L.length?g.map(([k,t])=>{const its=L.filter(s=>situacao(s).k===k).slice(0,k==='fim'?15:999);return its.length?`<h3 style="font-size:15px;margin:18px 0 8px">${t} <span class="tag">${its.length}</span></h3><div class="lista">${its.map(cartao).join('')}</div>`:'';}).join(''):'<div class="vazio">Nenhuma solicitação ainda.</div>'}`;}

/* --- lojas --- */
function vLojas(){const L=lista(),ano=HOJE.slice(0,4),SV=sevLoja();
  const rows=LOJAS_AZ.map(l=>{const os=L.filter(s=>s.loja===l.num);return {l,sev:SV[l.num]||'v',bo:os.filter(s=>situacao(s).k==='bo').length,aj:os.filter(s=>situacao(s).k==='ajuste').length,cr:os.filter(s=>aberta(s)&&situacao(s).sev==='c').length,ano:os.filter(s=>String(s.data).startsWith(ano)).length,ult:os[0]?.data};})
    .sort((a,b)=>b.cr-a.cr||(b.bo+b.aj)-(a.bo+a.aj)||b.ano-a.ano||a.l.nome.localeCompare(b.l.nome));
  return `<h2 class="tit">Filiais</h2><p class="sub">A mesma leitura do radar, em tabela. Clique numa filial para ver as solicitações dela.</p>
  <div class="tw"><table><thead><tr><th>Filial</th><th>Distrito</th><th class="c">Radar</th><th class="n">Aguardando B.O.</th><th class="n">Ajuste pendente</th><th class="n">Fora do prazo</th><th class="n">Solicitações ${ano}</th><th>Última ocorrência</th></tr></thead>
  <tbody>${rows.map(r=>`<tr class="clic" data-loja="${r.l.num}"><td><b>${esc(r.l.nome)}</b> <small style="color:var(--muted)">${r.l.num}</small></td><td>${esc(r.l.distrito)}</td><td class="c"><span class="luz ${r.sev}"></span></td><td class="n">${r.bo||'—'}</td><td class="n">${r.aj||'—'}</td><td class="n">${r.cr||'—'}</td><td class="n">${r.ano||'—'}</td><td>${r.ult?fD(r.ult):'—'}</td></tr>`).join('')}</tbody></table></div>
  <div class="legenda"><span><i class="luz c"></i>Fora do prazo: mais de ${LIM.boDias} dias sem B.O. aberto ou mais de ${LIM.ajusteDias} dias sem pedido de ajuste</span><span><i class="luz a"></i>Em andamento</span><span><i class="luz v"></i>Nada em aberto</span></div>`;}

/* ===== detalhe ===== */
let ATUAL=null;
async function carregarPII(id){if(!EDITOR||!DB||PIIC[id])return;const uid=SOL[id]?.enviadoPor;if(!uid){PIIC[id]={faltando:true};if(ATUAL===id)abrir(id);return;}try{const d=await DB.collection(`dados/${uid}/sol`).doc(id).get();PIIC[id]=d.exists?d.data():{faltando:true};}catch(e){PIIC[id]={erro:true};}if(ATUAL===id)abrir(id);}
function abrir(id){const s=SOL[id];if(!s)return;ATUAL=id;const m=MON[id]||{};const l=lojaDe(s.loja);const st=situacao(s);const pode=EDITOR&&!!DB;const p=PIIC[id];
  const resp=(t,v)=>`<div class="resp-lida"><span>${t}</span><b>${esc(v)}</b></div>`;
  const piiHtml=!EDITOR?'<p class="trava">Os dados pessoais do solicitante (RG, CPF, nascimento, telefone, nome da mãe) ficam visíveis só para o time de monitoramento.</p>'
    :!p?'<p class="trava">Carregando os dados do solicitante…</p>':p.erro?'<p class="trava">Não foi possível ler os dados do solicitante.</p>':p.faltando?'<p class="trava">Os dados pessoais desta solicitação não foram encontrados.</p>'
    :`<div class="pii"><div><small>RG</small>${esc(p.rg)}</div><div><small>Emissão do RG</small>${fD(p.rgEmissao)}, ${esc(p.rgUf)}</div><div><small>CPF</small>${esc(fCPF(p.cpf))}</div><div><small>Nascimento</small>${fD(p.nascimento)}</div><div><small>Naturalidade</small>${esc(p.naturalidade)}</div><div><small>Telefone</small>${esc(fTel(p.telefone))}</div><div style="grid-column:1/-1"><small>Nome da mãe</small>${esc(p.mae)}</div></div>`;
  const hist=(m.hist||[]).slice().reverse();const dis=pode?'':' disabled';
  const sn=(name,v)=>`<span class="op">${Object.entries(SN).map(([k,t])=>`<label><input type="radio" name="${name}" value="${k}"${v===k?' checked':''}${dis}><span>${t}</span></label>`).join('')}</span>`;
  $('#dlg').innerHTML=`<form id="fMon" novalidate>
  <div class="dl-top"><div><h3 id="dlgTit">${esc(l?.nome||'')}: furto em ${fD(s.data)} às ${esc(s.hora)}</h3><p>${esc(st.t)}.</p></div><button type="button" class="fechar" data-fechar>Fechar</button></div>
  <div class="dl-body">
   <p class="parte">Etapa 1, a loja</p>
   <section class="bloco"><div class="resumo"><div><small>Loja</small>${esc(l?.nome)} (${s.loja})</div><div><small>Solicitante</small>${esc(s.nome)}</div><div><small>Enviado por</small><span data-uid="${esc(s.enviadoPor||'')}">${esc(NOMES[s.enviadoPor]||'')}</span></div><div><small>Enviado em</small>${fDH(s.enviadoEm)}</div></div>
    ${piiHtml}
    ${resp('11. Data da ocorrência',fD(s.data))}${resp('12. Hora da ocorrência',s.hora)}${resp('13. Forma de entrada dos suspeitos',FORMAS[s.forma]||s.forma)}${resp('14. Houve dano patrimonial?',SN[s.dano]||'—')}${resp('15. Houve confirmação por imagem (CFTV) dos fatos?',SN[s.cftv]||'—')}${resp('16. A ação foi presenciada por associados da loja?',SN[s.presenciada]||'—')}</section>
   <p class="parte">Etapa 2, o monitoramento</p>
   <section class="bloco"><header><h3>Boletim e ajuste</h3><p>${pode?'Registre conforme o Jurídico e o controle de estoque responderem.':'Somente o time de monitoramento edita esta etapa.'}</p></header>
    <div class="pg"><span class="t">Já foi aberto B.O. pelo Jurídico?${m.boEm?`<span class="h">Registrado em ${fD(m.boEm)}</span>`:''}</span>${sn('boAberto',m.boAberto)}</div>
    <div class="pg"><label class="t" for="boNum">Número do B.O.<span class="h">Obrigatório quando o B.O. foi aberto.</span></label><input id="boNum" name="boNum" maxlength="40" value="${esc(m.boNum||'')}"${dis}></div>
    <div class="pg"><span class="t">Solicitado ajuste ao controle de estoque?${m.ajusteEm?`<span class="h">Registrado em ${fD(m.ajusteEm)}</span>`:''}</span>${sn('ajuste',m.ajuste)}</div>
    <div style="padding:12px 16px 16px;border-top:1px solid var(--line)"><label class="campo">Observações<textarea name="obs" maxlength="1000"${dis}>${esc(m.obs||'')}</textarea></label></div></section>
   ${hist.length?`<section class="bloco"><header><h3>Histórico</h3></header><ol class="hist" style="padding-top:10px">${hist.map(h=>`<li>${esc(h.txt)}<small>${fDH(h.em)}${h.por?`, <span data-uid="${esc(h.por)}">${esc(NOMES[h.por]||'')}</span>`:''}</small></li>`).join('')}</ol></section>`:''}
  </div>
  <div class="dl-pe"><span class="msg" id="mMsg"></span>${pode?'<button class="btn pri" type="submit" id="mSalvar">Salvar etapa 2</button>':''}</div></form>`;
  if(!$('#dlg').open)$('#dlg').showModal();
  nomes([s.enviadoPor,...(m.hist||[]).map(h=>h.por)].filter(Boolean));
  if(EDITOR&&!p)carregarPII(id);}
$('#dlg').addEventListener('submit',async e=>{e.preventDefault();const id=ATUAL,f=e.target,antes=MON[id]||{};const msg=$('#mMsg');msg.className='msg erro';
  const novo={boAberto:f.elements.boAberto.value||'',boNum:String(f.elements.boNum.value||'').trim(),ajuste:f.elements.ajuste.value||'',obs:String(f.elements.obs.value||'').trim()};
  if(novo.boAberto==='s'&&!novo.boNum){msg.textContent='Informe o número do B.O.';f.elements.boNum.focus();return;}
  if(novo.ajuste==='s'&&novo.boAberto!=='s'){msg.textContent='O ajuste de estoque é pedido com o B.O. em mãos. Registre o B.O. primeiro.';return;}
  const agora=new Date().toISOString(),hoje=HOJE,txt=[];
  if(novo.boAberto!==(antes.boAberto||''))txt.push(`B.O. aberto pelo Jurídico: ${SN[novo.boAberto]||'—'}`);
  if(novo.boNum!==(antes.boNum||''))txt.push(`Número do B.O.: ${novo.boNum||'—'}`);
  if(novo.ajuste!==(antes.ajuste||''))txt.push(`Ajuste solicitado ao controle de estoque: ${SN[novo.ajuste]||'—'}`);
  if(novo.obs!==(antes.obs||''))txt.push('Observações atualizadas');
  if(!txt.length){msg.className='msg';msg.textContent='Nada mudou.';return;}
  const doc={...antes,...novo,loja:SOL[id].loja,atualizadoEm:agora,atualizadoPor:MEU_ID,
    boEm:novo.boAberto==='s'?(antes.boAberto==='s'?antes.boEm:hoje):'',ajusteEm:novo.ajuste==='s'?(antes.ajuste==='s'?antes.ajusteEm:hoje):'',
    hist:[...(antes.hist||[]),{em:agora,por:MEU_ID,txt:txt.join('; ')+'.'}].slice(-60)};
  const b=$('#mSalvar');b.disabled=true;b.textContent='Salvando…';
  try{await DB.collection('monitoramento').doc(id).set(doc);MON[id]=doc;abrir(id);toast('Etapa 2 salva.');}
  catch(err){b.disabled=false;b.textContent='Tentar de novo';msg.textContent=err&&err.code==='not_granted'?'Somente o time de monitoramento pode salvar esta etapa.':'Não foi possível salvar. Tente de novo.';}});
$('#dlg').addEventListener('click',e=>{if(e.target.closest('[data-fechar]'))$('#dlg').close();});
$('#dlg').addEventListener('close',()=>{ATUAL=null;});

/* ===== utilidades ===== */
function toast(t){const el=document.createElement('div');el.textContent=t;el.setAttribute('role','status');el.style.cssText='position:fixed;left:50%;bottom:calc(20px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:#0E1014;color:#fff;padding:10px 16px;border-radius:10px;font-weight:700;z-index:50;box-shadow:0 0 0 2px #FE5000';document.body.appendChild(el);setTimeout(()=>el.remove(),3500);}
async function nomes(ids){if(!USER||!ids.length)return;const falta=[...new Set(ids)].filter(i=>!(i in NOMES));
  if(falta.length){try{const ps=await USER.profiles(falta);for(const i of falta)NOMES[i]=ps[i]?.name||'Alguém';}catch(e){for(const i of falta)NOMES[i]='Alguém';}}
  document.querySelectorAll('[data-uid]').forEach(el=>{if(el.dataset.uid)el.textContent=NOMES[el.dataset.uid]||'Alguém';});}

/* ===== eventos ===== */
document.addEventListener('click',e=>{if(e.target.closest('dialog'))return;
  const tb=e.target.closest('[data-tab]');if(tb){irPara(tb.dataset.tab);return;}
  const ir=e.target.closest('[data-ir]');if(ir){if(ir.dataset.sit!=null)S.sit=ir.dataset.sit;S.loja=null;irPara(ir.dataset.ir);return;}
  if(e.target.closest('[data-limpar]')){Object.assign(S,{loja:null,dist:'',sit:''});render();return;}
  const so_=e.target.closest('[data-sol]');if(so_){abrir(so_.dataset.sol);return;}
  const lj=e.target.closest('[data-loja]');if(lj&&!e.target.closest('form')){const n=+lj.dataset.loja;S.loja=S.loja===n&&S.view==='bo'&&S.tab==='solicitacoes'?null:n;S.sit='';irPara('solicitacoes');}});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('.blip')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
document.addEventListener('change',e=>{const f=e.target.dataset.f;if(!f)return;S[f]=f==='loja'?(e.target.value?+e.target.value:null):e.target.value;render();});

/* ===== base ===== */
async function ligar(){
  try{DB=window.claude&&window.claude.use?await window.claude.use('db'):null;}catch(e){DB=null;}
  if(!DB){ST.sol='semdb';ALR_ST='semdb';REG_ST='semdb';CH_ST='semdb';PES_ST='semdb';DIR_ST='semdb';PRES_ST='semdb';render();return;}
  try{USER=await window.claude.use('user');if(USER){MEU_ID=await USER.id();PLAT_ESC=await USER.can('data.write');PLAT_EDIT=await USER.canEdit();DONO=await USER.isOwner();const me=await USER.me();NOME_EU=me?.name||'';calcPerfil();render();}}catch(e){}
  const t=setTimeout(()=>{if(ST.sol==='carregando'){ST.sol='erro';ST.cod='sem resposta';render();}},10000);
  const LOJA=AUTHV()&&PERFIL==='lojas',FIL=filialEu();window.VIGIA_CONTAR?.(S.view);
  const qSol=LOJA?(FIL?DB.collection('solicitacoes').where('loja','==',FIL):DB.collection('solicitacoes').where('enviadoPor','==',MEU_ID)):DB.collection('solicitacoes');
  qSol.onSnapshot(snap=>{clearTimeout(t);const O={};snap.docs.forEach(d=>{if(d.exists)O[d.id]={...d.data(),id:d.id};});SOL=O;ST.sol='ok';render();},
    err=>{clearTimeout(t);ST.sol='erro';ST.cod=(err&&err.code)||'';render();});
  if(!LOJA||FIL)(LOJA?DB.collection('monitoramento').where('loja','==',FIL):DB.collection('monitoramento')).onSnapshot(snap=>{const B={};snap.docs.forEach(d=>{if(d.exists)B[d.id]=d.data();});MON=B;render();if(ATUAL&&$('#dlg').open&&!document.activeElement?.closest?.('#fMon'))abrir(ATUAL);},()=>{});
  const docs=s=>{const O={};s.docs.forEach(d=>{if(d.exists)O[d.id]=d.data();});return O;};
  if(LOJA){DB.collection('diretorio').doc('atual').onSnapshot(d=>{DIR=d.exists?d.data():{};DIR_ST='ok';render();},()=>{DIR_ST='erro';render();});
    DB.collection('diretorio').doc('fotos').onSnapshot(d=>{DIRF=d.exists?(d.data().lojas||{}):{};render();},()=>{});ALR_ST='ok';REG_ST='ok';PRES_ST='ok';return;}
  if(AUTHV()){if(PERFIL==='moderador')DB.collection('usuarios').onSnapshot(s=>{USU=docs(s);USU_ST='ok';Object.entries(USU).forEach(([id,u])=>{if(u.nome)NOMES[id]=u.nome;});render();},()=>{USU_ST='erro';render();});}
  else DB.collection('perfis').onSnapshot(s=>{PERFIS=docs(s);calcPerfil();render();},()=>{});
  DB.collection('alarmes').onSnapshot(s=>{LOTES=docs(s);ALR_ST='ok';montarAlarmes();render();},()=>{ALR_ST='erro';render();});
  DB.collection('alarmes_manual').onSnapshot(s=>{MANU=docs(s);montarAlarmes();render();},()=>{});
  DB.collection('alarmes_zonas').onSnapshot(s=>{ZDOCS=docs(s);montarZonas();render();},()=>{});
  DB.collection('config').doc('centrais').onSnapshot(d=>{CENT=d.exists?(d.data().lista||{}):{};montarAlarmes();montarZonas();render();},()=>{});
  DB.collection('patrimonio').onSnapshot(s=>{PAT=docs(s);render();},()=>{});
  DB.collection('registros').onSnapshot(s=>{REG=docs(s);REG_ST='ok';montarReg();render();if(S.regAtual&&$('#dlg3').open&&!document.activeElement?.closest?.('#dlg3'))abrirReg(S.regAtual);},()=>{REG_ST='erro';render();});
  DB.collection('chamados').onSnapshot(s=>{CHDOCS=docs(s);montarCham();render();},()=>{CH_ST='erro';render();});
  DB.collection('config').doc('procedimentos').onSnapshot(d=>{PROCS=d.exists?d.data():null;render();},()=>{});
  assinarContatos();
  DB.collection('preservacao').onSnapshot(s=>{const O={};s.docs.forEach(d=>{if(d.exists)O[d.id]=d.data();});PRES=O;PRES_ST='ok';render();if(S.pAtual&&$('#dlg4').open&&!S.pEtapa&&PRES[S.pAtual])abrirPr(S.pAtual);},()=>{PRES_ST='erro';render();});
  DB.collection('diretorio').doc('atual').onSnapshot(d=>{DIR=d.exists?d.data():{};DIR_ST='ok';render();sincDir();if($('#dlg2').open&&S.kCard&&$('#dlg2 [data-kcard]'))abrirCartao(S.kCard);},()=>{DIR_ST='erro';render();});
  DB.collection('diretorio').doc('fotos').onSnapshot(d=>{DIRF=d.exists?(d.data().lojas||{}):{};render();},()=>{});
  try{ASSETS=await window.claude.use('assets');}catch(e){ASSETS=null;}
}
lerHash();render();ligar();
})();
