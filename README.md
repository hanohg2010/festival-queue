# Nowa by Ctrl+C

축제 부스 줄서기 앱이에요. QR 찍고 이름만 적으면 줄은 Nowa가 서고, 차례가 되면 폰이 알려 줘요.
made by **Ctrl+C** in JHHS

- 방문자 앱: https://hanohg2010.github.io/festival-queue/visitor.html
- 시작 페이지(운영진용 링크 모음): https://hanohg2010.github.io/festival-queue/

## 파일

| 파일 | 누가 쓰나 | 하는 일 |
|---|---|---|
| visitor.html | 방문자 (폰) | 대기현황(목록·지도), 줄서기, 내 번호표, 호출 알림, 후기, Nowa AI |
| booth.html | 부스 운영자 / 총괄 | 호출, 입장 완료, 현장 접수, 접수 중지, 부스·행사 설정, QR, 설명서 |
| board.html | TV·모니터 | 전체 부스 대기 시간 크게 보기 + 줄서기 QR |
| poster.html | 운영진 | 부스별 A4 QR 포스터 인쇄 |
| home.html | 누구나 | 앱 소개 페이지 (영상, 기능, Nowa AI, 만든 사람들) |
| index.html | 운영진 | 화면들로 가는 링크 모음 |
| config.js | 설정 | Firebase 값, 총괄 PIN (깃허브에 있는 파일을 그대로 두세요) |
| shared.js, shared.css | 공통 | 모든 화면이 함께 쓰는 코드와 스타일 |
| nowa-mini-worker.js | Nowa AI | 폰 안에서 AI 모델(Halo·Aurora·Zenith)을 돌려요 |
| version.json | 업데이트 | 앱이 새 버전을 스스로 찾을 때 봐요 |
| database.rules.json | Firebase | 데이터베이스 규칙 (Firebase 콘솔 → 규칙 탭에 붙여 넣기) |
| tossface-nowa.woff2, tossface.css | 글꼴 | 앱에서 쓰는 이모지만 잘라 낸 토스페이스 |
| nowa-ad.mp4, nowa-reels.mp4 (+ .jpg) | 홍보 | 소개 영상 (가로·세로)과 표지 |
| icon*.svg, app-icon-*.png, manifest*.webmanifest | 아이콘 | 홈 화면 아이콘과 앱 이름 |

## 업데이트하는 법

1. 받은 zip을 풀고, 안의 파일을 **전부** 깃허브 저장소에 올려요. (config.js는 zip에 없으니 저장소의 것이 그대로 남아요.)
2. 몇 분 뒤 앱을 열면 스스로 새 버전을 찾아 바뀌어요. 바로 보고 싶으면 앱을 완전히 껐다 켜요.

## 규칙

- 운영 규칙: 호출되고 5분 안에 오지 않거나 미루지 않으면 자동으로 취소돼요. 한 사람이 동시에 3곳까지 줄 설 수 있어요.
- Nowa AI 모델은 고칠 때마다 버전을 올려요. (앱의 AI 모델 화면에 "새로워진 점"이 나와요)
- 실제 이름 대신 예시 이름은 "김노와"를 써요.

## 처음 설정 (한 번만)

1. https://console.firebase.google.com 에서 프로젝트를 만들고 Realtime Database를 켜요. (위치: 싱가포르 추천)
2. 웹 앱을 등록하고 나온 `firebaseConfig` 값을 config.js의 `firebase: { ... }`에 넣어요.
3. Realtime Database → 규칙 탭에 database.rules.json 내용을 붙여 넣고 게시해요.
4. config.js의 `masterPin`을 꼭 바꿔요.
5. 400명 넘게 쓰는 행사라면 Firebase를 Blaze 요금제로 바꿔요. (무료 요금제는 동시 접속 100명까지예요)

데모 모드: config.js의 `firebase`가 `null`이면 이 브라우저 안에서만 도는 연습용 데이터로 열려요. 데모 PIN은 부스 `1111`, 총괄 `0000`이에요.
