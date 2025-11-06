// =============================
// 🔥 Firestore Functions Module
// =============================
// Este arquivo centraliza todas as consultas ao Firestore
// e garante que o Firebase esteja inicializado antes de qualquer operação.

import {
  getFirestore,
  collection,
  getDocs,
  getDoc,
  doc,
  query,
  orderBy,
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// =============================
// ✅ Inicialização do Firestore
// =============================
let db;

try {
  // Garante que o Firebase foi inicializado no firebase-config.js
  db = window.firebaseDb || getFirestore();
  console.log("[Firestore] Conexão estabelecida com sucesso.");
} catch (error) {
  console.error("[Firestore] Erro ao inicializar:", error);
}

// ===================================================
// 🔹 Função: Buscar TODAS as notícias (ordenadas por data)
// ===================================================
export async function getAllNewsFromFirestore() {
  try {
    const newsRef = collection(db, "news");
    const q = query(newsRef, orderBy("date", "desc"));
    const snapshot = await getDocs(q);
    const news = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    console.log(`[Firestore] ${news.length} notícias carregadas.`);
    return news;
  } catch (err) {
    console.error("[Firestore] Erro ao buscar notícias:", err);
    return [];
  }
}

// ================================================
// 🔹 Função: Buscar TODOS os clubes cadastrados
// ================================================
export async function getAllClubsFromFirestore() {
  try {
    const clubsRef = collection(db, "clubs");
    const snapshot = await getDocs(clubsRef);
    const clubs = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    console.log(`[Firestore] ${clubs.length} clubes carregados.`);
    return clubs;
  } catch (err) {
    console.error("[Firestore] Erro ao buscar clubes:", err);
    return [];
  }
}

// ==================================================
// 🔹 Função: Buscar uma notícia específica pelo ID
// ==================================================
export async function getNewsById(newsId) {
  try {
    const docRef = doc(db, "news", newsId);
    const snap = await getDoc(docRef);

    if (snap.exists()) {
      console.log(`[Firestore] Notícia encontrada: ${newsId}`);
      return { id: snap.id, ...snap.data() };
    } else {
      console.warn(`[Firestore] Nenhuma notícia encontrada com ID ${newsId}`);
      return null;
    }
  } catch (err) {
    console.error("[Firestore] Erro ao buscar notícia:", err);
    return null;
  }
}

// ===================================================
// 🔹 Função: Buscar curtidas (likes) de uma notícia
// ===================================================
export async function getLikesByNewsId(newsId) {
  try {
    const likesRef = doc(db, "likes", newsId);
    const snap = await getDoc(likesRef);

    if (snap.exists()) {
      const data = snap.data();
      return data.count || 0;
    } else {
      return 0;
    }
  } catch (err) {
    console.error("[Firestore] Erro ao buscar curtidas:", err);
    return 0;
  }
}
