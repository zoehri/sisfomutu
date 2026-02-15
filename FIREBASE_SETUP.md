# Firebase Setup Guide

## Cara Setup Firebase untuk Aplikasi Sistem Mutu Sekolah

### Langkah 1: Buat Project Firebase

1. Buka [Firebase Console](https://console.firebase.google.com)
2. Klik **"Create a new project"** atau "Tambah project"
3. Isi nama project: `sisfomutu` (atau nama lain pilihan Anda)
4. Pilih region yang sesuai
5. Klik **"Create project"** dan tunggu hingga selesai

### Langkah 2: Setup Authentication (Opsional untuk tahap awal)

1. Di Firebase Console, buka **Authentication** → **Sign-in method**
2. Untuk demo/testing, Anda bisa skip ini untuk sekarang
3. Nantinya bisa ditambahkan untuk secure access

### Langkah 3: Buat Firestore Database

1. Di sidebar, klik **Firestore Database**
2. Klik **"Create database"**
3. Pilih lokasi yang sama dengan project
4. Pilih mode: **Start in test mode** (untuk development)
5. Klik **Enable**

### Langkah 4: Setup Firebase Storage (untuk file upload)

1. Di sidebar, klik **Storage**
2. Klik **"Get Started"**
3. Pilih mode: **Start in test mode**
4. Pilih lokasi yang sama
5. Klik **Done**

### Langkah 5: Ambil Firebase Config

1. Di Firebase Console, buka **Project Settings** (gear icon)
2. Scroll ke bawah, pilih tab **"General"** atau **"Apps"**
3. Di bagian **SDK setup and configuration**, lihat konfigurasi untuk web
4. Copy credentials berikut:
   ```
   API Key
   Auth Domain
   Project ID
   Storage Bucket
   Messaging Sender ID
   App ID
   ```

### Langkah 6: Update `.env.local`

Edit file `.env.local` di root project dengan credentials dari Firebase:

```env
# Firebase Configuration
VITE_FIREBASE_API_KEY=your_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id

# Backend API
VITE_API_URL=http://localhost:8000
VITE_DEMO_MODE=true
```

**PENTING:** Jangan commit file `.env.local` ke git (sudah ada di `.gitignore`)

### Langkah 7: Setup Firestore Security Rules (PENTING!)

1. Di **Firestore Database**, buka tab **Rules**
2. Replace dengan rules di bawah:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Documents collection - bisa dibaca siapa saja, write untuk yang dijustify
    match /documents/{document=**} {
      allow read: if request.auth != null || request.auth == null;
      allow create: if request.auth != null;
      allow update, delete: if request.auth != null;
    }

    // Messages collection
    match /messages/{message=**} {
      allow read: if request.auth != null || request.auth == null;
      allow create: if request.auth != null;
      allow update, delete: if request.auth != null;
    }
  }
}
```

3. Klik **Publish**

### Langkah 8: Setup Firebase Storage Rules

1. Di **Storage**, buka tab **Rules**
2. Replace dengan rules di bawah:

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /documents/{allPaths=**} {
      allow read: if request.auth != null || request.auth == null;
      allow write: if request.auth != null &&
                     request.resource.size < 50 * 1024 * 1024; // Max 50MB
    }
  }
}
```

3. Klik **Publish**

### Langkah 9: Restart Development Server

```bash
npm run dev
```

Aplikasi sekarang akan:

- ✅ Load documents dari Firestore pada startup
- ✅ Upload files ke Firebase Storage saat klik "Upload Dokumen Baru"
- ✅ Simpan document metadata di Firestore
- ✅ Hapus dari Firebase saat delete dokumen

## Fitur Firebase yang Terintegrasi

### 1. **Firestore Collections**

#### `documents` collection

- Menyimpan metadata setiap dokumen
- Fields: `name`, `type`, `fileUrl`, `fileSize`, `createdAt`
- Indexed untuk query performa baik

#### `messages` collection

- Menyimpan chat history (untuk fitur future)
- Fields: `role`, `text`, `timestamp`

### 2. **Firebase Storage**

- Menyimpan file yang di-upload
- Path: `/documents/{timestamp}_{filename}`
- Auto-delete untuk file yang tidak terpakai (bisa setup lifecycle)

## Test Firebase Connection

1. Upload dokumen dari aplikasi
2. Buka Firebase Console → Firestore Database
3. Lihat collection `documents` harus ada record baru
4. Buka Storage untuk lihat file yang di-upload

## Troubleshooting

### Error: "Service account not found"

- Pastikan `.env.local` sudah benar dengan credentials Firebase

### Error: "Permission denied"

- Check Firestore dan Storage rules sudah di-set dengan benar

### File tidak upload

- Pastikan Storage Bucket sudah di-create
- Check browser console untuk error message

### Documents tidak load saat startup

- Pastikan Firestore Database sudah di-create
- Check network tab untuk error response dari Firebase

## Mode Fallback

Jika Firebase tidak ter-setup:

- Set `VITE_FIREBASE_PROJECT_ID` kosong atau jangan set
- Aplikasi otomatis fallback ke local state (mock data)
- Upload/delete tetap work di local state saja

## Production Deployment

Untuk production:

1. Set `VITE_DEMO_MODE=false` jika sudah siap backend
2. Update Firestore rules untuk lebih secure (gunakan authentication)
3. Setup Firebase Hosting atau deploy ke hosting lain seperti Vercel

## Resource

- [Firebase Console](https://console.firebase.google.com)
- [Firebase Web SDK Docs](https://firebase.google.com/docs/web)
- [Firestore Documentation](https://firebase.google.com/docs/firestore)
- [Firebase Storage Documentation](https://firebase.google.com/docs/storage)
