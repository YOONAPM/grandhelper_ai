# Tasks: GrandHelper AI - 시니어 AI 어시스턴트

**Feature**: `001-grandhelper-kiosk`  
**Date**: 2025-10-17  
**Input**: Design documents from `/specs/001-grandhelper-kiosk/`
**Prerequisites**: plan.md, research.md, data-model.md, contracts/

---

## Execution Flow (main)
```
1. Load plan.md from feature directory
   → If not found: ERROR "No implementation plan found"
   → Extract: tech stack, libraries, structure
2. Load optional design documents:
   → data-model.md: Extract entities → model tasks
   → contracts/: Each file → API scenario task
   → research.md: Extract decisions → setup tasks
3. Generate tasks by category:
   → Setup: project init, dependencies, linting
   → API Design: contract scenarios, documentation
   → Core: models, services, API handlers
   → Frontend: HTML, CSS, JavaScript
   → Integration: Gemini API, Vercel KV, middleware
   → Polish: manual test checklists, performance, docs
4. Apply task rules:
   → Different files = mark [P] for parallel
   → Same file = sequential (no [P])
   → Manual testing after each implementation phase
5. Number tasks sequentially (T001, T002...)
6. Generate dependency graph
7. Create parallel execution examples
8. Validate task completeness:
   → All contracts have scenarios?
   → All entities have models?
   → All endpoints implemented?
9. Return: SUCCESS (tasks ready for execution)
```

---

## Format: `[ID] [P?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- Include exact file paths in descriptions

---

## Path Conventions

- **Web app**: `api/`, `public/`, `specs/`
- Paths shown below assume web app structure per plan.md

---

## Phase 3.1: Setup & Configuration

- [ ] **T001** [P] Create project structure: `api/`, `public/`, `specs/001-grandhelper-kiosk/contracts/`
- [ ] **T002** [P] Initialize `package.json` with dependencies: Express.js, @google/generative-ai, @upstash/redis, bcrypt, jsonwebtoken, dotenv
- [ ] **T003** [P] Create `.env.example` with: GEMINI_API_KEY, JWT_SECRET, KV_REST_API_URL, KV_REST_API_TOKEN
- [ ] **T004** [P] Configure `vercel.json` for Serverless Functions routing and CORS
- [ ] **T005** [P] Setup ESLint config for ES2022 JavaScript
- [ ] **T006** [P] Create PWA `public/manifest.json` with iOS Safari settings
- [ ] **T007** [P] Create basic `public/service-worker.js` for UI resource caching

---

## Phase 3.2: API Design & Documentation

- [ ] **T008** [P] Create API scenario document `specs/001-grandhelper-kiosk/contracts/test_auth.md`
  - POST /api/auth/signup scenarios (성공, 중복 전화번호)
  - POST /api/auth/login scenarios (성공, 잘못된 비밀번호)
  - Postman/curl 요청 예시
  - 예상 응답 (정상/에러)
  
- [ ] **T009** [P] Create API scenario document `specs/001-grandhelper-kiosk/contracts/test_analyze_screen.md`
  - POST /api/analyze-screen scenarios
  - 정상 분석 (200, JSON 응답)
  - 인증 없음 (401)
  - 잘못된 이미지 (400)
  - Gemini API 타임아웃 (5초)
  
- [ ] **T010** [P] Create API scenario document `specs/001-grandhelper-kiosk/contracts/test_session.md`
  - POST /api/session/new scenarios
  - GET /api/session/history scenarios
  - 사용 횟수 제한 (월 30회)
  - 세션 타임아웃 (10분)

---

## Phase 3.3: Core Backend Implementation

### Authentication
- [ ] **T011** [P] Implement `POST /api/auth/signup` in `api/auth.js`
  - Hash password with bcrypt
  - Store user in Vercel KV
  - Return JWT in HttpOnly cookie
  - Check phone uniqueness
  - **로컬 테스트**: Postman으로 회원가입 → 201 응답 확인
  
- [ ] **T012** Implement `POST /api/auth/login` in `api/auth.js` (same file as T011, sequential)
  - Verify password with bcrypt
  - Return JWT in HttpOnly cookie
  - Update last_login timestamp
  - **로컬 테스트**: Postman으로 로그인 → JWT 쿠키 확인

### Session Management
- [ ] **T013** [P] Implement `POST /api/session/new` in `api/session.js`
  - Create new session in Vercel KV with TTL (600s)
  - Return session ID
  - Initialize step counter
  - Check usage limit (30/month)
  - **로컬 테스트**: Postman으로 세션 생성 → session_id 확인
  
