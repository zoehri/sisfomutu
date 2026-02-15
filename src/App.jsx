import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  Menu,
  X,
  FileText,
  Upload,
  Search,
  Bot,
  User,
  ShieldCheck,
  BookOpen,
  AlertCircle,
  Trash2,
} from 'lucide-react';
import {
  getDocuments,
  addDocument,
  deleteDocument,
  uploadFile,
} from './firebase';
import { generateFromGemini } from './gemini';

// --- KONFIGURASI ---
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';
const USE_FIREBASE = !!import.meta.env.VITE_FIREBASE_PROJECT_ID;
const USE_GEMINI =
  import.meta.env.VITE_GEMINI_ENABLED === 'true' &&
  !!import.meta.env.VITE_GEMINI_API_KEY;

// --- MOCK DATA (Untuk Simulasi Tampilan) ---
const MOCK_DOCS = [
  { id: 1, name: 'Tata_Tertib_Siswa_2024.pdf', type: 'rules' },
  { id: 2, name: 'SOP_Pengajuan_Cuti_Guru.pdf', type: 'sop' },
  { id: 3, name: 'Panduan_Penggunaan_Lab.pdf', type: 'guide' },
  { id: 4, name: 'SK_Yayasan_Tentang_Gaji.pdf', type: 'sk' },
  { id: 5, name: 'Instruksi_Kerja_Security.pdf', type: 'ik' },
];

const MOCK_RESPONSES = [
  'Berdasarkan **Tata Tertib Siswa Bab IV Pasal 2**: Siswa yang terlambat lebih dari 15 menit wajib melapor ke guru piket dan mendapatkan surat izin masuk kelas. Jika terlambat 3x berturut-turut, orang tua akan dipanggil.',
  'Mengacu pada **SOP Keuangan No. 005**: Pembayaran SPP paling lambat tanggal 10 setiap bulannya. Keterlambatan akan dikenakan denda administratif.',
  "Maaf, informasi mengenai 'resep masakan kantin' tidak ditemukan dalam dokumen mutu sekolah yang tersedia.",
];

