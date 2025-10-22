/**
 * Session Management API
 *
 * Manages user sessions with in-memory storage (fallback when Vercel KV is not configured).
 * In production with Vercel KV, sessions persist across deployments.
 *
 * Endpoints:
 * - POST /api/session/new - Create new session
 * - GET /api/session/:id - Get session by ID
 * - GET /api/session/history - Get user's session history
 * - POST /api/session/update - Update existing session
 */

// In-memory storage (fallback when KV is not available)
const inMemorySessions = new Map();

// Try to import Vercel KV, fallback to null if not configured
let redis = null;
try {
  const { Redis } = await import('@upstash/redis');
  if (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) {
    redis = new Redis({
      url: process.env.KV_REST_API_URL,
      token: process.env.KV_REST_API_TOKEN,
    });
    console.log('✅ Vercel KV connected');
  } else {
    console.warn('⚠️ Vercel KV not configured, using in-memory storage');
  }
} catch (error) {
  console.warn('⚠️ Vercel KV unavailable, using in-memory storage:', error.message);
}

const SESSION_TTL = 600; // 10 minutes in seconds

/**
 * Save session to storage (KV or in-memory)
 */
async function saveSession(sessionId, data) {
  if (redis) {
    await redis.setex(`session:${sessionId}`, SESSION_TTL, JSON.stringify(data));
  } else {
    inMemorySessions.set(sessionId, {
      data,
      expiresAt: Date.now() + SESSION_TTL * 1000
    });
  }
}

/**
 * Get session from storage
 */
async function getSession(sessionId) {
  if (redis) {
    const data = await redis.get(`session:${sessionId}`);
    return data ? JSON.parse(data) : null;
  } else {
    const entry = inMemorySessions.get(sessionId);
    if (!entry) return null;

    // Check expiration
    if (Date.now() > entry.expiresAt) {
      inMemorySessions.delete(sessionId);
      return null;
    }

    return entry.data;
  }
}

/**
 * Get all sessions for a user
 */
async function getUserSessions(userId) {
  if (redis) {
    const keys = await redis.keys(`session:*`);
    const sessions = [];

    for (const key of keys) {
      const data = await redis.get(key);
      if (data) {
        const parsed = JSON.parse(data);
        if (parsed.userId === userId) {
          sessions.push(parsed);
        }
      }
    }

    return sessions;
  } else {
    const sessions = [];
    for (const [sessionId, entry] of inMemorySessions.entries()) {
      if (entry.data.userId === userId && Date.now() <= entry.expiresAt) {
        sessions.push(entry.data);
      }
    }
    return sessions;
  }
}

export default async function handler(req, res) {
  const { method, query, body } = req;

  try {
    // POST /api/session/new - Create new session
    if (method === 'POST' && req.url === '/api/session/new') {
      const { userId, kioskType, metadata } = body;

      const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const sessionData = {
        sessionId,
        userId: userId || 'guest',
        kioskType: kioskType || 'unknown',
        steps: [],
        metadata: metadata || {},
        createdAt: new Date().toISOString(),
        status: 'active'
      };

      await saveSession(sessionId, sessionData);

      return res.status(200).json({
        success: true,
        session: sessionData
      });
    }

    // GET /api/session/:id - Get specific session
    if (method === 'GET' && query.id) {
      const sessionData = await getSession(query.id);

      if (!sessionData) {
        return res.status(404).json({
          error: 'Session not found or expired'
        });
      }

      return res.status(200).json({
        success: true,
        session: sessionData
      });
    }

    // GET /api/session/history - Get user's session history
    if (method === 'GET' && req.url.includes('/history')) {
      const userId = query.userId || 'guest';
      const sessions = await getUserSessions(userId);

      return res.status(200).json({
        success: true,
        sessions,
        count: sessions.length
      });
    }

    // POST /api/session/update - Update existing session
    if (method === 'POST' && req.url.includes('/update')) {
      const { sessionId, step, status } = body;

      if (!sessionId) {
        return res.status(400).json({
          error: 'sessionId is required'
        });
      }

      const sessionData = await getSession(sessionId);

      if (!sessionData) {
        return res.status(404).json({
          error: 'Session not found or expired'
        });
      }

      // Update session
      if (step) {
        sessionData.steps.push({
          ...step,
          timestamp: new Date().toISOString()
        });
      }

      if (status) {
        sessionData.status = status;
      }

      sessionData.updatedAt = new Date().toISOString();

      await saveSession(sessionId, sessionData);

      return res.status(200).json({
        success: true,
        session: sessionData
      });
    }

    // Method or route not found
    return res.status(405).json({
      error: 'Method not allowed or invalid route',
      allowedMethods: ['GET', 'POST']
    });

  } catch (error) {
    console.error('Session API error:', error);
    return res.status(500).json({
      error: 'Internal server error',
      details: error.message
    });
  }
}
