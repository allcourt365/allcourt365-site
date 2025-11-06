// ===== CONFIGURAÇÕES RSS =====
const RSS_CONFIG = {
    atp: 'https://feeds.feedburner.com/TennisWorldUsa', // Tennis World USA - cobertura ATP/WTA
    wta: 'https://tennismajors.com/feed/', // Tennis Majors - excelente cobertura WTA/ATP
    cbt: 'https://tenisbrasil.com.br/feed/' // Tênis Brasil - UOL - cobertura brasileira
};

// Feeds alternativos caso os principais falhem
const RSS_FALLBACK = {
    wta: 'https://www.tennisnow.com/feed/' // Tennis Now como alternativa
};

// ===== FUNÇÃO PARA BUSCAR RSS =====
async function fetchRSSFeed(url, feedName) {
    try {
        console.log(`🔄 Buscando feed ${feedName}...`);
        
        // Tentar feed principal primeiro
        let result = await tryFetchRSS(url, feedName);
        
        // Se falhar e houver fallback, tentar o alternativo
        if (!result && RSS_FALLBACK[feedName]) {
            console.log(`🔄 Tentando feed alternativo para ${feedName}...`);
            result = await tryFetchRSS(RSS_FALLBACK[feedName], feedName + ' (alternativo)');
        }
        
        return result;
        
    } catch (error) {
        console.error(`❌ Erro geral ao buscar feed ${feedName}:`, error.message);
        return null;
    }
}

