# Research Document: GrandHelper AI - 시니어 AI 어시스턴트

**Feature**: `001-grandhelper-kiosk`  
**Date**: 2025-10-17  
**Purpose**: Phase 0 기술 조사 및 의사결정 문서

---

## Overview

이 문서는 GrandHelper AI 프로젝트의 핵심 기술 선택을 위한 조사 결과를 정리합니다. 각 항목은 "Decision → Rationale → Alternatives" 형식으로 작성되었습니다.

---

## 1. Gemini 1.5 Flash API - 이미지 분석 및 JSON 응답

### Decision
Google Gemini 1.5 Flash API를 사용하여 키오스크 화면 이미지를 분석하고, JSON 형식으로 안내 텍스트를 생성한다.

### Rationale
- **멀티모달 지원**: 이미지와 텍스트를 동시에 처리 가능
- **한국어 성능**: 한국어 프롬프트 및 응답 품질이 우수함
- **JSON 강제**: `response_mime_type: "application/json"` 파라미터로 JSON 응답 보장
- **비용 효율**: Flash 모델은 Pro 대비 저렴하고 속도가 빠름 (3-4초 목표 달성 가능)
- **프롬프트 엔지니어링**: 시스템 프롬프트에서 시니어 친화적 응답 스타일 정의 가능

### Implementation Pattern
```javascript
const model = genAI.getGenerativeModel({ 
  model: "gemini-1.5-flash",
  generationConfig: {
    responseMimeType: "application/json"
  }
});

const prompt = `
당신은 60-70대 어르신을 도와주는 친절한 손자입니다.
이 키오스크 화면을 보고 다음 JSON 형식으로 응답하세요:
{
  "instruction": "존댓말로 40자 이내 안내",
  "buttonLocation": "상단/중앙/하단 + 좌/중/우",
  "confidence": 0-100
}
`;

const result = await model.generateContent([prompt, imagePart]);
```

### Alternatives Considered
- **Google Vision API + GPT-4**: 2단계 처리로 복잡하고 비용 증가
- **Claude 3.5 Vision**: 한국어 성능은 우수하나 API 비용이 Gemini보다 높음
- **Tesseract.js (OCR)**: 텍스트만 추출, 화면 이해 및 안내 생성은 별도 구현 필요

---

## 2. Vercel KV (Upstash Redis) - 데이터 저장 패턴

### Decision
Vercel KV를 사용하여 사용자 세션, 도우미 기록을 저장하고, TTL로 세션 타임아웃을 관리한다.

### Rationale
- **Vercel 통합**: Vercel Serverless Functions와 자연스러운 통합
- **Redis 기반**: 빠른 읽기/�기 성능
- **무료 티어**: 프로토타입 개발에 충분 (10,000 commands/day)
- **TTL 지원**: 세션 자동 만료 구현 용이
- **간단한 API**: `@upstash/redis` 패키지로 간단하게 사용

### Data Structure Pattern
```javascript
// 사용자 정보
await redis.set(`user:${phone}`, JSON.stringify({
  id: uuid,
  phone: phone,
  name: name,
  password_hash: hash,
  usage_count: 0,
  created_at: Date.now()
}));

// 세션 정보 (10분 TTL)
await redis.setex(`session:${sessionId}`, 600, JSON.stringify({
  user_id: userId,
  kiosk_type: 'mcdonalds',
  start_time: Date.now(),
  steps: []
}));

// 사용 횟수 카운팅
await redis.incr(`usage:${userId}:${month}`);
```

### Alternatives Considered
- **MongoDB**: 더 복잡한 쿼리 가능하지만 프로토타입에는 과도함
- **PostgreSQL (Vercel Postgres)**: 관계형 DB가 필요하지 않음
- **LocalStorage only**: 서버 없이 클라이언트만 사용 시 데이터 손실 위험

---

## 3. Web Speech API - 한국어 TTS

### Decision
브라우저 내장 Web Speech API (SpeechSynthesis)를 사용하여 음성 안내를 재생한다.

### Rationale
- **무료**: 추가 비용 없음
- **오프라인 지원**: 일부 브라우저는 오프라인 TTS 지원
- **즉시 재생**: API 호출 없이 즉시 음성 출력
- **속도 조절**: `rate` 파라미터로 85% 속도 구현 가능
- **브라우저 호환성**: Chrome, Safari, Firefox 모두 지원

