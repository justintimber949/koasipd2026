/* ============================================
   chat.js - Render Format Chat tab + modal + salin
   Placeholder yang diganti otomatis saat menyalin:
   - xxxx      -> nama lengkap (dari tab Profil)
   - xxx       -> nama panggilan (dari tab Profil)
   - xx/xx/xxxx -> tanggal hari ini (dd/mm/yyyy)
   ============================================ */

const AVATAR_COLORS = ['#06B6D4', '#10B981', '#8B5CF6', '#F59E0B', '#3B82F6', '#F43F5E'];

let chatModalState = null; // { doc, tpl } template yang sedang dibuka di modal

/* ============================================
   Sub-tab per dokter (tab Format Chat)
   - 'all'        = tampilkan semua dokter
   - <id dokter>  = tampilkan format dokter itu saja
   Pilihan terakhir diingat di localStorage.
   ============================================ */
const CHAT_DOCTOR_TAB_KEY = 'koas-ipd:chat-doctor-tab';

let chatDataCache = null;   // data chat terakhir (untuk re-render saat ganti sub-tab)
let activeDoctorTab = null; // 'all' | id dokter

function getInitialDoctorTab(dokterList) {
  let saved = null;
  try { saved = localStorage.getItem(CHAT_DOCTOR_TAB_KEY); } catch (e) {}
  if (saved && dokterList.some(d => d.id === saved)) return saved;
  return 'all';
}

/* ============================================
   Placeholder -> nilai akhir
   ============================================ */
