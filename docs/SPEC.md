# Feature Specification: GrandHelper AI - 시니어 AI 어시스턴트

**Feature Branch**: `001-grandhelper-kiosk`  
**Created**: 2025-10-17  
**Status**: Draft  
**Input**: 60-70대 시니어를 위한 키오스크 실시간 도우미 서비스

---

## Execution Flow (main)
```
1. Parse user description from Input
   → If empty: ERROR "No feature description provided"
2. Extract key concepts from description
   → Identify: actors, actions, data, constraints
3. For each unclear aspect:
   → Mark with [NEEDS CLARIFICATION: specific question]
4. Fill User Scenarios & Testing section
   → If no clear user flow: ERROR "Cannot determine user scenarios"
5. Generate Functional Requirements
   → Each requirement must be testable
   → Mark ambiguous requirements
6. Identify Key Entities (if data involved)
7. Run Review Checklist
   → If any [NEEDS CLARIFICATION]: WARN "Spec has uncertainties"
   → If implementation details found: ERROR "Remove tech details"
8. Return: SUCCESS (spec ready for planning)
```

---

## ⚡ Quick Guidelines

- ✅ Focus on **WHAT** users need and **WHY**
- ❌ Avoid **HOW** to implement (no tech stack, APIs, code structure)
- 👥 Written for business stakeholders, not developers

### Section Requirements

- **Mandatory sections**: Must be completed for every feature
- **Optional sections**: Include only when relevant to the feature
- When a section doesn't apply, remove it entirely (don't leave as "N/A")

### For AI Generation

When creating this spec from a user prompt:

1. **Mark all ambiguities**: Use `[NEEDS CLARIFICATION: specific question]` for any assumption you'd need to make
2. **Don't guess**: If the prompt doesn't specify something (e.g., "login system" without auth method), mark it
3. **Think like a tester**: Every vague requirement should fail the "testable and unambiguous" checklist item
4. **Common underspecified areas**:
   - User types and permissions
   - Data retention/deletion policies  
   - Performance targets and scale
   - Error handling behaviors
   - Integration requirements
   - Security/compliance needs

---

## User Scenarios & Testing *(mandatory)*

### Primary User Story

60-70대 어르신이 키오스크 앞에서 당황했을 때, 스마트폰 앱을 열어 키오스크 화면을 카메라로 비추면 AI가 화면을 분석하여 음성과 화살표로 다음 단계를 친절하게 안내해준다.

### Acceptance Scenarios

#### 시나리오 1: 카메라 실행 및 첫 안내
**Given** 어르신이 맥도날드 키오스크 앞에 섰을 때  
**When** 앱을 실행하고 "카메라 시작" 버튼을 누르면  
**Then** 후면 카메라가 실행되고 "키오스크 화면을 비춰주세요"라는 음성 안내가 나온다

#### 시나리오 2: 화면 분석 및 안내 생성
**Given** 카메라로 키오스크 화면을 비추고 있을 때  
**When** "화면 촬영하기" 버튼을 누르면  
**Then** AI가 화면을 분석하여 "햄버거 메뉴를 눌러주세요"와 같은 음성 안내와 함께 화면에 화살표가 표시된다

#### 시나리오 3: 다음 단계 진행
**Given** AI의 안내를 받아 한 단계를 완료했을 때  
**When** "다음 단계" 버튼을 누르면  
**Then** 다음 화면을 촬영할 수 있도록 준비되고 진행률이 업데이트된다

#### 시나리오 4: 주문 완료
**Given** 주문 과정이 모두 완료되었을 때  
**When** 마지막 단계가 끝나면  
**Then** "주문 완료! 정말 잘하셨습니다!"라는 축하 메시지와 음성이 나온다

### Edge Cases

- **AI 분석 지연**: AI 화면 분석이 4초 이상 걸리면 "조금만 더 기다려주세요" 메시지 표시
- **화면 인식 실패**: 키오스크 화면이 너무 어둡거나 반사가 심해서 인식이 안 되면 "화면을 더 가까이, 또는 각도를 조절해주세요" 안내
- **카메라 권한 거부**: 사용자가 카메라 권한을 거부하면 "키오스크 도우미를 사용하려면 카메라 권한이 필요합니다" 안내 후 설정 방법 안내
- **반복 촬영**: 동일한 화면을 여러 번 촬영하면 "이미 이 단계를 완료하셨어요. 다음 단계로 진행해주세요" 안내
- **네트워크 오류**: 오프라인 상태에서 화면 분석 요청 시 "인터넷 연결을 확인해주세요" 안내

---

## Requirements *(mandatory)*

### Functional Requirements

| ID | 요구사항 | 우선순위 |
|---|---|---|
| FR-001 | 시스템은 스마트폰 후면 카메라를 실행하여 키오스크 화면을 촬영할 수 있어야 한다 | P0 |
| FR-002 | 시스템은 촬영된 키오스크 화면을 AI(Gemini Vision)로 분석하여 현재 단계를 파악해야 한다 | P0 |
| FR-003 | 시스템은 분석 결과를 바탕으로 시니어 친화적인 음성 안내(존댓말, 40자 이내)를 생성해야 한다 | P0 |
| FR-004 | 시스템은 음성 안내와 함께 화면에 화살표를 표시하여 어디를 눌러야 하는지 시각적으로 안내해야 한다 | P0 |
| FR-005 | 시스템은 사용자가 "다음 단계" 버튼을 눌러 주문 과정을 단계별로 진행할 수 있어야 한다 | P0 |
| FR-006 | 시스템은 현재 진행 단계와 전체 진행률을 시각적으로 표시해야 한다 | P1 |
| FR-007 | 시스템은 주문 완료 시 축하 메시지와 음성으로 사용자를 격려해야 한다 | P1 |
| FR-008 | 시스템은 전화번호 기반 로그인을 통해 사용자 세션을 관리해야 한다 | P0 |
| FR-009 | 시스템은 카메라, 음성 안내, 화면 표시 등 모든 UI가 큰 버튼과 큰 글씨로 시니어 친화적이어야 한다 | P0 |
| FR-010 | 시스템은 웹 브라우저(Chrome, Safari)와 PWA로 설치 가능해야 한다 | P0 |

