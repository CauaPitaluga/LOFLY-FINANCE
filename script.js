const STORAGE_KEY = "debtctrl-v4";
const DIAS_AVISO  = 3;

let dividas      = [];
let proximoId    = 1;
let termoPesquisa  = "";
let filtroStatus   = "todos";

let ordenarCampo   = "vencimento";
let ordenarDirecao = "asc";

let valoresAnteriores = { total: 0, valorTotal: 0, pendentes: 0, valorPago: 0 };

const form               = document.getElementById("divida-form");
const inputId            = document.getElementById("divida-id");
const inputCredor        = document.getElementById("credor");
const inputNomeDivida    = document.getElementById("nome-divida");
const inputValor         = document.getElementById("valor");
const inputVencimento    = document.getElementById("vencimento");
const inputMesVencimento = document.getElementById("mes-vencimento");
const inputStatus        = document.getElementById("status");
const formTitle          = document.getElementById("form-title");
const btnSalvar          = document.getElementById("btn-salvar");
const btnCancelar        = document.getElementById("btn-cancelar");

const toggleParcela      = document.getElementById("toggle-parcela");
const parcelaFields      = document.getElementById("parcela-fields");
const parcelaTotalField  = document.getElementById("parcela-total-field");
const inputParcelaAtual  = document.getElementById("parcela-atual");
const inputParcelaTotal  = document.getElementById("parcela-total");

const inputPesquisa      = document.getElementById("pesquisa");
const selectFiltroStatus = document.getElementById("filtro-status");
const selectOrdenacao    = document.getElementById("ordenacao");

const tabelaCorpo        = document.getElementById("tabela-corpo");
const tabelaVazia        = document.getElementById("tabela-vazia");
const mobileCards        = document.getElementById("mobile-cards");

const resumoTotal        = document.getElementById("resumo-total");
const resumoValor        = document.getElementById("resumo-valor");
const resumoPendentes    = document.getElementById("resumo-pendentes");
const resumoPagas        = document.getElementById("resumo-pagas");
const resumoPagasCount   = document.getElementById("resumo-pagas-count");
const barraProgresso     = document.getElementById("barra-progresso");
const cardPctLabel       = document.getElementById("card-pct-label");

const toast              = document.getElementById("toast");

const NOMES_MESES = [
  "Janeiro","Fevereiro","Março","Abril","Maio","Junho",
  "Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"
];

const MESES_ABREV = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];


function aplicarTemaMensal() {
  const mes     = new Date().getMonth() + 1;
  const nomeMes = NOMES_MESES[mes - 1];
  const ano     = new Date().getFullYear();

  document.documentElement.setAttribute("data-mes", mes);

  const elBadge  = document.getElementById("mes-badge");
  const elSub    = document.getElementById("brand-mes-label");
  const elFooter = document.getElementById("footer-mes");

  if (elBadge)  elBadge.textContent  = nomeMes;
  if (elSub)    elSub.textContent    = "Controle de Dívidas · " + nomeMes;
  if (elFooter) elFooter.textContent = nomeMes + " " + ano;

  inputMesVencimento.value = mes;
}


function iniciarModoEscuro() {
  const btn       = document.getElementById("btn-dark");
  const iconDark  = document.getElementById("icon-dark");
  const iconLight = document.getElementById("icon-light");

  const salvo = localStorage.getItem("debtctrl-dark");
  if (salvo === "1") {
    document.body.classList.add("dark");
    iconDark.classList.add("hidden");
    iconLight.classList.remove("hidden");
  }

  btn.addEventListener("click", () => {
    const isDark = document.body.classList.toggle("dark");
    localStorage.setItem("debtctrl-dark", isDark ? "1" : "0");
    iconDark.classList.toggle("hidden", isDark);
    iconLight.classList.toggle("hidden", !isDark);
  });
}


function iniciarRelogio() {
  const el = document.getElementById("relogio");
  if (!el) return;
  function tick() {
    const agora = new Date();
    const pad   = (n) => String(n).padStart(2, "0");
    el.textContent = pad(agora.getHours()) + ":" + pad(agora.getMinutes()) + ":" + pad(agora.getSeconds());
  }
  tick();
  setInterval(tick, 1000);
}


