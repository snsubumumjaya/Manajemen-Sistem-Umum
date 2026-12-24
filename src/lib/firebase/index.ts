import firebase from "firebase/compat/app";
import "firebase/compat/firestore";
import { firebaseConfig } from "./config";
import { installFirestoreShim } from "./firestore-shim";

// Inisialisasi Firebase (sekali saja) lalu pasang shim `firebase.database()`
// di atas Firestore supaya seluruh logika aplikasi tetap sama seperti aslinya.
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}
installFirestoreShim();

export default firebase;

// Samakan dengan versi asli berbasis CDN: `firebase` tersedia sebagai global
// (berguna untuk konsol/percobaan, dan menjadi jangkar uji otomatis).
if (typeof window !== "undefined") {
  (window as unknown as { firebase: typeof firebase }).firebase = firebase;
}
