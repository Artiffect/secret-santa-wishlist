# 🎁 Secret Santa Wishlist

트리 아래 선물 상자 3개를 열어 보는 시크릿 산타 위시리스트 페이지. React + Vite + Motion.

## 로컬 실행

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # dist/ 에 정적 파일 생성
npm run preview    # 빌드 결과 미리보기
```

## 고칠 곳

| 바꾸고 싶은 것 | 파일 |
| --- | --- |
| 문구 (언어별) | `src/i18n/en.json`, `es.json`, `ko.json` |
| 구매 링크·매장 이름, 예시 사진, 세일가, 상자 색·무늬·크기 | `src/data/wishlist.js` |
| 예시 사진 파일 | `src/assets/sample-*.jpg` |
| 화면별 배치 (휴대폰·태블릿·컴퓨터·가로 모드) | `src/App.css` 아래쪽 미디어 쿼리 |

세일이 끝나면 `wishlist.js`에서 그 사진의 `sale: { … }`를 지운다 (카드의 세일 표시와 "가격이 오르면 빼 주세요" 안내가 함께 사라진다).

아이템을 추가하려면 `wishlist.js`에 항목을 넣고, 같은 `id`로 세 언어 파일의 `items`에 이름·`facts`·`links` 문구를 넣는다.

## 배포 (Vercel)

```bash
vercel login          # 처음 한 번
vercel                # 미리보기 배포: 질문은 기본값(Enter)으로 넘기면 Vite를 자동 인식
vercel --prod         # 정식 배포 → https://<프로젝트명>.vercel.app
```

- 링크를 보기 좋게 하려면 Vercel 대시보드 → 프로젝트 → Settings → Domains에서 `<원하는이름>.vercel.app`으로 바꿀 수 있다.
- 수정 후 다시 `vercel --prod`를 실행하면 같은 링크가 갱신된다.
- CLI 없이 하려면: GitHub 저장소에 올리고 vercel.com에서 Import → 이후 push할 때마다 자동 배포.
