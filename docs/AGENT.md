# GrandHelper AI Development Guidelines

AI 어시스턴트용 프로젝트 컨텍스트 파일. Last updated: 2025-10-17

---

## Active Technologies

- **Backend**: Node.js 18+, Express.js, Vercel Serverless Functions
- **AI**: Google Gemini 1.5 Flash API (이미지 분석 + 안내 생성)
- **Frontend**: Vanilla JavaScript (ES2022), HTML5, CSS3
- **Storage**: Vercel KV (Upstash Redis) - 사용자 세션, 도우미 기록
- **Auth**: JWT (HttpOnly Cookie), bcrypt, Passport.js
- **Testing**: 로컬 수동 테스트 (브라우저 + Postman/Thunder Client)
- **Deployment**: Vercel (웹앱 + PWA)
- **APIs**: HTML5 Camera API (getUserMedia), Web Speech API (TTS)

---

## Project Structuregrandhelper-ai/
├── api/                          # Vercel Serverless Functions
│   ├── auth.js                   # JWT 인증 (회원가입/로그인)
│   ├── analyze-screen.js         # Gemini API 화면 분석
│   ├── session.js                # 세션 관리 (Vercel KV)
│   └── _middleware.js            # JWT 검증 미들웨어
├── public/                       # Frontend
│   ├── index.html                # 랜딩 페이지
│   ├── login.html                # 로그인
│   ├── helper.html               # 도우미 메인
│   ├── manifest.json             # PWA 설정
│   ├── service-worker.js         # 리소스 캐싱
│   ├── css/
│   │   └── style.css             # 시니어 친화 스타일
│   └── js/
│       ├── auth.js               # 인증 로직
│       ├── camera.js             # 카메라 제어
│       ├── voice.js              # 음성 안내
│       └── helper.js             # 메인 로직
├── specs/                        # 문서
│   └── 001-grandhelper-kiosk/
│       ├── spec.md
│       ├── plan.md
│       ├── research.md
│       ├── tasks.md
│       └── contracts/
└── package.json

---

## API Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/signup` | 회원가입 (전화번호 + 비밀번호) | No |
| POST | `/api/auth/login` | 로그인 (JWT 쿠키 반환) | No |
| POST | `/api/analyze-screen` | 화면 분석 (Gemini API 호출) | Yes |
| GET | `/api/session/history` | 사용자 세션 기록 조회 | Yes |
| POST | `/api/session/new` | 새 세션 시작 | Yes |

---

## Core Features

### 1. 키오스크 화면 분석 (Gemini 1.5 Flash)
- **Input**: Base64 이미지 (JPEG, 1280x720)
- **Process**: Gemini API에 이미지 + 프롬프트 전송
- **Output**: JSON 형식 안내
```json{
"instruction": "햄버거 메뉴를 눌러주세요",
"buttonLocation": "중앙",
"confidence": 95
}
```
- **Performance**: 3-4초 이내 응답

### 2. 음성 안내 (Web Speech API)
- **API**: `SpeechSynthesisUtterance`
- **언어**: 한국어 (ko-KR)
- **속도**: 0.85 (85% 속도)
- **음높이**: 1.1 (약간 높은 톤)
- **브라우저 지원**: Chrome, Safari, Firefox

### 3. 카메라 제어 (HTML5 getUserMedia)
- **후면 카메라**: `facingMode: "environment"`
- **해상도**: 1280x720 (ideal)
- **권한 처리**: 거부 시 설정 안내

### 4. 세션 관리 (Vercel KV)
- **TTL**: 600초 (10분 자동 만료)
- **구조**: `session:{sessionId}` → Session 객체
- **사용 제한**: 월 30회 (무료 사용자)

---

## Code Style

### JavaScript (ES2022)
- **모듈**: ES6 modules (`import`/`export`)
- **비동기**: `async`/`await` 패턴 (Promise 체이닝 지양)
- **에러 처리**: `try-catch` 블록 필수
- **네이밍**:
  - 함수/변수: `camelCase`
  - 상수: `UPPER_SNAKE_CASE`
  - 클래스: `PascalCase` (사용 최소화)

