import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { FIREBASE_CONFIG } from "./app.js";

// Cloudinary: 사진 업로드용 (unsigned upload preset)
export const CLOUDINARY_CLOUD = 'dbljkloal';
export const CLOUDINARY_PRESET = 'Everything';

// Firebase 웹 앱 설정은 앱마다 다름 → src/app.js

export const app = initializeApp(FIREBASE_CONFIG);

// 오프라인 저장(persistentLocalCache)은 브라우저 localStorage 용량을 쓰는데,
// cnstkal.github.io 아래 앱들이 같은 저장소를 나눠 써서 가득 차면 목록이 통째로 0개로 보임.
// → 저장소를 안 쓰는 메모리 캐시로 동작 (데이터는 항상 서버 Firestore에서 불러옴)
export const db = getFirestore(app);
