// Firebase configuration for web
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyD50vHZz-4PhOiJnN8kxQ4XtNBmap-XNzI",
  authDomain: "tunedu-nigeria.firebaseapp.com",
  projectId: "tunedu-nigeria",
  storageBucket: "tunedu-nigeria.appspot.com",
  messagingSenderId: "627458475263",
  appId: "1:627458475263:web:a67cd40791522325e7b8ca",
  measurementId: "G-Y8FE0N8M31"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const analytics = getAnalytics(app);
export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;