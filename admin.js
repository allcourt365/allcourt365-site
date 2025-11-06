import { db, doc, getDoc, setDoc, updateDoc } from './firebase-config.js';
import { collection, addDoc, getDocs, deleteDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Deletar clube do Firestore
async function deleteClubFromFirestore(id) {
    const clubRef = doc(db, 'clubs', String(id));
    await deleteDoc(clubRef);
}

// Deletar notícia do Firestore
async function deleteNewsFromFirestore(id) {
    const newsRef = doc(db, 'news', String(id));
    await deleteDoc(newsRef);
}

// Salvar clube no Firestore
async function saveClubToFirestore(club) {
    // Gera um ID único baseado no slug
    const clubRef = doc(db, 'clubs', club.slug);
    await setDoc(clubRef, {
        ...club,
        id: club.slug // Garante que o id seja o slug
    });
}

// ===== CREDENCIAIS DE ADMINISTRADOR =====
const ADMIN_CREDENTIALS = {
    username: 'admin',
    password: 'admin365'
};

// ===== ESTADO DA SESSÃO =====
let isLoggedIn = false;
let editingNewsId = null;
let currentMode = 'list'; // 'list', 'add', 'edit', 'delete'
let selectedNewsForAction = null;

// ===== FUNÇÃO DE LOGIN =====
document.getElementById('login-form').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    if (username === ADMIN_CREDENTIALS.username && password === ADMIN_CREDENTIALS.password) {
        isLoggedIn = true;
        showAdminPanel();
        // Carregar dados do painel
        loadNewsList();
        loadClubsList();
    } else {
        alert('Credenciais inválidas! Tente novamente.');
    }
});

// ===== MOSTRAR PAINEL ADMIN =====
function showAdminPanel() {
    document.getElementById('login-section').style.display = 'none';
    document.getElementById('admin-panel').style.display = 'block';
    document.getElementById('logout-btn').classList.remove('hidden');
}

// ===== LOGOUT =====
document.getElementById('logout-btn').addEventListener('click', function(e) {
    e.preventDefault();
    isLoggedIn = false;
    document.getElementById('login-section').style.display = 'block';
    document.getElementById('admin-panel').style.display = 'none';
    document.getElementById('logout-btn').classList.add('hidden');
    document.getElementById('login-form').reset();
    hideAllNewsSections();
    currentMode = 'list';
});

// ===== NAVEGAÇÃO ENTRE ABAS =====
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', function() {
        const tabName = this.getAttribute('data-tab');
        
        // Remover active de todos
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        
        // Adicionar active ao clicado
        this.classList.add('active');
        document.getElementById(`${tabName}-tab`).classList.add('active');
    });
});

// ===== GERENCIAMENTO DE NOTÍCIAS =====

// Botões de ação para notícias
document.getElementById('add-news-btn').addEventListener('click', function() {
    currentMode = 'add';
    showNewsForm();
    clearNewsForm();
    document.getElementById('news-form-title').textContent = 'Adicionar Nova Notícia';
});

document.getElementById('edit-news-btn').addEventListener('click', function() {
    currentMode = 'edit';
    showEditNewsList();
});

document.getElementById('delete-news-btn').addEventListener('click', function() {
    currentMode = 'delete';
    showDeleteNewsList();
});

// Cancelar operações
document.getElementById('cancel-news-btn').addEventListener('click', function() {
    hideAllNewsSections();
    clearNewsForm();
    currentMode = 'list';
});

document.getElementById('cancel-edit-btn').addEventListener('click', function() {
    hideAllNewsSections();
    currentMode = 'list';
});

document.getElementById('cancel-delete-btn').addEventListener('click', function() {
    hideAllNewsSections();
    currentMode = 'list';
});

// Funções para mostrar/esconder seções
function hideAllNewsSections() {
    document.getElementById('news-form-card').classList.add('hidden');
    document.getElementById('edit-news-list').classList.add('hidden');
    document.getElementById('delete-news-list').classList.add('hidden');
}