function iniciarParticulas() {
  const canvas = document.getElementById("particles-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  let W, H, pts;

  function corNeon() {
    return getComputedStyle(document.documentElement).getPropertyValue("--primary").trim() || "#2563eb";
  }

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function criar() {
    const n = Math.floor((W * H) / 20000);
    pts = Array.from({ length: n }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      r: Math.random() * 1.2 + 0.4,
      vx: (Math.random() - .5) * .22,
      vy: (Math.random() - .5) * .22,
      a: Math.random() * .35 + .08
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const cor = corNeon();
    pts.forEach((p) => {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = cor;
      ctx.globalAlpha = p.a;
      ctx.fill();
    });
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y;
        const d  = Math.sqrt(dx*dx + dy*dy);
        if (d < 100) {
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[j].x, pts[j].y);
          ctx.strokeStyle = cor;
          ctx.globalAlpha = (1 - d/100) * 0.06;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(draw);
  }

  window.addEventListener("resize", () => { resize(); criar(); });
  resize(); criar(); draw();
}


function salvarDados() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ dividas, proximoId }));
}

function carregarDados() {
  const raw = localStorage.getItem(STORAGE_KEY);
  const rawOld = localStorage.getItem("debtctrl-v3");
  if (!raw && rawOld) {
    try {
      const d = JSON.parse(rawOld);
      dividas   = d.dividas   || [];
      proximoId = d.proximoId || 1;
      salvarDados();
      return;
    } catch(e) {}
  }
  if (!raw) { criarDadosExemplo(); return; }
  try {
    const d   = JSON.parse(raw);
    dividas   = d.dividas   || [];
    proximoId = d.proximoId || 1;
  } catch (e) {
    dividas = []; proximoId = 1;
  }
}


function salvarDivida(e) {
  e.preventDefault();

  const credor      = inputCredor.value.trim();
  const nomeDivida  = inputNomeDivida.value.trim();
  const valor       = parseFloat(inputValor.value);
  const venc        = parseInt(inputVencimento.value, 10);
  const mes         = parseInt(inputMesVencimento.value, 10);
  const status      = inputStatus.value;
  const parcelado   = toggleParcela.checked;
  const parcAtual   = parcelado ? parseInt(inputParcelaAtual.value, 10) || null : null;
  const parcTotal   = parcelado ? parseInt(inputParcelaTotal.value, 10) || null : null;

  if (!credor || !nomeDivida) {
    mostrarToast("Preencha o credor e a descrição.", "danger"); return;
  }
  if (isNaN(valor) || valor < 0) {
    mostrarToast("Informe um valor válido.", "danger"); return;
  }
  if (isNaN(venc) || venc < 1 || venc > 31) {
    mostrarToast("Dia de vencimento deve ser entre 1 e 31.", "danger"); return;
  }

  const idEdicao = inputId.value;

  if (idEdicao !== "") {
    const d = dividas.find((x) => x.id === Number(idEdicao));
    if (d) {
      Object.assign(d, { credor, nomeDivida, valor, vencimento: venc, mesVencimento: mes, status, parcelado, parcAtual, parcTotal });
      if (status === "pago" && !d.dataPagamento) d.dataPagamento = new Date().toISOString();
      if (status === "pendente") d.dataPagamento = null;
    }
    mostrarToast("Dívida atualizada com sucesso!", "success");
  } else {
    const nova = {
      id: proximoId++, credor, nomeDivida, valor,
      vencimento: venc, mesVencimento: mes, status,
      parcelado, parcAtual, parcTotal,
      criadoEm: new Date().toISOString(),
      dataPagamento: status === "pago" ? new Date().toISOString() : null
    };
    dividas.push(nova);
    mostrarToast("Dívida adicionada com sucesso!", "success");
  }

  salvarDados();
  resetarFormulario();
  atualizarTela();
}