function getTanggalHariIni() {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${now.getFullYear()}`;
}

// Teks final untuk clipboard (plain text)
function buildChatPlain(text) {
  const { nama, panggilan } = Profile.get();
  const tanggal = getTanggalHariIni();
  let out = String(text).replace(/x{2}\/x{2}\/x{2,4}/g, tanggal);
  if (nama) out = out.replace(/\bxxxx\b/g, nama);
  if (panggilan) out = out.replace(/\bxxx\b/g, panggilan);
  return out;
}

// Teks final untuk modal (escaped + nilai pengganti di-highlight <mark>)
function buildChatHtml(text) {
  const { nama, panggilan } = Profile.get();
  const tanggal = getTanggalHariIni();
  const wrap = (v) => `<mark>${escapeHtml(v)}</mark>`;
  let out = escapeHtml(text);
  out = out.replace(/x{2}\/x{2}\/x{2,4}/g, wrap(tanggal));
  if (nama) out = out.replace(/\bxxxx\b/g, wrap(nama));
  if (panggilan) out = out.replace(/\bxxx\b/g, wrap(panggilan));
  return out;
}

/* ============================================
   Cari template di data chat
   ============================================ */
function findTemplateById(chat, id) {
  if (!chat || !chat.dokter) return null;
  for (const doc of chat.dokter) {
    const tpl = (doc.templates || []).find(t => t.id === id);
    if (tpl) return { doc, tpl };
  }
  return null;
}

/* ============================================
   Salin ke clipboard
   ============================================ */
async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (e) {
    console.warn('Clipboard API gagal, coba fallback:', e);
  }
  // Fallback untuk konteks non-secure (mis. http di jaringan lokal)
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch (e) {
    console.error('Gagal menyalin:', e);
    return false;
  }
}

async function copyTemplate(id, btn = null) {
  const chat = await DataStore.getChat();
  const found = findTemplateById(chat, id);
  if (!found) {
    showToast('Format chat tidak ditemukan', 'error');
    return;
  }

  // Profil wajib diisi dulu -> tampilkan peringatan, jangan salin
  if (!Profile.isComplete()) {
    showToast('Isi nama lengkap & panggilan di tab Profil dulu', 'error');
    return;
  }

  const ok = await copyToClipboard(buildChatPlain(found.tpl.teks));
  if (ok) {
    showToast('Format chat disalin — nama & tanggal hari ini sudah terisi', 'success');
    if (btn) {
      const label = btn.querySelector('.btn-label');
      const original = label ? label.textContent : null;
      btn.classList.add('copied');
      if (label) label.textContent = 'Tersalin';
      setTimeout(() => {
        btn.classList.remove('copied');
        if (label && original) label.textContent = original;
      }, 1800);
    }
  } else {
    showToast('Gagal menyalin — coba lagi', 'error');
  }
}

/* ============================================
   Render: Format Chat tab
   ============================================ */

// Baris sub-tab: "Semua" + satu pill per dokter (warna dot = warna avatar kartu)
function renderChatSubtabs(dokterList) {
  const wrap = document.getElementById('chatSubtabsWrap');
  const row = document.getElementById('chatSubtabs');
  if (!wrap || !row) return;

  let html = `<button class="chat-subtab ${activeDoctorTab === 'all' ? 'active' : ''}" data-doctor-tab="all" role="tab" aria-selected="${activeDoctorTab === 'all'}">Semua</button>`;
  dokterList.forEach((doc, i) => {
    const isActive = activeDoctorTab === doc.id;
    const color = AVATAR_COLORS[i % AVATAR_COLORS.length];
    // Nama pendek untuk pill: "dr. Zain, Sp.PD" -> "Zain"
    const shortName = doc.nama.replace(/^dr\.?\s*/i, '').split(',')[0].trim();
    html += `
      <button class="chat-subtab ${isActive ? 'active' : ''}" data-doctor-tab="${escapeHtml(doc.id)}" role="tab" aria-selected="${isActive}" title="${escapeHtml(doc.nama)}">
        <span class="chat-subtab-dot" style="background:${color};" aria-hidden="true"></span>${escapeHtml(shortName)}
      </button>
    `;
  });
  row.innerHTML = html;
  wrap.hidden = false;

  row.querySelectorAll('.chat-subtab').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.doctorTab;
      if (id === activeDoctorTab || !chatDataCache) return;
      activeDoctorTab = id;
      try { localStorage.setItem(CHAT_DOCTOR_TAB_KEY, id); } catch (e) {}
      renderChat(chatDataCache, '');
    });
  });
}

function renderChat(data, query = '') {
  const container = document.getElementById('chatContent');
  if (!data || !data.dokter) {
    container.innerHTML = '<p class="empty-state">Gagal memuat data format chat.</p>';
    const wrap = document.getElementById('chatSubtabsWrap');
    if (wrap) wrap.hidden = true;
    return;
  }
  chatDataCache = data;

  // Hint "isi profil" hanya muncul kalau profil belum lengkap
  const hint = document.getElementById('chatProfileHint');
  if (hint) hint.hidden = Profile.isComplete();

  const q = (query || '').toLowerCase().trim();
  const subtabsWrap = document.getElementById('chatSubtabsWrap');

  if (q) {
    // Saat mencari: hasil dari semua dokter, sub-tab disembunyikan
    if (subtabsWrap) subtabsWrap.hidden = true;
  } else {
    // Validasi pilihan tersimpan (id dokter bisa jadi tidak ada lagi di data)
    if (activeDoctorTab === null) activeDoctorTab = getInitialDoctorTab(data.dokter);
    if (activeDoctorTab !== 'all' && !data.dokter.some(d => d.id === activeDoctorTab)) {
      activeDoctorTab = 'all';
    }
    renderChatSubtabs(data.dokter);
  }

  let html = '';
  data.dokter.forEach((doc, i) => {
    // Filter sub-tab dokter (hanya saat tidak sedang mencari)
    if (!q && activeDoctorTab !== 'all' && doc.id !== activeDoctorTab) return;

    const tpls = q
      ? doc.templates.filter(t =>
          (t.judul || '').toLowerCase().includes(q) ||
          (t.waktu || '').toLowerCase().includes(q) ||
          doc.nama.toLowerCase().includes(q) ||
          (t.teks || '').toLowerCase().includes(q))
      : doc.templates;
    if (tpls.length === 0) return;

    const color = AVATAR_COLORS[i % AVATAR_COLORS.length];
    const initial = doc.nama.replace(/^dr\.\s*/, '').charAt(0).toUpperCase();
    html += `
      <div class="dpjp-card">
        <div class="dpjp-header">
          <div class="dpjp-avatar" style="background:${color};">${escapeHtml(initial)}</div>
          <div class="dpjp-info">
            <p class="dpjp-name">${highlightMatch(doc.nama, q)}</p>
            <p class="dpjp-sub">${tpls.length} format chat</p>
          </div>
        </div>
        <div class="dpjp-templates">
          ${tpls.map(t => chatTemplateItem(t, q)).join('')}
        </div>
      </div>
    `;
  });

  if (!html) {
    container.innerHTML = '<div class="no-results"><strong>Tidak ada hasil</strong>Coba kata kunci lain.</div>';
    return;
  }

  container.innerHTML = html;
  attachChatHandlers();
  // Ganti sub-tab memanggil renderChat langsung (tidak lewat app.js),
  // jadi bintang favorit perlu di-attach ulang di sini juga
  if (typeof attachBookmarkHandlers === 'function') attachBookmarkHandlers();
}

function chatTemplateItem(t, q) {
  const isFav = Bookmark.isFavorite('template', t.id);
  // Preview: kalau profil sudah lengkap, tampilkan teks final (nama & tanggal terisi)
  const preview = Profile.isComplete() ? buildChatPlain(t.teks) : t.teks;
  const hasMore = preview.split('\n').length > 5 || preview.length > 220;

  return `
    <div class="template-item" data-template-id="${escapeHtml(t.id)}">
      <div class="template-item-head">
        <span class="template-scenario">${highlightMatch(t.waktu || '', q)}</span>
        <button class="bookmark-btn ${isFav ? 'active' : ''}" data-bookmark-type="template" data-bookmark-id="${escapeHtml(t.id)}" aria-label="${isFav ? 'Hapus dari favorit' : 'Tambah ke favorit'}">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
          </svg>
        </button>
      </div>
      <p class="template-title">${highlightMatch(t.judul || '', q)}</p>
      <p class="template-preview-text ${hasMore ? 'has-more' : ''}">${escapeHtml(preview)}</p>
      <div class="template-actions">
        <button class="copy-btn" data-action="copy">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
          </svg>
          <span class="btn-label">Salin</span>
        </button>
        <button class="expand-btn" data-action="view">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
            <circle cx="12" cy="12" r="3"></circle>
          </svg>
          Lihat
        </button>
      </div>
    </div>
  `;
}

function attachChatHandlers() {
  document.querySelectorAll('.template-item[data-template-id]').forEach(item => {
    if (item.dataset.handlerAttached) return;
    item.dataset.handlerAttached = '1';
    const id = item.dataset.templateId;
    const copyBtn = item.querySelector('[data-action="copy"]');
    const viewBtn = item.querySelector('[data-action="view"]');
    if (copyBtn) copyBtn.addEventListener('click', () => copyTemplate(id, copyBtn));
    if (viewBtn) viewBtn.addEventListener('click', () => openChatModal(id));
  });
}

/* ============================================
   Modal preview format chat
   ============================================ */
async function openChatModal(id) {
  const chat = await DataStore.getChat();
  const found = findTemplateById(chat, id);
  if (!found) return;

  chatModalState = found;
  const modal = document.getElementById('chatModal');
  document.getElementById('chatModalTitle').textContent = found.tpl.judul;
  document.getElementById('chatModalMeta').innerHTML = `
    <span class="template-scenario">${escapeHtml(found.tpl.waktu)}</span>
    <span>${escapeHtml(found.doc.nama)}</span>
  `;

  const warning = document.getElementById('chatModalWarning');
  if (warning) warning.hidden = Profile.isComplete();

  document.getElementById('chatModalText').innerHTML = buildChatHtml(found.tpl.teks);
  modal.hidden = false;
}

function closeChatModal() {
  document.getElementById('chatModal').hidden = true;
  chatModalState = null;
}

/* ============================================
   Init handler modal (dipanggil dari app.js init)
   ============================================ */
function initChatModalHandlers() {
  const modal = document.getElementById('chatModal');
  if (!modal) return;

  document.getElementById('chatModalClose').addEventListener('click', closeChatModal);
  document.getElementById('chatModalCopy').addEventListener('click', (e) => {
    if (!chatModalState) return;
    copyTemplate(chatModalState.tpl.id, e.currentTarget);
  });

  // Klik overlay (di luar modal) untuk menutup
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeChatModal();
  });
}
