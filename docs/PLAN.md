# Implementation Plan: GrandHelper AI - 시니어 AI 어시스턴트

**Branch**: `001-grandhelper-kiosk` 
**Date**: 2025-10-17 
**Spec**: 키오스크 화면 실시간 분석 및 시니어 친화 음성 안내 서비스
**Input**: 60-70대를 위한 키오스크 도우미 앱 (맥도날드, 카페 등)

---

## Execution Flow (/plan command scope)
```
1. Load feature spec from Input path
   → If not found: ERROR "No feature spec at {path}"
2. Fill Technical Context (scan for NEEDS CLARIFICATION)
   → Detect Project Type from context (web=frontend+backend, mobile=app+api)
   → Set Structure Decision based on project type
3. Evaluate Constitution Check section below
   → If violations exist: Document in Complexity Tracking
   → If no justification possible: ERROR "Simplify approach first"
   → Update Progress Tracking: Initial Constitution Check
4. Execute Phase 0 → research.md
   → If NEEDS CLARIFICATION remain: ERROR "Resolve unknowns"
5. Execute Phase 1 → contracts, data-model.md, quickstart.md, agent-specific template file
6. Re-evaluate Constitution Check section
   → If new violations: Refactor design, return to Phase 1
   → Update Progress Tracking: Post-Design Constitution Check
7. Plan Phase 2 → Describe task generation approach (DO NOT create tasks.md)
8. STOP - Ready for /tasks command
```

**IMPORTANT**: The /plan command STOPS at step 7. Phases 2-4 are executed by other commands:
- Phase 2: /tasks command creates tasks.md
- Phase 3-4: Implementation execution (manual or via tools)

---

## Summary

60-70대 시니어가 키오스크(맥도날드, 카페) 앞에서 스마트폰으로 화면을 비추면 AI가 실시간으로 분석하여 음성과 화살표로 친절하게 안내하는 웹 기반 도우미 서비스

---

## Technical Context

**Language/Version**: JavaScript ES2022, HTML5, CSS3, Node.js 18+  

**Primary Dependencies**: 
- Backend: Express.js (API 서버), Vercel Serverless Functions
- AI: Google Gemini 1.5 Flash API (화면 분석 + 안내 생성)
- Auth: JWT, bcrypt, Passport.js (Google OAuth 선택)
- Frontend: Vanilla JavaScript, Web Speech API (TTS), HTML5 Camera API

**Storage**: 
- Vercel KV (Upstash Redis) - 사용자 세션, 도우미 기록
- LocalStorage - UI 상태, 임시 설정

**Testing**: 로컬 수동 테스트 (브라우저 개발자 도구 + Postman/Thunder Client)  

**Target Platform**: 
- 웹 브라우저 (Chrome, Safari, Firefox)
- iOS Safari PWA (설치 가능한 앱)
- Android Chrome PWA

**Project Type**: web (frontend + backend)  

**Performance Goals**: 
- AI 화면 분석 응답 시간 3-4초 이내
- 음성 안내 즉시 재생 (Web Speech API)
- 카메라 실행 1초 이내

**Constraints**: 
- 시니어 친화 UI (큰 버튼 80px+, 큰 글씨 20px+, 고대비 색상)
- 개인정보 보호 (촬영 이미지는 분석 후 암호화 저장)
- 오프라인 미지원 (온라인 필수)
- 무료 사용자 월 30회 제한

**Scale/Scope**: 
- 프로토타입: 맥도날드 + 카페 키오스크 2종
- 사용자 세션 독립 관리
- 단계별 진행 추적 및 완료율 표시

---

## Constitution Check
*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Simplicity
- **Projects**: 2개 (frontend, backend) - 웹 앱 표준 구조 ✅
- **Using framework directly?** Express.js 직접 사용, 불필요한 래퍼 없음 ✅
- **Single data model?** 사용자 세션 + 도우미 기록 중심 단순 모델 ✅
- **Avoiding patterns?** Repository 패턴 없이 Vercel KV 직접 접근 ✅

### Architecture
- **EVERY feature as library?** ✅
  - `camera-controller` (카메라 제어)
  - `gemini-analyzer` (화면 분석)
  - `voice-guide` (음성 안내)
  - `session-manager` (세션 관리)
- **Libraries listed?** 위 4개 모듈 ✅
- **CLI per library?** 각 모듈별 로컬 테스트 스크립트 제공 ✅
- **Library docs**: Gemini API 연동 가이드, 시니어 UI 가이드라인 ✅

