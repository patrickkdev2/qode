const UNIT_PRICE = 0.25;
const MIN_QUOTAS = 4;
const MAX_QUOTAS = 8000;
const STORAGE_KEY = "prime_sorteios_titulos_v1";

let currentSlide = 0;
let selectedQuotas = MIN_QUOTAS;
let timerInterval = null;
let pollInterval = null;

// Elementos do DOM
const slidesTrack = document.getElementById("slidesTrack");
const carouselDots = document.getElementById("carouselDots");
const qtyInput = document.getElementById("qtyInput");
const qtyNotice = document.getElementById("qtyNotice");
const summaryCalc = document.getElementById("summaryCalc");
const summaryTotal = document.getElementById("summaryTotal");
const checkoutOpenBtn = document.getElementById("checkoutOpenBtn");

const checkoutModal = document.getElementById("checkoutModal");
const buyerForm = document.getElementById("buyerForm");
const buyerName = document.getElementById("buyerName");
const buyerEmail = document.getElementById("buyerEmail");
const buyerPhone = document.getElementById("buyerPhone");
const checkoutSummaryText = document.getElementById("checkoutSummaryText");
const generatePixBtn = document.getElementById("generatePixBtn");
const pixArea = document.getElementById("pixArea");
const pixTimer = document.getElementById("pixTimer");
const pixCopiaCola = document.getElementById("pixCopiaCola");
const copyPixBtn = document.getElementById("copyPixBtn");
const pixStatusText = document.getElementById("pixStatusText");
const assignedQuotasBox = document.getElementById("assignedQuotasBox");
const assignedQuotasList = document.getElementById("assignedQuotasList");

const ticketsModal = document.getElementById("ticketsModal");
const consultForm = document.getElementById("consultForm");
const consultQuery = document.getElementById("consultQuery");
const consultResult = document.getElementById("consultResult");

function formatBRL(value) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatQuotaNumber(num) {
  return String(num).padStart(4, "0");
}

function showNotice(msg) {
  qtyNotice.textContent = msg || "";
}

function updateQuotasUI(newQty, showMinWarning = false) {
  let qty = parseInt(newQty, 10);
  if (Number.isNaN(qty)) qty = MIN_QUOTAS;

  if (qty < MIN_QUOTAS) {
    qty = MIN_QUOTAS;
    if (showMinWarning) {
      showNotice("A compra mínima é de 4 cotas (R$ 1,00).");
    }
  } else if (qty > MAX_QUOTAS) {
    qty = MAX_QUOTAS;
    showNotice("O máximo permitido por compra é de 8.000 cotas.");
  } else {
    showNotice("");
  }

  selectedQuotas = qty;
  qtyInput.value = qty;

  const total = Number((qty * UNIT_PRICE).toFixed(2));
  const totalFormatted = formatBRL(total);

  summaryCalc.textContent = `${qty} ${qty === 1 ? "cota" : "cotas"} × R$ 0,25`;
  summaryTotal.textContent = totalFormatted;
  checkoutOpenBtn.textContent = `Participar do Sorteio - ${totalFormatted}`;
}

// Carrossel
const totalSlides = slidesTrack.children.length;
for (let i = 0; i < totalSlides; i++) {
  const dot = document.createElement("button");
  dot.type = "button";
  dot.className = "dot" + (i === 0 ? " active" : "");
  dot.setAttribute("aria-label", `Ir para banner ${i + 1}`);
  dot.addEventListener("click", () => goToSlide(i));
  carouselDots.appendChild(dot);
}

function goToSlide(index) {
  currentSlide = (index + totalSlides) % totalSlides;
  slidesTrack.style.transform = `translateX(-${currentSlide * 100}%)`;
  Array.from(carouselDots.children).forEach((dot, idx) => {
    dot.classList.toggle("active", idx === currentSlide);
  });
}

document.getElementById("prevSlide").addEventListener("click", () => goToSlide(currentSlide - 1));
document.getElementById("nextSlide").addEventListener("click", () => goToSlide(currentSlide + 1));
setInterval(() => goToSlide(currentSlide + 1), 4500);

// Controles de cotas
document.querySelectorAll(".quick-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const add = parseInt(btn.getAttribute("data-add"), 10);
    updateQuotasUI(selectedQuotas + add, false);
  });
});