// ===== FUNÇÃO AUXILIAR PARA TENTAR BUSCAR RSS =====
async function tryFetchRSS(url, feedName) {
    try {
        // Usar AllOrigins como proxy CORS principal
        const apiUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`;
        const response = await fetch(apiUrl);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        let xmlContent = '';
        
        if (data.contents) {
            // Verificar se o conteúdo está em base64
            if (data.contents.startsWith('data:application/rss+xml; charset=UTF-8;base64,')) {
                // Decodificar base64
                const base64Data = data.contents.replace('data:application/rss+xml; charset=UTF-8;base64,', '');
                xmlContent = atob(base64Data);
                console.log(`📦 ${feedName}: Conteúdo decodificado de base64`);
            } else {
                xmlContent = data.contents;
            }
            
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(xmlContent, 'text/xml');
            const items = xmlDoc.querySelectorAll('item');
            
            if (items.length > 0) {
                console.log(`✅ ${feedName}: ${items.length} notícias carregadas com sucesso!`);
                return Array.from(items).slice(0, 5).map(item => {
                    const title = item.querySelector('title')?.textContent || 'Sem título';
                    const link = item.querySelector('link')?.textContent || item.querySelector('guid')?.textContent || '#';
                    const description = cleanDescription(item.querySelector('description')?.textContent) || '';
                    const pubDate = formatDate(item.querySelector('pubDate')?.textContent || Date.now());
                    
                    // Tentar extrair imagem
                    let image = extractImageFromItem(item);
                    
                    // Se não encontrou imagem, gerar placeholder
                    if (!image) {
                        console.log('Gerando placeholder para:', title);
                        image = generatePlaceholderImage(title, feedName);
                    }
                    
                    return {
                        title: title,
                        link: link,
                        description: description,
                        pubDate: pubDate,
                        image: image
                    };
                });
            }
        }
        
        throw new Error('Nenhum item encontrado no feed');
        
    } catch (error) {
        console.warn(`⚠️ Erro ao tentar ${feedName}:`, error.message);
        return null;
    }
}

// ===== FUNÇÃO PARA LIMPAR DESCRIÇÕES =====
function cleanDescription(description) {
    if (!description) return '';
    
    // Remove tags HTML, entidades e limita o tamanho
    let text = description
        .replace(/<[^>]*>/g, '') // Remove HTML tags
        .replace(/&[^;]+;/g, '') // Remove HTML entities
        .replace(/\s+/g, ' ') // Normaliza espaços
        .trim();
    
    return text.length > 150 ? text.substring(0, 150) + '...' : text;
}

// ===== FUNÇÃO PARA FORMATAR DATA =====
function formatDate(dateString) {
    try {
        const date = new Date(dateString);
        return date.toLocaleDateString('pt-BR');
    } catch {
        return new Date().toLocaleDateString('pt-BR');
    }
}

// ===== FUNÇÃO PARA EXTRAIR IMAGEM DO ITEM RSS =====
function extractImageFromItem(item) {
    console.log('Extraindo imagem do item:', item.querySelector('title')?.textContent);
    
    // 1. Procurar por enclosure (comum em feeds RSS)
    const enclosure = item.querySelector('enclosure[type^="image"]');
    if (enclosure) {
        const imageUrl = enclosure.getAttribute('url');
        if (imageUrl) {
            console.log('Imagem encontrada via enclosure:', imageUrl);
            return imageUrl;
        }
    }
    
    // 2. Procurar por media:content (namespace media)
    const mediaContent = item.querySelector('content[medium="image"], content[type^="image"]');
    if (mediaContent) {
        const imageUrl = mediaContent.getAttribute('url');
        if (imageUrl) {
            console.log('Imagem encontrada via media:content:', imageUrl);
            return imageUrl;
        }
    }
    
    // 3. Procurar por elementos de mídia alternativos
    const mediaThumbnail = item.querySelector('thumbnail');
    if (mediaThumbnail) {
        const imageUrl = mediaThumbnail.getAttribute('url');
        if (imageUrl) {
            console.log('Imagem encontrada via media:thumbnail:', imageUrl);
            return imageUrl;
        }
    }
    
    // 4. Procurar por content:encoded ou description com HTML
    const contentFields = [
        item.querySelector('encoded'),
        item.querySelector('description'),
        item.querySelector('content\\:encoded'),
        item.querySelector('summary')
    ];
    
    for (let contentField of contentFields) {
        if (contentField) {
            const htmlContent = contentField.textContent;
            const imageUrl = extractImageFromHTML(htmlContent);
            if (imageUrl) {
                console.log('Imagem encontrada no conteúdo HTML:', imageUrl);
                return imageUrl;
            }
        }
    }
    
    // 5. Buscar por qualquer tag img no item completo
    const allImages = item.querySelectorAll('img');
    for (let img of allImages) {
        const src = img.getAttribute('src');
        if (src && isValidImageUrl(src)) {
            console.log('Imagem encontrada via tag img:', src);
            return src;
        }
    }
    
    // 6. Buscar por links de imagem no texto
    const textContent = item.textContent || '';
    const imageUrl = extractImageFromText(textContent);
    if (imageUrl) {
        console.log('Imagem encontrada no texto:', imageUrl);
        return imageUrl;
    }
    
    console.log('Nenhuma imagem encontrada para este item');
    return null;
}

// ===== FUNÇÃO PARA EXTRAIR IMAGEM DE HTML =====
function extractImageFromHTML(htmlString) {
    if (!htmlString) return null;
    
    try {
        // Criar um parser temporário para extrair imagens do HTML
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = htmlString;
        
        // Procurar por tags <img> com prioridade para imagens maiores
        const imgTags = tempDiv.querySelectorAll('img');
        const imageUrls = [];
        
        for (let img of imgTags) {
            const src = img.getAttribute('src') || img.getAttribute('data-src') || img.getAttribute('data-lazy');
            if (src && isValidImageUrl(src)) {
                // Priorizar imagens com dimensões maiores
                const width = parseInt(img.getAttribute('width')) || 0;
                const height = parseInt(img.getAttribute('height')) || 0;
                const size = width * height;
                
                imageUrls.push({
                    url: src,
                    size: size,
                    width: width,
                    height: height
                });
            }
        }
        
        // Ordenar por tamanho (maior primeiro) e retornar a primeira
        if (imageUrls.length > 0) {
            imageUrls.sort((a, b) => b.size - a.size);
            return imageUrls[0].url;
        }
        
        // Fallback: usar regex para encontrar URLs de imagem
        const imgRegex = /(https?:\/\/[^\s"'<>]+\.(?:jpg|jpeg|png|gif|webp|svg)(?:\?[^"'<>\s]*)?)/gi;
        const matches = htmlString.match(imgRegex);
        if (matches && matches.length > 0) {
            // Filtrar e retornar a primeira imagem válida
            for (let match of matches) {
                if (isValidImageUrl(match) && !match.includes('icon') && !match.includes('logo')) {
                    return match;
                }
            }
        }
        
    } catch (error) {
        console.warn('Erro ao processar HTML:', error);
    }
    
    return null;
}

// ===== FUNÇÃO PARA EXTRAIR IMAGEM DE TEXTO =====
function extractImageFromText(text) {
    if (!text) return null;
    
    // Regex para encontrar URLs de imagem no texto
    const imageUrlRegex = /(https?:\/\/[^\s<>"']+\.(?:jpg|jpeg|png|gif|webp|svg)(?:\?[^\s<>"']*)?)/gi;
    const matches = text.match(imageUrlRegex);
    
    if (matches && matches.length > 0) {
        // Retornar a primeira imagem válida
        for (let match of matches) {
            if (isValidImageUrl(match)) {
                return match;
            }
        }
    }
    
    // Buscar por padrões específicos de sites de notícias
    const newsImagePatterns = [
        /wp-content\/uploads\/[^"'\s]+\.(?:jpg|jpeg|png|gif|webp)/gi,
        /\/images\/[^"'\s]+\.(?:jpg|jpeg|png|gif|webp)/gi,
        /\/img\/[^"'\s]+\.(?:jpg|jpeg|png|gif|webp)/gi,
        /\/photos\/[^"'\s]+\.(?:jpg|jpeg|png|gif|webp)/gi
    ];
    
    for (let pattern of newsImagePatterns) {
        const matches = text.match(pattern);
        if (matches && matches.length > 0) {
            // Construir URL completa se necessário
            let imageUrl = matches[0];
            if (imageUrl.startsWith('/')) {
                // Tentar construir URL baseada no domínio
                if (text.includes('tenisbrasil')) {
                    imageUrl = 'https://tenisbrasil.uol.com.br' + imageUrl;
                } else if (text.includes('tennismajors')) {
                    imageUrl = 'https://tennismajors.com' + imageUrl;
                } else if (text.includes('tennisworldusa')) {
                    imageUrl = 'https://tennisworldusa.org' + imageUrl;
                }
            }
            
            if (isValidImageUrl(imageUrl)) {
                return imageUrl;
            }
        }
    }
    
    return null;
}

// ===== FUNÇÃO PARA VALIDAR URL DE IMAGEM =====
function isValidImageUrl(url) {
    if (!url) return false;
    
    // Verificar se é uma URL válida
    try {
        new URL(url);
    } catch {
        return false;
    }
    
    // Verificar se tem extensão de imagem
    const imageExtensions = /\.(jpg|jpeg|png|gif|webp|svg)(\?|$)/i;
    return imageExtensions.test(url) || url.includes('image') || url.includes('photo');
}

// ===== FUNÇÃO PARA GERAR PLACEHOLDER DE IMAGEM =====
function generatePlaceholderImage(title, category = 'tennis') {
    // Cores baseadas no tema clay court
    const colors = ['#D2691E', '#CD853F', '#F4A460', '#DEB887', '#BC8F8F'];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];
    
    // Criar um canvas para gerar a imagem placeholder
    const canvas = document.createElement('canvas');
    canvas.width = 300;
    canvas.height = 200;
    const ctx = canvas.getContext('2d');
    
    // Background gradiente
    const gradient = ctx.createLinearGradient(0, 0, 300, 200);
    gradient.addColorStop(0, randomColor);
    gradient.addColorStop(1, '#8B4513');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 300, 200);
    
    // Adicionar textura sutil
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    for (let i = 0; i < 50; i++) {
        ctx.fillRect(Math.random() * 300, Math.random() * 200, 2, 2);
    }
    
    // Emoji de tênis
    ctx.font = '48px Arial';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.fillText('🎾', 150, 120);
    
    // Título truncado
    const truncatedTitle = title.length > 30 ? title.substring(0, 30) + '...' : title;
    ctx.font = '12px Arial';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.fillText(truncatedTitle, 150, 180);
    
    return canvas.toDataURL();
}

// ===== NOTÍCIAS FICTÍCIAS PARA FALLBACK =====
function getFallbackNews(feedName) {
    const fallbackNews = {
        ATP: [
            {
                title: `Novak Djokovic avança às quartas de final`,
                description: `O sérvio mostrou grande forma física e técnica na vitória desta tarde...`,
                link: `https://www.atptour.com/en/news`,
                pubDate: new Date().toLocaleDateString('pt-BR')
            },
            {
                title: `Rafael Nadal confirma participação no próximo torneio`,
                description: `O espanhol anunciou oficialmente sua presença no evento que acontece...`,
                link: `https://www.atptour.com/en/news`,
                pubDate: new Date(Date.now() - 86400000).toLocaleDateString('pt-BR')
            },
            {
                title: `ATP Finals se aproxima com grandes expectativas`,
                description: `O torneio de fim de ano promete partidas emocionantes entre os melhores...`,
                link: `https://www.atptour.com/en/news`,
                pubDate: new Date(Date.now() - 172800000).toLocaleDateString('pt-BR')
            }
        ],
        WTA: [
            {
                title: `Iga Swiatek mantém liderança do ranking`,
                description: `A tenista polonesa confirmou sua posição no topo do ranking mundial...`,
                link: `https://www.wtatennis.com/news`,
                pubDate: new Date().toLocaleDateString('pt-BR')
            },
            {
                title: `Coco Gauff surpreende nas oitavas`,
                description: `A jovem americana mostrou maturidade na quadra durante a partida...`,
                link: `https://www.wtatennis.com/news`,
                pubDate: new Date(Date.now() - 86400000).toLocaleDateString('pt-BR')
            },
            {
                title: `WTA Finals promete disputa acirrada`,
                description: `As melhores tenistas do mundo se preparam para o torneio de encerramento...`,
                link: `https://www.wtatennis.com/news`,
                pubDate: new Date(Date.now() - 172800000).toLocaleDateString('pt-BR')
            }
        ],
        CBT: [
            {
                title: `Brasileiro se classifica para a próxima fase`,
                description: `O tenista nacional fez uma partida consistente e garantiu sua vaga...`,
                link: `https://cbtenis.com.br/noticias`,
                pubDate: new Date().toLocaleDateString('pt-BR')
            },
            {
                title: `CBT anuncia novo torneio nacional`,
                description: `A confederação brasileira divulgou detalhes sobre a nova competição...`,
                link: `https://cbtenis.com.br/noticias`,
                pubDate: new Date(Date.now() - 86400000).toLocaleDateString('pt-BR')
            },
            {
                title: `Circuito brasileiro ganha força`,
                description: `O tênis nacional mostra crescimento com novos investimentos e talentos...`,
                link: `https://cbtenis.com.br/noticias`,
                pubDate: new Date(Date.now() - 172800000).toLocaleDateString('pt-BR')
            }
        ]
    };
    
    return fallbackNews[feedName] || [];
}

