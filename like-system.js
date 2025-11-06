// Sistema de Curtidas com Firebase
import { db, doc, getDoc, setDoc, updateDoc, increment } from './firebase-config.js';

class LikeSystem {
    constructor() {
        this.currentNewsId = null;
        this.userLikes = this.getUserLikes();
    }

    // Gerar ID único para o usuário (armazenado no localStorage)
    getUserId() {
        let userId = localStorage.getItem('userId');
        if (!userId) {
            userId = 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
            localStorage.setItem('userId', userId);
        }
        return userId;
    }

    // Gerenciar curtidas do usuário localmente
    getUserLikes() {
        return JSON.parse(localStorage.getItem('userLikes') || '{}');
    }

    setUserLike(newsId, liked) {
        this.userLikes[newsId] = liked;
        localStorage.setItem('userLikes', JSON.stringify(this.userLikes));
    }

    hasUserLiked(newsId) {
        return this.userLikes[newsId] === true;
    }

    // Inicializar sistema para uma notícia específica
    async init(newsId) {
        this.currentNewsId = newsId;
        await this.loadLikes();
        this.updateUI();
    }

    // Carregar curtidas do Firebase
    async loadLikes() {
        try {
            const likeDoc = doc(db, 'likes', this.currentNewsId.toString());
            const docSnap = await getDoc(likeDoc);
            
            if (docSnap.exists()) {
                const data = docSnap.data();
                this.currentLikes = data.count || 0;
            } else {
                this.currentLikes = 0;
                // Criar documento inicial
                await setDoc(likeDoc, { count: 0 });
            }
        } catch (error) {
            console.error('Erro ao carregar curtidas:', error);
            this.currentLikes = 0;
        }
    }

    // Alternar curtida
    async toggleLike() {
        if (!this.currentNewsId) return;

        const button = document.getElementById('like-button');
        const heartIcon = button.querySelector('.heart-icon');
        const isCurrentlyLiked = this.hasUserLiked(this.currentNewsId);

        // Adicionar classe de loading
        button.classList.add('loading');

        try {
            const likeDoc = doc(db, 'likes', this.currentNewsId.toString());

            if (isCurrentlyLiked) {
                // Descurtir
                await updateDoc(likeDoc, {
                    count: increment(-1)
                });
                this.currentLikes--;
                this.setUserLike(this.currentNewsId, false);
            } else {
                // Curtir
                await updateDoc(likeDoc, {
                    count: increment(1)
                });
                this.currentLikes++;
                this.setUserLike(this.currentNewsId, true);
                
                // Adicionar efeito de ripple
                button.classList.add('ripple');
                setTimeout(() => button.classList.remove('ripple'), 600);
            }

            this.updateUI();

        } catch (error) {
            console.error('Erro ao alterar curtida:', error);
            alert('Erro ao processar curtida. Tente novamente.');
        } finally {
            // Remover classe de loading
            button.classList.remove('loading');
        }
    }

    // Atualizar interface
    updateUI() {
        const button = document.getElementById('like-button');
        const heartIcon = button.querySelector('.heart-icon');
        const countElement = document.getElementById('like-count');
        const isLiked = this.hasUserLiked(this.currentNewsId);

        // Atualizar contador
        countElement.textContent = this.currentLikes;

        // Atualizar visual do botão
        if (isLiked) {
            button.classList.add('liked');
            heartIcon.textContent = '♥'; // Coração preenchido
        } else {
            button.classList.remove('liked');
            heartIcon.textContent = '♡'; // Coração vazio
        }

        // Atualizar cor baseada na quantidade
        if (this.currentLikes > 0) {
            heartIcon.style.color = '#ff4757';
        } else {
            heartIcon.style.color = '#ddd';
        }
    }
}

// Instância global do sistema de curtidas
window.likeSystem = new LikeSystem();

// Função global para alternar curtida (chamada pelo HTML)
window.toggleLike = async function() {
    await window.likeSystem.toggleLike();
};

export default LikeSystem;