function App() {
  // --- STATE MANAGEMENT ---
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: 'Halo! Saya asisten AI Sistem Mutu Sekolah. Silakan tanya tentang SOP, Tata Tertib, atau Instruksi Kerja.',
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [documents, setDocuments] = useState(MOCK_DOCS);

  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const [isFirebaseReady, setIsFirebaseReady] = useState(false);

  // --- EFFECTS ---

  // Load documents dari Firestore saat app mount
  useEffect(() => {
    const loadDocuments = async () => {
      if (USE_FIREBASE) {
        try {
          const fbDocs = await getDocuments();
          setDocuments(fbDocs);
          setIsFirebaseReady(true);
        } catch (error) {
          console.error('Error loading from Firebase:', error);
          // Fallback ke MOCK_DOCS jika Firebase error
          setIsFirebaseReady(false);
        }
      } else {
        setIsFirebaseReady(true);
      }
    };
    loadDocuments();
  }, []);

  // Auto-scroll ke pesan terbaru
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Filter dokumen berdasarkan search
  const filteredDocs = documents.filter((doc) =>
    doc.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // --- HANDLERS ---

  const handleSend = async () => {
    if (!input.trim()) return;

    const userText = input;
    setInput('');

    // Tambah pesan user ke chat
    const newMessage = {
      role: 'user',
      text: userText,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    setMessages((prev) => [...prev, newMessage]);
    setIsLoading(true);

    try {
      let botResponseText = '';

      if (DEMO_MODE) {
        // SIMULASI RESPON (Tanpa Backend)
        await new Promise((resolve) => setTimeout(resolve, 1500)); // Delay seolah mikir
        botResponseText =
          MOCK_RESPONSES[Math.floor(Math.random() * MOCK_RESPONSES.length)];

        // Logika sederhana untuk demo search document
        if (
          userText.toLowerCase().includes('sanksi') ||
          userText.toLowerCase().includes('telat')
        ) {
          botResponseText = MOCK_RESPONSES[0];
        } else if (
          userText.toLowerCase().includes('bayar') ||
          userText.toLowerCase().includes('spp')
        ) {
          botResponseText = MOCK_RESPONSES[1];
        }
      } else if (USE_GEMINI && !DEMO_MODE) {
        // PRODUKSI: gunakan Gemini namun hanya merujuk ke dokumen yang di-upload
        if (!documents || documents.length === 0) {
          botResponseText = 'Maaf, belum ada dokumen yang dapat dirujuk.';
        } else {
          // Buat konteks dokumen: nama, (opsional) fileUrl, dan ringkasan/teks jika tersedia
          const contextParts = documents.map((d) => {
            let part = `Nama: ${d.name}`;
            if (d.fileUrl) part += ` (URL: ${d.fileUrl})`;
            if (d.text) part += `\nIsi: ${d.text}`;
            return part;
          });
          const contextText = contextParts.join('\n---\n');
          const prompt = `Anda adalah asisten yang hanya boleh menjawab berdasarkan dokumen berikut. Jika informasi tidak ada di dokumen, jawab: "Maaf, informasi tidak ditemukan dalam dokumen yang tersedia."\n\nDokumen:\n${contextText}\n\nPertanyaan pengguna: ${userText}`;
          try {
            botResponseText = await generateFromGemini(prompt);
            if (!botResponseText || botResponseText.trim().length === 0) {
              botResponseText =
                'Maaf, informasi tidak ditemukan dalam dokumen yang tersedia.';
            }
          } catch (err) {
            console.error('Gemini error', err);
            botResponseText =
              'Maaf, terjadi kesalahan saat menghubungi layanan AI.';
          }
        }
      } else {
        // PRODUKSI (Koneksi ke Python Backend)
        const response = await fetch(`${API_URL}/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question: userText }),
        });
        const data = await response.json();
        botResponseText = data.answer;
      }

      // Tambah balasan bot
      setMessages((prev) => [
        ...prev,
        {
          role: 'bot',
          text: botResponseText,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'bot',
          text: 'Maaf, terjadi kesalahan koneksi ke server sistem mutu.',
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpload = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelect = async (e) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      for (const file of Array.from(files)) {
        const newDoc = {
          name: file.name,
          type: 'uploaded',
          fileSize: file.size,
        };

        try {
          if (USE_FIREBASE && isFirebaseReady) {
            // Upload ke Firebase
            const fileUrl = await uploadFile(file);
            const docWithUrl = { ...newDoc, fileUrl };
            const result = await addDocument(docWithUrl);
            setDocuments((prev) => [...prev, result]);
          } else {
            // Local state only
            const docWithId = {
              id: Math.max(...documents.map((d) => d.id), 0) + 1,
              ...newDoc,
            };
            setDocuments((prev) => [...prev, docWithId]);
          }
        } catch (error) {
          console.error('Error uploading file:', error);
          alert(`Gagal upload file: ${file.name}`);
        }
      }
    }
    // Reset input untuk memungkinkan upload file yang sama lagi
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDeleteDoc = async (docId) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus dokumen ini?')) {
      try {
        if (USE_FIREBASE && isFirebaseReady) {
          // Hapus dari Firebase
          await deleteDocument(docId);
        }
        // Hapus dari local state
        setDocuments((prev) => prev.filter((doc) => doc.id !== docId));
      } catch (error) {
        console.error('Error deleting document:', error);
        alert('Gagal menghapus dokumen');
      }
    }
  };

  // --- RENDER HELPERS ---

  const renderMessageContent = (text) => {
    // Basic formatting for bold text (Simple Markdown)
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={index} className='font-bold text-blue-900'>
            {part.slice(2, -2)}
          </strong>
        );
      }
      return part;
    });
  };

  return (
    <>
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type='file'
        multiple
        accept='.pdf,.doc,.docx,.txt,.xls,.xlsx'
        onChange={handleFileSelect}
        className='hidden'
      />

      <div className='flex h-screen bg-gray-50 overflow-hidden font-sans text-gray-800'>
        {/* MOBILE OVERLAY (Background dim saat sidebar buka di HP) */}
        {isSidebarOpen && (
          <div
            className='fixed inset-0 bg-black bg-opacity-50 z-20 md:hidden'
            onClick={() => setIsSidebarOpen(false)}
          />
        )}

        {/* --- SIDEBAR (Responsive) --- */}
        <aside
          className={`
        fixed inset-y-0 left-0 z-30 w-72 bg-white border-r shadow-lg transform transition-transform duration-300 ease-in-out
        md:relative md:translate-x-0 md:shadow-none
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}
        >
          <div className='flex flex-col h-full'>
            {/* Header Sidebar */}
            <div className='p-5 border-b flex items-center justify-between bg-blue-900 text-white'>
              <div className='flex items-center gap-2'>
                <ShieldCheck size={24} className='text-blue-300' />
                <div>
                  <h1 className='font-bold text-lg leading-tight'>
                    Sistem Mutu
                  </h1>
                  <p className='text-xs text-blue-200'>SMA Unggulan AI</p>
                </div>
              </div>
              <button
                onClick={() => setIsSidebarOpen(false)}
                className='md:hidden'
              >
                <X size={20} />
              </button>
            </div>

            {/* Search Documents */}
            <div className='p-4'>
              <div className='relative'>
                <Search
                  className='absolute left-3 top-2.5 text-gray-400'
                  size={16}
                />
                <input
                  type='text'
                  placeholder='Cari dokumen...'
                  className='w-full pl-9 pr-3 py-2 bg-gray-100 border-none rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none'
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            {/* Document List */}
            <div className='flex-1 overflow-y-auto px-4 pb-4'>
              <h3 className='text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3'>
                Dokumen Terindeks ({filteredDocs.length})
              </h3>
              <div className='space-y-2'>
                {filteredDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className='flex items-center justify-between gap-2 p-3 rounded-lg hover:bg-blue-50 transition-colors border border-transparent hover:border-blue-100'
                  >
                    <div className='flex items-start gap-3 flex-1 min-w-0'>
                      <FileText
                        size={18}
                        className='text-blue-600 mt-0.5 shrink-0'
                      />
                      <div className='flex-1 min-w-0'>
                        <p className='text-sm font-medium text-gray-700 truncate'>
                          {doc.name}
                        </p>
                        <span className='text-[10px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-500 mt-1 inline-block uppercase'>
                          {doc.type}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteDoc(doc.id);
                      }}
                      className='flex-shrink-0 p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-all'
                      title='Hapus dokumen ini'
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer Sidebar (Upload) */}
            <div className='p-4 border-t bg-gray-50'>
              <button
                onClick={handleUpload}
                className='w-full flex items-center justify-center gap-2 bg-white border border-gray-300 text-gray-700 py-2.5 rounded-lg hover:bg-gray-100 hover:text-blue-600 transition-all text-sm font-medium shadow-sm'
              >
                <Upload size={16} />
                Upload Dokumen Baru
              </button>
              <p className='text-center text-[10px] text-gray-400 mt-2'>
                Hanya Admin/Yayasan
              </p>
            </div>
          </div>
        </aside>

        {/* --- MAIN CHAT AREA --- */}
        <main className='flex-1 flex flex-col h-full w-full bg-slate-50 relative'>
          {/* Mobile Header */}
          <header className='md:hidden h-16 bg-white border-b flex items-center justify-between px-4 sticky top-0 z-10'>
            <div className='flex items-center gap-3'>
              <button
                onClick={() => setIsSidebarOpen(true)}
                className='p-2 -ml-2 text-gray-600'
              >
                <Menu size={24} />
              </button>
              <span className='font-semibold text-gray-800'>
                Chat Mutu Sekolah
              </span>
            </div>
            <div className='w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700'>
              <Bot size={18} />
            </div>
          </header>

          {/* Chat Messages */}
          <div className='flex-1 overflow-y-auto p-4 md:p-8 space-y-6'>
            {/* Welcome Banner (Hanya jika chat kosong/sedikit) */}
            {messages.length === 1 && (
              <div className='text-center my-10 px-4'>
                <div className='w-16 h-16 bg-white rounded-2xl shadow-sm mx-auto flex items-center justify-center mb-4 text-blue-600'>
                  <BookOpen size={32} />
                </div>
                <h2 className='text-xl md:text-2xl font-bold text-gray-800 mb-2'>
                  Sistem Penjaminan Mutu
                </h2>
                <p className='text-gray-500 max-w-md mx-auto text-sm md:text-base'>
                  AI ini telah mempelajari seluruh dokumen sekolah. Tanyakan
                  tentang prosedur, aturan, atau sanksi.
                </p>

                <div className='grid grid-cols-1 md:grid-cols-2 gap-3 max-w-2xl mx-auto mt-8'>
                  {[
                    'Prosedur Izin Sakit',
                    'Sanksi Keterlambatan',
                    'Syarat Beasiswa',
                    'Aturan Seragam',
                  ].map((q, i) => (
                    <button
                      key={i}
                      onClick={() => setInput(q)}
                      className='text-sm text-left p-3 bg-white border rounded-xl hover:border-blue-400 hover:shadow-md transition-all text-gray-600 hover:text-blue-700'
                    >
                      "{q}?"
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex gap-3 md:gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {/* Avatar Bot */}
                {msg.role === 'bot' && (
                  <div className='w-8 h-8 md:w-10 md:h-10 rounded-full bg-blue-600 flex items-center justify-center text-white shrink-0 shadow-sm mt-1'>
                    <Bot size={18} />
                  </div>
                )}

                {/* Bubble Chat */}
                <div
                  className={`
                max-w-[85%] md:max-w-[70%] p-3 md:p-4 rounded-2xl text-sm md:text-base shadow-sm leading-relaxed
                ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white rounded-tr-none'
                    : 'bg-white text-gray-800 border rounded-tl-none'
                }
                ${msg.isError ? 'border-red-300 bg-red-50 text-red-600' : ''}
              `}
                >
                  {msg.isError && (
                    <AlertCircle size={16} className='inline mr-2 mb-1' />
                  )}
                  <div className='whitespace-pre-wrap'>
                    {renderMessageContent(msg.text)}
                  </div>
                  <div
                    className={`text-[10px] mt-2 text-right opacity-70 ${msg.role === 'user' ? 'text-blue-100' : 'text-gray-400'}`}
                  >
                    {msg.timestamp}
                  </div>
                </div>

                {/* Avatar User */}
                {msg.role === 'user' && (
                  <div className='w-8 h-8 md:w-10 md:h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 shrink-0 shadow-sm mt-1'>
                    <User size={18} />
                  </div>
                )}
              </div>
            ))}

            {/* Loading Indicator */}
            {isLoading && (
              <div className='flex gap-4 justify-start'>
                <div className='w-8 h-8 md:w-10 md:h-10 rounded-full bg-blue-600 flex items-center justify-center text-white shrink-0 shadow-sm'>
                  <Bot size={18} />
                </div>
                <div className='bg-white p-4 rounded-2xl rounded-tl-none border shadow-sm'>
                  <div className='flex gap-1.5'>
                    <div className='w-2 h-2 bg-gray-400 rounded-full animate-bounce'></div>
                    <div className='w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-100'></div>
                    <div className='w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-200'></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className='p-4 bg-white border-t sticky bottom-0 z-10'>
            <div className='max-w-4xl mx-auto flex items-center gap-2'>
              <input
                type='text'
                className='flex-1 bg-gray-100 text-gray-900 border-0 rounded-full px-5 py-3 md:py-4 focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all outline-none shadow-inner'
                placeholder='Tulis pertanyaan Anda di sini...'
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                disabled={isLoading}
              />
              <button
                onClick={handleSend}
                disabled={isLoading || !input.trim()}
                className='bg-blue-600 text-white p-3 md:p-4 rounded-full hover:bg-blue-700 active:scale-95 transition-all shadow-md disabled:bg-gray-300 disabled:shadow-none'
              >
                <Send size={20} />
              </button>
            </div>
            <p className='text-center text-[10px] text-gray-400 mt-2'>
              AI menjawab berdasarkan dokumen internal. Cek kembali dengan pihak
              sekolah untuk validasi.
            </p>
          </div>
        </main>
      </div>
    </>
  );
}

export default App;
