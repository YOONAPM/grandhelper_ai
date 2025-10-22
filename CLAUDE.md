# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**GrandHelper AI** (할머니 옆의 손자) is a senior-friendly AI kiosk assistant web application. It helps seniors (60-70+) use kiosks at fast-food restaurants and cafes by analyzing the kiosk screen through their smartphone camera and providing voice guidance with visual arrows.

**Tech Stack**: Vanilla JavaScript, HTML5, CSS3 frontend with Vercel Serverless Functions backend, Google Gemini 1.5 Flash for screen analysis, Vercel KV (Upstash Redis) for session storage.

**Deployment**: Vercel with PWA support for iOS/Android installation.

---

## Development Commands

### Local Development
```bash
# Start local development server (serves public/ on http://localhost:3000)
npm run start
# or
npm run dev

# Start Vercel development server (with serverless functions)
npm run vercel-dev
# Access at http://localhost:3000
# API endpoints: http://localhost:3000/api/*

# Deploy to production
npm run deploy
```

### Testing Approach
This is a prototype using **manual testing only** - no automated test suite. Test using:
- Browser DevTools for frontend (Chrome, Safari, Firefox)
- Postman or Thunder Client for API endpoints
- Real mobile devices (iOS/Android) for camera and PWA functionality

Refer to `docs/AGENT.md` lines 160-227 for detailed manual test checklists.

---

## Architecture

### High-Level Structure

```
Frontend (public/)          Backend (api/)              Services
├─ index.html (landing)     ├─ auth.js                 ├─ Gemini 1.5 Flash API
├─ login.html               │  └─ JWT auth             │  └─ Screen analysis
├─ helper.html (main UI)    ├─ analyze-screen.js       ├─ Vercel KV (Redis)
└─ js/                      │  └─ Gemini integration   │  └─ Session storage
   ├─ camera.js             └─ session.js              └─ Web Speech API
   ├─ voice.js                 └─ Session mgmt            └─ Korean TTS
   └─ helper.js (orchestrator)
```

### Key Data Flow

1. **User Journey**: Landing page → Login (JWT) → Helper page (camera + AI analysis)
2. **Screen Analysis Pipeline**:
   - User captures kiosk screen via `getUserMedia` (rear camera)
   - Image (base64 JPEG) sent to `/api/analyze-screen`
   - Gemini API analyzes image + returns JSON guidance (3-4 sec target)
   - Frontend displays guidance + plays voice via Web Speech API
   - Session state stored in Vercel KV with 10-min TTL

### Session Management
- **Storage**: Vercel KV with key pattern `session:{sessionId}`
- **TTL**: 600 seconds (auto-expire after 10 minutes)
- **Usage Limits**: 30 sessions per month for free users (tracked in user record)
- **Structure**: User → Sessions → Steps (1:N relationships)

### Authentication
- **Method**: JWT tokens stored in HttpOnly cookies (not localStorage)
- **Security**: Secure, SameSite=Strict flags for CSRF protection
- **Password**: bcrypt with 10 salt rounds
- **Verification**: All `/api/*` authenticated routes check JWT via middleware

---

## Senior-Friendly UI Principles

**Critical constraints** - all UI must follow these rules:

1. **Button Size**: Minimum 80px height, full-width preferred
2. **Font Size**: Minimum 20px, bold text for key actions
3. **Color Contrast**: WCAG AA compliance (4.5:1 ratio minimum)
4. **Touch Targets**: 44x44px minimum for mobile
5. **Single Task Per Screen**: Avoid overwhelming users
6. **Voice Feedback**: All critical actions must have voice confirmation

**Color Palette** (from `docs/AGENT.md` lines 322-328):
- Primary buttons: #4CAF50 background, #FFFFFF text (4.5:1 ratio)
- Guidance boxes: #FFFFFF background, #2196F3 text (8.2:1 ratio)
- Page background: #FFF9E6 with #333333 text (12.6:1 ratio)

**Example Pattern**:
```css
.big-button {
  height: 80px;           /* Senior-friendly size */
  font-size: 24px;
  font-weight: bold;
  background: #4CAF50;
  color: white;
  border-radius: 15px;
  box-shadow: 0 4px 10px rgba(0,0,0,0.2);
}
```

---

## API Endpoints

| Method | Path | Description | Auth Required |
|--------|------|-------------|---------------|
| POST | `/api/auth/signup` | Register with phone + password | No |
| POST | `/api/auth/login` | Login, returns JWT cookie | No |
| POST | `/api/analyze-screen` | Send kiosk image for Gemini analysis | Yes |
| GET | `/api/session/history` | Get user's past sessions | Yes |
| POST | `/api/session/new` | Start new kiosk guidance session | Yes |

**Request/Response Examples**: See `specs/001-grandhelper-kiosk/contracts/` (created in Phase 1 of planning).

---

## Core Integration Points

### 1. Gemini 1.5 Flash API
**File**: `api/analyze-screen.js`

- **Model**: `gemini-1.5-flash` with `responseMimeType: "application/json"`
- **Input**: Base64 JPEG image (ideal 1280x720) + Korean prompt
- **Output**: JSON with `{instruction, buttonLocation, confidence}`
- **Performance**: 3-4 second target response time
- **Prompt Strategy**: Ask for senior-friendly Korean text (존댓말), max 40 characters