function editarDivida(id) {
  const d = dividas.find((x) => x.id === id);
  if (!d) return;

  inputId.value            = d.id;
  inputCredor.value        = d.credor;
  inputNomeDivida.value    = d.nomeDivida;
  inputValor.value         = d.valor;
  inputVencimento.value    = d.vencimento;
  inputMesVencimento.value = d.mesVencimento || (new Date().getMonth() + 1);
  inputStatus.value        = d.status;

  toggleParcela.checked = !!d.parcelado;
  if (d.parcelado) {
    parcelaFields.classList.remove("hidden");
    parcelaTotalField.classList.remove("hidden");
    inputParcelaAtual.value = d.parcAtual || "";
    inputParcelaTotal.value = d.parcTotal || "";
  }

  formTitle.textContent  = "Editar dívida";
  btnSalvar.textContent  = "Salvar alterações";
  btnCancelar.classList.remove("hidden");

  document.getElementById("form-panel").scrollIntoView({ behavior: "smooth" });
}

function excluirDivida(id) {
  if (!confirm("Excluir esta dívida?")) return;
  dividas = dividas.filter((d) => d.id !== id);
  if (inputId.value === String(id)) resetarFormulario();
  salvarDados();
  atualizarTela();
  mostrarToast("Dívida excluída com sucesso.", "info");
}

function alternarStatus(id) {
  const d = dividas.find((x) => x.id === id);
  if (!d) return;
  d.status = d.status === "pago" ? "pendente" : "pago";
  if (d.status === "pago") {
    d.dataPagamento = new Date().toISOString();
  } else {
    d.dataPagamento = null;
  }
  salvarDados();
  atualizarTela();
  mostrarToast(
    d.status === "pago" ? "✓ Dívida paga!" : "Dívida reaberta como pendente.",
    d.status === "pago" ? "success" : "info"
  );
}

function resetarFormulario() {
  form.reset();
  inputId.value            = "";
  inputStatus.value        = "pendente";
  inputMesVencimento.value = new Date().getMonth() + 1;
  toggleParcela.checked    = false;
  parcelaFields.classList.add("hidden");
  parcelaTotalField.classList.add("hidden");

  formTitle.textContent  = "Nova dívida";
  btnSalvar.textContent  = "+ Adicionar dívida";
  btnCancelar.classList.add("hidden");
}


function aplicarPesquisa(lista) {
  if (!termoPesquisa) return lista;
  const t = termoPesquisa.toLowerCase();
  return lista.filter((d) =>
    d.credor.toLowerCase().includes(t) ||
    d.nomeDivida.toLowerCase().includes(t)
  );
}

function aplicarFiltro(lista) {
  if (filtroStatus === "todos") return lista;
  return lista.filter((d) => d.status === filtroStatus);
}

function aplicarOrdenacao(lista) {
  const c   = [...lista];
  const dir = ordenarDirecao === "desc" ? -1 : 1;

  switch (ordenarCampo) {
    case "vencimento":
      return c.sort((a, b) => {
        const ma = a.mesVencimento||1, mb = b.mesVencimento||1;
        return dir * (ma !== mb ? ma - mb : a.vencimento - b.vencimento);
      });
    case "valor":
      return c.sort((a, b) => dir * (a.valor - b.valor));
    case "credor":
      return c.sort((a, b) => dir * a.credor.localeCompare(b.credor));
    default:
      return c;
  }
}

function sincronizarSelectOrdenacao() {
  if (!selectOrdenacao) return;
  if (ordenarCampo === "vencimento") {
    selectOrdenacao.value = "vencimento";
  } else if (ordenarCampo === "valor") {
    selectOrdenacao.value = ordenarDirecao === "desc" ? "valor-desc" : "valor-asc";
  } else if (ordenarCampo === "credor") {
    selectOrdenacao.value = "nome";
  }
}

function atualizarIndicadoresOrdenacao() {
  document.querySelectorAll(".sort-arrow").forEach((span) => {
    const campo = span.dataset.arrow;
    if (campo === ordenarCampo) {
      span.textContent = ordenarDirecao === "asc" ? "▲" : "▼";
      span.classList.add("active");
    } else {
      span.textContent = "↕";
      span.classList.remove("active");
    }
  });
}

function ordenarPorColuna(campo) {
  if (ordenarCampo === campo) {
    ordenarDirecao = ordenarDirecao === "asc" ? "desc" : "asc";
  } else {
    ordenarCampo   = campo;
    ordenarDirecao = "asc";
  }
  sincronizarSelectOrdenacao();
  atualizarIndicadoresOrdenacao();
  renderizarTabela();
}


