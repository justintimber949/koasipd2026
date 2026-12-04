/* ============================================
   app.js - Main app controller (5 tab: Favorit, Link, Format Chat, Catatan, Profil)
   ============================================ */

let currentTab = 'favorit';
let currentQuery = '';

/* ============================================
   Toast
   ============================================ */
function showToast(message, type = 'default') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  let icon = '';
  if (type === 'success') {
    icon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
  } else if (type === 'error') {
    icon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>';
  }

  toast.innerHTML = `${icon}<span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('leaving');
    setTimeout(() => toast.remove(), 220);
  }, 2200);
}

/* ============================================
   Tab switching
   ============================================ */
function switchTab(tabName) {
  currentTab = tabName;

  // Update tab buttons
  document.querySelectorAll('.tab-btn').forEach(btn => {
    const isActive = btn.dataset.tab === tabName;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', isActive);
  });

  // Update tab panels
  document.querySelectorAll('.tab-content').forEach(panel => {
    panel.hidden = panel.id !== `tab-${tabName}`;
    panel.classList.toggle('active', panel.id === `tab-${tabName}`);
  });

  // Re-render with current query
  renderActiveTab();
}

async function renderActiveTab() {
  // Jangan render apa pun kalau belum login
  if (typeof Auth !== 'undefined' && !Auth.isAuthenticated()) {
    return;
  }

  if (currentTab === 'favorit') {
    renderFavoritTab();
  } else if (currentTab === 'link') {
    const links = await DataStore.getLinks();
    renderLink(links, currentQuery);
  } else if (currentTab === 'format-chat') {
    const chat = await DataStore.getChat();
    renderChat(chat, currentQuery);
  } else if (currentTab === 'catatan') {
    renderNotes();
  } else if (currentTab === 'profil') {
    // Form profil statis (prefill & handler di profile.js)
  }

  // Re-attach bookmark handlers for link cards
  attachBookmarkHandlers();
}

function attachBookmarkHandlers() {
  document.querySelectorAll('.bookmark-btn[data-bookmark-type]').forEach(btn => {
    if (btn.dataset.handlerAttached) return;
    btn.dataset.handlerAttached = '1';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const type = btn.dataset.bookmarkType;
      const id = btn.dataset.bookmarkId;
      const isNowFav = Bookmark.toggle(type, id);
      btn.classList.toggle('active', isNowFav);
      btn.setAttribute('aria-label', isNowFav ? 'Hapus dari favorit' : 'Tambah ke favorit');
    });
  });
}

/* ============================================
   Search
   ============================================ */
function handleSearch(query) {
  currentQuery = query.trim();

  const clearBtn = document.getElementById('clearSearch');
  clearBtn.hidden = !currentQuery;

  // Search jalan di tab Link & Format Chat.
  // Kalau user ngetik search di tab lain (Favorit/Catatan/Profil), switch ke tab Link
  if (currentQuery && (currentTab === 'favorit' || currentTab === 'catatan' || currentTab === 'profil')) {
    switchTab('link');
    return;
  }

  renderActiveTab();
}

/* ============================================
   Init
   ============================================ */
function init() {
  // Tab buttons
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Search
  const searchInput = document.getElementById('globalSearch');
  let debounceTimer;
  searchInput.addEventListener('input', (e) => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => handleSearch(e.target.value), 150);
  });

  document.getElementById('clearSearch').addEventListener('click', () => {
    searchInput.value = '';
    handleSearch('');
    searchInput.focus();
  });

  // Bottom nav
  document.getElementById('bottomFavorit').addEventListener('click', openFavoritModal);
  document.getElementById('bottomChat').addEventListener('click', () => switchTab('format-chat'));
  document.getElementById('bottomCatatan').addEventListener('click', () => switchTab('catatan'));

  // Hint "isi profil" di tab Format Chat
  const chatHintBtn = document.getElementById('chatHintBtn');
  if (chatHintBtn) chatHintBtn.addEventListener('click', () => switchTab('profil'));

  // Chat modal (preview format chat)
  if (typeof initChatModalHandlers === 'function') {
    initChatModalHandlers();
  }

  // Add note
  document.getElementById('addNoteBtn').addEventListener('click', () => openNoteModal());

  // Note modal
  document.getElementById('noteCancel').addEventListener('click', closeNoteModal);
  document.getElementById('noteForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('noteId').value;
    const title = document.getElementById('noteTitle').value;
    const body = document.getElementById('noteBody').value;
    if (!title.trim() || !body.trim()) return;
    if (id) {
      Notes.update(id, title, body);
      showToast('Catatan diperbarui', 'success');
    } else {
      Notes.add(title, body);
      showToast('Catatan ditambahkan', 'success');
    }
    closeNoteModal();
    renderNotes();
  });

  // Favorit modal
  document.getElementById('favoritClose').addEventListener('click', closeFavoritModal);

  // Modal overlay click-to-close
  ['noteModal', 'favoritModal', 'chatModal'].forEach(id => {
    const overlay = document.getElementById(id);
    if (overlay) {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.hidden = true;
      });
    }
  });

  // ESC to close any open modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      ['noteModal', 'favoritModal', 'chatModal'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.hidden = true;
      });
    }
  });

  // Initial render
  renderActiveTab();
}

function openFavoritModal() {
  const modal = document.getElementById('favoritModal');
  modal.hidden = false;
  renderFavoritList();
}

function closeFavoritModal() {
  document.getElementById('favoritModal').hidden = true;
}

// Boot
document.addEventListener('DOMContentLoaded', init);