### Testing
- **Testing approach**: 로컬 수동 테스트 (프로토타입 단계) ✅
- **Browser DevTools**: 프론트엔드 동작 검증
- **Postman/Thunder Client**: API 엔드포인트 검증
- **Real devices**: iOS/Android에서 카메라, 음성, PWA 설치 테스트
- **Manual test scenarios**: 각 기능별 체크리스트 문서화

### Observability
- **Structured logging included?** ✅ 사용자 세션 로그, AI 분석 로그, 에러 로그
- **Frontend logs → backend?** ✅ 클라이언트 에러도 서버로 전송
- **Error context sufficient?** ✅ 사용자 ID, 세션 ID, 키오스크 타입, 타임스탬프 포함

### Versioning
- **Version number assigned?** v1.0.0 (MAJOR.MINOR.BUILD) ✅
- **BUILD increments on every change?** ✅ 모든 변경사항마다 빌드 번호 증가
- **Breaking changes handled?** API 호환성 유지 계획 ✅

---

## Project Structure

### Documentation (this feature)
```
specs/001-grandhelper-kiosk/
├── spec.md              # ✅ 완료
├── plan.md              # 👈 현재 파일
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output (API 시나리오)
└── tasks.md             # Phase 2 output (/tasks command)
```

### Source Code (repository root)
```
grandhelper-ai/
├── api/                          # Vercel Serverless Functions
│   ├── auth.js                   # 로그인/회원가입 (JWT)
│   ├── analyze-screen.js         # 화면 분석 (Gemini API)
│   └── session.js                # 세션 관리 (Vercel KV)
├── public/                       # Frontend
│   ├── index.html                # 랜딩 페이지
│   ├── login.html                # 로그인
│   ├── helper.html               # 도우미 메인
│   ├── manifest.json             # PWA 설정
│   ├── service-worker.js         # PWA 오프라인 지원 (제한적)
│   ├── css/
│   │   └── style.css             # 시니어 친화 스타일
│   └── js/
│       ├── auth.js               # 인증 로직
│       ├── camera.js             # 카메라 제어
│       ├── voice.js              # 음성 안내 (Web Speech API)
│       └── helper.js             # 도우미 메인 로직
├── .env                          # 환경변수
├── vercel.json                   # Vercel 설정
└── package.json
```

**Structure Decision**: Web application (frontend + backend) - Vanilla JS 웹앱 + Express.js API + Vercel 배포

---

## Phase 0: Outline & Research

### Extract unknowns from Technical Context

1. **Gemini 1.5 Flash API 최적 사용법**
   - 이미지 분석 + 텍스트 생성 동시 처리
   - JSON 형식 응답 강제 방법
   - 한국어 프롬프트 최적화

2. **Vercel KV (Upstash Redis) 데이터 구조 설계**
   - 사용자 세션 저장 패턴
   - TTL 설정 (세션 타임아웃)
   - 사용 횟수 카운팅

3. **Web Speech API 한국어 TTS**
   - 브라우저 호환성 (Chrome, Safari, Firefox)
   - 음성 속도 조절 (85% 속도)
   - 음성 품질 비교

4. **HTML5 Camera API 모바일 후면 카메라 제어**
   - getUserMedia API 사용법
   - 후면 카메라 선택 방법
   - 권한 요청 UI/UX

5. **PWA manifest.json 설정**
   - iOS Safari 설치 가능 설정
   - 앱 아이콘 및 스플래시 스크린
   - 오프라인 제한적 지원

6. **JWT 토큰 저장 위치**
   - LocalStorage vs Cookie 보안 비교
   - XSS, CSRF 방어
   - 만료 처리 로직

7. **시니어 UI 디자인 베스트 프랙티스**
   - 큰 버튼 크기 (최소 80px)
   - 색상 대비 (WCAG AA 기준)
   - 큰 글씨 (최소 20px)

### Research Tasks
```
Task: "Gemini 1.5 Flash Vision API 이미지 분석 및 JSON 응답 생성 방법"
Task: "Vercel KV Redis 사용자 세션 및 히스토리 저장 패턴"
Task: "Web Speech API 한국어 TTS 속도 조절 및 브라우저 지원"
Task: "HTML5 getUserMedia API 모바일 후면 카메라 제어"
Task: "PWA manifest.json iOS Safari 설치 가능 설정"
Task: "JWT 보안 저장 방법 및 만료 처리"
Task: "시니어 친화 UI/UX 디자인 가이드라인 (버튼 크기, 색상 대비)"
```

### Output

`research.md` with all technical decisions documented

---

## Phase 1: Design & Contracts
*Prerequisites: research.md complete*

### 1. Extract entities from feature spec → `data-model.md`

**Entities**:
- User (전화번호, 이름, 가입일, 사용 횟수)
- Session (ID, 사용자 ID, 키오스크 타입, 시작 시간, 완료 여부)
- Step (세션 ID, 단계 번호, 이미지 해시, AI 분석 결과, 안내 텍스트)

