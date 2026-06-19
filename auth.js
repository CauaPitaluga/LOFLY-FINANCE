"use strict";
const REGEX = {
  nome: /^[A-Za-zÀ-ÖØ-öø-ÿ' -]{2,50}$/,

  email: /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/,

  telefone: /^(\(?\d{2}\)?\s?)(\d{4,5}[\s-]?\d{4})$/,

  senhaMin:     /.{8,}/,
  senhaUpper:   /[A-Z]/,
  senhaLower:   /[a-z]/,
  senhaNum:     /[0-9]/,
  senhaEspecial:/[^A-Za-z0-9]/,
};

function getUsuarios() {
  try { return JSON.parse(localStorage.getItem("lofly-users") || "[]"); }
  catch { return []; }
}

function salvarUsuarios(users) {
  localStorage.setItem("lofly-users", JSON.stringify(users));
}

function getSessao() {
  try { return JSON.parse(localStorage.getItem("lofly-session") || "null"); }
  catch { return null; }
}

function salvarSessao(user) {
  localStorage.setItem("lofly-session", JSON.stringify(user));
}

function limparSessao() {
  localStorage.removeItem("lofly-session");
}

async function hashSenha(senha) {
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(senha)
  );
  return Array.from(new Uint8Array(buf))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
}

function calcularForcaSenha(senha) {
  let score = 0;
  if (REGEX.senhaMin.test(senha))     score++;
  if (REGEX.senhaUpper.test(senha))   score++;
  if (REGEX.senhaLower.test(senha))   score++;
  if (REGEX.senhaNum.test(senha))     score++;
  if (REGEX.senhaEspecial.test(senha)) score++;
  return score; // 0–5
}

function atualizarBarraForca(senha) {
  const bars   = [
    document.getElementById("bar1"),
    document.getElementById("bar2"),
    document.getElementById("bar3"),
    document.getElementById("bar4"),
  ];
  const label  = document.getElementById("pw-strength-label");
  if (!bars[0]) return;

  const score = calcularForcaSenha(senha);

  const niveis = [
    { cor: "var(--border)",   txt: "Digite uma senha",  n: 0 },
    { cor: "#dc2626",          txt: "Muito fraca",        n: 1 },
    { cor: "#d97706",          txt: "Fraca",              n: 2 },
    { cor: "#f59e0b",          txt: "Razoável",           n: 3 },
    { cor: "#16a34a",          txt: "Forte",              n: 4 },
    { cor: "#15803d",          txt: "Muito forte ✓",      n: 5 },
  ];

  const nivel = senha.length === 0 ? niveis[0] : niveis[Math.max(1, score)];

  bars.forEach((b, i) => {
    if (!b) return;
    b.style.background = i < Math.ceil(score / 5 * 4) ? nivel.cor : "var(--border)";
  });

  if (label) {
    label.textContent = nivel.txt;
    label.style.color = senha.length === 0 ? "var(--ink-muted)" : nivel.cor;
  }

  const checks = {
    "crit-len":     REGEX.senhaMin.test(senha),
    "crit-upper":   REGEX.senhaUpper.test(senha),
    "crit-lower":   REGEX.senhaLower.test(senha),
    "crit-num":     REGEX.senhaNum.test(senha),
    "crit-special": REGEX.senhaEspecial.test(senha),
  };

  Object.entries(checks).forEach(([id, met]) => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle("met", met);
  });
}

function setFieldState(inputEl, msgEl, tipo, texto) {
  if (!inputEl) return;
  inputEl.classList.remove("input-ok", "input-error");
  if (msgEl) { msgEl.className = "field-msg"; msgEl.textContent = ""; }

  if (tipo === "error") {
    inputEl.classList.add("input-error");
    if (msgEl) { msgEl.classList.add("error"); msgEl.textContent = texto; }
  } else if (tipo === "ok") {
    inputEl.classList.add("input-ok");
    if (msgEl) { msgEl.classList.add("ok"); msgEl.textContent = texto || "✓ Ok"; }
  }
}

function mostrarToast(msg, tipo = "info") {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.className = "toast show toast-" + tipo;
  clearTimeout(t._tt);
  t._tt = setTimeout(() => t.classList.remove("show"), 3000);
}

