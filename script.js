// The Daily Edit - Dynamic Reading List App

const STORAGE_KEY = 'daily-edit-articles';

let articles = [];
let currentFilter = 'all';
let searchQuery = '';

// DOM Elements
const articlesList = document.getElementById('articles-list');
const emptyState = document.getElementById('empty-state');
const modalOverlay = document.getElementById('modal-overlay');
const articleForm = document.getElementById('article-form');
const addBtn = document.getElementById('add-btn');
const modalClose = document.getElementById('modal-close');
const modalCancel = document.getElementById('modal-cancel');
const searchInput = document.getElementById('search-input');
const totalCount = document.getElementById('total-count');
const unreadCount = document.getElementById('unread-count');
const exportBtn = document.getElementById('export-btn');
const importBtn = document.getElementById('import-btn');
const importFile = document.getElementById('import-file');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadArticles();
    initDate();
    initFilters();
    initModal();
    initSearch();
    initExportImport();
    render();
});

// Local Storage
function loadArticles() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
        articles = JSON.parse(stored);
    }
}

function saveArticles() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(articles));
}

// Date
function initDate() {
    const dateEl = document.getElementById('current-date');
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    dateEl.textContent = now.toLocaleDateString('en-US', options).toUpperCase();
}

// Modal
function initModal() {
    addBtn.addEventListener('click', openModal);
    modalClose.addEventListener('click', closeModal);
    modalCancel.addEventListener('click', closeModal);
    modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) closeModal();
    });

    articleForm.addEventListener('submit', handleSubmit);

    // Keyboard shortcut: Ctrl+N or Cmd+N to add
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
            e.preventDefault();
            openModal();
        }
        if (e.key === 'Escape') {
            closeModal();
        }
    });
}

function openModal() {
    modalOverlay.classList.add('active');
    document.getElementById('article-url').focus();
}

function closeModal() {
    modalOverlay.classList.remove('active');
    articleForm.reset();
}

function handleSubmit(e) {
    e.preventDefault();

    const article = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2),
        url: document.getElementById('article-url').value.trim(),
        title: document.getElementById('article-title').value.trim(),
        summary: document.getElementById('article-summary').value.trim(),
        category: document.getElementById('article-category').value,
        source: document.getElementById('article-source').value.trim(),
        tags: document.getElementById('article-tags').value
            .split(',')
            .map(t => t.trim())
            .filter(t => t.length > 0),
        savedAt: new Date().toISOString(),
        isRead: false
    };

    articles.unshift(article);
    saveArticles();
    closeModal();
    render();
}

// Filters
function initFilters() {
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            render();
        });
    });
}

// Search
function initSearch() {
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        render();
    });
}

// Export / Import
function initExportImport() {
    exportBtn.addEventListener('click', () => {
        const data = JSON.stringify(articles, null, 2);
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `daily-edit-backup-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
    });

    importBtn.addEventListener('click', () => {
        importFile.click();
    });

    importFile.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const imported = JSON.parse(event.target.result);
                if (Array.isArray(imported)) {
                    articles = [...imported, ...articles];
                    // Deduplicate by URL
                    const seen = new Set();
                    articles = articles.filter(a => {
                        if (seen.has(a.url)) return false;
                        seen.add(a.url);
                        return true;
                    });
                    saveArticles();
                    render();
                }
            } catch (err) {
                alert('Invalid JSON file');
            }
        };
        reader.readAsText(file);
        importFile.value = '';
    });
}

// Filter & Search Logic
function getFilteredArticles() {
    let filtered = [...articles];

    // Category / status filter
    if (currentFilter === 'unread') {
        filtered = filtered.filter(a => !a.isRead);
    } else if (currentFilter === 'read') {
        filtered = filtered.filter(a => a.isRead);
    } else if (currentFilter !== 'all') {
        filtered = filtered.filter(a => a.category === currentFilter);
    }

    // Search
    if (searchQuery) {
        filtered = filtered.filter(a => {
            const searchable = [
                a.title,
                a.summary,
                a.source,
                a.url,
                a.category,
                ...a.tags
            ].join(' ').toLowerCase();
            return searchable.includes(searchQuery);
        });
    }

    return filtered;
}

// Render
function render() {
    const filtered = getFilteredArticles();

    // Update counts
    totalCount.textContent = articles.length;
    unreadCount.textContent = articles.filter(a => !a.isRead).length;

    // Empty state
    if (articles.length === 0) {
        emptyState.classList.add('visible');
        articlesList.innerHTML = '';
        return;
    }

    emptyState.classList.remove('visible');

    if (filtered.length === 0) {
        articlesList.innerHTML = `
            <div class="empty-state visible" style="display:block;">
                <p class="empty-icon">🔍</p>
                <p class="empty-title">No matches</p>
                <p class="empty-text">Try a different filter or search term.</p>
            </div>
        `;
        return;
    }

    articlesList.innerHTML = filtered.map((article, index) => `
        <article class="article-card ${article.isRead ? 'is-read' : ''}" data-id="${article.id}" style="animation-delay: ${index * 0.03}s">
            <div class="article-top-row">
                <div class="article-badges">
                    <span class="badge badge-category" data-cat="${article.category}">${article.category.toUpperCase()}</span>
                    ${article.source ? `<span class="badge badge-source">${article.source.toUpperCase()}</span>` : ''}
                    <span class="badge badge-status ${article.isRead ? 'read' : ''}">${article.isRead ? 'READ' : 'UNREAD'}</span>
                </div>
                <div class="article-actions">
                    <button class="action-btn btn-read ${article.isRead ? 'is-read' : ''}" onclick="toggleRead('${article.id}')" title="${article.isRead ? 'Mark unread' : 'Mark as read'}">
                        ${article.isRead ? '✓' : '○'}
                    </button>
                    <button class="action-btn btn-delete" onclick="deleteArticle('${article.id}')" title="Delete">
                        ✕
                    </button>
                </div>
            </div>
            <a href="${article.url}" class="article-link" target="_blank" rel="noopener">
                <h3 class="article-title">${escapeHtml(article.title)}</h3>
                ${article.summary ? `<p class="article-summary">${escapeHtml(article.summary)}</p>` : ''}
            </a>
            ${article.tags.length > 0 ? `
                <div class="article-tags-list">
                    ${article.tags.map(tag => `<span class="tag">↳ ${escapeHtml(tag)}</span>`).join('')}
                </div>
            ` : ''}
            <div class="article-meta">
                <span>SAVED ${formatDate(article.savedAt)}</span>
                <a href="${article.url}" class="article-url" target="_blank" rel="noopener">${getDomain(article.url)}</a>
            </div>
        </article>
    `).join('');
}

// Actions
function toggleRead(id) {
    const article = articles.find(a => a.id === id);
    if (article) {
        article.isRead = !article.isRead;
        saveArticles();
        render();
    }
}

function deleteArticle(id) {
    articles = articles.filter(a => a.id !== id);
    saveArticles();
    render();
}

// Make functions available globally for onclick handlers
window.toggleRead = toggleRead;
window.deleteArticle = deleteArticle;

// Utilities
function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function formatDate(isoString) {
    const date = new Date(isoString);
    const options = { month: 'short', day: 'numeric', year: 'numeric' };
    return date.toLocaleDateString('en-US', options).toUpperCase();
}

function getDomain(url) {
    try {
        return new URL(url).hostname.replace('www.', '');
    } catch {
        return url;
    }
}