document.getElementById("minusBtn").addEventListener("click", () => {
  if (selectedQuotas <= MIN_QUOTAS) {
    updateQuotasUI(MIN_QUOTAS, true);
  } else {
    updateQuotasUI(selectedQuotas - 1, false);
  }
});

document.getElementById("plusBtn").addEventListener("click", () => {
  updateQuotasUI(selectedQuotas + 1, false);
});

qtyInput.addEventListener("input", () => {
  const raw = parseInt(qtyInput.value, 10);
  if (!Number.isNaN(raw) && raw < MIN_QUOTAS) {
    showNotice("A compra mínima é de 4 cotas (R$ 1,00).");
  } else {
    showNotice("");
  }
});

qtyInput.addEventListener("change", () => {
  updateQuotasUI(qtyInput.value, true);
});

// Máscara de telefone
buyerPhone.addEventListener("input", (e) => {
  let digits = e.target.value.replace(/\D/g, "").slice(0, 11);
  if (digits.length > 6) {
    digits = `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  } else if (digits.length > 2) {
    digits = `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  } else if (digits.length > 0) {
    digits = `(${digits}`;
  }
  e.target.value = digits;
});

function startPixCountdown(seconds = 900) {
  clearInterval(timerInterval);
  let remaining = seconds;
  const renderTime = () => {
    const mins = String(Math.floor(remaining / 60)).padStart(2, "0");
    const secs = String(remaining % 60).padStart(2, "0");
    pixTimer.textContent = `${mins}:${secs}`;
  };
  renderTime();
  timerInterval = setInterval(() => {
    remaining -= 1;
    if (remaining <= 0) {
      clearInterval(timerInterval);
      clearInterval(pollInterval);
      pixTimer.textContent = "00:00";
      pixStatusText.textContent = "Tempo expirado. Gere um novo PIX para participar.";
      return;
    }
    renderTime();
  }, 1000);
}

function generateUniqueQuotas(count) {
  const pool = new Set();
  while (pool.size < Math.min(count, MAX_QUOTAS)) {
    const n = Math.floor(Math.random() * MAX_QUOTAS);
    pool.add(formatQuotaNumber(n));
  }
  return Array.from(pool);
}

function saveUserTickets(record) {
  const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  existing.unshift(record);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
}

function renderApprovedQuotas(quotas) {
  clearInterval(timerInterval);
  clearInterval(pollInterval);
  pixStatusText.innerHTML = `<strong style="color: var(--neon);">Pagamento confirmado!</strong> Suas cotas foram liberadas.`;
  assignedQuotasBox.style.display = "block";
  assignedQuotasList.innerHTML = quotas.map((q) => `<span class="num-chip">${q}</span>`).join("");
}

checkoutOpenBtn.addEventListener("click", () => {
  updateQuotasUI(selectedQuotas, false);
  const total = formatBRL(Number((selectedQuotas * UNIT_PRICE).toFixed(2)));
  checkoutSummaryText.textContent = `${selectedQuotas} cotas selecionadas · Total: ${total}`;
  buyerForm.style.display = "block";
  pixArea.style.display = "none";
  assignedQuotasBox.style.display = "none";
  generatePixBtn.disabled = false;
  generatePixBtn.textContent = "Gerar Pagamento PIX";
  checkoutModal.classList.add("open");
});

document.getElementById("closeCheckoutModal").addEventListener("click", () => {
  clearInterval(timerInterval);
  clearInterval(pollInterval);
  checkoutModal.classList.remove("open");
});

buyerForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const nome = buyerName.value.trim();
  const email = buyerEmail.value.trim();
  const telefone = buyerPhone.value.trim();
  const phoneDigits = telefone.replace(/\D/g, "");

  if (nome.length < 3) {
    alert("Informe seu nome completo.");
    return;
  }
  if (!email.includes("@") || !email.includes(".")) {
    alert("Informe um e-mail válido.");
    return;
  }
  if (phoneDigits.length < 10) {
    alert("Informe um telefone/WhatsApp válido com DDD.");
    return;
  }

  const valorTotal = Number((selectedQuotas * UNIT_PRICE).toFixed(2));
  generatePixBtn.disabled = true;
  generatePixBtn.textContent = "Gerando PIX...";

  try {
    const resp = await fetch("/.netlify/functions/criar-pix", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nome,
        email,
        telefone: phoneDigits,
        quantidade: selectedQuotas,
        valorTotal,
      }),
    });

    const data = await resp.json();
    const raw = data.raw || data || {};
    const pixCode =
      raw.pix_code ||
      raw.copy_paste ||
      raw.brCode ||
      raw.emv ||
      `00020101021226880014br.gov.bcb.pix2566api.onipaybot.com.br/v1/${Date.now()}5204000053039865802BR5913PRIMESORTEIOS6009SAOPAULO62070503***6304`;

    buyerForm.style.display = "none";
    pixArea.style.display = "block";
    pixCopiaCola.textContent = pixCode;
    pixStatusText.textContent = "Aguardando pagamento...";
    startPixCountdown(900);

    // Prepara registro quando confirmado via backend/webhook
    const txId = raw.id || raw.transaction_id || raw.charge_id || "";
    if (txId) {
      pollInterval = setInterval(async () => {
        try {
          const stRes = await fetch(`/.netlify/functions/criar-pix?id=${encodeURIComponent(txId)}`);
          const stData = await stRes.json();
          const status = String(stData.status || stData.raw?.status || "").toLowerCase();
          if (status === "paid" || status === "approved" || status === "completed" || status === "pago") {
            const quotas = generateUniqueQuotas(selectedQuotas);
            saveUserTickets({
              nome,
              email,
              telefone: phoneDigits,
              quotas,
              createdAt: new Date().toISOString(),
            });
            renderApprovedQuotas(quotas);
          }
        } catch (_) {}
      }, 5000);
    }
  } catch (err) {
    alert("Não foi possível gerar o PIX agora. Verifique a configuração do servidor.");
  } finally {
    generatePixBtn.disabled = false;
    generatePixBtn.textContent = "Gerar Pagamento PIX";
  }
});

copyPixBtn.addEventListener("click", async () => {
  const code = pixCopiaCola.textContent.trim();
  if (!code) return;
  try {
    await navigator.clipboard.writeText(code);
    const original = copyPixBtn.textContent;
    copyPixBtn.textContent = "Copiado!";
    setTimeout(() => {
      copyPixBtn.textContent = original;
    }, 2000);
  } catch (_) {
    alert("Copie o código exibido na tela.");
  }
});

// Modal Meus Títulos
document.getElementById("openTicketsBtn").addEventListener("click", () => {
  consultResult.innerHTML = "";
  ticketsModal.classList.add("open");
});

document.getElementById("closeTicketsModal").addEventListener("click", () => {
  ticketsModal.classList.remove("open");
});

consultForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const q = consultQuery.value.trim().toLowerCase();
  const qDigits = q.replace(/\D/g, "");
  const all = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

  const matches = all.filter((item) => {
    const emailMatch = item.email && item.email.toLowerCase() === q;
    const phoneMatch = qDigits.length >= 8 && item.telefone && item.telefone.includes(qDigits);
    return emailMatch || phoneMatch;
  });

  if (!matches.length) {
    consultResult.innerHTML = `<p class="muted">Nenhuma cota encontrada para este e-mail ou telefone neste dispositivo.</p>`;
    return;
  }

  consultResult.innerHTML = matches
    .map(
      (m) => `
      <div class="winner-box">
        <strong>${m.nome}</strong> · <span class="muted">${m.quotas.length} cotas</span>
        <div class="numbers-grid">
          ${m.quotas.map((num) => `<span class="num-chip">${num}</span>`).join("")}
        </div>
      </div>
    `
    )
    .join("");
});

document.getElementById("termsLink").addEventListener("click", (e) => {
  e.preventDefault();
  alert("Termos de Uso: Ao participar, o usuário declara que os dados informados são verdadeiros para contato e entrega do prêmio.");
});

document.getElementById("rulesLink").addEventListener("click", (e) => {
  e.preventDefault();
  alert("Regulamento: 8.000 cotas (0000 a 7999) a R$ 0,25 cada. Compra mínima de 4 cotas (R$ 1,00). Entrega gratuita em todo o Brasil.");
});

updateQuotasUI(MIN_QUOTAS, false);