### Example: API Handler
```javascript// api/analyze-screen.js
import { GoogleGenerativeAI } from '@google/generative-ai';const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);export default async function handler(req, res) {
if (req.method !== 'POST') {
return res.status(405).json({ error: 'Method not allowed' });
}try {
const { image } = req.body;const model = genAI.getGenerativeModel({ 
  model: "gemini-1.5-flash",
  generationConfig: { responseMimeType: "application/json" }
});const prompt = `시니어 친화적 안내를 JSON으로 생성하세요...`;
const result = await model.generateContent([prompt, imagePart]);res.status(200).json(JSON.parse(result.response.text()));} catch (error) {
console.error('Gemini API Error:', error);
res.status(500).json({ error: 'Failed to analyze screen' });
}
}
```
### CSS (시니어 친화 원칙)
- **버튼 크기**: 최소 80px 높이
- **텍스트 크기**: 최소 20px
- **색상 대비**: WCAG AA 기준 (4.5:1)
- **터치 영역**: 최소 44x44px
```css/* 시니어 친화 버튼 /
.big-button {
width: 100%;
height: 80px;           / 큰 터치 영역 /
font-size: 24px;        / 큰 글씨 */
font-weight: bold;
background: linear-gradient(135deg, #4CAF50, #45A049);
color: white;
border: none;
border-radius: 15px;
box-shadow: 0 4px 10px rgba(0,0,0,0.2);
margin: 10px 0;
cursor: pointer;
}.big-button:active {
transform: scale(0.98); /* 클릭 피드백 */
}
```
---

## Performance Requirements

| 지표 | 목표 | 측정 방법 |
|------|------|-----------|
| AI 화면 분석 | 3-4초 이내 | Gemini API 응답 시간 |
| 카메라 실행 | 1초 이내 | getUserMedia 완료까지 |
| 페이지 로딩 | 2초 이내 | DOMContentLoaded 이벤트 |
| 음성 재생 | 즉시 | speechSynthesis.speak 호출 |
| 버튼 반응 | 100ms 이내 | onClick → UI 업데이트 |

---

## Local Testing Strategy

### 개발 중 수동 테스트 체크리스트

#### Backend API 테스트 (Postman/Thunder Client)□ POST /api/auth/signup

정상 회원가입 (201)
중복 전화번호 (400)
□ POST /api/auth/login

정상 로그인 (200, JWT 쿠키 확인)
잘못된 비밀번호 (401)
□ POST /api/analyze-screen

정상 분석 (200, JSON 응답)
인증 없이 요청 (401)
잘못된 이미지 (400)
□ GET /api/session/history

세션 목록 조회 (200)
인증 없이 요청 (401)
□ POST /api/session/new

세션 생성 (201)
월 30회 초과 시 (429)


#### Frontend 테스트 (브라우저)

□ 랜딩 페이지 (index.html)

레이아웃 정상 표시
"지금 시작하기" 버튼 → /login.html 이동
□ 로그인 페이지 (login.html)

큰 버튼/글씨 확인 (80px, 20px+)
로그인 성공 → /helper.html 이동
로그인 실패 → 에러 메시지
□ 도우미 페이지 (helper.html)

카메라 실행 (후면 카메라 확인)
화면 촬영 → AI 분석 → 음성 안내
화살표 오버레이 표시
다음 단계 진행
진행률 업데이트
주문 완료 메시지


#### 모바일 테스트 (실제 기기)□ iOS Safari

PWA 설치 가능 여부
카메라 권한 요청
음성 안내 재생
터치 영역 크기 확인
□ Android Chrome

PWA 설치 가능 여부
후면 카메라 전환
음성 품질 확인


#### Performance 체크□ AI 응답 시간

Chrome DevTools Network 탭에서 확인
3-4초 이내 목표
□ 페이지 로딩

Lighthouse 실행
Performance Score 70+ 목표


---

## Security Guidelines

### JWT Token Management
- **저장 위치**: HttpOnly Cookie (XSS 방어)
- **속성**: `Secure; SameSite=Strict` (CSRF 방어)
- **만료**: 30일
- **검증**: 모든 인증 API에서 미들웨어로 검증
```javascript// api/_middleware.js
import jwt from 'jsonwebtoken';export function verifyToken(req, res, next) {
const token = req.cookies.token;if (!token) {
return res.status(401).json({ error: 'Unauthorized' });
}try {
const decoded = jwt.verify(token, process.env.JWT_SECRET);
req.user = decoded;
next();
} catch (error) {
return res.status(401).json({ error: 'Invalid token' });
}
}
```
### Password Hashing
- **알고리즘**: bcrypt
- **Salt rounds**: 10
```javascriptimport bcrypt from 'bcrypt';const hashedPassword = await bcrypt.hash(password, 10);
const isValid = await bcrypt.compare(password, user.password_hash);
```
---

## Environment Variables
```envGemini API
GEMINI_API_KEY=your_gemini_api_key_hereJWT Secret
JWT_SECRET=your_secret_key_hereVercel KV (Upstash Redis)
KV_REST_API_URL=https://your-kv-url.upstash.io
KV_REST_API_TOKEN=your_kv_token_hereGoogle OAuth (Optional)
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
```
---

