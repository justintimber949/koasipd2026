# Panduan Edit Data

Website ini membaca konten dari file JSON di folder `data/`. Anda tidak perlu menyentuh HTML/JS - cukup edit JSON, push ke GitHub, dan perubahan langsung tampil di website.

> **Penting**: Saat mengedit JSON, pastikan tanda koma `,` dan kurung kurawal `{}` tetap valid. Test dulu di [jsonlint.com](https://jsonlint.com/) bila ragu.

---

## File data

| File | Isi |
|---|---|
| `links.json` | Link KONRU, spreadsheets ruangan per gedung, dan handover |
| `chat.json` | Format chat per DPJP (tab Format Chat) |

---

## `links.json` - Daftar link KONRU & ruangan

Struktur:

### `konruDoc`
Array berisi 1 link KONRU (Kontrol Ruangan):
```json
{
  "id": "konru",
  "judul": "KONRU",
  "keterangan": "Kontrol Ruangan",
  "url": "https://docs.google.com/document/d/..."
}
```

### `gedung`
Array gedung, masing-masing punya array `ruangan`:
```json
{
  "nama": "Gedung Lama",
  "ruangan": [
    { "id": "krisan", "judul": "Krisan", "url": "..." },
    { "id": "igd", "judul": "IGD", "locked": true }
  ]
}
```

- `locked: true` menandai ruangan tidak punya akses link (tampil dengan ikon gembok, tidak bisa diklik)
- Ruangan dengan `locked: true` tapi punya `url` akan tampil terkunci namun link tetap disimpan (bisa di-unlock nanti dengan hapus `locked: true`)

### Urutan saat ini (v8):

1. **KONRU** (1 link)
2. **Gedung Lama** (3 ruangan): Krisan, Teratai, Mawar
3. **Gedung Baru** (10 ruangan): IGD (locked), Amarilis, CVCU, KABER, SERUNI, PERINA, Edelweis A (locked), Orchid, HCU, ICU

### Cara edit urutan
Urutan tampil mengikuti urutan array di JSON. Untuk ubah urutan, pindah-pindahkan blok object `{...}` dalam array `ruangan`.

### Cara tambah ruangan baru
Salin blok ruangan yang ada, ganti `id` jadi unik, isi `judul`, `url`, dan opsional `keterangan`. Contoh:
```json
{
  "id": "ruangan-baru",
  "judul": "Ruangan Baru",
  "keterangan": "Spreadsheet pasien Ruangan Baru",
  "url": "https://docs.google.com/spreadsheets/d/..."
}
```

---

## `chat.json` - Format chat per DPJP

Dipakai oleh tab **Format Chat**. Struktur: array `dokter`, masing-masing berisi array `templates`:

```json
{
  "dokter": [
    {
      "id": "zain",
      "nama": "dr. Zain, Sp.PD",
      "templates": [
        {
          "id": "zain-amarilis-dan-cvcu-pagi-fu",
          "waktu": "Pagi FU",
          "judul": "Amarilis dan CVCU",
          "teks": "Assalamualaikum Wr. Wb\nSelamat pagi dr. Zain, ..."
        }
      ]
    }
  ]
}
```

- `id` harus unik (dipakai untuk favorit) — jangan mengubah `id` template yang sudah ada, karena favorit user yang lama akan hilang
- `waktu` = label badge (mis. "Pagi FU", "Siang KU", "List Pasien")
- `judul` = ruangan / cakupan (mis. "Amarilis dan CVCU", "Semua Ruangan")
- `teks` = isi chat. Tulis `\n` untuk baris baru

### Placeholder otomatis saat menyalin

| Placeholder di `teks` | Diganti otomatis dengan |
|---|---|
| `xxxx` | Nama lengkap (dari tab Profil, localStorage) |
| `xxx` | Nama panggilan (dari tab Profil) |
| `xx/xx/xxxx` | Tanggal hari ini, format dd/mm/yyyy |

Jika profil belum diisi, tombol Salin menampilkan peringatan dan tidak menyalin.

### Cara edit isi chat
Buka `data/chat.json`, ubah `teks` pada template yang diinginkan (hati-hati escape `\n` dan tanda kutip `"` — dalam JSON harus `\"`). Commit, dan perubahan langsung tampil.

---

## Tips Edit di GitHub langsung

1. Buka file `data/links.json` di GitHub
2. Klik ikon pensil (✏️) di kanan atas
3. Edit langsung di editor GitHub
4. Klik "Commit changes"
5. Tunggu 1-2 menit, GitHub Pages akan otomatis rebuild
6. Refresh website - perubahan langsung tampil

---

## Backup favorit, catatan, & profil

Favorit, catatan, dan profil tersimpan di localStorage browser (per perangkat). Untuk backup:

**Favorit**:
```js
// Di Console DevTools (F12)
copy(JSON.stringify(JSON.parse(localStorage.getItem('koas-ipd:favorites')), null, 2))
```

**Catatan**:
```js
copy(JSON.stringify(JSON.parse(localStorage.getItem('koas-ipd:notes')), null, 2))
```

**Profil (nama & panggilan)**:
```js
copy(JSON.stringify(JSON.parse(localStorage.getItem('koas-ipd:profil')), null, 2))
```

Paste ke file `.json` di komputer untuk simpan backup.
