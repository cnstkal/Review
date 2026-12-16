import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// Cloudinary: 사진 업로드용 (unsigned upload preset)
export const CLOUDINARY_CLOUD = 'dbljkloal';
export const CLOUDINARY_PRESET = 'Everything';

// Firebase 웹 앱 설정
const firebaseConfig = {
  apiKey: "AIzaSyDt6kg-c0Zqjfna2xuryNhUoS87EZn9dP0",
  authDomain: "fanfic-228b7.firebaseapp.com",
  projectId: "fanfic-228b7",
  storageBucket: "fanfic-228b7.firebasestorage.app",
  messagingSenderId: "261204619222",
  appId: "1:261204619222:web:50f74e12ee4b86c8fafe77"
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
