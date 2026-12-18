// 이 파일만 다르게 해서 두 앱을 만듦 (나머지 코드는 똑같음)
// - 추천템 노트: cnstkal/Review  → CHINA_APP = false
// - 중국 위시리스트: cnstkal/China → CHINA_APP = true (빨강·금색 디자인, 추천/애매/비추 없음, 위안 가격)
export const CHINA_APP = false;
export const APP_TITLE = '추천템 노트';
export const OTHER_APP = { label: '중국', url: 'https://cnstkal.github.io/China/' };

// Firebase 웹 앱 설정
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBV8kbIlv1znrmJaFVfXFhiAluetvJ7MMw",
  authDomain: "review-f425c.firebaseapp.com",
  projectId: "review-f425c",
  storageBucket: "review-f425c.firebasestorage.app",
  messagingSenderId: "833583553710",
  appId: "1:833583553710:web:f1f58242c7a0c0d892613f"
};

// 기본 카테고리 (앱에서 추가·삭제하면 그게 저장돼서 우선함)
export const DEFAULT_CATEGORIES = ['화장품', '식당', '패션', '생활용품', '전자기기', '기타'];
// 화장품일 때 '빠른 선택'으로 보이는 파는 곳
export const QUICK_SHOPS = ['올리브영', '다이소'];
// 위안 → 원 환율 (중국 앱에서만 씀)
export const CNY_RATE = null;
