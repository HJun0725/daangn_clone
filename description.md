# AI웹개발2 프로젝트: 당근마켓 클론

## 개요

- 백엔드 중심의 당근마켓 클론 프로젝트. 화면은 당근마켓 웹(daangn.com/kr) 구성을 따른다.
- 당근마켓 기능 중 일부를 골라 구현한다: 중고거래, 중고차, 알바, 채팅, 사용자.

## 기술 스택

| 구분 | 사용 |
|---|---|
| 백엔드 | Node.js, Express 4, Sequelize 6, MySQL 8 |
| 인증 | 카카오 로그인(passport-kakao) + 세션(express-session, MySQL `sessions` 테이블에 저장) |
| 테스트 | mocha, chai, supertest (앱과 같은 `sample` DB 사용) |
| 프론트엔드 | 순수 HTML / CSS / JavaScript (빌드 없음). [DESIGN.md](DESIGN.md)(당근 SEED Design 정리본, 원본: https://seed-design.io/) 기준으로 AI로 제작 |

## 폴더 구성

```
frontend/        프론트엔드 
backend/
  app.js         서버 시작, 세션, 라우터 연결, 오류 처리
  config/        env.js(.env 읽기), config.js(DB), options.js(카테고리·동네 등 선택지)
  models/        Sequelize 모델 (테이블마다 파일 하나)
  passport/      카카오 로그인, 세션 설정
  middlewares/   auth.js(isLoggedIn), errors.js(오류 응답)
  routes/        라우터 (users, buy-sell, used-car, part-time-job, chat)
  test/          API 테스트
  scripts/       DB 확인·생성 스크립트
```

## 실행

```bash
cd backend
cp .env.example .env        # 값 채우기: COOKIE_SECRET, KAKAO_ID
npm install
npm run db:create           # sample DB 생성 (이미 있으면 그대로 둠)
npm start                   # http://localhost:3000  (화면 + /api/v1)
npm test                    # API 테스트 (테스트가 만든 데이터만 지움)
```

| 명령 | 설명 |
|---|---|
| `npm run db:check` | DB 접속·카카오 설정 확인 (비밀값은 출력하지 않음) |
| `npm run db:sync` | 없는 테이블만 만든다 |
| `npm run db:reset` | 모든 테이블을 지우고 다시 만든다 (데이터 삭제) |

## 백엔드

### 공통 규칙

- 모든 API 주소는 `/api/v1` 로 시작한다. 예: `GET /api/v1/buy-sell/{id}`.
- 요청·응답은 JSON. 모델 속성 이름을 snake_case 로 지어서 `res.json(모델)` 이 그대로 snake_case JSON 이 된다.
- 목록 응답: `{ items, total, page, size }`. 쿼리 `page`(기본 1), `size`(기본 20). 정렬은 최신순.
- 작성·수정할 때 받는 값은 `create/update` 의 `fields` 옵션으로 정한다(그 밖의 값은 무시).
- 입력값 검사는 모델의 `allowNull`·`validate` 가 한다.
- 오류 응답: `{ "detail": "메시지" }`.

| 상태 코드 | 뜻 |
|---|---|
| 400 | 입력값 오류 (모델 validate 메시지) |
| 401 | 로그인이 필요함 |
| 403 | 권한 없음 (남의 글 수정·삭제 등) |
| 404 | 없음 |
| 409 | 중복 (같은 공고에 두 번 지원 등, DB unique 제약) |

### 라우터 구성

| 라우터 | 역할 | API 수 |
|---|---|---|
| `/buy-sell` | 중고거래 글 | 8 |
| `/used-car` | 중고차 매물 | 7 |
| `/part-time-job` | 알바 공고 | 9 |
| `/chat` | 채팅방과 메시지 | 7 |
| `/users` | 카카오 로그인, 프로필 | 7 |

권한 칸: 누구나 / 로그인 / 작성자.

### `/buy-sell` (8개)

| 메서드 | 경로 | 권한 | 설명 |
|---|---|---|---|
| GET | `/` | 누구나 | 글 목록. 필터 `category, region, status, author_id, min_price, max_price` |
| GET | `/search?q=` | 누구나 | 제목·설명 검색 |
| GET | `/:id` | 누구나 | 글 상세. 조회수 +1, `like_count`, `liked` 포함 |
| POST | `/` | 로그인 | 글 작성. 동네를 안 보내면 내 동네 |
| PATCH | `/:id` | 작성자 | 글 수정 |
| DELETE | `/:id` | 작성자 | 글 삭제 |
| PATCH | `/:id/status` | 작성자 | 거래 상태 변경: `selling`, `reserved`, `sold` |
| POST | `/:id/like` | 로그인 | 관심 등록·해제 → `{ liked, like_count }` |

### `/used-car` (7개)

| 메서드 | 경로 | 권한 | 설명 |
|---|---|---|---|
| GET | `/` | 누구나 | 매물 목록. 필터 `brand, fuel, region, status, author_id, min_year, max_year, max_mileage, min_price, max_price` |
| GET | `/search?q=` | 누구나 | 제목·설명·제조사 검색 |
| GET | `/:id` | 누구나 | 매물 상세. 조회수 +1 |
| POST | `/` | 로그인 | 매물 등록. 가격은 원 단위 |
| PATCH | `/:id` | 작성자 | 매물 수정 |
| DELETE | `/:id` | 작성자 | 매물 삭제 |
| PATCH | `/:id/status` | 작성자 | 판매 상태 변경: `selling`, `sold` |

### `/part-time-job` (9개)

| 메서드 | 경로 | 권한 | 설명 |
|---|---|---|---|
| GET | `/` | 누구나 | 공고 목록. 필터 `job_category, work_period, pay_type, region, status, author_id` |
| GET | `/search?q=` | 누구나 | 제목·내용·가게 이름 검색 |
| GET | `/:id` | 누구나 | 공고 상세. 조회수 +1, `applicant_count`, `applied` 포함 |
| POST | `/` | 로그인 | 공고 작성 |
| PATCH | `/:id` | 작성자 | 공고 수정 |
| DELETE | `/:id` | 작성자 | 공고 삭제 |
| PATCH | `/:id/status` | 작성자 | 모집 상태 변경: `open`, `closed` |
| POST | `/:id/apply` | 로그인 | 지원 `{ message }`. 같은 공고에 두 번 지원하면 409 |
| GET | `/:id/applicants` | 작성자 | 지원자 목록 |

### `/chat` (7개, 모두 로그인 필요)

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/rooms` | 내 채팅방 목록 (최근 대화순). 구매자·판매자·연결된 글 포함 |
| POST | `/rooms` | 채팅 시작 `{ post_type, post_id }`. 같은 글이면 같은 방 (`findOrCreate`) |
| GET | `/rooms/:id/messages?after=` | 메시지 목록. `after` 를 주면 그 id 뒤 메시지만 |
| POST | `/rooms/:id/messages` | 메시지 보내기 `{ content }` |
| PATCH | `/rooms/:id/read` | 읽음 처리 (마지막으로 읽은 메시지 id 저장) |
| DELETE | `/rooms/:id` | 채팅방 나가기 (방과 메시지 삭제) |
| GET | `/search?q=` | 메시지 내용으로 내 채팅방 검색 |

- `post_type`: `buy-sell`, `used-car`, `part-time-job`.
- 실시간(WebSocket) 없이 프론트가 3초마다 `?after=` 로 새 메시지를 확인한다(폴링).

### `/users` 

| 메서드 | 경로 | 권한 | 설명 |
|---|---|---|---|
| GET | `/kakao` | 누구나 | 카카오 로그인 화면으로 이동 |
| GET | `/kakao/callback` | 누구나 | 카카오 로그인 결과. 동네가 없으면 `/#/users/region`, 있으면 `/#/` 로 이동 |
| POST | `/dev-login` | 누구나 | **개발용**. 닉네임으로 로그인(같은 닉네임 = 같은 계정) |
| POST | `/logout` | 누구나 | 로그아웃 |
| GET | `/me` | 로그인 | 내 정보 |
| PATCH | `/me` | 로그인 | 닉네임·동네 수정 (처음 동네 설정에도 사용) |
| GET | `/:id` | 누구나 | 다른 사용자 프로필 |

- 세션 쿠키 `daangn.sid`: HttpOnly, 브라우저를 닫으면 로그아웃.

### DB 테이블

```mermaid
erDiagram
    users ||--o{ buy_sells : "author_id"
    users ||--o{ used_cars : "author_id"
    users ||--o{ part_time_jobs : "author_id"
    users ||--o{ buy_sell_likes : "user_id"
    buy_sells ||--o{ buy_sell_likes : "buy_sell_id"
    users ||--o{ job_applications : "user_id"
    part_time_jobs ||--o{ job_applications : "part_time_job_id"
    buy_sells |o--o{ chat_rooms : "buy_sell_id"
    used_cars |o--o{ chat_rooms : "used_car_id"
    part_time_jobs |o--o{ chat_rooms : "part_time_job_id"
    users ||--o{ chat_rooms : "buyer_id, seller_id"
    chat_rooms ||--o{ chat_messages : "chat_room_id"
    users ||--o{ chat_messages : "sender_id"
```

| 테이블 | 열 |
|---|---|
| `users` | `id`, `kakao_id`(unique), `nickname`, `profile_image_url`, `region`, `manner_temp`, `created_at`, `updated_at` |
| `buy_sells` | `id`, `author_id`, `title`, `description`, `price`, `category`, `region`, `status`, `view_count`, `created_at`, `updated_at` |
| `buy_sell_likes` | `user_id`, `buy_sell_id` (둘이 기본키), `created_at` |
| `used_cars` | `id`, `author_id`, `title`, `description`, `price`, `brand`, `year`, `mileage`, `fuel`, `region`, `status`, `view_count`, `created_at`, `updated_at` |
| `part_time_jobs` | `id`, `author_id`, `title`, `description`, `pay_type`, `pay`, `work_period`, `work_days`, `work_time`, `job_category`, `company`, `region`, `status`, `view_count`, `created_at`, `updated_at` |
| `job_applications` | `id`, `part_time_job_id`, `user_id`, `message`, `created_at`, `updated_at` ((공고, 사용자) unique) |
| `chat_rooms` | `id`, `buy_sell_id` / `used_car_id` / `part_time_job_id` (하나만 채움), `buyer_id`, `seller_id`, `buyer_last_read_id`, `seller_last_read_id`, `created_at`, `updated_at` |
| `chat_messages` | `id`, `chat_room_id`, `sender_id`, `content`, `created_at` |
| `sessions` | 세션 저장소 (connect-session-sequelize) |

- 글을 지우면 그 글의 관심·지원·채팅방·메시지도 함께 지워진다(`onDelete: 'CASCADE'`).

### 테스트

`npm test` 로 39개. 모든 API 를 한 번씩 호출해 정상 동작과 기본 권한(401·403), 중복(409)을 확인