// ===== RENDERIZAR NOTÍCIAS RSS =====
function renderRSSNews(items, containerId) {
    const container = document.getElementById(containerId);
    
    if (!items || items.length === 0) {
        container.innerHTML = '<p style="color: #6c757d; padding: 1rem;">⚠️ Não foi possível carregar as notícias no momento.</p>';
        return;
    }
    
    // Mostrar indicador de sucesso para feeds reais
    const successMessage = '<div style="background: #d4edda; border: 1px solid #c3e6cb; color: #155724; padding: 0.75rem; border-radius: 4px; margin-bottom: 1rem; font-size: 0.9rem;"><strong>✅ Feed em tempo real!</strong> Notícias atualizadas automaticamente.</div>';
    
    const html = items.map(item => `
        <div class="news-item">
            ${item.image ? `
                <div class="news-item-image">
                    <img src="${item.image}" alt="${item.title}" onerror="this.style.display='none'" style="width: 100%; height: 150px; object-fit: cover; border-radius: 4px; margin-bottom: 10px;">
                </div>
            ` : ''}
            <h4>${item.title}</h4>
            <p>${item.description}</p>
            <a href="${item.link}" target="_blank" rel="noopener noreferrer">Ler notícia completa →</a>
            <p class="meta">${item.pubDate}</p>
        </div>
    `).join('');
    
    container.innerHTML = successMessage + html;
}