- [ ] **T014** Implement `GET /api/session/history` in `api/session.js` (same file as T013, sequential)
  - Fetch user's past sessions from Vercel KV
  - Return sorted by start_time (newest first)
  - Limit to last 20 sessions
  - **로컬 테스트**: Postman으로 세션 목록 조회

### Screen Analysis (Core Feature)
- [ ] **T015** [P] Implement Gemini API service in `api/analyze-screen.js`
  - Convert base64 image to Gemini format
  - Send prompt with image to Gemini 1.5 Flash
  - Parse JSON response (instruction, buttonLocation, confidence)
  - Handle API errors with fallback messages
  - Store analysis in session step
  - **로컬 테스트**: Postman으로 이미지 전송 → JSON 응답 확인 (3-4초 내)
  
- [ ] **T016** Add retry logic in `api/analyze-screen.js` (same file as T015, sequential)
  - Retry up to 2 times on timeout
  - Timeout after 5 seconds
  - Return cached result if same image_hash exists

---

## Phase 3.4: Frontend Implementation

### HTML Pages
- [ ] **T017** [P] Create `public/index.html` landing page
  - Hero section with CTA button
  - Problem-solution sections
  - "지금 시작하기" → `/login.html`
  - **로컬 테스트**: 브라우저에서 레이아웃 확인
  
- [ ] **T018** [P] Create `public/login.html` with senior-friendly UI
  - Phone number input (큰 버튼)
  - Password input (큰 글씨)
  - "로그인" button → `/helper.html`
  - **로컬 테스트**: 버튼 크기 80px, 텍스트 20px 확인
  
- [ ] **T019** [P] Create `public/helper.html` main helper interface
  - Camera container with video element
  - Guidance box (큰 글씨 24px)
  - Control buttons (80px height)
  - Progress bar
  - Arrow overlay container
  - **로컬 테스트**: 브라우저에서 모든 요소 렌더링 확인

### CSS Styling
- [ ] **T020** [P] Implement senior-friendly styles in `public/css/style.css`
  - Button styles (80px height, 24px font)
  - Typography (20-26px sizes)
  - Color schemes (WCAG AA compliant: 4.5:1 대비)
  - Arrow overlay animation
  - Progress bar styling
  - Mobile responsive (media queries)
  - **로컬 테스트**: Chrome DevTools로 색상 대비 확인

### JavaScript Modules
- [ ] **T021** [P] Implement authentication logic in `public/js/auth.js`
  - handleSignup() function
  - handleLogin() function
  - Store user info in LocalStorage
  - Redirect on success
  - **로컬 테스트**: 회원가입/로그인 플로우 확인
  
- [ ] **T022** [P] Implement camera control in `public/js/camera.js`
  - startCamera() with getUserMedia
  - facingMode: 'environment' (후면 카메라)
  - captureImage() to canvas
  - Convert to base64
  - Handle permission errors
  - **로컬 테스트**: 모바일에서 후면 카메라 실행 확인
  
- [ ] **T023** [P] Implement voice guide in `public/js/voice.js`
  - speak(text) with Web Speech API
  - Rate: 0.85, Pitch: 1.1
  - Cancel previous speech
  - Browser compatibility check
  - **로컬 테스트**: 음성 재생 속도 및 품질 확인
  
- [ ] **T024** Implement main helper logic in `public/js/helper.js`
  - startHelper() workflow
  - captureAndAnalyze() API call
  - showArrow(location) overlay
  - nextStep() progression
  - updateProgress() UI
  - stopHelper() cleanup
  - **로컬 테스트**: 전체 플로우 (카메라 → 촬영 → AI 분석 → 음성 안내 → 다음 단계)

---

## Phase 3.5: Integration & Error Handling

- [ ] **T025** [P] Add JWT verification middleware in `api/_middleware.js`
  - Extract JWT from HttpOnly cookie
  - Verify with JWT_SECRET
  - Attach user to request object
  - Return 401 if invalid
  - **로컬 테스트**: 인증 없이 API 요청 → 401 확인
  
- [ ] **T026** [P] Implement client-side error handling in `public/js/helper.js`
  - Network error → "인터넷 연결을 확인해주세요"
  - 401 error → redirect to `/login.html`
  - Camera permission denied → show guide
  - AI timeout (>5s) → show retry button
  - **로컬 테스트**: 네트워크 끊고 에러 메시지 확인
  
- [ ] **T027** [P] Add usage limit check in `api/session.js`
  - Check usage_count in Vercel KV
  - Increment on new session
  - Return 429 if over 30/month
  - Reset counter monthly
  - **로컬 테스트**: Postman으로 31번째 요청 → 429 확인
  
- [ ] **T028** [P] Implement session timeout in `api/session.js`
  - Set TTL 600s (10 minutes) on session
  - Auto-expire inactive sessions
  - Clean up step data
  - **로컬 테스트**: 10분 대기 후 세션 만료 확인

