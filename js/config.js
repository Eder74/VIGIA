/* VIGIA - configuração.
   Este arquivo vai para o GitHub: não coloque senha nenhuma aqui.
   A configuração web do Firebase não é senha; o acesso é controlado pelo login e pelas regras (firestore.rules).
   As senhas das pessoas ficam no Firebase Authentication, nunca no VIGIA. */
window.VIGIA_CONFIG = {
  // 'firebase' : uso real pela equipe, com login por e-mail e senha e liberação pelo Moderador (igual ao S.E.N.N.A.).
  // 'local'    : só para testar as telas; os dados ficam no navegador de quem abriu e não são vistos por mais ninguém.
  backend: 'firebase',

  local: { nome: 'Moderador (modo local)' },

  // Só aceita pedido de acesso com e-mail deste domínio. Deixe '' para aceitar qualquer e-mail.
  dominioPermitido: 'lojadomecanico.com.br',

  // Projeto Firebase do VIGIA (vigia---monitoramento). NÃO apague estes valores: sem eles o site não abre.
  // Origem:
  // Configurações do projeto > Seus apps > App da Web.
  firebase: {
    apiKey: 'AIzaSyBvgpfBE44fEthsLieaOPjmu2Zj_yeo6gk',
    authDomain: 'vigia---monitoramento.firebaseapp.com',
    projectId: 'vigia---monitoramento',
    storageBucket: 'vigia---monitoramento.firebasestorage.app',
    messagingSenderId: '856795088913',
    appId: '1:856795088913:web:2afd483462ad5ac21dc9b0'
  }
};
