/* ============================================
   profile.js - Profil koas (localStorage)
   Nama lengkap & panggilan dipakai untuk
   auto-replace placeholder saat menyalin format chat:
   - xxxx  -> nama lengkap
   - xxx   -> nama panggilan
   ============================================ */

const Profile = {
  KEY: 'koas-ipd:profil',

  get() {
    try {
      const raw = localStorage.getItem(this.KEY);
      const data = raw ? JSON.parse(raw) : {};
      return { nama: data.nama || '', panggilan: data.panggilan || '' };
    } catch (e) {
      console.error('Gagal baca profil:', e);
      return { nama: '', panggilan: '' };
    }
  },

  save(nama, panggilan) {
    try {
      localStorage.setItem(this.KEY, JSON.stringify({ nama, panggilan }));
    } catch (e) {
      console.error('Gagal simpan profil:', e);
    }
  },

  isComplete() {
    const p = this.get();
    return !!(p.nama.trim() && p.panggilan.trim());
  }
};

/* ============================================
   Render & form profil
   ============================================ */
function updateProfilInfo() {
  const { nama, panggilan } = Profile.get();
  const namaEl = document.getElementById('profilInfoNama');
  const panggilanEl = document.getElementById('profilInfoPanggilan');
  if (namaEl) namaEl.textContent = nama || '—';
  if (panggilanEl) panggilanEl.textContent = panggilan || '—';
}

function initProfil() {
  const form = document.getElementById('profilForm');
  if (!form) return;

  // Prefill dari localStorage
  const { nama, panggilan } = Profile.get();
  document.getElementById('profilNama').value = nama;
  document.getElementById('profilPanggilan').value = panggilan;
  updateProfilInfo();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const nama = document.getElementById('profilNama').value.trim();
    const panggilan = document.getElementById('profilPanggilan').value.trim();

    if (!nama || !panggilan) {
      showToast('Nama lengkap & nama panggilan wajib diisi', 'error');
      return;
    }

    Profile.save(nama, panggilan);
    updateProfilInfo();
    showToast('Profil tersimpan di browser', 'success');

    // Render ulang tab aktif supaya hint di tab Format Chat ikut update
    if (typeof renderActiveTab === 'function') {
      renderActiveTab();
    }
  });
}

document.addEventListener('DOMContentLoaded', initProfil);
