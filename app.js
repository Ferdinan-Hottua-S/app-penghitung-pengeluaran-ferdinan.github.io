const KUNCI_STORAGE = 'dataPengeluaran';
const WARNA_KATEGORI = {
  Makanan:      '#4f46e5',
  Transportasi: '#10b981',
  Hiburan:      '#f59e0b',
};

let daftarTransaksi = JSON.parse(localStorage.getItem(KUNCI_STORAGE)) || [];

let instanGrafik = null;

const inpNama      = document.getElementById('inp-nama');
const inpJumlah    = document.getElementById('inp-jumlah');
const inpKategori  = document.getElementById('inp-kategori');
const btnTambah    = document.getElementById('btn-tambah');
const pesanError   = document.getElementById('pesan-error');
const elSaldo      = document.getElementById('saldo');
const elDaftar     = document.getElementById('daftar');
const elListKosong = document.getElementById('list-kosong');
const elChartKosong= document.getElementById('chart-kosong');
const elGrafik     = document.getElementById('grafik');

function simpanKeStorage() {
  localStorage.setItem(KUNCI_STORAGE, JSON.stringify(daftarTransaksi));
}

// Format angka ke format Rupiah
function formatRupiah(angka) {
  return 'Rp ' + angka.toLocaleString('id-ID');
}

// Hitung dan tampilkan pengeluaran total
function perbaruiSaldo() {
  const total = daftarTransaksi.reduce((jumlah, item) => jumlah + item.jumlah, 0);
  elSaldo.textContent = formatRupiah(total);
}


// Render ulang daftar transaksi di layar
function renderDaftar() {
  // Kosongkan daftar yang lama
  elDaftar.innerHTML = '';

  if (daftarTransaksi.length === 0) {
    // Tampilkan teks kosong jika tidak ada transaksi
    elListKosong.style.display = 'block';
    return;
  }

  elListKosong.style.display = 'none';

  // Tampilkan dari yang terbaru (urutan terbalik)
  [...daftarTransaksi].reverse().forEach((item) => {
    const li = document.createElement('li');
    li.className = 'item';
    li.innerHTML = `
      <div class="item-info">
        <div class="item-nama">${escapeHtml(item.nama)}</div>
        <div class="item-meta">${item.kategori}</div>
      </div>
      <div class="item-jumlah">${formatRupiah(item.jumlah)}</div>
      <button class="btn-hapus" data-id="${item.id}" title="Hapus">✕</button>
    `;
    elDaftar.appendChild(li);
  });

  // Pasang event hapus 
  document.querySelectorAll('.btn-hapus').forEach((btn) => {
    btn.addEventListener('click', () => hapusTransaksi(btn.dataset.id));
  });
}

// Perbarui grafik lingkaran berdasarkan kategori
function perbaruiGrafik() {
  // Hitung total per kategori
  const totalPerKategori = { Makanan: 0, Transportasi: 0, Hiburan: 0 };
  daftarTransaksi.forEach((item) => {
    totalPerKategori[item.kategori] += item.jumlah;
  });

  const label  = Object.keys(totalPerKategori);
  const nilai  = Object.values(totalPerKategori);
  const warna  = label.map((k) => WARNA_KATEGORI[k]);
  const adaData = nilai.some((n) => n > 0);

  if (!adaData) {
    // Sembunyikan canvas, tampilkan teks pengganti
    elGrafik.style.display = 'none';
    elChartKosong.style.display = 'block';
    if (instanGrafik) {
      instanGrafik.destroy();
      instanGrafik = null;
    }
    return;
  }

  // Tampilkan canvas, sembunyikan teks pengganti
  elGrafik.style.display = 'block';
  elChartKosong.style.display = 'none';

  if (instanGrafik) {
    // Update data grafik yang sudah ada (lebih efisien dari buat ulang)
    instanGrafik.data.datasets[0].data = nilai;
    instanGrafik.update();
  } else {
    // Buat grafik baru untuk pertama kali
    instanGrafik = new Chart(elGrafik, {
      type: 'doughnut',
      data: {
        labels: label,
        datasets: [{
          data: nilai,
          backgroundColor: warna,
          borderWidth: 2,
          borderColor: '#fff',
        }],
      },
      options: {
        plugins: {
          legend: {
            position: 'bottom',
            labels: { font: { size: 12 }, padding: 12 },
          },
        },
      },
    });
  }
}

// Tambah transaksi baru dari formulir
function tambahTransaksi() {
  const nama     = inpNama.value.trim();
  const jumlah   = parseFloat(inpJumlah.value);
  const kategori = inpKategori.value;

  // Validasi: semua kolom harus terisi 
  if (!nama || !inpJumlah.value || !kategori) {
    pesanError.textContent = '⚠️ Semua kolom harus diisi.';
    return;
  }
  if (isNaN(jumlah) || jumlah <= 0) {
    pesanError.textContent = '⚠️ Jumlah harus berupa angka lebih dari 0.';
    return;
  }

  // Bersihkan pesan error jika valid
  pesanError.textContent = '';

  // Buat objek transaksi baru
  const transaksi = {
    id: Date.now().toString(), // ID unik berdasarkan waktu
    nama,
    jumlah,
    kategori,
  };

  // Tambahkan ke array dan simpan
  daftarTransaksi.push(transaksi);
  simpanKeStorage();

  // Perbarui tampilan
  renderDaftar();
  perbaruiSaldo();
  perbaruiGrafik();

  // Kosongkan formulir setelah berhasil
  inpNama.value     = '';
  inpJumlah.value   = '';
  inpKategori.value = '';
}

// Hapus transaksi berdasarkan ID
function hapusTransaksi(id) {
  // Saring array: buang item yang ID-nya cocok
  daftarTransaksi = daftarTransaksi.filter((item) => item.id !== id);
  simpanKeStorage();

  // Perbarui tampilan
  renderDaftar();
  perbaruiSaldo();
  perbaruiGrafik();
}

// Escape karakter HTML untuk keamanan (misal jika nama transaksi mengandung simbol khusus)
function escapeHtml(teks) {
  return teks
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

btnTambah.addEventListener('click', tambahTransaksi);

inpNama.addEventListener('keydown',   (e) => { if (e.key === 'Enter') tambahTransaksi(); });
inpJumlah.addEventListener('keydown', (e) => { if (e.key === 'Enter') tambahTransaksi(); });


renderDaftar();
perbaruiSaldo();
perbaruiGrafik();
