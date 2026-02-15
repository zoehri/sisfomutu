import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  query,
  orderBy,
} from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';

// Firebase configuration dari environment variables
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore
export const db = getFirestore(app);

// Initialize Storage
export const storage = getStorage(app);

// --- FIRESTORE OPERATIONS ---

// Tambah dokumen baru ke Firestore
export const addDocument = async (docData) => {
  try {
    const docRef = await addDoc(collection(db, 'documents'), {
      ...docData,
      createdAt: new Date(),
    });
    return { id: docRef.id, ...docData };
  } catch (error) {
    console.error('Error adding document:', error);
    throw error;
  }
};

// Ambil semua dokumen dari Firestore
export const getDocuments = async () => {
  try {
    const q = query(collection(db, 'documents'), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
  } catch (error) {
    console.error('Error getting documents:', error);
    throw error;
  }
};

// Hapus dokumen dari Firestore
export const deleteDocument = async (docId) => {
  try {
    await deleteDoc(doc(db, 'documents', docId));
  } catch (error) {
    console.error('Error deleting document:', error);
    throw error;
  }
};

// Tambah chat message ke Firestore
export const addChatMessage = async (message) => {
  try {
    const msgRef = await addDoc(collection(db, 'messages'), {
      ...message,
      timestamp: new Date(),
    });
    return { id: msgRef.id, ...message };
  } catch (error) {
    console.error('Error adding message:', error);
    throw error;
  }
};

// Ambil semua chat messages dari Firestore
export const getChatMessages = async () => {
  try {
    const q = query(collection(db, 'messages'), orderBy('timestamp', 'asc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
  } catch (error) {
    console.error('Error getting messages:', error);
    throw error;
  }
};

// Upload file ke Firebase Storage
export const uploadFile = async (file) => {
  try {
    const timestamp = Date.now();
    const fileRef = ref(storage, `documents/${timestamp}_${file.name}`);
    await uploadBytes(fileRef, file);
    const downloadUrl = await getDownloadURL(fileRef);
    return downloadUrl;
  } catch (error) {
    console.error('Error uploading file:', error);
    throw error;
  }
};

export default app;