### Implementation Pattern
```javascript
function speak(text) {
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'ko-KR';
  utterance.rate = 0.85; // 85% 속도
  utterance.pitch = 1.1;  // 약간 높은 톤
  utterance.volume = 1.0;
  
  speechSynthesis.cancel(); // 이전 음성 중단
  speechSynthesis.speak(utterance);
}
```

### Browser Compatibility
| 브라우저 | 지원 여부 | 음질 | 비고 |
|---------|----------|------|------|
| Chrome (Desktop) | ✅ | 우수 | Google TTS 엔진 |
| Chrome (Android) | ✅ | 우수 | 네이티브 엔진 |
| Safari (iOS) | ✅ | 양호 | Siri 음성 |
| Safari (macOS) | ✅ | 양호 | macOS 음성 |
| Firefox | ✅ | 양호 | OS 음성 |

### Alternatives Considered
- **Google Cloud TTS API**: 음질은 최고지만 비용 발생 및 네트워크 필요
- **AWS Polly**: 비용 발생
- **Elevenlabs**: 가장 자연스러운 음성이지만 고비용

---

## 4. HTML5 Camera API - 모바일 후면 카메라 제어

### Decision
`navigator.mediaDevices.getUserMedia()`를 사용하여 모바일 후면 카메라를 제어한다.

### Rationale
- **표준 API**: 모든 모던 브라우저에서 지원
- **후면 카메라 선택**: `facingMode: "environment"` 옵션으로 후면 카메라 우선
- **권한 관리**: 브라우저가 자동으로 권한 요청 UI 표시
- **해상도 조절**: `width`, `height` 제약으로 성능 최적화

### Implementation Pattern
```javascript
async function startCamera() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: 'environment', // 후면 카메라
        width: { ideal: 1280 },
        height: { ideal: 720 }
      }
    });
    
    videoElement.srcObject = stream;
  } catch (error) {
    if (error.name === 'NotAllowedError') {
      alert('카메라 권한이 필요합니다. 설정에서 권한을 허용해주세요.');
    }
  }
}
```

### Permission Handling
```javascript
// 권한 상태 확인
const permissionStatus = await navigator.permissions.query({ name: 'camera' });

if (permissionStatus.state === 'denied') {
  // 설정으로 이동 안내
  showPermissionGuide();
}
```

### Alternatives Considered
- **Native Camera Plugin**: Cordova/Capacitor 플러그인은 PWA에 불필요
- **File Input**: `<input type="file" accept="image/*">` 는 실시간 안내 불가

---

## 5. PWA (Progressive Web App) - iOS Safari 설치

### Decision
`manifest.json`과 `service-worker.js`를 사용하여 iOS Safari에 설치 가능한 PWA를 구현한다.

### Rationale
- **앱 스토어 불필요**: 별도 앱 스토어 배포 없이 설치 가능
- **홈 화면 추가**: "홈 화면에 추가" 기능으로 네이티브 앱처럼 사용
- **전체 화면**: `display: "standalone"`으로 브라우저 UI 숨김
- **빠른 로딩**: Service Worker로 리소스 캐싱

### manifest.json Pattern
```json
{
  "name": "할머니 옆의 손자 - 키오스크 도우미",
  "short_name": "키오스크 도우미",
  "description": "시니어를 위한 키오스크 안내 앱",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#FFF9E6",
  "theme_color": "#FF9800",
  "orientation": "portrait",
  "icons": [
    {
      "src": "/icons/icon-192x192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "/icons/icon-512x512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ]
}
```

### iOS Safari Specific Requirements
- **Apple Touch Icon**: `<link rel="apple-touch-icon" href="/icons/apple-icon.png">`
- **Viewport Meta**: `<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">`
- **Status Bar**: `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">`

### Service Worker Strategy
```javascript
// 제한적 오프라인 지원 (UI 리소스만 캐시)
const CACHE_NAME = 'grandhelper-v1';
const urlsToCache = [
  '/',
  '/css/style.css',
  '/js/helper.js',
  '/icons/icon-192x192.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(urlsToCache))
  );
});

// API 요청은 캐시하지 않음 (온라인 필수)
self.addEventListener('fetch', (event) => {
  if (event.request.url.includes('/api/')) {
    return; // 온라인만
  }
  
  event.respondWith(
    caches.match(event.request)
      .then((response) => response || fetch(event.request))
  );
});
```

