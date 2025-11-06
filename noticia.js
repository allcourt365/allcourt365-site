// ========= bootstrap =========
const LOG_PREFIX = "[Notícia]";

function ready(fn) {
  document.readyState !== "loading"
    ? fn()
    : document.addEventListener("DOMContentLoaded", fn);
}

ready(() => {
  if (window.firebaseReady) initPage();
  else window.addEventListener("firebaseReady", initPage);
});

async function initPage() {
  try {
    // 1) Captura o ID da URL SEMPRE como string válida
    const rawId = new URLSearchParams(location.search).get("id");
    const newsId = (rawId ?? "").trim();

    if (!newsId || newsId.toLowerCase() === "nan") {
      console.error(LOG_PREFIX, "ID inválido na URL:", rawId);
      return showError("Notícia não encontrada (falta ?id=...).");
    }

    // 2) Expõe globalmente e loga
    window.currentNewsId = String(newsId);
    console.log(LOG_PREFIX, "Abrindo notícia (ID):", window.currentNewsId);

    // 3) Executa as features
    await loadNewsDetail(window.currentNewsId);
    await initializeLikeSystem(window.currentNewsId);
    await loadOtherNews(window.currentNewsId);
  } catch (e) {
    console.error(LOG_PREFIX, "Falha no init:", e);
    showError("Erro ao carregar a página da notícia.");
  }
}

// ========= carregar notícia =========
async function loadNewsDetail(newsId) {
  try {
    const db = window.firebaseDb;
    const newsRef = window.firebaseDoc(db, "news", String(newsId));
    const snap = await window.firebaseGetDoc(newsRef);

    if (!snap.exists()) {
      return showError("Notícia não encontrada no banco de dados.");
    }

    const article = snap.data();
    console.log(LOG_PREFIX, "Dados da notícia:", article);

    // título da página
    document.title = `${article.title} - AllCourt365`;

    // imagem (opcional)
    if (article.image) {
      const img = document.getElementById("article-image");
      img.src = article.image;
      img.alt = article.title || "Notícia";
      document.getElementById("news-image").classList.remove("hidden");
    }

    // título
    document.getElementById("article-title").textContent =
      article.title || "Notícia";

    // meta
    const publishDate = article.publishDate
      ? new Date(article.publishDate).toLocaleDateString("pt-BR")
      : article.date
      ? new Date(article.date).toLocaleDateString("pt-BR")
      : "-";
    const author = article.author || "Redação TC22A";
    document.getElementById(
      "publish-info"
    ).innerHTML = `Publicado em <strong>${publishDate}</strong> por <strong>${author}</strong>`;

    // resumo
    const sumEl = document.getElementById("article-summary");
    if (article.summary)
      sumEl.innerHTML = `<p><strong>${article.summary}</strong></p>`;
    else sumEl.style.display = "none";

    // conteúdo (mantém quebras)
    document.getElementById("article-content").innerHTML = `<p>${(
      article.content || ""
    ).replace(/\n/g, "<br>")}</p>`;
  } catch (e) {
    console.error(LOG_PREFIX, "Erro ao carregar notícia:", e);
    showError("Erro ao carregar notícia.");
  }
}

function showError(msg) {
  document.getElementById("article-title").textContent = "Erro";
  document.getElementById("publish-info").textContent = "";
  document.getElementById("article-summary").innerHTML = `<p>${msg}</p>`;
  document.getElementById("article-content").innerHTML = "";
}

// ========= curtidas globais =========
let currentLikes = 0;