function mascaraTelefone(e) {
  let v = e.target.value.replace(/\D/g, "").slice(0, 11);
  if (v.length > 10) {
    v = v.replace(/^(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3");
  } else if (v.length > 6) {
    v = v.replace(/^(\d{2})(\d{4})(\d{0,4})$/, "($1) $2-$3");
  } else if (v.length > 2) {
    v = v.replace(/^(\d{2})(\d{0,5})$/, "($1) $2");
  } else {
    v = v.replace(/^(\d{0,2})$/, "($1");
  }
  e.target.value = v;
}

function bindToggleSenha(btnId, inputId, eyeId, eyeOffId) {
  const btn    = document.getElementById(btnId);
  const input  = document.getElementById(inputId);
  const eye    = document.getElementById(eyeId);
  const eyeOff = document.getElementById(eyeOffId);
  if (!btn || !input) return;

  btn.addEventListener("click", () => {
    const mostrar = input.type === "password";
    input.type = mostrar ? "text" : "password";
    if (eye)    eye.classList.toggle("hidden", mostrar);
    if (eyeOff) eyeOff.classList.toggle("hidden", !mostrar);
    btn.setAttribute("aria-label", mostrar ? "Ocultar senha" : "Mostrar senha");
  });
}

function mostrarErroGlobal(msg) {
  const box = document.getElementById("error-box");
  const txt = document.getElementById("error-msg");
  if (!box) return;
  if (txt) txt.textContent = msg;
  box.classList.add("show");
}

function esconderErroGlobal() {
  const box = document.getElementById("error-box");
  if (box) box.classList.remove("show");
}

function carregarLembrarMe() {
  const emailInput  = document.getElementById("email");
  const checkLemb   = document.getElementById("remember");
  if (!emailInput) return;
  const saved = localStorage.getItem("lofly-remember");
  if (saved) {
    emailInput.value = saved;
    if (checkLemb) checkLemb.checked = true;
  }
}


function iniciarLogin() {
  const form  = document.getElementById("login-form");
  if (!form) return;

  if (getSessao()) { window.location.href = "index.html"; return; }

  carregarLembrarMe();
  bindToggleSenha("toggle-pw", "senha", "pw-eye", "pw-eye-off");

  const emailInput = document.getElementById("email");
  const senhaInput = document.getElementById("senha");

  emailInput?.addEventListener("blur", () => {
    const v = emailInput.value.trim();
    if (!v) return setFieldState(emailInput, document.getElementById("msg-email"), "error", "Informe seu e-mail.");
    if (!REGEX.email.test(v)) return setFieldState(emailInput, document.getElementById("msg-email"), "error", "Formato de e-mail inválido.");
    setFieldState(emailInput, document.getElementById("msg-email"), "ok");
  });

  senhaInput?.addEventListener("blur", () => {
    const v = senhaInput.value;
    if (!v) return setFieldState(senhaInput, document.getElementById("msg-senha"), "error", "Informe sua senha.");
    setFieldState(senhaInput, document.getElementById("msg-senha"), "ok");
  });

  document.getElementById("link-forgot")?.addEventListener("click", (e) => {
    e.preventDefault();
    const email = document.getElementById("email")?.value.trim();
    if (!email || !REGEX.email.test(email)) {
      mostrarToast("Digite seu e-mail primeiro para recuperar a senha.", "danger");
      document.getElementById("email")?.focus();
      return;
    }
    const users = getUsuarios();
    const exists = users.some(u => u.email === email.toLowerCase());
    if (exists) {
      mostrarToast("📧 Instruções enviadas para " + email + " (simulação)", "info");
    } else {
      mostrarToast("Nenhuma conta encontrada com este e-mail.", "danger");
    }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    esconderErroGlobal();

    const email  = emailInput.value.trim().toLowerCase();
    const senha  = senhaInput.value;
    const lemb   = document.getElementById("remember")?.checked;

    let valido = true;

    if (!email || !REGEX.email.test(email)) {
      setFieldState(emailInput, document.getElementById("msg-email"), "error", "Formato de e-mail inválido.");
      valido = false;
    }
    if (!senha) {
      setFieldState(senhaInput, document.getElementById("msg-senha"), "error", "Informe sua senha.");
      valido = false;
    }
    if (!valido) return;

    const btn = document.getElementById("btn-login");
    btn.classList.add("loading");
    btn.disabled = true;

    await new Promise(r => setTimeout(r, 800));

    const hash   = await hashSenha(senha);
    const users  = getUsuarios();
    const user   = users.find(u => u.email === email && u.senha === hash);

    btn.classList.remove("loading");
    btn.disabled = false;

    if (!user) {
      mostrarErroGlobal("E-mail ou senha incorretos. Verifique seus dados.");
      senhaInput.value = "";
      senhaInput.focus();
      return;
    }

    if (lemb) {
      localStorage.setItem("lofly-remember", email);
    } else {
      localStorage.removeItem("lofly-remember");
    }

    salvarSessao({ id: user.id, nome: user.nome, email: user.email });
    mostrarToast("✓ Bem-vindo, " + user.nome + "!", "success");

    setTimeout(() => { window.location.href = "index.html"; }, 700);
  });
}


function iniciarCadastro() {
  const form = document.getElementById("cadastro-form");
  if (!form) return;

  if (getSessao()) { window.location.href = "index.html"; return; }

  bindToggleSenha("toggle-pw1", "senha",          "pw1-eye", "pw1-eye-off");
  bindToggleSenha("toggle-pw2", "confirmar-senha", "pw2-eye", "pw2-eye-off");

  const campos = {
    nome:      document.getElementById("nome"),
    sobrenome: document.getElementById("sobrenome"),
    telefone:  document.getElementById("telefone"),
    email:     document.getElementById("email"),
    senha:     document.getElementById("senha"),
    confirmar: document.getElementById("confirmar-senha"),
  };

  const msgs = {
    nome:      document.getElementById("msg-nome"),
    sobrenome: document.getElementById("msg-sobrenome"),
    telefone:  document.getElementById("msg-telefone"),
    email:     document.getElementById("msg-email"),
    senha:     document.getElementById("msg-senha"),
    confirmar: document.getElementById("msg-confirmar"),
  };

  campos.telefone?.addEventListener("input", mascaraTelefone);

  campos.senha?.addEventListener("input", () => {
    atualizarBarraForca(campos.senha.value);
    if (campos.confirmar.value) validarCampo("confirmar");
  });

  function validarCampo(campo) {
    const el  = campos[campo];
    const msg = msgs[campo];
    if (!el) return true;
    const v = el.value.trim();

    switch (campo) {
      case "nome":
        if (!v) { setFieldState(el, msg, "error", "Nome é obrigatório."); return false; }
        if (!REGEX.nome.test(v)) { setFieldState(el, msg, "error", "Use apenas letras (mín. 2 caracteres)."); return false; }
        setFieldState(el, msg, "ok", "✓ Nome válido"); return true;

      case "sobrenome":
        if (!v) { setFieldState(el, msg, "error", "Sobrenome é obrigatório."); return false; }
        if (!REGEX.nome.test(v)) { setFieldState(el, msg, "error", "Use apenas letras (mín. 2 caracteres)."); return false; }
        setFieldState(el, msg, "ok", "✓ Sobrenome válido"); return true;

      case "telefone": {
        const raw = campos.telefone.value.replace(/\D/g, "");
        if (raw && !REGEX.telefone.test(campos.telefone.value)) {
          setFieldState(el, msg, "error", "Formato inválido. Ex: (11) 99999-9999");
          return false;
        }
        if (raw) setFieldState(el, msg, "ok", "✓ Telefone válido");
        return true;
      }

      case "email":
        if (!v) { setFieldState(el, msg, "error", "E-mail é obrigatório."); return false; }
        if (!REGEX.email.test(v)) { setFieldState(el, msg, "error", "Formato inválido. Ex: nome@email.com"); return false; }
        // Verificar duplicidade
        if (getUsuarios().some(u => u.email === v.toLowerCase())) {
          setFieldState(el, msg, "error", "Este e-mail já está cadastrado."); return false;
        }
        setFieldState(el, msg, "ok", "✓ E-mail disponível"); return true;

      case "senha": {
        const s = el.value;
        if (!s) { setFieldState(el, msg, "error", "Defina uma senha."); return false; }
        if (!REGEX.senhaMin.test(s))     { setFieldState(el, msg, "error", "Mínimo 8 caracteres."); return false; }
        if (!REGEX.senhaUpper.test(s))   { setFieldState(el, msg, "error", "Inclua pelo menos 1 letra maiúscula."); return false; }
        if (!REGEX.senhaLower.test(s))   { setFieldState(el, msg, "error", "Inclua pelo menos 1 letra minúscula."); return false; }
        if (!REGEX.senhaNum.test(s))     { setFieldState(el, msg, "error", "Inclua pelo menos 1 número."); return false; }
        setFieldState(el, msg, "ok", "✓ Senha forte"); return true;
      }

      case "confirmar": {
        const s = campos.senha?.value;
        const c = el.value;
        if (!c) { setFieldState(el, msg, "error", "Confirme sua senha."); return false; }
        if (c !== s) { setFieldState(el, msg, "error", "As senhas não coincidem."); return false; }
        setFieldState(el, msg, "ok", "✓ Senhas iguais"); return true;
      }
    }
    return true;
  }

  ["nome","sobrenome","telefone","email","senha","confirmar"].forEach(k => {
    campos[k]?.addEventListener("blur", () => validarCampo(k));
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    esconderErroGlobal();

    const camposObrig = ["nome","sobrenome","email","senha","confirmar"];
    let valido = true;
    camposObrig.forEach(k => { if (!validarCampo(k)) valido = false; });
    if (campos.telefone.value.trim()) { if (!validarCampo("telefone")) valido = false; }

    if (!document.getElementById("aceitar-termos")?.checked) {
      mostrarErroGlobal("Você precisa aceitar os Termos de Uso para continuar.");
      return;
    }

    if (!valido) {
      mostrarErroGlobal("Corrija os erros acima antes de continuar.");
      return;
    }

    const btn = document.getElementById("btn-cadastrar");
    btn.classList.add("loading");
    btn.disabled = true;

    await new Promise(r => setTimeout(r, 900));

    const email = campos.email.value.trim().toLowerCase();

    if (getUsuarios().some(u => u.email === email)) {
      btn.classList.remove("loading");
      btn.disabled = false;
      mostrarErroGlobal("Este e-mail já está cadastrado. Faça login.");
      return;
    }

    const hash = await hashSenha(campos.senha.value);

    const novoUser = {
      id:        Date.now(),
      nome:      campos.nome.value.trim(),
      sobrenome: campos.sobrenome.value.trim(),
      telefone:  campos.telefone.value.trim(),
      email,
      senha:     hash,
      criadoEm: new Date().toISOString(),
    };

    const users = getUsuarios();
    users.push(novoUser);
    salvarUsuarios(users);

    salvarSessao({ id: novoUser.id, nome: novoUser.nome, email: novoUser.email });

    btn.classList.remove("loading");
    btn.disabled = false;

    mostrarToast("🎉 Conta criada com sucesso! Redirecionando...", "success");
    setTimeout(() => { window.location.href = "index.html"; }, 1000);
  });
}


function iniciarSessaoPrincipal() {
  const sessao = getSessao();
  if (!sessao) {
    window.location.href = "login.html";
    return;
  }
  return sessao;
}

function injetarHeaderUsuario(sessao) {
  const headerRight = document.querySelector(".header-right");
  if (!headerRight || !sessao) return;

  const userWrap = document.createElement("div");
  userWrap.id = "user-info";
  userWrap.style.cssText = `
    display: flex; align-items: center; gap: 10px;
  `;

  const avatar = document.createElement("div");
  const iniciais = (sessao.nome || "U").charAt(0).toUpperCase() +
                   ((sessao.sobrenome || sessao.nome || "").charAt(1) || "").toUpperCase();
  avatar.style.cssText = `
    width: 32px; height: 32px;
    background: var(--primary);
    border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    color: #fff;
    font-size: 0.7rem;
    font-weight: 800;
    letter-spacing: 0.03em;
    flex-shrink: 0;
    box-shadow: 0 2px 6px rgba(var(--primary-rgb),.35);
  `;
  avatar.textContent = sessao.nome.charAt(0).toUpperCase();

  const nomeEl = document.createElement("span");
  nomeEl.style.cssText = `
    font-size: 0.78rem;
    font-weight: 600;
    color: var(--ink-soft);
    white-space: nowrap;
    max-width: 100px;
    overflow: hidden;
    text-overflow: ellipsis;
  `;
  nomeEl.textContent = sessao.nome;

  const btnLogout = document.createElement("button");
  btnLogout.id = "btn-logout";
  btnLogout.title = "Sair da conta";
  btnLogout.setAttribute("aria-label", "Sair da conta");
  btnLogout.style.cssText = `
    height: 32px;
    padding: 0 12px;
    border: 1px solid var(--border);
    border-radius: 999px;
    background: var(--surface2);
    color: var(--ink-soft);
    font-family: var(--font);
    font-size: 0.74rem;
    font-weight: 600;
    cursor: pointer;
    display: flex; align-items: center; gap: 5px;
    transition: all 0.18s ease;
    white-space: nowrap;
  `;
  btnLogout.innerHTML = `
    <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
      <path d="M5 1.5H2a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M9 9.5l3-3-3-3M12 6.5H5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
    Sair
  `;

  btnLogout.addEventListener("mouseenter", () => {
    btnLogout.style.background = "var(--danger-bg)";
    btnLogout.style.color      = "var(--danger)";
    btnLogout.style.borderColor= "rgba(220,38,38,.25)";
  });

  btnLogout.addEventListener("mouseleave", () => {
    btnLogout.style.background  = "var(--surface2)";
    btnLogout.style.color       = "var(--ink-soft)";
    btnLogout.style.borderColor = "var(--border)";
  });

  btnLogout.addEventListener("click", () => {
    if (!confirm("Deseja sair da sua conta?")) return;
    limparSessao();
    window.location.href = "login.html";
  });

  userWrap.appendChild(avatar);
  userWrap.appendChild(nomeEl);
  headerRight.insertBefore(userWrap, headerRight.firstChild);
  headerRight.appendChild(btnLogout);
}

document.addEventListener("DOMContentLoaded", () => {
  if (document.getElementById("login-form"))    iniciarLogin();
  if (document.getElementById("cadastro-form")) iniciarCadastro();
});