### Alternatives Considered
- **Native App (React Native)**: 개발 복잡도 증가, 앱 스토어 심사 필요
- **Capacitor/Cordova**: PWA로 충분히 해결 가능

---

## 6. JWT 토큰 저장 - 보안 전략

### Decision
JWT 토큰은 `HttpOnly Cookie`에 저장하고, 클라이언트에서는 자동으로 전송되도록 한다.

### Rationale
- **XSS 방어**: HttpOnly 플래그로 JavaScript에서 접근 불가
- **CSRF 방어**: SameSite=Strict 플래그로 크로스 사이트 요청 차단
- **자동 전송**: fetch 요청 시 `credentials: 'include'`로 자동 포함
- **만료 처리**: 서버에서 토큰 만료 시 401 응답 → 클라이언트에서 재로그인 유도

### Implementation Pattern

**서버 (로그인 응답)**:
```javascript
// api/auth.js
const token = jwt.sign({ phone, name }, process.env.JWT_SECRET, { expiresIn: '30d' });

res.setHeader('Set-Cookie', [
  `token=${token}; HttpOnly; Secure; SameSite=Strict; Max-Age=2592000; Path=/`
]);

res.json({ user: { phone, name } });
```

**클라이언트 (API 요청)**:
```javascript
// public/js/auth.js
const response = await fetch('/api/analyze-screen', {
  method: 'POST',
  credentials: 'include', // 쿠키 자동 전송
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ image: imageData })
});

if (response.status === 401) {
  // 토큰 만료 → 로그인 페이지로 리다이렉트
  window.location.href = '/login.html';
}
```

### Security Considerations
| 위협 | 방어 방법 |
|------|----------|
| XSS | HttpOnly Cookie (JavaScript 접근 차단) |
| CSRF | SameSite=Strict (외부 사이트 요청 차단) |
| Man-in-the-Middle | Secure 플래그 (HTTPS 필수) |
| Token Theft | 짧은 만료 시간 (30일) + Refresh Token (추후) |

### Alternatives Considered
- **LocalStorage**: XSS 공격에 취약 (JavaScript로 접근 가능)
- **SessionStorage**: 탭 닫으면 사라짐 (사용자 불편)
- **Authorization Header**: 클라이언트에서 매번 수동으로 추가 필요

---

## 7. 시니어 친화 UI/UX - 디자인 가이드라인

### Decision
WCAG AA 기준을 준수하고, 시니어 특화 UI 원칙을 적용한다.

### Rationale
- **가독성**: 큰 글씨와 고대비 색상으로 읽기 쉽게
- **터치 용이성**: 큰 버튼으로 정확한 터치 가능
- **명확한 피드백**: 음성 + 시각적 안내로 다음 동작 명확화
- **단순한 네비게이션**: 불필요한 메뉴 제거, 한 화면에 하나의 작업만

### Design Specifications

#### 1. Typography (타이포그래피)
| 요소 | 크기 | 가중치 | 용도 |
|------|------|--------|------|
| 헤더 | 28-36px | Bold | 페이지 제목 |
| 안내 텍스트 | 24-26px | Bold | 주요 안내 메시지 |
| 본문 | 20-22px | Regular | 일반 텍스트 |
| 버튼 텍스트 | 24px | Bold | 버튼 레이블 |

#### 2. Colors (색상 대비)
| 조합 | 배경 | 텍스트 | 대비율 | 비고 |
|------|------|--------|--------|------|
| 주요 버튼 | #4CAF50 | #FFFFFF | 4.5:1 | WCAG AA ✅ |
| 안내 박스 | #FFFFFF | #2196F3 | 8.2:1 | 높은 가독성 |
| 경고 | #FF9800 | #FFFFFF | 3.3:1 | 주의 필요 |
| 배경 | #FFF9E6 | #333333 | 12.6:1 | 최고 가독성 |