## Common Patterns

### 1. Camera Control
```javascript// public/js/camera.js
async function startCamera() {
try {
const stream = await navigator.mediaDevices.getUserMedia({
video: {
facingMode: 'environment',
width: { ideal: 1280 },
height: { ideal: 720 }
}
});document.getElementById('camera').srcObject = stream;
} catch (error) {
if (error.name === 'NotAllowedError') {
alert('카메라 권한을 허용해주세요');
}
}
}
```
### 2. Voice Guide
```javascript// public/js/voice.js
function speak(text) {
const utterance = new SpeechSynthesisUtterance(text);
utterance.lang = 'ko-KR';
utterance.rate = 0.85;
utterance.pitch = 1.1;
utterance.volume = 1.0;speechSynthesis.cancel();
speechSynthesis.speak(utterance);
}
```

### 3. Vercel KV Usage
```javascript// api/session.js
import { Redis } from '@upstash/redis';const redis = new Redis({
url: process.env.KV_REST_API_URL,
token: process.env.KV_REST_API_TOKEN,
});// 세션 저장 (10분 TTL)
await redis.setex(session:${sessionId}, 600, JSON.stringify(sessionData));// 세션 조회
const sessionData = await redis.get(session:${sessionId});
```
---

## UI/UX Principles (시니어 친화)

### 디자인 원칙
1. **큰 버튼**: 80px 이상 높이
2. **큰 글씨**: 20px 이상 크기
3. **고대비**: WCAG AA 기준 (4.5:1)
4. **단순함**: 한 화면에 하나의 작업만
5. **음성 피드백**: 모든 중요 동작에 음성 안내

### 색상 팔레트
| 용도 | 배경 | 텍스트 | 대비율 |
|------|------|--------|--------|
| 주요 버튼 | #4CAF50 | #FFFFFF | 4.5:1 ✅ |
| 안내 박스 | #FFFFFF | #2196F3 | 8.2:1 ✅ |
| 경고 | #FF9800 | #FFFFFF | 3.3:1 ⚠️ |
| 배경 | #FFF9E6 | #333333 | 12.6:1 ✅ |
---

## Deployment (Vercel)

### 로컬 개발
```bash로컬 서버 실행 (http://localhost:3000)
vercel devAPI 테스트
http://localhost:3000/api/auth/login

### 배포
```bash프로덕션 배포
vercel --prod

### vercel.json 설정
```json{
"rewrites": [
{ "source": "/api/(.)", "destination": "/api/$1" }
],
"headers": [
{
"source": "/api/(.)",
"headers": [
{ "key": "Access-Control-Allow-Origin", "value": "*" },
{ "key": "Access-Control-Allow-Methods", "value": "GET,POST,OPTIONS" },
{ "key": "Access-Control-Allow-Headers", "value": "Content-Type, Authorization" }
]
}
]
}
```
---

## Recent Changes

**v1.0.0** (2025-10-17):
- 프로젝트 초기 설정 완료
- Gemini 1.5 Flash API 연동
- 시니어 친화 UI/UX 디자인 적용
- PWA 설정 (iOS Safari 지원)
- 로컬 수동 테스트 방식 채택

---

## Development Principles

1. **프로토타입 중심**: 빠른 개발과 검증에 집중
2. **시니어 중심**: 모든 UI/UX 결정은 60-70대 기준
3. **성능 우선**: AI 응답 3-4초, 카메라 1초 목표
4. **보안 강화**: JWT HttpOnly Cookie, bcrypt 해싱
5. **간단한 구조**: Repository 패턴 없이 직접 DB 접근
6. **로컬 검증**: 개발 중간중간 브라우저와 Postman으로 수동 테스트

---

<!-- MANUAL ADDITIONS START -->
<!-- 수동으로 추가한 프로젝트별 특수 요구사항이나 제약사항을 여기에 기록 -->

## 프로토타입 제약사항
- **지원 키오스크**: 맥도날드, 카페 2종만
- **무료 제한**: 월 30회 사용
- **오프라인**: 미지원 (온라인 필수)
- **학습 데이터**: 촬영 이미지 암호화 저장 가능
- **테스팅**: 자동화 테스트 없이 로컬 수동 테스트만

## 향후 확장 계획
- 병원, 은행 키오스크 추가
- 음성 명령 입력 지원
- 가족 연동 기능 (자녀가 부모 사용 내역 확인)
- 다국어 지원 (영어, 중국어)
- 자동화 테스트 도입 (성숙 단계)

<!-- MANUAL ADDITIONS END -->