function showNewsForm() {
    hideAllNewsSections();
    document.getElementById('news-form-card').classList.remove('hidden');
    document.getElementById('news-form-card').scrollIntoView({ behavior: 'smooth' });
}

function showEditNewsList() {
    hideAllNewsSections();
    document.getElementById('edit-news-list').classList.remove('hidden');
    loadEditableNewsList();
    document.getElementById('edit-news-list').scrollIntoView({ behavior: 'smooth' });
}

function showDeleteNewsList() {
    hideAllNewsSections();
    document.getElementById('delete-news-list').classList.remove('hidden');
    loadDeletableNewsList();
    document.getElementById('delete-news-list').scrollIntoView({ behavior: 'smooth' });
}

function clearNewsForm() {
    document.getElementById('news-form').reset();
    document.getElementById('news-id').value = '';
    // Definir data padrão como hoje
    document.getElementById('news-publish-date').value = new Date().toISOString().split('T')[0];
    editingNewsId = null;
    selectedNewsForAction = null;
    hideImagePreview();
}

// Gerenciamento de upload de imagem
document.getElementById('news-image').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            showImagePreview(e.target.result);
        };
        reader.readAsDataURL(file);
    }
});

document.getElementById('remove-image-btn').addEventListener('click', function() {
    document.getElementById('news-image').value = '';
    hideImagePreview();
});

function showImagePreview(src) {
    const preview = document.getElementById('image-preview');
    const img = document.getElementById('preview-img');
    img.src = src;
    preview.classList.remove('hidden');
}

function hideImagePreview() {
    const preview = document.getElementById('image-preview');
    preview.classList.add('hidden');
}

// Funções Firestore para notícias
async function getAllNewsFromFirestore() {
    const querySnapshot = await getDocs(collection(db, 'news'));
    const news = [];
    querySnapshot.forEach((doc) => {
        news.push(doc.data());
    });
    return news;
}

// Funções Firestore para clubes
async function getAllClubsFromFirestore() {
    const querySnapshot = await getDocs(collection(db, 'clubs'));
    const clubs = [];
    querySnapshot.forEach((doc) => {
        clubs.push(doc.data());
    });
    return clubs;
}

// Carregar listas específicas para edição e exclusão
async function loadEditableNewsList() {
    const news = await getAllNewsFromFirestore();
    const container = document.getElementById('editable-news-list');
    if (news.length === 0) {
        container.innerHTML = '<p class="loading">Nenhuma notícia disponível para edição.</p>';
        return;
    }
    news.sort((a, b) => b.date - a.date);
    const html = news.map(item => `
        <div class="selectable-news-item" onclick="selectNewsForEdit('${item.id}')">
            <h4>${item.title}</h4>
            <p>${item.summary || item.content.substring(0, 100)}${(!item.summary && item.content.length > 100) ? '...' : ''}</p>
            <p class="meta">
                ${item.publishDate ? `Publicação: ${new Date(item.publishDate).toLocaleDateString('pt-BR')} • ` : ''}
                ${item.author ? `Por ${item.author} • ` : ''}
                Criado em ${new Date(item.date).toLocaleDateString('pt-BR')}
            </p>
        </div>
    `).join('');
    container.innerHTML = html;
}

async function loadDeletableNewsList() {
    const news = await getAllNewsFromFirestore();
    const container = document.getElementById('deletable-news-list');
    if (news.length === 0) {
        container.innerHTML = '<p class="loading">Nenhuma notícia disponível para exclusão.</p>';
        return;
    }
    news.sort((a, b) => b.date - a.date);
    const html = news.map(item => `
        <div class="selectable-news-item delete-item" onclick="selectNewsForDelete('${item.id}')">
            <h4>${item.title}</h4>
            <p>${item.summary || item.content.substring(0, 100)}${(!item.summary && item.content.length > 100) ? '...' : ''}</p>
            <p class="meta">
                ${item.publishDate ? `Publicação: ${new Date(item.publishDate).toLocaleDateString('pt-BR')} • ` : ''}
                ${item.author ? `Por ${item.author} • ` : ''}
                Criado em ${new Date(item.date).toLocaleDateString('pt-BR')}
            </p>
        </div>
    `).join('');
    container.innerHTML = html;
}