function calcularSituacao(divida) {
  if (divida.status === "pago") return "paga";
  const hoje    = new Date(); hoje.setHours(0,0,0,0);
  const mes     = divida.mesVencimento || (hoje.getMonth() + 1);
  const maxDia  = new Date(hoje.getFullYear(), mes, 0).getDate();
  const dia     = Math.min(divida.vencimento, maxDia);
  const venc    = new Date(hoje.getFullYear(), mes - 1, dia);
  const diffDias = Math.round((venc - hoje) / 86400000);
  if (diffDias < 0)           return "vencida";
  if (diffDias <= DIAS_AVISO) return "proxima";
  return "pendente";
}

function diasParaVencer(divida) {
  const hoje   = new Date(); hoje.setHours(0,0,0,0);
  const mes    = divida.mesVencimento || (hoje.getMonth() + 1);
  const maxDia = new Date(hoje.getFullYear(), mes, 0).getDate();
  const dia    = Math.min(divida.vencimento, maxDia);
  const venc   = new Date(hoje.getFullYear(), mes - 1, dia);
  return Math.round((venc - hoje) / 86400000);
}


function renderizarAlertas() {
  const container = document.getElementById("alertas-container");
  if (!container) return;
  container.innerHTML = "";

  const pendentes = dividas.filter(d => d.status !== "pago");

  pendentes.forEach(d => {
    const sit  = calcularSituacao(d);
    const dias = diasParaVencer(d);
    let msg = "", cls = "";

    if (sit === "vencida") {
      const diasVencida = Math.abs(dias);
      msg = `🔴 <strong>${d.credor}</strong> — ${d.nomeDivida} vencida há ${diasVencida} dia${diasVencida !== 1 ? "s" : ""}`;
      cls = "alerta-vencida";
    } else if (sit === "proxima") {
      msg = `⚠️ <strong>${d.credor}</strong> — ${d.nomeDivida} vence em ${dias} dia${dias !== 1 ? "s" : ""}`;
      cls = "alerta-proxima";
    }

    if (msg) {
      const el = document.createElement("div");
      el.classList.add("alerta-item", cls);
      el.innerHTML = `<span class="alerta-icon">${sit === "vencida" ? "🔴" : "⚠️"}</span><span>${msg.replace(/^[🔴⚠️]\s*/,'')}</span>`;
      container.appendChild(el);
    }
  });
}


function renderizarGrafico() {
  const canvas = document.getElementById("pizza-canvas");
  const legend = document.getElementById("chart-legend");
  if (!canvas || !legend) return;

  const pagas     = dividas.filter(d => d.status === "pago");
  const vencidas  = dividas.filter(d => calcularSituacao(d) === "vencida");
  const proximas  = dividas.filter(d => calcularSituacao(d) === "proxima");
  const normais   = dividas.filter(d => calcularSituacao(d) === "pendente");

  const valPago    = pagas.reduce((s,d) => s + d.valor, 0);
  const valVencido = vencidas.reduce((s,d) => s + d.valor, 0);
  const valProximo = proximas.reduce((s,d) => s + d.valor, 0);
  const valNormal  = normais.reduce((s,d) => s + d.valor, 0);
  const total      = valPago + valVencido + valProximo + valNormal;

  const fatias = [
    { label: "Pago",        val: valPago,    cor: "#16a34a" },
    { label: "Vencido",     val: valVencido, cor: "#dc2626" },
    { label: "Vence breve", val: valProximo, cor: "#d97706" },
    { label: "Pendente",    val: valNormal,  cor: "#3b82f6" }
  ].filter(f => f.val > 0);

  const ctx = canvas.getContext("2d");
  const cx  = canvas.width / 2;
  const cy  = canvas.height / 2;
  const r   = cx - 10;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (total === 0) {
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--border");
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    legend.innerHTML = `<span class="legend-text" style="color:var(--ink-muted)">Nenhuma dívida</span>`;
    return;
  }

  let angulo = -Math.PI / 2;
  fatias.forEach(f => {
    const fatia = (f.val / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, angulo, angulo + fatia);
    ctx.closePath();
    ctx.fillStyle = f.cor;
    ctx.fill();
    angulo += fatia;
  });

  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.52, 0, Math.PI * 2);
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--surface").trim() || "#fff";
  ctx.fill();

  // Texto central
  ctx.textAlign = "center";
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--ink").trim() || "#0f172a";
  ctx.font = "bold 11px Inter, sans-serif";
  ctx.fillText(dividas.length + " dív.", cx, cy - 4);
  ctx.font = "10px Inter, sans-serif";
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--ink-muted").trim() || "#8fa3bc";
  ctx.fillText("total", cx, cy + 10);

  
  legend.innerHTML = "";
  fatias.forEach(f => {
    const pct  = Math.round((f.val / total) * 100);
    const item = document.createElement("div");
    item.classList.add("legend-item");
    item.innerHTML = `
      <span class="legend-dot" style="background:${f.cor}"></span>
      <span class="legend-text">${f.label}</span>
      <span class="legend-val">${pct}%</span>
    `;
    legend.appendChild(item);
  });
}


