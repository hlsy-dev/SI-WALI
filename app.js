/**
 * =====================================================================
 *  SI-WALI — app.js (Tahap 3: logika frontend, termasuk Kasus dan Agenda)
 *  v1.2: Web App URL ditanam di DEFAULT_WEBAPP_URL. Guru tidak perlu
 *        mengisi Pengaturan Koneksi. Admin membukanya lewat ?koneksi=1.
 *  v1.3: Login akun cadangan (email belajar.id + sandi dari Super Admin),
 *        wajib ganti sandi sementara, dan tombol Ganti Sandi.
 *  v1.3.1: Laman login hanya berisi email + sandi, plus satu tombol Google
 *          untuk akun belajar.id. Pesan koneksi tidak tampil ke guru.
 *  v1.3.2: Batas waktu request (splash tidak macet lagi) dan penanda
 *          SIWALI_APP_READY untuk penjaga pemuatan di index.html.
 *  v1.4: Login hanya email + sandi (Sign in with Google dihapus).
 *        Lupa sandi diajukan ke admin. Guru berperan ganda memilih
 *        peran aktif; daftar peran tetap diatur SUPER_ADMIN.
 *  v1.5: Impor .xlsx/.csv (Pengguna, Kelas, Murid, Penugasan) dan
 *        halaman Perwalian Kelas: Guru Wali memilih murid dampingan,
 *        Wali Kelas melihat sebaran perwalian di kelasnya.
 *  v1.5.1: Sidebar ringkas. Ganti Sandi dan Keluar menjadi ikon.
 *        Pindah peran lewat ikon di samping label peran.
 *        SUPER_ADMIN dapat membuka semua peran.
 *  v1.6: Jurnal Tugas Siswa. Guru Wali memberi tugas harian dan
 *        mencentang murid yang sudah mengerjakan. Murid yang belum
 *        mengerjakan ditembuskan ke Wali Kelas untuk ditindaklanjuti.
 *  v1.6.1: Semua templat dan daftar sandi diunduh sebagai .xlsx asli
 *        (satu informasi satu sel). Peran pengguna diisi per kolom.
 *        Contoh email memakai guru.sma.belajar.id.
 *  v1.7: Guru Wali fokus memantau persiapan TKA/UTBK (menu Persiapan
 *        PTN). Menu Pemantauan 4 Aspek, Kasus, dan Rujukan BK tidak lagi
 *        tampil untuk Guru Wali (data lama tetap tersimpan). Peran baru
 *        WAKAKUR (Wakil Kepala Kurikulum) hanya baca.
 *  v1.8: Menu Persiapan PTN dihapus (data PTN ditangani BK). Guru Wali
 *        hanya memantau pengerjaan penugasan. Tiap tugas punya kategori
 *        Persiapan TKA atau Persiapan UTBK. Kepala Sekolah dan WAKAKUR
 *        membaca keterlaksanaan penugasan per Guru Wali di Jurnal Tugas.
 *  v1.8.1: Satu tugas per hari dengan pilihan Pengerjaan Soal TKA atau
 *        Pengerjaan Soal UTBK. Pilihan jenis tugas lama dihapus dari form.
 *  v1.9: Tugas berisi subtes TKA/UTBK dan jumlah soal. Centang memuat
 *        jumlah soal dikerjakan, keterangan kurang/lebih, dan tanda
 *        terlambat. Laporan Akhir Semester = rekap pengerjaan tugas.
 *  v1.9.1: Kasus dan Rujukan BK dicatat Wali Kelas untuk murid di
 *        kelasnya. Tombol ubah mengikuti tanda bolehKelola dari server.
 *  v1.10: Terlambat dihitung dari tanggal dikumpulkan (jumlah hari).
 *        Tab "Belum Mengerjakan" untuk memperbarui susulan. Jurnal
 *        Perwalian Guru Wali memuat Pemantauan Tugas dengan filter.
 *  v1.11: Komunikasi orang tua dicatat Wali Kelas dan Guru BK, tidak
 *        tampil untuk Guru Wali. Cetak rekap tugas untuk satu murid,
 *        murid terpilih, atau semua murid dampingan. Guru mendaftar
 *        sendiri di laman login; akun aktif setelah disetujui admin.
 *  v1.12: Guru Wali hanya melihat koordinasi dengan Wali Kelas dan Guru
 *        Mapel. Nama dan gelar satu baris. Nama aplikasi tiga baris.
 *        Setiap proses memuat menampilkan ilustrasi logo sekolah dan
 *        pesan ringan agar pengguna sabar menunggu.
 *  Pasangan: index.html (v1.3) dan Code.gs v1.3.0 (backend)
 *
 *  Ringkasan alur
 *  1. Branding dari localStorage langsung tampil (bootstrap di index.html).
 *  2. app.js mengambil branding terbaru dari Apps Script, lalu menyimpan
 *     NAMA_SEKOLAH, NAMA_APLIKASI, dan LOGO_BASE64 ke localStorage.
 *  3. Login memakai email + sandi. Server memberi token sesi "sw1.…".
 *     Setiap request membawa peran aktif (kolom "peran").
 *  4. Semua request ke Apps Script memakai POST dengan
 *     Content-Type: text/plain;charset=utf-8 agar tidak memicu preflight CORS.
 *  5. Token sesi dan peran aktif disimpan di sessionStorage, bukan localStorage.
 *     Data murid tidak pernah disimpan di peramban.
 * =====================================================================
 */
(function () {
  'use strict';

  /* -------------------------------------------------------------------
   * 1. KONSTANTA DAN STATE
   * ----------------------------------------------------------------- */

  /**
   * WEB APP URL BAWAAN
   * Tempel URL /exec hasil Deploy > Web app di antara tanda kutip.
   * Bila terisi, guru langsung masuk tanpa Pengaturan Koneksi.
   * Admin tetap bisa menguji URL lain lewat alamat: index.html?koneksi=1
   */
  var DEFAULT_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbyDxUeiIxDnHa8T666PPxk_JO-ffvB9OV5OU5m_aB-WCkz5mE7ijy4_XTDwMpqiBZgpzA/exec';

  var LS_BRANDING = 'siwali_branding';
  var LS_WEBAPP_URL = 'siwali_webapp_url';
  var SS_ID_TOKEN = 'siwali_id_token';
  var SS_AUTH_MODE = 'siwali_auth_mode';
  var SESI_PREFIX = 'sw1.';
  var SS_PERAN = 'siwali_peran';

  var ROLE_LABEL = {
    SUPER_ADMIN: 'Super Admin',
    GURU_WALI: 'Guru Wali',
    WALI_KELAS: 'Wali Kelas',
    GURU_BK: 'Guru BK',
    GURU_MAPEL: 'Guru Mapel',
    KEPALA_SEKOLAH: 'Kepala Sekolah',
    WAKAKUR: 'Wakakur'
  };

  var ALL_ROLES = ['SUPER_ADMIN', 'GURU_WALI', 'WALI_KELAS', 'GURU_BK', 'GURU_MAPEL', 'KEPALA_SEKOLAH', 'WAKAKUR'];

  var PAGE_TITLES = {
    dashboard: 'Dashboard',
    murid: 'Data Murid',
    perwalian: 'Perwalian Kelas',
    tugas: 'Jurnal Tugas Siswa',
    jurnal: 'Jurnal Perwalian',
    pemantauan: 'Pemantauan 4 Aspek',
    kasus: 'Kasus & Penanganan',
    rujukan: 'Rujukan BK',
    koordinasi: 'Koordinasi',
    agenda: 'Agenda Tindak Lanjut',
    laporan: 'Laporan Akhir Semester',
    pengaturan: 'Pengaturan'
  };

  var PAGE_SUBTITLES = {
    dashboard: 'Ringkasan pendampingan dan agenda Anda.',
    murid: 'Data induk dan profil 24 field peserta didik.',
    perwalian: 'Pilih murid dampingan dan lihat sebaran Guru Wali per kelas.',
    tugas: 'Penugasan persiapan TKA dan UTBK, centang hasil kerja, dan tembusan ke Wali Kelas.',
    jurnal: 'Pemantauan tugas murid dan catatan kegiatan perwalian.',
    pemantauan: 'Perkembangan akademik, kompetensi, keterampilan, dan karakter.',
    kasus: 'Kebutuhan pendampingan murid dan riwayat penanganannya.',
    rujukan: 'Rujukan kepada Guru BK dan tindak lanjutnya.',
    koordinasi: 'Koordinasi antarguru. Komunikasi orang tua dicatat Wali Kelas dan Guru BK.',
    agenda: 'Pengingat tindak lanjut. Agenda terdekat tampil di dashboard.',
    laporan: 'Laporan akhir semester per murid dampingan.',
    pengaturan: 'Identitas sekolah, pengguna, kelas, dan penugasan Guru Wali.'
  };

  var DASHBOARD_CARD_KEYS = [
    'muridDampingan', 'tugasTka', 'tugasUtbk', 'ketuntasanTugas', 'kasusTerbuka', 'rujukanBerjalan', 'koordinasiTerbuka', 'koordinasiMasuk',
    'rujukanBaru', 'rujukanDitangani', 'muridAktif', 'muridTanpaWali', 'guruWaliAktif',
    'kasusTerbukaSekolah', 'kegiatanSemesterIni', 'rujukanSekolah', 'penggunaAktif', 'tembusanTugas'
  ];

  var CONFIG_KEYS = [
    'NAMA_APLIKASI', 'NAMA_YAYASAN_DINAS', 'NAMA_SEKOLAH', 'ALAMAT_SEKOLAH', 'LOGO_SEKOLAH_DRIVE_ID',
    'NAMA_KEPALA_SEKOLAH', 'NIP_KEPALA_SEKOLAH', 'KOTA_TTD', 'ALLOWED_DOMAIN',
    'ARSIP_FOLDER_ID', 'TIMEZONE', 'ASPEK_PERKEMBANGAN', 'SKALA_NILAI', 'JENIS_KEGIATAN',
    'KATEGORI_KASUS', 'MEDIA_KOMUNIKASI', 'MAX_UPLOAD_MB', 'AGENDA_HARI_PERINGATAN'
  ];

  /** Cadangan bila murid.fields belum termuat. Sama dengan PROFIL_FIELDS di Code.gs. */
  var PROFIL_FIELDS_FALLBACK = [
    { key: 'nisn', label: 'NISN' }, { key: 'nis', label: 'NIS', wajib: true }, { key: 'nama', label: 'Nama Lengkap', wajib: true },
    { key: 'namaPanggilan', label: 'Nama Panggilan' }, { key: 'jenisKelamin', label: 'Jenis Kelamin' },
    { key: 'tempatLahir', label: 'Tempat Lahir' }, { key: 'tanggalLahir', label: 'Tanggal Lahir', tipe: 'tanggal' },
    { key: 'agama', label: 'Agama' }, { key: 'anakKe', label: 'Anak Ke-' }, { key: 'jumlahSaudara', label: 'Jumlah Saudara Kandung' },
    { key: 'alamat', label: 'Alamat Tempat Tinggal' }, { key: 'hpMurid', label: 'No. HP Murid' },
    { key: 'emailMurid', label: 'Email Murid' }, { key: 'golonganDarah', label: 'Golongan Darah' },
    { key: 'riwayatKesehatan', label: 'Riwayat Kesehatan' }, { key: 'hobi', label: 'Hobi' },
    { key: 'citaCita', label: 'Cita-cita' }, { key: 'asalSekolah', label: 'Asal Sekolah' },
    { key: 'namaAyah', label: 'Nama Ayah' }, { key: 'pekerjaanAyah', label: 'Pekerjaan Ayah' },
    { key: 'namaIbu', label: 'Nama Ibu' }, { key: 'pekerjaanIbu', label: 'Pekerjaan Ibu' },
    { key: 'namaWali', label: 'Nama Wali' }, { key: 'hpOrangTua', label: 'No. HP Orang Tua/Wali' }
  ];

  var PROFIL_ADMIN_KEYS = ['rombelId', 'status', 'persetujuanOrtu', 'tanggalPersetujuan', 'catatanKhusus'];

  var State = {
    webAppUrl: '',
    branding: null,
    idToken: '',
    authMode: '',
    gantiSandi: { wajib: false, resolver: null },
    user: null,
    tahunAjaran: null,
    pilihan: null,
    master: null,
    profilFields: PROFIL_FIELDS_FALLBACK,
    muridDampingan: [],
    muridKelas: [],
    muridKomunikasi: [],
    pengajuanAkunMenunggu: 0,
    timerPesanSplash: null,
    muridMap: {},
    userMap: {},
    currentPage: '',
    peranAktif: '',
    peranResolver: null,
    reloginWaiters: [],
    confirmResolver: null,
    murid: { list: [], detailId: '', detailData: null },
    jurnal: { list: [], detail: null, pendingFiles: [] },
    pemantauan: { matrix: null },
    rujukan: { list: [], detail: null, guruBk: [] },
    koordinasi: { list: [], detail: null, penerima: [] },
    komunikasi: { list: [] },
    kasus: { list: [], detail: null, reopenDetail: false },
    agenda: { list: [], kasusMap: {}, returnToKasus: '' },
    laporan: { rekap: null, current: null },
    perwalian: { data: null, dipilih: {} },
    tugas: { hari: null, centang: {}, rekap: null, riwayat: [], tembusan: null, belum: null, pilihRekap: {} },
    jurnalPt: null,
    impor: { rows: [], sandiBaru: [] },
    pengaturan: { users: [], pengajuan: [], pengajuanAkun: [], penugasan: [], tanpaWali: [], configLoaded: false, muridAktif: [] }
  };

  /* -------------------------------------------------------------------
   * 2. UTILITAS DOM DAN FORMAT
   * ----------------------------------------------------------------- */

  function byId(id) {
    var el = document.getElementById(id);
    if (!el) console.warn('Elemen tidak ditemukan: #' + id);
    return el;
  }

  function on(id, eventName, handler) {
    var el = byId(id);
    if (el) el.addEventListener(eventName, handler);
  }

  function show(el, displayClass) {
    if (typeof el === 'string') el = byId(el);
    if (!el) return;
    el.classList.remove('hidden');
    if (displayClass) el.classList.add(displayClass);
  }

  function hide(el, displayClass) {
    if (typeof el === 'string') el = byId(el);
    if (!el) return;
    el.classList.add('hidden');
    if (displayClass) el.classList.remove(displayClass);
  }

  function toggle(el, visible, displayClass) {
    if (visible) show(el, displayClass); else hide(el, displayClass);
  }

  function setText(id, value) {
    var el = byId(id);
    if (el) el.textContent = (value === null || value === undefined || value === '') ? '-' : String(value);
  }

  function setValue(id, value) {
    var el = byId(id);
    if (el) el.value = (value === null || value === undefined) ? '' : String(value);
  }

  function getValue(id) {
    var el = byId(id);
    return el ? String(el.value || '').trim() : '';
  }

  function escapeHtml(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function nl2br(value) {
    return escapeHtml(value).replace(/\r?\n/g, '<br>');
  }

  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  /** "2026-12-15" atau ISO → "15 Desember 2026". */
  function formatTanggal(value) {
    if (!value) return '-';
    var s = String(value);
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) return Number(m[3]) + ' ' + BULAN[Number(m[2]) - 1] + ' ' + m[1];
    var d = new Date(s);
    if (isNaN(d.getTime())) return s;
    return d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear();
  }

  function formatWaktu(value) {
    if (!value) return '-';
    var d = new Date(value);
    if (isNaN(d.getTime())) return formatTanggal(value);
    var jam = ('0' + d.getHours()).slice(-2) + '.' + ('0' + d.getMinutes()).slice(-2);
    return formatTanggal(value) + ', ' + jam;
  }

  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }

  function debounce(fn, wait) {
    var t = null;
    return function () {
      var args = arguments;
      var ctx = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(ctx, args); }, wait);
    };
  }

  function statusBadge(status) {
    var colors = {
      AKTIF: 'bg-emerald-100 text-emerald-700', PINDAH: 'bg-amber-100 text-amber-700', LULUS: 'bg-brand-100 text-brand-700',
      KELUAR: 'bg-slate-200 text-slate-700', NONAKTIF: 'bg-slate-200 text-slate-700', SELESAI: 'bg-emerald-100 text-emerald-700',
      TERBUKA: 'bg-amber-100 text-amber-700', DALAM_PENANGANAN: 'bg-brand-100 text-brand-700', DIRUJUK: 'bg-purple-100 text-purple-700',
      DIAJUKAN: 'bg-amber-100 text-amber-700', DITERIMA: 'bg-brand-100 text-brand-700', DITOLAK: 'bg-red-100 text-red-700',
      DIKEMBALIKAN: 'bg-orange-100 text-orange-700', DIBATALKAN: 'bg-slate-200 text-slate-600', DIJAWAB: 'bg-brand-100 text-brand-700',
      DITUTUP: 'bg-slate-200 text-slate-600', DRAF: 'bg-amber-100 text-amber-700', FINAL: 'bg-emerald-100 text-emerald-700',
      BELUM: 'bg-slate-100 text-slate-600', DIALIHKAN: 'bg-slate-200 text-slate-600', MASUK: 'bg-brand-100 text-brand-700',
      KELUAR_ARAH: 'bg-slate-100 text-slate-600', RENDAH: 'bg-slate-100 text-slate-600', SEDANG: 'bg-amber-100 text-amber-700',
      TINGGI: 'bg-red-100 text-red-700'
    };
    var label = String(status || '-').replace(/_/g, ' ');
    var cls = colors[status] || 'bg-slate-100 text-slate-600';
    return '<span class="badge ' + cls + '">' + escapeHtml(label) + '</span>';
  }

  function setBadge(id, status) {
    var el = byId(id);
    if (!el) return;
    var tmp = document.createElement('div');
    tmp.innerHTML = statusBadge(status);
    var src = tmp.firstChild;
    el.className = src.className;
    el.textContent = src.textContent;
  }

  function fillSelect(id, items, valueKey, labelFn, firstOption) {
    var el = byId(id);
    if (!el) return;
    var current = el.value;
    var html = '';
    if (firstOption !== null && firstOption !== undefined) {
      html += '<option value="' + escapeHtml(firstOption.value) + '">' + escapeHtml(firstOption.label) + '</option>';
    }
    items.forEach(function (it) {
      var v = typeof it === 'string' ? it : it[valueKey];
      var l = typeof labelFn === 'function' ? labelFn(it) : (typeof it === 'string' ? it : it[labelFn]);
      html += '<option value="' + escapeHtml(v) + '">' + escapeHtml(l) + '</option>';
    });
    el.innerHTML = html;
    if (current && Array.prototype.some.call(el.options, function (o) { return o.value === current; })) el.value = current;
  }

  function showError(id, message) {
    var el = byId(id);
    if (!el) return;
    el.textContent = message;
    show(el);
  }

  function clearError(id) {
    var el = byId(id);
    if (!el) return;
    el.textContent = '';
    hide(el);
  }

  function setBusy(buttonId, busy, busyText) {
    var btn = byId(buttonId);
    if (!btn) return;
    if (busy) {
      if (!btn.dataset.originalText) btn.dataset.originalText = btn.textContent;
      btn.disabled = true;
      btn.textContent = busyText || 'Memproses...';
      // v1.12: tombol yang sedang bekerja juga memunculkan ilustrasi loading.
      if (btn.dataset.sibuk !== '1') {
        btn.dataset.sibuk = '1';
        Loading.busy += 1;
        Loading.busyText = busyText || 'Memproses...';
        refreshLoading();
      }
    } else {
      btn.disabled = false;
      if (btn.dataset.originalText) btn.textContent = btn.dataset.originalText;
      delete btn.dataset.originalText;
      if (btn.dataset.sibuk === '1') {
        delete btn.dataset.sibuk;
        Loading.busy = Math.max(0, Loading.busy - 1);
        refreshLoading();
      }
    }
  }

  function roleLabel(roles) {
    return (roles || []).map(function (r) { return ROLE_LABEL[r] || r; }).join(' · ');
  }

  function hasRole(role) {
    return !!(State.user && State.user.roles.indexOf(role) !== -1);
  }

  function hasAnyRole(roles) {
    for (var i = 0; i < roles.length; i++) if (hasRole(roles[i])) return true;
    return false;
  }

  function userName(email) {
    if (!email) return '-';
    return State.userMap[email] ? State.userMap[email].nama : email;
  }

  function muridName(id) {
    return State.muridMap[id] ? State.muridMap[id].nama : '(murid)';
  }

  function rombelName(id) {
    if (!State.master) return '';
    var r = State.master.rombel.filter(function (x) { return x.id === id; })[0];
    return r ? r.nama : '';
  }

  function semesterAktif() {
    return State.tahunAjaran ? String(State.tahunAjaran.semesterAktif || '1') : '1';
  }

  function maxUploadBytes() {
    var mb = State.pilihan && State.pilihan.maxUploadMb ? Number(State.pilihan.maxUploadMb) : 5;
    return mb * 1024 * 1024;
  }

  /* -------------------------------------------------------------------
   * 3. TOAST, KONFIRMASI, MODAL, LOADING
   * ----------------------------------------------------------------- */

  function toast(message, type) {
    var container = byId('toast-container');
    if (!container) return;
    var colors = {
      success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
      error: 'border-red-200 bg-red-50 text-red-800',
      info: 'border-slate-200 bg-white text-slate-800'
    };
    var item = document.createElement('div');
    item.className = 'pointer-events-auto rounded-lg border px-4 py-3 text-sm shadow-lg ' + (colors[type] || colors.info);
    item.setAttribute('role', type === 'error' ? 'alert' : 'status');
    item.textContent = message;
    container.appendChild(item);
    setTimeout(function () {
      item.style.transition = 'opacity .3s';
      item.style.opacity = '0';
      setTimeout(function () { if (item.parentNode) item.parentNode.removeChild(item); }, 320);
    }, type === 'error' ? 6000 : 3500);
  }

  function confirmDialog(title, message, okText) {
    setText('confirm-dialog-title', title || 'Konfirmasi');
    setText('confirm-dialog-message', message || 'Lanjutkan?');
    var ok = byId('confirm-dialog-ok-button');
    if (ok) ok.textContent = okText || 'Ya, Lanjutkan';
    openModal('confirm-dialog');
    return new Promise(function (resolve) { State.confirmResolver = resolve; });
  }

  function resolveConfirm(value) {
    // Ambil resolver dulu. closeModal() menganggap penutupan tanpa pilihan sebagai "Batal".
    var r = State.confirmResolver;
    State.confirmResolver = null;
    closeModal('confirm-dialog');
    if (r) r(value);
  }

  function openModal(id) {
    var el = byId(id);
    if (!el) return;
    show(el);
    document.body.classList.add('overflow-hidden');
  }

  function closeModal(id) {
    var el = byId(id);
    if (!el) return;
    hide(el);
    if (id === 'confirm-dialog' && State.confirmResolver) {
      var r = State.confirmResolver;
      State.confirmResolver = null;
      r(false);
    }
    var anyOpen = document.querySelectorAll('.modal:not(.hidden)').length > 0;
    if (!anyOpen) document.body.classList.remove('overflow-hidden');
  }

  /* -------------------------------------------------------------------
   * v1.12: ILUSTRASI LOADING
   * Satu tampilan untuk memuat data, menyimpan, menyusun PDF, dan login.
   * Muncul setelah jeda singkat agar proses cepat tidak berkedip.
   * Pesan ringan bergilir: waktu tunggu yang "terisi" terasa lebih
   * singkat (Maister, 1985).
   * ----------------------------------------------------------------- */

  var PESAN_SABAR = [
    'Sabar ya, server sekolah sedang menyeduh teh.',
    'Data sedang berbaris rapi, seperti upacara hari Senin.',
    'Sebentar, kami mengerjakan ini tanpa menyontek.',
    'Sabar itu sebagian dari iman. Datanya hampir sampai.',
    'Server sedang membuka buku absen satu per satu.',
    'Tarik napas dulu. Data Anda sedang dalam perjalanan.',
    'Pena Guru Wali sedang diisi tinta. Mohon tunggu.',
    'Hampir selesai. Lebih cepat dari antre kantin, kok.',
    'Tidak ada PR untuk Anda kali ini. Cukup menunggu.',
    'Kertasnya sedang dirapikan, jangan sampai ada yang terlipat.'
  ];
  var JEDA_LOADING_MS = 250;
  var GILIR_PESAN_MS = 3500;
  var TOMBOL_SEMBUNYI_MS = 20000;

  var Loading = {
    global: 0, globalText: '', busy: 0, busyText: '', pdf: false, pdfText: '', login: false, loginText: '',
    tampil: false, disembunyikan: false, timerTampil: null, timerPesan: null, timerSembunyi: null, indeks: -1
  };

  function pesanSabarBerikut() {
    Loading.indeks = Loading.indeks < 0
      ? Math.floor(Math.random() * PESAN_SABAR.length)
      : (Loading.indeks + 1) % PESAN_SABAR.length;
    return PESAN_SABAR[Loading.indeks];
  }

  function gantiPesan(id) {
    var el = byId(id);
    if (!el) return;
    el.textContent = pesanSabarBerikut();
    // Memicu ulang animasi muncul.
    el.classList.remove('loading-pesan');
    void el.offsetWidth;
    el.classList.add('loading-pesan');
  }

  function teksLoading() {
    if (Loading.pdf) return Loading.pdfText || 'Menyusun dokumen PDF...';
    if (Loading.login) return Loading.loginText || 'Memverifikasi akun...';
    if (Loading.global > 0) return Loading.globalText || 'Memuat...';
    return Loading.busyText || 'Memproses...';
  }

  function tampilkanLoading() {
    Loading.timerTampil = null;
    if (Loading.disembunyikan) return;
    Loading.tampil = true;
    setText('loading-text', teksLoading());
    gantiPesan('loading-pesan');
    hide('loading-sembunyikan-button');
    show('loading-overlay', 'flex');
    clearInterval(Loading.timerPesan);
    Loading.timerPesan = setInterval(function () { gantiPesan('loading-pesan'); }, GILIR_PESAN_MS);
    clearTimeout(Loading.timerSembunyi);
    Loading.timerSembunyi = setTimeout(function () { show('loading-sembunyikan-button'); }, TOMBOL_SEMBUNYI_MS);
  }

  function tutupLoading() {
    clearTimeout(Loading.timerTampil);
    clearInterval(Loading.timerPesan);
    clearTimeout(Loading.timerSembunyi);
    Loading.timerTampil = null;
    Loading.timerPesan = null;
    Loading.timerSembunyi = null;
    Loading.tampil = false;
    hide('loading-overlay', 'flex');
  }

  function refreshLoading() {
    var aktif = Loading.pdf || Loading.login || Loading.global > 0 || Loading.busy > 0;
    if (!aktif) {
      Loading.disembunyikan = false;
      tutupLoading();
      return;
    }
    if (Loading.tampil) {
      setText('loading-text', teksLoading());
      return;
    }
    if (Loading.timerTampil || Loading.disembunyikan) return;
    Loading.timerTampil = setTimeout(tampilkanLoading, Loading.pdf ? 0 : JEDA_LOADING_MS);
  }

  /** Pengguna menutup ilustrasi bila proses terasa terlalu lama. Proses tetap berjalan. */
  function sembunyikanLoading() {
    Loading.disembunyikan = true;
    tutupLoading();
  }

  function globalLoading(active, text) {
    Loading.global = Math.max(0, Loading.global + (active ? 1 : -1));
    if (active && text) Loading.globalText = text;
    refreshLoading();
  }

  function pdfOverlay(active, text) {
    Loading.pdf = !!active;
    if (text) Loading.pdfText = text;
    refreshLoading();
  }

  /** Indikator di kartu login ditambah ilustrasi loading. */
  function loginLoading(active, text) {
    toggle('login-loading', active, 'flex');
    Loading.login = !!active;
    if (text) Loading.loginText = text;
    refreshLoading();
  }

  function mulaiPesanSplash() {
    gantiPesan('splash-pesan-sabar');
    clearInterval(State.timerPesanSplash);
    State.timerPesanSplash = setInterval(function () { gantiPesan('splash-pesan-sabar'); }, GILIR_PESAN_MS);
  }

  /* -------------------------------------------------------------------
   * v1.12: TEKS SATU BARIS
   * Nama, gelar, dan nama aplikasi diperkecil sampai muat satu baris.
   * ----------------------------------------------------------------- */

  function fitSatuBaris(el) {
    if (!el) return;
    el.style.fontSize = '';
    el.title = el.textContent || '';
    if (!el.clientWidth) return; // elemen tersembunyi, diukur ulang saat tampil
    var min = parseFloat(el.getAttribute('data-fit-min') || '9');
    var ukuran = parseFloat(window.getComputedStyle(el).fontSize) || 14;
    var batas = 40;
    while (el.scrollWidth > el.clientWidth && ukuran > min && batas > 0) {
      ukuran = Math.max(min, ukuran - 0.5);
      el.style.fontSize = ukuran + 'px';
      batas -= 1;
    }
  }

  function fitSemua() {
    document.querySelectorAll('.fit-satu-baris').forEach(fitSatuBaris);
  }

  var timerFit = null;
  function fitSemuaNanti() {
    clearTimeout(timerFit);
    timerFit = setTimeout(fitSemua, 120);
  }

  /** v1.12: "SI-WALI (Sistem Informasi Guru Wali)" menjadi dua baris. */
  function pecahNamaAplikasi(nama) {
    var teks = String(nama || '').trim() || 'SI-WALI';
    var cocok = /^(.*?)\s*\((.+)\)\s*$/.exec(teks);
    if (cocok) return { singkat: cocok[1], panjang: cocok[2] };
    return { singkat: teks, panjang: 'Sistem Informasi Guru Wali' };
  }

  /* -------------------------------------------------------------------
   * 4. BRANDING (FR-BRD-07 s.d. FR-BRD-11)
   * ----------------------------------------------------------------- */

  function readCachedBranding() {
    try { return JSON.parse(localStorage.getItem(LS_BRANDING) || 'null'); } catch (e) { return null; }
  }

  /** Cache hanya data identitas sekolah. Tidak ada data murid di sini. */
  function cacheBranding(b) {
    var data = {
      NAMA_SEKOLAH: b.NAMA_SEKOLAH || '',
      NAMA_APLIKASI: b.NAMA_APLIKASI || '',
      LOGO_BASE64: b.LOGO_BASE64 || '',
      BRANDING_VERSION: b.BRANDING_VERSION || ''
    };
    try {
      localStorage.setItem(LS_BRANDING, JSON.stringify(data));
    } catch (e) {
      // Kuota penuh (logo terlalu besar). Simpan tanpa logo.
      try {
        data.LOGO_BASE64 = '';
        localStorage.setItem(LS_BRANDING, JSON.stringify(data));
      } catch (e2) {
        console.warn('Branding tidak dapat disimpan ke localStorage.');
      }
    }
  }

  function applyBranding(b) {
    if (!b) return;
    var namaSekolah = b.NAMA_SEKOLAH || 'Nama Sekolah';
    var namaAplikasi = b.NAMA_APLIKASI || 'SI-WALI';
    var nama = pecahNamaAplikasi(namaAplikasi);
    // v1.12: tiga baris: nama singkat, kepanjangan, nama sekolah.
    ['splash', 'login', 'sidebar', 'navbar', 'mobile-drawer'].forEach(function (a) {
      var el = byId(a + '-nama-sekolah');
      if (el) el.textContent = namaSekolah;
      el = byId(a + '-nama-aplikasi');
      if (el) el.textContent = nama.singkat;
      el = byId(a + '-nama-panjang');
      if (el) el.textContent = nama.panjang;
    });
    var logo = b.LOGO_BASE64 && String(b.LOGO_BASE64).indexOf('data:image/') === 0 ? b.LOGO_BASE64 : '';
    ['splash-logo', 'login-logo', 'sidebar-logo', 'navbar-logo', 'mobile-drawer-logo', 'loading-logo'].forEach(function (id) {
      var img = document.getElementById(id);
      var ph = document.getElementById(id + '-placeholder');
      if (!img) return;
      if (logo) {
        img.src = logo;
        img.classList.remove('hidden');
        if (ph) ph.classList.add('hidden');
      } else {
        img.removeAttribute('src');
        img.classList.add('hidden');
        if (ph) ph.classList.remove('hidden');
      }
    });
    var fav = byId('app-favicon');
    if (fav && logo) fav.href = logo;
    document.title = nama.singkat + ' · ' + namaSekolah;
    fitSemuaNanti();
    if (b.ALLOWED_DOMAIN) {
      var emailInput = byId('login-sandi-email');
      if (emailInput) emailInput.placeholder = 'nama@guru.sma.' + b.ALLOWED_DOMAIN;
    }
  }

  /* -------------------------------------------------------------------
   * 5. SPLASH SCREEN
   * ----------------------------------------------------------------- */

  function splashStatus(text, progress) {
    setText('splash-status-text', text);
    var bar = byId('splash-progress-bar');
    if (bar && progress !== undefined) bar.style.width = Math.max(5, Math.min(100, progress)) + '%';
  }

  function splashError(text) {
    splashStatus(text, 100);
    var bar = byId('splash-progress-bar');
    if (bar) bar.classList.add('bg-red-300');
    show('splash-retry-button');
    toggle('splash-open-settings-button', connectionSettingsAllowed());
  }

  function hideSplash() {
    var el = byId('splash-screen');
    if (!el) return;
    el.style.transition = 'opacity .35s';
    el.style.opacity = '0';
    setTimeout(function () { hide(el); el.style.opacity = '1'; }, 360);
    clearInterval(State.timerPesanSplash);
    State.timerPesanSplash = null;
  }

  /* -------------------------------------------------------------------
   * 6. API KE GOOGLE APPS SCRIPT
   * ----------------------------------------------------------------- */

  /**
   * Pengaturan Koneksi tidak pernah tampil di laman login guru.
   * Admin membukanya hanya lewat alamat: index.html?koneksi=1
   */
  function connectionSettingsAllowed() {
    return /[?&]koneksi=1(&|$)/.test(location.search);
  }

  /**
   * Urutan sumber URL:
   * 1. URL bawaan (DEFAULT_WEBAPP_URL), kecuali admin membuka ?koneksi=1.
   * 2. URL yang disimpan admin di localStorage.
   * Isian lama di perangkat guru diabaikan bila URL bawaan sudah ada.
   */
  function resolveWebAppUrl() {
    var saved = localStorage.getItem(LS_WEBAPP_URL) || '';
    if (DEFAULT_WEBAPP_URL && !connectionSettingsAllowed()) return DEFAULT_WEBAPP_URL;
    return saved || DEFAULT_WEBAPP_URL;
  }

  function getWebAppUrl() {
    return State.webAppUrl || resolveWebAppUrl();
  }

  function isValidWebAppUrl(url) {
    return /^https:\/\/script\.google(usercontent)?\.com\/.+/i.test(url || '');
  }

  /** POST mentah ke Apps Script. Content-Type text/plain menghindari preflight CORS. */
  /**
   * POST ke Apps Script dengan batas waktu. Tanpa batas waktu, jaringan
   * yang macet membuat splash berhenti di tempat tanpa pesan.
   */
  function rawPost(url, body, timeoutMs) {
    var batas = timeoutMs || 120000;
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = null;
    var waktuHabis = new Promise(function (resolve, reject) {
      timer = setTimeout(function () {
        if (ctrl) ctrl.abort();
        reject(new Error('Server sekolah tidak merespons dalam ' + Math.round(batas / 1000) + ' detik. Periksa internet, lalu coba lagi.'));
      }, batas);
    });
    var permintaan = fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body),
      redirect: 'follow',
      cache: 'no-store',
      signal: ctrl ? ctrl.signal : undefined
    });
    return Promise.race([permintaan, waktuHabis]).then(function (res) {
      clearTimeout(timer);
      return res;
    }, function (err) {
      clearTimeout(timer);
      if (err && err.name === 'AbortError') throw new Error('Server sekolah tidak merespons. Periksa internet, lalu coba lagi.');
      if (err && /Failed to fetch|NetworkError|Load failed/i.test(String(err.message))) {
        throw new Error('Tidak dapat menghubungi server sekolah. Periksa internet atau izin akses Web App.');
      }
      throw err;
    }).then(function (res) {
      if (!res.ok) throw new Error('Server mengembalikan status ' + res.status + '.');
      return res.text();
    }).then(function (text) {
      try {
        return JSON.parse(text);
      } catch (e) {
        throw new Error('Respons server tidak valid. Pastikan Web App URL benar dan akses "Anyone".');
      }
    });
  }

  /** Token sesi: sw1.<acak>.<exp detik>. Dianggap habis 1 menit sebelum waktunya. */
  function tokenValid(token) {
    if (!token || token.indexOf(SESI_PREFIX) !== 0) return false;
    var exp = Number(token.split('.')[2]) || 0;
    return (exp * 1000 - Date.now()) > 60000;
  }

  /** Menyimpan token sesi. Hanya di sessionStorage, hilang saat tab ditutup. */
  function setToken(token, mode) {
    State.idToken = token || '';
    State.authMode = mode || '';
    if (token) {
      sessionStorage.setItem(SS_ID_TOKEN, token);
      sessionStorage.setItem(SS_AUTH_MODE, State.authMode);
    } else {
      sessionStorage.removeItem(SS_ID_TOKEN);
      sessionStorage.removeItem(SS_AUTH_MODE);
    }
  }

  function ApiError(code, message) {
    var e = new Error(message);
    e.code = code;
    return e;
  }

  /**
   * Memanggil aksi backend. Bila sesi berakhir, tampilkan login ulang,
   * lalu ulangi permintaan sekali.
   */
  function api(action, payload, options) {
    options = options || {};
    var url = getWebAppUrl();
    if (!url) return Promise.reject(ApiError('CONFIG', 'Web App URL belum diatur.'));

    var ensureToken = tokenValid(State.idToken) ? Promise.resolve() : requestRelogin();
    return ensureToken.then(function () {
      var body = { action: action, idToken: State.idToken, payload: payload || {} };
      // Peran aktif membatasi akses di server. "me" selalu tanpa peran agar daftar peran lengkap.
      if (action !== 'me' && State.peranAktif) body.peran = State.peranAktif;
      return rawPost(url, body);
    }).then(function (res) {
      if (res && res.ok) return res.data;
      var err = res && res.error ? res.error : { code: 'SERVER', message: 'Terjadi kesalahan.' };
      if (err.code === 'AUTH' && !options.retried) {
        State.idToken = '';
        sessionStorage.removeItem(SS_ID_TOKEN);
        return requestRelogin().then(function () {
          return api(action, payload, { retried: true });
        });
      }
      throw ApiError(err.code, err.message);
    });
  }

  /** Versi api() yang menampilkan pesan galat sebagai toast. */
  function apiSafe(action, payload, loadingText) {
    globalLoading(true, loadingText || 'Memuat...');
    return api(action, payload).then(function (data) {
      globalLoading(false);
      return data;
    }, function (err) {
      globalLoading(false);
      toast(err.message || 'Terjadi kesalahan.', 'error');
      throw err;
    });
  }

  function fetchBranding(url) {
    return rawPost(url, { action: 'branding' }, 30000).then(function (res) {
      if (!res || !res.ok) throw new Error(res && res.error ? res.error.message : 'Branding gagal dimuat.');
      return res.data;
    });
  }

  /* -------------------------------------------------------------------
   * 7. LOGIN EMAIL + SANDI DAN SESI
   * ----------------------------------------------------------------- */

  function handleLoginFailure(err) {
    setToken('', '');
    State.user = null;
    State.peranAktif = '';
    showLoginScreen();
    showError('login-error', err.message || 'Login gagal.');
  }

  /** Menampilkan modal login ulang. Promise selesai setelah login berhasil. */
  function requestRelogin() {
    return new Promise(function (resolve, reject) {
      if (!State.user) {
        reject(ApiError('AUTH', 'Silakan login terlebih dahulu.'));
        return;
      }
      State.reloginWaiters.push({ resolve: resolve, reject: reject });
      if (State.reloginWaiters.length > 1) return;
      clearError('session-relogin-sandi-error');
      setValue('session-relogin-sandi-password', '');
      setValue('session-relogin-sandi-username', State.user.email);
      openModal('modal-session-expired');
      var pw = byId('session-relogin-sandi-password');
      if (pw) pw.focus();
    });
  }

  /* -------------------------------------------------------------------
   * 7A. LOGIN, LUPA SANDI, GANTI SANDI, DAN PILIH PERAN
   *     Satu-satunya cara masuk sejak v1.4.
 *     Sandi hanya dikirim ke server lewat HTTPS dan tidak disimpan
   *     di browser. Yang disimpan hanya token sesi di sessionStorage.
   * ----------------------------------------------------------------- */

  function authLogin(email, sandi) {
    var url = getWebAppUrl();
    if (!url) return Promise.reject(ApiError('CONFIG', 'Aplikasi belum tersambung ke server sekolah. Hubungi admin.'));
    return rawPost(url, { action: 'auth.login', payload: { email: email, sandi: sandi } }, 45000).then(function (res) {
      if (res && res.ok) return res.data;
      var err = res && res.error ? res.error : { code: 'SERVER', message: 'Login gagal.' };
      throw ApiError(err.code, err.message);
    });
  }

  function submitLoginSandi(e) {
    e.preventDefault();
    clearError('login-sandi-error');
    clearError('login-error');
    var email = getValue('login-sandi-email').toLowerCase();
    var pwEl = byId('login-sandi-password');
    var sandi = pwEl ? pwEl.value : '';
    if (!email || !sandi) {
      showError('login-sandi-error', 'Isi email dan sandi.');
      return;
    }
    setBusy('login-sandi-submit-button', true, 'Memeriksa...');
    authLogin(email, sandi).then(function (data) {
      setBusy('login-sandi-submit-button', false);
      if (pwEl) pwEl.value = '';
      setToken(data.token, 'SANDI');
      loginLoading(true);
      return startSession().catch(function (err) {
        loginLoading(false);
        handleLoginFailure(err);
      });
    }, function (err) {
      setBusy('login-sandi-submit-button', false);
      var pesan = err.message || 'Login gagal.';
      if (err.code === 'AUTH_LOGIN') pesan += ' Lupa sandi? Klik "Lupa sandi?" untuk mengajukan ke admin.';
      showError('login-sandi-error', pesan);
    });
  }

  /** Login ulang akun cadangan dari modal sesi berakhir. */
  function submitReloginSandi(e) {
    e.preventDefault();
    clearError('session-relogin-sandi-error');
    var pwEl = byId('session-relogin-sandi-password');
    var sandi = pwEl ? pwEl.value : '';
    if (!sandi || !State.user) {
      showError('session-relogin-sandi-error', 'Isi sandi Anda.');
      return;
    }
    setBusy('session-relogin-sandi-submit-button', true, 'Memeriksa...');
    authLogin(State.user.email, sandi).then(function (data) {
      setBusy('session-relogin-sandi-submit-button', false);
      if (pwEl) pwEl.value = '';
      setToken(data.token, 'SANDI');
      closeModal('modal-session-expired');
      var waiters = State.reloginWaiters;
      State.reloginWaiters = [];
      waiters.forEach(function (w) { w.resolve(); });
    }, function (err) {
      setBusy('session-relogin-sandi-submit-button', false);
      showError('session-relogin-sandi-error', err.message || 'Login gagal.');
    });
  }

  /**
   * Modal ganti sandi. wajib = true untuk sandi sementara dari admin:
   * modal tidak bisa ditutup, hanya disimpan atau keluar.
   * Promise selesai setelah sandi berhasil diganti.
   */
  function openGantiSandi(wajib) {
    var form = byId('ganti-sandi-form');
    if (form) form.reset();
    clearError('ganti-sandi-error');
    setGantiSandiVisible(false);
    State.gantiSandi.wajib = !!wajib;
    var modal = byId('modal-ganti-sandi');
    if (modal) modal.setAttribute('data-locked', wajib ? 'true' : 'false');
    toggle('ganti-sandi-wajib-info', !!wajib);
    toggle('ganti-sandi-logout-button', !!wajib);
    toggle('ganti-sandi-cancel-button', !wajib);
    toggle('modal-ganti-sandi-close-button', !wajib);
    setValue('ganti-sandi-username', State.user ? State.user.email : '');
    openModal('modal-ganti-sandi');
    var lama = byId('ganti-sandi-lama');
    if (lama) lama.focus();
    return new Promise(function (resolve) {
      State.gantiSandi.resolver = resolve;
    });
  }

  function setGantiSandiVisible(visible) {
    ['ganti-sandi-lama', 'ganti-sandi-baru', 'ganti-sandi-ulang'].forEach(function (id) {
      var el = byId(id);
      if (el) el.type = visible ? 'text' : 'password';
    });
    var cb = byId('ganti-sandi-show');
    if (cb) cb.checked = !!visible;
  }

  function submitGantiSandi(e) {
    e.preventDefault();
    clearError('ganti-sandi-error');
    var lama = byId('ganti-sandi-lama').value;
    var baru = byId('ganti-sandi-baru').value;
    var ulang = byId('ganti-sandi-ulang').value;
    if (!lama || !baru || !ulang) {
      showError('ganti-sandi-error', 'Isi semua kolom sandi.');
      return;
    }
    if (baru.length < 8) {
      showError('ganti-sandi-error', 'Sandi baru minimal 8 karakter.');
      return;
    }
    if (baru !== ulang) {
      showError('ganti-sandi-error', 'Ulangan sandi baru tidak sama.');
      return;
    }
    if (baru === lama) {
      showError('ganti-sandi-error', 'Sandi baru harus berbeda dari sandi lama.');
      return;
    }
    setBusy('ganti-sandi-save-button', true, 'Menyimpan...');
    api('auth.gantiSandi', { lama: lama, baru: baru }).then(function (data) {
      setBusy('ganti-sandi-save-button', false);
      setToken(data.token, 'SANDI');
      if (State.user) State.user.wajibGantiSandi = false;
      var modal = byId('modal-ganti-sandi');
      if (modal) modal.setAttribute('data-locked', 'false');
      var form = byId('ganti-sandi-form');
      if (form) form.reset();
      closeModal('modal-ganti-sandi');
      toast('Sandi berhasil diganti.', 'success');
      var r = State.gantiSandi.resolver;
      State.gantiSandi.resolver = null;
      State.gantiSandi.wajib = false;
      if (r) r(true);
    }, function (err) {
      setBusy('ganti-sandi-save-button', false);
      showError('ganti-sandi-error', err.message || 'Sandi gagal diganti.');
    });
  }

  function openLupaSandi() {
    var form = byId('lupa-sandi-form');
    if (form) form.reset();
    clearError('lupa-sandi-error');
    hide('lupa-sandi-sukses');
    show('lupa-sandi-save-button');
    setText('lupa-sandi-cancel-button', 'Batal');
    setValue('lupa-sandi-email', getValue('login-sandi-email'));
    openModal('modal-lupa-sandi');
    var el = byId('lupa-sandi-email');
    if (el) el.focus();
  }

  /* --- v1.11: pendaftaran akun mandiri dari laman login --- */
  function openDaftarAkun() {
    var form = byId('daftar-akun-form');
    if (form) form.reset();
    clearError('daftar-akun-error');
    hide('daftar-akun-sukses');
    show('daftar-akun-save-button');
    setText('daftar-akun-cancel-button', 'Batal');
    setValue('daftar-akun-email', getValue('login-sandi-email'));
    aturTampilSandiDaftar();
    openModal('modal-daftar-akun');
    var el = byId('daftar-akun-nama');
    if (el) el.focus();
  }

  function aturTampilSandiDaftar() {
    var tampil = !!(byId('daftar-akun-show') && byId('daftar-akun-show').checked);
    ['daftar-akun-sandi', 'daftar-akun-konfirmasi'].forEach(function (id) {
      var el = byId(id);
      if (el) el.type = tampil ? 'text' : 'password';
    });
  }

  function submitDaftarAkun(e) {
    e.preventDefault();
    clearError('daftar-akun-error');
    var nama = getValue('daftar-akun-nama');
    var email = getValue('daftar-akun-email').toLowerCase();
    var sandi = String((byId('daftar-akun-sandi') || {}).value || '');
    var konfirmasi = String((byId('daftar-akun-konfirmasi') || {}).value || '');
    var peran = Array.prototype.filter.call(document.querySelectorAll('[data-daftar-peran]'), function (el) { return el.checked; })
      .map(function (el) { return el.value; });
    if (!nama) {
      showError('daftar-akun-error', 'Isi nama lengkap.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showError('daftar-akun-error', 'Isi email yang valid.');
      return;
    }
    if (sandi.length < 8) {
      showError('daftar-akun-error', 'Sandi minimal 8 karakter.');
      return;
    }
    if (sandi !== konfirmasi) {
      showError('daftar-akun-error', 'Ulangi sandi belum sama.');
      return;
    }
    var url = getWebAppUrl();
    if (!url) {
      showError('daftar-akun-error', 'Aplikasi belum tersambung ke server sekolah. Hubungi admin.');
      return;
    }
    setBusy('daftar-akun-save-button', true, 'Mengirim...');
    rawPost(url, { action: 'auth.daftar', payload: {
      nama: nama, email: email, nip: getValue('daftar-akun-nip'), peran: peran,
      sandi: sandi, konfirmasi: konfirmasi, catatan: getValue('daftar-akun-catatan')
    } }, 45000).then(function (res) {
      setBusy('daftar-akun-save-button', false);
      if (!res || !res.ok) {
        showError('daftar-akun-error', res && res.error ? res.error.message : 'Pendaftaran gagal dikirim.');
        return;
      }
      ['daftar-akun-sandi', 'daftar-akun-konfirmasi'].forEach(function (id) { setValue(id, ''); });
      var info = byId('daftar-akun-sukses');
      if (info) info.textContent = res.data.pesan;
      show('daftar-akun-sukses');
      hide('daftar-akun-save-button');
      setText('daftar-akun-cancel-button', 'Tutup');
      setValue('login-sandi-email', email);
    }, function (err) {
      setBusy('daftar-akun-save-button', false);
      showError('daftar-akun-error', err.message || 'Pendaftaran gagal dikirim.');
    });
  }

  function submitLupaSandi(e) {
    e.preventDefault();
    clearError('lupa-sandi-error');
    var email = getValue('lupa-sandi-email').toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showError('lupa-sandi-error', 'Isi email yang valid.');
      return;
    }
    var url = getWebAppUrl();
    if (!url) {
      showError('lupa-sandi-error', 'Aplikasi belum tersambung ke server sekolah. Hubungi admin.');
      return;
    }
    setBusy('lupa-sandi-save-button', true, 'Mengirim...');
    rawPost(url, { action: 'auth.lupaSandi', payload: { email: email, catatan: getValue('lupa-sandi-catatan') } }, 45000).then(function (res) {
      setBusy('lupa-sandi-save-button', false);
      if (!res || !res.ok) {
        showError('lupa-sandi-error', res && res.error ? res.error.message : 'Pengajuan gagal dikirim.');
        return;
      }
      var info = byId('lupa-sandi-sukses');
      if (info) info.textContent = res.data.pesan;
      show('lupa-sandi-sukses');
      hide('lupa-sandi-save-button');
      setText('lupa-sandi-cancel-button', 'Tutup');
    }, function (err) {
      setBusy('lupa-sandi-save-button', false);
      showError('lupa-sandi-error', err.message || 'Pengajuan gagal dikirim.');
    });
  }

  /**
   * Peran aktif. Guru berperan ganda memilih satu bagian. Pilihan
   * dibatasi pada peran yang diberikan admin (State.user.semuaPeran).
   */
  function semuaPeran() {
    return (State.user && (State.user.semuaPeran || State.user.roles)) || [];
  }

  function terapkanPeran(peran) {
    State.peranAktif = peran;
    sessionStorage.setItem(SS_PERAN, peran);
    if (State.user) State.user.roles = [peran];
  }

  /** Memastikan ada peran aktif. Membuka modal pilih peran bila perlu. */
  function pastikanPeran() {
    var daftar = semuaPeran();
    if (!daftar.length) return Promise.reject(ApiError('FORBIDDEN', 'Akun Anda belum memiliki peran. Hubungi admin.'));
    var tersimpan = sessionStorage.getItem(SS_PERAN) || '';
    if (daftar.length === 1) {
      terapkanPeran(daftar[0]);
      return Promise.resolve(daftar[0]);
    }
    if (tersimpan && daftar.indexOf(tersimpan) !== -1) {
      terapkanPeran(tersimpan);
      return Promise.resolve(tersimpan);
    }
    // Admin yang hanya tercatat sebagai SUPER_ADMIN langsung masuk sebagai admin.
    // Peran lain tetap bisa dibuka lewat ikon di samping label peran.
    var tercatat = (State.user && State.user.peranTercatat) || [];
    if (tercatat.length === 1 && daftar.indexOf(tercatat[0]) !== -1) {
      terapkanPeran(tercatat[0]);
      return Promise.resolve(tercatat[0]);
    }
    return bukaPilihPeran();
  }

  function bukaPilihPeran() {
    var daftar = semuaPeran();
    var list = byId('pilih-peran-list');
    if (list) {
      list.innerHTML = daftar.map(function (r) {
        return '<button type="button" class="btn-secondary w-full justify-start text-left" data-peran="' + escapeHtml(r) + '">' +
          escapeHtml(ROLE_LABEL[r] || r) + '</button>';
      }).join('');
    }
    var modal = byId('modal-pilih-peran');
    if (modal) modal.setAttribute('data-locked', 'true');
    hideSplash();
    hide('app-shell');
    show('login-screen', 'flex');
    loginLoading(false);
    openModal('modal-pilih-peran');
    return new Promise(function (resolve) { State.peranResolver = resolve; });
  }

  function onPilihPeranClick(e) {
    var btn = e.target.closest('[data-peran]');
    if (!btn) return;
    var peran = btn.getAttribute('data-peran');
    if (semuaPeran().indexOf(peran) === -1) return;
    terapkanPeran(peran);
    var modal = byId('modal-pilih-peran');
    if (modal) modal.setAttribute('data-locked', 'false');
    closeModal('modal-pilih-peran');
    loginLoading(true);
    var r = State.peranResolver;
    State.peranResolver = null;
    if (r) r(peran);
  }

  /** Berpindah peran dari menu samping. Data dimuat ulang sesuai peran baru. */
  function gantiPeran(peran) {
    if (!State.user || peran === State.peranAktif) return;
    if (semuaPeran().indexOf(peran) === -1) return;
    terapkanPeran(peran);
    closeDrawer();
    document.querySelectorAll('.modal').forEach(function (m) { if (!m.classList.contains('hidden')) closeModal(m.id); });
    State.muridMap = {};
    State.muridMapLoaded = false;
    location.hash = '';
    globalLoading(true, 'Membuka peran ' + (ROLE_LABEL[peran] || peran) + '...');
    loadSessionData().then(function () {
      globalLoading(false);
      toast('Anda masuk sebagai ' + (ROLE_LABEL[peran] || peran) + '.', 'success');
    }, function (err) {
      globalLoading(false);
      toast(err.message || 'Gagal berpindah peran.', 'error');
    });
  }

  /** Ikon pindah peran tampil di samping label peran bila akun punya lebih dari satu peran. */
  function renderPeranSelect() {
    var daftar = semuaPeran();
    var ganda = daftar.length > 1;
    ['sidebar', 'mobile'].forEach(function (pfx) {
      var list = byId(pfx + '-peran-list');
      if (list) {
        list.innerHTML = daftar.map(function (r) {
          var aktif = r === State.peranAktif;
          return '<button type="button" role="menuitemradio" aria-checked="' + aktif + '" data-peran="' + escapeHtml(r) + '" ' +
            'class="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm ' +
            (aktif ? 'bg-brand-50 font-medium text-brand-700' : 'text-slate-700 hover:bg-slate-100') + '">' +
            '<span>' + escapeHtml(ROLE_LABEL[r] || r) + '</span>' + (aktif ? '<span aria-hidden="true">&#10003;</span>' : '') + '</button>';
        }).join('');
      }
      var btn = byId(pfx + '-peran-button');
      if (btn) {
        btn.disabled = !ganda;
        btn.title = ganda ? 'Klik untuk pindah peran' : '';
        btn.classList.toggle('hover:text-brand-700', ganda);
      }
      toggle(pfx + '-peran-icon', ganda);
    });
    tutupMenuPeran();
  }

  function tutupMenuPeran() {
    ['sidebar', 'mobile'].forEach(function (pfx) {
      hide(pfx + '-peran-menu');
      var btn = byId(pfx + '-peran-button');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    });
  }

  function bukaTutupMenuPeran(pfx) {
    var menu = byId(pfx + '-peran-menu');
    if (!menu || semuaPeran().length < 2) return;
    var buka = menu.classList.contains('hidden');
    tutupMenuPeran();
    if (buka) {
      show(menu);
      byId(pfx + '-peran-button').setAttribute('aria-expanded', 'true');
    }
  }

  function onMenuPeranClick(e) {
    var btn = e.target.closest('[data-peran]');
    if (!btn) return;
    tutupMenuPeran();
    gantiPeran(btn.getAttribute('data-peran'));
  }

  /* Pengajuan lupa sandi (SUPER_ADMIN) */
  function loadPengajuanSandi() {
    if (!hasRole('SUPER_ADMIN')) return Promise.resolve();
    return api('admin.sandi.list', {}).then(function (res) {
      State.pengaturan.pengajuan = res.menunggu || [];
      renderPengajuanSandi();
    }).catch(function (err) {
      toast(err.message || 'Pengajuan sandi gagal dimuat.', 'error');
    });
  }

  function renderPengajuanSandi() {
    var list = State.pengaturan.pengajuan || [];
    toggle('pengajuan-sandi-panel', list.length > 0);
    setText('pengajuan-sandi-count', String(list.length));
    var tbody = byId('pengajuan-sandi-table-body');
    if (!tbody) return;
    tbody.innerHTML = list.map(function (r) {
      return '<tr>' +
        '<td class="px-3 py-2 font-medium text-slate-800">' + escapeHtml(r.nama) + '</td>' +
        '<td class="px-3 py-2">' + escapeHtml(r.email) + '</td>' +
        '<td class="px-3 py-2">' + escapeHtml(r.catatan || '-') + '</td>' +
        '<td class="whitespace-nowrap px-3 py-2">' + escapeHtml(formatWaktu(r.diajukanPada)) + '</td>' +
        '<td class="whitespace-nowrap px-3 py-2 text-right">' +
          '<button type="button" class="btn-primary btn-sm" data-action="pengajuan-reset" data-id="' + escapeHtml(r.email) + '">Beri Sandi</button> ' +
          '<button type="button" class="btn-secondary btn-sm" data-action="pengajuan-tolak" data-id="' + escapeHtml(r.id) + '">Tolak</button>' +
        '</td></tr>';
    }).join('');
  }

  function openResetSandi(email) {
    var form = byId('reset-sandi-form');
    if (form) form.reset();
    clearError('reset-sandi-error');
    var u = (State.pengaturan.users || []).filter(function (x) { return x.email === email; })[0];
    setValue('reset-sandi-email', email);
    setText('reset-sandi-untuk', 'Untuk: ' + (u ? u.nama + ' (' + email + ')' : email));
    setValue('reset-sandi-nilai', buatSandiAcak());
    openModal('modal-reset-sandi');
  }

  function submitResetSandi(e) {
    e.preventDefault();
    clearError('reset-sandi-error');
    var sandi = String((byId('reset-sandi-nilai') || {}).value || '');
    if (sandi.length < 8) {
      showError('reset-sandi-error', 'Sandi sementara minimal 8 karakter.');
      return;
    }
    setBusy('reset-sandi-save-button', true, 'Menyimpan...');
    api('admin.sandi.reset', { email: getValue('reset-sandi-email'), sandiBaru: sandi }).then(function () {
      setBusy('reset-sandi-save-button', false);
      closeModal('modal-reset-sandi');
      toast('Sandi sementara tersimpan. Serahkan ke guru secara langsung.', 'success');
      loadPengguna();
    }, function (err) {
      setBusy('reset-sandi-save-button', false);
      showError('reset-sandi-error', err.message);
    });
  }

  function tolakPengajuanSandi(id) {
    confirmDialog('Tolak Pengajuan', 'Tolak pengajuan ini? Guru perlu mengajukan ulang bila masih lupa sandi.', 'Tolak').then(function (ya) {
      if (!ya) return;
      apiSafe('admin.sandi.tolak', { id: id }, 'Menyimpan...').then(function () {
        toast('Pengajuan ditolak.', 'success');
        loadPengajuanSandi();
      }).catch(function () {});
    });
  }

  /* --- v1.11: pengajuan aktivasi akun (SUPER_ADMIN) --- */
  var LABEL_PERAN_AKUN = {
    GURU_WALI: 'Guru Wali', WALI_KELAS: 'Wali Kelas', GURU_BK: 'Guru BK', GURU_MAPEL: 'Guru Mapel',
    KEPALA_SEKOLAH: 'Kepala Sekolah', WAKAKUR: 'Wakakur', SUPER_ADMIN: 'Super Admin'
  };

  function labelPeranAkun(list) {
    var arr = (list || []).map(function (r) { return LABEL_PERAN_AKUN[r] || r; });
    return arr.length ? arr.join(', ') : '-';
  }

  function loadPengajuanAkun() {
    if (!hasRole('SUPER_ADMIN')) return Promise.resolve();
    return api('admin.akun.list', {}).then(function (res) {
      State.pengaturan.pengajuanAkun = res.menunggu || [];
      State.pengajuanAkunMenunggu = State.pengaturan.pengajuanAkun.length;
      renderPengajuanAkun();
    }).catch(function (err) {
      toast(err.message || 'Pengajuan akun gagal dimuat.', 'error');
    });
  }

  function renderPengajuanAkun() {
    var list = State.pengaturan.pengajuanAkun || [];
    toggle('pengajuan-akun-panel', list.length > 0);
    setText('pengajuan-akun-count', String(list.length));
    var tbody = byId('pengajuan-akun-table-body');
    if (!tbody) return;
    tbody.innerHTML = list.map(function (r) {
      return '<tr>' +
        '<td class="px-3 py-2 font-medium text-slate-800">' + escapeHtml(r.nama) + '</td>' +
        '<td class="px-3 py-2">' + escapeHtml(r.email) + '</td>' +
        '<td class="px-3 py-2">' + escapeHtml(r.nip || '-') + '</td>' +
        '<td class="px-3 py-2">' + escapeHtml(labelPeranAkun(r.peranDiminta)) + '</td>' +
        '<td class="px-3 py-2">' + escapeHtml(r.catatan || '-') + '</td>' +
        '<td class="whitespace-nowrap px-3 py-2">' + escapeHtml(formatWaktu(r.diajukanPada)) + '</td>' +
        '<td class="whitespace-nowrap px-3 py-2 text-right">' +
          '<button type="button" class="btn-success btn-sm" data-action="akun-aktifkan" data-id="' + escapeHtml(r.id) + '">Aktifkan</button> ' +
          '<button type="button" class="btn-secondary btn-sm" data-action="akun-tolak" data-id="' + escapeHtml(r.id) + '">Tolak</button>' +
        '</td></tr>';
    }).join('');
  }

  function cariPengajuanAkun(id) {
    return (State.pengaturan.pengajuanAkun || []).filter(function (x) { return x.id === id; })[0] || null;
  }

  function openAktivasiAkun(id) {
    var r = cariPengajuanAkun(id);
    if (!r) {
      toast('Pengajuan tidak ditemukan. Muat ulang daftar.', 'error');
      return;
    }
    var form = byId('aktivasi-akun-form');
    if (form) form.reset();
    clearError('aktivasi-akun-error');
    setValue('aktivasi-akun-id', r.id);
    setText('aktivasi-akun-email', r.email);
    setValue('aktivasi-akun-nama', r.nama);
    setValue('aktivasi-akun-nip', r.nip || '');
    var diminta = r.peranDiminta || [];
    document.querySelectorAll('[data-aktivasi-peran]').forEach(function (el) {
      el.checked = diminta.indexOf(el.value) !== -1;
    });
    setText('aktivasi-akun-diajukan', 'Peran yang diajukan: ' + labelPeranAkun(diminta) + '. Diajukan ' + formatWaktu(r.diajukanPada) + '.');
    openModal('modal-aktivasi-akun');
  }

  function submitAktivasiAkun(e) {
    e.preventDefault();
    clearError('aktivasi-akun-error');
    var roles = Array.prototype.filter.call(document.querySelectorAll('[data-aktivasi-peran]'), function (el) { return el.checked; })
      .map(function (el) { return el.value; });
    var nama = getValue('aktivasi-akun-nama');
    if (!nama) {
      showError('aktivasi-akun-error', 'Nama wajib diisi.');
      return;
    }
    if (!roles.length) {
      showError('aktivasi-akun-error', 'Pilih minimal satu peran.');
      return;
    }
    setBusy('aktivasi-akun-save-button', true, 'Mengaktifkan...');
    api('admin.akun.aktifkan', { id: getValue('aktivasi-akun-id'), roles: roles, nama: nama, nip: getValue('aktivasi-akun-nip') }).then(function () {
      setBusy('aktivasi-akun-save-button', false);
      closeModal('modal-aktivasi-akun');
      toast('Akun diaktifkan. Guru dapat masuk dengan sandi yang ia buat.', 'success');
      loadPengguna();
      return refreshMaster().catch(function () {});
    }, function (err) {
      setBusy('aktivasi-akun-save-button', false);
      showError('aktivasi-akun-error', err.message);
    });
  }

  function openTolakAkun(id) {
    var r = cariPengajuanAkun(id);
    if (!r) {
      toast('Pengajuan tidak ditemukan. Muat ulang daftar.', 'error');
      return;
    }
    var form = byId('tolak-akun-form');
    if (form) form.reset();
    clearError('tolak-akun-error');
    setValue('tolak-akun-id', r.id);
    setText('tolak-akun-untuk', 'Pengajuan dari ' + r.nama + ' (' + r.email + ').');
    openModal('modal-tolak-akun');
  }

  function submitTolakAkun(e) {
    e.preventDefault();
    clearError('tolak-akun-error');
    setBusy('tolak-akun-save-button', true, 'Menyimpan...');
    api('admin.akun.tolak', { id: getValue('tolak-akun-id'), alasan: getValue('tolak-akun-alasan') }).then(function () {
      setBusy('tolak-akun-save-button', false);
      closeModal('modal-tolak-akun');
      toast('Pengajuan akun ditolak.', 'success');
      loadPengajuanAkun();
    }, function (err) {
      setBusy('tolak-akun-save-button', false);
      showError('tolak-akun-error', err.message);
    });
  }

  function bukaPengajuanAkun() {
    showPage('pengaturan');
    activateTabById('pengaturan-tab-pengguna');
  }

  /** Sandi sementara acak untuk admin. Tanpa huruf mirip (0/O, 1/l/I). */
  function buatSandiAcak() {
    var huruf = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    var n = 10;
    var acak = new Uint32Array(n);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(acak);
    } else {
      for (var j = 0; j < n; j++) acak[j] = Math.floor(Math.random() * 4294967296);
    }
    var out = '';
    for (var i = 0; i < n; i++) out += huruf.charAt(acak[i] % huruf.length);
    return out;
  }

  function showLoginScreen() {
    hide('app-shell');
    show('login-screen', 'flex');
    loginLoading(false);
    var url = getWebAppUrl();
    var settings = byId('login-settings');
    if (settings) settings.style.display = connectionSettingsAllowed() ? '' : 'none';
    setValue('login-webapp-url-input', url);
    toggle('login-webapp-missing', !url && connectionSettingsAllowed());
    setValue('login-sandi-password', '');
    clearError('login-sandi-error');
    if (!url && connectionSettingsAllowed()) openLoginSettings(true);
  }

  function openLoginSettings(open) {
    var panel = byId('login-settings-panel');
    var toggleBtn = byId('login-settings-toggle');
    var icon = byId('login-settings-toggle-icon');
    var isOpen = open === undefined ? panel.classList.contains('hidden') : open;
    toggle(panel, isOpen);
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    if (icon) icon.style.transform = isOpen ? 'rotate(180deg)' : '';
  }

  function logout() {
    // Akun cadangan: cabut token di server. Tidak ditunggu agar keluar terasa cepat.
    var url = getWebAppUrl();
    if (url && State.idToken) {
      rawPost(url, { action: 'auth.logout', idToken: State.idToken, payload: {} }).catch(function () {});
    }
    var reset = function () {
      setToken('', '');
      State.user = null;
      State.peranAktif = '';
      sessionStorage.removeItem(SS_PERAN);
      State.peranResolver = null;
      var pp = byId('modal-pilih-peran');
      if (pp) pp.setAttribute('data-locked', 'false');
      State.gantiSandi.resolver = null;
      State.gantiSandi.wajib = false;
      var gs = byId('modal-ganti-sandi');
      if (gs) gs.setAttribute('data-locked', 'false');
      document.querySelectorAll('.modal').forEach(function (m) { hide(m); });
      document.body.classList.remove('overflow-hidden');
      State.reloginWaiters.forEach(function (w) { w.reject(ApiError('AUTH', 'Anda telah keluar.')); });
      State.reloginWaiters = [];
      // v1.6: data tugas pengguna sebelumnya tidak boleh terbawa ke akun berikutnya.
      State.tugas = { hari: null, centang: {}, rekap: null, riwayat: [], tembusan: null, keterlaksanaan: null, belum: null, pilihRekap: {} };
      State.jurnalPt = null;
      State.muridKomunikasi = [];
      State.pengajuanAkunMenunggu = 0;
      State.pengaturan.pengajuanAkun = [];
      var pilihSemua = document.getElementById('tugas-rekap-pilih-semua');
      if (pilihSemua) { pilihSemua.checked = false; pilihSemua.indeterminate = false; }
      // v1.7: setiap kelompok tab kembali ke tab pertama agar akun berikutnya mulai dari awal.
      document.querySelectorAll('[role="tablist"][data-tab-group]').forEach(function (g) {
        var pertama = g.querySelector('[data-tab-target]');
        if (pertama) activateTab(pertama);
      });
      ['tugas-tanggal', 'tugas-rekap-dari', 'tugas-rekap-sampai', 'tugas-rekap-kategori', 'tugas-wk-dari', 'tugas-wk-sampai',
        'tugas-wk-kategori', 'tugas-kt-kategori', 'tugas-kt-dari', 'tugas-kt-sampai',
        'tugas-belum-kategori', 'tugas-belum-dari', 'tugas-belum-sampai',
        'jurnal-pt-status', 'jurnal-pt-kategori', 'jurnal-pt-dari', 'jurnal-pt-sampai'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.value = '';
      });
      var belumStatus = document.getElementById('tugas-belum-status');
      if (belumStatus) belumStatus.value = 'BELUM';
      ['tugas-cek-table-body', 'tugas-rekap-table-body', 'tugas-riwayat-table-body', 'tugas-wk-table-body',
        'tugas-belum-table-body', 'jurnal-pt-murid-body', 'jurnal-pt-hari-body', 'pengajuan-akun-table-body', 'komunikasi-table-body'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.innerHTML = '';
      });
      location.hash = '';
      showLoginScreen();
    };
    reset();
  }

  /* -------------------------------------------------------------------
   * 8. INISIALISASI APLIKASI
   * ----------------------------------------------------------------- */

  function boot() {
    hide('splash-retry-button');
    hide('splash-open-settings-button');
    var bar = byId('splash-progress-bar');
    if (bar) bar.classList.remove('bg-red-300');
    show('splash-screen');
    mulaiPesanSplash();

    State.webAppUrl = resolveWebAppUrl();
    var cached = readCachedBranding();
    if (cached) applyBranding(cached);

    if (!State.webAppUrl) {
      console.warn('SI-WALI: DEFAULT_WEBAPP_URL belum diisi. Admin dapat membuka ?koneksi=1.');
      splashStatus('Siap.', 100);
      setTimeout(function () { hideSplash(); showLoginScreen(); }, 500);
      return;
    }

    splashStatus('Menghubungkan ke server sekolah...', 25);
    fetchBranding(State.webAppUrl).then(function (branding) {
      State.branding = branding;
      applyBranding(branding);
      cacheBranding(branding);
      splashStatus('Memuat data portofolio Guru Wali...', 55);
      var saved = sessionStorage.getItem(SS_ID_TOKEN) || '';
      if (tokenValid(saved)) {
        setToken(saved, 'SANDI');
        splashStatus('Memuat data portofolio Guru Wali...', 75);
        return startSession().catch(function (err) {
          hideSplash();
          handleLoginFailure(err);
        });
      }
      splashStatus('Siap.', 100);
      hideSplash();
      showLoginScreen();
    }).catch(function (err) {
      splashError('Gagal terhubung: ' + err.message);
    });
  }

  /** Memuat profil pengguna, data master, lalu membuka aplikasi. */
  function startSession() {
    return api('me', {}).then(function (me) {
      State.user = me.user;
      State.tahunAjaran = me.tahunAjaran;
      State.pilihan = me.pilihan;
      if (me.branding) {
        State.branding = me.branding;
        applyBranding(me.branding);
        cacheBranding(me.branding);
      }
      State.user.semuaPeran = (me.user.semuaPeran || me.user.roles || []).slice();
      State.user.peranTercatat = (me.user.roles || []).slice();
      State.pengajuanSandiMenunggu = Number(me.pengajuanSandiMenunggu) || 0;
      State.pengajuanAkunMenunggu = Number(me.pengajuanAkunMenunggu) || 0;
      var langkah = Promise.resolve();
      if (me.user && me.user.wajibGantiSandi) {
        // Sandi sementara dari admin: wajib diganti sebelum data lain dimuat.
        langkah = langkah.then(function () {
          hideSplash();
          hide('app-shell');
          show('login-screen', 'flex');
          loginLoading(false);
          return openGantiSandi(true);
        }).then(function () { loginLoading(true); });
      }
      return langkah.then(pastikanPeran).then(loadSessionData).then(function () {
        if (State.pengajuanSandiMenunggu > 0 && semuaPeran().indexOf('SUPER_ADMIN') !== -1) {
          toast('Ada ' + State.pengajuanSandiMenunggu + ' pengajuan lupa sandi. Buka Pengaturan > Pengguna.', 'info');
        }
        if (State.pengajuanAkunMenunggu > 0 && semuaPeran().indexOf('SUPER_ADMIN') !== -1) {
          toast('Ada ' + State.pengajuanAkunMenunggu + ' pengajuan aktivasi akun. Buka Pengaturan > Pengguna.', 'info');
        }
      });
    });
  }

  function loadSessionData() {
    splashStatus('Memuat data master...', 85);
    return Promise.resolve().then(function () {
      return Promise.all([
        api('master.list', {}),
        api('murid.fields', {}).catch(function () { return null; }),
        hasRole('GURU_WALI') ? api('murid.list', { hanyaDampingan: true, status: 'AKTIF' }) : Promise.resolve([]),
        // v1.9.1: murid kelas perwalian untuk form kasus dan rujukan Wali Kelas.
        hasRole('WALI_KELAS') ? api('murid.list', { hanyaKelas: true, status: 'AKTIF' }).catch(function () { return []; }) : Promise.resolve([]),
        // v1.11: Guru BK mencatat komunikasi orang tua untuk murid yang dirujuk kepadanya.
        hasRole('GURU_BK') ? api('murid.list', { status: 'AKTIF' }).catch(function () { return []; }) : Promise.resolve([])
      ]);
    }).then(function (results) {
      State.master = results[0];
      State.pilihan = results[0].pilihan || State.pilihan;
      if (results[1] && results[1].profil) State.profilFields = results[1].profil;
      State.muridDampingan = results[2] || [];
      State.muridKelas = results[3] || [];
      State.muridKomunikasi = muridUntukKomunikasi(State.muridKelas, results[4] || []);
      rebuildMaps();
      enterApp();
    });
  }

  function rebuildMaps() {
    State.userMap = {};
    (State.master ? State.master.pengguna : []).forEach(function (u) { State.userMap[u.email] = u; });
    State.muridDampingan.forEach(function (m) { State.muridMap[m.id] = m; });
    State.muridKelas.forEach(function (m) { State.muridMap[m.id] = m; });
    State.muridKomunikasi.forEach(function (m) { State.muridMap[m.id] = m; });
  }

  /** v1.11: murid yang komunikasi orang tuanya boleh dicatat (kelas Wali Kelas + murid rujukan BK). */
  function muridUntukKomunikasi(kelas, bk) {
    var map = {};
    (kelas || []).concat(bk || []).forEach(function (m) { if (m && m.id) map[m.id] = m; });
    return Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { return a.nama.localeCompare(b.nama); });
  }

  function refreshMaster() {
    return api('master.list', {}).then(function (master) {
      State.master = master;
      State.pilihan = master.pilihan || State.pilihan;
      State.tahunAjaran = master.tahunAjaranAktif || State.tahunAjaran;
      rebuildMaps();
      populateStaticSelects();
      renderUserChrome();
      return master;
    });
  }

  function refreshDampingan() {
    if (!hasRole('GURU_WALI')) return Promise.resolve([]);
    return api('murid.list', { hanyaDampingan: true, status: 'AKTIF' }).then(function (list) {
      State.muridDampingan = list;
      list.forEach(function (m) { State.muridMap[m.id] = m; });
      populateDampinganSelects();
      return list;
    });
  }

  /** Memuat semua murid yang terlihat (untuk nama di tabel Kepala Sekolah dan admin). */
  function ensureMuridMap() {
    if (State.muridMapLoaded) return Promise.resolve(State.muridMap);
    return api('murid.list', { status: 'SEMUA' }).then(function (list) {
      list.forEach(function (m) { State.muridMap[m.id] = m; });
      State.muridMapLoaded = true;
      return State.muridMap;
    });
  }

  function enterApp() {
    hideSplash();
    hide('login-screen', 'flex');
    loginLoading(false);
    show('app-shell');
    applyRoleVisibility();
    renderUserChrome();
    populateStaticSelects();
    populateDampinganSelects();
    var hashPage = (location.hash || '').replace('#', '');
    var start = PAGE_TITLES[hashPage] && canOpenPage(hashPage) ? hashPage : 'dashboard';
    showPage(start);
  }

  /** Elemen data-role disembunyikan dengan style inline agar tidak bentrok dengan kelas hidden. */
  function applyRoleVisibility() {
    document.querySelectorAll('[data-role]').forEach(function (el) {
      var roles = el.getAttribute('data-role').split(',').map(function (s) { return s.trim(); });
      el.style.display = hasAnyRole(roles) ? '' : 'none';
    });
    terapkanLabelPeran();
  }

  /**
   * v1.12: label menu Koordinasi mengikuti peran aktif.
   * Guru Wali hanya berkoordinasi dengan Wali Kelas dan Guru Mapel (keputusan pengguna).
   * Komunikasi orang tua hanya untuk Wali Kelas, Guru BK, dan Kepala Sekolah.
   */
  function labelKoordinasi() {
    if (hasRole('WALI_KELAS')) return { judul: 'Koordinasi', sub: 'Koordinasi dengan Guru Wali dan komunikasi orang tua murid kelas Anda.' };
    if (hasRole('GURU_BK')) return { judul: 'Komunikasi Orang Tua', sub: 'Komunikasi orang tua murid yang dirujuk kepada Anda.' };
    if (hasRole('KEPALA_SEKOLAH')) return { judul: 'Komunikasi Orang Tua', sub: 'Catatan komunikasi orang tua dari Wali Kelas dan Guru BK.' };
    if (hasRole('GURU_MAPEL')) return { judul: 'Koordinasi', sub: 'Permintaan koordinasi dari Guru Wali.' };
    return { judul: 'Koordinasi Walas/Mapel', sub: 'Koordinasi dengan Wali Kelas dan Guru Mapel.' };
  }

  function judulHalaman(page) {
    if (page === 'koordinasi') return labelKoordinasi().judul;
    return PAGE_TITLES[page] || '';
  }

  function subjudulHalaman(page) {
    if (page === 'koordinasi') return labelKoordinasi().sub;
    return PAGE_SUBTITLES[page] || '';
  }

  function bolehLihatOrtu() {
    return hasAnyRole(['WALI_KELAS', 'GURU_BK', 'KEPALA_SEKOLAH']);
  }

  function terapkanLabelPeran() {
    var label = labelKoordinasi().judul;
    var navSpan = document.querySelector('#nav-koordinasi span');
    if (navSpan) navSpan.textContent = label;
    var navMobile = byId('mobile-nav-koordinasi');
    if (navMobile) navMobile.textContent = label;
    var tabMurid = byId('murid-detail-tab-komunikasi');
    if (tabMurid) tabMurid.textContent = bolehLihatOrtu() ? 'Koordinasi/Ortu' : 'Koordinasi';
    var kosong = byId('murid-detail-komunikasi-empty');
    if (kosong) kosong.textContent = bolehLihatOrtu() ? 'Belum ada koordinasi atau komunikasi orang tua.' : 'Belum ada koordinasi.';
  }

  function canOpenPage(page) {
    var nav = byId('nav-' + page);
    if (!nav) return false;
    var roles = nav.getAttribute('data-role');
    if (!roles) return true;
    return hasAnyRole(roles.split(','));
  }

  function renderUserChrome() {
    var u = State.user;
    if (!u) return;
    renderPeranSelect();
    setText('sidebar-user-nama', u.nama);
    setText('sidebar-user-roles', roleLabel(u.roles));
    setText('mobile-drawer-user-nama', u.nama);
    setText('mobile-drawer-user-roles', roleLabel(u.roles));
    fitSemuaNanti();
    var foto = byId('sidebar-user-foto');
    var initial = byId('sidebar-user-initial');
    if (u.foto && foto) {
      foto.src = u.foto;
      show(foto);
      hide(initial);
    } else if (initial) {
      initial.textContent = (u.nama || u.email || '?').charAt(0).toUpperCase();
      show(initial);
      if (foto) hide(foto);
    }
    var ta = State.tahunAjaran;
    var taText = ta ? ta.nama + ' · Semester ' + ta.semesterAktif : 'Belum ada tahun ajaran aktif';
    setText('sidebar-tahun-ajaran-value', taText);
    setText('mobile-drawer-tahun-ajaran', 'Tahun Ajaran: ' + taText);
  }

  /** Mengisi semua select yang sumbernya data master atau daftar pilihan Config. */
  function populateStaticSelects() {
    var m = State.master;
    var p = State.pilihan || {};
    if (!m) return;
    var rombel = m.rombel.slice().sort(function (a, b) { return a.nama.localeCompare(b.nama, 'id', { numeric: true }); });

    fillSelect('murid-filter-rombel', rombel, 'id', 'nama', { value: '', label: 'Semua kelas' });
    fillSelect('murid-form-rombelId', rombel, 'id', 'nama', { value: '', label: 'Pilih kelas' });
    var rombelDefaultLabel = hasRole('GURU_WALI') ? 'Murid dampingan saya' : 'Pilih kelas';
    fillSelect('pemantauan-filter-rombel', rombel, 'id', 'nama', { value: '', label: rombelDefaultLabel });
    fillSelect('laporan-filter-rombel', rombel, 'id', 'nama', { value: '', label: rombelDefaultLabel });
    fillSelect('penugasan-form-rombel', rombel, 'id', 'nama', { value: '', label: 'Pilih kelas' });
    fillSelect('pengampu-form-rombel', rombel, 'id', 'nama', { value: '', label: 'Pilih kelas' });

    var jenis = p.jenisKegiatan || [];
    fillSelect('jurnal-filter-jenis', jenis, null, null, { value: '', label: 'Semua jenis' });
    fillSelect('jurnal-form-jenis', jenis, null, null, { value: '', label: 'Pilih jenis' });
    fillSelect('komunikasi-form-media', p.mediaKomunikasi || [], null, null, { value: '', label: 'Pilih media' });
    fillSelect('kasus-form-kategori', p.kategoriKasus || [], null, null, { value: '', label: 'Pilih kategori' });

    var aspek = p.aspek || [];
    var aspekMasukan = aspek;
    if (hasRole('GURU_MAPEL') && !hasAnyRole(['WALI_KELAS', 'GURU_BK', 'GURU_WALI'])) aspekMasukan = aspek.slice(0, 1);
    fillSelect('masukan-form-aspek', aspekMasukan, null, null, null);

    var guruWali = m.pengguna.filter(function (u) { return String(u.roles).indexOf('GURU_WALI') !== -1; });
    fillSelect('jurnal-filter-guru-wali', guruWali, 'email', 'nama', { value: '', label: 'Pilih Guru Wali' });
    fillSelect('penugasan-form-guru-wali', guruWali, 'email', 'nama', { value: '', label: 'Pilih Guru Wali' });
    fillSelect('penugasan-alihkan-guru-baru', guruWali, 'email', 'nama', { value: '', label: 'Pilih Guru Wali' });
    var waliKelas = m.pengguna.filter(function (u) { return String(u.roles).indexOf('WALI_KELAS') !== -1; });
    fillSelect('rombel-form-wali-kelas', waliKelas, 'email', 'nama', { value: '', label: 'Belum ditetapkan' });
    var guruMapel = m.pengguna.filter(function (u) { return String(u.roles).indexOf('GURU_MAPEL') !== -1; });
    fillSelect('pengampu-form-guru', guruMapel, 'email', 'nama', { value: '', label: 'Pilih Guru Mapel' });
    fillSelect('pengampu-form-mapel', m.mapel, 'id', 'nama', { value: '', label: 'Pilih mata pelajaran' });

    ['jurnal-filter-semester', 'jurnal-form-semester', 'pemantauan-filter-semester', 'laporan-filter-semester'].forEach(function (id) {
      var el = byId(id);
      if (el && !el.dataset.userSet) el.value = semesterAktif();
    });

    // Legenda skala dan opsi nilai di formulir pemantauan
    var skala = p.skala || [];
    var legend = byId('pemantauan-legend-items');
    if (legend) {
      legend.innerHTML = skala.map(function (s) {
        return '<span class="badge bg-slate-100 text-slate-700">' + escapeHtml(s.nilai) + ' = ' + escapeHtml(s.label) + '</span>';
      }).join('');
    }
    for (var i = 1; i <= 4; i++) {
      fillSelect('pemantauan-form-aspek-' + i + '-nilai', skala, 'nilai', function (s) { return s.nilai + ' - ' + s.label; },
        { value: '', label: 'Belum dinilai' });
      setText('pemantauan-form-aspek-' + i + '-label', aspek[i - 1] || ('Aspek ' + i));
      setText('pemantauan-head-aspek-' + i, aspek[i - 1] || ('Aspek ' + i));
      var fs = byId('pemantauan-form-aspek-' + i);
      if (fs) {
        fs.dataset.aspek = aspek[i - 1] || '';
        toggle(fs, !!aspek[i - 1]);
      }
    }
  }

  /** Select yang berisi murid dampingan Guru Wali. */
  function populateDampinganSelects() {
    var list = State.muridDampingan.slice().sort(function (a, b) { return a.nama.localeCompare(b.nama); });
    var label = function (m) { return m.nama + ' (' + (m.rombelNama || '-') + ')'; };
    fillSelect('jurnal-filter-murid', list, 'id', label, { value: '', label: 'Semua murid' });
    fillSelect('koordinasi-form-murid', list, 'id', label, { value: '', label: 'Pilih murid dampingan' });
    // v1.11: komunikasi orang tua untuk murid kelas (Wali Kelas) atau murid rujukan (Guru BK).
    var komunikasi = (State.muridKomunikasi || []).slice();
    fillSelect('komunikasi-form-murid', komunikasi, 'id', label, { value: '', label: 'Pilih murid' });
    // v1.9.1: kasus dan rujukan BK dicatat Wali Kelas untuk murid kelasnya.
    var kelas = (State.muridKelas || []).slice().sort(function (a, b) { return a.nama.localeCompare(b.nama); });
    fillSelect('rujukan-form-murid', kelas, 'id', label, { value: '', label: 'Pilih murid' });
    fillSelect('kasus-form-murid', kelas, 'id', label, { value: '', label: 'Pilih murid' });
    if (hasAnyRole(['WALI_KELAS', 'GURU_BK'])) fillSelect('komunikasi-filter-murid', komunikasi, 'id', label, { value: '', label: 'Semua murid' });
  }

  /* -------------------------------------------------------------------
   * 9. NAVIGASI, TAB, DRAWER
   * ----------------------------------------------------------------- */

  function showPage(page) {
    if (!canOpenPage(page)) page = 'dashboard';
    State.currentPage = page;
    document.querySelectorAll('.app-page').forEach(function (sec) { hide(sec); });
    show('page-' + page);
    document.querySelectorAll('[data-nav-page]').forEach(function (btn) {
      btn.classList.toggle('nav-link-active', btn.getAttribute('data-nav-page') === page);
    });
    setText('page-title', judulHalaman(page));
    var sub = byId('page-subtitle');
    if (sub) sub.textContent = subjudulHalaman(page);
    if (location.hash !== '#' + page) history.replaceState(null, '', '#' + page);
    closeDrawer();
    window.scrollTo(0, 0);
    loadPage(page);
  }

  function loadPage(page) {
    var loaders = {
      dashboard: loadDashboard,
      murid: loadMurid,
      perwalian: loadPerwalian,
      tugas: loadTugas,
      jurnal: loadJurnal,
      pemantauan: loadPemantauan,
      kasus: loadKasus,
      rujukan: loadRujukan,
      koordinasi: loadKoordinasiPage,
      agenda: loadAgenda,
      laporan: loadLaporan,
      pengaturan: loadPengaturan
    };
    if (loaders[page]) loaders[page]();
  }

  function activateTab(button) {
    var groupEl = button.closest('[data-tab-group]');
    if (!groupEl) return;
    var group = groupEl.getAttribute('data-tab-group');
    groupEl.querySelectorAll('[data-tab-target]').forEach(function (b) { b.classList.remove('tab-button-active'); });
    button.classList.add('tab-button-active');
    document.querySelectorAll('.tab-panel[data-tab-group="' + group + '"]').forEach(function (p) { hide(p); });
    show(button.getAttribute('data-tab-target'));
    onTabActivated(button.getAttribute('data-tab-target'));
  }

  function activateTabById(buttonId) {
    var b = byId(buttonId);
    if (b) activateTab(b);
  }

  function onTabActivated(panelId) {
    var handlers = {
      'koordinasi-panel-walas': loadKoordinasi,
      'koordinasi-panel-ortu': loadKomunikasi,
      'pengaturan-panel-identitas': loadConfig,
      'pengaturan-panel-pengguna': loadPengguna,
      'pengaturan-panel-akademik': renderAkademik,
      'pengaturan-panel-penugasan': loadPenugasan,
      'pengaturan-panel-impor': resetImpor,
      'tugas-panel-harian': loadTugasHari,
      'tugas-panel-rekap': loadTugasRekap,
      'tugas-panel-belum': loadTugasBelum,
      'jurnal-panel-pemantauan': loadJurnalPemantauan,
      'jurnal-panel-kegiatan': loadJurnalKegiatan,
      'tugas-wk-panel-tembusan': loadTugasTembusan,
      'tugas-wk-panel-keterlaksanaan': loadTugasKeterlaksanaan
    };
    if (handlers[panelId] && State.user) handlers[panelId]();
  }

  function openDrawer() { show('mobile-drawer'); }
  function closeDrawer() { hide('mobile-drawer'); }

  /* -------------------------------------------------------------------
   * 10. PDF DAN UNDUHAN
   * ----------------------------------------------------------------- */

  function downloadBase64(namaFile, mimeType, base64) {
    var bin = atob(base64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    var blob = new Blob([bytes], { type: mimeType || 'application/octet-stream' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = namaFile || 'dokumen';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (mimeType === 'application/pdf') window.open(url, '_blank', 'noopener');
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }

  /** Membuat PDF berkop di server, menyimpannya ke arsip, lalu mengunduhnya. */
  function generatePdf(payload, label) {
    var teks = label || 'dokumen';
    pdfOverlay(true, 'Menyusun ' + teks.charAt(0).toLowerCase() + teks.slice(1) + '...');
    return api('dokumen.generate', payload).then(function (doc) {
      pdfOverlay(false);
      downloadBase64(doc.namaFile, doc.mimeType, doc.base64);
      toast((label || 'Dokumen') + ' berhasil dibuat dan diarsipkan.', 'success');
      return doc;
    }, function (err) {
      pdfOverlay(false);
      toast(err.message, 'error');
      throw err;
    });
  }

  function downloadDokumen(id) {
    pdfOverlay(true, 'Mengunduh dokumen...');
    return api('dokumen.download', { id: id }).then(function (f) {
      pdfOverlay(false);
      downloadBase64(f.namaFile, f.mimeType, f.base64);
    }, function (err) {
      pdfOverlay(false);
      toast(err.message, 'error');
    });
  }

  function downloadLampiran(id) {
    pdfOverlay(true, 'Mengunduh lampiran...');
    return api('lampiran.download', { id: id }).then(function (f) {
      pdfOverlay(false);
      downloadBase64(f.namaFile, f.mimeType, f.base64);
    }, function (err) {
      pdfOverlay(false);
      toast(err.message, 'error');
    });
  }

  function renderDokumenList(listId, docs, emptyText) {
    var el = byId(listId);
    if (!el) return;
    if (!docs || !docs.length) {
      el.innerHTML = '<li class="text-slate-500">' + escapeHtml(emptyText || 'Belum ada dokumen.') + '</li>';
      return;
    }
    el.innerHTML = docs.slice().sort(function (a, b) { return String(b.dibuatPada).localeCompare(String(a.dibuatPada)); }).map(function (d) {
      return '<li class="flex items-center justify-between gap-2 py-1">' +
        '<span class="min-w-0 truncate">' + escapeHtml(d.namaFile) + ' <span class="text-xs text-slate-400">· ' + escapeHtml(formatWaktu(d.dibuatPada)) + '</span></span>' +
        '<button type="button" class="btn-secondary btn-sm" data-action="download-dokumen" data-id="' + escapeHtml(d.id) + '">Unduh</button></li>';
    }).join('');
  }

  function renderLampiranList(listId, items) {
    var el = byId(listId);
    if (!el) return;
    if (!items || !items.length) {
      el.innerHTML = '<li class="text-slate-500">Tidak ada lampiran.</li>';
      return;
    }
    el.innerHTML = items.map(function (l) {
      var kb = Math.round(Number(l.ukuran || 0) / 1024);
      return '<li class="flex items-center justify-between gap-2 py-1">' +
        '<span class="min-w-0 truncate">' + escapeHtml(l.namaFile) + ' <span class="text-xs text-slate-400">· ' + kb + ' KB</span></span>' +
        '<button type="button" class="btn-secondary btn-sm" data-action="download-lampiran" data-id="' + escapeHtml(l.id) + '">Unduh</button></li>';
    }).join('');
  }

  function fileToBase64(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result).replace(/^data:[^;]+;base64,/, '')); };
      reader.onerror = function () { reject(new Error('Berkas ' + file.name + ' gagal dibaca.')); };
      reader.readAsDataURL(file);
    });
  }

  /** Unggah lampiran berurutan agar kuota Apps Script aman. */
  function uploadLampiran(refTipe, refId, files) {
    var hasil = { berhasil: 0, gagal: [] };
    var chain = Promise.resolve();
    files.forEach(function (file) {
      chain = chain.then(function () {
        if (file.size > maxUploadBytes()) {
          hasil.gagal.push(file.name + ' (terlalu besar)');
          return null;
        }
        return fileToBase64(file).then(function (b64) {
          return api('lampiran.upload', {
            refTipe: refTipe, refId: refId, namaFile: file.name,
            mimeType: file.type || 'application/octet-stream', base64: b64
          });
        }).then(function () { hasil.berhasil++; }, function (err) { hasil.gagal.push(file.name + ' (' + err.message + ')'); });
      });
    });
    return chain.then(function () { return hasil; });
  }

  /* -------------------------------------------------------------------
   * 11. DASHBOARD
   * ----------------------------------------------------------------- */

  function toKebab(key) {
    return key.replace(/[A-Z]/g, function (c) { return '-' + c.toLowerCase(); });
  }

  function loadDashboard() {
    var u = State.user;
    var jam = new Date().getHours();
    var salam = jam < 11 ? 'Selamat pagi' : (jam < 15 ? 'Selamat siang' : (jam < 18 ? 'Selamat sore' : 'Selamat malam'));
    setText('dashboard-greeting', salam + ', ' + (u ? u.nama : '') + '.');
    apiSafe('dashboard', {}, 'Memuat dashboard...').then(function (d) {
      var ta = d.tahunAjaran;
      setText('dashboard-periode', ta ? 'Tahun Ajaran ' + ta.nama + ' · Semester ' + ta.semesterAktif
        : 'Belum ada tahun ajaran aktif. Hubungi SUPER_ADMIN.');
      DASHBOARD_CARD_KEYS.forEach(function (key) {
        var slug = toKebab(key);
        var has = Object.prototype.hasOwnProperty.call(d.kartu || {}, key);
        toggle('dashboard-card-' + slug, has);
        if (has) setText('dashboard-value-' + slug, String(d.kartu[key]));
      });
      // v1.11: bilah pengajuan aktivasi akun untuk SUPER_ADMIN.
      var nAkun = hasRole('SUPER_ADMIN') ? Number(d.pengajuanAkunMenunggu) || 0 : 0;
      State.pengajuanAkunMenunggu = nAkun;
      setText('dashboard-pengajuan-akun-text', nAkun + ' guru menunggu aktivasi akun. Periksa dan tetapkan perannya.');
      toggle('dashboard-pengajuan-akun-bar', nAkun > 0, 'flex');
      renderAgenda('dashboard-agenda-terlambat-list', 'dashboard-agenda-terlambat-empty', d.agendaTerlambat || [], true);
      renderAgenda('dashboard-agenda-segera-list', 'dashboard-agenda-segera-empty', d.agendaSegera || [], false);
    }).catch(function () {});
  }

  function renderAgenda(listId, emptyId, items, terlambat) {
    var el = byId(listId);
    if (!el) return;
    toggle(emptyId, !items.length);
    el.innerHTML = items.map(function (a) {
      var murid = a.muridId && State.muridMap[a.muridId] ? ' · ' + escapeHtml(State.muridMap[a.muridId].nama) : '';
      return '<li class="flex items-start justify-between gap-3 rounded-lg border ' + (terlambat ? 'border-red-100 bg-red-50/50' : 'border-amber-100 bg-amber-50/50') + ' px-3 py-2">' +
        '<div class="min-w-0"><p class="text-sm font-medium text-slate-800">' + escapeHtml(a.judul) + '</p>' +
        '<p class="text-xs text-slate-500">Jatuh tempo ' + escapeHtml(formatTanggal(a.jatuhTempo)) + murid + '</p></div>' +
        '<button type="button" class="btn-secondary btn-sm shrink-0" data-action="agenda-selesai" data-id="' + escapeHtml(a.id) + '">Selesai</button></li>';
    }).join('');
  }

  function selesaikanAgenda(id) {
    setAgendaSelesai(id, true);
  }

  /* -------------------------------------------------------------------
   * 12. DATA MURID: DAFTAR
   * ----------------------------------------------------------------- */

  function loadMurid() {
    var payload = {
      q: getValue('murid-search-input'),
      rombelId: getValue('murid-filter-rombel'),
      status: getValue('murid-filter-status') || 'AKTIF',
      hanyaDampingan: !!(byId('murid-filter-dampingan') && byId('murid-filter-dampingan').checked)
    };
    apiSafe('murid.list', payload, 'Memuat data murid...').then(function (list) {
      State.murid.list = list;
      list.forEach(function (m) { State.muridMap[m.id] = m; });
      renderMuridTable();
    }).catch(function () {});
  }

  function canEditMurid(m) {
    return hasRole('SUPER_ADMIN') || !!(m && m.dampingan);
  }

  function renderMuridTable() {
    var list = State.murid.list;
    var tbody = byId('murid-table-body');
    setText('murid-count', list.length + ' murid');
    toggle('murid-empty-state', !list.length);
    if (!tbody) return;
    tbody.innerHTML = list.map(function (m, i) {
      var badgeDampingan = m.dampingan ? ' <span class="badge bg-brand-100 text-brand-700">Dampingan</span>' : '';
      var aksi = '<button type="button" class="btn-secondary btn-sm" data-action="murid-detail" data-id="' + escapeHtml(m.id) + '">Detail</button>';
      if (canEditMurid(m)) {
        aksi += ' <button type="button" class="btn-secondary btn-sm" data-action="murid-edit" data-id="' + escapeHtml(m.id) + '">Ubah</button>';
      }
      return '<tr class="hover:bg-slate-50">' +
        '<td class="px-4 py-3 text-sm text-slate-500">' + (i + 1) + '</td>' +
        '<td class="px-4 py-3 text-sm">' + escapeHtml(m.nis) + '</td>' +
        '<td class="px-4 py-3 text-sm font-medium text-slate-800">' + escapeHtml(m.nama) + badgeDampingan + '</td>' +
        '<td class="px-4 py-3 text-sm">' + escapeHtml(m.jenisKelamin || '-') + '</td>' +
        '<td class="px-4 py-3 text-sm">' + escapeHtml(m.rombelNama || '-') + '</td>' +
        '<td class="px-4 py-3 text-sm">' + statusBadge(m.status) + '</td>' +
        '<td class="whitespace-nowrap px-4 py-3 text-right text-sm">' + aksi + '</td></tr>';
    }).join('');
  }

  /* -------------------------------------------------------------------
   * 13. DATA MURID: FORMULIR PROFIL 24 FIELD
   * ----------------------------------------------------------------- */

  function profilKeys() {
    return State.profilFields.map(function (f) { return f.key; });
  }

  function updateMuridFormProgress() {
    var keys = profilKeys();
    var filled = keys.filter(function (k) { return getValue('murid-form-' + k) !== ''; }).length;
    setText('murid-form-progress', 'Kelengkapan profil: ' + filled + ' dari ' + keys.length + ' field');
  }

  function resetMuridForm() {
    var form = byId('murid-form');
    if (form) form.reset();
    setValue('murid-form-id', '');
    clearError('murid-form-error');
    var status = byId('murid-form-status');
    if (status) { status.value = 'AKTIF'; status.disabled = false; }
    setValue('murid-form-persetujuanOrtu', 'BELUM');
  }

  function openMuridForm(id) {
    resetMuridForm();
    if (!id) {
      setText('murid-form-title', 'Tambah Murid');
      updateMuridFormProgress();
      openModal('modal-murid-form');
      return;
    }
    setText('murid-form-title', 'Ubah Profil Murid');
    apiSafe('murid.profil.get', { id: id }, 'Memuat profil...').then(function (res) {
      if (!res.bolehUbah) {
        toast('Anda tidak berhak mengubah profil murid ini.', 'error');
        return;
      }
      var p = res.profil;
      setValue('murid-form-id', p.id);
      profilKeys().concat(PROFIL_ADMIN_KEYS).forEach(function (k) {
        setValue('murid-form-' + k, p[k] || '');
      });
      if (!p.persetujuanOrtu) setValue('murid-form-persetujuanOrtu', 'BELUM');
      // Status diubah lewat tombol "Ubah Status" agar penugasan ikut ditutup.
      var status = byId('murid-form-status');
      if (status) status.disabled = true;
      updateMuridFormProgress();
      openModal('modal-murid-form');
    }).catch(function () {});
  }

  function submitMuridForm(e) {
    e.preventDefault();
    clearError('murid-form-error');
    var payload = {};
    var id = getValue('murid-form-id');
    if (id) payload.id = id;
    profilKeys().forEach(function (k) { payload[k] = getValue('murid-form-' + k); });
    PROFIL_ADMIN_KEYS.forEach(function (k) {
      if (k === 'status' && id) return;
      payload[k] = getValue('murid-form-' + k);
    });
    if (!payload.nis || !payload.nama) {
      showError('murid-form-error', 'NIS dan Nama Lengkap wajib diisi.');
      return;
    }
    if (payload.emailMurid && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.emailMurid)) {
      showError('murid-form-error', 'Format email murid tidak valid.');
      return;
    }
    setBusy('murid-form-save-button', true, 'Menyimpan...');
    api('murid.profil.save', payload).then(function (saved) {
      setBusy('murid-form-save-button', false);
      closeModal('modal-murid-form');
      toast('Profil murid tersimpan.', 'success');
      if (State.currentPage === 'murid') loadMurid();
      refreshDampingan();
      if (State.murid.reopenDetail && State.murid.detailId === saved.id) openMuridDetail(saved.id);
      State.murid.reopenDetail = false;
    }, function (err) {
      setBusy('murid-form-save-button', false);
      showError('murid-form-error', err.message);
    });
  }

  /* -------------------------------------------------------------------
   * 14. DATA MURID: DETAIL
   * ----------------------------------------------------------------- */

  var LEVEL_LABEL = {
    FULL: 'Akses penuh (Guru Wali)',
    MEDIUM: 'Akses terbatas',
    INDUK: 'Data induk',
    BASIC: 'Akses dasar',
    NONE: 'Tanpa akses'
  };

  function taName(taId) {
    if (!State.master) return '';
    var t = State.master.tahunAjaran.filter(function (x) { return x.id === taId; })[0];
    return t ? t.nama : '';
  }

  function skalaLabel(nilai) {
    var s = (State.pilihan && State.pilihan.skala || []).filter(function (x) { return String(x.nilai) === String(nilai); })[0];
    return s ? s.label : '';
  }

  function openMuridDetail(id) {
    State.murid.detailId = id;
    State.murid.detailData = null;
    activateTabById('murid-detail-tab-profil');
    setText('murid-detail-nama', 'Memuat...');
    setText('murid-detail-nis', '-');
    setText('murid-detail-rombel', '-');
    setText('murid-detail-guru-wali', '-');
    byId('murid-detail-profil-grid').innerHTML = '';
    openModal('modal-murid-detail');
    globalLoading(true, 'Memuat detail murid...');
    Promise.all([
      api('murid.get', { id: id }),
      api('murid.profil.get', { id: id }).catch(function () { return null; })
    ]).then(function (res) {
      globalLoading(false);
      State.murid.detailData = { detail: res[0], profil: res[1] };
      renderMuridDetail();
    }, function (err) {
      globalLoading(false);
      closeModal('modal-murid-detail');
      toast(err.message, 'error');
    });
  }

  function renderMuridDetail() {
    var d = State.murid.detailData.detail;
    var p = State.murid.detailData.profil;
    var m = d.murid;
    setText('murid-detail-nama', m.nama);
    setText('murid-detail-nis', 'NIS ' + (m.nis || '-'));
    setText('murid-detail-rombel', d.rombel ? d.rombel.nama : '-');
    setText('murid-detail-guru-wali', d.guruWali ? d.guruWali.nama : 'Belum ada');

    setBadge('murid-detail-status-badge', m.status);
    var level = byId('murid-detail-level-badge');
    if (level) level.textContent = LEVEL_LABEL[d.levelAkses] || d.levelAkses;
    var persetujuan = byId('murid-detail-persetujuan-badge');
    if (persetujuan) {
      var ps = (p && p.profil.persetujuanOrtu) || m.persetujuanOrtu || 'BELUM';
      persetujuan.textContent = 'Persetujuan Ortu: ' + ps;
      persetujuan.className = 'badge ' + (ps === 'YA' ? 'bg-emerald-100 text-emerald-700' : (ps === 'TIDAK' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'));
    }
    var kelengkapan = byId('murid-detail-kelengkapan-badge');
    if (kelengkapan) {
      toggle(kelengkapan, !!p);
      if (p) kelengkapan.textContent = p.jumlahFieldTerisi + '/' + p.jumlahField + ' field';
    }

    renderMuridProfilGrid(m, p);
    renderMuridPerkembangan(d);
    renderMuridKegiatan(d.kegiatan);
    renderMuridKasus(d.kasus, d);
    renderMuridRujukan(d.rujukan);
    renderMuridKomunikasi(d.koordinasi, d.komunikasi);
    renderMuridDokumen(d.dokumen, d.lampiran);

    var tabs = {
      'murid-detail-tab-perkembangan': !!(d.perkembangan || d.masukanSaya),
      'murid-detail-tab-kegiatan': !!d.kegiatan,
      'murid-detail-tab-kasus': !!d.kasus,
      'murid-detail-tab-rujukan': !!d.rujukan,
      'murid-detail-tab-komunikasi': !!(d.koordinasi || d.komunikasi),
      'murid-detail-tab-dokumen': !!d.dokumen
    };
    Object.keys(tabs).forEach(function (tabId) {
      var t = byId(tabId);
      if (t) t.style.display = tabs[tabId] ? '' : 'none';
    });

    var bolehUbah = !!(p && p.bolehUbah);
    toggle('murid-detail-edit-button', bolehUbah);
    toggle('murid-detail-ubah-status-button', bolehUbah);
    toggle('murid-detail-cetak-profil-button', !!p && hasAnyRole(['GURU_WALI', 'GURU_BK', 'KEPALA_SEKOLAH', 'SUPER_ADMIN']));
  }

  function renderMuridProfilGrid(m, p) {
    var grid = byId('murid-detail-profil-grid');
    if (!grid) return;
    var data = p ? p.profil : m;
    var rows = [];
    var fields = p ? State.profilFields : [
      { key: 'nis', label: 'NIS' }, { key: 'nama', label: 'Nama Lengkap' }, { key: 'jenisKelamin', label: 'Jenis Kelamin' }
    ];
    fields.forEach(function (f, i) {
      var v = data[f.key];
      if (f.key === 'jenisKelamin') v = v === 'L' ? 'Laki-laki' : (v === 'P' ? 'Perempuan' : '');
      if (f.key === 'tanggalLahir' && v) v = formatTanggal(v);
      rows.push({ label: (p ? (i + 1) + '. ' : '') + f.label, value: v });
    });
    if (p) {
      rows.push({ label: 'Kelas', value: p.rombelNama });
      rows.push({ label: 'Tanggal Persetujuan Ortu', value: p.profil.tanggalPersetujuan ? formatTanggal(p.profil.tanggalPersetujuan) : '' });
      if (p.profil.catatanKhusus !== undefined) rows.push({ label: 'Catatan Khusus', value: p.profil.catatanKhusus, wide: true });
    }
    grid.innerHTML = rows.map(function (r) {
      return '<div' + (r.wide ? ' class="sm:col-span-2 lg:col-span-3"' : '') + '><dt class="detail-label">' + escapeHtml(r.label) + '</dt>' +
        '<dd class="detail-value">' + (r.value ? nl2br(r.value) : '<span class="text-slate-400">-</span>') + '</dd></div>';
    }).join('');
  }

  function canGiveMasukan(d) {
    return ['FULL', 'MEDIUM', 'BASIC'].indexOf(d.levelAkses) !== -1 &&
      hasAnyRole(['WALI_KELAS', 'GURU_BK', 'GURU_MAPEL', 'GURU_WALI']);
  }

  function renderMuridPerkembangan(d) {
    var list = byId('murid-detail-perkembangan-list');
    if (!list) return;
    var perkembangan = (d.perkembangan || []).slice().sort(function (a, b) {
      return (taName(b.tahunAjaranId) + b.semester).localeCompare(taName(a.tahunAjaranId) + a.semester);
    });
    var masukan = d.masukan || d.masukanSaya || [];
    var html = '';
    if (canGiveMasukan(d)) {
      html += '<div class="md:col-span-2 flex justify-end"><button type="button" class="btn-secondary btn-sm" data-action="open-masukan" data-id="' +
        escapeHtml(d.murid.id) + '">+ Beri Masukan</button></div>';
    }
    html += perkembangan.map(function (x) {
      return '<div class="rounded-xl border border-slate-200 p-4">' +
        '<p class="text-xs text-slate-500">' + escapeHtml(taName(x.tahunAjaranId)) + ' · Semester ' + escapeHtml(x.semester) + '</p>' +
        '<p class="font-semibold text-slate-800">' + escapeHtml(x.aspek) + '</p>' +
        '<p class="text-sm text-brand-700">' + escapeHtml(x.nilai) + ' - ' + escapeHtml(skalaLabel(x.nilai)) + '</p>' +
        '<p class="mt-1 text-sm text-slate-600">' + nl2br(x.deskripsi || '') + '</p></div>';
    }).join('');
    if (masukan.length) {
      html += '<div class="md:col-span-2"><h4 class="section-title">Masukan</h4><ul class="space-y-2 text-sm">' +
        masukan.map(function (x) {
          return '<li class="rounded-lg bg-slate-50 p-3"><p class="text-xs text-slate-500">' + escapeHtml(x.aspek) + ' · ' +
            escapeHtml(userName(x.dariEmail)) + ' (' + escapeHtml(ROLE_LABEL[x.dariRole] || x.dariRole || '-') + ') · ' +
            escapeHtml(formatTanggal(x.dibuatPada)) + '</p><p>' + nl2br(x.isi) + '</p></li>';
        }).join('') + '</ul></div>';
    }
    list.innerHTML = html;
    toggle('murid-detail-perkembangan-empty', !perkembangan.length && !masukan.length);
  }

  function renderMuridKegiatan(items) {
    var list = byId('murid-detail-kegiatan-list');
    if (!list) return;
    items = (items || []).slice().sort(function (a, b) { return String(b.tanggal).localeCompare(String(a.tanggal)); });
    list.innerHTML = items.map(function (k) {
      return '<li class="flex items-center justify-between gap-3 py-2"><div class="min-w-0"><p class="text-sm font-medium">' + escapeHtml(k.judul) + '</p>' +
        '<p class="text-xs text-slate-500">' + escapeHtml(formatTanggal(k.tanggal)) + ' · ' + escapeHtml(k.jenis) + ' · Semester ' + escapeHtml(k.semester) + '</p></div>' +
        '<button type="button" class="btn-secondary btn-sm" data-action="jurnal-detail" data-id="' + escapeHtml(k.id) + '">Lihat</button></li>';
    }).join('');
    toggle('murid-detail-kegiatan-empty', !items.length);
  }

  function renderMuridKasus(items, d) {
    var list = byId('murid-detail-kasus-list');
    if (!list) return;
    items = (items || []).slice().sort(function (a, b) { return String(b.dibukaPada).localeCompare(String(a.dibukaPada)); });
    // v1.9.1: hanya Wali Kelas murid ini yang mencatat kasus.
    var bolehCatat = !!d && !!d.kelolaKasus && hasRole('WALI_KELAS');
    var bolehBuka = !!d && ((d.levelAkses === 'FULL' && canOpenKasusDetail()) || !!d.kelolaKasus);
    var html = bolehCatat
      ? '<li class="flex justify-end py-2"><button type="button" class="btn-secondary btn-sm" data-action="kasus-add-for" data-id="' + escapeHtml(d.murid.id) + '">+ Catat Kasus</button></li>'
      : '';
    html += items.map(function (k) {
      return '<li class="flex items-start justify-between gap-3 py-2"><div class="min-w-0"><div class="flex flex-wrap items-center gap-2"><p class="text-sm font-medium">' + escapeHtml(k.judul) + '</p>' +
        statusBadge(k.status) + (k.urgensi ? statusBadge(k.urgensi) : '') + '</div>' +
        '<p class="text-xs text-slate-500">' + escapeHtml(k.kategori || '-') + ' · Dibuka ' + escapeHtml(formatTanggal(k.dibukaPada)) + '</p>' +
        (k.uraian ? '<p class="mt-1 text-sm text-slate-600">' + nl2br(k.uraian) + '</p>' : '') + '</div>' +
        (bolehBuka ? '<button type="button" class="btn-secondary btn-sm shrink-0" data-action="kasus-detail" data-id="' + escapeHtml(k.id) + '">Lihat</button>' : '') + '</li>';
    }).join('');
    list.innerHTML = html;
    toggle('murid-detail-kasus-empty', !items.length);
  }

  function renderMuridRujukan(items) {
    var list = byId('murid-detail-rujukan-list');
    if (!list) return;
    items = items || [];
    list.innerHTML = items.map(function (r) {
      return '<li class="flex items-center justify-between gap-3 py-2"><div class="min-w-0"><div class="flex items-center gap-2"><p class="text-sm font-medium">Rujukan ke ' +
        escapeHtml(r.guruBkNama || userName(r.guruBkEmail)) + '</p>' + statusBadge(r.status) + '</div>' +
        '<p class="text-xs text-slate-500">Diajukan ' + escapeHtml(formatTanggal(r.diajukanPada)) + '</p></div>' +
        (hasAnyRole(['GURU_WALI', 'WALI_KELAS', 'GURU_BK', 'KEPALA_SEKOLAH']) ? '<button type="button" class="btn-secondary btn-sm" data-action="rujukan-detail" data-id="' + escapeHtml(r.id) + '">Lihat</button>' : '') +
        '</li>';
    }).join('');
    toggle('murid-detail-rujukan-empty', !items.length);
  }

  function renderMuridKomunikasi(koordinasi, komunikasi) {
    var list = byId('murid-detail-komunikasi-list');
    if (!list) return;
    var items = [];
    (koordinasi || []).forEach(function (k) {
      items.push({ tanggal: k.dibuatPada, html: '<p class="text-sm font-medium">' + escapeHtml(k.subjek) + ' ' + statusBadge(k.status) + '</p>' +
        '<p class="text-xs text-slate-500">Koordinasi · ' + escapeHtml(userName(k.dariEmail)) + ' → ' + escapeHtml(userName(k.kepadaEmail)) + ' · ' + escapeHtml(formatTanggal(k.dibuatPada)) + '</p>',
        action: hasAnyRole(['GURU_WALI', 'WALI_KELAS', 'GURU_MAPEL']) ? 'koordinasi-thread' : '', id: k.id });
    });
    (komunikasi || []).forEach(function (k) {
      items.push({ tanggal: k.tanggal, html: '<p class="text-sm font-medium">' + escapeHtml(k.media) + ' dengan ' + escapeHtml(k.pihak) + '</p>' +
        '<p class="text-xs text-slate-500">Komunikasi orang tua · ' + escapeHtml(formatTanggal(k.tanggal)) + '</p>' +
        '<p class="mt-1 text-sm text-slate-600">' + nl2br(k.ringkasan) + '</p>', action: '', id: k.id });
    });
    items.sort(function (a, b) { return String(b.tanggal).localeCompare(String(a.tanggal)); });
    list.innerHTML = items.map(function (it) {
      return '<li class="flex items-start justify-between gap-3 py-2"><div class="min-w-0">' + it.html + '</div>' +
        (it.action ? '<button type="button" class="btn-secondary btn-sm" data-action="' + it.action + '" data-id="' + escapeHtml(it.id) + '">Buka</button>' : '') + '</li>';
    }).join('');
    toggle('murid-detail-komunikasi-empty', !items.length);
  }

  function renderMuridDokumen(dokumen, lampiran) {
    var list = byId('murid-detail-dokumen-list');
    if (!list) return;
    var html = (dokumen || []).slice().sort(function (a, b) { return String(b.dibuatPada).localeCompare(String(a.dibuatPada)); }).map(function (d) {
      return '<li class="flex items-center justify-between gap-3 py-2"><div class="min-w-0"><p class="truncate text-sm font-medium">' + escapeHtml(d.namaFile) + '</p>' +
        '<p class="text-xs text-slate-500">' + escapeHtml(String(d.jenis).replace(/_/g, ' ')) + ' · ' + escapeHtml(formatWaktu(d.dibuatPada)) + '</p></div>' +
        '<button type="button" class="btn-secondary btn-sm" data-action="download-dokumen" data-id="' + escapeHtml(d.id) + '">Unduh</button></li>';
    }).join('');
    html += (lampiran || []).map(function (l) {
      return '<li class="flex items-center justify-between gap-3 py-2"><div class="min-w-0"><p class="truncate text-sm font-medium">' + escapeHtml(l.namaFile) + '</p>' +
        '<p class="text-xs text-slate-500">Lampiran ' + escapeHtml(String(l.refTipe).toLowerCase()) + ' · ' + escapeHtml(formatWaktu(l.diunggahPada)) + '</p></div>' +
        '<button type="button" class="btn-secondary btn-sm" data-action="download-lampiran" data-id="' + escapeHtml(l.id) + '">Unduh</button></li>';
    }).join('');
    list.innerHTML = html;
    toggle('murid-detail-dokumen-empty', !html);
  }

  function cetakProfilMurid() {
    var id = State.murid.detailId;
    if (!id) return;
    generatePdf({ jenis: 'PROFIL_MURID', muridId: id }, 'Profil Murid').then(function () {
      openMuridDetail(id);
    }).catch(function () {});
  }

  /* -------------------------------------------------------------------
   * 15. DATA MURID: UBAH STATUS DAN MASUKAN
   * ----------------------------------------------------------------- */

  function openMuridStatus() {
    var d = State.murid.detailData && State.murid.detailData.detail;
    if (!d) return;
    clearError('murid-status-error');
    setValue('murid-status-murid-id', d.murid.id);
    setText('murid-status-murid-nama', d.murid.nama + ' · status saat ini: ' + d.murid.status);
    setValue('murid-status-select', d.murid.status === 'AKTIF' ? 'PINDAH' : 'AKTIF');
    setValue('murid-status-keterangan', '');
    var aktifOpt = byId('murid-status-select') ? byId('murid-status-select').querySelector('option[value="AKTIF"]') : null;
    if (aktifOpt) aktifOpt.disabled = !hasRole('SUPER_ADMIN');
    openModal('modal-murid-status');
  }

  function submitMuridStatus(e) {
    e.preventDefault();
    clearError('murid-status-error');
    var payload = {
      id: getValue('murid-status-murid-id'),
      status: getValue('murid-status-select'),
      keterangan: getValue('murid-status-keterangan')
    };
    if (payload.status !== 'AKTIF' && !payload.keterangan) {
      showError('murid-status-error', 'Isi keterangan perubahan status.');
      return;
    }
    setBusy('murid-status-save-button', true, 'Menyimpan...');
    api('murid.ubahStatus', payload).then(function () {
      setBusy('murid-status-save-button', false);
      closeModal('modal-murid-status');
      toast('Status murid diperbarui.', 'success');
      loadMurid();
      refreshDampingan();
      openMuridDetail(payload.id);
    }, function (err) {
      setBusy('murid-status-save-button', false);
      showError('murid-status-error', err.message);
    });
  }

  function openMasukanForm(muridId) {
    var m = State.murid.detailData && State.murid.detailData.detail ? State.murid.detailData.detail.murid : State.muridMap[muridId];
    clearError('masukan-form-error');
    setValue('masukan-form-murid-id', muridId);
    setText('masukan-form-murid-nama', m ? m.nama : '-');
    setValue('masukan-form-isi', '');
    openModal('modal-masukan-form');
  }

  function submitMasukanForm(e) {
    e.preventDefault();
    clearError('masukan-form-error');
    var payload = { muridId: getValue('masukan-form-murid-id'), aspek: getValue('masukan-form-aspek'), isi: getValue('masukan-form-isi') };
    if (!payload.aspek || !payload.isi) {
      showError('masukan-form-error', 'Pilih aspek dan isi masukan.');
      return;
    }
    setBusy('masukan-form-save-button', true, 'Mengirim...');
    api('masukan.save', payload).then(function () {
      setBusy('masukan-form-save-button', false);
      closeModal('modal-masukan-form');
      toast('Masukan terkirim ke Guru Wali.', 'success');
      if (State.murid.detailId === payload.muridId && !byId('modal-murid-detail').classList.contains('hidden')) openMuridDetail(payload.muridId);
    }, function (err) {
      setBusy('masukan-form-save-button', false);
      showError('masukan-form-error', err.message);
    });
  }

  /* -------------------------------------------------------------------
   * 16. DATA MURID: IMPOR CSV (SUPER_ADMIN)
   * ----------------------------------------------------------------- */

  var importRows = [];

  function importColumns() {
    return profilKeys().concat(['kelas', 'status', 'persetujuanOrtu', 'tanggalPersetujuan', 'catatanKhusus']);
  }

  function downloadImportTemplate() {
    var cols = importColumns();
    var sample = { nis: '2026001', nama: 'Nama Murid', jenisKelamin: 'L', tanggalLahir: '2010-05-17', kelas: 'X-1', status: 'AKTIF', persetujuanOrtu: 'BELUM' };
    unduhXlsx('templat-impor-murid.xlsx', [{
      nama: 'Data', judul: cols, wajib: [cols.indexOf('nis'), cols.indexOf('nama')],
      baris: [cols.map(function (c) { return sample[c] || ''; })]
    }]);
  }


  /** Parser CSV sederhana dengan dukungan tanda kutip. Pemisah koma atau titik koma. */
  function parseCsv(text) {
    text = String(text || '').replace(/^﻿/, '');
    var firstLine = text.split(/\r?\n/)[0] || '';
    var delim = (firstLine.split(';').length > firstLine.split(',').length) ? ';' : ',';
    var rows = [];
    var row = [];
    var field = '';
    var inQuotes = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (inQuotes) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; } else { inQuotes = false; }
        } else {
          field += c;
        }
      } else if (c === '"') {
        inQuotes = true;
      } else if (c === delim) {
        row.push(field);
        field = '';
      } else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += c;
      }
    }
    if (field !== '' || row.length) {
      row.push(field);
      rows.push(row);
    }
    return rows.filter(function (r) { return r.some(function (v) { return String(v).trim() !== ''; }); });
  }

  function buildImportRows(text) {
    return barisMuridDariGrid(parseCsv(text));
  }

  /** Baris tabel (baris pertama = judul kolom) menjadi data murid. Kolom kelas dicocokkan ke nama kelas. */
  function barisMuridDariGrid(grid) {
    if (grid.length < 2) return { rows: [], error: grid.length ? 'Tidak ada baris data di bawah judul kolom.' : '' };
    var known = {};
    importColumns().forEach(function (k) { known[kunciKolom(k)] = k; });
    var dipakai = {};
    var header = grid[0].map(function (h) {
      var k = kunciKolom(h);
      if (k === 'namakelas') k = 'kelas';
      var key = known[k] || (ALIAS_KOLOM[k] && known[kunciKolom(ALIAS_KOLOM[k])]) || '';
      if (!key || dipakai[key]) return '';
      dipakai[key] = true;
      return key;
    });
    if (header.indexOf('nis') === -1 || header.indexOf('nama') === -1) {
      return { rows: [], error: 'Kolom "nis" dan "nama" wajib ada pada baris judul.' };
    }
    var rombelByName = {};
    (State.master ? State.master.rombel : []).forEach(function (r) { rombelByName[String(r.nama).trim().toLowerCase()] = r.id; });
    var unknownKelas = [];
    var rows = grid.slice(1).map(function (cells) {
      var obj = {};
      header.forEach(function (key, idx) {
        if (!key) return;
        var v = String(cells[idx] === undefined ? '' : cells[idx]).trim();
        if (key === 'kelas') {
          if (v) {
            var rid = rombelByName[v.toLowerCase()];
            if (rid) obj.rombelId = rid; else unknownKelas.push(v);
          }
          return;
        }
        if (key === 'jenisKelamin' || key === 'status' || key === 'persetujuanOrtu' || key === 'golonganDarah') v = v.toUpperCase();
        if (/^tanggal/i.test(key)) v = tanggalExcel(v);
        obj[key] = v;
      });
      return obj;
    });
    var error = '';
    if (unknownKelas.length) {
      error = 'Kelas tidak ditemukan di tahun ajaran aktif: ' + Array.from(new Set(unknownKelas)).join(', ') + '. Baris tetap diimpor tanpa kelas.';
    }
    return { rows: rows, error: error };
  }

  function openMuridImport() {
    importRows = [];
    setValue('murid-import-textarea', '');
    var file = byId('murid-import-file');
    if (file) file.value = '';
    setText('murid-import-preview', '0 baris siap diimpor (maksimum 300 per impor).');
    hide('murid-import-result');
    clearError('murid-import-error');
    openModal('modal-murid-import');
  }

  function refreshImportPreview() {
    var res = buildImportRows(byId('murid-import-textarea').value);
    importRows = res.rows;
    setText('murid-import-preview', importRows.length + ' baris siap diimpor (maksimum 300 per impor).');
    if (res.error) showError('murid-import-error', res.error); else clearError('murid-import-error');
  }

  function onImportFileChange(e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    var reader = new FileReader();
    var xlsx = /\.xlsx$/i.test(f.name);
    reader.onload = function () {
      if (!xlsx) {
        byId('murid-import-textarea').value = String(reader.result || '');
        refreshImportPreview();
        return;
      }
      // .xlsx diubah ke teks berpemisah titik koma agar bisa dipratinjau di kotak teks.
      bacaXlsx(reader.result).then(function (grid) {
        byId('murid-import-textarea').value = grid.map(function (r) {
          return r.map(function (v) {
            var t = String(v === null || v === undefined ? '' : v);
            return /[;"\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
          }).join(';');
        }).join('\n');
        refreshImportPreview();
      }, function (err) { showError('murid-import-error', err.message || 'Berkas gagal dibaca.'); });
    };
    reader.onerror = function () { showError('murid-import-error', 'Berkas gagal dibaca.'); };
    if (xlsx) reader.readAsArrayBuffer(f); else reader.readAsText(f, 'utf-8');
  }


  function submitMuridImport() {
    refreshImportPreview();
    if (!importRows.length) {
      showError('murid-import-error', 'Tidak ada baris untuk diimpor.');
      return;
    }
    if (importRows.length > 300) {
      showError('murid-import-error', 'Maksimum 300 baris per impor. Pecah berkas menjadi beberapa bagian.');
      return;
    }
    setBusy('murid-import-submit-button', true, 'Mengimpor...');
    api('murid.importBatch', { rows: importRows }).then(function (hasil) {
      setBusy('murid-import-submit-button', false);
      var box = byId('murid-import-result');
      var html = '<p class="font-medium text-emerald-700">' + hasil.berhasil + ' baris berhasil diimpor.</p>';
      if (hasil.gagal.length) {
        html += '<p class="mt-2 font-medium text-red-700">' + hasil.gagal.length + ' baris gagal:</p><ul class="mt-1 list-disc space-y-0.5 pl-5 text-xs">' +
          hasil.gagal.map(function (g) {
            return '<li>Baris ' + escapeHtml(g.baris) + (g.nis ? ' (NIS ' + escapeHtml(g.nis) + ')' : '') + ': ' + escapeHtml(g.pesan) + '</li>';
          }).join('') + '</ul>';
      }
      box.innerHTML = html;
      show(box);
      toast('Impor selesai: ' + hasil.berhasil + ' berhasil, ' + hasil.gagal.length + ' gagal.', hasil.gagal.length ? 'info' : 'success');
      loadMurid();
    }, function (err) {
      setBusy('murid-import-submit-button', false);
      showError('murid-import-error', err.message);
    });
  }

  /* -------------------------------------------------------------------
   * 16A. IMPOR DATA (v1.5): PENGGUNA, KELAS, MURID, PENUGASAN
   *      Berkas .xlsx dibaca langsung di browser tanpa pustaka luar:
   *      .xlsx adalah arsip ZIP berisi XML (ECMA-376 / ISO/IEC 29500).
   *      Data dikirim bertahap agar tiap panggilan Apps Script singkat.
   * ----------------------------------------------------------------- */

  var IMPOR_JENIS = {
    PENGGUNA: {
      kolom: ['email', 'nama', 'nip', 'peran', 'sandi'],
      wajib: ['email', 'nama', 'peran'],
      // Templat: satu kolom per peran, isi "Ya" pada peran yang dimiliki.
      templatJudul: ['email', 'nama', 'nip', 'Guru Wali', 'Wali Kelas', 'Guru BK', 'Guru Mapel', 'Kepala Sekolah', 'Wakakur', 'Super Admin', 'sandi'],
      templatWajib: [0, 1],
      templatPilihan: { 3: ['Ya'], 4: ['Ya'], 5: ['Ya'], 6: ['Ya'], 7: ['Ya'], 8: ['Ya'], 9: ['Ya'] },
      templatLebar: [34, 30, 22, 11, 11, 10, 12, 15, 11, 12, 16],
      contoh: [
        ['budi@guru.sma.belajar.id', 'Budi Santoso, S.Pd.', '198701012010011001', 'Ya', 'Ya', '', '', '', '', '', ''],
        ['sari@guru.sma.belajar.id', 'Sari Dewi, S.Pd.', '', 'Ya', '', '', 'Ya', '', '', '', '']
      ],
      aksi: 'admin.user.importBatch',
      ukuran: 20,
      petunjuk: 'Satu baris satu guru. Peran diisi per kolom: tulis <b>Ya</b> di kolom Guru Wali, Wali Kelas, Guru BK, Guru Mapel, ' +
        'Kepala Sekolah, Wakakur, atau Super Admin. Satu guru boleh punya beberapa peran. ' +
        'Kolom <b>sandi</b> boleh kosong. Pengguna baru tanpa sandi diberi sandi acak, lalu Anda bisa mengunduh daftarnya. ' +
        'Email yang sudah ada akan diperbarui. Sandinya tidak berubah bila kolom sandi kosong.'
    },
    KELAS: {
      kolom: ['nama', 'tingkat', 'waliKelasEmail'],
      wajib: ['nama'],
      contoh: [['X-1', '10', 'budi@guru.sma.belajar.id'], ['X-2', '10', '']],
      aksi: 'admin.rombel.importBatch',
      ukuran: 100,
      petunjuk: 'Kelas masuk ke tahun ajaran aktif. Nama kelas yang sudah ada akan diperbarui. ' +
        '<b>waliKelasEmail</b> harus milik pengguna berperan WALI_KELAS. Impor pengguna lebih dulu.'
    },
    MURID: {
      kolom: null,
      wajib: ['nis', 'nama'],
      contoh: null,
      aksi: 'murid.importBatch',
      ukuran: 100,
      petunjuk: 'Satu baris satu murid. Kolom wajib: <b>nis</b> dan <b>nama</b>. Kolom <b>kelas</b> harus sama persis dengan nama kelas, misalnya X-1. ' +
        'NIS yang sudah ada akan diperbarui. Kolom lain boleh kosong dan dilengkapi Guru Wali nanti. ' +
        'Semua kolom di templat sudah berformat Teks, jadi angka nol di depan NIS dan NISN tidak hilang.'
    },
    PENUGASAN: {
      kolom: ['guruWaliEmail', 'nis', 'kelas'],
      wajib: ['guruWaliEmail'],
      contoh: [['budi@guru.sma.belajar.id', '2026001', ''], ['sari@guru.sma.belajar.id', '', 'X-2']],
      aksi: 'penugasan.importBatch',
      ukuran: 100,
      petunjuk: 'Opsional. Guru Wali juga bisa memilih murid sendiri di menu Perwalian Kelas. ' +
        'Isi <b>nis</b> untuk satu murid, atau kosongkan nis dan isi <b>kelas</b> untuk semua murid di kelas itu. ' +
        'Murid yang sudah punya Guru Wali lain tidak dipindah.'
    }
  };

  /** Nama kolom alternatif yang sering dipakai di berkas sekolah. */
  var ALIAS_KOLOM = {
    emailguruwali: 'guruWaliEmail', guruwali: 'guruWaliEmail', emailwalikelas: 'waliKelasEmail', walikelas: 'waliKelasEmail',
    role: 'peran', roles: 'peran', jabatan: 'peran', password: 'sandi', katasandi: 'sandi',
    namalengkap: 'nama', namakelas: 'nama', namamurid: 'nama', namasiswa: 'nama', namaguru: 'nama',
    rombel: 'kelas', kelasrombel: 'kelas', lp: 'jenisKelamin', jk: 'jenisKelamin'
  };

  /** Kolom peran di templat pengguna (satu kolom satu peran). */
  var KOLOM_PERAN = {
    guruwali: 'GURU_WALI', walikelas: 'WALI_KELAS', gurubk: 'GURU_BK', gurumapel: 'GURU_MAPEL',
    kepalasekolah: 'KEPALA_SEKOLAH', kepsek: 'KEPALA_SEKOLAH', superadmin: 'SUPER_ADMIN', admin: 'SUPER_ADMIN',
    wakakur: 'WAKAKUR', wakakurikulum: 'WAKAKUR', wakilkepalakurikulum: 'WAKAKUR'
  };

  function nilaiYa(v) {
    return /^(ya|y|yes|1|x|v|✓|✔|true|benar)$/i.test(String(v || '').trim());
  }

  function kunciKolom(teks) {
    return String(teks || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  function kolomImpor(jenis) {
    return jenis === 'MURID' ? importColumns() : IMPOR_JENIS[jenis].kolom;
  }

  /** Nilai tanggal Excel (angka seri) menjadi YYYY-MM-DD. Nilai lain dibiarkan. */
  function tanggalExcel(v) {
    var s = String(v || '').trim();
    if (/^\d{5}(\.\d+)?$/.test(s)) {
      var n = Math.floor(Number(s));
      if (n > 10000 && n < 80000) {
        var d = new Date(Date.UTC(1899, 11, 30) + n * 86400000);
        return d.toISOString().slice(0, 10);
      }
    }
    var m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
    if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
    return s;
  }

  /* --- Pembaca .xlsx tanpa pustaka luar --- */

  function u16(b, i) { return b[i] | (b[i + 1] << 8); }
  function u32(b, i) { return (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0; }

  /** Daftar isi arsip ZIP dari central directory. */
  function bacaZip(bytes) {
    var eocd = -1;
    for (var i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
      if (u32(bytes, i) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('Berkas bukan .xlsx yang valid.');
    var jumlah = u16(bytes, eocd + 10);
    var pos = u32(bytes, eocd + 16);
    var isi = {};
    for (var k = 0; k < jumlah; k++) {
      if (u32(bytes, pos) !== 0x02014b50) throw new Error('Struktur .xlsx rusak.');
      var metode = u16(bytes, pos + 10);
      var ukuran = u32(bytes, pos + 20);
      var nLen = u16(bytes, pos + 28);
      var eLen = u16(bytes, pos + 30);
      var cLen = u16(bytes, pos + 32);
      var lokal = u32(bytes, pos + 42);
      var nama = new TextDecoder('utf-8').decode(bytes.subarray(pos + 46, pos + 46 + nLen));
      isi[nama] = { metode: metode, ukuran: ukuran, lokal: lokal };
      pos += 46 + nLen + eLen + cLen;
    }
    return isi;
  }

  function ambilBerkasZip(bytes, entri) {
    var p = entri.lokal;
    if (u32(bytes, p) !== 0x04034b50) return Promise.reject(new Error('Struktur .xlsx rusak.'));
    var mulai = p + 30 + u16(bytes, p + 26) + u16(bytes, p + 28);
    var data = bytes.subarray(mulai, mulai + entri.ukuran);
    if (entri.metode === 0) return Promise.resolve(new TextDecoder('utf-8').decode(data));
    if (entri.metode !== 8) return Promise.reject(new Error('Kompresi .xlsx tidak dikenal.'));
    if (typeof window.DecompressionStream === 'undefined') {
      return Promise.reject(new Error('Browser ini belum bisa membaca .xlsx. Simpan berkas sebagai CSV, lalu unggah lagi.'));
    }
    var ds = new window.DecompressionStream('deflate-raw');
    var writer = ds.writable.getWriter();
    writer.write(data);
    writer.close();
    var reader = ds.readable.getReader();
    var potongan = [];
    var total = 0;
    function baca() {
      return reader.read().then(function (r) {
        if (r.done) {
          var out = new Uint8Array(total);
          var o = 0;
          potongan.forEach(function (c) { out.set(c, o); o += c.length; });
          return new TextDecoder('utf-8').decode(out);
        }
        potongan.push(r.value);
        total += r.value.length;
        return baca();
      });
    }
    return baca();
  }

  function xmlDoc(teks) {
    return new DOMParser().parseFromString(teks, 'application/xml');
  }

  function byTag(node, nama) {
    return Array.prototype.slice.call(node.getElementsByTagName(nama));
  }

  function indeksKolomExcel(ref) {
    var huruf = String(ref || '').replace(/[0-9]/g, '');
    var n = 0;
    for (var i = 0; i < huruf.length; i++) n = n * 26 + (huruf.charCodeAt(i) - 64);
    return n - 1;
  }

  /** Membaca sheet pertama .xlsx menjadi array baris (array teks). */
  function bacaXlsx(buffer) {
    var bytes = new Uint8Array(buffer);
    var isi;
    try { isi = bacaZip(bytes); } catch (e) { return Promise.reject(e); }
    if (!isi['xl/workbook.xml']) return Promise.reject(new Error('Berkas bukan .xlsx yang valid.'));
    var ambil = function (nama) { return isi[nama] ? ambilBerkasZip(bytes, isi[nama]) : Promise.resolve(''); };
    return Promise.all([ambil('xl/workbook.xml'), ambil('xl/_rels/workbook.xml.rels'), ambil('xl/sharedStrings.xml')]).then(function (hasil) {
      var wb = xmlDoc(hasil[0]);
      var sheet = byTag(wb, 'sheet')[0];
      var target = 'xl/worksheets/sheet1.xml';
      if (sheet && hasil[1]) {
        var rid = sheet.getAttribute('r:id') || sheet.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
        byTag(xmlDoc(hasil[1]), 'Relationship').forEach(function (rel) {
          if (rel.getAttribute('Id') === rid) {
            var t = rel.getAttribute('Target') || '';
            target = t.charAt(0) === '/' ? t.slice(1) : 'xl/' + t.replace(/^\.\//, '');
          }
        });
      }
      var shared = hasil[2] ? byTag(xmlDoc(hasil[2]), 'si').map(function (si) {
        return byTag(si, 't').map(function (t) { return t.textContent; }).join('');
      }) : [];
      if (!isi[target]) throw new Error('Sheet pertama tidak ditemukan di berkas.');
      return ambilBerkasZip(bytes, isi[target]).then(function (xml) {
        var grid = [];
        byTag(xmlDoc(xml), 'row').forEach(function (row) {
          var cells = [];
          byTag(row, 'c').forEach(function (c, urut) {
            var idx = c.getAttribute('r') ? indeksKolomExcel(c.getAttribute('r')) : urut;
            var tipe = c.getAttribute('t') || '';
            var v = byTag(c, 'v')[0];
            var nilai = '';
            if (tipe === 's') nilai = shared[Number(v ? v.textContent : -1)] || '';
            else if (tipe === 'inlineStr') nilai = byTag(c, 't').map(function (t) { return t.textContent; }).join('');
            else if (tipe === 'b') nilai = v && v.textContent === '1' ? 'TRUE' : 'FALSE';
            else nilai = v ? v.textContent : '';
            while (cells.length < idx) cells.push('');
            cells[idx] = nilai;
          });
          grid.push(cells);
        });
        return grid.filter(function (r) { return r.some(function (x) { return String(x).trim() !== ''; }); });
      });
    });
  }

  /* --- Alur impor --- */

  function jenisImpor() {
    return getValue('impor-jenis') || 'PENGGUNA';
  }

  function resetImpor() {
    State.impor.rows = [];
    var f = byId('impor-file');
    if (f) f.value = '';
    hide('impor-preview-wrapper');
    hide('impor-result');
    hide('impor-progress');
    hide('impor-sandi-download-button');
    clearError('impor-error');
    var btn = byId('impor-submit-button');
    if (btn) btn.disabled = true;
    var pet = byId('impor-petunjuk');
    if (pet) {
      var jenis = jenisImpor();
      pet.innerHTML = IMPOR_JENIS[jenis].petunjuk + '<br><span class="text-xs text-slate-500">Kolom: ' +
        escapeHtml((IMPOR_JENIS[jenis].templatJudul || kolomImpor(jenis)).join(', ')) + '. Wajib: ' +
        escapeHtml(jenis === 'PENGGUNA' ? 'email, nama, dan minimal satu peran' : IMPOR_JENIS[jenis].wajib.join(', ')) + '.</span>';
    }
  }

  /* --- Penulis .xlsx tanpa pustaka luar (v1.6.1) ---
   * Templat diunduh sebagai tabel Excel asli: satu informasi satu sel.
   * Format mengikuti Office Open XML (ECMA-376). Arsip ZIP tanpa kompresi. */

  var CRC_TABEL = null;

  function crc32(bytes) {
    if (!CRC_TABEL) {
      CRC_TABEL = [];
      for (var n = 0; n < 256; n++) {
        var c = n;
        for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
        CRC_TABEL[n] = c >>> 0;
      }
    }
    var crc = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) crc = CRC_TABEL[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  /** Arsip ZIP metode STORE. berkas: [{ nama, isi (teks) }] → Uint8Array. */
  function buatZip(berkas) {
    var enc = new TextEncoder();
    var bagian = [];
    var pusat = [];
    var offset = 0;
    var d = new Date();
    var waktu = (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2);
    var tanggal = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    var tulis16 = function (arr, v) { arr.push(v & 0xFF, (v >>> 8) & 0xFF); };
    var tulis32 = function (arr, v) { arr.push(v & 0xFF, (v >>> 8) & 0xFF, (v >>> 16) & 0xFF, (v >>> 24) & 0xFF); };
    berkas.forEach(function (f) {
      var nama = enc.encode(f.nama);
      var data = enc.encode(f.isi);
      var crc = crc32(data);
      var h = [];
      tulis32(h, 0x04034b50); tulis16(h, 20); tulis16(h, 0x0800); tulis16(h, 0); tulis16(h, waktu); tulis16(h, tanggal);
      tulis32(h, crc); tulis32(h, data.length); tulis32(h, data.length); tulis16(h, nama.length); tulis16(h, 0);
      var c = [];
      tulis32(c, 0x02014b50); tulis16(c, 20); tulis16(c, 20); tulis16(c, 0x0800); tulis16(c, 0); tulis16(c, waktu); tulis16(c, tanggal);
      tulis32(c, crc); tulis32(c, data.length); tulis32(c, data.length); tulis16(c, nama.length); tulis16(c, 0); tulis16(c, 0);
      tulis16(c, 0); tulis16(c, 0); tulis32(c, 0); tulis32(c, offset);
      bagian.push(new Uint8Array(h), nama, data);
      pusat.push(new Uint8Array(c), nama);
      offset += h.length + nama.length + data.length;
    });
    var ukuranPusat = pusat.reduce(function (s, b) { return s + b.length; }, 0);
    var e = [];
    tulis32(e, 0x06054b50); tulis16(e, 0); tulis16(e, 0); tulis16(e, berkas.length); tulis16(e, berkas.length);
    tulis32(e, ukuranPusat); tulis32(e, offset); tulis16(e, 0);
    var semua = bagian.concat(pusat, [new Uint8Array(e)]);
    var total = semua.reduce(function (s, b) { return s + b.length; }, 0);
    var out = new Uint8Array(total);
    var o = 0;
    semua.forEach(function (b) { out.set(b, o); o += b.length; });
    return out;
  }

  function xmlEsc(v) {
    return String(v === null || v === undefined ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  }

  function hurufKolom(i) {
    var s = '';
    i += 1;
    while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); }
    return s;
  }

  /**
   * Satu sheet: { nama, judul:[...], baris:[[...]], wajib:[indeks], lebar:[angka], pilihan:{indeks:[opsi]}, petunjuk:true }
   * Semua sel berformat Teks agar NIS/NISN/NIP dengan nol di depan tetap utuh.
   */
  function xmlSheet(sh) {
    var gaya = { judul: 1, wajib: 2, teks: 3, petunjuk: 4, petunjukJudul: 5 };
    var kolom = sh.judul.length;
    var cols = '<cols>' + sh.judul.map(function (j, i) {
      var w = (sh.lebar && sh.lebar[i]) || Math.max(14, String(j).length + 4);
      return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1" style="' + (sh.petunjuk ? gaya.petunjuk : gaya.teks) + '"/>';
    }).join('') + '</cols>';
    var sel = function (ref, nilai, s) {
      return '<c r="' + ref + '" s="' + s + '" t="inlineStr"><is><t xml:space="preserve">' + xmlEsc(nilai) + '</t></is></c>';
    };
    var rows = [];
    rows.push('<row r="1">' + sh.judul.map(function (j, i) {
      var s = sh.petunjuk ? gaya.petunjukJudul : ((sh.wajib || []).indexOf(i) !== -1 ? gaya.wajib : gaya.judul);
      return sel(hurufKolom(i) + '1', j, s);
    }).join('') + '</row>');
    (sh.baris || []).forEach(function (r, ri) {
      var no = ri + 2;
      rows.push('<row r="' + no + '">' + r.map(function (v, i) {
        return (v === '' || v === null || v === undefined) ? '' : sel(hurufKolom(i) + no, v, sh.petunjuk ? gaya.petunjuk : gaya.teks);
      }).join('') + '</row>');
    });
    var views = sh.petunjuk ? '<sheetViews><sheetView workbookViewId="0"/></sheetViews>'
      : '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>';
    var validasi = '';
    var kunci = Object.keys(sh.pilihan || {});
    if (kunci.length) {
      validasi = '<dataValidations count="' + kunci.length + '">' + kunci.map(function (i) {
        var L = hurufKolom(Number(i));
        return '<dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="' + L + '2:' + L + '1000">' +
          '<formula1>"' + xmlEsc(sh.pilihan[i].join(',')) + '"</formula1></dataValidation>';
      }).join('') + '</dataValidations>';
    }
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<dimension ref="A1:' + hurufKolom(kolom - 1) + Math.max(1, rows.length) + '"/>' + views +
      '<sheetFormatPr defaultRowHeight="15"/>' + cols + '<sheetData>' + rows.join('') + '</sheetData>' + validasi +
      '<pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/></worksheet>';
  }

  /** Membuat berkas .xlsx dari daftar sheet. */
  function buatXlsx(sheets) {
    var ns = 'http://schemas.openxmlformats.org';
    var head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    var berkas = [
      { nama: '[Content_Types].xml', isi: head + '<Types xmlns="' + ns + '/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        sheets.map(function (s, i) {
          return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
        }).join('') + '</Types>' },
      { nama: '_rels/.rels', isi: head + '<Relationships xmlns="' + ns + '/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="' + ns + '/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { nama: 'xl/workbook.xml', isi: head + '<workbook xmlns="' + ns + '/spreadsheetml/2006/main" xmlns:r="' + ns + '/officeDocument/2006/relationships"><sheets>' +
        sheets.map(function (s, i) {
          return '<sheet name="' + xmlEsc(s.nama) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>';
        }).join('') + '</sheets></workbook>' },
      { nama: 'xl/_rels/workbook.xml.rels', isi: head + '<Relationships xmlns="' + ns + '/package/2006/relationships">' +
        sheets.map(function (s, i) {
          return '<Relationship Id="rId' + (i + 1) + '" Type="' + ns + '/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>';
        }).join('') +
        '<Relationship Id="rId' + (sheets.length + 1) + '" Type="' + ns + '/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { nama: 'xl/styles.xml', isi: head + '<styleSheet xmlns="' + ns + '/spreadsheetml/2006/main">' +
        '<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="13"/><name val="Calibri"/></font></fonts>' +
        '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
        '<fill><patternFill patternType="solid"><fgColor rgb="FFDCFCE7"/><bgColor indexed="64"/></patternFill></fill>' +
        '<fill><patternFill patternType="solid"><fgColor rgb="FFFDE68A"/><bgColor indexed="64"/></patternFill></fill></fills>' +
        '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>' +
        '<border><left style="thin"><color rgb="FFCBD5E1"/></left><right style="thin"><color rgb="FFCBD5E1"/></right><top style="thin"><color rgb="FFCBD5E1"/></top><bottom style="thin"><color rgb="FFCBD5E1"/></bottom><diagonal/></border></borders>' +
        '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
        '<cellXfs count="6">' +
        '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
        '<xf numFmtId="49" fontId="1" fillId="2" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>' +
        '<xf numFmtId="49" fontId="1" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>' +
        '<xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/>' +
        '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf>' +
        '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
        '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>' }
    ];
    sheets.forEach(function (s, i) { berkas.push({ nama: 'xl/worksheets/sheet' + (i + 1) + '.xml', isi: xmlSheet(s) }); });
    return buatZip(berkas);
  }

  function unduhXlsx(namaFile, sheets) {
    var blob = new Blob([buatXlsx(sheets)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = namaFile;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
  }

  /** Sheet "Petunjuk" berisi satu kalimat per baris. */
  function sheetPetunjuk(judul, kalimat) {
    return { nama: 'Petunjuk', judul: [judul], baris: kalimat.map(function (k) { return [k]; }), lebar: [110], petunjuk: true };
  }


  function unduhTemplatImpor() {
    var jenis = jenisImpor();
    var def = IMPOR_JENIS[jenis];
    var urut = { PENGGUNA: '1', KELAS: '2', MURID: '3', PENUGASAN: '4' }[jenis];
    var data;
    if (jenis === 'MURID') {
      var cols = importColumns();
      var sample = [
        { nis: '2026001', nisn: '0101234567', nama: 'Ahmad Fauzan', jenisKelamin: 'L', tempatLahir: 'Pekanbaru', tanggalLahir: '2010-05-17', agama: 'Islam', kelas: 'X-1', status: 'AKTIF', persetujuanOrtu: 'BELUM' },
        { nis: '2026002', nisn: '0101234568', nama: 'Aisyah Putri', jenisKelamin: 'P', tempatLahir: 'Pekanbaru', tanggalLahir: '2010-08-02', agama: 'Islam', kelas: 'X-2', status: 'AKTIF', persetujuanOrtu: 'BELUM' }
      ];
      var pilihan = {};
      var ijk = cols.indexOf('jenisKelamin');
      if (ijk !== -1) pilihan[ijk] = ['L', 'P'];
      data = {
        nama: 'Data', judul: cols, wajib: [cols.indexOf('nis'), cols.indexOf('nama')], pilihan: pilihan,
        baris: sample.map(function (s) { return cols.map(function (c) { return s[c] || ''; }); })
      };
    } else {
      data = {
        nama: 'Data', judul: def.templatJudul || def.kolom,
        wajib: def.templatWajib || def.wajib.map(function (k) { return def.kolom.indexOf(k); }),
        pilihan: def.templatPilihan || (jenis === 'KELAS' ? { 1: ['10', '11', '12'] } : {}),
        lebar: def.templatLebar || null, baris: def.contoh
      };
    }
    var petunjuk = [
      'Isi data mulai baris 2 pada sheet "Data". Satu sel untuk satu informasi.',
      'Jangan mengubah baris judul. Judul berwarna kuning wajib diisi.',
      'Hapus dua baris contoh sebelum mengunggah.',
      'Unggah berkas ini di SI-WALI: Pengaturan > Impor Data.',
      String(def.petunjuk).replace(/<[^>]+>/g, '')
    ];
    unduhXlsx(urut + '-templat-impor-' + jenis.toLowerCase() + '.xlsx', [data, sheetPetunjuk('TEMPLAT IMPOR ' + jenis + ' (urutan ' + urut + ')', petunjuk)]);
  }


  /** Grid berkas menjadi objek sesuai kolom jenis impor. */
  function barisImporDariGrid(jenis, grid) {
    if (jenis === 'MURID') return barisMuridDariGrid(grid);
    if (grid.length < 2) return { rows: [], error: grid.length ? 'Tidak ada baris data di bawah judul kolom.' : 'Berkas kosong.' };
    var def = IMPOR_JENIS[jenis];
    var peta = {};
    def.kolom.forEach(function (k) { peta[kunciKolom(k)] = k; });
    var dipakai = {};
    var adaKolomPeran = false;
    var header = grid[0].map(function (h) {
      var k = kunciKolom(h);
      if (jenis === 'PENGGUNA' && KOLOM_PERAN[k] && !dipakai['@' + KOLOM_PERAN[k]]) {
        dipakai['@' + KOLOM_PERAN[k]] = true;
        adaKolomPeran = true;
        return '@' + KOLOM_PERAN[k];
      }
      var key = peta[k] || (ALIAS_KOLOM[k] && def.kolom.indexOf(ALIAS_KOLOM[k]) !== -1 ? ALIAS_KOLOM[k] : '');
      if (!key || dipakai[key]) return '';
      dipakai[key] = true;
      return key;
    });
    var hilang = def.wajib.filter(function (k) { return header.indexOf(k) === -1 && !(k === 'peran' && adaKolomPeran); });
    if (hilang.length) return { rows: [], error: 'Kolom wajib tidak ada di baris judul: ' + hilang.join(', ') + '. Unduh templat untuk contoh.' };
    var rows = grid.slice(1).map(function (cells) {
      var obj = {};
      var peran = [];
      header.forEach(function (key, idx) {
        if (!key) return;
        var v = String(cells[idx] === undefined ? '' : cells[idx]).trim();
        if (key.charAt(0) === '@') {
          if (nilaiYa(v)) peran.push(key.slice(1));
          return;
        }
        if (/email/i.test(key)) v = v.toLowerCase();
        obj[key] = v;
      });
      if (peran.length) obj.peran = (obj.peran ? obj.peran.split(/[|,;\/]/).map(function (x) { return x.trim(); }).filter(String) : [])
        .concat(peran).filter(function (x, i, arr) { return arr.indexOf(x) === i; }).join('|');
      return obj;
    });
    var kosong = [];
    rows.forEach(function (r, i) {
      if (def.wajib.some(function (k) { return k !== 'nis' && !r[k]; })) kosong.push(i + 2);
    });
    return { rows: rows, error: kosong.length ? 'Baris ' + kosong.slice(0, 10).join(', ') + (kosong.length > 10 ? ', dan lainnya' : '') + ' belum lengkap. Baris itu akan dilaporkan gagal.' : '' };
  }

  function tampilPratinjauImpor(jenis, rows) {
    var kolom = kolomImpor(jenis).filter(function (k) { return rows.some(function (r) { return r[k]; }); });
    if (jenis === 'MURID' && rows.some(function (r) { return r.rombelId; })) kolom.push('rombelId');
    kolom = kolom.filter(function (k) { return k !== 'sandi'; });
    setText('impor-preview', rows.length + ' baris siap diimpor. Pratinjau 5 baris pertama:');
    byId('impor-preview-head').innerHTML = '<tr>' + kolom.map(function (k) {
      return '<th class="px-2 py-1 font-semibold">' + escapeHtml(k === 'rombelId' ? 'kelas (cocok)' : k) + '</th>';
    }).join('') + '</tr>';
    var namaKelas = {};
    (State.master ? State.master.rombel : []).forEach(function (r) { namaKelas[r.id] = r.nama; });
    byId('impor-preview-body').innerHTML = rows.slice(0, 5).map(function (r) {
      return '<tr>' + kolom.map(function (k) {
        var v = k === 'rombelId' ? (namaKelas[r.rombelId] || '') : r[k];
        return '<td class="px-2 py-1">' + escapeHtml(v || '') + '</td>';
      }).join('') + '</tr>';
    }).join('');
    show('impor-preview-wrapper');
  }

  function onImporFileChange(e) {
    var f = e.target.files && e.target.files[0];
    State.impor.rows = [];
    hide('impor-result');
    hide('impor-sandi-download-button');
    hide('impor-preview-wrapper');
    clearError('impor-error');
    byId('impor-submit-button').disabled = true;
    if (!f) return;
    var jenis = jenisImpor();
    var xlsx = /\.xlsx$/i.test(f.name);
    if (!xlsx && !/\.csv$/i.test(f.name)) {
      showError('impor-error', 'Gunakan berkas .xlsx atau .csv.');
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      showError('impor-error', 'Berkas terlalu besar (maksimum 5 MB).');
      return;
    }
    // Daftar kelas terbaru diperlukan untuk mencocokkan kolom kelas murid.
    var siapMaster = jenis === 'MURID' ? refreshMaster().catch(function () { return null; }) : Promise.resolve();
    var reader = new FileReader();
    var bacaGrid = new Promise(function (resolve, reject) {
      reader.onload = function () {
        if (xlsx) bacaXlsx(reader.result).then(resolve, reject);
        else resolve(parseCsv(String(reader.result || '')));
      };
      reader.onerror = function () { reject(new Error('Berkas gagal dibaca.')); };
      if (xlsx) reader.readAsArrayBuffer(f); else reader.readAsText(f, 'utf-8');
    });
    Promise.all([bacaGrid, siapMaster]).then(function (hasil) {
      var res = barisImporDariGrid(jenis, hasil[0]);
      State.impor.rows = res.rows;
      if (res.error) showError('impor-error', res.error);
      if (!res.rows.length) return;
      tampilPratinjauImpor(jenis, res.rows);
      byId('impor-submit-button').disabled = false;
    }).catch(function (err) {
      showError('impor-error', err.message || 'Berkas gagal dibaca.');
    });
  }

  function submitImpor() {
    var jenis = jenisImpor();
    var def = IMPOR_JENIS[jenis];
    var rows = State.impor.rows;
    if (!rows.length) {
      showError('impor-error', 'Pilih berkas lebih dulu.');
      return;
    }
    clearError('impor-error');
    hide('impor-result');
    hide('impor-sandi-download-button');
    State.impor.sandiBaru = [];
    var total = { berhasil: 0, gagal: [], info: [], muridDitambah: 0 };
    var potongan = [];
    for (var i = 0; i < rows.length; i += def.ukuran) potongan.push({ mulai: i, rows: rows.slice(i, i + def.ukuran) });
    setBusy('impor-submit-button', true, 'Mengimpor...');
    byId('impor-jenis').disabled = true;
    show('impor-progress');
    var langkah = Promise.resolve();
    potongan.forEach(function (pt) {
      langkah = langkah.then(function () {
        setText('impor-progress', 'Mengimpor baris ' + (pt.mulai + 1) + '–' + (pt.mulai + pt.rows.length) + ' dari ' + rows.length + '...');
        return api(def.aksi, { rows: pt.rows }).then(function (h) {
          total.berhasil += h.berhasil || 0;
          total.muridDitambah += h.muridDitambah || 0;
          (h.gagal || []).forEach(function (g) {
            total.gagal.push({ baris: pt.mulai + Number(g.baris) + 1, kunci: g.kunci || g.nis || '', pesan: g.pesan });
          });
          (h.info || []).forEach(function (t) { total.info.push(t); });
          (h.sandiBaru || []).forEach(function (x) { State.impor.sandiBaru.push(x); });
        });
      });
    });
    langkah.then(function () {
      selesaiImpor(jenis, total);
    }, function (err) {
      selesaiImpor(jenis, total);
      showError('impor-error', 'Impor berhenti: ' + (err.message || 'kesalahan server') + '. Baris sebelumnya sudah tersimpan. Impor ulang aman: data yang sama akan diperbarui.');
    });
  }

  function selesaiImpor(jenis, total) {
    setBusy('impor-submit-button', false);
    byId('impor-jenis').disabled = false;
    hide('impor-progress');
    var html = '<p class="font-medium text-emerald-700">' + total.berhasil + ' baris berhasil.' +
      (jenis === 'PENUGASAN' ? ' ' + total.muridDitambah + ' murid ditambahkan ke Guru Wali.' : '') + '</p>';
    if (total.info.length) {
      html += '<ul class="mt-2 list-disc space-y-0.5 pl-5 text-xs text-slate-600">' + total.info.map(function (t) { return '<li>' + escapeHtml(t) + '</li>'; }).join('') + '</ul>';
    }
    if (total.gagal.length) {
      html += '<p class="mt-2 font-medium text-red-700">' + total.gagal.length + ' baris gagal (nomor baris sesuai berkas):</p>' +
        '<ul class="mt-1 max-h-48 list-disc space-y-0.5 overflow-y-auto pl-5 text-xs">' + total.gagal.map(function (g) {
          return '<li>Baris ' + escapeHtml(g.baris) + (g.kunci ? ' (' + escapeHtml(g.kunci) + ')' : '') + ': ' + escapeHtml(g.pesan) + '</li>';
        }).join('') + '</ul>';
    }
    if (State.impor.sandiBaru.length) {
      html += '<p class="mt-2 font-medium text-amber-800">' + State.impor.sandiBaru.length +
        ' pengguna baru diberi sandi acak. Unduh daftarnya sekarang. Daftar ini tidak bisa diunduh ulang.</p>';
      show('impor-sandi-download-button');
    }
    var box = byId('impor-result');
    box.innerHTML = html;
    show(box);
    toast('Impor selesai: ' + total.berhasil + ' berhasil, ' + total.gagal.length + ' gagal.', total.gagal.length ? 'info' : 'success');
    if (jenis === 'PENGGUNA' || jenis === 'KELAS' || jenis === 'PENUGASAN') refreshMaster().catch(function () {});
  }

  function unduhDaftarSandi() {
    if (!State.impor.sandiBaru.length) return;
    unduhXlsx('sandi-sementara-siwali.xlsx', [{
      nama: 'Sandi', judul: ['nama', 'email', 'sandi sementara'], lebar: [32, 36, 20],
      baris: State.impor.sandiBaru.map(function (x) { return [x.nama, x.email, x.sandi]; })
    }]);
    toast('Bagikan sandi secara pribadi. Hapus berkas ini setelah semua guru masuk.', 'info');
  }


  /* -------------------------------------------------------------------
   * 16B. PERWALIAN KELAS (v1.5)
   *      Guru Wali memilih murid dampingan dari daftar per kelas.
   *      Murid yang sudah punya Guru Wali tidak bisa dipilih.
   *      Wali Kelas melihat sebaran Guru Wali di kelasnya.
   * ----------------------------------------------------------------- */

  function loadPerwalian() {
    var info = byId('perwalian-info');
    if (info) {
      info.textContent = hasRole('GURU_WALI')
        ? 'Centang murid yang Anda dampingi, lalu klik "Jadikan Dampingan Saya". Murid yang sudah punya Guru Wali tidak bisa dipilih.'
        : hasRole('WALI_KELAS')
          ? 'Sebaran Guru Wali untuk murid di kelas Anda.'
          : 'Sebaran Guru Wali per kelas.';
    }
    State.perwalian.dipilih = {};
    apiSafe('perwalian.kelas', { rombelId: getValue('perwalian-filter-rombel') }, 'Memuat perwalian...').then(function (data) {
      State.perwalian.data = data;
      var sel = byId('perwalian-filter-rombel');
      if (sel) {
        sel.innerHTML = data.rombel.map(function (r) {
          return '<option value="' + escapeHtml(r.id) + '">' + escapeHtml(r.nama) + '</option>';
        }).join('') || '<option value="">Belum ada kelas</option>';
        sel.value = data.rombelId || '';
      }
      renderPerwalian();
    }).catch(function () {});
  }

  function renderPerwalian() {
    var data = State.perwalian.data;
    if (!data) return;
    var boleh = !!data.bolehPilih;
    var rk = data.ringkasan;
    setText('perwalian-summary-total', String(rk.total));
    setText('perwalian-summary-terdampingi', String(rk.terdampingi));
    setText('perwalian-summary-belum', String(rk.belum));
    var wk = byId('perwalian-wali-kelas');
    if (wk) wk.textContent = data.rombelNama ? '· ' + data.rombelNama + (data.waliKelasNama ? ' · Wali Kelas: ' + data.waliKelasNama : '') : '';
    var sebaran = byId('perwalian-sebaran-list');
    if (sebaran) {
      sebaran.innerHTML = rk.perGuru.map(function (g) {
        return '<li class="badge ' + (g.saya ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700') + '">' +
          escapeHtml(g.nama) + ': ' + g.jumlah + ' murid</li>';
      }).join('') + (rk.belum ? '<li class="badge bg-amber-100 text-amber-800">Belum punya Guru Wali: ' + rk.belum + ' murid</li>' : '');
    }
    toggle('perwalian-sebaran-empty', !rk.perGuru.length && !rk.belum);
    toggle('perwalian-pilih-bar', boleh, 'flex');
    var head = byId('perwalian-head-pilih');
    if (head) head.style.display = boleh ? '' : 'none';

    var status = getValue('perwalian-filter-status');
    var q = getValue('perwalian-filter-search').toLowerCase();
    var list = data.murid.filter(function (m) {
      if (status === 'BELUM' && m.guruWaliNama) return false;
      if (status === 'SAYA' && !m.milikSaya) return false;
      if (status === 'LAIN' && (!m.guruWaliNama || m.milikSaya)) return false;
      return !q || (m.nama + ' ' + m.nis).toLowerCase().indexOf(q) !== -1;
    });
    var tbody = byId('perwalian-table-body');
    tbody.innerHTML = list.map(function (m) {
      var bebas = !m.guruWaliNama;
      var kolomPilih = boleh
        ? '<td class="px-4 py-3"><input type="checkbox" class="h-4 w-4 rounded border-slate-300" data-perwalian-murid="' + escapeHtml(m.id) + '"' +
          (bebas ? (State.perwalian.dipilih[m.id] ? ' checked' : '') : ' disabled' + (m.milikSaya ? ' checked' : '')) +
          ' aria-label="Pilih ' + escapeHtml(m.nama) + '"></td>'
        : '';
      var guru = m.milikSaya
        ? '<span class="badge bg-emerald-100 text-emerald-800">Dampingan Anda</span>'
        : bebas
          ? '<span class="badge bg-amber-100 text-amber-800">Belum ada</span>'
          : '<span class="text-slate-600">Di bawah perwalian <b>' + escapeHtml(m.guruWaliNama) + '</b></span>';
      var aksi = m.bisaDilepas
        ? '<button type="button" class="btn-secondary btn-sm" data-action="perwalian-lepas" data-id="' + escapeHtml(m.id) + '">Lepas</button>'
        : '';
      return '<tr class="' + (!bebas && !m.milikSaya && boleh ? 'bg-slate-50 text-slate-500' : 'hover:bg-slate-50') + '">' + kolomPilih +
        '<td class="px-4 py-3 text-sm">' + escapeHtml(m.nis || '-') + '</td>' +
        '<td class="px-4 py-3 text-sm font-medium">' + escapeHtml(m.nama) + '</td>' +
        '<td class="px-4 py-3 text-sm">' + escapeHtml(m.jenisKelamin || '-') + '</td>' +
        '<td class="px-4 py-3 text-sm">' + guru + '</td>' +
        '<td class="whitespace-nowrap px-4 py-3 text-right text-sm">' + aksi + '</td></tr>';
    }).join('');
    toggle('perwalian-empty-state', !list.length);
    updatePerwalianPilih();
  }

  function updatePerwalianPilih() {
    var n = Object.keys(State.perwalian.dipilih).filter(function (k) { return State.perwalian.dipilih[k]; }).length;
    var btn = byId('perwalian-pilih-button');
    if (btn) {
      btn.textContent = 'Jadikan Dampingan Saya (' + n + ')';
      btn.disabled = n === 0;
    }
    var data = State.perwalian.data;
    var bebas = data ? data.murid.filter(function (m) { return !m.guruWaliNama; }) : [];
    var semua = byId('perwalian-pilih-semua');
    if (semua) {
      semua.disabled = !bebas.length;
      semua.checked = bebas.length > 0 && bebas.every(function (m) { return State.perwalian.dipilih[m.id]; });
    }
  }

  function onPerwalianTableChange(e) {
    var id = e.target.getAttribute('data-perwalian-murid');
    if (!id || e.target.disabled) return;
    State.perwalian.dipilih[id] = e.target.checked;
    updatePerwalianPilih();
  }

  function onPerwalianPilihSemua(e) {
    var data = State.perwalian.data;
    if (!data) return;
    data.murid.forEach(function (m) { if (!m.guruWaliNama) State.perwalian.dipilih[m.id] = e.target.checked; });
    renderPerwalian();
  }

  function submitPerwalianPilih() {
    var ids = Object.keys(State.perwalian.dipilih).filter(function (k) { return State.perwalian.dipilih[k]; });
    if (!ids.length) return;
    setBusy('perwalian-pilih-button', true, 'Menyimpan...');
    api('perwalian.pilih', { muridIds: ids }).then(function (h) {
      setBusy('perwalian-pilih-button', false);
      if (h.dipilih) toast(h.dipilih + ' murid menjadi dampingan Anda.', 'success');
      if (h.ditolak.length) {
        toast(h.ditolak.length + ' murid tidak bisa dipilih: ' + h.ditolak.map(function (d) { return d.nama + ' (' + d.alasan + ')'; }).join('; '), 'error');
      }
      refreshDampingan().catch(function () {});
      loadPerwalian();
    }, function (err) {
      setBusy('perwalian-pilih-button', false);
      toast(err.message, 'error');
    });
  }

  function lepasPerwalian(muridId) {
    var data = State.perwalian.data;
    var m = data ? data.murid.filter(function (x) { return x.id === muridId; })[0] : null;
    confirmDialog('Lepas Murid', 'Lepaskan ' + (m ? m.nama : 'murid ini') + ' dari daftar dampingan Anda?', 'Lepas').then(function (ya) {
      if (!ya) return;
      apiSafe('perwalian.lepas', { muridId: muridId }, 'Menyimpan...').then(function () {
        toast('Murid dilepas dari dampingan Anda.', 'success');
        State.muridDampingan = State.muridDampingan.filter(function (x) { return x.id !== muridId; });
        refreshDampingan().catch(function () {});
        loadPerwalian();
      }).catch(function () {});
    });
  }

  /* -------------------------------------------------------------------
   * 16C. JURNAL TUGAS SISWA (v1.6)
   *      Guru Wali memberi satu tugas per hari untuk semua murid dampingan,
   *      lalu mencentang murid yang sudah mengerjakan. Murid yang tidak
   *      dicentang ditembuskan ke Wali Kelas. Wali Kelas mencatat tindak
   *      lanjut. Rekap per murid diunduh sebagai PDF berkop.
   * ----------------------------------------------------------------- */

  function geserTanggal(iso, hari) {
    var p = String(iso || todayStr()).split('-');
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    d.setDate(d.getDate() + hari);
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }

  function namaHari(iso) {
    var p = String(iso || '').split('-');
    if (p.length !== 3) return '';
    var hari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    return hari[new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])).getDay()];
  }

  function teksTindakLanjut(list) {
    if (!list || !list.length) return '<span class="text-slate-400">Belum ada</span>';
    return '<ul class="space-y-1">' + list.map(function (t) {
      return '<li><span class="badge bg-emerald-100 text-emerald-800">' + escapeHtml(t.tindakan) + '</span>' +
        (t.catatan ? ' <span class="text-slate-600">' + escapeHtml(t.catatan) + '</span>' : '') +
        '<span class="block text-xs text-slate-400">' + escapeHtml(t.olehNama) + ' · ' + escapeHtml(formatWaktu(t.pada)) + '</span></li>';
    }).join('') + '</ul>';
  }

  function loadTugas() {
    if (hasRole('GURU_WALI')) {
      if (!getValue('tugas-tanggal')) setValue('tugas-tanggal', todayStr());
      var rekapAktif = byId('tugas-panel-rekap') && !byId('tugas-panel-rekap').classList.contains('hidden');
      var belumAktif = byId('tugas-panel-belum') && !byId('tugas-panel-belum').classList.contains('hidden');
      if (rekapAktif) loadTugasRekap(); else if (belumAktif) loadTugasBelum(); else loadTugasHari();
    } else {
      var ktAktif = hasAnyRole(['KEPALA_SEKOLAH', 'WAKAKUR']) && byId('tugas-wk-panel-keterlaksanaan') &&
        !byId('tugas-wk-panel-keterlaksanaan').classList.contains('hidden');
      if (ktAktif) loadTugasKeterlaksanaan(); else loadTugasTembusan();
    }
  }

  /** Lencana kategori tugas (v1.8). */
  function badgeKategori(kode, label) {
    var warna = kode === 'TKA' ? 'bg-sky-100 text-sky-800' : (kode === 'UTBK' ? 'bg-violet-100 text-violet-800' : 'bg-slate-100 text-slate-600');
    return '<span class="badge ' + warna + '">' + escapeHtml(label || 'Tanpa kategori') + '</span>';
  }

  /* --- Guru Wali: tugas harian --- */

  function loadTugasHari() {
    var tanggal = getValue('tugas-tanggal') || todayStr();
    clearError('tugas-form-error');
    return apiSafe('tugas.hari', { tanggal: tanggal }, 'Memuat tugas...').then(function (data) {
      State.tugas.hari = data;
      renderTugasHari();
    }).catch(function () {});
  }

  /** v1.9: isi pilihan subtes sesuai TKA/UTBK. */
  function isiSubtes(kategori, pilih) {
    var sel = byId('tugas-form-subtes');
    if (!sel) return;
    var data = State.tugas.hari;
    var daftar = data && data.subtes ? data.subtes[kategori] : null;
    if (!daftar) {
      sel.innerHTML = '<option value="">Pilih TKA atau UTBK dulu</option>';
      sel.disabled = true;
      return;
    }
    var kelompok = [];
    daftar.forEach(function (s) { if (kelompok.indexOf(s.kelompok) === -1) kelompok.push(s.kelompok); });
    sel.innerHTML = '<option value="">Pilih subtes</option>' + kelompok.map(function (k) {
      return '<optgroup label="' + escapeHtml(k) + '">' + daftar.filter(function (s) { return s.kelompok === k; }).map(function (s) {
        return '<option value="' + escapeHtml(s.kode) + '">' + escapeHtml(s.label) + '</option>';
      }).join('') + '</optgroup>';
    }).join('');
    sel.disabled = false;
    sel.value = pilih || '';
  }

  /** Teks keterangan jumlah soal dikerjakan dibanding yang ditugaskan. */
  function keteranganSoal(nilai, target) {
    if (!target || nilai === '' || nilai === null || nilai === undefined) return '<span class="text-slate-400">-</span>';
    var d = Number(nilai) - target;
    if (d < 0) return '<span class="badge bg-amber-100 text-amber-800">Kurang ' + (-d) + '</span>';
    if (d > 0) return '<span class="badge bg-sky-100 text-sky-800">Lebih ' + d + '</span>';
    return '<span class="badge bg-emerald-100 text-emerald-800">Sesuai</span>';
  }

  /** Nama tugas ringkas: subtes, materi, dan jumlah soal. */
  function namaTugasPendek(x) {
    var teks = escapeHtml(x.subtesLabel || '');
    if (x.judul && x.judul !== x.subtesLabel) teks += (teks ? ': ' : '') + escapeHtml(x.judul);
    if (x.jumlahSoal) teks += ' <span class="text-xs text-slate-500">(' + x.jumlahSoal + ' soal)</span>';
    return teks;
  }

  function renderTugasHari() {
    var data = State.tugas.hari;
    if (!data) return;
    var t = data.tugas;
    var label = namaHari(data.tanggal) + ', ' + formatTanggal(data.tanggal) +
      (data.tanggal === data.hariIni ? ' (hari ini)' : (data.tanggal > data.hariIni ? ' (akan datang)' : ''));
    var lbl = byId('tugas-tanggal-label');
    if (lbl) lbl.textContent = label;
    var title = byId('tugas-form-title');
    if (title) title.textContent = t ? 'Tugas ' + label : 'Buat Tugas untuk ' + label;
    var kategori = byId('tugas-form-kategori');
    kategori.innerHTML = '<option value="">Pilih: soal TKA atau soal UTBK</option>' + data.kategori.map(function (k) {
      return '<option value="' + escapeHtml(k.kode) + '">' + escapeHtml(k.label) + '</option>';
    }).join('');
    kategori.value = t ? (t.kategori || '') : '';
    isiSubtes(kategori.value, t ? t.subtes : '');
    setValue('tugas-form-jumlah-soal', t && t.jumlahSoal ? String(t.jumlahSoal) : '');
    setValue('tugas-form-id', t ? t.id : '');
    setValue('tugas-form-judul', t && t.judul !== t.subtesLabel ? t.judul : '');
    setValue('tugas-form-uraian', t ? t.uraian : '');
    var save = byId('tugas-form-save-button');
    if (save) save.textContent = t ? 'Simpan Perubahan' : 'Simpan Tugas';
    toggle('tugas-form-hapus-button', !!t);

    State.tugas.centang = {};
    State.tugas.terlambat = {};
    State.tugas.selesai = {};
    State.tugas.soal = {};
    toggle('tugas-cek-card', !!t);
    toggle('tugas-cek-empty', !t);
    if (!t) return;
    data.murid.forEach(function (m) {
      State.tugas.centang[m.id] = m.status === 'SUDAH';
      State.tugas.terlambat[m.id] = !!m.terlambat;
      State.tugas.selesai[m.id] = m.selesai || '';
      State.tugas.soal[m.id] = m.soal === '' || m.soal === undefined ? '' : String(m.soal);
    });
    var info = byId('tugas-cek-info');
    if (!data.bolehCek) {
      info.textContent = 'Centang hasil kerja bisa diisi mulai ' + formatTanggal(data.tanggal) + '.';
      show(info);
    } else if (!data.murid.length) {
      info.textContent = 'Belum ada murid dampingan. Pilih murid di menu Perwalian Kelas.';
      show(info);
    } else {
      hide(info);
    }
    var nonaktif = !data.bolehCek;
    var target = t.jumlahSoal || 0;
    byId('tugas-cek-table-body').innerHTML = data.murid.map(function (m) {
      var sudah = m.status === 'SUDAH';
      var badge = sudah ? (m.terlambat ? '<span class="badge bg-amber-100 text-amber-800">Terlambat' + (m.hariTerlambat ? ' ' + m.hariTerlambat + ' hari' : '') + '</span>' : '<span class="badge bg-emerald-100 text-emerald-800">Sudah</span>')
        : (m.status === 'BELUM' ? '<span class="badge bg-red-100 text-red-700">Belum</span>' : '');
      var mati = nonaktif || !sudah;
      return '<tr class="hover:bg-slate-50">' +
        '<td class="px-4 py-3"><input type="checkbox" class="h-5 w-5 rounded border-slate-300 text-brand-600" data-tugas-murid="' + escapeHtml(m.id) + '"' +
        (sudah ? ' checked' : '') + (nonaktif ? ' disabled' : '') + ' aria-label="' + escapeHtml(m.nama) + ' sudah mengerjakan"></td>' +
        '<td class="px-4 py-3"><input type="date" class="form-input w-40 py-1.5 text-sm" data-tugas-selesai="' + escapeHtml(m.id) + '" value="' +
        escapeHtml(State.tugas.selesai[m.id]) + '" min="' + escapeHtml(t.tanggal) + '" max="' + escapeHtml(data.hariIni) + '"' + (mati ? ' disabled' : '') +
        ' aria-label="Tanggal dikumpulkan ' + escapeHtml(m.nama) + '"><span class="mt-1 block text-xs" data-tugas-telat="' + escapeHtml(m.id) + '">' +
        (sudah ? teksTelat(m.id) : '') + '</span></td>' +
        '<td class="px-4 py-3 text-sm"><span class="font-medium">' + escapeHtml(m.nama) + '</span> ' + badge +
        '<span class="block text-xs text-slate-500">NIS ' + escapeHtml(m.nis || '-') + '</span></td>' +
        '<td class="px-4 py-3 text-sm">' + escapeHtml(m.rombelNama) + '</td>' +
        '<td class="px-4 py-3"><input type="number" min="1" max="1000" step="1" inputmode="numeric" class="form-input w-24 py-1.5 text-sm" data-tugas-soal="' + escapeHtml(m.id) + '" value="' +
        escapeHtml(State.tugas.soal[m.id]) + '"' + (mati ? ' disabled' : '') + ' aria-label="Jumlah soal dikerjakan ' + escapeHtml(m.nama) + '"></td>' +
        '<td class="px-4 py-3 text-sm" data-tugas-ket="' + escapeHtml(m.id) + '">' + (sudah ? keteranganSoal(State.tugas.soal[m.id], target) : '<span class="text-slate-400">-</span>') + '</td>' +
        '<td class="px-4 py-3"><input type="text" maxlength="500" class="form-input py-1.5 text-sm" data-tugas-catatan="' + escapeHtml(m.id) + '" value="' +
        escapeHtml(m.catatan) + '" placeholder="Misal: sakit, izin"' + (nonaktif ? ' disabled' : '') + '></td>' +
        '<td class="px-4 py-3 text-sm">' + (m.status === 'BELUM' ? teksTindakLanjut(m.tindakLanjut) : '<span class="text-slate-400">-</span>') + '</td></tr>';
    }).join('');
    byId('tugas-cek-save-button').disabled = nonaktif || !data.murid.length;
    byId('tugas-cek-semua-button').disabled = nonaktif;
    byId('tugas-cek-kosongkan-button').disabled = nonaktif;
    updateTugasRingkasan();
  }

  /** v1.10: status keterlambatan satu murid dari tanggal dikumpulkan. */
  function hariTelat(id) {
    var data = State.tugas.hari;
    if (!data || !data.tugas) return 0;
    var tgl = State.tugas.selesai[id];
    if (!tgl) return State.tugas.terlambat[id] ? null : 0;
    return Math.max(0, selisihHari(data.tugas.tanggal, tgl));
  }

  function teksTelat(id) {
    var h = hariTelat(id);
    if (h === null) return '<span class="text-amber-700">Terlambat (tanggal lama tidak tercatat)</span>';
    if (h > 0) return '<span class="text-amber-700">Terlambat ' + h + ' hari</span>';
    return '<span class="text-emerald-700">Tepat waktu</span>';
  }

  /** Selisih hari dua tanggal yyyy-mm-dd (b - a). */
  function selisihHari(a, b) {
    var pa = String(a).split('-').map(Number);
    var pb = String(b).split('-').map(Number);
    if (pa.length !== 3 || pb.length !== 3) return 0;
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
  }

  function updateTugasRingkasan() {
    var data = State.tugas.hari;
    if (!data || !data.tugas) return;
    var total = data.murid.length;
    var dicentang = data.murid.filter(function (m) { return State.tugas.centang[m.id]; }).length;
    var terlambat = data.murid.filter(function (m) { return State.tugas.centang[m.id] && hariTelat(m.id) !== 0; }).length;
    var teks = 'Dicentang ' + dicentang + ' dari ' + total + ' murid' + (terlambat ? ' (' + terlambat + ' terlambat)' : '') + '.';
    if (data.tugas.jumlahSoal) {
      var soal = 0;
      data.murid.forEach(function (m) {
        if (State.tugas.centang[m.id]) soal += Number(State.tugas.soal[m.id]) || 0;
      });
      teks += ' Soal dikerjakan ' + soal + ' dari ' + (data.tugas.jumlahSoal * total) + '.';
    }
    if (data.tugas.dicekPada) {
      teks += ' Tersimpan ' + formatWaktu(data.tugas.dicekPada) + ': ' + data.tugas.sudah + ' sudah, ' + data.tugas.belum + ' belum.';
    } else {
      teks += ' Centang belum disimpan.';
    }
    setText('tugas-cek-ringkasan', teks);
  }

  function gantiTanggalTugas(iso) {
    setValue('tugas-tanggal', iso);
    loadTugasHari();
  }

  function submitTugas(e) {
    e.preventDefault();
    clearError('tugas-form-error');
    var payload = {
      id: getValue('tugas-form-id'),
      tanggal: getValue('tugas-tanggal') || todayStr(),
      kategori: getValue('tugas-form-kategori'),
      subtes: getValue('tugas-form-subtes'),
      jumlahSoal: getValue('tugas-form-jumlah-soal'),
      judul: getValue('tugas-form-judul'),
      uraian: getValue('tugas-form-uraian')
    };
    if (!payload.kategori) {
      showError('tugas-form-error', 'Pilih tugas: Pengerjaan Soal TKA atau Pengerjaan Soal UTBK.');
      return;
    }
    if (!payload.subtes) {
      showError('tugas-form-error', 'Pilih subtes yang dikerjakan.');
      return;
    }
    var n = Number(payload.jumlahSoal);
    if (!payload.jumlahSoal || !isFinite(n) || n < 1 || n > 500 || Math.floor(n) !== n) {
      showError('tugas-form-error', 'Isi jumlah soal yang ditugaskan (1–500).');
      return;
    }
    setBusy('tugas-form-save-button', true, 'Menyimpan...');
    api('tugas.simpan', payload).then(function (res) {
      setBusy('tugas-form-save-button', false);
      toast(res.baru ? 'Tugas tersimpan. Sekarang centang murid yang sudah mengerjakan.' : 'Perubahan tugas tersimpan.', 'success');
      loadTugasHari();
    }, function (err) {
      setBusy('tugas-form-save-button', false);
      showError('tugas-form-error', err.message);
    });
  }

  function hapusTugas() {
    var data = State.tugas.hari;
    if (!data || !data.tugas) return;
    confirmDialog('Hapus Tugas', 'Hapus tugas "' + data.tugas.judul + '" beserta centangnya?', 'Hapus').then(function (ya) {
      if (!ya) return;
      apiSafe('tugas.hapus', { tugasId: data.tugas.id }, 'Menghapus...').then(function () {
        toast('Tugas dihapus.', 'success');
        loadTugasHari();
      }).catch(function () {});
    });
  }

  function elCek(attr, id) {
    return document.querySelector('#tugas-cek-table-body [' + attr + '="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]');
  }

  /** Mengatur satu baris: sudah/tidak, terlambat, dan jumlah soal. */
  function setCentangMurid(id, nilai) {
    var data = State.tugas.hari;
    if (!data || !data.tugas) return;
    var m = data.murid.filter(function (x) { return x.id === id; })[0];
    var target = data.tugas.jumlahSoal || 0;
    State.tugas.centang[id] = nilai;
    var cb = elCek('data-tugas-murid', id);
    if (cb) cb.checked = nilai;
    var tgl = elCek('data-tugas-selesai', id);
    var telat = elCek('data-tugas-telat', id);
    var soal = elCek('data-tugas-soal', id);
    if (nilai) {
      // v1.10: murid yang baru dicentang dianggap mengumpulkan hari ini.
      // Bila hari ini lewat dari tanggal tugas, otomatis tercatat terlambat. Tanggal bisa diubah.
      if (!State.tugas.selesai[id] && !(m && m.status === 'SUDAH')) {
        State.tugas.selesai[id] = data.hariIni < data.tugas.tanggal ? data.tugas.tanggal : data.hariIni;
      }
      if (!State.tugas.soal[id] && target) State.tugas.soal[id] = String(target);
    } else {
      State.tugas.selesai[id] = m && m.status === 'SUDAH' ? (m.selesai || '') : '';
      State.tugas.soal[id] = '';
    }
    if (tgl) { tgl.disabled = !nilai; tgl.value = nilai ? State.tugas.selesai[id] : ''; }
    if (telat) telat.innerHTML = nilai ? teksTelat(id) : '';
    if (soal) { soal.disabled = !nilai; soal.value = State.tugas.soal[id]; }
    var ket = elCek('data-tugas-ket', id);
    if (ket) ket.innerHTML = nilai ? keteranganSoal(State.tugas.soal[id], target) : '<span class="text-slate-400">-</span>';
  }

  function onTugasCekChange(e) {
    var id = e.target.getAttribute('data-tugas-murid');
    if (id) {
      setCentangMurid(id, e.target.checked);
      updateTugasRingkasan();
      return;
    }
    var sid = e.target.getAttribute('data-tugas-selesai');
    if (sid) {
      State.tugas.selesai[sid] = e.target.value;
      // Tanggal baru menggantikan tanda terlambat lama.
      State.tugas.terlambat[sid] = false;
      var telat = elCek('data-tugas-telat', sid);
      if (telat) telat.innerHTML = teksTelat(sid);
      updateTugasRingkasan();
    }
  }

  function onTugasSoalInput(e) {
    var id = e.target.getAttribute('data-tugas-soal');
    if (!id) return;
    var data = State.tugas.hari;
    State.tugas.soal[id] = e.target.value.trim();
    var ket = elCek('data-tugas-ket', id);
    if (ket && data && data.tugas) ket.innerHTML = keteranganSoal(State.tugas.soal[id], data.tugas.jumlahSoal || 0);
    updateTugasRingkasan();
  }

  function setSemuaCentang(nilai) {
    document.querySelectorAll('#tugas-cek-table-body [data-tugas-murid]').forEach(function (cb) {
      if (cb.disabled) return;
      setCentangMurid(cb.getAttribute('data-tugas-murid'), nilai);
    });
    updateTugasRingkasan();
  }

  function simpanCentangTugas() {
    var data = State.tugas.hari;
    if (!data || !data.tugas) return;
    var sudah = [];
    var selesai = {};
    var soal = {};
    var catatan = {};
    var salah = '';
    var salahTgl = '';
    data.murid.forEach(function (m) {
      if (!State.tugas.centang[m.id]) return;
      sudah.push(m.id);
      var tgl = State.tugas.selesai[m.id];
      if (tgl) {
        if (tgl < data.tugas.tanggal || tgl > data.hariIni) salahTgl = salahTgl || m.nama;
        selesai[m.id] = tgl;
      }
      var v = State.tugas.soal[m.id];
      if (v !== '' && v !== undefined) {
        var n = Number(v);
        if (!isFinite(n) || n < 1 || n > 1000 || Math.floor(n) !== n) salah = salah || m.nama;
        soal[m.id] = n;
      }
    });
    if (salah) {
      toast('Jumlah soal untuk ' + salah + ' harus bilangan bulat 1–1000.', 'error');
      return;
    }
    if (salahTgl) {
      toast('Tanggal dikumpulkan ' + salahTgl + ' harus antara tanggal tugas dan hari ini.', 'error');
      return;
    }
    document.querySelectorAll('#tugas-cek-table-body [data-tugas-catatan]').forEach(function (inp) {
      var v = inp.value.trim();
      if (v) catatan[inp.getAttribute('data-tugas-catatan')] = v;
    });
    var belum = data.murid.length - sudah.length;
    var kirim = function () {
      setBusy('tugas-cek-save-button', true, 'Menyimpan...');
      api('tugas.cek', { tugasId: data.tugas.id, sudah: sudah, selesai: selesai, soal: soal, catatan: catatan }).then(function (res) {
        setBusy('tugas-cek-save-button', false);
        toast('Centang tersimpan: ' + res.sudah + ' sudah' + (res.terlambat ? ' (' + res.terlambat + ' terlambat)' : '') + ', ' + res.belum + ' belum.' +
          (res.soalTarget ? ' Soal dikerjakan ' + res.soalDikerjakan + ' dari ' + res.soalTarget + '.' : '') +
          (res.belum ? ' Tembusan terkirim ke ' + res.waliKelasDitembusi + ' wali kelas.' : ''), 'success');
        loadTugasHari();
      }, function (err) {
        setBusy('tugas-cek-save-button', false);
        toast(err.message, 'error');
      });
    };
    if (!belum) { kirim(); return; }
    confirmDialog('Simpan Centang', belum + ' murid belum mengerjakan. Nama mereka akan ditembuskan ke Wali Kelas masing-masing. Lanjutkan?', 'Simpan').then(function (ya) {
      if (ya) kirim();
    });
  }

  /* --- Guru Wali: rekap per murid --- */

  function loadTugasRekap() {
    var payload = { dari: getValue('tugas-rekap-dari'), sampai: getValue('tugas-rekap-sampai'), kategori: getValue('tugas-rekap-kategori') };
    if (payload.dari && payload.sampai && payload.dari > payload.sampai) {
      toast('Tanggal "Dari" harus sebelum tanggal "Sampai".', 'error');
      return Promise.resolve();
    }
    globalLoading(true, 'Memuat rekap...');
    return Promise.all([api('tugas.rekap', payload), api('tugas.riwayat', payload)]).then(function (hasil) {
      globalLoading(false);
      State.tugas.rekap = hasil[0];
      State.tugas.riwayat = hasil[1];
      renderTugasRekap();
    }, function (err) {
      globalLoading(false);
      toast(err.message, 'error');
    });
  }

  function renderTugasRekap() {
    var rekap = State.tugas.rekap;
    if (!rekap) return;
    var periode = rekap.dari || rekap.sampai
      ? 'Periode ' + (rekap.dari ? formatTanggal(rekap.dari) : 'awal') + ' s.d. ' + (rekap.sampai ? formatTanggal(rekap.sampai) : 'sekarang')
      : 'Semester ' + rekap.semester + ' (semester aktif)';
    var perKat = (rekap.jumlahPerKategori || []).map(function (k) { return k.label + ' ' + k.jumlah; }).join(', ');
    setText('tugas-rekap-periode', periode + ' · ' + rekap.jumlahTugas + ' tugas sudah dicentang' + (perKat ? ' (' + perKat + ')' : '') +
      '. Kosongkan tanggal untuk melihat semester aktif.');
    var selKat = function (pk) {
      if (!pk || !pk.total) return '<span class="text-slate-400">-</span>';
      return pk.sudah + '/' + pk.total;
    };
    var hanyaBelum = byId('tugas-rekap-hanya-belum').checked;
    var list = rekap.murid.filter(function (m) { return !hanyaBelum || m.belum > 0; });
    byId('tugas-rekap-table-body').innerHTML = list.map(function (m) {
      var tanggal = m.belumList.map(function (b) {
        return '<span class="mb-1 mr-1 inline-block rounded bg-red-50 px-1.5 py-0.5 text-xs text-red-700" title="' + escapeHtml(b.namaTugas) + '">' +
          escapeHtml(formatTanggal(b.tanggal)) + (b.tindakLanjut.length ? ' &#10003;' : '') + '</span>';
      }).join('') || '<span class="text-slate-400">-</span>';
      var persen = m.persen === null ? '-' : m.persen + '%';
      var dipilih = !!State.tugas.pilihRekap[m.id];
      return '<tr class="hover:bg-slate-50">' +
        '<td class="px-4 py-3"><input type="checkbox" class="h-4 w-4 rounded border-slate-300 text-brand-600" data-rekap-pilih="' +
          escapeHtml(m.id) + '" aria-label="Pilih ' + escapeHtml(m.nama) + '"' + (dipilih ? ' checked' : '') + '></td>' +
        '<td class="px-4 py-3 text-sm"><span class="font-medium">' + escapeHtml(m.nama) + '</span>' +
        '<span class="block text-xs text-slate-500">NIS ' + escapeHtml(m.nis || '-') + ' · ' + escapeHtml(m.rombelNama) + '</span></td>' +
        '<td class="px-4 py-3 text-center text-sm">' + m.total + '</td>' +
        '<td class="px-4 py-3 text-center text-sm text-emerald-700">' + m.tepat + '</td>' +
        '<td class="px-4 py-3 text-center text-sm text-amber-600">' + m.terlambat + (m.hariTerlambat ? '<span class="block text-xs">' + m.hariTerlambat + ' hari</span>' : '') + '</td>' +
        '<td class="px-4 py-3 text-center text-sm font-semibold ' + (m.belum ? 'text-red-700' : 'text-slate-500') + '">' + m.belum + '</td>' +
        '<td class="px-4 py-3 text-center text-sm">' + persen + '</td>' +
        '<td class="px-4 py-3 text-center text-sm">' + (m.soalTarget ? m.soalDikerjakan + ' / ' + m.soalTarget +
          '<span class="block">' + keteranganSoal(m.soalDikerjakan, m.soalTarget) + '</span>' : '-') + '</td>' +
        '<td class="px-4 py-3 text-center text-sm">' + selKat(m.perKategori && m.perKategori.TKA) + '</td>' +
        '<td class="px-4 py-3 text-center text-sm">' + selKat(m.perKategori && m.perKategori.UTBK) + '</td>' +
        '<td class="max-w-xs px-4 py-3">' + tanggal + '</td>' +
        '<td class="whitespace-nowrap px-4 py-3 text-right"><button type="button" class="btn-secondary btn-sm" data-action="tugas-rekap-pdf" data-id="' +
        escapeHtml(m.id) + '"' + (m.total ? '' : ' disabled') + '>Unduh PDF</button></td></tr>';
    }).join('');
    toggle('tugas-rekap-empty', !list.length);
    perbaruiPilihRekap();
    var riwayat = State.tugas.riwayat || [];
    byId('tugas-riwayat-table-body').innerHTML = riwayat.map(function (t) {
      return '<tr class="hover:bg-slate-50">' +
        '<td class="whitespace-nowrap px-4 py-3 text-sm">' + escapeHtml(namaHari(t.tanggal) + ', ' + formatTanggal(t.tanggal)) + '</td>' +
        '<td class="px-4 py-3 text-sm">' + badgeKategori(t.kategori, t.kategoriLabel) + ' ' + escapeHtml(t.subtesLabel || '') +
          (t.jumlahSoal ? ' <span class="text-xs text-slate-500">(' + t.jumlahSoal + ' soal)</span>' : '') + '</td>' +
        '<td class="px-4 py-3 text-sm">' + (t.judul && t.judul !== t.subtesLabel ? escapeHtml(t.judul) : '<span class="text-slate-400">-</span>') + '</td>' +
        '<td class="px-4 py-3 text-center text-sm">' + (t.dicek ? t.sudah + (t.terlambat ? '<span class="block text-xs text-amber-600">' + t.terlambat + ' terlambat</span>' : '') : '-') + '</td>' +
        '<td class="px-4 py-3 text-center text-sm">' + (t.dicek ? t.belum : '<span class="badge bg-amber-100 text-amber-800">Belum dicentang</span>') + '</td>' +
        '<td class="px-4 py-3 text-right"><button type="button" class="btn-secondary btn-sm" data-action="tugas-buka" data-id="' + escapeHtml(t.tanggal) + '">Buka</button></td></tr>';
    }).join('');
    toggle('tugas-riwayat-empty', !riwayat.length);
  }

  function unduhRekapTugas(muridId) {
    generatePdf({
      jenis: 'REKAP_TUGAS', muridId: muridId, kategori: getValue('tugas-rekap-kategori'),
      dari: getValue('tugas-rekap-dari'), sampai: getValue('tugas-rekap-sampai')
    }, 'Rekap tugas').catch(function () {});
  }

  /* --- v1.11: cetak rekap tugas untuk murid terpilih atau semua murid dampingan --- */
  function idRekapTampil() {
    return Array.prototype.map.call(document.querySelectorAll('#tugas-rekap-table-body [data-rekap-pilih]'), function (el) {
      return el.getAttribute('data-rekap-pilih');
    });
  }

  function idRekapTerpilih() {
    var pilih = State.tugas.pilihRekap || {};
    var ada = {};
    ((State.tugas.rekap && State.tugas.rekap.murid) || []).forEach(function (m) { ada[m.id] = true; });
    return Object.keys(pilih).filter(function (id) { return pilih[id] && ada[id]; });
  }

  function perbaruiPilihRekap() {
    var terpilih = idRekapTerpilih();
    var tampil = idRekapTampil();
    var nTampilDipilih = tampil.filter(function (id) { return State.tugas.pilihRekap[id]; }).length;
    var semua = byId('tugas-rekap-pilih-semua');
    if (semua) {
      semua.checked = tampil.length > 0 && nTampilDipilih === tampil.length;
      semua.indeterminate = nTampilDipilih > 0 && nTampilDipilih < tampil.length;
    }
    var btn = byId('tugas-rekap-cetak-pilih-button');
    if (btn) {
      btn.disabled = !terpilih.length;
      btn.textContent = 'Cetak Terpilih (' + terpilih.length + ')';
    }
    var btnSemua = byId('tugas-rekap-cetak-semua-button');
    if (btnSemua) btnSemua.disabled = !((State.tugas.rekap && State.tugas.rekap.murid) || []).length;
  }

  function onRekapPilihChange(e) {
    var el = e.target.closest('[data-rekap-pilih]');
    if (!el) return;
    var id = el.getAttribute('data-rekap-pilih');
    if (el.checked) State.tugas.pilihRekap[id] = true;
    else delete State.tugas.pilihRekap[id];
    perbaruiPilihRekap();
  }

  function onRekapPilihSemua() {
    var semua = byId('tugas-rekap-pilih-semua');
    var centang = !!(semua && semua.checked);
    idRekapTampil().forEach(function (id) {
      if (centang) State.tugas.pilihRekap[id] = true;
      else delete State.tugas.pilihRekap[id];
    });
    document.querySelectorAll('#tugas-rekap-table-body [data-rekap-pilih]').forEach(function (el) { el.checked = centang; });
    perbaruiPilihRekap();
  }

  function payloadCetakRekap() {
    return {
      jenis: 'REKAP_TUGAS_KOLEKTIF', kategori: getValue('tugas-rekap-kategori'),
      dari: getValue('tugas-rekap-dari'), sampai: getValue('tugas-rekap-sampai')
    };
  }

  function cetakRekapTerpilih() {
    var ids = idRekapTerpilih();
    if (!ids.length) {
      toast('Centang minimal satu murid.', 'error');
      return;
    }
    if (ids.length === 1) {
      unduhRekapTugas(ids[0]);
      return;
    }
    var payload = payloadCetakRekap();
    payload.muridIds = ids;
    generatePdf(payload, 'Rekap tugas ' + ids.length + ' murid').catch(function () {});
  }

  function cetakRekapSemua() {
    var n = ((State.tugas.rekap && State.tugas.rekap.murid) || []).length;
    if (!n) {
      toast('Belum ada murid dampingan untuk dicetak.', 'error');
      return;
    }
    confirmDialog('Cetak Semua Murid', 'Cetak rekap tugas ' + n + ' murid dampingan dalam satu PDF? Proses bisa memakan waktu.', 'Cetak').then(function (ya) {
      if (!ya) return;
      var payload = payloadCetakRekap();
      payload.semua = true;
      generatePdf(payload, 'Rekap tugas semua murid').catch(function () {});
    });
  }

  function bukaTugasTanggal(tanggal) {
    setValue('tugas-tanggal', tanggal);
    activateTabById('tugas-tab-harian'); // memuat tugas tanggal itu
  }

  /* --- Guru Wali: murid yang belum mengerjakan (v1.10) --- */

  function loadTugasBelum() {
    var payload = {
      status: getValue('tugas-belum-status') || 'BELUM', kategori: getValue('tugas-belum-kategori'),
      dari: getValue('tugas-belum-dari'), sampai: getValue('tugas-belum-sampai')
    };
    if (payload.dari && payload.sampai && payload.dari > payload.sampai) {
      toast('Tanggal "Dari" harus sebelum tanggal "Sampai".', 'error');
      return Promise.resolve();
    }
    return apiSafe('tugas.belum', payload, 'Memuat daftar...').then(function (data) {
      State.tugas.belum = data;
      renderTugasBelum();
    }).catch(function () {});
  }

  function renderTugasBelum() {
    var data = State.tugas.belum;
    if (!data) return;
    setText('tugas-belum-value-belum', String(data.ringkasan.belum));
    setText('tugas-belum-value-terlambat', String(data.ringkasan.terlambat));
    var periode = data.dari || data.sampai
      ? 'Periode ' + (data.dari ? formatTanggal(data.dari) : 'awal') + ' s.d. ' + (data.sampai ? formatTanggal(data.sampai) : 'sekarang')
      : 'Semester ' + data.semester + ' (semester aktif)';
    setText('tugas-belum-periode', periode + '. Klik "Sudah Mengerjakan" bila murid mengumpulkan menyusul. Keterlambatan dihitung otomatis.');
    byId('tugas-belum-table-body').innerHTML = data.items.map(function (x) {
      var kunci = escapeHtml(x.tugasId + '|' + x.muridId);
      var ket;
      var aksi;
      if (x.status === 'BELUM') {
        ket = '<span class="badge bg-red-100 text-red-700">Belum mengerjakan</span>' +
          '<span class="block text-xs text-slate-500">' + (x.hari ? 'Sudah lewat ' + x.hari + ' hari' : 'Hari ini') + '</span>';
        aksi = '<button type="button" class="btn-primary btn-sm" data-action="tugas-susulan" data-id="' + kunci + '">Sudah Mengerjakan</button>';
      } else {
        ket = '<span class="badge bg-amber-100 text-amber-800">' + (x.hari === null ? 'Terlambat' : 'Terlambat ' + x.hari + ' hari') + '</span>' +
          '<span class="block text-xs text-slate-500">' + (x.selesai ? 'Dikumpulkan ' + escapeHtml(formatTanggal(x.selesai)) : 'Tanggal tidak tercatat') +
          (x.jumlahSoal ? ' · ' + x.soal + ' dari ' + x.jumlahSoal + ' soal' : '') + '</span>';
        aksi = '<div class="flex justify-end gap-2"><button type="button" class="btn-secondary btn-sm" data-action="tugas-susulan" data-id="' + kunci + '">Ubah</button>' +
          '<button type="button" class="btn-secondary btn-sm" data-action="tugas-jadi-belum" data-id="' + kunci + '">Jadikan Belum</button></div>';
      }
      return '<tr class="hover:bg-slate-50">' +
        '<td class="whitespace-nowrap px-4 py-3 text-sm">' + escapeHtml(namaHari(x.tanggal) + ', ' + formatTanggal(x.tanggal)) + '</td>' +
        '<td class="px-4 py-3 text-sm"><span class="font-medium">' + escapeHtml(x.nama) + '</span>' +
          '<span class="block text-xs text-slate-500">NIS ' + escapeHtml(x.nis || '-') + ' · ' + escapeHtml(x.rombelNama) + '</span></td>' +
        '<td class="px-4 py-3 text-sm">' + badgeKategori(x.kategori, x.kategoriLabel) + ' ' + namaTugasPendek(x) +
          (x.catatan ? '<span class="block text-xs text-slate-500">Catatan: ' + escapeHtml(x.catatan) + '</span>' : '') + '</td>' +
        '<td class="px-4 py-3 text-sm">' + ket + '</td>' +
        '<td class="px-4 py-3 text-sm">' + (x.status === 'BELUM' ? teksTindakLanjut(x.tindakLanjut) : '<span class="text-slate-400">-</span>') + '</td>' +
        '<td class="whitespace-nowrap px-4 py-3 text-right">' + aksi + '</td></tr>';
    }).join('');
    toggle('tugas-belum-empty', !data.items.length);
  }

  function cariBelum(kunci) {
    var data = State.tugas.belum;
    if (!data) return null;
    return data.items.filter(function (x) { return x.tugasId + '|' + x.muridId === kunci; })[0] || null;
  }

  function updateSusulanPreview() {
    var x = State.tugas.susulan;
    if (!x) return;
    var tgl = getValue('tugas-susulan-tanggal');
    var teks = '-';
    if (tgl) {
      var h = selisihHari(x.tanggal, tgl);
      if (h < 0) teks = 'Tanggal dikumpulkan tidak boleh sebelum tanggal tugas.';
      else if (h === 0) teks = 'Tercatat tepat waktu (dikumpulkan pada tanggal tugas).';
      else teks = 'Tercatat terlambat ' + h + ' hari.';
    }
    var soal = getValue('tugas-susulan-soal');
    if (soal && x.jumlahSoal) {
      var d = Number(soal) - x.jumlahSoal;
      teks += ' ' + (d < 0 ? 'Kurang ' + (-d) + ' soal.' : (d > 0 ? 'Lebih ' + d + ' soal.' : 'Jumlah soal sesuai.'));
    }
    setText('tugas-susulan-preview', teks);
  }

  function openTugasSusulan(kunci) {
    var x = cariBelum(kunci);
    if (!x) return;
    State.tugas.susulan = x;
    var form = byId('tugas-susulan-form');
    if (form) form.reset();
    clearError('tugas-susulan-error');
    setValue('tugas-susulan-tugas-id', x.tugasId);
    setValue('tugas-susulan-murid-id', x.muridId);
    setText('tugas-susulan-title', x.status === 'BELUM' ? 'Sudah Mengerjakan' : 'Ubah Tanggal Dikumpulkan');
    setText('tugas-susulan-murid', x.nama + ' (' + x.rombelNama + ')');
    setText('tugas-susulan-tugas', 'Tugas ' + formatTanggal(x.tanggal) + ': ' + (x.subtesLabel || x.kategoriLabel) + (x.jumlahSoal ? ', ' + x.jumlahSoal + ' soal' : ''));
    var hariIni = State.tugas.belum ? State.tugas.belum.hariIni : todayStr();
    var tgl = byId('tugas-susulan-tanggal');
    tgl.min = x.tanggal;
    tgl.max = hariIni;
    tgl.value = x.selesai || hariIni;
    setValue('tugas-susulan-soal', x.status === 'TERLAMBAT' && x.soal ? String(x.soal) : (x.jumlahSoal ? String(x.jumlahSoal) : ''));
    updateSusulanPreview();
    openModal('modal-tugas-susulan');
  }

  function submitTugasSusulan(e) {
    e.preventDefault();
    var x = State.tugas.susulan;
    if (!x) return;
    clearError('tugas-susulan-error');
    var tanggal = getValue('tugas-susulan-tanggal');
    var soal = getValue('tugas-susulan-soal');
    var hariIni = State.tugas.belum ? State.tugas.belum.hariIni : todayStr();
    if (!tanggal || tanggal < x.tanggal || tanggal > hariIni) {
      showError('tugas-susulan-error', 'Tanggal dikumpulkan harus antara ' + formatTanggal(x.tanggal) + ' dan hari ini.');
      return;
    }
    var n = Number(soal);
    if (!soal || !isFinite(n) || n < 1 || n > 1000 || Math.floor(n) !== n) {
      showError('tugas-susulan-error', 'Isi jumlah soal yang dikerjakan (1–1000).');
      return;
    }
    setBusy('tugas-susulan-save-button', true, 'Menyimpan...');
    api('tugas.susulan', { tugasId: x.tugasId, muridId: x.muridId, status: 'SUDAH', tanggal: tanggal, soal: n }).then(function (res) {
      setBusy('tugas-susulan-save-button', false);
      closeModal('modal-tugas-susulan');
      toast(x.nama + ': ' + (res.status === 'TERLAMBAT' ? 'tercatat terlambat ' + res.hariTerlambat + ' hari.' : 'tercatat tepat waktu.'), 'success');
      loadTugasBelum();
    }, function (err) {
      setBusy('tugas-susulan-save-button', false);
      showError('tugas-susulan-error', err.message);
    });
  }

  function jadikanBelum(kunci) {
    var x = cariBelum(kunci);
    if (!x) return;
    confirmDialog('Jadikan Belum Mengerjakan', x.nama + ' akan dicatat belum mengerjakan tugas ' + formatTanggal(x.tanggal) +
      ' dan kembali masuk tembusan Wali Kelas.', 'Ya, Jadikan Belum').then(function (ya) {
      if (!ya) return;
      apiSafe('tugas.susulan', { tugasId: x.tugasId, muridId: x.muridId, status: 'BELUM' }, 'Menyimpan...').then(function () {
        toast(x.nama + ' dicatat belum mengerjakan.', 'success');
        loadTugasBelum();
      }).catch(function () {});
    });
  }

  /* --- Guru Wali: Jurnal Pemantauan Tugas (v1.10) --- */

  var LABEL_STATUS_PT = {
    '': 'Semua murid', TEPAT: 'Selalu tepat waktu', TERLAMBAT: 'Pernah terlambat',
    TIDAK: 'Pernah tidak mengerjakan', BERMASALAH: 'Bermasalah'
  };

  function loadJurnalPemantauan() {
    if (!hasRole('GURU_WALI')) return Promise.resolve();
    var payload = {
      status: getValue('jurnal-pt-status'), kategori: getValue('jurnal-pt-kategori'),
      dari: getValue('jurnal-pt-dari'), sampai: getValue('jurnal-pt-sampai')
    };
    if (payload.dari && payload.sampai && payload.dari > payload.sampai) {
      toast('Tanggal "Dari" harus sebelum tanggal "Sampai".', 'error');
      return Promise.resolve();
    }
    return apiSafe('tugas.jurnal', payload, 'Memuat jurnal...').then(function (data) {
      State.jurnalPt = data;
      renderJurnalPemantauan();
    }).catch(function () {});
  }

  function renderJurnalPemantauan() {
    var d = State.jurnalPt;
    if (!d) return;
    var rk = d.ringkasan;
    setText('jurnal-pt-value-tugas', String(rk.jumlahTugas));
    setText('jurnal-pt-value-dicek', rk.sudahDicek + ' / ' + rk.jumlahTugas);
    setText('jurnal-pt-value-hari-sama', String(rk.dicekTepatHari));
    setText('jurnal-pt-value-bermasalah', String(rk.murid.BERMASALAH));
    var sel = byId('jurnal-pt-status');
    if (sel) {
      Array.prototype.forEach.call(sel.options, function (o) {
        var n = o.value ? rk.murid[o.value] : rk.murid.semua;
        o.textContent = LABEL_STATUS_PT[o.value] + ' (' + n + ')';
      });
    }
    var periode = d.dari || d.sampai
      ? 'Periode ' + (d.dari ? formatTanggal(d.dari) : 'awal') + ' s.d. ' + (d.sampai ? formatTanggal(d.sampai) : 'sekarang')
      : 'Semester ' + d.semester + ' (semester aktif)';
    setText('jurnal-pt-periode', periode + '. Bermasalah = tidak mengerjakan atau terlambat ' + d.batasBermasalah +
      ' kali atau lebih. Kosongkan tanggal untuk melihat semester aktif.');
    byId('jurnal-pt-murid-body').innerHTML = d.murid.map(function (m) {
      var status;
      if (m.bermasalah) {
        status = '<span class="badge bg-red-100 text-red-700">Bermasalah</span>' +
          '<span class="block text-xs text-slate-500">' + escapeHtml(m.alasanBermasalah.join(', ')) + '</span>';
      } else if (!m.total) {
        status = '<span class="text-slate-400">Belum ada tugas</span>';
      } else if (!m.tidak && !m.terlambat) {
        status = '<span class="badge bg-emerald-100 text-emerald-800">Selalu tepat waktu</span>';
      } else {
        status = '<span class="badge bg-amber-100 text-amber-800">Perlu dipantau</span>';
      }
      return '<tr class="hover:bg-slate-50">' +
        '<td class="px-4 py-3 text-sm"><span class="font-medium">' + escapeHtml(m.nama) + '</span>' +
          '<span class="block text-xs text-slate-500">NIS ' + escapeHtml(m.nis || '-') + ' · ' + escapeHtml(m.rombelNama) + '</span></td>' +
        '<td class="px-4 py-3 text-center text-sm">' + m.total + '</td>' +
        '<td class="px-4 py-3 text-center text-sm text-emerald-700">' + m.tepat + '</td>' +
        '<td class="px-4 py-3 text-center text-sm text-amber-600">' + m.terlambat +
          (m.hariTerlambat ? '<span class="block text-xs">' + m.hariTerlambat + ' hari</span>' : '') + '</td>' +
        '<td class="px-4 py-3 text-center text-sm font-semibold ' + (m.tidak ? 'text-red-700' : 'text-slate-500') + '">' + m.tidak + '</td>' +
        '<td class="px-4 py-3 text-center text-sm">' + (m.soalTarget ? m.soalDikerjakan + ' / ' + m.soalTarget +
          '<span class="block">' + keteranganSoal(m.soalDikerjakan, m.soalTarget) + '</span>' : '-') + '</td>' +
        '<td class="px-4 py-3 text-sm">' + status + '</td></tr>';
    }).join('');
    toggle('jurnal-pt-murid-empty', !d.murid.length);
    byId('jurnal-pt-hari-body').innerHTML = d.hari.map(function (h) {
      var dipantau;
      if (!h.dicekPada) dipantau = '<span class="badge bg-red-100 text-red-700">Belum dicentang</span>';
      else if (h.dicekTepatHari) dipantau = '<span class="badge bg-emerald-100 text-emerald-800">Di hari tugas</span><span class="block text-xs text-slate-500">' + escapeHtml(formatWaktu(h.dicekPada)) + '</span>';
      else dipantau = '<span class="badge bg-amber-100 text-amber-800">Menyusul</span><span class="block text-xs text-slate-500">' + escapeHtml(formatWaktu(h.dicekPada)) + '</span>';
      return '<tr class="hover:bg-slate-50">' +
        '<td class="whitespace-nowrap px-4 py-3 text-sm">' + escapeHtml(namaHari(h.tanggal) + ', ' + formatTanggal(h.tanggal)) + '</td>' +
        '<td class="px-4 py-3 text-sm">' + badgeKategori(h.kategori, h.kategoriLabel) + ' ' + namaTugasPendek(h) + '</td>' +
        '<td class="px-4 py-3 text-sm">' + dipantau + '</td>' +
        '<td class="px-4 py-3 text-center text-sm text-emerald-700">' + (h.dicekPada ? h.tepat : '-') + '</td>' +
        '<td class="px-4 py-3 text-center text-sm text-amber-600">' + (h.dicekPada ? h.terlambat : '-') + '</td>' +
        '<td class="px-4 py-3 text-center text-sm text-red-700">' + (h.dicekPada ? h.belum : '-') + '</td>' +
        '<td class="px-4 py-3 text-right"><button type="button" class="btn-secondary btn-sm" data-action="jurnal-buka-tugas" data-id="' + escapeHtml(h.tanggal) + '">Buka</button></td></tr>';
    }).join('');
    toggle('jurnal-pt-hari-empty', !d.hari.length);
  }

  function bukaTugasDariJurnal(tanggal) {
    setValue('tugas-tanggal', tanggal);
    showPage('tugas');
    activateTabById('tugas-tab-harian');
  }

  /* --- Wali Kelas / Kepala Sekolah: tembusan --- */

  function loadTugasTembusan() {
    var payload = {
      rombelId: getValue('tugas-wk-rombel'), status: getValue('tugas-wk-status'), kategori: getValue('tugas-wk-kategori'),
      dari: getValue('tugas-wk-dari'), sampai: getValue('tugas-wk-sampai')
    };
    return apiSafe('tugas.tembusan', payload, 'Memuat tembusan...').then(function (data) {
      State.tugas.tembusan = data;
      var sel = byId('tugas-wk-rombel');
      if (sel) {
        var pilih = data.rombelId || '';
        sel.innerHTML = '<option value="">Semua kelas' + (hasRole('WALI_KELAS') ? ' saya' : '') + '</option>' + data.rombel.map(function (r) {
          return '<option value="' + escapeHtml(r.id) + '">' + escapeHtml(r.nama) + '</option>';
        }).join('');
        sel.value = pilih;
      }
      renderTugasTembusan();
    }).catch(function () {});
  }

  function renderTugasTembusan() {
    var data = State.tugas.tembusan;
    if (!data) return;
    setText('tugas-wk-summary-total', String(data.ringkasan.total));
    setText('tugas-wk-summary-belum', String(data.ringkasan.belumDitindak));
    setText('tugas-wk-summary-sudah', String(data.ringkasan.sudahDitindak));
    var info = byId('tugas-wk-info');
    if (info) {
      info.textContent = !data.rombel.length
        ? 'Anda belum tercatat sebagai Wali Kelas di kelas mana pun pada tahun ajaran aktif.'
        : data.bolehTindak
          ? 'Tembusan dari Guru Wali untuk murid kelas Anda yang belum mengerjakan tugas. Klik "Tindak Lanjut" untuk mencatat tindakan Anda.'
          : 'Tembusan dari Guru Wali untuk murid yang belum mengerjakan tugas harian (hanya baca).';
    }
    byId('tugas-wk-table-body').innerHTML = data.items.map(function (it) {
      var aksi = data.bolehTindak
        ? '<button type="button" class="' + (it.tindakLanjut.length ? 'btn-secondary' : 'btn-primary') + ' btn-sm" data-action="tugas-tindak-lanjut" data-id="' +
          escapeHtml(it.tugasId + '|' + it.muridId) + '">' + (it.tindakLanjut.length ? 'Tambah' : 'Tindak Lanjut') + '</button>'
        : '';
      return '<tr class="hover:bg-slate-50">' +
        '<td class="whitespace-nowrap px-4 py-3 text-sm">' + escapeHtml(namaHari(it.tanggal) + ', ' + formatTanggal(it.tanggal)) + '</td>' +
        '<td class="px-4 py-3 text-sm"><span class="font-medium">' + escapeHtml(it.muridNama) + '</span>' +
        '<span class="block text-xs text-slate-500">' + escapeHtml(it.rombelNama) + ' · NIS ' + escapeHtml(it.nis || '-') + '</span></td>' +
        '<td class="px-4 py-3 text-sm">' + badgeKategori(it.kategori, it.kategoriLabel) +
        ' ' + namaTugasPendek(it) + '</td>' +
        '<td class="px-4 py-3 text-sm">' + escapeHtml(it.guruWaliNama) +
        (it.catatanGuruWali ? '<span class="block text-xs text-slate-500">Catatan: ' + escapeHtml(it.catatanGuruWali) + '</span>' : '') + '</td>' +
        '<td class="px-4 py-3 text-sm">' + teksTindakLanjut(it.tindakLanjut) + '</td>' +
        '<td class="whitespace-nowrap px-4 py-3 text-right">' + aksi + '</td></tr>';
    }).join('');
    toggle('tugas-wk-empty', !data.items.length);
  }

  /* --- Kepala Sekolah / WAKAKUR: keterlaksanaan penugasan per Guru Wali (v1.8) --- */

  function loadTugasKeterlaksanaan() {
    var payload = { kategori: getValue('tugas-kt-kategori'), dari: getValue('tugas-kt-dari'), sampai: getValue('tugas-kt-sampai') };
    if (payload.dari && payload.sampai && payload.dari > payload.sampai) {
      toast('Tanggal "Dari" harus sebelum tanggal "Sampai".', 'error');
      return Promise.resolve();
    }
    return apiSafe('tugas.keterlaksanaan', payload, 'Memuat keterlaksanaan...').then(function (data) {
      State.tugas.keterlaksanaan = data;
      renderTugasKeterlaksanaan();
    }).catch(function () {});
  }

  function renderTugasKeterlaksanaan() {
    var data = State.tugas.keterlaksanaan;
    if (!data) return;
    var r = data.ringkasan;
    setText('tugas-kt-summary-guru', r.guruAktif + ' / ' + r.guruWali);
    setText('tugas-kt-summary-tka', String(r.tugasTka));
    setText('tugas-kt-summary-utbk', String(r.tugasUtbk));
    setText('tugas-kt-summary-ketuntasan', r.ketuntasan === null ? '-' : r.ketuntasan + '%');
    var periode = data.dari || data.sampai
      ? 'Periode ' + (data.dari ? formatTanggal(data.dari) : 'awal') + ' s.d. ' + (data.sampai ? formatTanggal(data.sampai) : 'sekarang')
      : 'Semester ' + data.semester + ' Tahun Ajaran ' + data.tahunAjaran;
    setText('tugas-kt-periode', periode + '. Ketuntasan = persentase centang "sudah" dari semua centang murid. Kosongkan tanggal untuk semester aktif.');
    byId('tugas-kt-table-body').innerHTML = data.guru.map(function (g) {
      var ketuntasan = g.ketuntasan === null ? '<span class="text-slate-400">-</span>'
        : '<span class="font-semibold ' + (g.ketuntasan >= 75 ? 'text-emerald-700' : (g.ketuntasan >= 50 ? 'text-amber-600' : 'text-red-700')) + '">' + g.ketuntasan + '%</span>';
      var dicek = g.jumlahTugas ? g.tugasDicek + '/' + g.jumlahTugas +
        (g.belumDicek ? '<span class="block text-xs text-amber-600">' + g.belumDicek + ' belum dicentang</span>' : '') : '-';
      return '<tr class="hover:bg-slate-50">' +
        '<td class="px-4 py-3 text-sm"><span class="font-medium">' + escapeHtml(g.nama) + '</span>' +
        '<span class="block text-xs text-slate-500">' + escapeHtml(g.email) + '</span></td>' +
        '<td class="px-4 py-3 text-center text-sm">' + g.jumlahMurid + '</td>' +
        '<td class="px-4 py-3 text-center text-sm">' + g.tugasTka + '</td>' +
        '<td class="px-4 py-3 text-center text-sm">' + g.tugasUtbk + '</td>' +
        '<td class="px-4 py-3 text-center text-sm">' + dicek + '</td>' +
        '<td class="px-4 py-3 text-center text-sm">' + ketuntasan + '</td>' +
        '<td class="px-4 py-3 text-center text-sm">' + (g.soalTarget ? g.soalDikerjakan + ' / ' + g.soalTarget : '-') + '</td>' +
        '<td class="whitespace-nowrap px-4 py-3 text-sm">' + (g.terakhirTugas ? escapeHtml(formatTanggal(g.terakhirTugas))
          : '<span class="badge bg-amber-100 text-amber-800">Belum memberi tugas</span>') + '</td></tr>';
    }).join('');
    toggle('tugas-kt-empty', !data.guru.length);
  }

  function openTindakLanjutTugas(kunci) {
    var data = State.tugas.tembusan;
    if (!data) return;
    var bagian = String(kunci).split('|');
    var it = data.items.filter(function (x) { return x.tugasId === bagian[0] && x.muridId === bagian[1]; })[0];
    if (!it) return;
    setValue('tugas-tl-tugas-id', it.tugasId);
    setValue('tugas-tl-murid-id', it.muridId);
    byId('tugas-tl-info').innerHTML = '<b>' + escapeHtml(it.muridNama) + '</b> (' + escapeHtml(it.rombelNama) + ') belum mengerjakan tugas ' +
      escapeHtml(it.namaTugas) + ' pada ' + escapeHtml(formatTanggal(it.tanggal)) + '.' +
      '<span class="block text-xs text-slate-500">Dilaporkan oleh ' + escapeHtml(it.guruWaliNama) +
      (it.catatanGuruWali ? '. Catatan: ' + escapeHtml(it.catatanGuruWali) : '') + '.</span>';
    var riwayat = byId('tugas-tl-riwayat');
    if (it.tindakLanjut.length) {
      riwayat.innerHTML = '<p class="form-label">Tindak lanjut sebelumnya</p>' + teksTindakLanjut(it.tindakLanjut);
      show(riwayat);
    } else {
      hide(riwayat);
    }
    byId('tugas-tl-tindakan').innerHTML = data.tindakan.map(function (t) {
      return '<option value="' + escapeHtml(t) + '">' + escapeHtml(t) + '</option>';
    }).join('');
    setValue('tugas-tl-catatan', '');
    clearError('tugas-tl-error');
    openModal('modal-tugas-tl');
  }

  function submitTindakLanjutTugas(e) {
    e.preventDefault();
    clearError('tugas-tl-error');
    var payload = {
      tugasId: getValue('tugas-tl-tugas-id'), muridId: getValue('tugas-tl-murid-id'),
      tindakan: getValue('tugas-tl-tindakan'), catatan: getValue('tugas-tl-catatan')
    };
    if (payload.tindakan === 'Lainnya' && !payload.catatan) {
      showError('tugas-tl-error', 'Tulis catatan untuk tindak lanjut "Lainnya".');
      return;
    }
    setBusy('tugas-tl-save-button', true, 'Menyimpan...');
    api('tugas.tindakLanjut', payload).then(function () {
      setBusy('tugas-tl-save-button', false);
      closeModal('modal-tugas-tl');
      toast('Tindak lanjut tersimpan. Guru Wali dapat melihatnya.', 'success');
      loadTugasTembusan();
    }, function (err) {
      setBusy('tugas-tl-save-button', false);
      showError('tugas-tl-error', err.message);
    });
  }

  /* -------------------------------------------------------------------
   * 17. JURNAL PERWALIAN
   * ----------------------------------------------------------------- */

  function jurnalGuruWaliFilter() {
    return hasRole('KEPALA_SEKOLAH') ? getValue('jurnal-filter-guru-wali') : '';
  }

  /** v1.10: Guru Wali membuka tab Pemantauan Tugas lebih dulu. Peran lain langsung ke Catatan Kegiatan. */
  function loadJurnal() {
    if (!hasRole('GURU_WALI')) {
      show('jurnal-panel-kegiatan');
      return loadJurnalKegiatan();
    }
    var kegiatanAktif = byId('jurnal-panel-kegiatan') && !byId('jurnal-panel-kegiatan').classList.contains('hidden');
    return kegiatanAktif ? loadJurnalKegiatan() : loadJurnalPemantauan();
  }

  function loadJurnalKegiatan() {
    var semester = getValue('jurnal-filter-semester') || semesterAktif();
    var payload = {
      semester: semester,
      jenis: getValue('jurnal-filter-jenis'),
      muridId: getValue('jurnal-filter-murid'),
      guruWaliEmail: jurnalGuruWaliFilter()
    };
    var needNames = hasRole('KEPALA_SEKOLAH') ? ensureMuridMap() : Promise.resolve();
    globalLoading(true, 'Memuat jurnal...');
    needNames.then(function () {
      var rekapCall = (hasRole('GURU_WALI') && !payload.guruWaliEmail) || payload.guruWaliEmail
        ? api('kegiatan.rekap', { semester: semester, guruWaliEmail: payload.guruWaliEmail })
        : Promise.resolve(null);
      return Promise.all([api('kegiatan.list', payload), rekapCall]);
    }).then(function (res) {
      globalLoading(false);
      State.jurnal.list = res[0];
      renderJurnalRekap(res[1], res[0]);
      renderJurnalTable();
    }, function (err) {
      globalLoading(false);
      toast(err.message, 'error');
    });
  }

  function renderJurnalRekap(rekap, list) {
    var perJenis = {};
    var murid = new Set();
    var total = 0;
    var dampingan = '-';
    if (rekap) {
      perJenis = rekap.perJenis || {};
      total = rekap.jumlahKegiatan;
      setText('jurnal-rekap-murid', rekap.muridTerdampingi + ' / ' + rekap.muridDampingan);
    } else {
      list.forEach(function (k) {
        perJenis[k.jenis] = (perJenis[k.jenis] || 0) + 1;
        String(k.muridIds || '').split(',').filter(String).forEach(function (id) { murid.add(id); });
      });
      total = list.length;
      setText('jurnal-rekap-murid', murid.size + ' / ' + dampingan);
    }
    setText('jurnal-rekap-total', String(total));
    var hv = 0;
    Object.keys(perJenis).forEach(function (j) { if (j.toLowerCase() === 'home visit') hv += perJenis[j]; });
    setText('jurnal-rekap-home-visit', String(hv));
    var ul = byId('jurnal-rekap-per-jenis');
    if (ul) {
      var keys = Object.keys(perJenis);
      ul.innerHTML = keys.length ? keys.map(function (j) {
        return '<li class="flex justify-between gap-2"><span class="truncate">' + escapeHtml(j) + '</span><span class="font-semibold">' + perJenis[j] + '</span></li>';
      }).join('') : '<li>-</li>';
    }
  }

  function muridNamesFromIds(csv) {
    var ids = String(csv || '').split(',').filter(String);
    var names = ids.map(function (id) { return State.muridMap[id] ? State.muridMap[id].nama : null; }).filter(Boolean);
    if (!names.length) return ids.length + ' murid';
    if (names.length <= 3) return names.join(', ');
    return names.slice(0, 3).join(', ') + ' +' + (ids.length - 3) + ' lainnya';
  }

  function renderJurnalTable() {
    var list = State.jurnal.list;
    var tbody = byId('jurnal-table-body');
    toggle('jurnal-empty-state', !list.length);
    if (!tbody) return;
    tbody.innerHTML = list.map(function (k) {
      var gw = hasRole('KEPALA_SEKOLAH') ? '<p class="text-xs text-slate-500">' + escapeHtml(userName(k.guruWaliEmail)) + '</p>' : '';
      return '<tr class="hover:bg-slate-50">' +
        '<td class="whitespace-nowrap px-4 py-3 text-sm">' + escapeHtml(formatTanggal(k.tanggal)) + '</td>' +
        '<td class="px-4 py-3 text-sm"><span class="badge bg-brand-50 text-brand-700">' + escapeHtml(k.jenis) + '</span></td>' +
        '<td class="px-4 py-3 text-sm"><p class="font-medium text-slate-800">' + escapeHtml(k.judul) + '</p>' +
        (k.tempat ? '<p class="text-xs text-slate-500">' + escapeHtml(k.tempat) + '</p>' : '') + gw + '</td>' +
        '<td class="px-4 py-3 text-sm">' + escapeHtml(muridNamesFromIds(k.muridIds)) + '</td>' +
        '<td class="whitespace-nowrap px-4 py-3 text-right text-sm"><button type="button" class="btn-secondary btn-sm" data-action="jurnal-detail" data-id="' + escapeHtml(k.id) + '">Detail</button></td></tr>';
    }).join('');
  }

  function cetakLogbook() {
    var gw = jurnalGuruWaliFilter();
    if (!hasRole('GURU_WALI') && !gw) {
      toast('Pilih Guru Wali terlebih dahulu.', 'error');
      return;
    }
    var payload = { jenis: 'LOGBOOK_JURNAL', semester: getValue('jurnal-filter-semester') || semesterAktif() };
    if (gw) payload.guruWaliEmail = gw;
    if (getValue('jurnal-filter-murid')) payload.muridId = getValue('jurnal-filter-murid');
    generatePdf(payload, 'Logbook Jurnal Perwalian').catch(function () {});
  }

  /* Formulir kegiatan */

  function renderJurnalMuridChecklist(selectedIds) {
    var container = byId('jurnal-form-murid-list');
    if (!container) return;
    var selected = new Set(selectedIds || []);
    var list = State.muridDampingan.slice().sort(function (a, b) { return a.nama.localeCompare(b.nama); });
    if (!list.length) {
      container.innerHTML = '<p class="text-sm text-slate-500 sm:col-span-2">Belum ada murid dampingan aktif.</p>';
      updateJurnalMuridCount();
      return;
    }
    container.innerHTML = list.map(function (m) {
      var cid = 'jurnal-form-murid-cb-' + m.id;
      return '<label for="' + escapeHtml(cid) + '" class="flex items-center gap-2 rounded px-2 py-1 text-sm hover:bg-slate-50" data-search="' +
        escapeHtml((m.nama + ' ' + m.nis + ' ' + (m.rombelNama || '')).toLowerCase()) + '">' +
        '<input id="' + escapeHtml(cid) + '" type="checkbox" class="jurnal-murid-checkbox h-4 w-4 rounded border-slate-300" value="' + escapeHtml(m.id) + '"' +
        (selected.has(m.id) ? ' checked' : '') + '>' +
        '<span class="truncate">' + escapeHtml(m.nama) + ' <span class="text-xs text-slate-400">' + escapeHtml(m.rombelNama || '') + '</span></span></label>';
    }).join('');
    updateJurnalMuridCount();
  }

  function selectedJurnalMurid() {
    return Array.prototype.map.call(document.querySelectorAll('#jurnal-form-murid-list .jurnal-murid-checkbox:checked'), function (c) { return c.value; });
  }

  function updateJurnalMuridCount() {
    setText('jurnal-form-murid-count', selectedJurnalMurid().length + ' murid dipilih');
  }

  function filterChecklist(containerId, query) {
    var q = String(query || '').toLowerCase();
    document.querySelectorAll('#' + containerId + ' [data-search]').forEach(function (el) {
      el.style.display = !q || el.getAttribute('data-search').indexOf(q) !== -1 ? '' : 'none';
    });
  }

  function setChecklistVisible(containerId, checked) {
    document.querySelectorAll('#' + containerId + ' [data-search]').forEach(function (label) {
      if (label.style.display === 'none') return;
      var cb = label.querySelector('input[type="checkbox"]');
      if (cb) cb.checked = checked;
    });
  }

  function renderPendingLampiran() {
    var ul = byId('jurnal-form-lampiran-list');
    if (!ul) return;
    ul.innerHTML = State.jurnal.pendingFiles.map(function (f, i) {
      var tooBig = f.size > maxUploadBytes();
      return '<li class="flex items-center justify-between gap-2"><span class="min-w-0 truncate ' + (tooBig ? 'text-red-600' : '') + '">' +
        escapeHtml(f.name) + ' · ' + Math.round(f.size / 1024) + ' KB' + (tooBig ? ' (melebihi batas)' : '') + '</span>' +
        '<button type="button" class="text-xs text-red-600 hover:underline" data-action="remove-pending-lampiran" data-index="' + i + '">Hapus</button></li>';
    }).join('');
  }

  function onJurnalLampiranChange(e) {
    var allowed = ['application/pdf', 'image/jpeg', 'image/png'];
    Array.prototype.forEach.call(e.target.files || [], function (f) {
      if (allowed.indexOf(f.type) === -1) {
        toast('Jenis berkas tidak didukung: ' + f.name, 'error');
        return;
      }
      State.jurnal.pendingFiles.push(f);
    });
    e.target.value = '';
    renderPendingLampiran();
  }

  function openJurnalForm(kegiatan) {
    var form = byId('jurnal-form');
    if (form) form.reset();
    clearError('jurnal-form-error');
    State.jurnal.pendingFiles = [];
    renderPendingLampiran();
    setValue('jurnal-form-murid-search', '');
    if (kegiatan) {
      setText('jurnal-form-title', 'Ubah Kegiatan Perwalian');
      setValue('jurnal-form-id', kegiatan.id);
      setValue('jurnal-form-tanggal', kegiatan.tanggal);
      setValue('jurnal-form-jenis', kegiatan.jenis);
      setValue('jurnal-form-semester', kegiatan.semester);
      setValue('jurnal-form-judul', kegiatan.judul);
      setValue('jurnal-form-tempat', kegiatan.tempat);
      setValue('jurnal-form-pihak-hadir', kegiatan.pihakHadir);
      setValue('jurnal-form-uraian', kegiatan.uraian);
      setValue('jurnal-form-hasil', kegiatan.hasil);
      setValue('jurnal-form-tindak-lanjut', kegiatan.tindakLanjut);
      renderJurnalMuridChecklist(String(kegiatan.muridIds || '').split(',').filter(String));
    } else {
      setText('jurnal-form-title', 'Catat Kegiatan Perwalian');
      setValue('jurnal-form-id', '');
      setValue('jurnal-form-tanggal', todayStr());
      setValue('jurnal-form-semester', getValue('jurnal-filter-semester') || semesterAktif());
      var preset = getValue('jurnal-filter-murid');
      renderJurnalMuridChecklist(preset ? [preset] : []);
    }
    openModal('modal-jurnal-form');
  }

  function submitJurnalForm(e) {
    e.preventDefault();
    clearError('jurnal-form-error');
    var payload = {
      tanggal: getValue('jurnal-form-tanggal'),
      jenis: getValue('jurnal-form-jenis'),
      semester: getValue('jurnal-form-semester'),
      judul: getValue('jurnal-form-judul'),
      tempat: getValue('jurnal-form-tempat'),
      muridIds: selectedJurnalMurid(),
      pihakHadir: getValue('jurnal-form-pihak-hadir'),
      uraian: getValue('jurnal-form-uraian'),
      hasil: getValue('jurnal-form-hasil'),
      tindakLanjut: getValue('jurnal-form-tindak-lanjut')
    };
    var id = getValue('jurnal-form-id');
    if (id) payload.id = id;
    if (!payload.tanggal || !payload.jenis || !payload.judul) {
      showError('jurnal-form-error', 'Tanggal, jenis, dan judul kegiatan wajib diisi.');
      return;
    }
    if (!payload.muridIds.length) {
      showError('jurnal-form-error', 'Pilih minimal satu murid.');
      return;
    }
    var files = State.jurnal.pendingFiles.slice();
    setBusy('jurnal-form-save-button', true, 'Menyimpan...');
    api('kegiatan.save', payload).then(function (saved) {
      if (!files.length) return { saved: saved, hasil: null };
      setBusy('jurnal-form-save-button', true, 'Mengunggah lampiran...');
      return uploadLampiran('KEGIATAN', saved.id, files).then(function (hasil) { return { saved: saved, hasil: hasil }; });
    }).then(function (r) {
      setBusy('jurnal-form-save-button', false);
      closeModal('modal-jurnal-form');
      State.jurnal.pendingFiles = [];
      if (r.hasil && r.hasil.gagal.length) {
        toast('Kegiatan tersimpan. Lampiran gagal: ' + r.hasil.gagal.join(', '), 'error');
      } else {
        toast('Kegiatan perwalian tersimpan.', 'success');
      }
      if (State.currentPage === 'jurnal') loadJurnal();
      if (!byId('modal-jurnal-detail').classList.contains('hidden')) openJurnalDetail(r.saved.id);
    }, function (err) {
      setBusy('jurnal-form-save-button', false);
      showError('jurnal-form-error', err.message);
    });
  }

  /* Detail kegiatan */

  function openJurnalDetail(id) {
    apiSafe('kegiatan.get', { id: id }, 'Memuat kegiatan...').then(function (d) {
      State.jurnal.detail = d;
      var k = d.kegiatan;
      setText('jurnal-detail-judul', k.judul);
      setText('jurnal-detail-tanggal', formatTanggal(k.tanggal));
      setText('jurnal-detail-jenis', k.jenis);
      setText('jurnal-detail-guru-wali', d.guruWaliNama);
      setText('jurnal-detail-tempat', k.tempat);
      setText('jurnal-detail-murid', d.murid.map(function (m) { return m.nama + (m.nis ? ' (' + m.nis + ')' : ''); }).join(', '));
      setText('jurnal-detail-pihak-hadir', k.pihakHadir);
      var multi = { 'jurnal-detail-uraian': k.uraian, 'jurnal-detail-hasil': k.hasil, 'jurnal-detail-tindak-lanjut': k.tindakLanjut };
      Object.keys(multi).forEach(function (elId) {
        var el = byId(elId);
        if (el) el.innerHTML = multi[elId] ? nl2br(multi[elId]) : '-';
      });
      renderLampiranList('jurnal-detail-lampiran-list', d.lampiran);
      renderDokumenList('jurnal-detail-dokumen-list', d.dokumen, 'Belum ada dokumen.');
      var milik = State.user && k.guruWaliEmail === State.user.email;
      toggle('jurnal-detail-hapus-button', milik);
      toggle('jurnal-detail-edit-button', milik);
      toggle('jurnal-detail-cetak-berita-acara-button', String(k.jenis).toLowerCase() === 'home visit');
      openModal('modal-jurnal-detail');
    }).catch(function () {});
  }

  function hapusJurnal() {
    var d = State.jurnal.detail;
    if (!d) return;
    confirmDialog('Hapus Kegiatan', 'Kegiatan "' + d.kegiatan.judul + '" akan dihapus dari jurnal. Data tetap tersimpan sebagai arsip.', 'Ya, Hapus').then(function (ok) {
      if (!ok) return;
      apiSafe('kegiatan.hapus', { id: d.kegiatan.id }, 'Menghapus...').then(function () {
        closeModal('modal-jurnal-detail');
        toast('Kegiatan dihapus.', 'success');
        if (State.currentPage === 'jurnal') loadJurnal();
      }).catch(function () {});
    });
  }

  function editJurnalFromDetail() {
    var d = State.jurnal.detail;
    if (!d) return;
    closeModal('modal-jurnal-detail');
    openJurnalForm(d.kegiatan);
  }

  function cetakBeritaAcara() {
    var d = State.jurnal.detail;
    if (!d) return;
    generatePdf({ jenis: 'BERITA_ACARA_HOME_VISIT', kegiatanId: d.kegiatan.id }, 'Berita Acara Home Visit').then(function () {
      openJurnalDetail(d.kegiatan.id);
    }).catch(function () {});
  }

  /* -------------------------------------------------------------------
   * 18. PEMANTAUAN 4 ASPEK
   * ----------------------------------------------------------------- */

  function loadPemantauan() {
    var semester = getValue('pemantauan-filter-semester') || semesterAktif();
    var rombelId = getValue('pemantauan-filter-rombel');
    var tbody = byId('pemantauan-table-body');
    if (!hasRole('GURU_WALI') && !rombelId) {
      State.pemantauan.matrix = null;
      if (tbody) tbody.innerHTML = '';
      var empty = byId('pemantauan-empty-state');
      if (empty) empty.textContent = 'Pilih kelas untuk melihat matriks pemantauan.';
      show(empty);
      return;
    }
    apiSafe('perkembangan.matrix', { semester: semester, rombelId: rombelId }, 'Memuat pemantauan...').then(function (mx) {
      State.pemantauan.matrix = mx;
      for (var i = 1; i <= 4; i++) setText('pemantauan-head-aspek-' + i, mx.aspek[i - 1] || ('Aspek ' + i));
      renderPemantauanTable();
    }).catch(function () {});
  }

  function renderPemantauanTable() {
    var mx = State.pemantauan.matrix;
    var tbody = byId('pemantauan-table-body');
    var empty = byId('pemantauan-empty-state');
    if (!mx || !tbody) return;
    if (empty) empty.textContent = 'Belum ada murid untuk dipantau pada periode ini.';
    toggle(empty, !mx.baris.length);
    tbody.innerHTML = mx.baris.map(function (b) {
      var cells = '';
      for (var i = 0; i < 4; i++) {
        var aspek = mx.aspek[i];
        var sel = aspek ? b.sel[aspek] : null;
        cells += '<td class="px-4 py-3 text-center text-sm">' + (sel && sel.nilai
          ? '<span class="badge bg-brand-100 text-brand-700" title="' + escapeHtml(skalaLabel(sel.nilai)) + '">' + escapeHtml(sel.nilai) + '</span>'
          : '<span class="text-slate-300">-</span>') + '</td>';
      }
      var lengkap = b.terisi >= mx.aspek.length;
      return '<tr class="hover:bg-slate-50">' +
        '<td class="px-4 py-3 text-sm"><p class="font-medium text-slate-800">' + escapeHtml(b.nama) + '</p><p class="text-xs text-slate-500">' + escapeHtml(b.nis) + '</p></td>' +
        cells +
        '<td class="px-4 py-3 text-center text-sm"><span class="badge ' + (lengkap ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700') + '">' +
        b.terisi + '/' + mx.aspek.length + '</span></td>' +
        '<td class="whitespace-nowrap px-4 py-3 text-right text-sm"><button type="button" class="btn-secondary btn-sm" data-action="pemantauan-open" data-id="' +
        escapeHtml(b.muridId) + '">' + (hasRole('GURU_WALI') ? 'Isi' : 'Lihat') + '</button></td></tr>';
    }).join('');
  }

  function openPemantauanForm(muridId) {
    var mx = State.pemantauan.matrix;
    if (!mx) return;
    var baris = mx.baris.filter(function (b) { return b.muridId === muridId; })[0];
    if (!baris) return;
    var form = byId('pemantauan-form');
    if (form) form.reset();
    clearError('pemantauan-form-error');
    setValue('pemantauan-form-murid-id', muridId);
    setValue('pemantauan-form-semester', mx.semester);
    setText('pemantauan-form-murid-nama', baris.nama);
    setText('pemantauan-form-periode', (taName(mx.tahunAjaranId) || '') + ' · Semester ' + mx.semester);
    var readOnly = !hasRole('GURU_WALI') || !State.muridDampingan.some(function (m) { return m.id === muridId; });
    for (var i = 1; i <= 4; i++) {
      var aspek = mx.aspek[i - 1];
      var fs = byId('pemantauan-form-aspek-' + i);
      if (fs) {
        fs.dataset.aspek = aspek || '';
        toggle(fs, !!aspek);
      }
      setText('pemantauan-form-aspek-' + i + '-label', aspek || ('Aspek ' + i));
      var sel = aspek ? baris.sel[aspek] : null;
      setValue('pemantauan-form-aspek-' + i + '-nilai', sel ? sel.nilai : '');
      setValue('pemantauan-form-aspek-' + i + '-deskripsi', sel ? sel.deskripsi : '');
      byId('pemantauan-form-aspek-' + i + '-nilai').disabled = readOnly;
      byId('pemantauan-form-aspek-' + i + '-deskripsi').disabled = readOnly;
    }
    toggle('pemantauan-form-save-button', !readOnly);
    byId('pemantauan-form-masukan-list').innerHTML = '<li class="text-slate-400">Memuat...</li>';
    byId('pemantauan-form-riwayat-list').innerHTML = '<li class="text-slate-400">Memuat...</li>';
    hide('pemantauan-form-masukan-empty');
    hide('pemantauan-form-riwayat-empty');
    openModal('modal-pemantauan-form');

    Promise.all([
      api('perkembangan.list', { muridId: muridId, tahunAjaranId: mx.tahunAjaranId }),
      api('perkembangan.riwayat', { muridId: muridId })
    ]).then(function (res) {
      var masukan = (res[0].masukan || []).filter(function (x) { return String(x.semester) === String(mx.semester); });
      var ul = byId('pemantauan-form-masukan-list');
      ul.innerHTML = masukan.map(function (x) {
        return '<li class="rounded-lg bg-slate-50 p-3"><p class="text-xs text-slate-500">' + escapeHtml(x.aspek) + ' · ' + escapeHtml(userName(x.dariEmail)) +
          ' (' + escapeHtml(ROLE_LABEL[x.dariRole] || x.dariRole || '-') + ') · ' + escapeHtml(formatTanggal(x.dibuatPada)) + '</p><p>' + nl2br(x.isi) + '</p></li>';
      }).join('');
      toggle('pemantauan-form-masukan-empty', !masukan.length);

      var riwayat = [];
      Object.keys(res[1] || {}).forEach(function (aspek) {
        res[1][aspek].forEach(function (r) {
          if (r.tahunAjaranId === mx.tahunAjaranId && String(r.semester) === String(mx.semester)) return;
          riwayat.push({ aspek: aspek, periode: r.periode, nilai: r.nilai, deskripsi: r.deskripsi });
        });
      });
      riwayat.sort(function (a, b) { return b.periode.localeCompare(a.periode) || a.aspek.localeCompare(b.aspek); });
      var ur = byId('pemantauan-form-riwayat-list');
      ur.innerHTML = riwayat.map(function (r) {
        return '<li class="rounded-lg border border-slate-100 p-3"><p class="text-xs text-slate-500">' + escapeHtml(r.periode) + ' · ' + escapeHtml(r.aspek) + '</p>' +
          '<p class="font-medium text-brand-700">' + escapeHtml(r.nilai) + ' - ' + escapeHtml(skalaLabel(r.nilai)) + '</p>' +
          (r.deskripsi ? '<p class="text-slate-600">' + nl2br(r.deskripsi) + '</p>' : '') + '</li>';
      }).join('');
      toggle('pemantauan-form-riwayat-empty', !riwayat.length);
    }, function (err) {
      byId('pemantauan-form-masukan-list').innerHTML = '';
      byId('pemantauan-form-riwayat-list').innerHTML = '';
      showError('pemantauan-form-error', err.message);
    });
  }

  function submitPemantauanForm(e) {
    e.preventDefault();
    clearError('pemantauan-form-error');
    var items = [];
    for (var i = 1; i <= 4; i++) {
      var fs = byId('pemantauan-form-aspek-' + i);
      var aspek = fs ? fs.dataset.aspek : '';
      if (!aspek) continue;
      var nilai = getValue('pemantauan-form-aspek-' + i + '-nilai');
      var deskripsi = getValue('pemantauan-form-aspek-' + i + '-deskripsi');
      if (deskripsi && !nilai) {
        showError('pemantauan-form-error', 'Pilih capaian untuk aspek ' + aspek + ' sebelum mengisi deskripsi.');
        return;
      }
      if (nilai) items.push({ aspek: aspek, nilai: nilai, deskripsi: deskripsi });
    }
    if (!items.length) {
      showError('pemantauan-form-error', 'Isi minimal satu aspek.');
      return;
    }
    var payload = { muridId: getValue('pemantauan-form-murid-id'), semester: getValue('pemantauan-form-semester'), items: items };
    setBusy('pemantauan-form-save-button', true, 'Menyimpan...');
    api('perkembangan.saveBatch', payload).then(function () {
      setBusy('pemantauan-form-save-button', false);
      closeModal('modal-pemantauan-form');
      toast('Pemantauan ' + items.length + ' aspek tersimpan.', 'success');
      loadPemantauan();
    }, function (err) {
      setBusy('pemantauan-form-save-button', false);
      showError('pemantauan-form-error', err.message);
    });
  }

  function cetakPemantauan() {
    var mx = State.pemantauan.matrix;
    var muridId = getValue('pemantauan-form-murid-id');
    if (!mx || !muridId) return;
    generatePdf({ jenis: 'PEMANTAUAN_4_ASPEK', muridId: muridId, semester: mx.semester, tahunAjaranId: mx.tahunAjaranId }, 'Pemantauan 4 Aspek')
      .catch(function () {});
  }

  /* -------------------------------------------------------------------
   * 19. RUJUKAN BK
   * ----------------------------------------------------------------- */

  function loadRujukan() {
    apiSafe('rujukan.list', { status: getValue('rujukan-filter-status') }, 'Memuat rujukan...').then(function (list) {
      State.rujukan.list = list;
      renderRujukanTable();
    }).catch(function () {});
  }

  function renderRujukanTable() {
    var q = getValue('rujukan-filter-search').toLowerCase();
    var list = State.rujukan.list.filter(function (r) { return !q || String(r.muridNama).toLowerCase().indexOf(q) !== -1; });
    var tbody = byId('rujukan-table-body');
    toggle('rujukan-empty-state', !list.length);
    if (!tbody) return;
    tbody.innerHTML = list.map(function (r) {
      var baru = State.user && r.guruBkEmail === State.user.email && r.status === 'DIAJUKAN'
        ? ' <span class="badge bg-red-100 text-red-700">Baru</span>' : '';
      return '<tr class="hover:bg-slate-50">' +
        '<td class="whitespace-nowrap px-4 py-3 text-sm">' + escapeHtml(formatTanggal(r.diajukanPada)) + '</td>' +
        '<td class="px-4 py-3 text-sm font-medium text-slate-800">' + escapeHtml(r.muridNama) + baru + '</td>' +
        '<td class="px-4 py-3 text-sm">' + escapeHtml(teksPerujuk(r)) + '</td>' +
        '<td class="px-4 py-3 text-sm">' + escapeHtml(r.guruBkNama || '-') + '</td>' +
        '<td class="px-4 py-3 text-sm">' + statusBadge(r.status) + '</td>' +
        '<td class="whitespace-nowrap px-4 py-3 text-right text-sm"><button type="button" class="btn-secondary btn-sm" data-action="rujukan-detail" data-id="' +
        escapeHtml(r.id) + '">Detail</button></td></tr>';
    }).join('');
  }

  /** v1.9.1: nama perujuk beserta jabatannya (Wali Kelas, atau Guru Wali untuk data lama). */
  function teksPerujuk(r) {
    var nama = r.perujukNama || r.guruWaliNama || '-';
    return r.perujukJabatan ? nama + ' (' + r.perujukJabatan + ')' : nama;
  }

  /** Mengisi select kasus terbuka milik satu murid. */
  function loadKasusOptions(selectId, muridId, selectedId) {
    var el = byId(selectId);
    if (!el) return Promise.resolve();
    el.innerHTML = '<option value="">Tanpa kasus terkait</option>';
    if (!muridId) return Promise.resolve();
    return api('kasus.list', { muridId: muridId }).then(function (list) {
      var aktif = list.filter(function (k) { return k.status !== 'SELESAI' || k.id === selectedId; });
      fillSelect(selectId, aktif, 'id', function (k) { return k.judul + ' (' + String(k.status).replace(/_/g, ' ') + ')'; },
        { value: '', label: 'Tanpa kasus terkait' });
      if (selectedId) el.value = selectedId;
    }).catch(function () {});
  }

  function loadGuruBkOptions(selected) {
    var fill = function () {
      fillSelect('rujukan-form-guru-bk', State.rujukan.guruBk, 'email', 'nama', { value: '', label: 'Pilih Guru BK' });
      if (selected) setValue('rujukan-form-guru-bk', selected);
    };
    if (State.rujukan.guruBk.length) {
      fill();
      return Promise.resolve();
    }
    return api('rujukan.guruBk', {}).then(function (list) {
      State.rujukan.guruBk = list;
      fill();
    });
  }

  function openRujukanForm(mode, rujukan, preset) {
    State.rujukan.formMode = mode;
    preset = preset || {};
    var form = byId('rujukan-form');
    if (form) form.reset();
    clearError('rujukan-form-error');
    setValue('rujukan-form-id', rujukan ? rujukan.id : '');
    var title = { create: 'Buat Rujukan BK', update: 'Ubah Rujukan BK', ajukanUlang: 'Perbaiki dan Ajukan Ulang' };
    var btn = { create: 'Ajukan Rujukan', update: 'Simpan Perubahan', ajukanUlang: 'Ajukan Ulang' };
    setText('rujukan-form-title', title[mode]);
    var save = byId('rujukan-form-save-button');
    if (save) save.textContent = btn[mode];
    var muridSel = byId('rujukan-form-murid');
    var kasusSel = byId('rujukan-form-kasus');
    muridSel.disabled = mode !== 'create';
    kasusSel.disabled = mode !== 'create';
    if (rujukan) {
      if (!State.muridMap[rujukan.muridId] && State.rujukan.detail && State.rujukan.detail.murid) {
        var opt = document.createElement('option');
        opt.value = rujukan.muridId;
        opt.textContent = State.rujukan.detail.murid.nama;
        muridSel.appendChild(opt);
      }
      muridSel.value = rujukan.muridId;
      setValue('rujukan-form-alasan', rujukan.alasan);
      setValue('rujukan-form-upaya', rujukan.upayaSebelumnya);
    } else if (preset.muridId) {
      muridSel.value = preset.muridId;
    }
    globalLoading(true, 'Memuat daftar Guru BK...');
    Promise.all([
      loadGuruBkOptions(rujukan ? rujukan.guruBkEmail : ''),
      loadKasusOptions('rujukan-form-kasus', rujukan ? rujukan.muridId : (preset.muridId || ''), rujukan ? rujukan.kasusId : (preset.kasusId || ''))
    ]).then(function () {
      globalLoading(false);
      openModal('modal-rujukan-form');
    }, function (err) {
      globalLoading(false);
      toast(err.message, 'error');
    });
  }

  function submitRujukanForm(e) {
    e.preventDefault();
    clearError('rujukan-form-error');
    var mode = State.rujukan.formMode || 'create';
    var payload = {
      muridId: getValue('rujukan-form-murid'),
      guruBkEmail: getValue('rujukan-form-guru-bk'),
      kasusId: getValue('rujukan-form-kasus'),
      alasan: getValue('rujukan-form-alasan'),
      upayaSebelumnya: getValue('rujukan-form-upaya')
    };
    if (!payload.muridId || !payload.guruBkEmail || !payload.alasan || !payload.upayaSebelumnya) {
      showError('rujukan-form-error', 'Murid, Guru BK, alasan, dan upaya sebelumnya wajib diisi.');
      return;
    }
    var action = 'rujukan.create';
    if (mode !== 'create') {
      payload = { id: getValue('rujukan-form-id'), guruBkEmail: payload.guruBkEmail, alasan: payload.alasan, upayaSebelumnya: payload.upayaSebelumnya };
      action = mode === 'ajukanUlang' ? 'rujukan.ajukanUlang' : 'rujukan.update';
    }
    setBusy('rujukan-form-save-button', true, 'Menyimpan...');
    api(action, payload).then(function (saved) {
      setBusy('rujukan-form-save-button', false);
      closeModal('modal-rujukan-form');
      toast(mode === 'create' ? 'Rujukan diajukan ke Guru BK.' : (mode === 'ajukanUlang' ? 'Rujukan diajukan ulang.' : 'Rujukan diperbarui.'), 'success');
      if (State.currentPage === 'rujukan') loadRujukan();
      if (mode !== 'create') openRujukanDetail(saved.id);
    }, function (err) {
      setBusy('rujukan-form-save-button', false);
      showError('rujukan-form-error', err.message);
    });
  }

  function openRujukanDetail(id) {
    apiSafe('rujukan.get', { id: id }, 'Memuat rujukan...').then(function (d) {
      State.rujukan.detail = d;
      renderRujukanDetail();
      openModal('modal-rujukan-detail');
    }).catch(function () {});
  }

  function renderRujukanDetail() {
    var d = State.rujukan.detail;
    var r = d.rujukan;
    var me = State.user ? State.user.email : '';
    setText('rujukan-detail-murid', d.murid ? d.murid.nama + ' (NIS ' + d.murid.nis + ')' : '-');
    setText('rujukan-detail-rombel', d.murid ? d.murid.rombelNama : '-');
    setBadge('rujukan-detail-status', r.status);
    setText('rujukan-detail-guru-wali', teksPerujuk(r));
    setText('rujukan-detail-guru-bk', r.guruBkNama);
    setText('rujukan-detail-diajukan', formatWaktu(r.diajukanPada));
    setText('rujukan-detail-diproses', r.diprosesPada ? formatWaktu(r.diprosesPada) : '-');
    setText('rujukan-detail-kasus', d.kasus ? d.kasus.judul + ' (' + d.kasus.kategori + ', ' + d.kasus.urgensi + ')' : '-');
    var multi = {
      'rujukan-detail-alasan': r.alasan, 'rujukan-detail-upaya': r.upayaSebelumnya,
      'rujukan-detail-alasan-status': r.alasanStatus, 'rujukan-detail-umpan-balik': r.umpanBalik
    };
    Object.keys(multi).forEach(function (elId) {
      var el = byId(elId);
      if (el) el.innerHTML = multi[elId] ? nl2br(multi[elId]) : '-';
    });

    var penanganan = d.penanganan || [];
    toggle('rujukan-detail-penanganan-card', !!d.penanganan);
    var pl = byId('rujukan-detail-penanganan-list');
    if (pl) {
      pl.innerHTML = penanganan.length ? penanganan.slice().sort(function (a, b) { return String(a.tanggal).localeCompare(String(b.tanggal)); }).map(function (p) {
        return '<li class="rounded-lg bg-slate-50 p-3"><p class="text-xs text-slate-500">' + escapeHtml(formatTanggal(p.tanggal)) + ' · ' + escapeHtml(userName(p.olehEmail)) + '</p>' +
          '<p class="font-medium">' + nl2br(p.tindakan) + '</p>' + (p.hasil ? '<p class="text-slate-600">' + nl2br(p.hasil) + '</p>' : '') + '</li>';
      }).join('') : '<li class="text-slate-500">Belum ada riwayat penanganan.</li>';
    }

    var isBk = r.guruBkEmail === me && hasRole('GURU_BK');
    var bkProses = isBk && (r.status === 'DIAJUKAN' || r.status === 'DITERIMA');
    toggle('rujukan-detail-bk-panel', bkProses);
    if (bkProses) {
      var sel = byId('rujukan-proses-keputusan');
      Array.prototype.forEach.call(sel.options, function (o) {
        if (!o.value) return;
        var allowed = r.status === 'DIAJUKAN' ? ['TERIMA', 'TOLAK', 'KEMBALIKAN'] : ['SELESAI'];
        o.disabled = allowed.indexOf(o.value) === -1;
        o.hidden = o.disabled;
      });
      sel.value = '';
      setValue('rujukan-proses-alasan', '');
      setValue('rujukan-proses-umpan-balik', r.umpanBalik || '');
      clearError('rujukan-proses-error');
    }
    var bkCatatan = isBk && (r.status === 'DITERIMA' || r.status === 'SELESAI');
    toggle('rujukan-detail-catatan-panel', bkCatatan);
    if (bkCatatan) {
      resetBkCatatanForm();
      loadBkCatatan();
    }

    renderDokumenList('rujukan-detail-dokumen-list', d.dokumen, 'Belum ada dokumen rujukan.');

    // v1.9.1: tombol ubah hanya untuk Wali Kelas murid ini (tanda dari server).
    var owner = !!d.bolehKelola && hasRole('WALI_KELAS');
    toggle('rujukan-detail-batal-button', owner && r.status === 'DIAJUKAN');
    toggle('rujukan-detail-edit-button', owner && r.status === 'DIAJUKAN');
    toggle('rujukan-detail-ajukan-ulang-button', owner && r.status === 'DIKEMBALIKAN');
    toggle('rujukan-detail-cetak-button', owner || isBk || hasRole('KEPALA_SEKOLAH'));
  }

  function submitRujukanProses() {
    var d = State.rujukan.detail;
    if (!d) return;
    clearError('rujukan-proses-error');
    var payload = {
      id: d.rujukan.id,
      keputusan: getValue('rujukan-proses-keputusan'),
      alasanStatus: getValue('rujukan-proses-alasan'),
      umpanBalik: getValue('rujukan-proses-umpan-balik')
    };
    if (!payload.keputusan) {
      showError('rujukan-proses-error', 'Pilih keputusan.');
      return;
    }
    if ((payload.keputusan === 'TOLAK' || payload.keputusan === 'KEMBALIKAN') && !payload.alasanStatus) {
      showError('rujukan-proses-error', 'Alasan wajib diisi untuk menolak atau mengembalikan rujukan.');
      return;
    }
    if (payload.keputusan === 'SELESAI' && !payload.umpanBalik) {
      showError('rujukan-proses-error', 'Umpan balik umum wajib diisi saat menyelesaikan rujukan.');
      return;
    }
    setBusy('rujukan-proses-submit-button', true, 'Menyimpan...');
    api('rujukan.proses', payload).then(function () {
      setBusy('rujukan-proses-submit-button', false);
      toast('Keputusan rujukan tersimpan.', 'success');
      openRujukanDetail(d.rujukan.id);
      if (State.currentPage === 'rujukan') loadRujukan();
    }, function (err) {
      setBusy('rujukan-proses-submit-button', false);
      showError('rujukan-proses-error', err.message);
    });
  }

  function batalRujukan() {
    var d = State.rujukan.detail;
    if (!d) return;
    confirmDialog('Batalkan Rujukan', 'Rujukan untuk ' + (d.murid ? d.murid.nama : 'murid ini') + ' akan dibatalkan. Status kasus dikembalikan.', 'Ya, Batalkan').then(function (ok) {
      if (!ok) return;
      apiSafe('rujukan.batal', { id: d.rujukan.id, alasan: 'Dibatalkan oleh Wali Kelas sebelum diproses.' }, 'Membatalkan...').then(function () {
        toast('Rujukan dibatalkan.', 'success');
        openRujukanDetail(d.rujukan.id);
        if (State.currentPage === 'rujukan') loadRujukan();
      }).catch(function () {});
    });
  }

  function cetakRujukan() {
    var d = State.rujukan.detail;
    if (!d) return;
    generatePdf({ jenis: 'RUJUKAN_BK', rujukanId: d.rujukan.id }, 'Formulir Rujukan BK').then(function () {
      openRujukanDetail(d.rujukan.id);
    }).catch(function () {});
  }

  /* Catatan BK rahasia. Hanya untuk Guru BK penerima. Tidak pernah masuk PDF. */

  function loadBkCatatan() {
    var d = State.rujukan.detail;
    var ul = byId('bk-catatan-list');
    if (!d || !ul) return;
    ul.innerHTML = '<li class="text-slate-400">Memuat...</li>';
    api('bk.catatan.list', { rujukanId: d.rujukan.id }).then(function (list) {
      State.rujukan.catatan = list;
      ul.innerHTML = list.map(function (c) {
        return '<li class="rounded-lg border border-red-100 bg-white p-3"><div class="flex items-start justify-between gap-2"><div class="min-w-0">' +
          '<p class="text-xs text-slate-500">' + escapeHtml(formatTanggal(c.tanggal)) + ' · ' + escapeHtml(c.jenisLayanan || 'Layanan') + '</p>' +
          '<p class="mt-1">' + nl2br(c.isi) + '</p>' +
          (c.rencanaTindakLanjut ? '<p class="mt-1 text-xs text-slate-600"><span class="font-medium">Rencana:</span> ' + nl2br(c.rencanaTindakLanjut) + '</p>' : '') +
          '</div><button type="button" class="btn-secondary btn-sm shrink-0" data-action="bk-catatan-edit" data-id="' + escapeHtml(c.id) + '">Ubah</button></div></li>';
      }).join('');
      toggle('bk-catatan-empty', !list.length);
    }, function (err) {
      ul.innerHTML = '';
      showError('bk-catatan-form-error', err.message);
    });
  }

  function resetBkCatatanForm() {
    setValue('bk-catatan-form-id', '');
    setValue('bk-catatan-form-tanggal', todayStr());
    setValue('bk-catatan-form-jenis-layanan', '');
    setValue('bk-catatan-form-isi', '');
    setValue('bk-catatan-form-rencana', '');
    clearError('bk-catatan-form-error');
  }

  function editBkCatatan(id) {
    var c = (State.rujukan.catatan || []).filter(function (x) { return x.id === id; })[0];
    if (!c) return;
    setValue('bk-catatan-form-id', c.id);
    setValue('bk-catatan-form-tanggal', c.tanggal);
    setValue('bk-catatan-form-jenis-layanan', c.jenisLayanan);
    setValue('bk-catatan-form-isi', c.isi);
    setValue('bk-catatan-form-rencana', c.rencanaTindakLanjut);
    var isi = byId('bk-catatan-form-isi');
    if (isi) isi.focus();
  }

  function submitBkCatatan(e) {
    e.preventDefault();
    var d = State.rujukan.detail;
    if (!d) return;
    clearError('bk-catatan-form-error');
    var payload = {
      rujukanId: d.rujukan.id,
      tanggal: getValue('bk-catatan-form-tanggal'),
      jenisLayanan: getValue('bk-catatan-form-jenis-layanan'),
      isi: getValue('bk-catatan-form-isi'),
      rencanaTindakLanjut: getValue('bk-catatan-form-rencana')
    };
    var id = getValue('bk-catatan-form-id');
    if (id) payload.id = id;
    if (!payload.tanggal || !payload.isi) {
      showError('bk-catatan-form-error', 'Tanggal dan isi catatan wajib diisi.');
      return;
    }
    setBusy('bk-catatan-form-save-button', true, 'Menyimpan...');
    api('bk.catatan.save', payload).then(function () {
      setBusy('bk-catatan-form-save-button', false);
      toast('Catatan konseling tersimpan di arsip BK terpisah.', 'success');
      resetBkCatatanForm();
      loadBkCatatan();
    }, function (err) {
      setBusy('bk-catatan-form-save-button', false);
      showError('bk-catatan-form-error', err.message);
    });
  }

  /* -------------------------------------------------------------------
   * 20. KOORDINASI WALI KELAS / GURU MAPEL
   * ----------------------------------------------------------------- */

  function canUseKoordinasiWalas() {
    return hasAnyRole(['GURU_WALI', 'WALI_KELAS', 'GURU_MAPEL']);
  }

  function loadKoordinasiPage() {
    // v1.12: Guru Wali dan Guru Mapel hanya punya satu tab, jadi baris tab disembunyikan.
    var tabs = byId('koordinasi-tabs');
    if (tabs) tabs.style.display = (canUseKoordinasiWalas() && bolehLihatOrtu()) ? '' : 'none';
    var walasTab = byId('koordinasi-tab-walas');
    if (!canUseKoordinasiWalas()) {
      if (walasTab) walasTab.style.display = 'none';
      activateTabById('koordinasi-tab-ortu');
      return;
    }
    if (walasTab) walasTab.style.display = '';
    var active = document.querySelector('#koordinasi-tabs .tab-button-active');
    if (active && active.id === 'koordinasi-tab-ortu' && hasAnyRole(['WALI_KELAS', 'GURU_BK', 'KEPALA_SEKOLAH'])) {
      activateTabById('koordinasi-tab-ortu');
    } else {
      activateTabById('koordinasi-tab-walas');
    }
  }

  function loadKoordinasi() {
    if (!canUseKoordinasiWalas()) return;
    apiSafe('koordinasi.list', { status: getValue('koordinasi-filter-status') }, 'Memuat koordinasi...').then(function (list) {
      State.koordinasi.list = list;
      renderKoordinasiList();
    }).catch(function () {});
  }

  function renderKoordinasiList() {
    var arah = getValue('koordinasi-filter-arah');
    var list = State.koordinasi.list.filter(function (k) { return !arah || k.arah === arah; });
    var box = byId('koordinasi-list');
    toggle('koordinasi-empty-state', !list.length);
    if (!box) return;
    box.innerHTML = list.map(function (k) {
      var arahBadge = k.arah === 'MASUK'
        ? '<span class="badge bg-brand-100 text-brand-700">Masuk</span>'
        : '<span class="badge bg-slate-100 text-slate-600">Keluar</span>';
      var jml = (k.balasan || []).length;
      return '<div class="card flex flex-wrap items-start justify-between gap-3 p-4">' +
        '<div class="min-w-0 flex-1"><div class="flex flex-wrap items-center gap-2"><p class="font-semibold text-slate-800">' + escapeHtml(k.subjek) + '</p>' +
        arahBadge + statusBadge(k.status) + '</div>' +
        '<p class="mt-1 text-sm text-slate-600">Murid: ' + escapeHtml(k.muridNama) + '</p>' +
        '<p class="text-xs text-slate-500">' + escapeHtml(k.dariNama) + ' → ' + escapeHtml(k.kepadaNama) + ' (' + escapeHtml(ROLE_LABEL[k.kepadaRole] || k.kepadaRole) + ') · ' +
        escapeHtml(formatWaktu(k.dibuatPada)) + ' · ' + jml + ' balasan</p></div>' +
        '<button type="button" class="btn-secondary btn-sm" data-action="koordinasi-thread" data-id="' + escapeHtml(k.id) + '">Buka</button></div>';
    }).join('');
  }

  function openKoordinasiForm() {
    var form = byId('koordinasi-form');
    if (form) form.reset();
    clearError('koordinasi-form-error');
    byId('koordinasi-form-penerima').innerHTML = '<option value="">Pilih murid terlebih dahulu</option>';
    byId('koordinasi-form-kasus').innerHTML = '<option value="">Tanpa kasus terkait</option>';
    openModal('modal-koordinasi-form');
  }

  function onKoordinasiMuridChange() {
    var muridId = getValue('koordinasi-form-murid');
    var sel = byId('koordinasi-form-penerima');
    if (!muridId) {
      sel.innerHTML = '<option value="">Pilih murid terlebih dahulu</option>';
      loadKasusOptions('koordinasi-form-kasus', '', '');
      return;
    }
    sel.innerHTML = '<option value="">Memuat...</option>';
    api('koordinasi.penerima', { muridId: muridId }).then(function (list) {
      State.koordinasi.penerima = list;
      if (!list.length) {
        sel.innerHTML = '<option value="">Belum ada Wali Kelas atau Guru Mapel untuk kelas ini</option>';
        return;
      }
      fillSelect('koordinasi-form-penerima', list.map(function (p) {
        return { value: p.email + '|' + p.role, label: p.nama + ' · ' + p.keterangan };
      }), 'value', 'label', { value: '', label: 'Pilih penerima' });
    }, function (err) {
      sel.innerHTML = '<option value="">Gagal memuat penerima</option>';
      toast(err.message, 'error');
    });
    loadKasusOptions('koordinasi-form-kasus', muridId, '');
  }

  function submitKoordinasiForm(e) {
    e.preventDefault();
    clearError('koordinasi-form-error');
    var penerima = getValue('koordinasi-form-penerima').split('|');
    var payload = {
      muridId: getValue('koordinasi-form-murid'),
      kepadaEmail: penerima[0] || '',
      kepadaRole: penerima[1] || '',
      kasusId: getValue('koordinasi-form-kasus'),
      subjek: getValue('koordinasi-form-subjek'),
      pesan: getValue('koordinasi-form-pesan')
    };
    if (!payload.muridId || !payload.kepadaEmail || !payload.subjek || !payload.pesan) {
      showError('koordinasi-form-error', 'Murid, penerima, subjek, dan pesan wajib diisi.');
      return;
    }
    setBusy('koordinasi-form-save-button', true, 'Mengirim...');
    api('koordinasi.create', payload).then(function () {
      setBusy('koordinasi-form-save-button', false);
      closeModal('modal-koordinasi-form');
      toast('Permintaan koordinasi terkirim.', 'success');
      if (State.currentPage === 'koordinasi') loadKoordinasi();
    }, function (err) {
      setBusy('koordinasi-form-save-button', false);
      showError('koordinasi-form-error', err.message);
    });
  }

  function openKoordinasiThread(id) {
    apiSafe('koordinasi.get', { id: id }, 'Memuat koordinasi...').then(function (d) {
      State.koordinasi.detail = d;
      renderKoordinasiThread();
      openModal('modal-koordinasi-thread');
    }).catch(function () {});
  }

  function renderKoordinasiThread() {
    var d = State.koordinasi.detail;
    var k = d.koordinasi;
    var me = State.user ? State.user.email : '';
    setText('koordinasi-thread-subjek', k.subjek);
    setText('koordinasi-thread-murid', d.murid ? d.murid.nama + ' · ' + d.murid.rombelNama : '-');
    setText('koordinasi-thread-peserta', k.dariNama + ' → ' + k.kepadaNama);
    setBadge('koordinasi-thread-status', k.status);
    var kasus = byId('koordinasi-thread-kasus');
    if (kasus) {
      toggle(kasus, !!d.kasus);
      if (d.kasus) kasus.textContent = 'Kasus: ' + d.kasus.judul;
    }
    setText('koordinasi-thread-pesan-awal-meta', k.dariNama + ' · ' + formatWaktu(k.dibuatPada));
    setText('koordinasi-thread-pesan-awal-isi', k.pesan);
    var ul = byId('koordinasi-thread-balasan-list');
    if (ul) {
      ul.innerHTML = d.balasan.map(function (b) {
        var mine = b.olehEmail === me;
        return '<li class="rounded-xl p-4 ' + (mine ? 'ml-8 bg-brand-50' : 'mr-8 bg-white border border-slate-200') + '">' +
          '<p class="mb-1 text-xs text-slate-500">' + escapeHtml(b.olehNama) + ' · ' + escapeHtml(formatWaktu(b.dibuatPada)) + '</p>' +
          '<p class="whitespace-pre-line text-sm">' + escapeHtml(b.pesan) + '</p></li>';
      }).join('');
    }
    var terbuka = k.status !== 'DITUTUP';
    toggle('koordinasi-thread-reply-group', terbuka);
    toggle('koordinasi-thread-reply-button', terbuka);
    toggle('koordinasi-thread-tutup-button', terbuka && k.dariEmail === me);
    setValue('koordinasi-thread-reply-input', '');
    clearError('koordinasi-thread-error');
  }

  function replyKoordinasi() {
    var d = State.koordinasi.detail;
    if (!d) return;
    clearError('koordinasi-thread-error');
    var pesan = getValue('koordinasi-thread-reply-input');
    if (!pesan) {
      showError('koordinasi-thread-error', 'Tulis balasan terlebih dahulu.');
      return;
    }
    setBusy('koordinasi-thread-reply-button', true, 'Mengirim...');
    api('koordinasi.reply', { koordinasiId: d.koordinasi.id, pesan: pesan }).then(function () {
      setBusy('koordinasi-thread-reply-button', false);
      toast('Balasan terkirim.', 'success');
      openKoordinasiThread(d.koordinasi.id);
      if (State.currentPage === 'koordinasi') loadKoordinasi();
    }, function (err) {
      setBusy('koordinasi-thread-reply-button', false);
      showError('koordinasi-thread-error', err.message);
    });
  }

  function tutupKoordinasi() {
    var d = State.koordinasi.detail;
    if (!d) return;
    confirmDialog('Tutup Koordinasi', 'Koordinasi "' + d.koordinasi.subjek + '" akan ditutup. Balasan baru tidak dapat dikirim.', 'Ya, Tutup').then(function (ok) {
      if (!ok) return;
      apiSafe('koordinasi.tutup', { id: d.koordinasi.id }, 'Menutup...').then(function () {
        toast('Koordinasi ditutup.', 'success');
        openKoordinasiThread(d.koordinasi.id);
        if (State.currentPage === 'koordinasi') loadKoordinasi();
      }).catch(function () {});
    });
  }

  /* -------------------------------------------------------------------
   * 21. KOMUNIKASI ORANG TUA
   * ----------------------------------------------------------------- */

  function loadKomunikasi() {
    var pre = Promise.resolve();
    if (hasRole('KEPALA_SEKOLAH')) {
      pre = ensureMuridMap().then(function (map) {
        var sel = byId('komunikasi-filter-murid');
        if (sel && sel.options.length <= 1) {
          var list = Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { return a.nama.localeCompare(b.nama); });
          fillSelect('komunikasi-filter-murid', list, 'id', function (m) { return m.nama + ' (' + (m.rombelNama || '-') + ')'; },
            { value: '', label: 'Semua murid' });
        }
      });
    }
    globalLoading(true, 'Memuat komunikasi...');
    pre.then(function () {
      return api('komunikasi.list', { muridId: getValue('komunikasi-filter-murid') });
    }).then(function (list) {
      globalLoading(false);
      State.komunikasi.list = list;
      renderKomunikasiTable();
    }, function (err) {
      globalLoading(false);
      toast(err.message, 'error');
    });
  }

  function renderKomunikasiTable() {
    var list = State.komunikasi.list;
    var tbody = byId('komunikasi-table-body');
    toggle('komunikasi-empty-state', !list.length);
    if (!tbody) return;
    var me = State.user ? State.user.email : '';
    tbody.innerHTML = list.map(function (k) {
      var ringkas = String(k.ringkasan || '');
      if (ringkas.length > 120) ringkas = ringkas.slice(0, 117) + '...';
      var milik = k.guruWaliEmail === me;
      var nama = k.muridNama || muridName(k.muridId);
      return '<tr class="hover:bg-slate-50">' +
        '<td class="whitespace-nowrap px-4 py-3 text-sm">' + escapeHtml(formatTanggal(k.tanggal)) + '</td>' +
        '<td class="px-4 py-3 text-sm font-medium text-slate-800">' + escapeHtml(nama) + '</td>' +
        '<td class="px-4 py-3 text-sm">' + escapeHtml(k.pencatatNama || userName(k.guruWaliEmail)) + '</td>' +
        '<td class="px-4 py-3 text-sm">' + escapeHtml(k.media) + '</td>' +
        '<td class="px-4 py-3 text-sm">' + escapeHtml(k.pihak) + '</td>' +
        '<td class="px-4 py-3 text-sm text-slate-600">' + escapeHtml(ringkas) + '</td>' +
        '<td class="whitespace-nowrap px-4 py-3 text-right text-sm"><button type="button" class="btn-secondary btn-sm" data-action="komunikasi-open" data-id="' +
        escapeHtml(k.id) + '">' + (milik ? 'Ubah' : 'Lihat') + '</button></td></tr>';
    }).join('');
  }

  function setKomunikasiFormReadOnly(readOnly) {
    ['komunikasi-form-murid', 'komunikasi-form-tanggal', 'komunikasi-form-media', 'komunikasi-form-pihak', 'komunikasi-form-kasus',
      'komunikasi-form-ringkasan', 'komunikasi-form-tindak-lanjut'].forEach(function (id) {
      var el = byId(id);
      if (el) el.disabled = readOnly;
    });
    toggle('komunikasi-form-save-button', !readOnly);
  }

  function openKomunikasiForm(item) {
    var form = byId('komunikasi-form');
    if (form) form.reset();
    clearError('komunikasi-form-error');
    var me = State.user ? State.user.email : '';
    var readOnly = !!item && item.guruWaliEmail !== me;
    setKomunikasiFormReadOnly(readOnly);
    if (!item) {
      setText('komunikasi-form-title', 'Catat Komunikasi Orang Tua');
      setValue('komunikasi-form-id', '');
      setValue('komunikasi-form-tanggal', todayStr());
      var preset = getValue('komunikasi-filter-murid');
      setValue('komunikasi-form-murid', preset);
      loadKasusOptions('komunikasi-form-kasus', preset, '');
      openModal('modal-komunikasi-form');
      return;
    }
    setText('komunikasi-form-title', readOnly ? 'Catatan Komunikasi Orang Tua' : 'Ubah Komunikasi Orang Tua');
    setValue('komunikasi-form-id', item.id);
    var muridSel = byId('komunikasi-form-murid');
    if (muridSel && !Array.prototype.some.call(muridSel.options, function (o) { return o.value === item.muridId; })) {
      var opt = document.createElement('option');
      opt.value = item.muridId;
      opt.textContent = item.muridNama || muridName(item.muridId);
      muridSel.appendChild(opt);
    }
    setValue('komunikasi-form-murid', item.muridId);
    setValue('komunikasi-form-tanggal', item.tanggal);
    var mediaSel = byId('komunikasi-form-media');
    if (mediaSel && item.media && !Array.prototype.some.call(mediaSel.options, function (o) { return o.value === item.media; })) {
      var mo = document.createElement('option');
      mo.value = item.media;
      mo.textContent = item.media;
      mediaSel.appendChild(mo);
    }
    setValue('komunikasi-form-media', item.media);
    setValue('komunikasi-form-pihak', item.pihak);
    setValue('komunikasi-form-ringkasan', item.ringkasan);
    setValue('komunikasi-form-tindak-lanjut', item.tindakLanjut);
    if (readOnly) {
      byId('komunikasi-form-kasus').innerHTML = '<option value="">' + (item.kasusId ? 'Terkait kasus' : 'Tanpa kasus terkait') + '</option>';
      openModal('modal-komunikasi-form');
      return;
    }
    loadKasusOptions('komunikasi-form-kasus', item.muridId, item.kasusId).then(function () {
      openModal('modal-komunikasi-form');
    });
  }

  function submitKomunikasiForm(e) {
    e.preventDefault();
    clearError('komunikasi-form-error');
    var payload = {
      muridId: getValue('komunikasi-form-murid'),
      tanggal: getValue('komunikasi-form-tanggal'),
      media: getValue('komunikasi-form-media'),
      pihak: getValue('komunikasi-form-pihak'),
      kasusId: getValue('komunikasi-form-kasus'),
      ringkasan: getValue('komunikasi-form-ringkasan'),
      tindakLanjut: getValue('komunikasi-form-tindak-lanjut')
    };
    var id = getValue('komunikasi-form-id');
    if (id) payload.id = id;
    if (!payload.muridId || !payload.tanggal || !payload.media || !payload.pihak || !payload.ringkasan) {
      showError('komunikasi-form-error', 'Murid, tanggal, media, pihak, dan ringkasan wajib diisi.');
      return;
    }
    setBusy('komunikasi-form-save-button', true, 'Menyimpan...');
    api('komunikasi.save', payload).then(function () {
      setBusy('komunikasi-form-save-button', false);
      closeModal('modal-komunikasi-form');
      toast('Catatan komunikasi tersimpan.', 'success');
      if (State.currentPage === 'koordinasi') loadKomunikasi();
    }, function (err) {
      setBusy('komunikasi-form-save-button', false);
      showError('komunikasi-form-error', err.message);
    });
  }

  /* -------------------------------------------------------------------
   * 22. LAPORAN AKHIR SEMESTER
   * ----------------------------------------------------------------- */

  function loadLaporan() {
    var semester = getValue('laporan-filter-semester') || semesterAktif();
    var rombelId = getValue('laporan-filter-rombel');
    var tbody = byId('laporan-rekap-table-body');
    if (!hasRole('GURU_WALI') && !rombelId) {
      State.laporan.rekap = null;
      if (tbody) tbody.innerHTML = '';
      ['laporan-summary-final', 'laporan-summary-draf', 'laporan-summary-belum'].forEach(function (id) { setText(id, '0'); });
      var empty = byId('laporan-empty-state');
      if (empty) empty.textContent = 'Pilih kelas untuk melihat rekap laporan.';
      show(empty);
      return;
    }
    apiSafe('laporan.rekap', { semester: semester, rombelId: rombelId }, 'Memuat rekap laporan...').then(function (rekap) {
      State.laporan.rekap = rekap;
      State.laporan.semester = semester;
      renderLaporanRekap();
    }).catch(function () {});
  }

  function renderLaporanRekap() {
    var rekap = State.laporan.rekap;
    if (!rekap) return;
    var count = { FINAL: 0, DRAF: 0, BELUM: 0 };
    rekap.baris.forEach(function (b) { count[b.statusLaporan] = (count[b.statusLaporan] || 0) + 1; });
    setText('laporan-summary-final', String(count.FINAL));
    setText('laporan-summary-draf', String(count.DRAF));
    setText('laporan-summary-belum', String(count.BELUM));
    var status = getValue('laporan-filter-status');
    var list = rekap.baris.filter(function (b) { return !status || b.statusLaporan === status; });
    var empty = byId('laporan-empty-state');
    if (empty) empty.textContent = 'Belum ada murid untuk periode ini.';
    toggle(empty, !list.length);
    var tbody = byId('laporan-rekap-table-body');
    if (!tbody) return;
    tbody.innerHTML = list.map(function (b) {
      return '<tr class="hover:bg-slate-50">' +
        '<td class="px-4 py-3 text-sm"><p class="font-medium text-slate-800">' + escapeHtml(b.nama) + '</p><p class="text-xs text-slate-500">' + escapeHtml(b.nis) + '</p></td>' +
        '<td class="px-4 py-3 text-center text-sm">' + b.jumlahTugas + '</td>' +
        '<td class="px-4 py-3 text-center text-sm text-emerald-700">' + b.tepat + '</td>' +
        '<td class="px-4 py-3 text-center text-sm text-amber-600">' + b.terlambat + '</td>' +
        '<td class="px-4 py-3 text-center text-sm font-semibold ' + (b.tidak ? 'text-red-700' : 'text-slate-500') + '">' + b.tidak + '</td>' +
        '<td class="px-4 py-3 text-center text-sm">' + (b.soalTarget ? b.soalDikerjakan + ' / ' + b.soalTarget +
          '<span class="block">' + keteranganSoal(b.soalDikerjakan, b.soalTarget) + '</span>' : '-') + '</td>' +
        '<td class="px-4 py-3 text-sm">' + statusBadge(b.statusLaporan) + '</td>' +
        '<td class="whitespace-nowrap px-4 py-3 text-right text-sm"><button type="button" class="btn-secondary btn-sm" data-action="laporan-open" data-id="' +
        escapeHtml(b.muridId) + '">Buka</button></td></tr>';
    }).join('');
  }

  function openLaporanEditor(muridId) {
    var semester = State.laporan.semester || getValue('laporan-filter-semester') || semesterAktif();
    apiSafe('laporan.get', { muridId: muridId, semester: semester }, 'Memuat laporan...').then(function (d) {
      State.laporan.current = d;
      renderLaporanEditor();
      openModal('modal-laporan-editor');
    }).catch(function () {});
  }

  function renderLaporanEditor() {
    var d = State.laporan.current;
    var me = State.user ? State.user.email : '';
    setText('laporan-editor-murid-nama', d.murid.nama);
    setText('laporan-editor-nis', d.murid.nis);
    setText('laporan-editor-rombel', d.murid.rombelNama);
    setText('laporan-editor-periode', 'Tahun Ajaran ' + d.tahunAjaran + ' · Semester ' + d.semester);
    setBadge('laporan-editor-status-badge', d.laporan.status);
    setValue('laporan-editor-murid-id', d.murid.id);
    setValue('laporan-editor-semester', d.semester);
    setValue('laporan-editor-tahun-ajaran-id', d.tahunAjaranId);

    // v1.9: rekap pengerjaan tugas persiapan TKA dan UTBK
    var t = d.tugas || {
      total: 0, tepat: 0, terlambat: 0, tidak: 0, soalTarget: 0, soalDikerjakan: 0, keteranganSoal: '-',
      perKategori: [], perSubtes: [], tidakDikerjakan: []
    };
    setText('laporan-editor-tugas-total', String(t.total));
    setText('laporan-editor-tugas-tepat', String(t.tepat));
    setText('laporan-editor-tugas-terlambat', String(t.terlambat) + (t.hariTerlambat ? ' (' + t.hariTerlambat + ' hari)' : ''));
    setText('laporan-editor-tugas-tidak', String(t.tidak));
    setText('laporan-editor-tugas-soal', t.soalDikerjakan + ' / ' + t.soalTarget);
    setText('laporan-editor-tugas-keterangan', t.soalTarget ? 'Keterangan: ' + t.keteranganSoal : 'Belum ada tugas dengan jumlah soal.');
    byId('laporan-editor-tugas-kategori').innerHTML = t.perKategori.map(function (k) {
      return '<li>' + escapeHtml(k.label) + ': ' + (k.total ? k.sudah + ' dari ' + k.total + ' tugas (' + Math.round(k.sudah * 100 / k.total) + '%)' : 'belum ada tugas') + '</li>';
    }).join('');
    byId('laporan-editor-subtes-table-body').innerHTML = t.perSubtes.map(function (s) {
      return '<tr><td class="px-4 py-2 text-sm">' + badgeKategori(s.kategori, s.kategori || 'Lama') + ' ' + escapeHtml(s.subtesLabel) + '</td>' +
        '<td class="px-4 py-2 text-center text-sm">' + s.tugas + '</td>' +
        '<td class="px-4 py-2 text-center text-sm text-emerald-700">' + s.tepat + '</td>' +
        '<td class="px-4 py-2 text-center text-sm text-amber-600">' + s.terlambat + '</td>' +
        '<td class="px-4 py-2 text-center text-sm text-red-700">' + s.tidak + '</td>' +
        '<td class="px-4 py-2 text-center text-sm">' + s.soalDikerjakan + ' / ' + s.soalTarget + '</td>' +
        '<td class="px-4 py-2 text-sm">' + keteranganSoal(s.soalDikerjakan, s.soalTarget) + '</td></tr>';
    }).join('');
    toggle('laporan-editor-subtes-empty', !t.perSubtes.length);
    byId('laporan-editor-tidak-list').innerHTML = t.tidakDikerjakan.map(function (x) {
      return '<li class="rounded-lg border border-red-100 bg-red-50/50 px-3 py-2"><p class="font-medium">' + escapeHtml(formatTanggal(x.tanggal)) + ' · ' + escapeHtml(x.namaTugas) + '</p>' +
        (x.catatan ? '<p class="text-xs text-slate-500">Catatan: ' + escapeHtml(x.catatan) + '</p>' : '') +
        '<div class="mt-1 text-xs">' + teksTindakLanjut(x.tindakLanjut) + '</div></li>';
    }).join('');
    toggle('laporan-editor-tidak-empty', !t.tidakDikerjakan.length);

    setValue('laporan-editor-catatan', d.laporan.catatanGuruWali);
    setValue('laporan-editor-rekomendasi', d.laporan.rekomendasi);
    renderDokumenList('laporan-editor-dokumen-list', d.dokumen, 'Belum ada PDF laporan.');
    clearError('laporan-editor-error');

    var final = d.laporan.status === 'FINAL';
    var bolehUbah = hasRole('GURU_WALI') && !!d.guruWali && d.guruWali.email === me;
    byId('laporan-editor-catatan').disabled = final || !bolehUbah;
    byId('laporan-editor-rekomendasi').disabled = final || !bolehUbah;
    toggle('laporan-editor-buka-kembali-button', final && bolehUbah);
    toggle('laporan-editor-save-button', !final && bolehUbah);
    toggle('laporan-editor-finalisasi-button', !final && bolehUbah);
  }

  function laporanPayload() {
    return {
      muridId: getValue('laporan-editor-murid-id'),
      semester: getValue('laporan-editor-semester'),
      tahunAjaranId: getValue('laporan-editor-tahun-ajaran-id'),
      catatanGuruWali: getValue('laporan-editor-catatan'),
      rekomendasi: getValue('laporan-editor-rekomendasi')
    };
  }

  function simpanLaporan() {
    clearError('laporan-editor-error');
    var payload = laporanPayload();
    setBusy('laporan-editor-save-button', true, 'Menyimpan...');
    api('laporan.save', payload).then(function () {
      setBusy('laporan-editor-save-button', false);
      toast('Draf laporan tersimpan.', 'success');
      openLaporanEditor(payload.muridId);
      loadLaporan();
    }, function (err) {
      setBusy('laporan-editor-save-button', false);
      showError('laporan-editor-error', err.message);
    });
  }

  function finalisasiLaporan() {
    clearError('laporan-editor-error');
    var payload = laporanPayload();
    var d = State.laporan.current;
    var pesan = 'Laporan akan dikunci dan PDF berkop disimpan ke arsip.';
    if (!d.tugas || !d.tugas.total) pesan += ' Perhatian: belum ada tugas yang dicentang pada semester ini.';
    if (!payload.catatanGuruWali) pesan += ' Catatan Guru Wali masih kosong.';
    confirmDialog('Finalisasi Laporan', pesan, 'Ya, Finalisasi').then(function (ok) {
      if (!ok) return;
      pdfOverlay(true, 'Memfinalisasi dan menyusun PDF laporan...');
      api('laporan.finalisasi', payload).then(function (res) {
        pdfOverlay(false);
        if (res.dokumen && res.dokumen.base64) downloadBase64(res.dokumen.namaFile, res.dokumen.mimeType, res.dokumen.base64);
        toast('Laporan final dan tersimpan di arsip.', 'success');
        openLaporanEditor(payload.muridId);
        loadLaporan();
      }, function (err) {
        pdfOverlay(false);
        showError('laporan-editor-error', err.message);
      });
    });
  }

  function bukaKembaliLaporan() {
    var payload = laporanPayload();
    confirmDialog('Buka Kembali Laporan', 'Status laporan kembali menjadi DRAF. PDF lama tetap tersimpan di arsip.', 'Ya, Buka Kembali').then(function (ok) {
      if (!ok) return;
      apiSafe('laporan.bukaKembali', { muridId: payload.muridId, semester: payload.semester, tahunAjaranId: payload.tahunAjaranId }, 'Memproses...').then(function () {
        toast('Laporan dibuka kembali.', 'success');
        openLaporanEditor(payload.muridId);
        loadLaporan();
      }).catch(function () {});
    });
  }

  function previewLaporanPdf() {
    var payload = laporanPayload();
    var d = State.laporan.current;
    var lanjut = Promise.resolve();
    var bolehUbah = d && d.laporan.status !== 'FINAL' && hasRole('GURU_WALI') && d.guruWali && State.user && d.guruWali.email === State.user.email;
    if (bolehUbah && (payload.catatanGuruWali !== (d.laporan.catatanGuruWali || '') || payload.rekomendasi !== (d.laporan.rekomendasi || ''))) {
      lanjut = api('laporan.save', payload);
    }
    lanjut.then(function () {
      return generatePdf({ jenis: 'LAPORAN_AKHIR_SEMESTER', muridId: payload.muridId, semester: payload.semester, tahunAjaranId: payload.tahunAjaranId },
        'Laporan Akhir Semester');
    }).then(function () {
      openLaporanEditor(payload.muridId);
    }).catch(function (err) {
      if (err && err.message) showError('laporan-editor-error', err.message);
    });
  }

  /* -------------------------------------------------------------------
   * 22A. KASUS DAN RIWAYAT PENANGANAN
   *      Sumber dropdown "Kasus Terkait" di Rujukan, Koordinasi,
   *      Komunikasi Orang Tua, dan Agenda.
   * ----------------------------------------------------------------- */

  var URGENSI_URUT = { TINGGI: 0, SEDANG: 1, RENDAH: 2 };

  function canOpenKasusDetail() {
    return hasAnyRole(['GURU_WALI', 'WALI_KELAS', 'KEPALA_SEKOLAH']);
  }

  function loadKasus() {
    apiSafe('kasus.list', {}, 'Memuat kasus...').then(function (list) {
      State.kasus.list = list;
      list.forEach(function (k) {
        if (k.muridId && !State.muridMap[k.muridId]) State.muridMap[k.muridId] = { id: k.muridId, nama: k.muridNama };
      });
      renderKasusTable();
    }).catch(function () {});
  }

  function renderKasusTable() {
    var all = State.kasus.list;
    var count = { TERBUKA: 0, DALAM_PENANGANAN: 0, DIRUJUK: 0, SELESAI: 0 };
    all.forEach(function (k) { count[k.status] = (count[k.status] || 0) + 1; });
    setText('kasus-summary-terbuka', String(count.TERBUKA));
    setText('kasus-summary-penanganan', String(count.DALAM_PENANGANAN));
    setText('kasus-summary-dirujuk', String(count.DIRUJUK));
    setText('kasus-summary-selesai', String(count.SELESAI));

    var status = getValue('kasus-filter-status');
    var urgensi = getValue('kasus-filter-urgensi');
    var q = getValue('kasus-filter-search').toLowerCase();
    var list = all.filter(function (k) {
      if (status && k.status !== status) return false;
      if (urgensi && k.urgensi !== urgensi) return false;
      if (q && (String(k.muridNama) + ' ' + String(k.judul)).toLowerCase().indexOf(q) === -1) return false;
      return true;
    }).sort(function (a, b) {
      var sa = a.status === 'SELESAI' ? 1 : 0;
      var sb = b.status === 'SELESAI' ? 1 : 0;
      if (sa !== sb) return sa - sb;
      var ua = URGENSI_URUT[a.urgensi] === undefined ? 3 : URGENSI_URUT[a.urgensi];
      var ub = URGENSI_URUT[b.urgensi] === undefined ? 3 : URGENSI_URUT[b.urgensi];
      if (ua !== ub) return ua - ub;
      return String(b.dibukaPada).localeCompare(String(a.dibukaPada));
    });
    toggle('kasus-empty-state', !list.length);
    var tbody = byId('kasus-table-body');
    if (!tbody) return;
    tbody.innerHTML = list.map(function (k) {
      // v1.9.1: server menandai kasus yang boleh dibuka lengkap (bolehBuka).
      var aksi = canOpenKasusDetail() && k.bolehBuka !== false
        ? '<button type="button" class="btn-secondary btn-sm" data-action="kasus-detail" data-id="' + escapeHtml(k.id) + '">Detail</button>'
        : '<span class="text-xs text-slate-400">Ringkasan</span>';
      return '<tr class="hover:bg-slate-50">' +
        '<td class="whitespace-nowrap px-4 py-3 text-sm">' + escapeHtml(formatTanggal(k.dibukaPada)) + '</td>' +
        '<td class="px-4 py-3 text-sm font-medium text-slate-800">' + escapeHtml(k.muridNama || muridName(k.muridId)) + '</td>' +
        '<td class="px-4 py-3 text-sm">' + escapeHtml(k.judul) + '</td>' +
        '<td class="px-4 py-3 text-sm">' + escapeHtml(k.kategori || '-') + '</td>' +
        '<td class="px-4 py-3 text-sm">' + statusBadge(k.urgensi) + '</td>' +
        '<td class="px-4 py-3 text-sm">' + statusBadge(k.status) + '</td>' +
        '<td class="whitespace-nowrap px-4 py-3 text-right text-sm">' + aksi + '</td></tr>';
    }).join('');
  }

  /** Muat ulang semua tampilan yang memakai data kasus. */
  function refreshKasusViews(muridId) {
    if (State.currentPage === 'kasus') loadKasus();
    if (State.currentPage === 'agenda') loadAgenda();
    if (State.currentPage === 'dashboard') loadDashboard();
    var detail = byId('modal-murid-detail');
    if (muridId && detail && !detail.classList.contains('hidden') && State.murid.detailId === muridId) openMuridDetail(muridId);
  }

  function openKasusForm(kasus, presetMuridId) {
    var form = byId('kasus-form');
    if (form) form.reset();
    clearError('kasus-form-error');
    var muridSel = byId('kasus-form-murid');
    muridSel.disabled = !!kasus;
    if (kasus) {
      setText('kasus-form-title', 'Ubah Kasus');
      setValue('kasus-form-id', kasus.id);
      if (!Array.prototype.some.call(muridSel.options, function (o) { return o.value === kasus.muridId; })) {
        var opt = document.createElement('option');
        opt.value = kasus.muridId;
        opt.textContent = muridName(kasus.muridId);
        muridSel.appendChild(opt);
      }
      setValue('kasus-form-murid', kasus.muridId);
      setValue('kasus-form-judul', kasus.judul);
      var katSel = byId('kasus-form-kategori');
      if (katSel && kasus.kategori && !Array.prototype.some.call(katSel.options, function (o) { return o.value === kasus.kategori; })) {
        var ko = document.createElement('option');
        ko.value = kasus.kategori;
        ko.textContent = kasus.kategori;
        katSel.appendChild(ko);
      }
      setValue('kasus-form-kategori', kasus.kategori);
      setValue('kasus-form-urgensi', kasus.urgensi || 'RENDAH');
      setValue('kasus-form-status', kasus.status);
      setValue('kasus-form-uraian', kasus.uraian);
      show('kasus-form-status-group');
    } else {
      setText('kasus-form-title', 'Catat Kasus');
      setValue('kasus-form-id', '');
      setValue('kasus-form-murid', presetMuridId || '');
      setValue('kasus-form-urgensi', 'RENDAH');
      hide('kasus-form-status-group');
    }
    openModal('modal-kasus-form');
  }

  function submitKasusForm(e) {
    e.preventDefault();
    clearError('kasus-form-error');
    var payload = {
      muridId: getValue('kasus-form-murid'),
      judul: getValue('kasus-form-judul'),
      kategori: getValue('kasus-form-kategori'),
      urgensi: getValue('kasus-form-urgensi'),
      uraian: getValue('kasus-form-uraian')
    };
    var id = getValue('kasus-form-id');
    if (id) {
      payload.id = id;
      payload.status = getValue('kasus-form-status');
    }
    if (!payload.muridId || !payload.judul || !payload.kategori || !payload.urgensi) {
      showError('kasus-form-error', 'Murid, judul, kategori, dan urgensi wajib diisi.');
      return;
    }
    setBusy('kasus-form-save-button', true, 'Menyimpan...');
    api('kasus.save', payload).then(function (saved) {
      setBusy('kasus-form-save-button', false);
      closeModal('modal-kasus-form');
      toast(id ? 'Kasus diperbarui.' : 'Kasus tercatat. Kasus ini kini muncul di pilihan "Kasus Terkait".', 'success');
      refreshKasusViews(payload.muridId);
      if (State.kasus.reopenDetail) {
        State.kasus.reopenDetail = false;
        openKasusDetail(saved.id || id);
      }
    }, function (err) {
      setBusy('kasus-form-save-button', false);
      showError('kasus-form-error', err.message);
    });
  }

  function openKasusDetail(id) {
    apiSafe('kasus.get', { id: id }, 'Memuat kasus...').then(function (d) {
      State.kasus.detail = d;
      renderKasusDetail();
      openModal('modal-kasus-detail');
    }).catch(function () {});
  }

  function renderKasusDetail() {
    var d = State.kasus.detail;
    var k = d.kasus;
    var me = State.user ? State.user.email : '';
    var fromList = State.kasus.list.filter(function (x) { return x.id === k.id; })[0];
    setText('kasus-detail-judul', k.judul);
    setText('kasus-detail-murid', fromList && fromList.muridNama ? fromList.muridNama : muridName(k.muridId));
    setText('kasus-detail-dibuka', formatTanggal(k.dibukaPada));
    setBadge('kasus-detail-status', k.status);
    setBadge('kasus-detail-urgensi', k.urgensi);
    var urg = byId('kasus-detail-urgensi');
    if (urg) urg.textContent = 'Urgensi ' + String(k.urgensi || '-').toLowerCase();
    var kat = byId('kasus-detail-kategori');
    if (kat) kat.textContent = k.kategori || '-';
    var ditutup = byId('kasus-detail-ditutup');
    if (ditutup) {
      toggle(ditutup, !!k.ditutupPada);
      if (k.ditutupPada) ditutup.textContent = 'Ditutup ' + formatTanggal(k.ditutupPada);
    }
    var uraian = byId('kasus-detail-uraian');
    if (uraian) uraian.innerHTML = k.uraian ? nl2br(k.uraian) : '-';

    var entri = d.penanganan.slice().sort(function (a, b) {
      return String(a.tanggal).localeCompare(String(b.tanggal)) || String(a.dibuatPada).localeCompare(String(b.dibuatPada));
    });
    var byIdMap = {};
    entri.forEach(function (p) { byIdMap[p.id] = p; });
    byId('kasus-detail-penanganan-list').innerHTML = entri.map(function (p) {
      var koreksi = p.koreksiDari && byIdMap[p.koreksiDari]
        ? '<span class="badge bg-orange-100 text-orange-700">Koreksi atas entri ' + escapeHtml(formatTanggal(byIdMap[p.koreksiDari].tanggal)) + '</span> ' : '';
      return '<li class="rounded-lg border border-slate-200 bg-white p-3"><p class="text-xs text-slate-500">' + koreksi +
        escapeHtml(formatTanggal(p.tanggal)) + ' · ' + escapeHtml(userName(p.olehEmail)) + '</p>' +
        '<p class="font-medium">' + nl2br(p.tindakan) + '</p>' + (p.hasil ? '<p class="text-slate-600">' + nl2br(p.hasil) + '</p>' : '') + '</li>';
    }).join('');
    toggle('kasus-detail-penanganan-empty', !entri.length);

    // v1.9.1: pengelola kasus = Wali Kelas murid ini (tanda dari server).
    var owner = !!d.bolehKelola && hasRole('WALI_KELAS');
    var aktif = k.status !== 'SELESAI';
    toggle('kasus-penanganan-form', owner && aktif);
    if (owner && aktif) {
      setValue('kasus-penanganan-form-tanggal', todayStr());
      setValue('kasus-penanganan-form-tindakan', '');
      setValue('kasus-penanganan-form-hasil', '');
      fillSelect('kasus-penanganan-form-koreksi', entri.slice().reverse(), 'id', function (p) {
        var t = String(p.tindakan || '');
        return formatTanggal(p.tanggal) + ' · ' + (t.length > 60 ? t.slice(0, 57) + '...' : t);
      }, { value: '', label: 'Bukan koreksi (entri baru)' });
      clearError('kasus-penanganan-form-error');
    }

    var items = [];
    (d.rujukan || []).forEach(function (r) {
      items.push({ tanggal: r.diajukanPada, html: '<p class="text-sm font-medium">Rujukan BK ke ' + escapeHtml(r.guruBkNama) + ' ' + statusBadge(r.status) + '</p>' +
        '<p class="text-xs text-slate-500">Diajukan ' + escapeHtml(formatTanggal(r.diajukanPada)) + '</p>', action: 'rujukan-detail', id: r.id });
    });
    (d.koordinasi || []).forEach(function (x) {
      items.push({ tanggal: x.dibuatPada, html: '<p class="text-sm font-medium">Koordinasi: ' + escapeHtml(x.subjek) + ' ' + statusBadge(x.status) + '</p>' +
        '<p class="text-xs text-slate-500">Kepada ' + escapeHtml(userName(x.kepadaEmail)) + ' · ' + escapeHtml(formatTanggal(x.dibuatPada)) + '</p>',
        action: hasRole('GURU_WALI') && x.dariEmail === me ? 'koordinasi-thread' : '', id: x.id });
    });
    (d.komunikasi || []).forEach(function (x) {
      items.push({ tanggal: x.tanggal, html: '<p class="text-sm font-medium">Komunikasi orang tua: ' + escapeHtml(x.media) + ' dengan ' + escapeHtml(x.pihak) + '</p>' +
        '<p class="text-xs text-slate-500">' + escapeHtml(formatTanggal(x.tanggal)) + '</p><p class="mt-1 text-sm text-slate-600">' + nl2br(x.ringkasan) + '</p>', action: '', id: x.id });
    });
    (d.agenda || []).forEach(function (a) {
      var terlambat = a.status !== 'SELESAI' && a.jatuhTempo && a.jatuhTempo < todayStr();
      items.push({ tanggal: a.jatuhTempo, html: '<p class="text-sm font-medium">Agenda: ' + escapeHtml(a.judul) + ' ' +
        (a.status === 'SELESAI' ? statusBadge('SELESAI') : (terlambat ? '<span class="badge bg-red-100 text-red-700">Terlambat</span>' : statusBadge('BELUM'))) + '</p>' +
        '<p class="text-xs text-slate-500">Jatuh tempo ' + escapeHtml(formatTanggal(a.jatuhTempo)) + ' · ' + escapeHtml(userName(a.pemilikEmail)) + '</p>',
        action: a.pemilikEmail === me && a.status !== 'SELESAI' ? 'agenda-selesai' : '', id: a.id, label: 'Selesai' });
    });
    items.sort(function (a, b) { return String(b.tanggal).localeCompare(String(a.tanggal)); });
    byId('kasus-detail-terkait-list').innerHTML = items.map(function (it) {
      return '<li class="flex items-start justify-between gap-3 py-2"><div class="min-w-0">' + it.html + '</div>' +
        (it.action ? '<button type="button" class="btn-secondary btn-sm shrink-0" data-action="' + it.action + '" data-id="' + escapeHtml(it.id) + '">' + (it.label || 'Buka') + '</button>' : '') + '</li>';
    }).join('');
    toggle('kasus-detail-terkait-empty', !items.length);

    var rujukanBerjalan = (d.rujukan || []).some(function (r) { return r.status === 'DIAJUKAN' || r.status === 'DITERIMA'; });
    toggle('kasus-detail-tutup-button', owner && aktif);
    // Agenda tindak lanjut tetap fitur Guru Wali dan Guru BK, tidak untuk Wali Kelas.
    toggle('kasus-detail-agenda-button', owner && aktif && hasRole('GURU_WALI'));
    toggle('kasus-detail-rujuk-button', owner && aktif && !rujukanBerjalan);
    toggle('kasus-detail-edit-button', owner && aktif);
  }

  function submitPenanganan(e) {
    e.preventDefault();
    var d = State.kasus.detail;
    if (!d) return;
    clearError('kasus-penanganan-form-error');
    var payload = {
      kasusId: d.kasus.id,
      tanggal: getValue('kasus-penanganan-form-tanggal'),
      tindakan: getValue('kasus-penanganan-form-tindakan'),
      hasil: getValue('kasus-penanganan-form-hasil'),
      koreksiDari: getValue('kasus-penanganan-form-koreksi')
    };
    if (!payload.tanggal || !payload.tindakan) {
      showError('kasus-penanganan-form-error', 'Tanggal dan tindakan wajib diisi.');
      return;
    }
    setBusy('kasus-penanganan-form-save-button', true, 'Menyimpan...');
    api('penanganan.add', payload).then(function () {
      setBusy('kasus-penanganan-form-save-button', false);
      toast('Penanganan tercatat.', 'success');
      openKasusDetail(d.kasus.id);
      refreshKasusViews(d.kasus.muridId);
    }, function (err) {
      setBusy('kasus-penanganan-form-save-button', false);
      showError('kasus-penanganan-form-error', err.message);
    });
  }

  function openKasusTutup() {
    var d = State.kasus.detail;
    if (!d) return;
    clearError('kasus-tutup-error');
    setValue('kasus-tutup-kasus-id', d.kasus.id);
    setText('kasus-tutup-judul', d.kasus.judul);
    setValue('kasus-tutup-ringkasan', '');
    openModal('modal-kasus-tutup');
  }

  function submitKasusTutup(e) {
    e.preventDefault();
    clearError('kasus-tutup-error');
    var payload = { id: getValue('kasus-tutup-kasus-id'), ringkasanPenutupan: getValue('kasus-tutup-ringkasan') };
    if (!payload.ringkasanPenutupan) {
      showError('kasus-tutup-error', 'Isi ringkasan penutupan.');
      return;
    }
    var muridId = State.kasus.detail ? State.kasus.detail.kasus.muridId : '';
    setBusy('kasus-tutup-save-button', true, 'Menutup...');
    api('kasus.tutup', payload).then(function () {
      setBusy('kasus-tutup-save-button', false);
      closeModal('modal-kasus-tutup');
      toast('Kasus ditutup.', 'success');
      openKasusDetail(payload.id);
      refreshKasusViews(muridId);
    }, function (err) {
      setBusy('kasus-tutup-save-button', false);
      showError('kasus-tutup-error', err.message);
    });
  }

  function editKasusFromDetail() {
    var d = State.kasus.detail;
    if (!d) return;
    closeModal('modal-kasus-detail');
    State.kasus.reopenDetail = true;
    openKasusForm(d.kasus, '');
  }

  function rujukKasusFromDetail() {
    var d = State.kasus.detail;
    if (!d) return;
    closeModal('modal-kasus-detail');
    openRujukanForm('create', null, { muridId: d.kasus.muridId, kasusId: d.kasus.id });
  }

  function agendaFromKasus() {
    var d = State.kasus.detail;
    if (!d) return;
    State.agenda.returnToKasus = d.kasus.id;
    openAgendaForm(null, { muridId: d.kasus.muridId, kasusId: d.kasus.id });
  }

  /* -------------------------------------------------------------------
   * 22B. AGENDA TINDAK LANJUT
   * ----------------------------------------------------------------- */

  function loadAgenda() {
    var semua = hasRole('KEPALA_SEKOLAH') && !!(byId('agenda-filter-semua') && byId('agenda-filter-semua').checked);
    globalLoading(true, 'Memuat agenda...');
    Promise.all([
      api('agenda.list', { status: getValue('agenda-filter-status'), semua: semua }),
      api('kasus.list', {}).catch(function () { return []; }),
      ensureMuridMap().catch(function () { return State.muridMap; })
    ]).then(function (res) {
      globalLoading(false);
      State.agenda.list = res[0];
      State.agenda.kasusMap = {};
      res[1].forEach(function (k) { State.agenda.kasusMap[k.id] = k; });
      renderAgendaTable();
    }, function (err) {
      globalLoading(false);
      toast(err.message, 'error');
    });
  }

  function renderAgendaTable() {
    var me = State.user ? State.user.email : '';
    var q = getValue('agenda-filter-search').toLowerCase();
    var kasusMap = State.agenda.kasusMap || {};
    var list = State.agenda.list.filter(function (a) {
      if (!q) return true;
      return (String(a.judul) + ' ' + (a.muridId ? muridName(a.muridId) : '')).toLowerCase().indexOf(q) !== -1;
    });
    toggle('agenda-empty-state', !list.length);
    var tbody = byId('agenda-table-body');
    if (!tbody) return;
    tbody.innerHTML = list.map(function (a) {
      var milik = a.pemilikEmail === me;
      var status = a.status === 'SELESAI' ? statusBadge('SELESAI')
        : (a.terlambat ? '<span class="badge bg-red-100 text-red-700">Terlambat</span>' : statusBadge('BELUM'));
      var aksi = '';
      if (milik && a.status !== 'SELESAI') {
        aksi = '<button type="button" class="btn-secondary btn-sm" data-action="agenda-edit" data-id="' + escapeHtml(a.id) + '">Ubah</button> ' +
          '<button type="button" class="btn-success btn-sm" data-action="agenda-selesai" data-id="' + escapeHtml(a.id) + '">Selesai</button>';
      } else if (milik) {
        aksi = '<button type="button" class="btn-secondary btn-sm" data-action="agenda-buka" data-id="' + escapeHtml(a.id) + '">Buka Lagi</button>';
      } else {
        aksi = '<span class="text-xs text-slate-400">' + escapeHtml(userName(a.pemilikEmail)) + '</span>';
      }
      var kasus = a.kasusId && kasusMap[a.kasusId] ? kasusMap[a.kasusId].judul : (a.kasusId ? '(kasus)' : '-');
      return '<tr class="hover:bg-slate-50">' +
        '<td class="whitespace-nowrap px-4 py-3 text-sm ' + (a.terlambat ? 'font-semibold text-red-700' : '') + '">' + escapeHtml(formatTanggal(a.jatuhTempo)) + '</td>' +
        '<td class="px-4 py-3 text-sm"><p class="font-medium text-slate-800">' + escapeHtml(a.judul) + '</p>' +
        (a.uraian ? '<p class="text-xs text-slate-500">' + escapeHtml(String(a.uraian).slice(0, 140)) + '</p>' : '') + '</td>' +
        '<td class="px-4 py-3 text-sm">' + escapeHtml(a.muridId ? muridName(a.muridId) : '-') + '</td>' +
        '<td class="px-4 py-3 text-sm">' + escapeHtml(kasus) + '</td>' +
        '<td class="px-4 py-3 text-sm">' + status + '</td>' +
        '<td class="whitespace-nowrap px-4 py-3 text-right text-sm">' + aksi + '</td></tr>';
    }).join('');
  }

  /** Murid yang boleh diberi agenda: dampingan (Guru Wali) atau murid rujukan (Guru BK). */
  function loadAgendaMuridOptions(selectedId) {
    var label = function (m) { return m.nama + (m.rombelNama ? ' (' + m.rombelNama + ')' : ''); };
    var fill = function (list) {
      list = list.slice().sort(function (a, b) { return a.nama.localeCompare(b.nama); });
      fillSelect('agenda-form-murid', list, 'id', label, { value: '', label: 'Tanpa murid tertentu' });
      var sel = byId('agenda-form-murid');
      if (selectedId && sel && !Array.prototype.some.call(sel.options, function (o) { return o.value === selectedId; })) {
        var opt = document.createElement('option');
        opt.value = selectedId;
        opt.textContent = muridName(selectedId);
        sel.appendChild(opt);
      }
      setValue('agenda-form-murid', selectedId || '');
    };
    if (!hasRole('GURU_BK')) {
      fill(State.muridDampingan);
      return Promise.resolve();
    }
    return api('murid.list', { status: 'AKTIF' }).then(function (list) {
      list.forEach(function (m) { State.muridMap[m.id] = m; });
      fill(list.filter(function (m) { return m.levelAkses === 'FULL' || m.levelAkses === 'MEDIUM'; }));
    });
  }

  function openAgendaForm(item, preset) {
    var form = byId('agenda-form');
    if (form) form.reset();
    clearError('agenda-form-error');
    preset = preset || {};
    var muridId = item ? item.muridId : (preset.muridId || '');
    var kasusId = item ? item.kasusId : (preset.kasusId || '');
    setText('agenda-form-title', item ? 'Ubah Agenda' : 'Tambah Agenda');
    setValue('agenda-form-id', item ? item.id : '');
    setValue('agenda-form-judul', item ? item.judul : '');
    setValue('agenda-form-uraian', item ? item.uraian : '');
    var besok = new Date(Date.now() + 7 * 86400000);
    var def = besok.getFullYear() + '-' + ('0' + (besok.getMonth() + 1)).slice(-2) + '-' + ('0' + besok.getDate()).slice(-2);
    setValue('agenda-form-jatuh-tempo', item ? item.jatuhTempo : def);
    globalLoading(true, 'Menyiapkan formulir...');
    loadAgendaMuridOptions(muridId).then(function () {
      return loadKasusOptions('agenda-form-kasus', muridId, kasusId);
    }).then(function () {
      globalLoading(false);
      openModal('modal-agenda-form');
    }, function (err) {
      globalLoading(false);
      toast(err.message, 'error');
    });
  }

  function submitAgendaForm(e) {
    e.preventDefault();
    clearError('agenda-form-error');
    var payload = {
      judul: getValue('agenda-form-judul'),
      jatuhTempo: getValue('agenda-form-jatuh-tempo'),
      muridId: getValue('agenda-form-murid'),
      kasusId: getValue('agenda-form-kasus'),
      uraian: getValue('agenda-form-uraian')
    };
    var id = getValue('agenda-form-id');
    if (id) payload.id = id;
    if (!payload.judul || !payload.jatuhTempo) {
      showError('agenda-form-error', 'Judul dan tanggal jatuh tempo wajib diisi.');
      return;
    }
    setBusy('agenda-form-save-button', true, 'Menyimpan...');
    api('agenda.save', payload).then(function () {
      setBusy('agenda-form-save-button', false);
      closeModal('modal-agenda-form');
      toast(id ? 'Agenda diperbarui.' : 'Agenda tersimpan. Pengingat tampil di dashboard.', 'success');
      if (State.currentPage === 'agenda') loadAgenda();
      if (State.currentPage === 'dashboard') loadDashboard();
      if (State.agenda.returnToKasus) {
        var kid = State.agenda.returnToKasus;
        State.agenda.returnToKasus = '';
        openKasusDetail(kid);
      }
    }, function (err) {
      setBusy('agenda-form-save-button', false);
      showError('agenda-form-error', err.message);
    });
  }

  function editAgenda(id) {
    var a = State.agenda.list.filter(function (x) { return x.id === id; })[0];
    if (a) openAgendaForm(a, null);
  }

  function setAgendaSelesai(id, selesai) {
    apiSafe('agenda.selesai', { id: id, selesai: selesai }, 'Menyimpan...').then(function () {
      toast(selesai ? 'Agenda ditandai selesai.' : 'Agenda dibuka kembali.', 'success');
      if (State.currentPage === 'agenda') loadAgenda();
      if (State.currentPage === 'dashboard') loadDashboard();
      var kd = byId('modal-kasus-detail');
      if (kd && !kd.classList.contains('hidden') && State.kasus.detail) openKasusDetail(State.kasus.detail.kasus.id);
    }).catch(function () {});
  }

  /* -------------------------------------------------------------------
   * 23. PENGATURAN (SUPER_ADMIN): IDENTITAS SEKOLAH DAN CONFIG
   * ----------------------------------------------------------------- */

  function loadPengaturan() {
    var active = document.querySelector('#pengaturan-tabs .tab-button-active');
    activateTabById(active ? active.id : 'pengaturan-tab-identitas');
  }

  function renderLogoPreview(logo) {
    var img = byId('config-logo-preview');
    var txt = byId('config-logo-preview-text');
    if (logo && String(logo).indexOf('data:image/') === 0) {
      img.src = logo;
      show(img);
      if (txt) txt.textContent = 'Logo aktif. Tampil di splash screen, sidebar, dan kop PDF.';
    } else {
      img.removeAttribute('src');
      hide(img);
      if (txt) txt.textContent = 'Logo belum tersedia. Isi ID atau URL file logo di Google Drive, lalu simpan.';
    }
  }

  function loadConfig() {
    clearError('config-form-error');
    apiSafe('admin.config.get', {}, 'Memuat pengaturan...').then(function (rows) {
      var map = {};
      rows.forEach(function (r) { map[r.Key] = r.Value; });
      CONFIG_KEYS.forEach(function (k) { setValue('config-' + k, map[k] !== undefined ? map[k] : ''); });
      renderLogoPreview(State.branding ? State.branding.LOGO_BASE64 : '');
      State.pengaturan.configLoaded = true;
    }).catch(function () {});
  }

  function submitConfig(e) {
    e.preventDefault();
    clearError('config-form-error');
    var items = CONFIG_KEYS.map(function (k) { return { Key: k, Value: getValue('config-' + k) }; });
    var get = function (k) { return items.filter(function (it) { return it.Key === k; })[0].Value; };
    if (!get('NAMA_SEKOLAH') || !get('NAMA_APLIKASI')) {
      showError('config-form-error', 'Nama Aplikasi dan Nama Sekolah wajib diisi.');
      return;
    }
    var mb = Number(get('MAX_UPLOAD_MB'));
    if (get('MAX_UPLOAD_MB') && (!(mb >= 1) || mb > 20)) {
      showError('config-form-error', 'Maks. unggah harus antara 1 dan 20 MB.');
      return;
    }
    var hari = Number(get('AGENDA_HARI_PERINGATAN'));
    if (get('AGENDA_HARI_PERINGATAN') && (!(hari >= 1) || hari > 60)) {
      showError('config-form-error', 'Peringatan agenda harus antara 1 dan 60 hari.');
      return;
    }
    if (get('ASPEK_PERKEMBANGAN').split('|').filter(function (s) { return s.trim(); }).length > 4) {
      showError('config-form-error', 'Formulir pemantauan menampung paling banyak 4 aspek.');
      return;
    }
    setBusy('config-save-button', true, 'Menyimpan...');
    api('admin.config.save', { items: items }).then(function (res) {
      setBusy('config-save-button', false);
      State.branding = res.branding;
      applyBranding(res.branding);
      cacheBranding(res.branding);
      renderLogoPreview(res.branding.LOGO_BASE64);
      toast(res.tersimpan + ' pengaturan tersimpan. Branding diperbarui.', 'success');
      loadConfig();
      return refreshMaster();
    }, function (err) {
      setBusy('config-save-button', false);
      showError('config-form-error', err.message);
    });
  }

  /* -------------------------------------------------------------------
   * 24. PENGATURAN: PENGGUNA
   * ----------------------------------------------------------------- */

  function loadPengguna() {
    apiSafe('admin.user.list', {}, 'Memuat pengguna...').then(function (list) {
      State.pengaturan.users = list;
      renderPenggunaTable();
    }).catch(function () {});
    loadPengajuanSandi();
    loadPengajuanAkun();
  }

  function renderPenggunaTable() {
    var q = getValue('pengguna-search-input').toLowerCase();
    var list = State.pengaturan.users.filter(function (u) {
      return !q || (u.nama + ' ' + u.email).toLowerCase().indexOf(q) !== -1;
    }).sort(function (a, b) { return String(a.nama).localeCompare(String(b.nama)); });
    var tbody = byId('pengguna-table-body');
    if (!tbody) return;
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="px-4 py-6 text-center text-sm text-slate-500">Tidak ada pengguna.</td></tr>';
      return;
    }
    tbody.innerHTML = list.map(function (u) {
      var roles = String(u.roles || '').split(',').filter(String);
      return '<tr class="hover:bg-slate-50">' +
        '<td class="px-4 py-3 text-sm font-medium text-slate-800">' + escapeHtml(u.nama) + '</td>' +
        '<td class="px-4 py-3 text-sm">' + escapeHtml(u.email) + '</td>' +
        '<td class="px-4 py-3 text-sm">' + escapeHtml(u.nip || '-') + '</td>' +
        '<td class="px-4 py-3 text-sm"><div class="flex flex-wrap gap-1">' + roles.map(function (r) {
          return '<span class="badge bg-slate-100 text-slate-700">' + escapeHtml(ROLE_LABEL[r] || r) + '</span>';
        }).join('') + '</div></td>' +
        '<td class="px-4 py-3 text-sm"><div class="flex flex-wrap gap-1">' + statusBadge(u.status) +
          (!u.punyaSandi ? '<span class="badge bg-amber-100 text-amber-800" title="Belum bisa login">Belum ada sandi</span>' : '') +
          (u.punyaSandi && u.wajibGantiSandi ? '<span class="badge bg-slate-100 text-slate-700">Sandi sementara</span>' : '') +
          (u.terkunci ? '<span class="badge bg-red-100 text-red-700" title="Salah sandi berulang">Terkunci</span>' : '') +
        '</div></td>' +
        '<td class="whitespace-nowrap px-4 py-3 text-right text-sm">' +
          (u.email !== (State.user && State.user.email)
            ? '<button type="button" class="btn-secondary btn-sm" data-action="pengajuan-reset" data-id="' + escapeHtml(u.email) + '">Beri Sandi</button> '
            : '') +
          '<button type="button" class="btn-secondary btn-sm" data-action="pengguna-edit" data-id="' +
        escapeHtml(u.email) + '">Ubah</button></td></tr>';
    }).join('');
  }

  function openPenggunaForm(email) {
    var form = byId('pengguna-form');
    if (form) form.reset();
    clearError('pengguna-form-error');
    var u = email ? State.pengaturan.users.filter(function (x) { return x.email === email; })[0] : null;
    setText('pengguna-form-title', u ? 'Ubah Pengguna' : 'Tambah Pengguna');
    var emailEl = byId('pengguna-form-email');
    emailEl.readOnly = !!u;
    setValue('pengguna-form-email', u ? u.email : '');
    setValue('pengguna-form-nama', u ? u.nama : '');
    setValue('pengguna-form-nip', u ? u.nip : '');
    setValue('pengguna-form-status', u ? u.status : 'AKTIF');
    var roles = u ? String(u.roles || '').split(',') : [];
    ALL_ROLES.forEach(function (r) {
      var cb = byId('pengguna-form-role-' + r);
      if (cb) cb.checked = roles.indexOf(r) !== -1;
    });
    if (!u && State.branding && State.branding.ALLOWED_DOMAIN) emailEl.placeholder = 'nama@guru.sma.' + State.branding.ALLOWED_DOMAIN;
    setValue('pengguna-form-sandi', '');
    var diriSendiri = !!(u && State.user && u.email === State.user.email);
    var sandiInput = byId('pengguna-form-sandi');
    if (sandiInput) sandiInput.disabled = diriSendiri;
    var genBtn = byId('pengguna-form-sandi-generate-button');
    if (genBtn) genBtn.disabled = diriSendiri;
    toggle('pengguna-form-sandi-wajib', !u);
    var status = '';
    if (diriSendiri) status = 'Ganti sandi Anda sendiri lewat tombol Ganti Sandi di menu samping.';
    else if (u && !u.punyaSandi) status = 'Akun ini belum punya sandi dan belum bisa login. Isi sandi sementara.';
    else if (u) {
      status = 'Kosongkan bila tidak ingin mereset sandi.';
      if (u.terkunci) status += ' Akun sedang terkunci. Isi sandi baru untuk membuka kunci.';
      else if (u.wajibGantiSandi) status += ' Guru belum mengganti sandi sementara.';
    }
    var statusEl = byId('pengguna-form-sandi-status');
    if (statusEl) statusEl.textContent = status;
    openModal('modal-pengguna-form');
  }

  function submitPenggunaForm(e) {
    e.preventDefault();
    clearError('pengguna-form-error');
    var roles = ALL_ROLES.filter(function (r) { var cb = byId('pengguna-form-role-' + r); return cb && cb.checked; });
    var payload = {
      email: getValue('pengguna-form-email').toLowerCase(),
      nama: getValue('pengguna-form-nama'),
      nip: getValue('pengguna-form-nip'),
      roles: roles,
      status: getValue('pengguna-form-status')
    };
    var sandiEl = byId('pengguna-form-sandi');
    var sandiBaru = sandiEl && !sandiEl.disabled ? String(sandiEl.value || '') : '';
    var penggunaLama = State.pengaturan.users.filter(function (x) { return x.email === payload.email; })[0];
    if (sandiBaru) payload.sandiBaru = sandiBaru;
    if (!payload.email || !payload.nama) {
      showError('pengguna-form-error', 'Email dan nama wajib diisi.');
      return;
    }
    if (!roles.length) {
      showError('pengguna-form-error', 'Pilih minimal satu peran.');
      return;
    }
    var domain = State.branding && String(State.branding.ALLOWED_DOMAIN || '').toLowerCase();
    var host = payload.email.split('@')[1] || '';
    if (domain && host !== domain && host.slice(-(domain.length + 1)) !== '.' + domain) {
      showError('pengguna-form-error', 'Email harus berdomain @' + domain + ' atau subdomainnya, misalnya @guru.sma.' + domain + '.');
      return;
    }
    if (!penggunaLama && !sandiBaru) {
      showError('pengguna-form-error', 'Isi sandi sementara untuk pengguna baru, atau tekan Buat Acak.');
      return;
    }
    if (sandiBaru && sandiBaru.length < 8) {
      showError('pengguna-form-error', 'Sandi sementara minimal 8 karakter.');
      return;
    }
    setBusy('pengguna-form-save-button', true, 'Menyimpan...');
    api('admin.user.save', payload).then(function () {
      setBusy('pengguna-form-save-button', false);
      setValue('pengguna-form-sandi', '');
      closeModal('modal-pengguna-form');
      toast(sandiBaru
        ? 'Tersimpan. Serahkan sandi sementara ke guru secara langsung.'
        : 'Data pengguna tersimpan.', 'success');
      loadPengguna();
      refreshMaster();
    }, function (err) {
      setBusy('pengguna-form-save-button', false);
      showError('pengguna-form-error', err.message);
    });
  }

  /* -------------------------------------------------------------------
   * 25. PENGATURAN: TAHUN AJARAN, KELAS, MAPEL, PENGAMPU
   * ----------------------------------------------------------------- */

  function emptyRow(cols, text) {
    return '<tr><td colspan="' + cols + '" class="px-4 py-6 text-center text-sm text-slate-500">' + escapeHtml(text) + '</td></tr>';
  }

  function renderAkademik() {
    globalLoading(true, 'Memuat data akademik...');
    refreshMaster().then(function (m) {
      globalLoading(false);
      var ta = m.tahunAjaran.slice().sort(function (a, b) { return String(b.nama).localeCompare(String(a.nama)); });
      byId('ta-table-body').innerHTML = ta.length ? ta.map(function (t) {
        var aktif = t.aktif === 'TRUE';
        return '<tr class="hover:bg-slate-50"><td class="px-4 py-3 text-sm font-medium">' + escapeHtml(t.nama) + '</td>' +
          '<td class="px-4 py-3 text-sm">Semester ' + escapeHtml(t.semesterAktif) + '</td>' +
          '<td class="px-4 py-3 text-sm">' + escapeHtml(t.mulai ? formatTanggal(t.mulai) : '-') + ' s.d. ' + escapeHtml(t.selesai ? formatTanggal(t.selesai) : '-') + '</td>' +
          '<td class="px-4 py-3 text-sm">' + (aktif ? '<span class="badge bg-emerald-100 text-emerald-700">Aktif</span>' : '<span class="badge bg-slate-100 text-slate-600">Tidak aktif</span>') + '</td>' +
          '<td class="px-4 py-3 text-right text-sm"><button type="button" class="btn-secondary btn-sm" data-action="ta-edit" data-id="' + escapeHtml(t.id) + '">Ubah</button></td></tr>';
      }).join('') : emptyRow(5, 'Belum ada tahun ajaran. Tambahkan lalu jadikan aktif.');

      var rombel = m.rombel.slice().sort(function (a, b) { return a.nama.localeCompare(b.nama, 'id', { numeric: true }); });
      byId('rombel-table-body').innerHTML = rombel.length ? rombel.map(function (r) {
        return '<tr class="hover:bg-slate-50"><td class="px-4 py-3 text-sm font-medium">' + escapeHtml(r.nama) + '</td>' +
          '<td class="px-4 py-3 text-sm">' + escapeHtml(r.tingkat || '-') + '</td>' +
          '<td class="px-4 py-3 text-sm">' + escapeHtml(r.waliKelasEmail ? userName(r.waliKelasEmail) : 'Belum ditetapkan') + '</td>' +
          '<td class="px-4 py-3 text-right text-sm"><button type="button" class="btn-secondary btn-sm" data-action="rombel-edit" data-id="' + escapeHtml(r.id) + '">Ubah</button></td></tr>';
      }).join('') : emptyRow(4, m.tahunAjaranAktif ? 'Belum ada kelas di tahun ajaran aktif.' : 'Aktifkan tahun ajaran terlebih dahulu.');

      var mapel = m.mapel.slice().sort(function (a, b) { return a.nama.localeCompare(b.nama); });
      byId('mapel-table-body').innerHTML = mapel.length ? mapel.map(function (x) {
        return '<tr class="hover:bg-slate-50"><td class="px-4 py-3 text-sm">' + escapeHtml(x.kode || '-') + '</td>' +
          '<td class="px-4 py-3 text-sm font-medium">' + escapeHtml(x.nama) + '</td>' +
          '<td class="px-4 py-3 text-right text-sm"><button type="button" class="btn-secondary btn-sm" data-action="mapel-edit" data-id="' + escapeHtml(x.id) + '">Ubah</button></td></tr>';
      }).join('') : emptyRow(3, 'Belum ada mata pelajaran.');

      var mapelMap = {};
      m.mapel.forEach(function (x) { mapelMap[x.id] = x.nama; });
      var pengampu = m.pengampu.slice().sort(function (a, b) { return rombelName(a.rombelId).localeCompare(rombelName(b.rombelId), 'id', { numeric: true }); });
      byId('pengampu-table-body').innerHTML = pengampu.length ? pengampu.map(function (p) {
        return '<tr class="hover:bg-slate-50"><td class="px-4 py-3 text-sm">' + escapeHtml(rombelName(p.rombelId) || '-') + '</td>' +
          '<td class="px-4 py-3 text-sm">' + escapeHtml(mapelMap[p.mapelId] || '-') + '</td>' +
          '<td class="px-4 py-3 text-sm">' + escapeHtml(userName(p.guruEmail)) + '</td>' +
          '<td class="whitespace-nowrap px-4 py-3 text-right text-sm"><button type="button" class="btn-secondary btn-sm" data-action="pengampu-edit" data-id="' + escapeHtml(p.id) + '">Ubah</button> ' +
          '<button type="button" class="btn-danger btn-sm" data-action="pengampu-hapus" data-id="' + escapeHtml(p.id) + '">Hapus</button></td></tr>';
      }).join('') : emptyRow(4, 'Belum ada data pengampu.');
    }, function (err) {
      globalLoading(false);
      toast(err.message, 'error');
    });
  }

  function findMaster(listName, id) {
    return State.master ? State.master[listName].filter(function (x) { return x.id === id; })[0] : null;
  }

  function requireTaAktif() {
    var ta = State.master && State.master.tahunAjaranAktif;
    if (!ta) toast('Belum ada tahun ajaran aktif. Tambahkan dan aktifkan tahun ajaran terlebih dahulu.', 'error');
    return ta;
  }

  function openTaForm(id) {
    var t = id ? findMaster('tahunAjaran', id) : null;
    var form = byId('ta-form');
    if (form) form.reset();
    clearError('ta-form-error');
    setText('ta-form-title', t ? 'Ubah Tahun Ajaran' : 'Tambah Tahun Ajaran');
    setValue('ta-form-id', t ? t.id : '');
    setValue('ta-form-nama', t ? t.nama : '');
    setValue('ta-form-semester-aktif', t ? t.semesterAktif : '1');
    setValue('ta-form-mulai', t ? t.mulai : '');
    setValue('ta-form-selesai', t ? t.selesai : '');
    byId('ta-form-aktif').checked = t ? t.aktif === 'TRUE' : !(State.master && State.master.tahunAjaranAktif);
    openModal('modal-ta-form');
  }

  function submitTaForm(e) {
    e.preventDefault();
    clearError('ta-form-error');
    var payload = {
      nama: getValue('ta-form-nama'),
      semesterAktif: getValue('ta-form-semester-aktif'),
      aktif: byId('ta-form-aktif').checked,
      mulai: getValue('ta-form-mulai'),
      selesai: getValue('ta-form-selesai')
    };
    var id = getValue('ta-form-id');
    if (id) payload.id = id;
    if (!payload.nama) {
      showError('ta-form-error', 'Nama tahun ajaran wajib diisi, contoh 2026/2027.');
      return;
    }
    if (payload.mulai && payload.selesai && payload.selesai < payload.mulai) {
      showError('ta-form-error', 'Tanggal selesai harus setelah tanggal mulai.');
      return;
    }
    setBusy('ta-form-save-button', true, 'Menyimpan...');
    api('admin.ta.save', payload).then(function () {
      setBusy('ta-form-save-button', false);
      closeModal('modal-ta-form');
      toast('Tahun ajaran tersimpan.', 'success');
      renderAkademik();
    }, function (err) {
      setBusy('ta-form-save-button', false);
      showError('ta-form-error', err.message);
    });
  }

  function openRombelForm(id) {
    if (!requireTaAktif()) return;
    var r = id ? findMaster('rombel', id) : null;
    var form = byId('rombel-form');
    if (form) form.reset();
    clearError('rombel-form-error');
    setText('rombel-form-title', r ? 'Ubah Kelas' : 'Tambah Kelas');
    setValue('rombel-form-id', r ? r.id : '');
    setValue('rombel-form-nama', r ? r.nama : '');
    setValue('rombel-form-tingkat', r ? r.tingkat : '');
    setValue('rombel-form-wali-kelas', r ? r.waliKelasEmail : '');
    openModal('modal-rombel-form');
  }

  function submitRombelForm(e) {
    e.preventDefault();
    clearError('rombel-form-error');
    var ta = requireTaAktif();
    if (!ta) return;
    var payload = {
      tahunAjaranId: ta.id,
      nama: getValue('rombel-form-nama'),
      tingkat: getValue('rombel-form-tingkat'),
      waliKelasEmail: getValue('rombel-form-wali-kelas')
    };
    var id = getValue('rombel-form-id');
    if (id) payload.id = id;
    if (!payload.nama) {
      showError('rombel-form-error', 'Nama kelas wajib diisi.');
      return;
    }
    setBusy('rombel-form-save-button', true, 'Menyimpan...');
    api('admin.rombel.save', payload).then(function () {
      setBusy('rombel-form-save-button', false);
      closeModal('modal-rombel-form');
      toast('Data kelas tersimpan.', 'success');
      renderAkademik();
    }, function (err) {
      setBusy('rombel-form-save-button', false);
      showError('rombel-form-error', err.message);
    });
  }

  function openMapelForm(id) {
    var x = id ? findMaster('mapel', id) : null;
    var form = byId('mapel-form');
    if (form) form.reset();
    clearError('mapel-form-error');
    setText('mapel-form-title', x ? 'Ubah Mata Pelajaran' : 'Tambah Mata Pelajaran');
    setValue('mapel-form-id', x ? x.id : '');
    setValue('mapel-form-kode', x ? x.kode : '');
    setValue('mapel-form-nama', x ? x.nama : '');
    openModal('modal-mapel-form');
  }

  function submitMapelForm(e) {
    e.preventDefault();
    clearError('mapel-form-error');
    var payload = { kode: getValue('mapel-form-kode'), nama: getValue('mapel-form-nama') };
    var id = getValue('mapel-form-id');
    if (id) payload.id = id;
    if (!payload.nama) {
      showError('mapel-form-error', 'Nama mata pelajaran wajib diisi.');
      return;
    }
    setBusy('mapel-form-save-button', true, 'Menyimpan...');
    api('admin.mapel.save', payload).then(function () {
      setBusy('mapel-form-save-button', false);
      closeModal('modal-mapel-form');
      toast('Mata pelajaran tersimpan.', 'success');
      renderAkademik();
    }, function (err) {
      setBusy('mapel-form-save-button', false);
      showError('mapel-form-error', err.message);
    });
  }

  function openPengampuForm(id) {
    if (!requireTaAktif()) return;
    var p = id ? findMaster('pengampu', id) : null;
    var form = byId('pengampu-form');
    if (form) form.reset();
    clearError('pengampu-form-error');
    setText('pengampu-form-title', p ? 'Ubah Guru Mapel Pengampu' : 'Tambah Guru Mapel Pengampu');
    setValue('pengampu-form-id', p ? p.id : '');
    setValue('pengampu-form-rombel', p ? p.rombelId : '');
    setValue('pengampu-form-mapel', p ? p.mapelId : '');
    setValue('pengampu-form-guru', p ? p.guruEmail : '');
    openModal('modal-pengampu-form');
  }

  function submitPengampuForm(e) {
    e.preventDefault();
    clearError('pengampu-form-error');
    var ta = requireTaAktif();
    if (!ta) return;
    var payload = {
      tahunAjaranId: ta.id,
      rombelId: getValue('pengampu-form-rombel'),
      mapelId: getValue('pengampu-form-mapel'),
      guruEmail: getValue('pengampu-form-guru')
    };
    var id = getValue('pengampu-form-id');
    if (id) payload.id = id;
    if (!payload.rombelId || !payload.mapelId || !payload.guruEmail) {
      showError('pengampu-form-error', 'Kelas, mata pelajaran, dan guru wajib dipilih.');
      return;
    }
    setBusy('pengampu-form-save-button', true, 'Menyimpan...');
    api('admin.pengampu.save', payload).then(function () {
      setBusy('pengampu-form-save-button', false);
      closeModal('modal-pengampu-form');
      toast('Data pengampu tersimpan.', 'success');
      renderAkademik();
    }, function (err) {
      setBusy('pengampu-form-save-button', false);
      showError('pengampu-form-error', err.message);
    });
  }

  function hapusPengampu(id) {
    var p = findMaster('pengampu', id);
    var label = p ? rombelName(p.rombelId) + ' · ' + userName(p.guruEmail) : 'data ini';
    confirmDialog('Hapus Pengampu', 'Hapus pengampu ' + label + '? Guru tersebut tidak lagi menerima koordinasi untuk kelas ini.', 'Ya, Hapus').then(function (ok) {
      if (!ok) return;
      apiSafe('admin.pengampu.hapus', { id: id }, 'Menghapus...').then(function () {
        toast('Pengampu dihapus.', 'success');
        renderAkademik();
      }).catch(function () {});
    });
  }

  /* -------------------------------------------------------------------
   * 26. PENGATURAN: PENUGASAN GURU WALI
   * ----------------------------------------------------------------- */

  function loadPenugasan() {
    globalLoading(true, 'Memuat penugasan...');
    Promise.all([
      api('penugasan.list', {}),
      api('murid.tanpaWali', {}),
      api('murid.list', { status: 'AKTIF' })
    ]).then(function (res) {
      globalLoading(false);
      State.pengaturan.penugasan = res[0];
      State.pengaturan.tanpaWali = res[1];
      State.pengaturan.muridAktif = res[2];
      res[2].forEach(function (m) { State.muridMap[m.id] = m; });
      res[1].forEach(function (m) { if (!State.muridMap[m.id]) State.muridMap[m.id] = m; });
      renderPenugasan();
    }, function (err) {
      globalLoading(false);
      toast(err.message, 'error');
    });
  }

  function renderPenugasan() {
    var list = State.pengaturan.penugasan.slice().sort(function (a, b) {
      if (a.status !== b.status) return a.status === 'AKTIF' ? -1 : 1;
      return String(a.guruWaliNama).localeCompare(String(b.guruWaliNama));
    });
    var jenisLabel = { KELAS: 'Per Kelas', KELOMPOK: 'Per Kelompok', INDIVIDU: 'Individual' };
    byId('penugasan-table-body').innerHTML = list.length ? list.map(function (p) {
      var cakupan = p.jenis === 'KELAS' ? rombelName(p.rombelId) : (p.jenis === 'KELOMPOK' ? p.namaKelompok : muridNamesFromIds((p.muridIds || []).join(',')));
      var aksi = p.status === 'AKTIF'
        ? '<button type="button" class="btn-secondary btn-sm" data-action="penugasan-tutup" data-id="' + escapeHtml(p.id) + '">Tutup</button>'
        : '<span class="text-xs text-slate-400">' + escapeHtml(p.ditutupPada ? formatTanggal(p.ditutupPada) : '') + '</span>';
      return '<tr class="hover:bg-slate-50"><td class="px-4 py-3 text-sm font-medium">' + escapeHtml(p.guruWaliNama) + '</td>' +
        '<td class="px-4 py-3 text-sm">' + escapeHtml(jenisLabel[p.jenis] || p.jenis) + '</td>' +
        '<td class="px-4 py-3 text-sm">' + escapeHtml(cakupan || '-') + '</td>' +
        '<td class="px-4 py-3 text-center text-sm">' + escapeHtml(p.jumlahMurid) + '</td>' +
        '<td class="px-4 py-3 text-sm">' + statusBadge(p.status) + '</td>' +
        '<td class="whitespace-nowrap px-4 py-3 text-right text-sm">' + aksi + '</td></tr>';
    }).join('') : emptyRow(6, 'Belum ada penugasan Guru Wali pada tahun ajaran aktif.');

    var tanpa = State.pengaturan.tanpaWali.slice().sort(function (a, b) { return a.nama.localeCompare(b.nama); });
    byId('penugasan-tanpa-wali-list').innerHTML = tanpa.map(function (m) {
      return '<li class="flex items-center justify-between gap-2 rounded-lg border border-amber-100 bg-amber-50/50 px-3 py-2">' +
        '<span class="min-w-0 truncate">' + escapeHtml(m.nama) + ' <span class="text-xs text-slate-500">' + escapeHtml(rombelName(m.rombelId) || '-') + '</span></span>' +
        '<button type="button" class="btn-secondary btn-sm shrink-0" data-action="penugasan-tugaskan" data-id="' + escapeHtml(m.id) + '">Tugaskan</button></li>';
    }).join('');
    toggle('penugasan-tanpa-wali-empty', !tanpa.length);
  }

  function updatePenugasanJenis() {
    var jenis = getValue('penugasan-form-jenis');
    toggle('penugasan-form-rombel-group', jenis === 'KELAS');
    toggle('penugasan-form-kelompok-group', jenis === 'KELOMPOK');
    toggle('penugasan-form-murid-group', jenis !== 'KELAS');
    renderPenugasanMuridChecklist(selectedPenugasanMurid());
  }

  function renderPenugasanMuridChecklist(selectedIds) {
    var container = byId('penugasan-form-murid-list');
    if (!container) return;
    var selected = new Set(selectedIds || []);
    var individu = getValue('penugasan-form-jenis') === 'INDIVIDU';
    var list = State.pengaturan.tanpaWali.slice().sort(function (a, b) { return a.nama.localeCompare(b.nama); });
    if (!list.length) {
      container.innerHTML = '<p class="text-sm text-slate-500 sm:col-span-2">Semua murid aktif sudah memiliki Guru Wali.</p>';
      updatePenugasanMuridCount();
      return;
    }
    container.innerHTML = list.map(function (m) {
      var cid = 'penugasan-form-murid-cb-' + m.id;
      return '<label for="' + escapeHtml(cid) + '" class="flex items-center gap-2 rounded px-2 py-1 text-sm hover:bg-slate-50" data-search="' +
        escapeHtml((m.nama + ' ' + m.nis + ' ' + rombelName(m.rombelId)).toLowerCase()) + '">' +
        '<input id="' + escapeHtml(cid) + '" type="' + (individu ? 'radio' : 'checkbox') + '" name="penugasan-murid" class="penugasan-murid-input h-4 w-4 border-slate-300" value="' +
        escapeHtml(m.id) + '"' + (selected.has(m.id) ? ' checked' : '') + '>' +
        '<span class="truncate">' + escapeHtml(m.nama) + ' <span class="text-xs text-slate-400">' + escapeHtml(rombelName(m.rombelId) || '-') + '</span></span></label>';
    }).join('');
    filterChecklist('penugasan-form-murid-list', getValue('penugasan-form-murid-search'));
    updatePenugasanMuridCount();
  }

  function selectedPenugasanMurid() {
    return Array.prototype.map.call(document.querySelectorAll('#penugasan-form-murid-list .penugasan-murid-input:checked'), function (c) { return c.value; });
  }

  function updatePenugasanMuridCount() {
    setText('penugasan-form-murid-count', selectedPenugasanMurid().length + ' murid dipilih');
  }

  function openPenugasanForm(muridId) {
    if (!requireTaAktif()) return;
    var form = byId('penugasan-form');
    if (form) form.reset();
    clearError('penugasan-form-error');
    setValue('penugasan-form-jenis', muridId ? 'INDIVIDU' : 'KELAS');
    setValue('penugasan-form-murid-search', '');
    updatePenugasanJenis();
    if (muridId) renderPenugasanMuridChecklist([muridId]);
    openModal('modal-penugasan-form');
  }

  function submitPenugasanForm(e) {
    e.preventDefault();
    clearError('penugasan-form-error');
    var jenis = getValue('penugasan-form-jenis');
    var payload = { jenis: jenis, guruWaliEmail: getValue('penugasan-form-guru-wali') };
    if (!payload.guruWaliEmail) {
      showError('penugasan-form-error', 'Pilih Guru Wali.');
      return;
    }
    if (jenis === 'KELAS') {
      payload.rombelId = getValue('penugasan-form-rombel');
      if (!payload.rombelId) {
        showError('penugasan-form-error', 'Pilih kelas yang akan didampingi.');
        return;
      }
    } else {
      payload.muridIds = selectedPenugasanMurid();
      if (jenis === 'KELOMPOK') {
        payload.namaKelompok = getValue('penugasan-form-nama-kelompok');
        if (!payload.namaKelompok) {
          showError('penugasan-form-error', 'Isi nama kelompok.');
          return;
        }
      }
      if (!payload.muridIds.length) {
        showError('penugasan-form-error', 'Pilih minimal satu murid.');
        return;
      }
      if (jenis === 'INDIVIDU' && payload.muridIds.length !== 1) {
        showError('penugasan-form-error', 'Penugasan individual berisi tepat satu murid.');
        return;
      }
    }
    setBusy('penugasan-form-save-button', true, 'Menyimpan...');
    api('penugasan.save', payload).then(function (res) {
      setBusy('penugasan-form-save-button', false);
      closeModal('modal-penugasan-form');
      toast('Penugasan tersimpan untuk ' + (res && res.jumlahMurid ? res.jumlahMurid : '') + ' murid.', 'success');
      loadPenugasan();
    }, function (err) {
      setBusy('penugasan-form-save-button', false);
      showError('penugasan-form-error', err.message);
    });
  }

  function tutupPenugasan(id) {
    var p = State.pengaturan.penugasan.filter(function (x) { return x.id === id; })[0];
    var label = p ? p.guruWaliNama + ' (' + p.jumlahMurid + ' murid)' : 'ini';
    confirmDialog('Tutup Penugasan', 'Penugasan ' + label + ' akan ditutup. Murid menjadi tanpa Guru Wali sampai ditugaskan ulang.', 'Ya, Tutup').then(function (ok) {
      if (!ok) return;
      apiSafe('penugasan.tutup', { id: id }, 'Menutup penugasan...').then(function () {
        toast('Penugasan ditutup.', 'success');
        loadPenugasan();
      }).catch(function () {});
    });
  }

  /** Peta murid → Guru Wali aktif dari daftar penugasan. */
  function guruWaliAktifMap() {
    var map = {};
    State.pengaturan.penugasan.forEach(function (p) {
      if (p.status !== 'AKTIF') return;
      (p.muridIds || []).forEach(function (id) { map[id] = { email: p.guruWaliEmail, nama: p.guruWaliNama }; });
    });
    return map;
  }

  function openPenugasanAlihkan() {
    if (!requireTaAktif()) return;
    var form = byId('penugasan-alihkan-form');
    if (form) form.reset();
    clearError('penugasan-alihkan-error');
    var gwMap = guruWaliAktifMap();
    var list = State.pengaturan.muridAktif.filter(function (m) { return gwMap[m.id]; })
      .sort(function (a, b) { return a.nama.localeCompare(b.nama); });
    fillSelect('penugasan-alihkan-murid', list, 'id', function (m) { return m.nama + ' (' + (m.rombelNama || '-') + ')'; },
      { value: '', label: list.length ? 'Pilih murid' : 'Belum ada murid yang memiliki Guru Wali' });
    setText('penugasan-alihkan-guru-lama', 'Guru Wali saat ini: -');
    openModal('modal-penugasan-alihkan');
  }

  function onAlihkanMuridChange() {
    var gw = guruWaliAktifMap()[getValue('penugasan-alihkan-murid')];
    setText('penugasan-alihkan-guru-lama', 'Guru Wali saat ini: ' + (gw ? gw.nama : '-'));
  }

  function submitPenugasanAlihkan(e) {
    e.preventDefault();
    clearError('penugasan-alihkan-error');
    var payload = { muridId: getValue('penugasan-alihkan-murid'), guruWaliBaruEmail: getValue('penugasan-alihkan-guru-baru') };
    if (!payload.muridId || !payload.guruWaliBaruEmail) {
      showError('penugasan-alihkan-error', 'Pilih murid dan Guru Wali baru.');
      return;
    }
    var gw = guruWaliAktifMap()[payload.muridId];
    if (gw && gw.email === payload.guruWaliBaruEmail) {
      showError('penugasan-alihkan-error', 'Murid sudah didampingi Guru Wali tersebut.');
      return;
    }
    setBusy('penugasan-alihkan-save-button', true, 'Memproses...');
    api('penugasan.alihkan', payload).then(function () {
      setBusy('penugasan-alihkan-save-button', false);
      closeModal('modal-penugasan-alihkan');
      toast('Murid berhasil dialihkan.', 'success');
      loadPenugasan();
    }, function (err) {
      setBusy('penugasan-alihkan-save-button', false);
      showError('penugasan-alihkan-error', err.message);
    });
  }

  /* -------------------------------------------------------------------
   * 27. PENGATURAN WEB APP URL DI LAYAR LOGIN
   * ----------------------------------------------------------------- */

  function setUrlStatus(text, ok) {
    var el = byId('login-webapp-url-status');
    if (!el) return;
    el.textContent = text;
    el.className = 'mt-2 text-xs ' + (ok === true ? 'text-emerald-700' : (ok === false ? 'text-red-600' : 'text-slate-500'));
    show(el);
  }

  function testWebAppUrl() {
    var url = getValue('login-webapp-url-input');
    if (!isValidWebAppUrl(url)) {
      setUrlStatus('URL harus berawalan https://script.google.com/ dan berakhir /exec.', false);
      return Promise.resolve(null);
    }
    setUrlStatus('Menguji koneksi...', null);
    setBusy('login-webapp-url-test-button', true, 'Menguji...');
    return fetchBranding(url).then(function (b) {
      setBusy('login-webapp-url-test-button', false);
      setUrlStatus('Terhubung ke ' + (b.NAMA_SEKOLAH || 'server sekolah') + ' (versi ' + (b.APP_VERSION || '-') + ').', true);
      return b;
    }, function (err) {
      setBusy('login-webapp-url-test-button', false);
      setUrlStatus('Gagal terhubung: ' + err.message, false);
      return null;
    });
  }

  function saveWebAppUrl() {
    var url = getValue('login-webapp-url-input');
    if (!isValidWebAppUrl(url)) {
      setUrlStatus('URL harus berawalan https://script.google.com/ dan berakhir /exec.', false);
      return;
    }
    testWebAppUrl().then(function (b) {
      if (!b) return;
      localStorage.setItem(LS_WEBAPP_URL, url);
      State.webAppUrl = url;
      hide('login-webapp-missing');
      toast('Web App URL tersimpan.', 'success');
      boot();
    });
  }

  /* -------------------------------------------------------------------
   * 28. PENGIKATAN EVENT
   * ----------------------------------------------------------------- */

  var ACTION_HANDLERS = {
    'agenda-selesai': selesaikanAgenda,
    'agenda-buka': function (id) { setAgendaSelesai(id, false); },
    'agenda-edit': editAgenda,
    'kasus-detail': openKasusDetail,
    'kasus-add-for': function (muridId) {
      State.kasus.reopenDetail = false;
      openKasusForm(null, muridId);
    },
    'murid-detail': openMuridDetail,
    'murid-edit': function (id) {
      State.murid.reopenDetail = false;
      openMuridForm(id);
    },
    'download-dokumen': downloadDokumen,
    'download-lampiran': downloadLampiran,
    'open-masukan': openMasukanForm,
    'jurnal-detail': openJurnalDetail,
    'rujukan-detail': openRujukanDetail,
    'koordinasi-thread': openKoordinasiThread,
    'pemantauan-open': openPemantauanForm,
    'bk-catatan-edit': editBkCatatan,
    'komunikasi-open': function (id) {
      var item = State.komunikasi.list.filter(function (k) { return k.id === id; })[0];
      if (item) openKomunikasiForm(item);
    },
    'laporan-open': openLaporanEditor,
    'pengguna-edit': openPenggunaForm,
    'pengajuan-reset': openResetSandi,
    'perwalian-lepas': lepasPerwalian,
    'tugas-rekap-pdf': unduhRekapTugas,
    'tugas-buka': bukaTugasTanggal,
    'tugas-susulan': openTugasSusulan,
    'tugas-jadi-belum': jadikanBelum,
    'jurnal-buka-tugas': bukaTugasDariJurnal,
    'tugas-tindak-lanjut': openTindakLanjutTugas,
    'pengajuan-tolak': tolakPengajuanSandi,
    'akun-aktifkan': openAktivasiAkun,
    'akun-tolak': openTolakAkun,
    'ta-edit': openTaForm,
    'rombel-edit': openRombelForm,
    'mapel-edit': openMapelForm,
    'pengampu-edit': openPengampuForm,
    'pengampu-hapus': hapusPengampu,
    'penugasan-tutup': tutupPenugasan,
    'penugasan-tugaskan': openPenugasanForm
  };

  function onDocumentClick(e) {
    var actionEl = e.target.closest('[data-action]');
    if (actionEl) {
      var action = actionEl.getAttribute('data-action');
      if (action === 'remove-pending-lampiran') {
        State.jurnal.pendingFiles.splice(Number(actionEl.getAttribute('data-index')), 1);
        renderPendingLampiran();
        return;
      }
      if (ACTION_HANDLERS[action]) {
        e.preventDefault();
        ACTION_HANDLERS[action](actionEl.getAttribute('data-id'));
        return;
      }
    }
    var navEl = e.target.closest('[data-nav-page]');
    if (navEl) {
      e.preventDefault();
      showPage(navEl.getAttribute('data-nav-page'));
      return;
    }
    var tabEl = e.target.closest('[data-tab-target]');
    if (tabEl) {
      e.preventDefault();
      activateTab(tabEl);
      return;
    }
    var closeEl = e.target.closest('[data-close-modal]');
    if (closeEl) {
      e.preventDefault();
      closeModal(closeEl.getAttribute('data-close-modal'));
      return;
    }
    if (e.target.classList && e.target.classList.contains('modal') && !modalLocked(e.target)) {
      closeModal(e.target.id);
    }
  }

  /** Modal yang tidak boleh ditutup dengan klik latar atau Escape. */
  function modalLocked(el) {
    return el.id === 'modal-session-expired' || el.getAttribute('data-locked') === 'true';
  }

  function onKeyDown(e) {
    if (e.key !== 'Escape') return;
    var open = Array.prototype.filter.call(document.querySelectorAll('.modal'), function (m) {
      return !m.classList.contains('hidden');
    });
    if (open.length && modalLocked(open[open.length - 1])) return;
    if (open.length) {
      closeModal(open[open.length - 1].id);
      return;
    }
    tutupMenuPeran();
    if (byId('mobile-drawer') && !byId('mobile-drawer').classList.contains('hidden')) closeDrawer();
  }

  function bindEvents() {
    document.addEventListener('click', onDocumentClick);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('hashchange', function () {
      if (!State.user) return;
      var page = (location.hash || '').replace('#', '');
      if (PAGE_TITLES[page] && page !== State.currentPage) showPage(page);
    });

    // Splash dan login
    on('splash-retry-button', 'click', boot);
    on('splash-open-settings-button', 'click', function () {
      hideSplash();
      showLoginScreen();
      openLoginSettings(true);
    });
    on('login-settings-toggle', 'click', function () { openLoginSettings(); });
    on('login-webapp-url-test-button', 'click', testWebAppUrl);
    on('login-webapp-url-save-button', 'click', saveWebAppUrl);
    on('login-webapp-url-input', 'keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); saveWebAppUrl(); } });
    on('sidebar-logout-button', 'click', logout);
    on('mobile-logout-button', 'click', logout);
    on('session-expired-logout-button', 'click', logout);

    // Login email + sandi, lupa sandi, pilih peran
    on('login-sandi-form', 'submit', submitLoginSandi);
    on('login-sandi-show', 'change', function () {
      var pw = byId('login-sandi-password');
      if (pw) pw.type = byId('login-sandi-show').checked ? 'text' : 'password';
    });
    on('session-relogin-sandi-form', 'submit', submitReloginSandi);
    on('login-lupa-sandi-button', 'click', openLupaSandi);
    on('login-daftar-button', 'click', openDaftarAkun);
    on('daftar-akun-form', 'submit', submitDaftarAkun);
    on('daftar-akun-show', 'change', aturTampilSandiDaftar);
    on('aktivasi-akun-form', 'submit', submitAktivasiAkun);
    on('tolak-akun-form', 'submit', submitTolakAkun);
    on('pengajuan-akun-refresh-button', 'click', loadPengajuanAkun);
    on('dashboard-pengajuan-akun-button', 'click', bukaPengajuanAkun);
    on('lupa-sandi-form', 'submit', submitLupaSandi);
    on('pilih-peran-list', 'click', onPilihPeranClick);
    on('pilih-peran-logout-button', 'click', logout);
    on('sidebar-peran-button', 'click', function (e) { e.stopPropagation(); bukaTutupMenuPeran('sidebar'); });
    on('mobile-peran-button', 'click', function (e) { e.stopPropagation(); bukaTutupMenuPeran('mobile'); });
    on('sidebar-peran-list', 'click', onMenuPeranClick);
    on('mobile-peran-list', 'click', onMenuPeranClick);
    document.addEventListener('click', function (e) {
      if (!e.target.closest('#sidebar-peran-menu, #mobile-peran-menu')) tutupMenuPeran();
    });
    on('sidebar-ganti-sandi-button', 'click', function () { openGantiSandi(false); });
    on('mobile-ganti-sandi-button', 'click', function () { closeDrawer(); openGantiSandi(false); });
    on('ganti-sandi-form', 'submit', submitGantiSandi);
    on('ganti-sandi-show', 'change', function () { setGantiSandiVisible(byId('ganti-sandi-show').checked); });
    on('ganti-sandi-logout-button', 'click', logout);

    // Drawer mobile
    on('navbar-menu-button', 'click', openDrawer);
    on('mobile-drawer-overlay', 'click', closeDrawer);
    on('mobile-drawer-close-button', 'click', closeDrawer);

    // Dialog konfirmasi
    on('confirm-dialog-ok-button', 'click', function () { resolveConfirm(true); });
    on('confirm-dialog-cancel-button', 'click', function () { resolveConfirm(false); });

    // Dashboard
    on('dashboard-refresh-button', 'click', loadDashboard);
    on('dashboard-quick-jurnal-button', 'click', function () { showPage('jurnal'); openJurnalForm(null); });
    on('dashboard-quick-tugas-button', 'click', function () { showPage('tugas'); });
    on('dashboard-quick-agenda-button', 'click', function () { State.agenda.returnToKasus = ''; openAgendaForm(null, null); });

    // Data Murid
    on('murid-search-input', 'input', debounce(loadMurid, 400));
    on('murid-filter-rombel', 'change', loadMurid);
    on('murid-filter-status', 'change', loadMurid);
    on('murid-filter-dampingan', 'change', loadMurid);
    on('murid-add-button', 'click', function () { State.murid.reopenDetail = false; openMuridForm(''); });
    on('murid-import-button', 'click', openMuridImport);
    on('murid-form', 'submit', submitMuridForm);
    on('murid-form', 'input', updateMuridFormProgress);
    on('murid-form', 'change', updateMuridFormProgress);
    on('murid-detail-cetak-profil-button', 'click', cetakProfilMurid);
    on('murid-detail-ubah-status-button', 'click', openMuridStatus);
    on('murid-detail-edit-button', 'click', function () {
      var id = State.murid.detailId;
      closeModal('modal-murid-detail');
      State.murid.reopenDetail = true;
      openMuridForm(id);
    });
    on('murid-status-form', 'submit', submitMuridStatus);
    on('masukan-form', 'submit', submitMasukanForm);
    on('murid-import-template-button', 'click', downloadImportTemplate);
    on('murid-import-file', 'change', onImportFileChange);
    on('murid-import-textarea', 'input', debounce(refreshImportPreview, 400));
    on('murid-import-submit-button', 'click', submitMuridImport);


    // Jurnal Tugas Siswa (v1.6)
    on('tugas-tanggal', 'change', function () { if (getValue('tugas-tanggal')) loadTugasHari(); });
    on('tugas-tanggal-prev', 'click', function () { gantiTanggalTugas(geserTanggal(getValue('tugas-tanggal'), -1)); });
    on('tugas-tanggal-next', 'click', function () { gantiTanggalTugas(geserTanggal(getValue('tugas-tanggal'), 1)); });
    on('tugas-tanggal-today', 'click', function () { gantiTanggalTugas(todayStr()); });
    on('tugas-form', 'submit', submitTugas);
    on('tugas-form-hapus-button', 'click', hapusTugas);
    on('tugas-cek-table-body', 'change', onTugasCekChange);
    on('tugas-cek-table-body', 'input', onTugasSoalInput);
    on('tugas-form-kategori', 'change', function () { isiSubtes(getValue('tugas-form-kategori'), ''); });
    on('tugas-cek-semua-button', 'click', function () { setSemuaCentang(true); });
    on('tugas-cek-kosongkan-button', 'click', function () { setSemuaCentang(false); });
    on('tugas-cek-save-button', 'click', simpanCentangTugas);
    on('tugas-rekap-tampil-button', 'click', loadTugasRekap);
    on('tugas-rekap-hanya-belum', 'change', renderTugasRekap);
    on('tugas-rekap-table-body', 'change', onRekapPilihChange);
    on('tugas-rekap-pilih-semua', 'change', onRekapPilihSemua);
    on('tugas-rekap-cetak-pilih-button', 'click', cetakRekapTerpilih);
    on('tugas-rekap-cetak-semua-button', 'click', cetakRekapSemua);
    on('tugas-wk-rombel', 'change', loadTugasTembusan);
    on('tugas-wk-status', 'change', loadTugasTembusan);
    on('tugas-wk-dari', 'change', loadTugasTembusan);
    on('tugas-wk-sampai', 'change', loadTugasTembusan);
    on('tugas-wk-refresh-button', 'click', loadTugasTembusan);
    on('tugas-wk-kategori', 'change', loadTugasTembusan);
    on('tugas-rekap-kategori', 'change', loadTugasRekap);
    on('tugas-kt-tampil-button', 'click', loadTugasKeterlaksanaan);
    on('tugas-kt-kategori', 'change', loadTugasKeterlaksanaan);
    on('tugas-tl-form', 'submit', submitTindakLanjutTugas);
    // v1.10: Belum Mengerjakan dan Jurnal Pemantauan Tugas
    on('tugas-belum-tampil-button', 'click', loadTugasBelum);
    on('tugas-belum-status', 'change', loadTugasBelum);
    on('tugas-belum-kategori', 'change', loadTugasBelum);
    on('tugas-susulan-form', 'submit', submitTugasSusulan);
    on('tugas-susulan-tanggal', 'change', updateSusulanPreview);
    on('tugas-susulan-tanggal', 'input', updateSusulanPreview);
    on('tugas-susulan-soal', 'input', updateSusulanPreview);
    on('jurnal-pt-tampil-button', 'click', loadJurnalPemantauan);
    on('jurnal-pt-status', 'change', loadJurnalPemantauan);
    on('jurnal-pt-kategori', 'change', loadJurnalPemantauan);

    // Perwalian Kelas (v1.5)
    on('perwalian-filter-rombel', 'change', loadPerwalian);
    on('perwalian-filter-status', 'change', renderPerwalian);
    on('perwalian-filter-search', 'input', debounce(renderPerwalian, 250));
    on('perwalian-refresh-button', 'click', loadPerwalian);
    on('perwalian-table-body', 'change', onPerwalianTableChange);
    on('perwalian-pilih-semua', 'change', onPerwalianPilihSemua);
    on('perwalian-pilih-button', 'click', submitPerwalianPilih);

    // Impor data (v1.5)
    on('impor-jenis', 'change', resetImpor);
    on('impor-template-button', 'click', unduhTemplatImpor);
    on('impor-file', 'change', onImporFileChange);
    on('impor-submit-button', 'click', submitImpor);
    on('impor-sandi-download-button', 'click', unduhDaftarSandi);

    // Jurnal Perwalian
    ['jurnal-filter-semester', 'jurnal-filter-jenis', 'jurnal-filter-murid', 'jurnal-filter-guru-wali'].forEach(function (id) {
      on(id, 'change', function () {
        if (id === 'jurnal-filter-semester') byId(id).dataset.userSet = '1';
        loadJurnal();
      });
    });
    on('jurnal-cetak-logbook-button', 'click', cetakLogbook);
    on('jurnal-add-button', 'click', function () { openJurnalForm(null); });
    on('jurnal-form', 'submit', submitJurnalForm);
    on('jurnal-form-murid-search', 'input', function () { filterChecklist('jurnal-form-murid-list', getValue('jurnal-form-murid-search')); });
    on('jurnal-form-murid-select-all', 'click', function () { setChecklistVisible('jurnal-form-murid-list', true); updateJurnalMuridCount(); });
    on('jurnal-form-murid-clear', 'click', function () { setChecklistVisible('jurnal-form-murid-list', false); updateJurnalMuridCount(); });
    on('jurnal-form-murid-list', 'change', updateJurnalMuridCount);
    on('jurnal-form-lampiran-input', 'change', onJurnalLampiranChange);
    on('jurnal-detail-hapus-button', 'click', hapusJurnal);
    on('jurnal-detail-edit-button', 'click', editJurnalFromDetail);
    on('jurnal-detail-cetak-berita-acara-button', 'click', cetakBeritaAcara);

    // Pemantauan 4 Aspek
    on('pemantauan-filter-semester', 'change', function () { byId('pemantauan-filter-semester').dataset.userSet = '1'; loadPemantauan(); });
    on('pemantauan-filter-rombel', 'change', loadPemantauan);
    on('pemantauan-form', 'submit', submitPemantauanForm);
    on('pemantauan-form-cetak-button', 'click', cetakPemantauan);

    // Rujukan BK
    on('rujukan-filter-status', 'change', loadRujukan);
    on('rujukan-filter-search', 'input', debounce(renderRujukanTable, 250));
    on('rujukan-add-button', 'click', function () { openRujukanForm('create', null); });
    on('rujukan-form', 'submit', submitRujukanForm);
    on('rujukan-form-murid', 'change', function () { loadKasusOptions('rujukan-form-kasus', getValue('rujukan-form-murid'), ''); });
    on('rujukan-proses-submit-button', 'click', submitRujukanProses);
    on('rujukan-detail-batal-button', 'click', batalRujukan);
    on('rujukan-detail-cetak-button', 'click', cetakRujukan);
    on('rujukan-detail-edit-button', 'click', function () {
      var r = State.rujukan.detail && State.rujukan.detail.rujukan;
      if (!r) return;
      closeModal('modal-rujukan-detail');
      openRujukanForm('update', r);
    });
    on('rujukan-detail-ajukan-ulang-button', 'click', function () {
      var r = State.rujukan.detail && State.rujukan.detail.rujukan;
      if (!r) return;
      closeModal('modal-rujukan-detail');
      openRujukanForm('ajukanUlang', r);
    });
    on('bk-catatan-form', 'submit', submitBkCatatan);
    on('bk-catatan-form-reset-button', 'click', resetBkCatatanForm);

    // Koordinasi dan komunikasi orang tua
    on('koordinasi-filter-arah', 'change', renderKoordinasiList);
    on('koordinasi-filter-status', 'change', loadKoordinasi);
    on('koordinasi-add-button', 'click', openKoordinasiForm);
    on('koordinasi-form', 'submit', submitKoordinasiForm);
    on('koordinasi-form-murid', 'change', onKoordinasiMuridChange);
    on('koordinasi-thread-reply-button', 'click', replyKoordinasi);
    on('koordinasi-thread-tutup-button', 'click', tutupKoordinasi);
    on('komunikasi-filter-murid', 'change', loadKomunikasi);
    on('komunikasi-add-button', 'click', function () { openKomunikasiForm(null); });
    on('komunikasi-form', 'submit', submitKomunikasiForm);
    on('komunikasi-form-murid', 'change', function () { loadKasusOptions('komunikasi-form-kasus', getValue('komunikasi-form-murid'), ''); });

    // Kasus dan penanganan
    on('kasus-filter-status', 'change', renderKasusTable);
    on('kasus-filter-urgensi', 'change', renderKasusTable);
    on('kasus-filter-search', 'input', debounce(renderKasusTable, 250));
    on('kasus-add-button', 'click', function () {
      State.kasus.reopenDetail = false;
      openKasusForm(null, '');
    });
    on('kasus-form', 'submit', submitKasusForm);
    on('kasus-penanganan-form', 'submit', submitPenanganan);
    on('kasus-detail-tutup-button', 'click', openKasusTutup);
    on('kasus-tutup-form', 'submit', submitKasusTutup);
    on('kasus-detail-edit-button', 'click', editKasusFromDetail);
    on('kasus-detail-rujuk-button', 'click', rujukKasusFromDetail);
    on('kasus-detail-agenda-button', 'click', agendaFromKasus);

    // Agenda tindak lanjut
    on('agenda-filter-status', 'change', loadAgenda);
    on('agenda-filter-semua', 'change', loadAgenda);
    on('agenda-filter-search', 'input', debounce(renderAgendaTable, 250));
    on('agenda-add-button', 'click', function () {
      State.agenda.returnToKasus = '';
      openAgendaForm(null, null);
    });
    on('agenda-form', 'submit', submitAgendaForm);
    on('agenda-form-murid', 'change', function () { loadKasusOptions('agenda-form-kasus', getValue('agenda-form-murid'), ''); });

    // Laporan Akhir Semester
    on('laporan-filter-semester', 'change', function () {
      byId('laporan-filter-semester').dataset.userSet = '1';
      State.laporan.semester = '';
      loadLaporan();
    });
    on('laporan-filter-rombel', 'change', loadLaporan);
    on('laporan-filter-status', 'change', renderLaporanRekap);
    on('laporan-editor-save-button', 'click', simpanLaporan);
    on('laporan-editor-finalisasi-button', 'click', finalisasiLaporan);
    on('laporan-editor-buka-kembali-button', 'click', bukaKembaliLaporan);
    on('laporan-editor-preview-pdf-button', 'click', previewLaporanPdf);

    // Pengaturan SUPER_ADMIN
    on('config-form', 'submit', submitConfig);
    on('config-reload-button', 'click', loadConfig);
    on('pengguna-search-input', 'input', debounce(renderPenggunaTable, 250));
    on('pengguna-add-button', 'click', function () { openPenggunaForm(''); });
    on('pengguna-form', 'submit', submitPenggunaForm);
    on('pengajuan-sandi-refresh-button', 'click', loadPengajuanSandi);
    on('reset-sandi-form', 'submit', submitResetSandi);
    on('reset-sandi-generate-button', 'click', function () { setValue('reset-sandi-nilai', buatSandiAcak()); });
    on('pengguna-form-sandi-generate-button', 'click', function () {
      setValue('pengguna-form-sandi', buatSandiAcak());
    });
    on('ta-add-button', 'click', function () { openTaForm(''); });
    on('ta-form', 'submit', submitTaForm);
    on('rombel-add-button', 'click', function () { openRombelForm(''); });
    on('rombel-form', 'submit', submitRombelForm);
    on('mapel-add-button', 'click', function () { openMapelForm(''); });
    on('mapel-form', 'submit', submitMapelForm);
    on('pengampu-add-button', 'click', function () { openPengampuForm(''); });
    on('pengampu-form', 'submit', submitPengampuForm);
    on('penugasan-add-button', 'click', function () { openPenugasanForm(''); });
    on('penugasan-alihkan-button', 'click', openPenugasanAlihkan);
    on('penugasan-form', 'submit', submitPenugasanForm);
    on('penugasan-form-jenis', 'change', updatePenugasanJenis);
    on('penugasan-form-murid-search', 'input', function () { filterChecklist('penugasan-form-murid-list', getValue('penugasan-form-murid-search')); });
    on('penugasan-form-murid-list', 'change', updatePenugasanMuridCount);
    on('penugasan-alihkan-murid', 'change', onAlihkanMuridChange);
    on('penugasan-alihkan-form', 'submit', submitPenugasanAlihkan);
  }

  /* -------------------------------------------------------------------
   * 29. MULAI
   * ----------------------------------------------------------------- */

  function init() {
    // Tanda untuk penjaga di index.html bahwa app.js sudah berjalan.
    window.SIWALI_APP_READY = true;
    bindEvents();
    on('loading-sembunyikan-button', 'click', sembunyikanLoading);
    window.addEventListener('resize', fitSemuaNanti);
    boot();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
