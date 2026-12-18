import { initializeApp } from "firebase/app";
import {
  getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
} from "firebase/firestore";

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

// 기기에 데이터를 저장해 두어 다시 열 때 빠르고, 인터넷이 끊겨도 목록을 볼 수 있게 함.
// (사파리 개인정보 보호 모드처럼 저장소를 못 쓰면 일반 모드로 동작)
function makeDb() {
  try {
    return initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    });
  } catch (err) {
    console.warn('오프라인 저장을 켜지 못해 일반 모드로 동작합니다.', err);
    return getFirestore(app);
  }
}
export const db = makeDb();