function renderizarPrevisao() {
  const hoje     = new Date();
  const proxMes  = hoje.getMonth() + 2 > 12 ? 1 : hoje.getMonth() + 2;
  const mesAtual = hoje.getMonth() + 1;

  const doProxMes = dividas.filter(d => d.mesVencimento === proxMes && d.status !== "pago");
  const doMesAtual= dividas.filter(d => (d.mesVencimento === mesAtual) || !d.mesVencimento);

  const totalProx   = doProxMes.reduce((s,d) => s + d.valor, 0);
  const maiorProx   = doProxMes.sort((a,b) => b.valor - a.valor)[0];
  const proxVenc    = doProxMes.sort((a,b) => a.vencimento - b.vencimento)[0];

  document.getElementById("prev-total").textContent    = doProxMes.length > 0 ? formatarMoeda(totalProx) : "Sem dívidas";
  document.getElementById("prev-maior").textContent    = maiorProx ? `${maiorProx.credor} (${formatarMoeda(maiorProx.valor)})` : "—";
  document.getElementById("prev-vencimento").textContent = proxVenc ? `Dia ${proxVenc.vencimento} / ${MESES_ABREV[proxMes-1]}` : "—";
  document.getElementById("prev-qtd").textContent      = doProxMes.length + " dívida" + (doProxMes.length !== 1 ? "s" : "");

  const totalMes  = doMesAtual.reduce((s,d) => s + d.valor, 0);
  const pagoMes   = doMesAtual.filter(d => d.status === "pago").reduce((s,d) => s + d.valor, 0);
  const pctMes    = totalMes > 0 ? Math.round((pagoMes/totalMes)*100) : 0;

  document.getElementById("mes-progress-fill").style.width = pctMes + "%";
  document.getElementById("mes-pct-label").textContent     = pctMes + "%";
  document.getElementById("mes-pago-label").textContent    = formatarMoeda(pagoMes) + " pagos";
  document.getElementById("mes-total-label").textContent   = "de " + formatarMoeda(totalMes);
}


function atualizarTela() {
  renderizarDashboard();
  renderizarTabela();
  renderizarAlertas();
  renderizarGrafico();
  renderizarPrevisao();
}

function animarValor(el, valorAntigo, valorNovo, isMoeda) {
  if (!el) return;

  if (valorAntigo === valorNovo) {
    el.textContent = isMoeda ? formatarMoeda(valorNovo) : String(valorNovo);
    return;
  }

  cancelAnimationFrame(el._animFrame);

  const duracao = 600;
  const inicio  = performance.now();

  el.classList.remove("valor-pulse");
  el.offsetWidth;
  el.classList.add("valor-pulse");

  function passo(agora) {
    const progresso = Math.min((agora - inicio) / duracao, 1);
    const easing    = 1 - Math.pow(1 - progresso, 3); // ease-out cúbico
    const atual     = valorAntigo + (valorNovo - valorAntigo) * easing;

    el.textContent = isMoeda ? formatarMoeda(atual) : String(Math.round(atual));

    if (progresso < 1) {
      el._animFrame = requestAnimationFrame(passo);
    } else {
      el.textContent = isMoeda ? formatarMoeda(valorNovo) : String(valorNovo);
    }
  }

  el._animFrame = requestAnimationFrame(passo);
}

