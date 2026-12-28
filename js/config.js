/* VIGIA - configuração.
   Este arquivo vai para o GitHub: não coloque senha nenhuma aqui.
   A configuração web do Firebase não é senha; o acesso é controlado pelo login e pelas regras (firestore.rules). */
window.VIGIA_CONFIG = {
  // 'local'    : testa no próprio navegador, sem login (os dados ficam só neste computador).
  // 'firebase' : uso real pela equipe, com login e perfis.
  backend: 'local',

  local: { nome: 'Moderador (modo local)' },

  // Login usado no modo 'firebase': 'microsoft' (conta corporativa) ou 'google'.
  login: 'microsoft',
  microsoftTenant: '',                  // opcional: ID do locatário Microsoft da empresa
  dominioPermitido: 'lojadomecanico.com.br',

  // E-mails que são sempre Moderador (dono do VIGIA). Os demais perfis são dados na tela Perfis de acesso.
  donos: ['seu.email@lojadomecanico.com.br'],

  // Copie do console do Firebase: Configurações do projeto > Seus apps > App da Web.
  firebase: {
    apiKey: '',
    authDomain: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: ''
  }
};
