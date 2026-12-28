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

  // Copie do console do projeto Firebase do VIGIA (não o do S.E.N.N.A.):
  // Configurações do projeto > Seus apps > App da Web.
  firebase: {
    apiKey: '',
    authDomain: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: ''
  }
};
