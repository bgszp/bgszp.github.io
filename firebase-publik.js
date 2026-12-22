import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, push, onValue, remove, update, set } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

const firebaseConfig = {
    apiKey: "AIzaSyBYx-nRn5tusVMNSkze4tp-pwbjEyg-y5Y",
    authDomain: "data-publik.firebaseapp.com",
    databaseURL: "https://data-publik-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "data-publik",
    storageBucket: "data-publik.firebasestorage.app",
    messagingSenderId: "376849069775",
    appId: "1:376849069775:web:1cf9c6857f71935ed0e9ba"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// === HELPER FACTORY UNTUK CATATAN PUBLIK DENGAN FILTER KATEGORI (OPSI B) ===
// Daftar kategori & isi catatan = GLOBAL (Firebase)
// Pilihan kategori aktif di dropdown = LOKAL per HP (localStorage)
function buatPengelolaCatatanPublik(cfg) {
    let daftarKategori = []; // [{ key, nama }]
    let kategoriSudahMuat = false;
    let dataCatatan = null;
    let kategoriDipilih = localStorage.getItem(cfg.localKeyKat) || "Umum";

    function renderDropdown() {
        const selectEl = document.getElementById(cfg.selectId);
        if (!selectEl) return;

        // Validasi pilihan lokal hanya setelah daftar kategori dari Firebase selesai dimuat
        if (kategoriSudahMuat && kategoriDipilih !== "Umum" && kategoriDipilih !== "__SEMUA__") {
            const masihAda = daftarKategori.some(k => k.nama === kategoriDipilih);
            if (!masihAda) {
                kategoriDipilih = "Umum";
                localStorage.setItem(cfg.localKeyKat, kategoriDipilih);
            }
        }

        selectEl.innerHTML = "";

        const optUmum = document.createElement("option");
        optUmum.value = "Umum";
        optUmum.textContent = "Umum";
        selectEl.appendChild(optUmum);

        daftarKategori.forEach(kat => {
            const opt = document.createElement("option");
            opt.value = kat.nama;
            opt.textContent = kat.nama;
            selectEl.appendChild(opt);
        });

        const optSemua = document.createElement("option");
        optSemua.value = "__SEMUA__";
        optSemua.textContent = "Semua";
        selectEl.appendChild(optSemua);

        // Jika masih proses muat awal dan pilihan lokal belum ada di option, tampilkan sementara
        if (!kategoriSudahMuat && kategoriDipilih !== "Umum" && kategoriDipilih !== "__SEMUA__") {
            const optTemp = document.createElement("option");
            optTemp.value = kategoriDipilih;
            optTemp.textContent = kategoriDipilih;
            selectEl.appendChild(optTemp);
        }

        selectEl.value = kategoriDipilih;
    }

    function renderDaftarCatatan() {
        const wadah = document.getElementById(cfg.listId);
        if (!wadah) return;

        wadah.innerHTML = "";

        if (!dataCatatan) {
            wadah.innerHTML = `<div style="color:#6e678a; font-size:12px; text-align:center; margin-top:20px;">Belum ada ${cfg.labelBawah}. Jadilah yang pertama menulis!</div>`;
            return;
        }

        let copiedKeys = JSON.parse(localStorage.getItem(cfg.copiedStorageKey) || '[]');
        const allKeys = Object.keys(dataCatatan).reverse();

        // Filter sesuai pilihan kategori LOKAL HP ini
        const filteredKeys = allKeys.filter(key => {
            if (kategoriDipilih === "__SEMUA__") return true;
            const item = dataCatatan[key];
            const katItem = (item && item.kategori && item.kategori.trim() !== "") ? item.kategori.trim() : "Umum";
            return katItem === kategoriDipilih;
        });

        if (filteredKeys.length === 0) {
            const kosongMsg = document.createElement("div");
            kosongMsg.style.cssText = "color:#6e678a; font-size:12px; text-align:center; margin-top:20px;";
            kosongMsg.textContent = `Belum ada catatan di kategori "${kategoriDipilih}".`;
            wadah.appendChild(kosongMsg);
            return;
        }

        filteredKeys.forEach((key, index) => {
            const item = dataCatatan[key];
            const katItem = (item && item.kategori && item.kategori.trim() !== "") ? item.kategori.trim() : "Umum";
            const row = document.createElement("div");
            row.className = "row-copas-alarm";

            if (!copiedKeys.includes(key)) {
                row.classList.add("publik-nyala");
            }

            row.innerHTML = `
                <div style="font-size:12px; color:${cfg.accentColor}; width:20px; font-weight:bold; margin-top: 5px;">${index + 1}.</div>
                <div style="flex: 1; display: flex; flex-direction: column; gap: 4px; z-index: 2;">
                    <div class="teks-publik" style="font-size: 13px; color: #fff; word-break: break-all; white-space: pre-wrap; cursor: pointer;" title="Klik untuk menyalin"></div>
                    <div class="meta-waktu-publik" style="font-size: 10px; color: #8e85b3;"></div>
                </div>
                <div style="display: flex; gap: 8px; margin-top: -2px;">
                    <button class="btn-edit-publik btn-hapus-copas" style="color: #f0ad4e; font-size: 14px;" title="Edit"><i class="fa-solid fa-pen"></i></button>
                    <button class="btn-hapus-publik btn-hapus-copas" style="font-size: 14px; color: #ff4a4a;" title="Hapus"><i class="fa-solid fa-trash"></i></button>
                </div>
            `;

            const teksEl = row.querySelector('.teks-publik');
            teksEl.textContent = item.pesan + " ";
            const copyIcon = document.createElement("i");
            copyIcon.className = "fa-regular fa-copy copy-hint-icon";
            copyIcon.style.cssText = `color: ${cfg.accentColor}; opacity: 1; margin-left: 5px;`;
            teksEl.appendChild(copyIcon);

            const metaEl = row.querySelector('.meta-waktu-publik');
            metaEl.innerHTML = `<i class="fa-regular fa-clock"></i> `;
            metaEl.appendChild(document.createTextNode(item.waktu || ''));

            if (kategoriDipilih === "__SEMUA__") {
                const katBadge = document.createElement("span");
                katBadge.className = cfg.isTemaBiru ? "badge-kat-publik-item tema-biru" : "badge-kat-publik-item";
                katBadge.textContent = katItem;
                metaEl.appendChild(katBadge);
            }

            teksEl.addEventListener('click', () => {
                if (window.eksekusiSalinTeks) {
                    window.eksekusiSalinTeks(item.pesan).then(() => {
                        if (window.showToast) window.showToast(`${cfg.toastPrefix} Disalin! ✨`);
                        row.classList.remove("publik-nyala");
                        let currentKeys = JSON.parse(localStorage.getItem(cfg.copiedStorageKey) || '[]');
                        if (!currentKeys.includes(key)) {
                            currentKeys.push(key);
                            localStorage.setItem(cfg.copiedStorageKey, JSON.stringify(currentKeys));
                        }
                    });
                }
            });

            row.querySelector('.btn-edit-publik').addEventListener('click', () => {
                const pesanBaru = prompt(`Edit ${cfg.labelBawah}:`, item.pesan);
                if (pesanBaru !== null && pesanBaru.trim() !== "" && pesanBaru !== item.pesan) {
                    const catatanRef = ref(db, cfg.notesNode + '/' + key);
                    update(catatanRef, {
                        pesan: pesanBaru.trim(),
                        waktu: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' ' + new Date().toLocaleDateString('id-ID') + ' (Diedit)'
                    }).then(() => {
                        if (window.showToast) window.showToast("Catatan diedit! ✏️");
                    });
                }
            });

            row.querySelector('.btn-hapus-publik').addEventListener('click', () => {
                hapusCatatan(key);
            });

            wadah.appendChild(row);
        });
    }

    function pilihKategori(nilaiBaru) {
        kategoriDipilih = nilaiBaru || "Umum";
        localStorage.setItem(cfg.localKeyKat, kategoriDipilih);
        renderDaftarCatatan();
    }

    function tambahKategori() {
        const inputNama = prompt(`Tambah kategori baru (${cfg.toastPrefix}):`);
        if (inputNama === null) return;
        const namaBersih = inputNama.trim();
        if (!namaBersih) return;

        if (namaBersih.toLowerCase() === "umum" || namaBersih.toLowerCase() === "semua") {
            if (window.showToast) window.showToast("Nama kategori sudah tersedia!");
            return;
        }

        const sudahAda = daftarKategori.find(k => k.nama.toLowerCase() === namaBersih.toLowerCase());
        if (sudahAda) {
            kategoriDipilih = sudahAda.nama;
            localStorage.setItem(cfg.localKeyKat, kategoriDipilih);
            renderDropdown();
            renderDaftarCatatan();
            if (window.showToast) window.showToast(`Kategori "${sudahAda.nama}" sudah ada!`);
            return;
        }

        // Pilih otomatis HANYA di HP ini (lokal), HP lain tidak berubah pilihannya
        kategoriDipilih = namaBersih;
        localStorage.setItem(cfg.localKeyKat, kategoriDipilih);

        push(ref(db, cfg.katNode), { nama: namaBersih }).then(() => {
            if (window.showToast) window.showToast(`Kategori "${namaBersih}" ditambahkan! 📁`);
        });
    }

    function hapusKategori() {
        if (kategoriDipilih === "Umum" || kategoriDipilih === "__SEMUA__") {
            if (window.showToast) window.showToast("Kategori Umum/Semua tidak bisa dihapus!");
            return;
        }

        const targetKat = daftarKategori.find(k => k.nama === kategoriDipilih);
        if (!targetKat) return;

        if (!confirm(`Hapus kategori "${targetKat.nama}"? Catatan di dalamnya akan dipindahkan ke "Umum" agar tidak hilang.`)) {
            return;
        }

        // Pindahkan catatan yang ada di kategori terhapus ke 'Umum' agar tetap aman
        if (dataCatatan) {
            Object.keys(dataCatatan).forEach(key => {
                const item = dataCatatan[key];
                if (item && item.kategori === targetKat.nama) {
                    update(ref(db, cfg.notesNode + '/' + key), { kategori: "Umum" });
                }
            });
        }

        kategoriDipilih = "Umum";
        localStorage.setItem(cfg.localKeyKat, kategoriDipilih);

        remove(ref(db, cfg.katNode + '/' + targetKat.key)).then(() => {
            if (window.showToast) window.showToast(`Kategori "${targetKat.nama}" dihapus! 🗑️`);
        });
    }

    function tambahCatatan() {
        const input = document.getElementById(cfg.inputId);
        if (!input) return;
        const teks = input.value.trim();
        if (!teks) return;

        const targetKategori = (kategoriDipilih === "__SEMUA__" || !kategoriDipilih) ? "Umum" : kategoriDipilih;

        push(ref(db, cfg.notesNode), {
            pesan: teks,
            kategori: targetKategori,
            waktu: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' ' + new Date().toLocaleDateString('id-ID')
        }).then(() => {
            input.value = "";
            if (window.showToast) window.showToast(`Terkirim ke [${targetKategori}]! 🚀`);
        });
    }

    function hapusCatatan(id) {
        remove(ref(db, cfg.notesNode + '/' + id)).then(() => {
            if (window.showToast) window.showToast(`${cfg.hapusMsg} 🗑️`);
        });
    }

    // Listener daftar kategori GLOBAL (tidak mengubah pilihan dropdown HP lain)
    onValue(ref(db, cfg.katNode), (snapshot) => {
        kategoriSudahMuat = true;
        const val = snapshot.val();
        daftarKategori = [];
        if (val) {
            Object.keys(val).forEach(k => {
                const item = val[k];
                const nama = (typeof item === "string") ? item.trim() : (item && item.nama ? item.nama.trim() : "");
                if (nama) {
                    daftarKategori.push({ key: k, nama: nama });
                }
            });
        }
        renderDropdown();
        renderDaftarCatatan();
    });

    // Listener isi catatan GLOBAL
    onValue(ref(db, cfg.notesNode), (snapshot) => {
        dataCatatan = snapshot.val();
        renderDaftarCatatan();
    });

    return { pilihKategori, tambahKategori, hapusKategori, tambahCatatan, hapusCatatan };
}

// === 1. LOGIKA CATATAN PUBLIK 1 (FILTER KATEGORI OPSI B) ===
const publik1 = buatPengelolaCatatanPublik({
    notesNode: 'catatan_publik',
    katNode: 'catatan_publik_kategori',
    localKeyKat: 'selected_kat_publik_1',
    copiedStorageKey: 'copied_publik_keys',
    selectId: 'selectKategoriPublik',
    inputId: 'inputCatatanPublik',
    listId: 'wadahCatatanPublikList',
    accentColor: '#00ffcc',
    isTemaBiru: false,
    toastPrefix: 'Catatan Publik',
    labelBawah: 'catatan publik',
    hapusMsg: 'Catatan dihapus!'
});

window.pilihKategoriPublik = publik1.pilihKategori;
window.tambahKategoriPublik = publik1.tambahKategori;
window.hapusKategoriPublik = publik1.hapusKategori;
window.tambahCatatanPublik = publik1.tambahCatatan;
window.hapusCatatanPublik = publik1.hapusCatatan;

// === 2. LOGIKA CATATAN UTAMA (LIVE REALTIME) ===
const refCatatanUtama = ref(db, 'catatan_utama_live');
onValue(refCatatanUtama, (snapshot) => {
    const data = snapshot.val();
    const teks = data ? data.content : "";
    if (window.renderNotesListDariFirebase) {
        window.renderNotesListDariFirebase(teks);
    }
});

window.simpanCatatanUtamaKeFirebase = function(teksUtama) {
    set(refCatatanUtama, { content: teksUtama }).then(() => {
        if(window.showToast) window.showToast("Catatan Tersimpan secara Global! ☁️");
    }).catch(err => {
        alert("Gagal menyimpan ke Cloud: " + err.message);
    });
};

// === 3. LOGIKA RIWAYAT GENERATOR & COOLDOWN (GLOBAL) ===
window.DATA_TERPAKAI_FIREBASE = {};

const refRiwayat = ref(db, 'riwayat_generator');
onValue(refRiwayat, (snapshot) => {
    const list = document.getElementById('historyList');
    if (!list) return;
    
    list.innerHTML = "";
    window.DATA_TERPAKAI_FIREBASE = {};

    const data = snapshot.val();
    if (!data) return;

    const sekarang = Date.now();
    const WAKTU_COOLDOWN = 48 * 60 * 60 * 1000; // Cooldown 2 hari (48 Jam)
    
    const keys = Object.keys(data).reverse();

    keys.forEach(key => {
        const item = data[key];
        
        if (sekarang - item.waktu < WAKTU_COOLDOWN) {
            if(item.no_hp) {
                window.DATA_TERPAKAI_FIREBASE[item.no_hp] = true;
            }

            const div = document.createElement('div');
            div.className = 'history-item';
            div.innerText = item.teks;
            div.onclick = function() {
                document.getElementById('genNameOutput').value = item.teks;
                if(window.eksekusiSalinTeks) {
                    window.eksekusiSalinTeks(item.teks).then(() => {
                        if(window.showToast) window.showToast("Disalin dari Riwayat! ✨");
                    });
                }
            };
            list.appendChild(div);
        }
    });
});

window.tambahKeRiwayatFirebase = function(teks, no_hp) {
    push(ref(db, 'riwayat_generator'), {
        teks: teks,
        no_hp: no_hp || null,
        waktu: Date.now()
    });
};

window.hapusRiwayatFirebase = function() {
    remove(ref(db, 'riwayat_generator')).then(() => {
        if(window.showToast) window.showToast("Riwayat & Batas Waktu Global Direset! 🔄");
    });
};

// === 4. LOGIKA CATATAN PUBLIK 2 (FILTER KATEGORI OPSI B) ===
const publik2 = buatPengelolaCatatanPublik({
    notesNode: 'catatan_publik_2',
    katNode: 'catatan_publik_2_kategori',
    localKeyKat: 'selected_kat_publik_2',
    copiedStorageKey: 'copied_publik_2_keys',
    selectId: 'selectKategoriPublik2',
    inputId: 'inputCatatanPublik2',
    listId: 'wadahCatatanPublikList2',
    accentColor: '#00b4db',
    isTemaBiru: true,
    toastPrefix: 'Catatan Publik 2',
    labelBawah: 'catatan publik 2',
    hapusMsg: 'Catatan 2 dihapus!'
});

window.pilihKategoriPublik2 = publik2.pilihKategori;
window.tambahKategoriPublik2 = publik2.tambahKategori;
window.hapusKategoriPublik2 = publik2.hapusKategori;
window.tambahCatatanPublik2 = publik2.tambahCatatan;
window.hapusCatatanPublik2 = publik2.hapusCatatan;

// === 5. LOGIKA SINKRONISASI ALAMAT GLOBAL ===
window.ALAMAT_TERPAKAI_GLOBAL = {};

const alamatRef = ref(db, 'alamat_terpakai');
onValue(alamatRef, (snapshot) => {
    window.ALAMAT_TERPAKAI_GLOBAL = snapshot.val() || {};
    if (typeof window.sinkronkanAlamat === "function") {
        window.sinkronkanAlamat();
    }
});

window.simpanAlamatTerpakai = function(indeks) {
    set(ref(db, 'alamat_terpakai/' + indeks), true);
};

window.resetAlamatFirebase = function() {
    remove(ref(db, 'alamat_terpakai'));
};

// === 6. LOGIKA PENYIMPANAN STATUS IP GLOBAL ===
window.DATA_IP_FIREBASE = {};

const ipRef = ref(db, 'riwayat_ip');
onValue(ipRef, (snapshot) => {
    window.DATA_IP_FIREBASE = snapshot.val() || {};
    if (typeof window.renderStatusIP === "function") {
        window.renderStatusIP();
    }
});

window.simpanStatusIPFirebase = function(ip, status) {
    if (!ip || ip === "Memuat IP..." || ip === "Terputus") return;
    const ipKey = ip.replace(/\./g, '_');
    const targetRef = ref(db, 'riwayat_ip/' + ipKey);
    
    if (status === null) {
        remove(targetRef).then(() => {
            if(window.showToast) window.showToast("Status IP Direset! 🔄");
        });
    } else {
        set(targetRef, {
            ip: ip,
            status: status,
            waktu: Date.now()
        }).then(() => {
            if(window.showToast) {
                const pesan = status === 'baik' ? "IP Disimpan: BAIK (✓)" : "IP Disimpan: BURUK (✕)";
                window.showToast(pesan);
            }
        });
    }
};

// === 7. LOGIKA CATATAN LINK (LIVE REALTIME + ROTASI & RESET GLOBAL) ===
const refCatatanLink = ref(db, 'catatan_link');
onValue(refCatatanLink, (snapshot) => {
    const data = snapshot.val();
    let teks = "";
    let teksAsli = "";
    if (data) {
        if (typeof data === 'string') {
            teks = data;
            teksAsli = data;
        } else {
            teks = data.content || "";
            teksAsli = (typeof data.originalContent === 'string') ? data.originalContent : teks;
        }
    }
    if (window.renderCatatanLinkDariFirebase) {
        window.renderCatatanLinkDariFirebase(teks, teksAsli);
    }
});

window.simpanCatatanLinkKeFirebase = function(teksLink) {
    set(refCatatanLink, {
        content: teksLink,
        originalContent: teksLink
    }).then(() => {
        if(window.showToast) window.showToast("Catatan Link Tersimpan secara Global! ☁️");
    }).catch(err => {
        alert("Gagal menyimpan Catatan Link ke Cloud: " + err.message);
    });
};

window.rotasiCatatanLinkKeFirebase = function(teksBaru, teksAsli) {
    update(refCatatanLink, {
        content: teksBaru,
        originalContent: teksAsli
    }).catch(err => {
        console.error("Gagal sinkron rotasi Catatan Link:", err);
    });
};

window.resetUrutanCatatanLinkKeFirebase = function(teksAsli) {
    set(refCatatanLink, {
        content: teksAsli,
        originalContent: teksAsli
    }).then(() => {
        if(window.showToast) window.showToast("Urutan Catatan Link direset ke awal! ↺");
    }).catch(err => {
        alert("Gagal mereset urutan: " + err.message);
    });
};
