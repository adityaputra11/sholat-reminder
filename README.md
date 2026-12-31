# Sholat Reminder

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Version](https://img.shields.io/badge/version-1.3.0-2D4739.svg)
![Maintained](https://img.shields.io/badge/maintained-yes-green.svg)
[![VS Code Marketplace](https://img.shields.io/badge/VS%20Code%20Marketplace-Install-007ACC.svg)](https://marketplace.visualstudio.com/items?itemName=AdityaPutraPratama.sholat-reminder)
[![Mizan Ecosystem](https://img.shields.io/badge/Part%20of-Mizan%20(mizans.xyz)-2D4739.svg)](https://mizans.xyz/produk/sholat-reminder-vscode)

**Sholat Reminder** adalah ekstensi Visual Studio Code bagian dari ekosistem **Mizan** ([mizans.xyz](https://mizans.xyz)) yang membantu developer Muslim menjaga keseimbangan antara fokus ngoding dan ketepatan waktu ibadah—tenang, akurat, dan tanpa meninggalkan editor.

## Fitur Utama (`v1.3.0`)

- **Status Bar Bersih & Klik Menu Cepat:** Menampilkan hitung mundur menuju waktu sholat berikutnya secara ringkas (`Ashar 15:25 · 02m 41s · Jakarta`). Cukup **klik** status bar (tanpa perlu hover) untuk melihat jadwal hari ini, checklist sholat, dan aksi cepat.
- **Status Masuk Waktu Sholat:** Menampilkan status `Waktu [Sholat]` selama 10 menit pertama setelah adzan sebelum lanjut hitung mundur sholat berikutnya.
- **Checklist Sholat Harian:** Tandai 5 waktu sholat hari ini langsung dari **Sidebar Activity Bar** maupun **Quick Menu**.
- **Layar Pengingat Tema Editorial Mizan:** Notifikasi layar penuh yang tenang (kertas hangat / gelap otomatis mengikuti tema) dilengkapi kutipan hikmah, tombol **Sudah Sholat ✓**, **Tunda 5 Menit**, dan pintasan `Esc` (opsi tema *Glassmorphism* juga tersedia).
- **Mode Fokus (Do Not Disturb):** Senyapkan popup layar penuh saat sedang meeting atau deploy, sementara status bar tetap berjalan.
- **Pengingat Sebelum Adzan & Koreksi Menit:** Atur pengingat beberapa menit sebelum waktu sholat dan sesuaikan offset menit (`-15` s/d `+15`) agar selaras dengan jadwal masjid setempat.
- **Offline Cache & Auto-Sync:** Tetap menampilkan jadwal terakhir saat offline/API tidak terjangkau, serta otomatis sinkron saat pergantian hari (`00:00`) atau laptop bangun dari sleep.
- **Cakupan Lokasi Luas:** Mendukung pencarian kota di Indonesia, Malaysia, maupun kota internasional di seluruh dunia.

## Pengaturan (`sholatReminder.*`)

Buka **Settings** di VS Code lalu cari `Sholat Reminder`:

| Setting | Default | Keterangan |
| --- | --- | --- |
| `sholatReminder.doNotDisturb` | `false` | Senyapkan popup pengingat saat fokus/meeting |
| `sholatReminder.alertTheme` | `mizan-editorial` | Pilih tema layar penuh (`mizan-editorial` atau `glassmorphism`) |
| `sholatReminder.minuteOffset` | `0` | Koreksi menit jadwal sholat (`-15` s/d `+15`) |
| `sholatReminder.inPrayerWindowMinutes` | `10` | Durasi tampil status `Waktu [Sholat]` setelah adzan |

## Sumber Data Jadwal

- **Indonesia:** [API myQuran](https://api.myquran.com/)
- **Malaysia:** [Waktu Solat API](https://api.waktusolat.app)
- **Internasional:** [API AlAdhan](https://aladhan.com/)

## Bagian dari Mizan

Jelajahi bacaan tenang, jadwal sholat, dan karya lainnya di **[mizans.xyz](https://mizans.xyz/produk/sholat-reminder-vscode)**.