async function initializeLikeSystem(newsId) {
  const id = String(newsId);
  const db = window.firebaseDb;
  const likeRef = window.firebaseDoc(db, "likes", id);

  console.log(LOG_PREFIX, "Inicializando curtidas para notícia:", id);

  // cria doc se não existir
  const first = await window.firebaseGetDoc(likeRef);
  if (!first.exists()) {
    await window.firebaseSetDoc(likeRef, { count: 0 });
  }

  // listener ao vivo
  window.firebaseOnSnapshot(likeRef, (snap) => {
    if (snap.exists()) {
      currentLikes = Number(snap.data().count || 0);
      // log para depuração visual
      // console.log(LOG_PREFIX, "Curtidas em tempo real:", currentLikes);
      updateLikeUI();
    }
  });

  // clique do botão
  const btn = document.getElementById("like-button");
  if (btn) {
    btn.addEventListener("click", async () => {
      try {
        const liked = hasUserLiked(id);
        if (liked) {
          await window.firebaseUpdateDoc(likeRef, {
            count: window.firebaseIncrement(-1),
          });
          setUserLike(id, false);
        } else {
          await window.firebaseUpdateDoc(likeRef, {
            count: window.firebaseIncrement(1),
          });
          setUserLike(id, true);
        }
        // UI é atualizada pelo onSnapshot
      } catch (e) {
        console.error(LOG_PREFIX, "Erro ao curtir:", e);
        alert("Não foi possível registrar a curtida agora.");
      }
    });
  }

  // status
  const status = document.getElementById("like-status");
  if (status) status.textContent = ""; // limpo
}

// ======== PADRÃO VISUAL DO BOTÃO DE CURTIDAS (pelo total) =========
function updateLikeUI() {
  const btn = document.getElementById("like-button");
  if (!btn) return;

  const heart = btn.querySelector(".heart-icon");
  const count = document.getElementById("like-count");

  // Atualiza contador
  count.textContent = currentLikes;

  // Visual baseado APENAS na contagem global
  if (currentLikes > 0) {
    heart.textContent = "♥";
    heart.style.color = "#ff4757";   // vermelho quando há curtidas
    btn.classList.add("has-likes");  // classe opcional para seu CSS
  } else {
    heart.textContent = "♡";
    heart.style.color = "#ffffff";   // branco puro quando 0 curtidas
    btn.classList.remove("has-likes");
  }
}

// controle local por usuário (apenas marcação do “já curtiu”)
function getUserLikes() {
  try {
    return JSON.parse(localStorage.getItem("userLikes") || "{}");
  } catch {
    return {};
  }
}
function hasUserLiked(id) {
  const m = getUserLikes();
  return m[id] === true;
}
function setUserLike(id, liked) {
  const m = getUserLikes();
  m[id] = liked;
  localStorage.setItem("userLikes", JSON.stringify(m));
}

// ========= outras notícias =========
async function loadOtherNews(currentId) {
  const db = window.firebaseDb;
  const snap = await window.firebaseGetDocs(
    window.firebaseCollection(db, "news")
  );
  const all = [];
  snap.forEach((d) => all.push(d.data()));
  const others = all.filter((n) => n.id !== currentId);

  const container = document.getElementById("other-news-list");
  if (!others.length) {
    container.innerHTML =
      '<p class="no-other-news">Não há outras notícias disponíveis.</p>';
    return;
  }

  others.sort((a, b) => {
    const da = a.publishDate ? new Date(a.publishDate) : new Date(a.date || 0);
    const dbb = b.publishDate ? new Date(b.publishDate) : new Date(b.date || 0);
    return dbb - da;
  });

  container.innerHTML = others
    .map((item) => {
      const publishDate = item.publishDate
        ? new Date(item.publishDate).toLocaleDateString("pt-BR")
        : new Date(item.date).toLocaleDateString("pt-BR");
      const author = item.author || "Redação TC22A";
      return `
      <div class="other-news-item">
        ${
          item.image
            ? `<div class="other-news-image"><img src="${item.image}" alt="${item.title}"></div>`
            : ""
        }
        <div class="other-news-content">
          <h3 class="other-news-title"><a href="noticia.html?id=${item.id}">${item.title}</a></h3>
          <p class="other-news-meta"><span class="news-date">${publishDate}</span> <span class="news-author">por ${author}</span></p>
          ${item.summary ? `<p class="other-news-summary">${item.summary}</p>` : ""}
          <a href="noticia.html?id=${item.id}" class="other-news-link">Leia mais →</a>
        </div>
      </div>
    `;
    })
    .join("");
}

// ===== DEBUG opcional: listar IDs de news no console
window.addEventListener("firebaseReady", async () => {
  try {
    const { collection, getDocs } = await import(
      "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js"
    );
    const snap = await getDocs(collection(window.firebaseDb, "news"));
    console.log("[DEBUG] Documentos em 'news':");
    snap.forEach((d) => console.log(" - id:", d.id, " title:", d.data()?.title));
  } catch (e) {
    console.error("[DEBUG] Falha ao listar 'news':", e);
  }
});
