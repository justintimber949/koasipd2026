/* ============================================
   bookmark.js - LocalStorage favorites
   ============================================ */

const Bookmark = {
  KEY: 'koas-ipd:favorites',

  getAll() {
    try {
      const raw = localStorage.getItem(this.KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error('Gagal baca bookmark:', e);
      return [];
    }
  },

  saveAll(items) {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(items));
    } catch (e) {
      console.error('Gagal simpan bookmark:', e);
    }
  },

  isFavorite(type, id) {
    return this.getAll().some(b => b.type === type && b.id === id);
  },

  add(type, id) {
    const items = this.getAll();
    if (!items.some(b => b.type === type && b.id === id)) {
      items.push({ type, id, added: Date.now() });
      this.saveAll(items);
      showToast('Ditambahkan ke favorit', 'success');
    }
  },

  remove(type, id) {
    const items = this.getAll().filter(b => !(b.type === type && b.id === id));
    this.saveAll(items);
    showToast('Dihapus dari favorit', 'success');
  },

  toggle(type, id) {
    if (this.isFavorite(type, id)) {
      this.remove(type, id);
      return false;
    } else {
      this.add(type, id);
      return true;
    }
  },

  clear() {
    localStorage.removeItem(this.KEY);
  }
};

/* ============================================
   Render favorit modal (legacy, masih dipakai oleh bottom-nav)
   ============================================ */
async function renderFavoritList() {
  const container = document.getElementById('favoritList');
  const favorites = Bookmark.getAll();

  if (favorites.length === 0) {
    container.innerHTML = '<p class="favorit-empty">Belum ada favorit. Klik ikon bintang pada link untuk menyimpan.</p>';
    return;
  }

  const links = await DataStore.getLinks();
  const chat = await DataStore.getChat();

  let html = '';

  favorites.forEach(fav => {
    if (fav.type === 'template' && chat) {
      const found = findTemplateById(chat, fav.id);
      if (found) {
        html += renderFavoritModalTemplateItem(found.tpl, found.doc);
      }
    } else if (fav.type === 'konru' && links && links.konruDoc) {
      const item = links.konruDoc.find(x => x.id === fav.id);
      if (item) {
        html += renderFavoritModalItem(item.judul, item.url, item.keterangan, 'KONRU');
      }
    } else if (fav.type === 'ruangan' && links && links.gedung) {
      let found = null;
      for (const g of links.gedung) {
        found = (g.ruangan || []).find(x => x.id === fav.id);
        if (found) break;
      }
      if (found) {
        html += renderFavoritModalItem(found.judul || found.nama, found.url, found.keterangan, 'Ruangan');
      }
    } else if (fav.type === 'handover' && links && links.handover) {
      // legacy support untuk favorit handover yang lama
      const item = links.handover.find(x => x.id === fav.id);
      if (item) {
        html += renderFavoritModalItem(item.judul, item.url, item.keterangan, 'Handover');
      }
    }
  });

  container.innerHTML = html || '<p class="favorit-empty">Favorit tidak ditemukan atau data telah berubah.</p>';

  // Attach tombol salin untuk favorit format chat (modal)
  container.querySelectorAll('[data-template-id]').forEach(el => {
    const copyBtn = el.querySelector('.favorit-copy-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        copyTemplate(el.dataset.templateId, copyBtn);
      });
    }
  });
}

/* Item favorit format chat (versi modal) */
function renderFavoritModalTemplateItem(tpl, doc) {
  return `
    <div style="display:flex;align-items:center;gap:var(--space-md);padding:var(--space-md);background:var(--bg);border:1px solid var(--border-subtle);border-radius:var(--radius-sm);" data-template-id="${escapeHtml(tpl.id)}">
      <div class="link-icon" style="width:32px;height:32px;">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
        </svg>
      </div>
      <div style="flex:1;min-width:0;">
        <p style="margin:0;font-weight:500;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(tpl.waktu + ' - ' + tpl.judul)}</p>
        <p style="margin:0;font-size:12px;color:var(--text-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(doc.nama)} - Format chat</p>
      </div>
      <button class="favorit-tab-action favorit-tab-copy favorit-copy-btn" aria-label="Salin format chat" title="Salin format chat">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
        </svg>
      </button>
    </div>
  `;
}