// ===== CARREGAR NOTÍCIAS MANUAIS =====
function loadManualNews() {
    // Buscar notícias do Firestore
    if (typeof getAllNewsFromFirestore === 'function') {
        getAllNewsFromFirestore().then(news => {
            const container = document.getElementById('manual-news-content');
            if (news.length === 0) {
                container.innerHTML = '<p style="color: #6c757d; padding: 1rem;">Nenhuma notícia manual publicada ainda.</p>';
                return;
            }
            news.sort((a, b) => {
                const dateA = a.publishDate ? new Date(a.publishDate) : new Date(a.date);
                const dateB = b.publishDate ? new Date(b.publishDate) : new Date(b.date);
                return dateB - dateA;
            });
            const now = Date.now();
            const isNewThreshold = 5000;
            const html = news.map((item, index) => {
                const publishDate = item.publishDate ? 
                    new Date(item.publishDate).toLocaleDateString('pt-BR') : 
                    new Date(item.date).toLocaleDateString('pt-BR');
                const author = item.author || 'Redação TC22A';
                const isNew = (now - item.date) < isNewThreshold;
                const newClass = isNew ? ' new-news' : '';
                const separator = index === 0 && news.length > 1 ? '<div class="news-separator"></div>' : '';
                return `
                    <div class="news-item manual-news-card${newClass}">
                        ${item.image ? `
                            <div class="news-image">
                                <img src="${item.image}" alt="${item.title}">
                            </div>
                        ` : ''}
                        <div class="news-content">
                            <h4>${item.title}</h4>
                            <p class="publish-info">Publicado dia <strong>${publishDate}</strong> por <strong>${author}</strong></p>
                            ${item.summary ? `<p class="news-summary">${item.summary}</p>` : ''}
                            <a href="noticia.html?id=${item.id}" class="read-more-link">Leia mais →</a>
                        </div>
                    </div>
                    ${separator}
                `;
            }).join('');
            container.innerHTML = html;
        });
        return;
    }
    // Fallback localStorage se Firestore não disponível
    const news = JSON.parse(localStorage.getItem('manualNews') || '[]');
    const container = document.getElementById('manual-news-content');
    
    if (news.length === 0) {
        container.innerHTML = '<p style="color: #6c757d; padding: 1rem;">Nenhuma notícia manual publicada ainda.</p>';
        return;
    }
    
    // Ordenar por data de publicação (mais recentes primeiro)
    news.sort((a, b) => {
        const dateA = a.publishDate ? new Date(a.publishDate) : new Date(a.date);
        const dateB = b.publishDate ? new Date(b.publishDate) : new Date(b.date);
        return dateB - dateA;
    });
    
    // Verificar se há notícias novas (criadas nos últimos 5 segundos)
    const now = Date.now();
    const isNewThreshold = 5000; // 5 segundos
    
    const html = news.map((item, index) => {
        const publishDate = item.publishDate ? 
            new Date(item.publishDate).toLocaleDateString('pt-BR') : 
            new Date(item.date).toLocaleDateString('pt-BR');
        
        const author = item.author || 'Redação TC22A';
        const isNew = (now - item.date) < isNewThreshold;
        const newClass = isNew ? ' new-news' : '';
        
        // Adicionar separador após a primeira notícia (se houver mais de uma)
        const separator = index === 0 && news.length > 1 ? '<div class="news-separator"></div>' : '';
        
        return `
            <div class="news-item manual-news-card${newClass}">
                ${item.image ? `
                    <div class="news-image">
                        <img src="${item.image}" alt="${item.title}">
                    </div>
                ` : ''}
                <div class="news-content">
                    <h4>${item.title}</h4>
                    <p class="publish-info">Publicado dia <strong>${publishDate}</strong> por <strong>${author}</strong></p>
                    ${item.summary ? `<p class="news-summary">${item.summary}</p>` : ''}
                    <a href="noticia.html?id=${item.id}" class="read-more-link">Leia mais →</a>
                </div>
            </div>
            ${separator}
        `;
    }).join('');
    
    container.innerHTML = html;
}

