import { initializeApp } from "firebase/app";
import {
  getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
} from "firebase/firestore";
import { FIREBASE_CONFIG } from "./app.js";

// Cloudinary: 사진 업로드용 (unsigned upload preset)
export const CLOUDINARY_CLOUD = 'dbljkloal';
export const CLOUDINARY_PRESET = 'Everything';

// Firebase 웹 앱 설정은 앱마다 다름 → src/app.js

export const app = initializeApp(FIREBASE_CONFIG);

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