function renderFavoritModalItem(title, url, keterangan, type) {
  if (!url) {
    return `
      <div style="display:flex;align-items:center;gap:var(--space-md);padding:var(--space-md);background:var(--bg);border:1px solid var(--border-subtle);border-radius:var(--radius-sm);">
        <div class="link-icon" style="width:32px;height:32px;opacity:0.5;">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
        </div>
        <div style="flex:1;min-width:0;">
          <p style="margin:0;font-weight:500;font-size:14px;color:var(--text-muted);">${escapeHtml(title)}</p>
          <p style="margin:0;font-size:12px;color:var(--text-dim);">${escapeHtml(type)} - Akses terkunci</p>
        </div>
      </div>
    `;
  }
  return `
    <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" style="display:flex;align-items:center;gap:var(--space-md);padding:var(--space-md);background:var(--bg);border:1px solid var(--border-subtle);border-radius:var(--radius-sm);text-decoration:none;color:inherit;">
      <div class="link-icon" style="width:32px;height:32px;">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
          <polyline points="15 3 21 3 21 9"></polyline>
          <line x1="10" y1="14" x2="21" y2="3"></line>
        </svg>
      </div>
      <div style="flex:1;min-width:0;">
        <p style="margin:0;font-weight:500;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(title)}</p>
        <p style="margin:0;font-size:12px;color:var(--text-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(type)}${keterangan ? ' - ' + escapeHtml(keterangan) : ''}</p>
      </div>
    </a>
  `;
}

/* ============================================
   Render Favorit as tab content
   ============================================ */
