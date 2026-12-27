# 추천템 노트

릴스, 유튜브 등에서 본 추천템·비추템을 모아 정리하는 웹앱입니다.

- 👍 추천 / 👎 비추 구분
- 장점·단점 (한 줄에 하나씩)
- 파는 곳 여러 개 + 가격 + 구매 링크 (최저가 자동 표시)
- 사진 여러 장 (Cloudinary 업로드, 대표 사진 지정)
- 카테고리 (기본: 화장품, 음식, 패션, 생활용품, 전자기기, 기타 / 추가·삭제 가능)
- 추천한 사람/채널, 출처 링크, 메모
- 검색, 가격순/이름순 정렬
- **맞춤 추천**: 설문(종류·중요한 것·싫은 것·예산)에 답하면, 저장한 템의 장단점 글을 읽고 맞는 템 5개까지 골라 줘요 (비추템 제외)
- **중국 버튼**: 따로 된 [중국 위시리스트](https://cnstkal.github.io/China/) 앱으로 이동해요. 중국 템은 그 앱에만 나와요. (같은 코드, `src/app.js`만 다름)

폰트는 Pretendard(자간 -20 = -0.02em)를 npm 패키지로 직접 포함하고, 아이콘은 모두 SVG 벡터로 그려요.

데이터는 Firestore의 `items` 컬렉션과 `meta/categories` 문서에 저장됩니다.

## 처음 한 번 설정

### 1. Firestore 만들기
Firebase 콘솔 → 프로젝트 `review-f425c` → **Firestore Database** → 데이터베이스 만들기.

### 2. 보안 규칙 넣기
Firestore → **규칙** 탭에 `firestore.rules` 내용을 붙여넣고 **게시**.

> 지금 규칙은 로그인 없이 누구나 읽고 쓸 수 있습니다. 혼자 쓰는 앱이라면
> 주소를 공유하지 말고, 나중에 로그인 기능을 붙이는 것을 권장합니다.

### 3. Cloudinary 업로드 프리셋 확인
Cloudinary → Settings → **Upload** → Upload presets 에서 `Everything` 프리셋의
Signing mode가 **Unsigned** 인지 확인하세요. Signed면 사진 업로드가 실패합니다.

## 실행

```bash
npm install
npm run dev
```

터미널에 나오는 주소를 브라우저로 엽니다. 같은 와이파이의 휴대폰에서는 `Network:` 주소로 접속하면 됩니다.

## 배포 (Firebase Hosting)

```bash
npm install -g firebase-tools
firebase login
npm run build
firebase deploy
```

배포하면 `https://review-f425c.web.app` 주소로 휴대폰에서 바로 쓸 수 있습니다.
