# Sistem Penjaminan Mutu Sekolah (AI Quality Management System)

Aplikasi web interaktif untuk sistem penjaminan mutu sekolah dengan chatbot AI yang dapat menjawab pertanyaan tentang SOP, tata tertib, dan instruksi kerja sekolah.

## 🎯 Fitur Utama

- **Chat AI** - Tanya jawab interaktif tentang dokumen internal sekolah
- **Manajemen Dokumen** - Lihat daftar dokumen SOP, Tata Tertib, dan panduan
- **Search Dokumen** - Cari dokumen yang diindeks
- **Responsive Design** - Bekerja di desktop dan mobile
- **Demo Mode** - Mode simulasi tanpa memerlukan backend
- **Production Ready** - Siap terhubung ke backend Python

## 🛠️ Tech Stack

- **Frontend**: React 18 + Vite
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **State Management**: React Hooks
- **Build Tool**: Vite

## 📦 Installation

### 1. Install Dependencies

Project sudah di-setup dengan file konfigurasi yang diperlukan:

- `package.json` - Dependencies list
- `vite.config.js` - Vite configuration
- `tailwind.config.js` - Tailwind CSS configuration
- `postcss.config.js` - PostCSS configuration

Dependencies yang sudah terinstall:

- react, react-dom
- vite, @vitejs/plugin-react
- tailwindcss, postcss, autoprefixer
- lucide-react

## 🚀 Development

```bash
# Start development server
npm run dev
```

Server akan berjalan di `http://localhost:5173`

## 📦 Build

```bash
# Build untuk production
npm run build

# Preview production build
npm run preview
```

## ⚙️ Konfigurasi

Edit file `src/App.jsx` untuk mengubah konfigurasi:

```javascript
// DEMO_MODE = true  → Menggunakan mock data (default)
// DEMO_MODE = false → Terhubung ke backend Python
const DEMO_MODE = true;

// URL Backend Python
const API_URL = 'http://localhost:8000';
```

## 🔗 Backend Integration

Saat siap dengan backend Python, ubah `DEMO_MODE` ke `false` dan pastikan backend memiliki endpoint:

```
POST /chat
Request:  { "question": "pertanyaan pengguna" }
Response: { "answer": "jawaban dari AI" }
```

## 📁 Project Structure

```
sisfomutu/
├── src/
│   ├── App.jsx           # Komponen utama aplikasi
│   ├── App.css           # Stylesheet aplikasi
│   ├── index.css         # Tailwind CSS + global styles
│   ├── main.jsx          # Entry point
│   └── assets/           # Asset files
├── index.html            # HTML template
├── vite.config.js        # Vite configuration
├── tailwind.config.js    # Tailwind CSS configuration
├── postcss.config.js     # PostCSS configuration
├── package.json          # Dependencies & scripts
└── README.md             # This file
```

## ✨ Fitur Detail

### Chat AI

- Ketik pertanyaan tentang SOP, Tata Tertib, atau aturan sekolah
- Bot merespons berdasarkan dokumen yang diindeks
- Mode demo menggunakan mock responses
- Tekan Enter atau klik tombol Send untuk mengirim
- Timestamp otomatis untuk setiap pesan
- Support simple markdown (**text** untuk bold)

### Sidebar Dokumen

- Lihat daftar dokumen yang sudah diindeks
- Search dokumen menggunakan search box
- Navigasi responsif untuk mobile dan desktop
- Feature upload untuk admin/yayasan (mock)

### Responsive Design

- Mobile: Sidebar collapsible dengan menu hamburger
- Tablet/Desktop: Sidebar always visible
- Auto-scroll ke pesan terbaru
- Optimal readability di berbagai ukuran layar

## 🐛 Troubleshooting

**Port sudah dipakai**

```bash
npm run dev -- --port 3000
```

**Tailwind CSS tidak loaded**

- Restart development server
- Cek `tailwind.config.js` dan `postcss.config.js` ada

**Icons tidak muncul**

```bash
npm install lucide-react
```

## 📝 Notes

- Aplikasi full responsive untuk mobile, tablet, desktop
- Animasi bounce untuk loading indicator
- Format pesan support simple markdown
- All timestamps dalam format lokal pengguna

## 📄 License

Bagian dari SMA Unggulan AI - Sistem Mutu Sekolah