async function renderFavoritTab() {
  const container = document.getElementById('favoritTabList');
  const favorites = Bookmark.getAll();

  if (favorites.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <p style="margin:0 0 var(--space-sm);">Belum ada favorit.</p>
        <p style="margin:0;font-size:13px;">Klik ikon bintang pada link di tab Link atau format chat di tab Format Chat untuk menyimpan di sini.</p>
      </div>
    `;
    return;
  }

  const links = await DataStore.getLinks();
  const chat = await DataStore.getChat();

  let html = '';

  favorites.forEach(fav => {
    if (fav.type === 'template' && chat) {
      const found = findTemplateById(chat, fav.id);
      if (found) {
        html += renderFavoritTabTemplateItem(found.tpl, found.doc);
      }
    } else if (fav.type === 'konru' && links && links.konruDoc) {
      const item = links.konruDoc.find(x => x.id === fav.id);
      if (item) {
        html += renderFavoritTabItem(item.judul, item.url, item.keterangan, 'KONRU', 'link', fav);
      }
    } else if (fav.type === 'ruangan' && links && links.gedung) {
      let found = null;
      for (const g of links.gedung) {
        found = (g.ruangan || []).find(x => x.id === fav.id);
        if (found) break;
      }
      if (found) {
        html += renderFavoritTabItem(found.judul || found.nama, found.url, found.keterangan, 'Ruangan', 'link', fav);
      }
    } else if (fav.type === 'handover' && links && links.handover) {
      // legacy support
      const item = links.handover.find(x => x.id === fav.id);
      if (item) {
        html += renderFavoritTabItem(item.judul, item.url, item.keterangan, 'Handover', 'link', fav);
      }
    }
  });

  if (!html) {
    container.innerHTML = '<p class="empty-state">Favorit tidak ditemukan atau data telah berubah.</p>';
    return;
  }

  container.innerHTML = html;

  // Attach remove button handlers
  container.querySelectorAll('.favorit-tab-item').forEach(el => {
    const favType = el.dataset.favType;
    const favId = el.dataset.favId;
    const removeBtn = el.querySelector('.favorit-tab-remove');
    if (removeBtn) {
      removeBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        Bookmark.remove(favType, favId);
        renderFavoritTab();
      });
    }
  });

  // Attach salin & buka untuk favorit format chat
  container.querySelectorAll('.favorit-tab-chat').forEach(el => {
    const templateId = el.dataset.templateId;
    const copyBtn = el.querySelector('.favorit-tab-copy');
    if (copyBtn) {
      copyBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        copyTemplate(templateId, copyBtn);
      });
    }
    // Klik badan item -> buka preview modal
    el.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      openChatModal(templateId);
    });
  });
}

/* Item favorit format chat (versi tab) - klik untuk lihat, tombol salin, tombol hapus */
function renderFavoritTabTemplateItem(tpl, doc) {
  const chatIcon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
  </svg>`;
  const removeIcon = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="3 6 5 6 21 6"></polyline>
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
  </svg>`;
  const copyIcon = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
  </svg>`;

  return `
    <div class="favorit-tab-item favorit-tab-chat" data-fav-type="template" data-fav-id="${escapeHtml(tpl.id)}" data-template-id="${escapeHtml(tpl.id)}" title="Klik untuk lihat format">
      <div class="favorit-tab-icon" aria-hidden="true">${chatIcon}</div>
      <div class="favorit-tab-body">
        <p class="favorit-tab-title">${escapeHtml(tpl.waktu + ' - ' + tpl.judul)}</p>
        <p class="favorit-tab-meta">${escapeHtml(doc.nama)} - Format chat</p>
      </div>
      <button class="favorit-tab-action favorit-tab-copy" aria-label="Salin format chat" title="Salin format chat">
        ${copyIcon}
      </button>
      <button class="favorit-tab-action favorit-tab-remove" aria-label="Hapus dari favorit" title="Hapus dari favorit">
        ${removeIcon}
      </button>
    </div>
  `;
}

function renderFavoritTabItem(title, url, keterangan, type, kind, fav) {
  const isLink = !!url && kind === 'link';
  const linkIcon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
    <polyline points="15 3 21 3 21 9"></polyline>
    <line x1="10" y1="14" x2="21" y2="3"></line>
  </svg>`;
  const removeIcon = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="3 6 5 6 21 6"></polyline>
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
  </svg>`;

  if (!isLink) {
    // Locked item - render as div (not clickable)
    return `
      <div class="favorit-tab-item link-locked" data-fav-type="${escapeHtml(fav.type)}" data-fav-id="${escapeHtml(fav.id)}">
        <div class="favorit-tab-icon" aria-hidden="true" style="background:rgba(245,158,11,0.12);color:var(--warning);">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
        </div>
        <div class="favorit-tab-body">
          <p class="favorit-tab-title" style="opacity:0.7;">${escapeHtml(title)}</p>
          <p class="favorit-tab-meta">${escapeHtml(type)} - Akses terkunci</p>
        </div>
        <button class="favorit-tab-action favorit-tab-remove" aria-label="Hapus dari favorit" title="Hapus dari favorit">
          ${removeIcon}
        </button>
      </div>
    `;
  }

  return `
    <a class="favorit-tab-item" data-fav-type="${escapeHtml(fav.type)}" data-fav-id="${escapeHtml(fav.id)}" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">
      <div class="favorit-tab-icon" aria-hidden="true">${linkIcon}</div>
      <div class="favorit-tab-body">
        <p class="favorit-tab-title">${escapeHtml(title)}</p>
        <p class="favorit-tab-meta">${escapeHtml(type)}${keterangan ? ' - ' + escapeHtml(keterangan) : ''}</p>
      </div>
      <button class="favorit-tab-action favorit-tab-remove" aria-label="Hapus dari favorit" title="Hapus dari favorit">
        ${removeIcon}
      </button>
    </a>
  `;
}