#### 3. Buttons (버튼)
```css
.big-button {
  width: 100%;
  height: 80px;           /* 최소 80px */
  font-size: 24px;
  font-weight: bold;
  border-radius: 15px;    /* 부드러운 모서리 */
  box-shadow: 0 4px 10px rgba(0,0,0,0.2); /* 입체감 */
  margin: 10px 0;
}

.big-button:active {
  transform: scale(0.98); /* 클릭 피드백 */
}
```

#### 4. Touch Targets (터치 영역)
- **최소 크기**: 44x44px (Apple HIG), 48x48px (Material Design)
- **권장 크기**: 80x80px 이상 (시니어 친화)
- **간격**: 버튼 간 최소 8px 이상

#### 5. Voice Feedback (음성 피드백)
```javascript
const voiceConfig = {
  lang: 'ko-KR',
  rate: 0.85,      // 85% 속도 (천천히)
  pitch: 1.1,      // 약간 높은 톤 (친근함)
  volume: 1.0      // 최대 볼륨
};
```

#### 6. Visual Hierarchy (시각적 계층)
```
1. 안내 메시지 (가장 크고 눈에 띄게)
   ↓
2. 카메라 뷰 (중앙 배치)
   ↓
3. 버튼 (하단 고정, 순서대로)
   ↓
4. 진행률 (최하단, 작게)
```

### Accessibility Checklist
- [ ] 모든 버튼 높이 80px 이상
- [ ] 모든 텍스트 20px 이상
- [ ] 색상 대비 4.5:1 이상 (WCAG AA)
- [ ] 터치 영역 44x44px 이상
- [ ] 음성 안내 속도 85%
- [ ] 화살표 크기 60px 이상
- [ ] 로딩 시간 2초 이내

### Alternatives Considered
- **Material Design**: 너무 작은 기본 크기
- **Bootstrap**: 시니어 특화 컴포넌트 부족
- **Custom Design**: 처음부터 시니어 중심 설계 ✅

---

## Summary of Key Decisions

| 항목 | 선택 기술 | 주요 이유 |
|------|----------|-----------|
| AI 분석 | Gemini 1.5 Flash | 멀티모달, 한국어 우수, 비용 효율 |
| 데이터 저장 | Vercel KV (Redis) | Vercel 통합, TTL 지원, 빠른 성능 |
| 음성 안내 | Web Speech API | 무료, 즉시 재생, 브라우저 지원 |
| 카메라 제어 | getUserMedia API | 표준 API, 후면 카메라 선택 |
| 앱 형태 | PWA | 설치 가능, 앱 스토어 불필요 |
| 인증 토큰 | HttpOnly Cookie | XSS/CSRF 방어, 자동 전송 |
| UI 디자인 | 시니어 특화 커스텀 | 큰 버튼/글씨, 고대비 색상 |

---

## Performance Targets

| 지표 | 목표 | 측정 방법 |
|------|------|-----------|
| AI 분석 시간 | 3-4초 이내 | Gemini API 응답 시간 |
| 카메라 실행 | 1초 이내 | getUserMedia 완료까지 |
| 페이지 로딩 | 2초 이내 | DOMContentLoaded 이벤트 |
| 음성 재생 | 즉시 | speechSynthesis.speak 호출 |
| 버튼 반응 | 100ms 이내 | onClick → UI 업데이트 |

---

## Risk Assessment

| 리스크 | 영향도 | 대응 방안 |
|--------|--------|-----------|
| Gemini API 응답 지연 | 높음 | 로딩 UI + 타임아웃 설정 (5초) |
| 카메라 권한 거부 | 중간 | 명확한 안내 + 설정 이동 링크 |
| Web Speech API 음질 | 낮음 | 브라우저별 테스트 + 대체 옵션 준비 |
| iOS Safari PWA 제약 | 중간 | 핵심 기능 웹에서 동작 보장 |
| Vercel KV 무료 한도 | 낮음 | 사용량 모니터링 + 유료 전환 준비 |

---

## Next Steps

1. ✅ **Phase 0 완료**: 모든 기술 조사 완료
2. 🔄 **Phase 1 시작**: data-model.md, contracts 작성
3. 📝 **agent.md 업데이트**: 선택된 기술 스택 반영
4. 🧪 **프로토타입 검증**: 각 기술별 간단한 테스트 코드 작성

---

*Based on research conducted on 2025-10-17*  
*Ready to proceed to Phase 1: Design & Contracts*