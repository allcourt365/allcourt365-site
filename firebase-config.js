// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, doc, getDoc, setDoc, updateDoc, increment } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAq4L82RupPk6crE3OsAJQlTX_yfBpDy8c",
  authDomain: "curtidas-allcourt365.firebaseapp.com",
  projectId: "curtidas-allcourt365",
  storageBucket: "curtidas-allcourt365.firebasestorage.app",
  messagingSenderId: "100734321865",
  appId: "1:100734321865:web:56143243dfa781358c3918"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore
const db = getFirestore(app);

export { db, doc, getDoc, setDoc, updateDoc, increment };