// Selecionar notícia para edição
function selectNewsForEdit(id) {
    getDoc(doc(db, 'news', String(id))).then((docSnap) => {
        const item = docSnap.data();
        if (item) {
            selectedNewsForAction = item;
            document.getElementById('news-id').value = item.id;
            document.getElementById('news-title').value = item.title;
            document.getElementById('news-publish-date').value = item.publishDate || '';
            document.getElementById('news-summary').value = item.summary || '';
            document.getElementById('news-content').value = item.content;
            document.getElementById('news-author').value = item.author || '';
            if (item.image) {
                showImagePreview(item.image);
            }
            editingNewsId = id;
            currentMode = 'edit';
            document.getElementById('news-form-title').textContent = 'Editar Notícia';
            showNewsForm();
        }
    });
}

// Selecionar notícia para exclusão
function selectNewsForDelete(id) {
    getDoc(doc(db, 'news', String(id))).then((docSnap) => {
        const item = docSnap.data();
        if (item && confirm(`Tem certeza que deseja deletar a notícia "${item.title}"?`)) {
            deleteNewsFromFirestore(id).then(() => {
                loadDeletableNewsList();
                loadNewsList();
                alert('Notícia deletada com sucesso!');
                getAllNewsFromFirestore().then((news) => {
                    if (news.length === 0) {
                        hideAllNewsSections();
                        currentMode = 'list';
                    }
                });
            });
        }
    });
}

// Expor função para uso inline no HTML
window.selectNewsForDelete = selectNewsForDelete;

// Adicionar/Editar notícia
document.getElementById('news-form').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const id = document.getElementById('news-id').value;
    const title = document.getElementById('news-title').value;
    const publishDate = document.getElementById('news-publish-date').value;
    const summary = document.getElementById('news-summary').value;
    const content = document.getElementById('news-content').value;
    const author = document.getElementById('news-author').value || 'Redação TC22A';
    const imageFile = document.getElementById('news-image').files[0];
    
    
    // Função para salvar notícia
    function saveNews(imageData = null) {
        const newsItem = id ? {
            id: id,
            title,
            publishDate,
            summary,
            content,
            author,
            image: imageData,
            date: Date.now()
        } : {
            title,
            publishDate,
            summary,
            content,
            author,
            image: imageData,
            date: Date.now()
        };
        saveNewsToFirestore(newsItem).then(() => {
            clearNewsForm();
            hideAllNewsSections();
            currentMode = 'list';
            loadNewsList();
            alert(id ? 'Notícia atualizada com sucesso!' : 'Notícia publicada com sucesso!');
        });
    }

    if (currentMode === 'edit' && !imageFile) {
        // Se for edição e nenhuma imagem nova, apenas salvar
        saveNews(selectedNewsForAction.image);
    } else {
        // Para adicionar ou editar com nova imagem
        if (imageFile) {
            const reader = new FileReader();
            reader.onload = function(e) {
                saveNews(e.target.result);
            };
            reader.readAsDataURL(imageFile);
        } else {
            saveNews();
        }
    }
});

// Cancelar edição
document.getElementById('cancel-news-btn').addEventListener('click', function() {
    clearNewsForm();
    hideAllNewsSections();
    currentMode = 'list';
});

