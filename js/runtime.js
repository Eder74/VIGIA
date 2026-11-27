/* VIGIA - camada de dados para GitHub Pages.
   Entrega ao app a mesma interface usada no claude.ai: claude.use('db' | 'user' | 'assets').
   backend 'local'    : dados neste navegador (teste, uma pessoa só).
   backend 'firebase' : dados no Firebase, com login e perfis (uso real pela equipe). */
(function () {
  'use strict';
  var CFG = window.VIGIA_CONFIG || {};
  var clone = function (v) { return v == null ? v : JSON.parse(JSON.stringify(v)); };
  var rid = function () { return Math.random().toString(36).slice(2) + Date.now().toString(36); };

  /* ---------- backend local (localStorage) ---------- */
  function criarLocal() {
    var KEY = 'vigia:db', AK = 'vigia:img:', store = {};
    try { store = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { store = {}; }
    var subs = new Set();
    function salvar() {
      try { localStorage.setItem(KEY, JSON.stringify(store)); }
      catch (e) { throw { code: 'quota_exceeded', message: 'O armazenamento deste navegador está cheio.' }; }
    }
    function avisar() { subs.forEach(function (f) { setTimeout(f, 0); }); }
    window.addEventListener('storage', function (e) {
      if (e.key === KEY) { try { store = JSON.parse(e.newValue || '{}'); } catch (_) {} avisar(); }
    });
    function snapDoc(p) { return { id: p.split('/').pop(), exists: p in store, data: function () { return clone(store[p]); } }; }
    function docsDe(c) { return Object.keys(store).filter(function (p) { return p.slice(0, p.lastIndexOf('/')) === c; }).map(snapDoc); }
    function docRef(p) {
      return {
        id: p.split('/').pop(),
        get: async function () { return snapDoc(p); },
        set: async function (d) { store[p] = clone(d); salvar(); avisar(); },
        update: async function (d) { store[p] = Object.assign({}, store[p] || {}, clone(d)); salvar(); avisar(); },
        delete: async function () { delete store[p]; salvar(); avisar(); },
        onSnapshot: function (cb) { var f = function () { cb(snapDoc(p)); }; subs.add(f); setTimeout(f, 0); return function () { subs.delete(f); }; }
      };
    }
    function colRef(c) {
      return {
        doc: function (id) { return docRef(c + '/' + (id || rid())); },
        get: async function () { return { docs: docsDe(c) }; },
        onSnapshot: function (cb) { var f = function () { cb({ docs: docsDe(c) }); }; subs.add(f); setTimeout(f, 0); return function () { subs.delete(f); }; }
      };
    }
    var nome = (CFG.local && CFG.local.nome) || 'Usuário local';
    window.VIGIA_ASSET_URL = function (id) { try { return localStorage.getItem(AK + id) || ''; } catch (e) { return ''; } };
    return {
      db: { collection: colRef },
      user: {
        id: async function () { return 'local'; }, isOwner: async function () { return true; }, canEdit: async function () { return true; },
        can: async function () { return true; }, me: async function () { return { id: 'local', name: nome, email: null }; },
        profiles: async function (ids) { var o = {}; ids.forEach(function (i) { o[i] = { id: i, name: i === 'local' ? nome : '' }; }); return o; },
        search: async function () { return [{ id: 'local', name: nome }]; }
      },
      assets: {
        upload: async function (blob) {
          var url = await new Promise(function (ok, ko) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = ko; r.readAsDataURL(blob); });
          var id = rid();
          try { localStorage.setItem(AK + id, url); } catch (e) { throw { code: 'quota_exceeded' }; }
          return { id: id, url: '', sizeBytes: blob.size, contentType: blob.type };
        }
      }
    };
  }

  /* ---------- backend Firebase ---------- */
  function script(src) {
    return new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { ko(new Error('script ' + src)); }; document.head.appendChild(s); });
  }
  function telaLogin(auth, erro) {
    var el = document.getElementById('vigia-login');
    if (!el) { el = document.createElement('div'); el.id = 'vigia-login'; document.body.appendChild(el); }
    var prov = CFG.login === 'google' ? 'Google' : 'Microsoft';
    el.innerHTML = '<div class="vl-caixa"><div class="vl-marca">VIGIA</div><p>Central de monitoramento de Controle e Prevenção.</p>' +
      '<button type="button" class="btn pri" id="vl-entrar">Entrar com a conta ' + prov + '</button>' +
      (erro ? '<p class="vl-erro"></p>' : '') + '<small>Loja do Mecânico. Lugar de quem faz.</small></div>';
    if (erro) el.querySelector('.vl-erro').textContent = erro;
    el.querySelector('#vl-entrar').onclick = function () {
      var p;
      if (CFG.login === 'google') p = new firebase.auth.GoogleAuthProvider();
      else { p = new firebase.auth.OAuthProvider('microsoft.com'); if (CFG.microsoftTenant) p.setCustomParameters({ tenant: CFG.microsoftTenant }); }
      auth.signInWithPopup(p).catch(function (e) { telaLogin(auth, 'Não foi possível entrar: ' + (e && e.message || 'tente de novo.')); });
    };
  }
  function erroDe(e) { return { code: e && e.code === 'permission-denied' ? 'not_granted' : (e && e.code) || 'erro', message: e && e.message }; }
  async function criarFirebase() {
    var V = 'https://www.gstatic.com/firebasejs/10.12.2/';
    await script(V + 'firebase-app-compat.js');
    await Promise.all([script(V + 'firebase-auth-compat.js'), script(V + 'firebase-firestore-compat.js'), script(V + 'firebase-storage-compat.js')]);
    firebase.initializeApp(CFG.firebase);
    var auth = firebase.auth(), fs = firebase.firestore(), st = firebase.storage();
    fs.settings({ ignoreUndefinedProperties: true });
    var u = await new Promise(function (res) {
      auth.onAuthStateChanged(function (x) { if (x) res(x); else telaLogin(auth); });
    });
    var lg = document.getElementById('vigia-login'); if (lg) lg.remove();
    var email = String(u.email || '').toLowerCase();
    var dominio = String(CFG.dominioPermitido || '').toLowerCase();
    if (dominio && !email.endsWith('@' + dominio)) { await auth.signOut(); telaLogin(auth, 'Use o e-mail corporativo @' + dominio + '.'); return new Promise(function () {}); }
    var nome = u.displayName || u.email || 'Sem nome';
    try { await fs.collection('usuarios').doc(u.uid).set({ name: nome, email: email, ultimoAcesso: new Date().toISOString() }, { merge: true }); } catch (e) {}
    var perfil = null;
    try { var pd = await fs.collection('perfis').doc(u.uid).get(); perfil = pd.exists ? pd.data().perfil : null; } catch (e) {}
    var dono = (CFG.donos || []).map(function (x) { return String(x).toLowerCase(); }).indexOf(email) >= 0;
    var top = document.querySelector('.top-in');
    if (top && !document.getElementById('vl-sair')) {
      var b = document.createElement('button'); b.id = 'vl-sair'; b.type = 'button'; b.className = 'vl-sair'; b.textContent = 'Sair';
      b.onclick = function () { auth.signOut().then(function () { location.reload(); }); }; top.appendChild(b);
    }
    var wrap = function (d) { return { id: d.id, exists: d.exists, data: function () { return d.data(); } }; };
    function docRef(ref) {
      return {
        id: ref.id,
        get: async function () { try { return wrap(await ref.get()); } catch (e) { throw erroDe(e); } },
        set: function (d) { return ref.set(d).catch(function (e) { throw erroDe(e); }); },
        update: function (d) { return ref.set(d, { merge: true }).catch(function (e) { throw erroDe(e); }); },
        delete: function () { return ref.delete().catch(function (e) { throw erroDe(e); }); },
        onSnapshot: function (cb, err) { return ref.onSnapshot(function (s) { cb(wrap(s)); }, function (e) { if (err) err(erroDe(e)); }); }
      };
    }
    function colRef(c) {
      var r = fs.collection(c);
      return {
        doc: function (id) { return docRef(id ? r.doc(id) : r.doc()); },
        get: async function () { try { var s = await r.get(); return { docs: s.docs.map(wrap) }; } catch (e) { throw erroDe(e); } },
        onSnapshot: function (cb, err) { return r.onSnapshot(function (s) { cb({ docs: s.docs.map(wrap) }); }, function (e) { if (err) err(erroDe(e)); }); }
      };
    }
    var cacheUs = null;
    async function usuarios() { if (!cacheUs) { var s = await fs.collection('usuarios').get(); cacheUs = s.docs.map(function (d) { return { id: d.id, name: d.data().name || '' }; }); setTimeout(function () { cacheUs = null; }, 60000); } return cacheUs; }
    var semAc = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
    return {
      db: { collection: colRef },
      user: {
        id: async function () { return u.uid; },
        isOwner: async function () { return dono; },
        canEdit: async function () { return dono || perfil === 'moderador' || perfil === 'vigia'; },
        can: async function () { return perfil !== 'sentinela'; },
        me: async function () { return { id: u.uid, name: nome, email: email }; },
        profiles: async function (ids) { var L = []; try { L = await usuarios(); } catch (e) {} var o = {}; ids.forEach(function (i) { var x = L.find(function (y) { return y.id === i; }); o[i] = { id: i, name: x ? x.name : '' }; }); return o; },
        search: async function (q) { var L = []; try { L = await usuarios(); } catch (e) {} q = semAc(q); return L.filter(function (x) { return !q || semAc(x.name).indexOf(q) >= 0; }).slice(0, 8); }
      },
      assets: {
        upload: async function (blob) {
          var id = rid(), ref = st.ref('imagens/' + id + '.jpg');
          try { await ref.put(blob, { contentType: blob.type || 'image/jpeg' }); return { id: id, url: await ref.getDownloadURL(), sizeBytes: blob.size, contentType: blob.type }; }
          catch (e) { throw erroDe(e); }
        }
      }
    };
  }

  var pronto = ((CFG.backend || 'local') === 'firebase' ? criarFirebase() : Promise.resolve(criarLocal()));
  window.claude = {
    use: async function (nome) {
      try { var b = await pronto; return b[nome] || null; }
      catch (e) { console.error('VIGIA: falha ao iniciar a base', e); return null; }
    }
  };
})();