---

## Phase 3.6: Manual Testing & Polish

### Manual Test Checklists
- [ ] **T029** [P] Create comprehensive test checklist in `specs/001-grandhelper-kiosk/manual-test-checklist.md`
  - Backend API 테스트 (Postman)
    - 모든 엔드포인트 정상/에러 케이스
  - Frontend 테스트 (브라우저)
    - 랜딩 → 로그인 → 도우미 전체 플로우
  - 모바일 테스트 (실제 기기)
    - iOS Safari: PWA 설치, 카메라, 음성
    - Android Chrome: PWA 설치, 카메라, 음성
  - Performance 체크
    - AI 응답 시간 (3-4초)
    - 페이지 로딩 (2초)
  
- [ ] **T030** Execute manual test checklist
  - Run through all scenarios
  - Document any issues found
  - Fix critical bugs

### Performance & Optimization
- [ ] **T031** [P] Add performance monitoring in `public/js/helper.js`
  - Track AI response time
  - Log to console (development)
  - Send to backend (production ready)
  - **로컬 테스트**: Chrome DevTools Performance 탭 확인
  
- [ ] **T032** [P] Optimize image size in `public/js/camera.js`
  - Compress to JPEG quality 0.8
  - Resize to max 1280x720
  - Reduce API payload size
  - **로컬 테스트**: Network 탭에서 이미지 크기 확인

### PWA Assets
- [ ] **T033** [P] Create PWA icons in `public/icons/`
  - icon-192x192.png
  - icon-512x512.png
  - apple-touch-icon.png
  - **로컬 테스트**: iOS Safari에서 "홈 화면에 추가" 확인
  
- [ ] **T034** [P] Add PWA meta tags in all HTML files
  - apple-mobile-web-app-capable
  - apple-mobile-web-app-status-bar-style
  - theme-color
  - viewport settings
  - **로컬 테스트**: iOS에서 전체 화면 모드 확인

### Documentation
- [ ] **T035** [P] Create `quickstart.md` in `specs/001-grandhelper-kiosk/`
  - Installation steps
  - Environment setup (.env 설정)
  - Manual test scenarios
  - Deployment to Vercel
  - 로컬 개발 서버 실행 (`vercel dev`)
  
- [ ] **T036** [P] Update `agent.md` with implementation notes
  - 실제 구현된 패턴 추가
  - Gemini API 실제 사용 예시
  - Vercel KV 실제 데이터 구조
  - 로컬 테스트 체크리스트 링크

---

## Dependencies Graph
```
Setup (T001-T007)
    ↓
API Design (T008-T010)
    ↓
Backend Core (T011-T016)
    ↓
Frontend (T017-T024)
    ↓
Integration (T025-T028)
    ↓
Testing & Polish (T029-T036)
```

### Detailed Dependencies

| Task | Depends On | Reason |
|------|------------|--------|
| T008-T010 | T001 | Project structure needed |
| T011-T016 | T002-T004 | Dependencies and config needed |
| T017-T019 | T001 | Project structure needed |
| T020 | T017-T019 | HTML pages must exist |
| T021-T024 | T020 | CSS must exist |
| T025 | T011-T012 | Auth implementation needed |
| T026 | T024 | Helper logic must exist |
| T029 | T025-T028 | All features implemented |
| T030 | T029 | Checklist must exist |

---

## Parallel Execution Examples

### Example 1: Setup (can run together)
```bash
# Launch T001-T007 in parallel (different files/tasks):
Task: "Create project structure" &
Task: "Initialize package.json" &
Task: "Create .env.example" &
Task: "Configure vercel.json" &
Task: "Setup ESLint" &
Task: "Create manifest.json" &
Task: "Create service-worker.js" &
wait
```

### Example 2: API Scenarios (can run together)
```bash
# Create T008-T010 in parallel (different files):
Task: "Create contracts/test_auth.md" &
Task: "Create contracts/test_analyze_screen.md" &
Task: "Create contracts/test_session.md" &
wait
```

### Example 3: Frontend Pages (can run together)
```bash
# Create T017-T019 in parallel (different files):
Task: "Create public/index.html" &
Task: "Create public/login.html" &
Task: "Create public/helper.html" &
wait
```

### Example 4: JavaScript Modules (can run together)
```bash
# Create T021-T023 in parallel (different files):
Task: "Implement public/js/auth.js" &
Task: "Implement public/js/camera.js" &
Task: "Implement public/js/voice.js" &
wait
```

---

## Task Validation Checklist
*GATE: Checked before marking tasks as complete*

### Phase 3.1 (Setup)
- [ ] All directories created?
- [ ] package.json has all dependencies?
- [ ] .env.example documented?
- [ ] vercel.json configured?