function renderizarDashboard() {
  const total      = dividas.length;
  const valorTotal = dividas.reduce((s,d) => s + d.valor, 0);
  const pendentes  = dividas.filter((d) => d.status !== "pago").length;
  const pagas      = dividas.filter((d) => d.status === "pago");
  const valorPago  = pagas.reduce((s,d) => s + d.valor, 0);
  const pct        = valorTotal > 0 ? Math.round((valorPago/valorTotal)*100) : 0;

  animarValor(resumoTotal,     valoresAnteriores.total,      total,      false);
  animarValor(resumoValor,     valoresAnteriores.valorTotal, valorTotal, true);
  animarValor(resumoPendentes, valoresAnteriores.pendentes,  pendentes,  false);
  animarValor(resumoPagas,     valoresAnteriores.valorPago,  valorPago,  true);

  resumoPagasCount.textContent = pagas.length + " dívida" + (pagas.length !== 1 ? "s" : "") + " paga" + (pagas.length !== 1 ? "s" : "") + " (" + pct + "%)";
  barraProgresso.style.width   = pct + "%";
  if (cardPctLabel) cardPctLabel.textContent = pct + "% do total pago";

  valoresAnteriores = { total, valorTotal, pendentes, valorPago };
}

function renderizarTabela() {
  let lista = aplicarPesquisa(dividas);
  lista     = aplicarFiltro(lista);
  lista     = aplicarOrdenacao(lista);

  tabelaCorpo.innerHTML = "";
  mobileCards.innerHTML = "";

  if (lista.length === 0) {
    tabelaVazia.classList.remove("hidden"); return;
  }
  tabelaVazia.classList.add("hidden");
  lista.forEach((d) => {
    tabelaCorpo.appendChild(criarLinha(d));
    mobileCards.appendChild(criarCardMobile(d));
  });
}

function criarLinha(d) {
  const tr  = document.createElement("tr");
  const sit = calcularSituacao(d);

  if (sit === "vencida") tr.classList.add("linha-vencida");
  if (sit === "proxima") tr.classList.add("linha-proxima");
  if (sit === "paga")    tr.classList.add("linha-paga");

  const tdC = td(tr, d.credor);
  if (d.parcelado && d.parcAtual && d.parcTotal) {
    const pInfo = document.createElement("div");
    pInfo.classList.add("parcela-info");
    pInfo.textContent = `Parcela ${d.parcAtual}/${d.parcTotal}`;
    tdC.appendChild(pInfo);
  }

  
  td(tr, d.nomeDivida);

  const celV = td(tr, formatarMoeda(d.valor));
  celV.classList.add("valor-cel");

  const mesIdx  = (d.mesVencimento || 1) - 1;
  const celVenc = td(tr, "Dia " + d.vencimento + " / " + MESES_ABREV[mesIdx]);
  if (sit === "vencida") celVenc.appendChild(criarTag("Vencida", "tag-vencida"));
  if (sit === "proxima") celVenc.appendChild(criarTag("Breve",   "tag-proxima"));
  if (d.dataPagamento) {
    const dp = document.createElement("div");
    dp.classList.add("data-pagamento");
    dp.textContent = "Pago em " + new Date(d.dataPagamento).toLocaleDateString("pt-BR");
    celVenc.appendChild(dp);
  }

  const tdS   = document.createElement("td");
  tdS.appendChild(criarBadge(sit, d.status));
  tr.appendChild(tdS);

  const tdA = document.createElement("td");
  tdA.classList.add("col-acoes");
  tdA.appendChild(botao(d.status === "pago" ? "Reabrir" : "✓ Pagar", "btn-pay",    () => alternarStatus(d.id)));
  tdA.appendChild(botao("Editar",   "btn-edit",   () => editarDivida(d.id)));
  tdA.appendChild(botao("Excluir",  "btn-delete", () => excluirDivida(d.id)));
  if (d.dataPagamento) {
    tdA.appendChild(botao("Histórico", "btn-hist", () => abrirHistorico(d.id)));
  }
  tr.appendChild(tdA);

  return tr;
}

