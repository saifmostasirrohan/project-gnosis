import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCKxN-tUh3qMrOj_8rimtfBD5Bmt16JqXs",
  authDomain: "project-gnosis-78eee.firebaseapp.com",
  projectId: "project-gnosis-78eee",
  storageBucket: "project-gnosis-78eee.firebasestorage.app",
  messagingSenderId: "595338775291",
  appId: "1:595338775291:web:20ce2ea80fc5e06e927e5e",
  measurementId: "G-8FSDNPJXC4"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication and get a reference to the service
export const auth = getAuth(app);

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app);
