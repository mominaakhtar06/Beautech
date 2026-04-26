// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
export const firebaseConfig = {
  apiKey: "AIzaSyCbXmtEU4VlfzYCVUhgLsTKOsc2KALMfj8",
  authDomain: "beautech-e4c31.firebaseapp.com",
  projectId: "beautech-e4c31",
  storageBucket: "beautech-e4c31.firebasestorage.app",
  messagingSenderId: "760263935618",
  appId: "1:760263935618:web:350fd3f43144b1d0abd69b",
  measurementId: "G-C6E1TJ9FD8",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