// ===== CARREGAR CLUBES =====
function loadClubs() {
    // Buscar clubes do Firestore
    if (typeof getAllClubsFromFirestore === 'function') {
        getAllClubsFromFirestore().then(clubs => {
            const container = document.getElementById('clubs-grid');
            if (clubs.length === 0) {
                container.innerHTML = '<p class="loading">Nenhum clube cadastrado ainda.</p>';
                return;
            }
            const html = clubs.map(club => `
                <div class="club-card">
                    <h3>${club.name}</h3>
                    ${club.description ? `<p>${club.description}</p>` : ''}
                    <button class="btn-primary" onclick="window.open('clubes/${club.slug}/index.html', '_blank')">
                        Acessar Barragem
                    </button>
                </div>
            `).join('');
            container.innerHTML = html;
        });
        return;
    }
    // Fallback localStorage se Firestore não disponível
    const clubs = JSON.parse(localStorage.getItem('clubs') || '[]');
    const container = document.getElementById('clubs-grid');
    
    if (clubs.length === 0) {
        container.innerHTML = '<p class="loading">Nenhum clube cadastrado ainda.</p>';
        return;
    }
    
    const html = clubs.map(club => `
        <div class="club-card">
            <h3>${club.name}</h3>
            ${club.description ? `<p>${club.description}</p>` : ''}
            <button class="btn-primary" onclick="window.open('clubes/${club.slug}/index.html', '_blank')">
                Acessar Barragem
            </button>
        </div>
    `).join('');
    
    container.innerHTML = html;
}