function criarCardMobile(d) {
  const sit = calcularSituacao(d);
  const div = document.createElement("div");
  div.classList.add("mobile-card", "card-" + sit);

  const mesIdx = (d.mesVencimento || 1) - 1;
  const parcelaStr = d.parcelado && d.parcAtual && d.parcTotal
    ? `<span class="parcela-info" style="font-size:.7rem;">Parcela ${d.parcAtual}/${d.parcTotal}</span>`
    : "";

  const dataPagStr = d.dataPagamento
    ? `<span class="data-pagamento" style="font-size:.7rem;">Pago em ${new Date(d.dataPagamento).toLocaleDateString("pt-BR")}</span>`
    : "";

  div.innerHTML = `
    <div class="mc-top">
      <div>
        <div class="mc-credor">${d.credor}</div>
        ${parcelaStr}
      </div>
      <div class="mc-valor">${formatarMoeda(d.valor)}</div>
    </div>
    <div class="mc-nome">${d.nomeDivida}</div>
    <div class="mc-bottom">
      <div>
        <div class="mc-venc">Dia ${d.vencimento} / ${MESES_ABREV[mesIdx]} ${sit === "vencida" ? "🔴" : sit === "proxima" ? "⚠️" : ""}</div>
        ${dataPagStr}
      </div>
      <div class="mc-actions">
        <button class="btn btn-small btn-pay">${d.status === "pago" ? "Reabrir" : "✓ Pagar"}</button>
        <button class="btn btn-small btn-edit">Editar</button>
        <button class="btn btn-small btn-delete">✕</button>
      </div>
    </div>
  `;

  div.querySelector(".btn-pay").addEventListener("click",    () => alternarStatus(d.id));
  div.querySelector(".btn-edit").addEventListener("click",   () => editarDivida(d.id));
  div.querySelector(".btn-delete").addEventListener("click", () => excluirDivida(d.id));

  return div;
}

function criarBadge(sit, status) {
  const badge = document.createElement("span");
  const dot   = document.createElement("span");
  dot.classList.add("badge-dot");
  badge.classList.add("badge");

  if (sit === "vencida") {
    badge.classList.add("badge-vencida");
    badge.appendChild(dot);
    badge.appendChild(document.createTextNode("Vencida"));
  } else if (status === "pago") {
    badge.classList.add("badge-pago");
    badge.appendChild(dot);
    badge.appendChild(document.createTextNode("Pago"));
  } else {
    badge.classList.add("badge-pendente");
    badge.appendChild(dot);
    badge.appendChild(document.createTextNode("Pendente"));
  }
  return badge;
}

function td(tr, texto) {
  const el = document.createElement("td");
  el.textContent = texto;
  tr.appendChild(el);
  return el;
}

function botao(texto, cls, cb) {
  const b = document.createElement("button");
  b.classList.add("btn", "btn-small", cls);
  b.textContent = texto;
  b.addEventListener("click", cb);
  return b;
}

function criarTag(texto, cls) {
  const s = document.createElement("span");
  s.classList.add("tag-aviso", cls);
  s.textContent = texto;
  return s;
}

function formatarMoeda(v) {
  return "R$ " + Number(v).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function mostrarToast(msg, tipo = "info") {
  toast.textContent = msg;
  toast.className   = "toast show toast-" + tipo;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toast.classList.remove("show"), 2800);
}


function abrirHistorico(id) {
  const d = dividas.find(x => x.id === id);
  if (!d) return;

  const modal   = document.getElementById("modal-historico");
  const titulo  = document.getElementById("modal-titulo");
  const conteudo= document.getElementById("modal-conteudo");

  titulo.textContent = `Histórico — ${d.credor}`;
  conteudo.innerHTML = "";

  const rows = [];

  if (d.criadoEm) {
    rows.push({ icon: "📋", label: "Cadastrado em", val: new Date(d.criadoEm).toLocaleDateString("pt-BR", { day:"2-digit", month:"long", year:"numeric" }) });
  }
  if (d.dataPagamento) {
    rows.push({ icon: "✅", label: "Pago em", val: new Date(d.dataPagamento).toLocaleDateString("pt-BR", { day:"2-digit", month:"long", year:"numeric" }) });
    rows.push({ icon: "💰", label: "Valor pago", val: formatarMoeda(d.valor) });
  }
  if (d.parcelado && d.parcAtual && d.parcTotal) {
    rows.push({ icon: "📊", label: "Parcela", val: `${d.parcAtual} de ${d.parcTotal}` });
  }

  rows.forEach(row => {
    const el = document.createElement("div");
    el.classList.add("hist-row");
    el.innerHTML = `
      <div class="hist-icon">${row.icon}</div>
      <div>
        <div class="hist-label">${row.label}</div>
        <div class="hist-val">${row.val}</div>
      </div>
    `;
    conteudo.appendChild(el);
  });

  modal.classList.remove("hidden");
}

