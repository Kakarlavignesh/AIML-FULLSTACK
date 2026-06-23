import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDU7LQcYvrVEKv3NMLSBYMD-KAMWsDq5iI",
  authDomain: "resume-analyzer-d8a69.firebaseapp.com",
  projectId: "resume-analyzer-d8a69",
  storageBucket: "resume-analyzer-d8a69.firebasestorage.app",
  messagingSenderId: "898271984017",
  appId: "1:898271984017:web:c56575f41f21e7a1ba8230",
  measurementId: "G-Q8G1V060RV"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export { auth, googleProvider };