// ===== FORMULÁRIO DE CONTATO =====
document.getElementById('contact-form').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const name = document.getElementById('name').value;
    const email = document.getElementById('email').value;
    const subject = document.getElementById('subject').value;
    const message = document.getElementById('message').value;
    
    // Construir corpo do email
    const emailBody = `Nome: ${name}%0D%0AEmail: ${email}%0D%0A%0D%0A${message}`;
    
    // Abrir cliente de email
    window.location.href = `mailto:contato.allcourt@gmail.com?subject=${encodeURIComponent(subject)}&body=${emailBody}`;
    
    // Resetar formulário
    this.reset();
    
    alert('Obrigado pelo contato! Seu cliente de email será aberto para enviar a mensagem.');
});

// ===== NAVEGAÇÃO SUAVE =====
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// ===== MENU MOBILE =====
const navToggle = document.getElementById('nav-toggle');
const navMenu = document.getElementById('nav-menu');

if (navToggle) {
    navToggle.addEventListener('click', function() {
        navMenu.classList.toggle('active');
    });
}

// Fechar menu ao clicar em um link
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', function() {
        navMenu.classList.remove('active');
    });
});

// ===== CARREGAR TODAS AS NOTÍCIAS =====
async function loadAllNews() {
    // Carregar notícias manuais
    loadManualNews();
    
    // Carregar feeds RSS
    const atpNews = await fetchRSSFeed(RSS_CONFIG.atp, 'ATP');
    renderRSSNews(atpNews, 'atp-news-content');
    
    const wtaNews = await fetchRSSFeed(RSS_CONFIG.wta, 'WTA');
    renderRSSNews(wtaNews, 'wta-news-content');
    
    const cbtNews = await fetchRSSFeed(RSS_CONFIG.cbt, 'CBT');
    renderRSSNews(cbtNews, 'cbt-news-content');
}

// ===== INICIALIZAÇÃO =====
document.addEventListener('DOMContentLoaded', function() {
    loadAllNews();
    loadClubs();
    
    // Listener para receber notificações de novas notícias do admin
    window.addEventListener('message', function(event) {
        if (event.data && event.data.type === 'newNews') {
            // Recarregar notícias manuais quando uma nova for adicionada
            setTimeout(() => {
                loadAllNews();
                showNotification('Nova notícia publicada!', 'success');
            }, 500);
        }
    });
});
import { getAllNewsFromFirestore, getAllClubsFromFirestore } from './firestore-functions.js';

// ===== FUNÇÃO PARA MOSTRAR NOTIFICAÇÕES =====
function showNotification(message, type = 'info') {
    // Remover notificação existente
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    // Criar nova notificação
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <span class="notification-icon">${type === 'success' ? '✅' : 'ℹ️'}</span>
            <span class="notification-message">${message}</span>
            <button class="notification-close" onclick="this.parentElement.parentElement.remove()">×</button>
        </div>
    `;
    
    // Adicionar ao body
    document.body.appendChild(notification);
    
    // Remover automaticamente após 5 segundos
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 5000);
}