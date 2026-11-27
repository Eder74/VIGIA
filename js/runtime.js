/* VIGIA - camada Firebase para GitHub Pages.
   Login por e-mail/senha. Contas são criadas manualmente pelo Moderador
   no Firebase Authentication; não existe cadastro público no aplicativo. */
(function () {
  'use strict';
  var CFG = window.VIGIA_CONFIG || {};
  var clone = function (v) { return v == null ? v : JSON.parse(JSON.stringify(v)); };
  var rid = function () { return Math.random().toString(36).slice(2) + Date.now().toString(36); };

  function script(src) {
    return new Promise(function (ok, ko) {
      var s = document.createElement('script');
      s.src = src; s.onload = ok; s.onerror = function () { ko(new Error('Não foi possível carregar Firebase: ' + src)); };
      document.head.appendChild(s);
    });
  }
  function telaLogin(auth, erro) {
    var el = document.getElementById('vigia-login');
    if (!el) { el = document.createElement('div'); el.id = 'vigia-login'; document.body.appendChild(el); }
    el.innerHTML = `
      <style>
        #vigia-login{position:fixed;inset:0;z-index:9999;background:#101216;display:grid;place-items:center;padding:20px;font-family:Montserrat,Arial,sans-serif}
        #vigia-login .vl-caixa{width:min(420px,100%);background:#191c22;border:1px solid #343943;border-top:4px solid #fe5000;border-radius:14px;padding:28px;color:#f4f5f7;box-shadow:0 18px 60px #0008}
        #vigia-login .vl-marca{font-size:28px;font-weight:800;letter-spacing:3px}
        #vigia-login p{color:#b9c0ca;line-height:1.5}
        #vigia-login label{display:block;margin:14px 0 6px;font-size:13px}
        #vigia-login input{box-sizing:border-box;width:100%;padding:12px;border-radius:8px;border:1px solid #555e6b;background:#101216;color:white;font:inherit}
        #vigia-login button{cursor:pointer;border:0;border-radius:8px;padding:12px 16px;font:700 14px inherit}
        #vigia-login .vl-entrar{width:100%;margin-top:18px;background:#fe5000;color:white}
        #vigia-login .vl-link{background:transparent;color:#ff8a50;padding:10px 0}
        #vigia-login .vl-erro{color:#ff8b82;background:#3a2020;padding:10px;border-radius:7px}
        #vigia-login small{display:block;color:#9da5b1;margin-top:18px}
      </style>
      <div class="vl-caixa">
        <div class="vl-marca">VIGIA</div>
        <p>Central de monitoramento de Controle e Prevenção.<br>Entre com seu e-mail autorizado.</p>
        <form id="vl-form">
          <label for="vl-email">E-mail</label>
          <input id="vl-email" type="email" autocomplete="username" required placeholder="seu@email.com">
          <label for="vl-senha">Senha</label>
          <input id="vl-senha" type="password" autocomplete="current-password" required placeholder="Sua senha">
          <button class="vl-entrar" id="vl-entrar" type="submit">Entrar no VIGIA</button>
        </form>
        <button class="vl-link" id="vl-reset" type="button">Esqueci minha senha</button>
        ${erro ? '<p class="vl-erro" id="vl-erro"></p>' : ''}
        <small>Loja do Mecânico. Lugar de quem faz.</small>
      </div>`;
    if (erro) el.querySelector('#vl-erro').textContent = erro;
    el.querySelector('#vl-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var email = el.querySelector('#vl-email').value.trim();
      var senha = el.querySelector('#vl-senha').value;
      var b = el.querySelector('#vl-entrar'); b.disabled = true; b.textContent = 'Entrando…';
      auth.signInWithEmailAndPassword(email, senha).catch(function (e) {
        telaLogin(auth, e.code === 'auth/user-not-found' || e.code === 'auth/wrong-password' || e.code === 'auth/invalid-credential'
          ? 'E-mail ou senha inválidos. Se precisar, use “Esqueci minha senha”.'
          : 'Não foi possível entrar: ' + (e.message || 'verifique os dados.'));
      });
    });
    el.querySelector('#vl-reset').addEventListener('click', function () {
      var email = el.querySelector('#vl-email').value.trim();
      if (!email) { telaLogin(auth, 'Informe seu e-mail no campo acima para receber a recuperação de senha.'); return; }
      auth.sendPasswordResetEmail(email).then(function () {
        telaLogin(auth, 'Se o endereço estiver cadastrado, você receberá as instruções de recuperação.');
      }).catch(function () {
        telaLogin(auth, 'Não foi possível solicitar a recuperação. Confira o e-mail e tente novamente.');
      });
    });
  }
  function erroDe(e) {
    return { code: e && e.code === 'permission-denied' ? 'not_granted' : (e && e.code) || 'erro', message: e && e.message };
  }
  async function criarFirebase() {
    var V = 'https://www.gstatic.com/firebasejs/10.12.2/';
    if (!CFG.firebase || !CFG.firebase.apiKey || CFG.firebase.apiKey === 'COLE_AQUI_API_KEY') {
      throw new Error('Configure a apiKey do Firebase em js/config.js.');
    }
    await script(V + 'firebase-app-compat.js');
    await Promise.all([script(V + 'firebase-auth-compat.js'), script(V + 'firebase-firestore-compat.js'), script(V + 'firebase-storage-compat.js')]);
    if (!firebase.apps.length) firebase.initializeApp(CFG.firebase);
    var auth = firebase.auth(), fs = firebase.firestore(), st = firebase.storage();
    fs.settings({ ignoreUndefinedProperties: true });
    var u = await new Promise(function (resolve) {
      var unsub = auth.onAuthStateChanged(function (user) {
       if (user) { var login = document.getElementById('vigia-login'); if (login) login.remove(); unsub(); resolve(user); }
        else telaLogin(auth);
      });
    });
    var email = String(u.email || '').toLowerCase();
    var nome = u.displayName || email.split('@')[0] || 'Usuário';
    var dono = (CFG.donosUid || []).indexOf(u.uid) >= 0;

    // Diretório contém apenas nome e UID; e-mail fica no documento privado do próprio usuário.
    await fs.collection('usuarios').doc(u.uid).set({
      nome: nome, email: email, ultimoAcesso: new Date().toISOString()
    }, { merge: true });
    await fs.collection('diretorio').doc(u.uid).set({
      nome: nome, atualizadoEm: new Date().toISOString()
    }, { merge: true });

    var perfil = null;
    try { var pd = await fs.collection('perfis').doc(u.uid).get(); perfil = pd.exists ? pd.data().perfil : null; } catch (e) {}
    var top = document.querySelector('.top-in');
        if (top && !document.getElementById('vl-sair')) {
      var conta = document.createElement('button');
      conta.id = 'vl-minha-conta';
      conta.type = 'button';
      conta.className = 'vl-sair';
      conta.textContent = 'Minha conta';
      top.appendChild(conta);

      var b = document.createElement('button');
      b.id = 'vl-sair';
      b.type = 'button';
      b.className = 'vl-sair';
      b.textContent = 'Sair';
      b.onclick = function () {
        auth.signOut().then(function () { location.reload(); });
      };
      top.appendChild(b);

      var modal = document.createElement('div');
      modal.id = 'vl-modal-conta';
      modal.style.cssText = 'display:none;position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.75);align-items:center;justify-content:center;padding:20px;font-family:Arial,sans-serif;';
      modal.innerHTML =
        '<div style="background:#fff;color:#222;padding:25px;border-radius:12px;width:100%;max-width:400px;box-sizing:border-box;">' +
        '<h2 style="margin-top:0">Minha conta</h2>' +
        '<p style="font-size:13px;color:#666">Alteração de senha</p>' +
        '<label>Senha atual</label>' +
        '<input id="vl-senha-atual" type="password" autocomplete="current-password" style="width:100%;padding:11px;margin:7px 0 14px;box-sizing:border-box;">' +
        '<label>Nova senha</label>' +
        '<input id="vl-senha-nova" type="password" autocomplete="new-password" style="width:100%;padding:11px;margin:7px 0 14px;box-sizing:border-box;">' +
        '<label>Confirmar nova senha</label>' +
        '<input id="vl-senha-confirma" type="password" autocomplete="new-password" style="width:100%;padding:11px;margin:7px 0 14px;box-sizing:border-box;">' +
        '<p id="vl-senha-msg" style="font-size:13px;min-height:18px;"></p>' +
        '<button id="vl-senha-salvar" type="button" style="padding:11px 16px;background:#1769aa;color:white;border:0;border-radius:6px;cursor:pointer;">Alterar senha</button> ' +
        '<button id="vl-senha-fechar" type="button" style="padding:11px 16px;border:0;border-radius:6px;cursor:pointer;">Fechar</button>' +
        '</div>';

      document.body.appendChild(modal);

      conta.onclick = function () {
        modal.style.display = 'flex';
        document.getElementById('vl-senha-msg').textContent = '';
      };

      document.getElementById('vl-senha-fechar').onclick = function () {
        modal.style.display = 'none';
      };

      document.getElementById('vl-senha-salvar').onclick = async function () {
        var atual = document.getElementById('vl-senha-atual').value;
        var nova = document.getElementById('vl-senha-nova').value;
        var confirma = document.getElementById('vl-senha-confirma').value;
        var msg = document.getElementById('vl-senha-msg');
        var salvar = document.getElementById('vl-senha-salvar');
        var usuario = auth.currentUser;

        if (!atual || !nova || !confirma) {
          msg.textContent = 'Preencha todos os campos.';
          return;
        }
        if (nova.length < 8) {
          msg.textContent = 'A nova senha deve ter pelo menos 8 caracteres.';
          return;
        }
        if (nova !== confirma) {
          msg.textContent = 'A confirmação da senha não corresponde.';
          return;
        }
        if (!usuario || !usuario.email) {
          msg.textContent = 'Não foi possível identificar sua conta.';
          return;
        }

        salvar.disabled = true;
        msg.textContent = 'Atualizando senha...';

        try {
          var credencial = firebase.auth.EmailAuthProvider.credential(usuario.email, atual);
          await usuario.reauthenticateWithCredential(credencial);
          await usuario.updatePassword(nova);
          msg.textContent = 'Senha alterada com sucesso!';
          document.getElementById('vl-senha-atual').value = '';
          document.getElementById('vl-senha-nova').value = '';
          document.getElementById('vl-senha-confirma').value = '';
        } catch (e) {
          msg.textContent = e.code === 'auth/wrong-password' || e.code === 'auth/invalid-credential'
            ? 'A senha atual está incorreta.'
            : 'Não foi possível alterar. Verifique a senha atual e tente novamente.';
        } finally {
          salvar.disabled = false;
        }
      };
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
    async function usuarios() {
      if (!cacheUs) {
        var s = await fs.collection('diretorio').get();
        cacheUs = s.docs.map(function (d) { return { id: d.id, name: d.data().nome || '' }; });
        setTimeout(function () { cacheUs = null; }, 60000);
      }
      return cacheUs;
    }
    var semAc = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
    return {
      db: { collection: colRef },
      user: {
        id: async function () { return u.uid; },
        isOwner: async function () { return dono; },
        canEdit: async function () { return dono || perfil === 'moderador' || perfil === 'vigia'; },
        can: async function () { return dono || perfil !== 'sentinela'; },
        me: async function () { return { id: u.uid, name: nome, email: email }; },
        profiles: async function (ids) {
          var L = []; try { L = await usuarios(); } catch (e) {}
          var o = {}; ids.forEach(function (i) { var x = L.find(function (y) { return y.id === i; }); o[i] = { id: i, name: x ? x.name : '' }; }); return o;
        },
        search: async function (q) {
          var L = []; try { L = await usuarios(); } catch (e) {}
          q = semAc(q); return L.filter(function (x) { return !q || semAc(x.name).indexOf(q) >= 0; }).slice(0, 8);
        }
      },
      assets: {
        upload: async function (blob) {
          var id = rid(), ref = st.ref('imagens/' + id);
          try { await ref.put(blob, { contentType: blob.type || 'image/jpeg' }); return { id: id, url: await ref.getDownloadURL(), sizeBytes: blob.size, contentType: blob.type }; }
          catch (e) { throw erroDe(e); }
        }
      }
    };
  }
  var pronto = (CFG.backend === 'firebase' ? criarFirebase() : Promise.reject(new Error('O VIGIA está configurado para Firebase.')));
  window.claude = {
    use: async function (nome) {
      try { var b = await pronto; return b[nome] || null; }
      catch (e) {
        console.error('VIGIA: falha ao iniciar Firebase', e);
        var box = document.getElementById('vigia-erro-inicio');
        if (!box) { box = document.createElement('div'); box.id = 'vigia-erro-inicio'; box.style.cssText = 'position:fixed;bottom:12px;left:12px;right:12px;background:#401f1f;color:#fff;padding:12px;border-radius:8px;z-index:9998;font:13px Arial'; document.body.appendChild(box); }
        box.textContent = 'Não foi possível conectar ao Firebase: ' + (e.message || 'verifique a configuração.');
        return null;
      }
    }
  };
})();
