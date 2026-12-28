/* VIGIA - camada de acesso e de dados para o GitHub Pages (mesmo modelo do S.E.N.N.A.).
   - Login com e-mail e senha pelo Firebase Authentication: a senha fica com o Google, o VIGIA nunca grava senha.
   - Cada novo acesso nasce "pendente" com o papel Lojas e só vê dados depois que o Moderador aprova (tela Usuários).
   - "Manter conectado por 30 dias" ou só nesta sessão; "Esqueci a senha" manda o link do próprio Firebase.
   - Bloquear ou trocar o papel no cadastro vale na hora, mesmo com a página aberta.
   - Contador de acessos (módulo Acessos): 1 documento por pessoa e dia em acessos/<uid>_<dia>.
   - Entrega ao app a mesma interface do claude.ai: claude.use('db' | 'user' | 'assets').
   backend 'local'    : dados neste navegador, sem login (só para testar as telas).
   backend 'firebase' : uso real pela equipe. */
(function () {
  'use strict';
  var CFG = window.VIGIA_CONFIG || {};
  var clone = function (v) { return v == null ? v : JSON.parse(JSON.stringify(v)); };
  var rid = function () { return Math.random().toString(36).slice(2) + Date.now().toString(36); };
  var lg = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var ls = function (k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
  var ss = function (k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (e) {} };
  var sg = function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var PAPEL_NOME = { moderador: 'Moderador', vigia: 'Vigia', sentinela: 'Sentinela', lojas: 'Lojas' };

  /* ---------- consultas simples (where, orderBy, limit) sobre uma lista de documentos ---------- */
  function filtra(docs, Q) {
    var out = docs.filter(function (d) {
      var v = d.data(); return Q.w.every(function (w) { var x = v && v[w[0]];
        switch (w[1]) { case '==': return x === w[2]; case '!=': return x !== w[2]; case '<': return x < w[2]; case '<=': return x <= w[2];
          case '>': return x > w[2]; case '>=': return x >= w[2]; case 'in': return (w[2] || []).indexOf(x) >= 0; case 'array-contains': return Array.isArray(x) && x.indexOf(w[2]) >= 0; default: return true; } });
    });
    if (Q.o) out.sort(function (a, b) { var x = a.data()[Q.o[0]], y = b.data()[Q.o[0]]; return (x < y ? -1 : x > y ? 1 : 0) * (Q.o[1] === 'desc' ? -1 : 1); });
    if (Q.l) out = out.slice(0, Q.l);
    return out;
  }

  /* ---------- backend local (localStorage) ---------- */
  function criarLocal() {
    var KEY = 'vigia:db', AK = 'vigia:img:', store = {};
    try { store = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { store = {}; }
    var subs = new Set();
    function salvar() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { throw { code: 'quota_exceeded', message: 'O armazenamento deste navegador está cheio.' }; } }
    function avisar() { subs.forEach(function (f) { setTimeout(f, 0); }); }
    window.addEventListener('storage', function (e) { if (e.key === KEY) { try { store = JSON.parse(e.newValue || '{}'); } catch (_) {} avisar(); } });
    function snapDoc(p) { return { id: p.split('/').pop(), exists: p in store, data: function () { return clone(store[p]); } }; }
    function docsDe(c) { return Object.keys(store).filter(function (p) { return p.slice(0, p.lastIndexOf('/')) === c; }).map(snapDoc); }
    function docRef(p) {
      return { id: p.split('/').pop(),
        get: async function () { return snapDoc(p); },
        set: async function (d) { store[p] = clone(d); salvar(); avisar(); },
        update: async function (d) { store[p] = Object.assign({}, store[p] || {}, clone(d)); salvar(); avisar(); },
        delete: async function () { delete store[p]; salvar(); avisar(); },
        onSnapshot: function (cb) { var f = function () { cb(snapDoc(p)); }; subs.add(f); setTimeout(f, 0); return function () { subs.delete(f); }; } };
    }
    function query(c, Q) {
      return { where: function (f, op, v) { return query(c, { w: Q.w.concat([[f, op, v]]), o: Q.o, l: Q.l }); },
        orderBy: function (f, d) { return query(c, { w: Q.w, o: [f, d || 'asc'], l: Q.l }); },
        limit: function (n) { return query(c, { w: Q.w, o: Q.o, l: n }); },
        get: async function () { return { docs: filtra(docsDe(c), Q) }; },
        onSnapshot: function (cb) { var f = function () { cb({ docs: filtra(docsDe(c), Q) }); }; subs.add(f); setTimeout(f, 0); return function () { subs.delete(f); }; } };
    }
    function colRef(c) { var q = query(c, { w: [] }); q.doc = function (id) { return docRef(c + '/' + (id || rid())); }; return q; }
    var nome = (CFG.local && CFG.local.nome) || 'Usuário local';
    window.VIGIA_ASSET_URL = function (id) { return lg(AK + id) || ''; };
    window.VIGIA_PERFIL = { uid: 'local', nome: nome, email: '', papel: 'moderador', filial: null, local: true };
    return {
      db: { collection: colRef },
      user: { id: async function () { return 'local'; }, isOwner: async function () { return true; }, canEdit: async function () { return true; },
        can: async function () { return true; }, me: async function () { return { id: 'local', name: nome, email: null }; },
        profiles: async function (ids) { var o = {}; ids.forEach(function (i) { o[i] = { id: i, name: i === 'local' ? nome : '' }; }); return o; },
        search: async function () { return [{ id: 'local', name: nome }]; } },
      assets: { upload: async function (blob) {
        var url = await new Promise(function (ok, ko) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = ko; r.readAsDataURL(blob); });
        var id = rid(); try { localStorage.setItem(AK + id, url); } catch (e) { throw { code: 'quota_exceeded' }; }
        return { id: id, url: '', sizeBytes: blob.size, contentType: blob.type }; } }
    };
  }

  /* ---------- tela de acesso (Entrar, Solicitar acesso, Esqueci a senha, Aguardando, Manter conectado) ---------- */
  var css = '#vx-ov{position:fixed;inset:0;z-index:2147483000;background:radial-gradient(90% 130% at 78% 40%,#1A1410 0%,#121419 50%,#0E1014 100%);display:flex;align-items:center;justify-content:center;padding:20px;font-family:Montserrat,Arial,Helvetica,sans-serif}' +
    '#vx-ov[hidden]{display:none}#vx-bx{background:#fff;color:#14161B;border-radius:14px;width:100%;max-width:390px;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.45)}' +
    '#vx-hd{background:#0E1014;color:#fff;padding:18px 20px 24px;position:relative}#vx-hd::after{content:"";position:absolute;left:0;right:0;bottom:0;height:7px;background:repeating-linear-gradient(-45deg,#FE5000 0 10px,#0E1014 10px 20px)}' +
    '#vx-hd b.m{font-family:"Roboto Slab",Georgia,serif;font-weight:800;letter-spacing:.2em;font-size:22px}#vx-hd p{margin:2px 0 0;font-size:11.5px;color:#A9AFBB}' +
    '#vx-bd{padding:20px 20px 22px;font-size:14px;line-height:1.5}#vx-bd label{display:block;font-size:12px;font-weight:700;color:#001A72;margin:10px 0 4px}' +
    '#vx-bd input{width:100%;box-sizing:border-box;height:44px;border:1px solid #CBD5E1;border-radius:8px;padding:0 10px;font-size:16px}#vx-bd input:focus{outline:2px solid #FE5000;outline-offset:1px}' +
    '#vx-bd button.p{width:100%;margin-top:14px;height:46px;border:none;border-radius:8px;background:#FE5000;color:#fff;font-weight:700;font-size:15px;cursor:pointer}#vx-bd button.p:disabled{opacity:.5}' +
    '#vx-bd button.s{background:#fff;color:#001A72;border:2px solid #001A72}#vx-bd a{color:#001A72;font-weight:700;cursor:pointer;text-decoration:underline}' +
    '#vx-msg{margin-top:10px;font-size:12.5px;min-height:16px}#vx-msg.e{color:#C42B1C}#vx-msg.o{color:#13804A}' +
    '#vx-bar{position:fixed;right:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));z-index:2147482000;background:#001A72;color:#fff;border-left:4px solid #FE5000;border-radius:8px;padding:6px 10px;font:12px Montserrat,Arial,sans-serif;display:flex;gap:10px;align-items:center;box-shadow:0 4px 14px rgba(0,0,0,.25)}' +
    '#vx-bar a{color:#FFD9C2;font-weight:700;cursor:pointer;text-decoration:none}body.vx-com-barra{padding-bottom:56px}';
  function ui() {
    if (document.getElementById('vx-ov')) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var ov = document.createElement('div'); ov.id = 'vx-ov'; ov.hidden = true;
    ov.innerHTML = '<div id="vx-bx" role="dialog" aria-modal="true" aria-labelledby="vx-t"><div id="vx-hd"><b class="m" id="vx-t">VIGIA</b><p>Central de monitoramento · Lugar de quem faz</p></div><div id="vx-bd">Carregando…</div></div>';
    document.body.appendChild(ov);
  }
  var bd = function () { ui(); document.getElementById('vx-ov').hidden = false; return document.getElementById('vx-bd'); };
  var fecharTela = function () { var o = document.getElementById('vx-ov'); if (o) o.hidden = true; };
  var msg = function (t, c) { var m = document.getElementById('vx-msg'); if (m) { m.textContent = t; m.className = c || ''; } };
  var erroTxt = function (e) { return ({ 'auth/invalid-credential': 'E-mail ou senha incorretos.', 'auth/wrong-password': 'E-mail ou senha incorretos.', 'auth/user-not-found': 'E-mail ou senha incorretos.',
    'auth/email-already-in-use': 'Este e-mail já tem acesso. Use "Entrar".', 'auth/weak-password': 'A senha precisa ter pelo menos 8 caracteres.', 'auth/invalid-email': 'E-mail inválido.',
    'auth/too-many-requests': 'Muitas tentativas. Aguarde alguns minutos.', 'auth/network-request-failed': 'Sem conexão com a internet.', 'auth/operation-not-allowed': 'O login por e-mail e senha não está ativado no Firebase.' })[e && e.code] || ('Não foi possível concluir (' + ((e && e.code) || e) + ').'); };
  var LEMBRAR_K = 'vigia_lembrar_ate', SESS_K = 'vigia_sessao', D30 = 30 * 864e5;

  function script(src) { return new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { ko(new Error('script ' + src)); }; document.head.appendChild(s); }); }
  function erroDe(e) { return { code: e && e.code === 'permission-denied' ? 'not_granted' : (e && e.code) || 'erro', message: e && e.message }; }

  async function criarFirebase() {
    var fc = CFG.firebase || {};
    if (!fc.apiKey || !fc.projectId) {
      bd().innerHTML = '<b>Falta configurar o Firebase</b><p>Preencha o bloco <code>firebase</code> do arquivo <code>js/config.js</code> com os valores do app da Web do projeto (Configurações do projeto › Seus apps) e publique de novo.</p>';
      return new Promise(function () {});
    }
    var V = 'https://www.gstatic.com/firebasejs/10.12.2/';
    await script(V + 'firebase-app-compat.js');
    await Promise.all([script(V + 'firebase-auth-compat.js'), script(V + 'firebase-firestore-compat.js'), script(V + 'firebase-storage-compat.js')]);
    firebase.initializeApp(fc);
    var auth = firebase.auth(), fs = firebase.firestore(), st = null;
    try { st = firebase.storage(); } catch (e) { st = null; }
    fs.settings({ ignoreUndefinedProperties: true });
    var dominio = String(CFG.dominioPermitido || '').toLowerCase().trim();
    var PERGUNTAR = false, EXPIROU = false, NOME_NOVO = '';

    function telaEntrar() {
      bd().innerHTML = '<b>Entrar</b><label for="vx-e">E-mail</label><input id="vx-e" type="email" autocomplete="username" inputmode="email"><label for="vx-s">Senha</label><input id="vx-s" type="password" autocomplete="current-password">' +
        '<button class="p" id="vx-go">Entrar</button><div id="vx-msg"></div><p style="margin:12px 0 0;font-size:13px">Primeiro acesso? <a id="vx-cad">Solicitar acesso</a> · <a id="vx-esq">Esqueci a senha</a></p>';
      if (EXPIROU) { EXPIROU = false; setTimeout(function () { msg('Seus 30 dias de acesso neste aparelho terminaram. Entre de novo.', 'e'); }, 0); }
      var go = async function () { var b = document.getElementById('vx-go'); b.disabled = true; msg(''); PERGUNTAR = true;
        try { await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL); } catch (e) {}
        try { await auth.signInWithEmailAndPassword(document.getElementById('vx-e').value.trim(), document.getElementById('vx-s').value); }
        catch (e) { PERGUNTAR = false; msg(erroTxt(e), 'e'); b.disabled = false; } };
      document.getElementById('vx-go').onclick = go;
      document.getElementById('vx-s').onkeydown = function (e) { if (e.key === 'Enter') go(); };
      document.getElementById('vx-cad').onclick = telaCadastro;
      document.getElementById('vx-esq').onclick = async function () { var em = document.getElementById('vx-e').value.trim(); if (!em) { msg('Digite o e-mail acima e clique de novo.', 'e'); return; }
        try { await auth.sendPasswordResetEmail(em); msg('Se o e-mail tiver acesso, chega um link para criar uma nova senha.', 'o'); } catch (e) { msg(erroTxt(e), 'e'); } };
      setTimeout(function () { var e = document.getElementById('vx-e'); if (e) e.focus(); }, 0);
    }
    function telaCadastro() {
      bd().innerHTML = '<b>Solicitar acesso</b><label for="vx-n">Nome completo</label><input id="vx-n" autocomplete="name"><label for="vx-e">E-mail corporativo</label><input id="vx-e" type="email" autocomplete="username" inputmode="email">' +
        '<label for="vx-s">Crie uma senha (mínimo 8 caracteres)</label><input id="vx-s" type="password" autocomplete="new-password">' +
        '<button class="p" id="vx-go">Solicitar</button><div id="vx-msg"></div><p style="margin:12px 0 0;font-size:13px">O Moderador libera o acesso e define o que você vê. <a id="vx-vol">Voltar</a></p>';
      document.getElementById('vx-vol').onclick = telaEntrar;
      document.getElementById('vx-go').onclick = async function () {
        var n = document.getElementById('vx-n').value.trim(), em = document.getElementById('vx-e').value.trim().toLowerCase(), s = document.getElementById('vx-s').value;
        if (n.length < 3) { msg('Informe o nome completo.', 'e'); return; }
        if (dominio && !em.endsWith('@' + dominio)) { msg('Use o e-mail corporativo @' + dominio + '.', 'e'); return; }
        if (s.length < 8) { msg('A senha precisa ter pelo menos 8 caracteres.', 'e'); return; }
        var b = document.getElementById('vx-go'); b.disabled = true; NOME_NOVO = n; PERGUNTAR = true;
        try { var c = await auth.createUserWithEmailAndPassword(em, s); try { await c.user.updateProfile({ displayName: n }); } catch (e) {} }
        catch (e) { PERGUNTAR = false; msg(erroTxt(e), 'e'); b.disabled = false; } };
    }
    function telaAguardando(stt) {
      bd().innerHTML = stt === 'bloqueado' ? '<b>Acesso bloqueado</b><p>O Moderador bloqueou este acesso. Fale com a Prevenção de Perdas.</p><a id="vx-out">Sair</a>'
        : '<b>Aguardando liberação</b><p>Seu pedido foi registrado. Assim que o Moderador aprovar, esta página abre sozinha.</p><a id="vx-out">Sair</a>';
      document.getElementById('vx-out').onclick = function () { ls(LEMBRAR_K, null); auth.signOut(); };
    }
    function perguntarLembrar() {
      return new Promise(function (ok) {
        bd().innerHTML = '<b>Manter conectado?</b><p style="margin:6px 0 0">Quer continuar conectado neste aparelho pelos próximos 30 dias?</p>' +
          '<p style="margin:6px 0 0;font-size:12.5px;color:#5C6270">Em computador compartilhado (balcão, loja, sala de reunião), escolha <b>Não</b>: o acesso termina quando o navegador fechar.</p>' +
          '<button class="p" id="vx-sim">Sim, manter por 30 dias</button><button class="p s" id="vx-nao">Não, só nesta sessão</button><div id="vx-msg"></div>';
        document.getElementById('vx-sim').onclick = function () { ls(LEMBRAR_K, String(Date.now() + D30)); ss(SESS_K, null); ok(); };
        document.getElementById('vx-nao').onclick = async function () { try { await auth.setPersistence(firebase.auth.Auth.Persistence.SESSION); } catch (e) {} ls(LEMBRAR_K, null); ss(SESS_K, '1'); ok(); };
        document.getElementById('vx-sim').focus();
      });
    }
    function barra(P) {
      if (document.getElementById('vx-bar')) return; ui();
      var b = document.createElement('div'); b.id = 'vx-bar';
      b.innerHTML = '<span>' + esc(P.nome || P.email) + ' · ' + esc(PAPEL_NOME[P.papel] || P.papel) + (P.filial ? ' · filial ' + esc(P.filial) : '') + '</span>' + (P.papel === 'moderador' ? '<a href="#acessos">Usuários</a>' : '') + '<a id="vx-sair">Sair</a>';
      document.body.appendChild(b); document.body.classList.add('vx-com-barra');
      document.getElementById('vx-sair').onclick = function () { ls(LEMBRAR_K, null); ss(SESS_K, null); auth.signOut().then(function () { location.reload(); }); };
    }

    /* espera alguém entrar e ter o cadastro aprovado */
    var P = await new Promise(function (resolve) {
      var parar = null;
      auth.onAuthStateChanged(async function (u) {
        if (parar) { parar(); parar = null; }
        if (!u) { telaEntrar(); return; }
        var ate = +lg(LEMBRAR_K) || 0;
        if (!PERGUNTAR && !sg(SESS_K) && ate && ate < Date.now()) { ls(LEMBRAR_K, null); EXPIROU = true; await auth.signOut(); return; }
        var ref = fs.collection('usuarios').doc(u.uid);
        try {
          var d = await ref.get();
          if (!d.exists) await ref.set({ nome: NOME_NOVO || u.displayName || '', email: String(u.email || '').toLowerCase(), status: 'pendente', papel: 'lojas', criadoEm: new Date().toISOString() });
        } catch (e) { bd().innerHTML = '<b>Não foi possível abrir o seu cadastro</b><p>' + esc(erroTxt(e)) + ' Confira se as regras do arquivo firestore.rules foram publicadas no Firebase.</p><a id="vx-out">Sair</a>'; document.getElementById('vx-out').onclick = function () { auth.signOut(); }; return; }
        var primeira = true;
        parar = ref.onSnapshot(async function (s) {
          var x = s.data() || {};
          if (x.status !== 'aprovado') { if (!primeira) { location.reload(); return; } telaAguardando(x.status); primeira = false; return; }
          if (!primeira) { location.reload(); return; }   /* papel, filial ou status mudou: recarrega com o perfil novo */
          primeira = false;
          if (PERGUNTAR) { PERGUNTAR = false; await perguntarLembrar(); }
          fecharTela();
          resolve({ uid: u.uid, nome: x.nome || u.displayName || '', email: x.email || u.email || '', papel: PAPEL_NOME[x.papel] ? x.papel : 'lojas', filial: Number.isInteger(+x.filial) && +x.filial > 0 ? +x.filial : null });
        }, function (e) { bd().innerHTML = '<b>Não foi possível ler o seu cadastro</b><p>' + esc(erroTxt(e)) + '</p>'; });
      });
    });
    window.VIGIA_PERFIL = P; barra(P);

    /* contador de acessos: quem, qual módulo e a hora; nada do conteúdo. Voltar ao mesmo módulo em menos de 5 minutos não conta.
       Com 1 minuto de tela à vista, soma também o uso. Falha aqui nunca atrapalha o VIGIA. */
    var TIMER = null;
    window.VIGIA_CONTAR = function (mod) {
      try {
        if (!mod || mod === 'inicio' || window.top !== window) return;
        var k = 'vx_ac_' + P.uid + '_' + mod, ag = Date.now(); if (ag - (+lg(k) || 0) < 3e5) return; ls(k, String(ag));
        var d = new Date(), dia = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        var ref = fs.collection('acessos').doc(P.uid + '_' + dia), inc = firebase.firestore.FieldValue.increment;
        var quem = { uid: P.uid, dia: dia, nome: String(P.nome || P.email || '').slice(0, 80), papel: P.papel, filial: P.filial || null };
        var m = {}; m[mod] = { n: inc(1) }; var h = {}; h[d.getHours()] = inc(1);
        ref.set(Object.assign({}, quem, { m: m, h: h }), { merge: true }).catch(function (e) { ls(k, null); console.warn('Acesso não contado:', e && e.code); });
        clearInterval(TIMER); var s = 0;
        TIMER = setInterval(function () { if (document.visibilityState !== 'visible') return; s += 5; if (s < 60) return; clearInterval(TIMER);
          var mu = {}; mu[mod] = { u: inc(1) }; ref.set(Object.assign({}, quem, { m: mu }), { merge: true }).catch(function () {}); }, 5000);
      } catch (e) { console.warn('Acesso não contado:', e); }
    };

    var wrap = function (d) { return { id: d.id, exists: d.exists, data: function () { return d.data(); } }; };
    function docRef(ref) {
      return { id: ref.id,
        get: async function () { try { return wrap(await ref.get()); } catch (e) { throw erroDe(e); } },
        set: function (d) { return ref.set(d).catch(function (e) { throw erroDe(e); }); },
        update: function (d) { return ref.set(d, { merge: true }).catch(function (e) { throw erroDe(e); }); },
        delete: function () { return ref.delete().catch(function (e) { throw erroDe(e); }); },
        onSnapshot: function (cb, err) { return ref.onSnapshot(function (s) { cb(wrap(s)); }, function (e) { if (err) err(erroDe(e)); }); } };
    }
    function query(q, col) {
      var o = {
        where: function (f, op, v) { return query(q.where(f, op, v)); },
        orderBy: function (f, d) { return query(q.orderBy(f, d || 'asc')); },
        limit: function (n) { return query(q.limit(n)); },
        get: async function () { try { var s = await q.get(); return { docs: s.docs.map(wrap) }; } catch (e) { throw erroDe(e); } },
        onSnapshot: function (cb, err) { return q.onSnapshot(function (s) { cb({ docs: s.docs.map(wrap) }); }, function (e) { if (err) err(erroDe(e)); }); } };
      if (col) o.doc = function (id) { return docRef(id ? col.doc(id) : col.doc()); };
      return o;
    }
    var colRef = function (c) { var r = fs.collection(c); return query(r, r); };
    var cacheUs = null;
    async function usuarios() { if (P.papel === 'lojas') return []; if (!cacheUs) { var s = await fs.collection('usuarios').get(); cacheUs = s.docs.map(function (d) { return { id: d.id, name: d.data().nome || d.data().email || '' }; }); setTimeout(function () { cacheUs = null; }, 60000); } return cacheUs; }
    var semAc = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
    window.VIGIA_AUTH = { sair: function () { ls(LEMBRAR_K, null); return auth.signOut(); } };
    return {
      db: { collection: colRef },
      user: {
        id: async function () { return P.uid; },
        isOwner: async function () { return P.papel === 'moderador'; },
        canEdit: async function () { return P.papel === 'moderador' || P.papel === 'vigia'; },
        can: async function () { return P.papel !== 'sentinela'; },
        me: async function () { return { id: P.uid, name: P.nome, email: P.email }; },
        profiles: async function (ids) { var L = []; try { L = await usuarios(); } catch (e) {} var o = {}; ids.forEach(function (i) { var x = L.find(function (y) { return y.id === i; }); o[i] = { id: i, name: x ? x.name : (i === P.uid ? P.nome : '') }; }); return o; },
        search: async function (q) { var L = []; try { L = await usuarios(); } catch (e) {} q = semAc(q); return L.filter(function (x) { return !q || semAc(x.name).indexOf(q) >= 0; }).slice(0, 8); }
      },
      assets: st ? { upload: async function (blob) { var id = rid(), ref = st.ref('imagens/' + id + '.jpg');
        try { await ref.put(blob, { contentType: blob.type || 'image/jpeg' }); return { id: id, url: await ref.getDownloadURL(), sizeBytes: blob.size, contentType: blob.type }; } catch (e) { throw erroDe(e); } } } : null
    };
  }

  var pronto = ((CFG.backend || 'local') === 'firebase' ? criarFirebase() : Promise.resolve(criarLocal()));
  window.claude = { use: async function (nome) { try { var b = await pronto; return b[nome] || null; } catch (e) { console.error('VIGIA: falha ao iniciar a base', e); return null; } } };
})();