// Carregar lista de notícias
function loadNewsList() {
    getAllNewsFromFirestore().then((news) => {
        const container = document.getElementById('news-list');
        if (news.length === 0) {
            container.innerHTML = '<p class="loading">Nenhuma notícia publicada ainda.</p>';
            return;
        }
        news.sort((a, b) => b.date - a.date);
        const html = news.map(item => `
            <div class="admin-list-item">
                <div class="admin-list-item-content">
                    <h4>${item.title}</h4>
                    <p class="meta">${item.publishDate} - ${item.author}</p>
                    <p>${item.summary}</p>
                </div>
                <div class="admin-list-item-actions">
                    <button class="btn-edit" onclick="editNews('${item.id}')">Editar</button>
                    <button class="btn-delete" onclick="selectNewsForDelete('${item.id}')">Deletar</button>
                </div>
            </div>
        `).join('');
        container.innerHTML = html;
    });
}

// Estas funções foram substituídas pelo novo sistema
// editNews e deleteNews agora são chamadas pelos botões principais

// ===== GERENCIAMENTO DE CLUBES =====

// Adicionar clube
document.getElementById('club-form').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const name = document.getElementById('club-name').value;
    const description = document.getElementById('club-description').value;
    let slug = document.getElementById('club-slug').value;
    
    // Gerar slug automaticamente se não fornecido
    if (!slug) {
        slug = name.toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '') // Remove acentos
            .replace(/[^a-z0-9]+/g, '-') // Substitui espaços e caracteres especiais por hífen
            .replace(/^-+|-+$/g, ''); // Remove hífens do início e fim
    }
    
        getAllClubsFromFirestore().then((clubs) => {
            if (clubs.some(c => c.slug === slug)) {
                alert('Já existe um clube com este nome/slug!');
                return;
            }
            const newClub = {
                name,
                description,
                slug,
                date: Date.now()
            };
            saveClubToFirestore(newClub).then(() => {
                this.reset();
                loadClubsList();
                alert(`Clube "${name}" cadastrado com sucesso!\n\nCrie a página do clube em: clubes/${slug}/index.html`);
            });
        });
});

// Atualizar slug automaticamente
document.getElementById('club-name').addEventListener('input', function() {
    const slug = this.value.toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    document.getElementById('club-slug').value = slug;
});

// Carregar lista de clubes
function loadClubsList() {
    getAllClubsFromFirestore().then((clubs) => {
        const container = document.getElementById('clubs-list');
        if (clubs.length === 0) {
            container.innerHTML = '<p class="loading">Nenhum clube cadastrado ainda.</p>';
            return;
        }
        clubs.sort((a, b) => a.name.localeCompare(b.name));
        const html = clubs.map(club => `
            <div class="admin-list-item">
                <div class="admin-list-item-content">
                    <h4>${club.name}</h4>
                    ${club.description ? `<p>${club.description}</p>` : ''}
                    <p class="meta">Slug: clubes/${club.slug}/</p>
                </div>
                <div class="admin-list-item-actions">
                    <button class="btn-delete" onclick="deleteClub('${club.id}')">Deletar</button>
                </div>
            </div>
        `).join('');
        container.innerHTML = html;
    });
}

// Deletar clube
function deleteClub(id) {
    getDoc(doc(db, 'clubs', String(id))).then((docSnap) => {
        const club = docSnap.data();
        if (club && confirm(`Tem certeza que deseja deletar o clube "${club.name}"?\n\nNota: A pasta clubes/${club.slug}/ não será deletada automaticamente.`)) {
            deleteClubFromFirestore(id).then(() => {
                loadClubsList();
                alert('Clube deletado com sucesso!');
            });
        }
    });
}

// Expor função para uso inline no HTML
window.deleteClub = deleteClub;

// Função para salvar notícia no Firestore
async function saveNewsToFirestore(newsItem) {
    if (newsItem.id) {
        await setDoc(doc(db, 'news', String(newsItem.id)), newsItem);
    } else {
        const docRef = await addDoc(collection(db, 'news'), newsItem);
        newsItem.id = docRef.id;
        await setDoc(doc(db, 'news', String(newsItem.id)), newsItem);
    }
}
