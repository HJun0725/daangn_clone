# 프론트엔드

당근마켓 웹(daangn.com/kr)의 화면 구성을 따라 만든 프론트엔드다. 디자인 값은 루트의 [DESIGN.md](../DESIGN.md)(SEED 디자인 토큰)를 그대로 쓴다.

- 순수 HTML / CSS / JavaScript. 빌드 도구와 설치가 필요 없다.
- 백엔드(Express)가 이 폴더를 정적 파일로 함께 서빙한다. API 는 같은 주소의 `/api/v1/...` 이다.
- 운영체제가 다크 모드이면 다크 테마로 보인다.

## 실행

백엔드를 켜면 화면도 같이 열린다. `index.html` 을 파일로 직접 열면 API 를 부를 수 없어 동작하지 않는다.

```bash
cd backend
npm start          # http://localhost:3000
```

로그인:
- **카카오로 시작하기**: 백엔드 `.env` 에 `KAKAO_ID` 가 있고, 카카오 개발자 콘솔에 Redirect URI `http://localhost:3000/api/v1/users/kakao/callback` 이 등록되어 있어야 한다.
- **개발용 로그인**: 로그인 화면 아래에서 닉네임만으로 로그인한다(같은 닉네임 = 같은 계정). 백엔드가 development/test 일 때만 동작한다. 배포할 때는 [js/config.js](js/config.js) 의 `DEV_LOGIN` 을 `false` 로 바꾼다.
- 처음 로그인한 사용자는 동네와 닉네임을 정하는 화면(`#/users/region`)으로 먼저 간다.

## 설정 ([js/config.js](js/config.js))

| 값 | 설명 |
|---|---|
| `API_BASE` | API 주소. 화면과 같은 서버라서 `/api/v1` |
| `PAGE_SIZE` | 목록 한 번에 불러오는 개수 |
| `CHAT_POLL_MS` | 채팅 새 메시지 확인 주기(ms). 실시간 연결 없이 `GET ...messages?after=마지막id` 로 새 메시지만 받는다 |
| `DEV_LOGIN` | 개발용 로그인 표시 여부 |
| `App.options` | 카테고리·동네 등 선택지. 백엔드 `backend/config/options.js` 와 같은 값이어야 한다 |

로그인은 세션 쿠키(`daangn.sid`, HttpOnly)로 유지된다. 프론트는 토큰을 저장하지 않는다. 시작할 때 `GET /users/me` 로 로그인 상태를 확인한다.

## 화면 주소

| 주소 | 화면 | 사용하는 API |
|---|---|---|
| `#/` | 홈 | `GET /buy-sell`, `GET /used-car`, `GET /part-time-job` |
| `#/buy-sell` | 중고거래 목록·검색·필터 | `GET /buy-sell`, `GET /buy-sell/search` |
| `#/buy-sell/:id` | 중고거래 상세 | `GET /buy-sell/{id}`, `POST /buy-sell/{id}/like`, `PATCH /buy-sell/{id}/status`, `DELETE /buy-sell/{id}`, `POST /chat/rooms` |
| `#/buy-sell/new`, `#/buy-sell/:id/edit` | 글쓰기, 수정 | `POST /buy-sell`, `PATCH /buy-sell/{id}` |
| `#/used-car` … | 중고차 (판매중·거래완료 상태 포함) | `/used-car` 7개 |
| `#/part-time-job` … | 알바 (지원하기, 모집 마감, 작성자만 지원자 목록) | `/part-time-job` 9개 |
| `#/chat`, `#/chat/:roomId` | 채팅 (상대가 나간 방은 읽기 전용) | `/chat` 7개 |
| `#/login` | 카카오 로그인, 개발용 로그인 | `GET /users/kakao`, `POST /users/dev-login` |
| `#/users/region` | 처음 설정(동네·닉네임) | `PATCH /users/me` |
| `#/users/me`, `#/users/:id` | 내 프로필(수정·로그아웃), 사용자 프로필 | `GET/PATCH /users/me`, `POST /users/logout`, `GET /users/{id}` |

엔드포인트별 호출 함수는 [js/api.js](js/api.js) 에 있다. 응답 형식은 백엔드 `routes/serializers.js` 가 기준이다.

## 파일 구성

```
index.html
css/tokens.css       SEED 토큰 (색·간격·반경·글자·모션, 다크 모드 포함)
css/components.css   버튼, 칩, 배지, 매너온도, 입력, 스낵바, 다이얼로그 등
css/pages.css        헤더, 목록, 상세, 폼, 채팅 등 화면 레이아웃
js/config.js         설정과 선택지
js/ui.js             HTML 템플릿(자동 이스케이프), 아이콘, 표시 형식, 카드
js/api.js            API 호출, 로그인 상태
js/components.js     헤더·푸터, 목록 화면 틀, 폼 조각
js/app.js            해시 라우터
js/pages/*.js        화면별 코드
```

## 참고

- 로고와 아이콘은 직접 그린 단순한 모양이다. 당근마켓의 실제 로고 파일은 쓰지 않았다.