### Phase 3.2 (API Design)
- [ ] All API scenarios documented?
- [ ] Request/response examples included?
- [ ] Error cases covered?

### Phase 3.3 (Backend Core)
- [ ] Authentication working with JWT cookies?
- [ ] Gemini API returning valid JSON?
- [ ] Vercel KV storing/retrieving data?
- [ ] Postman tests passing?

### Phase 3.4 (Frontend)
- [ ] All HTML pages render correctly?
- [ ] Buttons are 80px+ height?
- [ ] Text is 20px+ size?
- [ ] Color contrast meets WCAG AA?
- [ ] Camera access working on mobile?
- [ ] Web Speech API playing Korean TTS?

### Phase 3.5 (Integration)
- [ ] JWT middleware rejecting invalid tokens?
- [ ] Error messages are senior-friendly?
- [ ] Usage limits enforced?
- [ ] Session timeout working?

### Phase 3.6 (Testing & Polish)
- [ ] Manual test checklist complete?
- [ ] All test scenarios executed?
- [ ] PWA installable on iOS Safari?
- [ ] Performance targets met (3-4s AI response)?
- [ ] Documentation complete?

---

## Notes for Implementation

### Development Workflow
1. **Implement** feature (T011-T036)
2. **Test locally** with browser/Postman
3. **Document** any issues in checklist
4. **Fix** issues before moving to next task
5. **Commit** with message: "feat: implement {feature} (T###)"

### Git Commit Strategy
```
Phase 3.1: chore(setup): create project structure (T001)
Phase 3.2: docs(api): add auth API scenarios (T008)
Phase 3.3: feat(auth): implement signup endpoint (T011)
Phase 3.4: feat(ui): create landing page (T017)
Phase 3.5: feat(middleware): add JWT verification (T025)
Phase 3.6: test(manual): create test checklist (T029)
```

### Time Estimates

| Phase | Tasks | Est. Time | Notes |
|-------|-------|-----------|-------|
| 3.1 Setup | T001-T007 | 2-3 hours | One-time setup |
| 3.2 API Design | T008-T010 | 2-3 hours | Documentation |
| 3.3 Backend | T011-T016 | 8-10 hours | Main implementation |
| 3.4 Frontend | T017-T024 | 6-8 hours | UI/UX heavy |
| 3.5 Integration | T025-T028 | 3-4 hours | Error handling |
| 3.6 Testing & Polish | T029-T036 | 4-6 hours | Manual testing |
| **Total** | **36 tasks** | **25-34 hours** | ~1 week full-time |

---

## Local Testing Tools

### Backend API Testing
- **Postman**: API 엔드포인트 테스트
  - Collection 생성 추천
  - Environment 변수로 base URL 설정
- **Thunder Client** (VS Code): 가벼운 대안
- **curl**: 터미널에서 빠른 테스트

### Frontend Testing
- **Chrome DevTools**:
  - Network 탭: API 요청/응답 확인
  - Console: 에러 로그 확인
  - Performance: 로딩 시간 측정
  - Lighthouse: PWA, 접근성 점수
- **Safari DevTools** (iOS): 모바일 디버깅
- **React DevTools 불필요**: Vanilla JS 사용

### Mobile Testing
- **iOS Safari**: USB 연결 후 Safari → 개발자 메뉴
- **Android Chrome**: USB 연결 후 chrome://inspect
- **BrowserStack** (선택): 실제 기기 없을 시

---

## Critical Success Factors

### Must Have (P0)
- [ ] Camera captures and sends to Gemini API
- [ ] AI responds within 4 seconds
- [ ] Voice guidance plays at 85% speed
- [ ] Arrow overlay shows correct position
- [ ] JWT authentication works
- [ ] PWA installable on iOS

### Should Have (P1)
- [ ] Progress bar updates correctly
- [ ] Error messages are friendly
- [ ] Usage limits enforced

### Nice to Have (P2)
- [ ] Performance monitoring
- [ ] Image compression
- [ ] Detailed documentation

---

## Risk Mitigation

| Risk | Task Affected | Mitigation Plan |
|------|---------------|-----------------|
| Gemini API slow | T015 | Add loading UI, timeout at 5s |
| Camera permission denied | T022 | Clear guide to settings |
| Web Speech not working | T023 | Test on multiple browsers first |
| Vercel KV limits | T013, T014 | Monitor usage, upgrade plan |
| iOS PWA issues | T006, T033 | Test early on actual iPhone |

---

*Ready for execution. Start with Phase 3.1 (Setup), then proceed sequentially.*  
*Remember: 각 기능 구현 후 즉시 로컬에서 수동 테스트 필수.*  
*Last Updated: 2025-10-17*