document.getElementById("modal-fechar").addEventListener("click", () => {
  document.getElementById("modal-historico").classList.add("hidden");
});

document.getElementById("modal-historico").addEventListener("click", (e) => {
  if (e.target === e.currentTarget) e.currentTarget.classList.add("hidden");
});



form.addEventListener("submit", salvarDivida);
btnCancelar.addEventListener("click", resetarFormulario);

toggleParcela.addEventListener("change", () => {
  parcelaFields.classList.toggle("hidden", !toggleParcela.checked);
  parcelaTotalField.classList.toggle("hidden", !toggleParcela.checked);
});

inputPesquisa.addEventListener("input", (e) => {
  termoPesquisa = e.target.value;
  renderizarTabela();
});

selectFiltroStatus.addEventListener("change", (e) => {
  filtroStatus = e.target.value;
  renderizarTabela();
});


selectOrdenacao.addEventListener("change", (e) => {
  switch (e.target.value) {
    case "vencimento": ordenarCampo = "vencimento"; ordenarDirecao = "asc";  break;
    case "valor-desc":  ordenarCampo = "valor";      ordenarDirecao = "desc"; break;
    case "valor-asc":   ordenarCampo = "valor";      ordenarDirecao = "asc";  break;
    case "nome":        ordenarCampo = "credor";     ordenarDirecao = "asc";  break;
  }
  atualizarIndicadoresOrdenacao();
  renderizarTabela();
});

document.querySelectorAll("th.th-sortable").forEach((th) => {
  th.setAttribute("tabindex", "0");
  th.setAttribute("role", "button");
  th.addEventListener("click", () => ordenarPorColuna(th.dataset.sort));
  th.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      ordenarPorColuna(th.dataset.sort);
    }
  });
});


function criarDadosExemplo() {
  const hoje    = new Date();
  const diaHoje = hoje.getDate();
  const mes     = hoje.getMonth() + 1;
  const proxMes = mes === 12 ? 1 : mes + 1;

  dividas = [
    {
      id: proximoId++, credor: "Banco Alfa",
      nomeDivida: "Empréstimo pessoal",
      valor: 1250.50, vencimento: Math.max(1, diaHoje - 2),
      mesVencimento: mes, status: "pendente",
      parcelado: true, parcAtual: 4, parcTotal: 12,
      criadoEm: new Date().toISOString(), dataPagamento: null
    },
    {
      id: proximoId++, credor: "Cartão Visa",
      nomeDivida: "Fatura do cartão",
      valor: 480.90, vencimento: Math.min(31, diaHoje + 2),
      mesVencimento: mes, status: "pendente",
      parcelado: false, parcAtual: null, parcTotal: null,
      criadoEm: new Date().toISOString(), dataPagamento: null
    },
    {
      id: proximoId++, credor: "Imobiliária Lar",
      nomeDivida: "Aluguel",
      valor: 950.00, vencimento: 5,
      mesVencimento: mes, status: "pago",
      parcelado: false, parcAtual: null, parcTotal: null,
      criadoEm: new Date(Date.now() - 86400000 * 10).toISOString(),
      dataPagamento: new Date(Date.now() - 86400000 * 3).toISOString()
    },
    {
      id: proximoId++, credor: "Financeira Norte",
      nomeDivida: "Parcela do financiamento",
      valor: 620.00, vencimento: 10,
      mesVencimento: proxMes, status: "pendente",
      parcelado: true, parcAtual: 7, parcTotal: 24,
      criadoEm: new Date().toISOString(), dataPagamento: null
    }
  ];
  salvarDados();
}

aplicarTemaMensal();
iniciarModoEscuro();
iniciarRelogio();
iniciarParticulas();
carregarDados();
atualizarIndicadoresOrdenacao();
atualizarTela();