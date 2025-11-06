# AllCourt365 - Site de Tênis

Um site moderno e dinâmico sobre tênis, com notícias, clubes e painel administrativo.

## 📋 Características

- **Design Moderno**: Interface responsiva com gradientes e animações
- **Notícias Híbridas**: Feeds RSS da ATP, WTA, CBT + notícias manuais
- **Sistema de Clubes**: Cadastro e visualização de clubes com páginas de barragem
- **Painel Admin**: Gerenciamento completo de notícias e clubes
- **Formulário de Contato**: Envio de emails via mailto

## 🚀 Como Usar

### Visualizar o Site

1. Abra o arquivo `index.html` em seu navegador
2. Navegue pelas seções: Início, Notícias, Sobre, Clubes, Contato

### Acessar o Painel Admin

1. Clique em "Admin" no menu ou acesse `admin.html`
2. Faça login com as credenciais:
   - **Usuário**: admin
   - **Senha**: admin365
3. Gerencie notícias e clubes

### Adicionar um Clube

1. Acesse o painel admin
2. Vá para "Gerenciar Clubes"
3. Preencha o nome e descrição do clube
4. O sistema gerará automaticamente um slug (ex: "Clube Exemplo" → "clube-exemplo")
5. Crie a página de barragem do clube em: `clubes/[slug]/index.html`
6. Use o template em `clubes/exemplo-clube/index.html` como referência

### Adicionar Notícias Manuais

1. Acesse o painel admin
2. Vá para "Gerenciar Notícias"
3. Preencha título, conteúdo e autor (opcional)
4. Clique em "Salvar Notícia"
5. A notícia aparecerá na seção "Notícias AllCourt365"

## 📁 Estrutura de Arquivos

```
allcourt365/
├── index.html          # Página principal
├── admin.html          # Painel administrativo
├── style.css           # Estilos CSS
├── script.js           # JavaScript principal
├── admin.js            # JavaScript do admin
├── clubes/             # Pasta dos clubes
│   └── exemplo-clube/  # Exemplo de clube
│       └── index.html  # Página de barragem
└── README.md           # Este arquivo
```

## 🎨 Personalização

### Cores

Edite as variáveis CSS no arquivo `style.css`:

```css
:root {
    --primary-color: #00A86B;    /* Verde tênis */
    --secondary-color: #FF6B35;  /* Laranja vibrante */
    --accent-color: #FFD700;     /* Dourado */
}
```

### Credenciais Admin

Edite o arquivo `admin.js`:

```javascript
const ADMIN_CREDENTIALS = {
    username: 'seu-usuario',
    password: 'sua-senha'
};
```

### Feeds RSS

Edite o arquivo `script.js`:

```javascript
const RSS_CONFIG = {
    atp: 'URL_RSS_ATP',
    wta: 'URL_RSS_WTA',
    cbt: 'URL_RSS_CBT'
};
```

## 💾 Armazenamento

O site usa **localStorage** para armazenar:
- Notícias manuais
- Clubes cadastrados

**Nota**: Os dados ficam salvos no navegador. Para uso em produção, considere implementar um backend.

## 🔧 Tecnologias

- HTML5
- CSS3 (Grid, Flexbox, Animations)
- JavaScript (ES6+)
- LocalStorage API
- RSS2JSON API (para feeds RSS)
- Google Fonts (Poppins)

## 📧 Contato

Email de contato configurado: **contato.allcourt@gmail.com**

## 📝 Licença

Projeto criado para AllCourt365 - © 2025

---

**AllCourt365** - Tênis 365 dias por ano 🎾