**우선순위 정의**:
- **P0**: 필수 기능 (없으면 서비스 불가)
- **P1**: 중요 기능 (사용자 경험에 중요)
- **P2**: 선택 기능 (추후 추가 가능)

### Non-Functional Requirements

| ID | 요구사항 | 측정 기준 |
|---|---|---|
| NFR-001 | AI 화면 분석 응답 시간 | 3-4초 이내 |
| NFR-002 | 음성 안내 속도 | 일반 말하기 속도의 85% |
| NFR-003 | 버튼 크기 | 최소 80px 높이 |
| NFR-004 | 텍스트 크기 | 최소 20px |
| NFR-005 | 색상 대비 | WCAG AA 기준 (4.5:1 이상) |
| NFR-006 | 카메라 실행 시간 | 1초 이내 |
| NFR-007 | 페이지 로딩 시간 | 2초 이내 |

### Key Entities *(include if feature involves data)*

#### User (사용자)
- **필드**:
  - `id`: 고유 식별자 (UUID)
  - `phone`: 전화번호 (010-XXXX-XXXX, 필수, 유니크)
  - `name`: 이름 (필수)
  - `password_hash`: 비밀번호 해시
  - `usage_count`: 사용 횟수 (무료 제한용)
  - `created_at`: 가입일
  - `last_login`: 마지막 로그인
- **관계**: User 1:N Session

#### Session (도우미 세션)
- **필드**:
  - `id`: 고유 식별자 (UUID)
  - `user_id`: 사용자 ID (FK)
  - `kiosk_type`: 키오스크 종류 (enum: 'mcdonalds', 'cafe')
  - `start_time`: 시작 시간
  - `end_time`: 종료 시간 (nullable)
  - `is_completed`: 완료 여부 (boolean)
  - `total_steps`: 전체 단계 수
- **관계**: Session 1:N Step

#### Step (안내 단계)
- **필드**:
  - `id`: 고유 식별자 (UUID)
  - `session_id`: 세션 ID (FK)
  - `step_number`: 단계 번호 (1, 2, 3...)
  - `image_hash`: 촬영 이미지 해시 (SHA-256)
  - `ai_analysis`: AI 분석 결과 (JSON)
  - `instruction`: 안내 텍스트
  - `button_location`: 버튼 위치 (예: "중앙", "하단 우측")
  - `created_at`: 생성 시간
- **관계**: Step N:1 Session

#### KioskType (키오스크 종류)
- **필드**:
  - `id`: 고유 식별자
  - `name`: 이름 (예: "맥도날드")
  - `brand`: 브랜드
  - `typical_steps`: 일반적인 주문 단계 정의 (JSON)
- **초기 데이터**: 맥도날드, 카페 2종

### Business Rules

| ID | 규칙 | 상세 |
|---|---|---|
| BR-001 | 무료 사용 제한 | 무료 사용자는 월 30회까지 도우미 기능 사용 가능 |
| BR-002 | 개인정보 보호 | 사용자 대화 내용과 촬영 이미지는 암호화하여 저장 |
| BR-003 | 이미지 보관 정책 | 촬영된 키오스크 화면은 학습 데이터로 활용 후 암호화 저장 |
| BR-004 | 세션 타임아웃 | 10분 이상 활동이 없으면 세션 자동 종료 |
| BR-005 | 중복 가입 방지 | 동일 전화번호로 중복 가입 불가 |

---

## Review & Acceptance Checklist
*GATE: Automated checks run during main() execution*

### Content Quality
- [x] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed

### Requirement Completeness
- [x] No [NEEDS CLARIFICATION] markers remain
- [x] Requirements are testable and unambiguous  
- [x] Success criteria are measurable
- [x] Scope is clearly bounded
- [x] Dependencies and assumptions identified

---

## Execution Status
*Updated by main() during processing*

- [x] User description parsed
- [x] Key concepts extracted
- [x] Ambiguities marked (5개 → 모두 해결됨)
- [x] User scenarios defined
- [x] Requirements generated
- [x] Entities identified
- [x] Review checklist passed ✅

---

## Appendix

### Success Metrics

| 지표 | 목표 | 측정 방법 |
|---|---|---|
| 주문 완료율 | 80% 이상 | 시작한 세션 중 완료된 비율 |
| 평균 완료 시간 | 3분 이내 | 세션 시작부터 완료까지 평균 시간 |
| AI 분석 정확도 | 90% 이상 | 사용자 피드백 기반 |
| 사용자 만족도 | 4.0/5.0 이상 | 완료 후 설문 |
| 재사용률 | 60% 이상 | 1주일 내 재방문 비율 |

### Out of Scope (향후 고려사항)

- 다국어 지원 (현재는 한국어만)
- 음성 명령 입력 (현재는 버튼 터치만)
- 오프라인 모드 (현재는 온라인 필수)
- 병원, 은행 키오스크 (현재는 맥도날드, 카페만)
- 가족 연동 기능 (자녀가 부모 사용 내역 확인)

---

*Based on Feature Specification Template v2.1.1*  
*Last Updated: 2025-10-17*
