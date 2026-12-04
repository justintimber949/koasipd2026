/* ============================================
   data.js - Load JSON & render Link tab
   ============================================ */

const DataStore = {
  cache: {},

  async fetchJSON(path) {
    if (this.cache[path]) return this.cache[path];
    try {
      const res = await fetch(path);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      this.cache[path] = data;
      return data;
    } catch (err) {
      console.error(`Gagal memuat ${path}:`, err);
      return null;
    }
  },

  async getLinks() {
    return await this.fetchJSON('data/links.json');
  },

  async getChat() {
    return await this.fetchJSON('data/chat.json');
  }
};

/* ============================================
   Render helpers
   ============================================ */

function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function highlightMatch(text, query) {
  const safe = escapeHtml(text);
  if (!query) return safe;
  const safeQuery = escapeHtml(query).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(${safeQuery})`, 'gi');
  return safe.replace(re, '<mark>$1</mark>');
}

function formatDate(timestamp) {
  if (!timestamp) return '';
  const d = new Date(timestamp);
  const now = new Date();
  const diff = (now - d) / 1000;
  if (diff < 60) return 'Baru saja';
  if (diff < 3600) return `${Math.floor(diff / 60)} menit lalu`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} jam lalu`;
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const mins = String(d.getMinutes()).padStart(2, '0');
  return `${day}/${month} ${hours}:${mins}`;
}

/* ============================================
   Render: Link tab (KONRU + Ruangan per Gedung + Handover)
   ============================================ */
function renderLink(links, query = '') {
  const container = document.getElementById('linkContent');
  if (!links) {
    container.innerHTML = '<p class="empty-state">Gagal memuat data links.</p>';
    return;
  }

  const q = (query || '').toLowerCase().trim();

  const filterItems = (items) => {
    if (!q) return items;
    return items.filter(item =>
      (item.judul || '').toLowerCase().includes(q) ||
      (item.keterangan || '').toLowerCase().includes(q) ||
      (item.nama || '').toLowerCase().includes(q)
    );
  };

  const linkCard = (item, type) => {
    if (item.locked && !item.url) {
      return `
        <div class="link-card link-locked" data-id="${escapeHtml(item.id)}">
          <div class="link-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
            </svg>
          </div>
          <div class="link-body">
            <p class="link-title">${escapeHtml(item.judul || item.nama || 'Tanpa nama')}</p>
            <p class="link-meta">Akses terkunci</p>
          </div>
        </div>
      `;
    }
    const isFav = Bookmark.isFavorite(type, item.id);
    const titleHtml = highlightMatch(item.judul || item.nama || '', q);
    const metaHtml = highlightMatch(item.keterangan || '', q);
    return `
      <a href="${escapeHtml(item.url || '#')}" target="_blank" rel="noopener noreferrer" class="link-card ${item.locked ? 'link-locked' : ''}" data-id="${escapeHtml(item.id)}">
        <div class="link-icon" aria-hidden="true">
          ${item.locked ? `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
            </svg>
          ` : `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="9" y1="13" x2="15" y2="13"></line>
              <line x1="9" y1="17" x2="13" y2="17"></line>
            </svg>
          `}
        </div>
        <div class="link-body">
          <p class="link-title">${titleHtml}</p>
          ${metaHtml ? `<p class="link-meta">${metaHtml}</p>` : ''}
        </div>
        <button class="bookmark-btn ${isFav ? 'active' : ''}" data-bookmark-type="${type}" data-bookmark-id="${escapeHtml(item.id)}" aria-label="${isFav ? 'Hapus dari favorit' : 'Tambah ke favorit'}">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
          </svg>
        </button>
      </a>
    `;
  };

  let html = '';

  // 1. KONRU (paling atas)
  if (links.konruDoc && links.konruDoc.length > 0) {
    const filteredKonru = filterItems(links.konruDoc);
    if (filteredKonru.length > 0) {
      html += `
        <div class="link-group">
          <h3 class="link-group-title">KONRU</h3>
          <div class="link-list">
            ${filteredKonru.map(item => linkCard(item, 'konru')).join('')}
          </div>
        </div>
      `;
    }
  }

  // 2. Gedung sections (Gedung Lama, Gedung Baru) - ruangan & handover
  if (links.gedung && Array.isArray(links.gedung)) {
    links.gedung.forEach(gedung => {
      const filtered = filterItems(gedung.ruangan || []);
      if (filtered.length > 0) {
        html += `
          <div class="link-group">
            <h3 class="link-group-title">${escapeHtml(gedung.nama || 'Gedung')}</h3>
            <div class="link-list">
              ${filtered.map(item => linkCard(item, 'ruangan')).join('')}
            </div>
          </div>
        `;
      }
    });
  }

  if (!html) {
    container.innerHTML = `<div class="no-results"><strong>Tidak ada hasil</strong>Coba kata kunci lain.</div>`;
    return;
  }

  container.innerHTML = html;
}