### 2. Web Speech API (TTS)
**File**: `public/js/voice.js`

```javascript
const utterance = new SpeechSynthesisUtterance(text);
utterance.lang = 'ko-KR';
utterance.rate = 0.85;  // 85% speed for seniors
utterance.pitch = 1.1;
speechSynthesis.speak(utterance);
```

### 3. HTML5 Camera API
**File**: `public/js/camera.js`

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    facingMode: 'environment',  // Rear camera
    width: { ideal: 1280 },
    height: { ideal: 720 }
  }
});
```

**Permission Handling**: Display friendly error if `NotAllowedError` occurs.

### 4. Vercel KV (Redis)
**File**: `api/session.js`

```javascript
import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.KV_REST_API_URL,
  token: process.env.KV_REST_API_TOKEN,
});

// Save with TTL
await redis.setex(`session:${sessionId}`, 600, JSON.stringify(data));

// Retrieve
const data = await redis.get(`session:${sessionId}`);
```

---

## Environment Variables

Required in `.env` file:

```env
# Gemini API (from Google AI Studio)
GEMINI_API_KEY=your_gemini_api_key_here

# JWT Secret (random string)
JWT_SECRET=grandhelper_secret_key_2025_xyz

# Vercel KV (from Vercel dashboard)
KV_REST_API_URL=https://your-kv-url.upstash.io
KV_REST_API_TOKEN=your_kv_token_here

# Google OAuth (optional, not implemented yet)
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
```

---

## Project Documentation

Comprehensive specs in `docs/` and `specs/001-grandhelper-kiosk/`:

- **`docs/SPEC.md`**: Feature specification with user scenarios, requirements, and acceptance criteria
- **`docs/PLAN.md`**: Implementation plan with architecture decisions and task breakdown
- **`docs/AGENT.md`**: Development guidelines (this is very detailed - refer to it for code patterns and testing)
- **`docs/RESEARCH.md`**: Technical research on Gemini API, Web Speech, PWA, etc.
- **`docs/TASK.md`**: Task execution tracking

**Constitutional Principles** (from `docs/PLAN.md`):
- Simplicity: 2 projects only (frontend + backend), no repository patterns
- Direct framework usage: Express.js and APIs used directly, no unnecessary abstractions
- Library-based features: Each feature (camera, voice, analysis, session) as separate module
- Manual testing: Prototype stage, no automated test infrastructure yet

---

## Performance Targets

| Metric | Target | How to Measure |
|--------|--------|----------------|
| AI screen analysis | 3-4 seconds | Gemini API response time in Network tab |
| Camera startup | 1 second | getUserMedia to stream ready |
| Page load | 2 seconds | DOMContentLoaded event |
| Voice playback | Immediate | speechSynthesis.speak call |
| Button response | 100ms | onClick to UI update |

---

## Common Development Patterns

### Error Handling (All API Routes)
```javascript
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Logic here
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
```

### Async/Await (Preferred over Promises)
```javascript
// Good
const result = await geminiModel.generateContent([prompt, image]);

// Avoid
geminiModel.generateContent([prompt, image])
  .then(result => { /* ... */ });
```

### Security: JWT Verification Middleware
```javascript
// api/_middleware.js
import jwt from 'jsonwebtoken';

export function verifyToken(req, res, next) {
  const token = req.cookies.token;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}
```

---

## Constraints and Limitations

**Prototype Scope**:
- Only 2 kiosk types supported: McDonald's and cafes
- Free users limited to 30 sessions per month
- No offline mode (internet required)
- No automated tests (manual testing only)
- Korean language only (no i18n yet)

**Out of Scope** (see `docs/SPEC.md` lines 232-239):
- Multi-language support
- Voice command input (only button taps)
- Hospital/bank kiosks
- Family account linking
- Automated test suite

---

## File Organization Notes

### Frontend Structure
- **`public/index.html`**: Landing page with problem/solution sections (marketing content)
- **`public/login.html`**: Authentication page (phone number + password)
- **`public/helper.html`**: Main application (camera, analysis, voice guidance)
- **`public/js/helper.js`**: Orchestrates camera, AI calls, voice, and UI updates (currently ~700+ lines)

### Backend Structure
- **`api/auth.js`**: Handles signup/login, generates JWT tokens
- **`api/analyze-screen.js`**: Receives image, calls Gemini API, returns guidance JSON
- **`api/session.js`**: CRUD operations for user sessions in Vercel KV

### PWA Files
- **`public/manifest.json`**: PWA metadata for installability
- **`public/service-worker.js`**: Basic resource caching (offline not fully supported)

---

## When Working on This Project

1. **Always check senior-friendly UI compliance** before committing UI changes
2. **Test on real mobile devices** when modifying camera or voice features
3. **Monitor Gemini API costs** - each analysis call uses API credits
4. **Verify JWT security** - never expose tokens in client-side JavaScript
5. **Keep response times under target** - use Network tab to verify performance
6. **Use manual test checklists** in `docs/AGENT.md` after implementing features
7. **Update version number** in `package.json` and `docs/AGENT.md` for each change

---

## Version History

- **v1.0.0** (2025-10-17): Initial prototype with Gemini API integration, senior-friendly UI, PWA support