**Relationships**:
- User 1:N Session
- Session 1:N Step

### 2. Generate API contracts

**Endpoints**:
- `POST /api/auth/signup` - 전화번호 회원가입
- `POST /api/auth/login` - 로그인
- `POST /api/analyze-screen` - 화면 분석 요청
- `GET /api/session/history` - 사용자 세션 기록
- `POST /api/session/new` - 새 세션 시작

**Output**: API 시나리오 문서 to `/contracts/`

### 3. Define manual test scenarios

**Test scenarios** (Postman/브라우저에서 수동 실행):
- `contracts/test_auth.md` - 회원가입/로그인 시나리오
- `contracts/test_analyze_screen.md` - 화면 분석 시나리오
- `contracts/test_session.md` - 세션 관리 시나리오

각 시나리오 포함 내용:
- 요청 예시 (curl 또는 Postman)
- 예상 응답 (정상/에러 케이스)
- 검증 포인트

### 4. Extract test scenarios from user stories

**E2E Manual Test Scenarios**:
- 맥도날드 키오스크 주문 완료 플로우
- 카페 키오스크 음료 주문 플로우
- 에러 처리 (카메라 권한 거부, 네트워크 오류)

### 5. Update agent file

**Create/Update**: `agent.md`

**Content**:
- Active Technologies: Gemini API, Vercel KV, PWA
- Code Style: Vanilla JS, ES2022
- Performance Requirements: 3-4초 AI 응답
- 로컬 수동 테스트 체크리스트
- 시니어 UI 원칙

**Keep under 150 lines**

### Output

- `data-model.md`
- `/contracts/*` (API 시나리오 문서)
- `quickstart.md` (수동 테스트 가이드 포함)
- `agent.md`

---

## Phase 2: Task Planning Approach
*This section describes what the /tasks command will do - DO NOT execute during /plan*

### Task Generation Strategy

1. **Load** `/templates/tasks-template.md` as base
2. **Generate tasks** from Phase 1 design docs
3. **Each contract** → API 시나리오 문서 작성 task
4. **Each entity** → model/service task [P] 
5. **Each user story** → 수동 테스트 체크리스트 작성
6. **Implementation tasks** 순차적 진행

### Ordering Strategy

- **Dependency order**: Auth → Session → Screen Analysis → Frontend
- **Mark [P]** for parallel execution (independent files)
- **로컬 테스트**: 각 기능 구현 후 즉시 브라우저/Postman으로 검증

### Estimated Output

| Phase | 작업 수 | 내용 |
|---|---|---|
| Setup | 3개 | 프로젝트 구조, 환경 설정, PWA 설정 |
| API Design | 3개 | API 시나리오 문서 작성 (contracts/) |
| Core Backend | 6개 | 인증 2개 + 세션 관리 2개 + 화면 분석 2개 |
| Core Frontend | 8개 | HTML 3개 + CSS 1개 + JS 4개 |
| Integration | 4개 | Gemini API, Vercel KV, 음성, 카메라 |
| Polish | 3개 | 수동 테스트 체크리스트, 성능 최적화, PWA 아이콘 |
| **총계** | **27개** | |

**IMPORTANT**: This phase is executed by the /tasks command, NOT by /plan

---

## Phase 3+: Future Implementation
*These phases are beyond the scope of the /plan command*

**Phase 3**: Task execution (/tasks command creates tasks.md)  
**Phase 4**: Implementation (execute tasks.md following constitutional principles)  
**Phase 5**: Validation (manual testing, execute quickstart.md, performance validation)

---

## Complexity Tracking
*Fill ONLY if Constitution Check has violations that must be justified*

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| N/A | N/A | N/A |

**현재 위반 사항 없음** - 2개 프로젝트, 단순 데이터 모델, 직접 프레임워크 사용

---

## Progress Tracking
*This checklist is updated during execution flow*

### Phase Status

- [ ] Phase 0: Research complete (/plan command)
- [ ] Phase 1: Design complete (/plan command)
- [ ] Phase 2: Task planning complete (/plan command - describe approach only)
- [ ] Phase 3: Tasks generated (/tasks command)
- [ ] Phase 4: Implementation complete
- [ ] Phase 5: Validation passed

### Gate Status

- [x] Initial Constitution Check: PASS
- [ ] Post-Design Constitution Check: PASS (Phase 1 후 재확인)
- [x] All NEEDS CLARIFICATION resolved (spec.md에서 5개 해결됨)
- [x] Complexity deviations documented (위반 없음)

---

*Based on Constitution v2.1.1*  
*Last Updated: 2025-10-17*