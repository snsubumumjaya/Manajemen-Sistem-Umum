// ============================================================
// KONFIGURASI FIREBASE (Firestore)
// ------------------------------------------------------------
// Nilai default sama persis dengan versi HTML aslinya. Bila ingin
// memakai project Firebase lain, isi variabel NEXT_PUBLIC_FIREBASE_*
// di file .env (lihat .env.example).
//
// PENTING — keamanan sejati ada di Firestore Rules (API key Firebase
// memang publik). Contoh rules:
//   rules_version = '2';
//   service cloud.firestore {
//     match /databases/{database}/documents {
//       match /{coll}/{doc} {
//         allow read, write: if true; // sesuaikan dengan kebutuhan Anda
//       }
//     }
//   }
// ============================================================
export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyCom3McJKGWsAmQSuLBInxqr7akSjYxyLA",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "laporan-div-umum.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "laporan-div-umum",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "laporan-div-umum.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "682496825683",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:682496825683:web:2354c050d7ad6915f829a6",
};
