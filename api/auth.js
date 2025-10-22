/**
 * Authentication API - Simplified Version (No Login Required)
 *
 * This is a minimal implementation that allows the app to work without authentication.
 * If you want to add user login later, implement JWT-based signup/login here.
 *
 * @route POST /api/auth/guest
 */

export default async function handler(req, res) {
  // Allow CORS for local development
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Simple guest access endpoint
  if (req.method === 'POST') {
    try {
      // Generate a simple guest session ID
      const guestId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      return res.status(200).json({
        success: true,
        message: 'Guest access granted',
        user: {
          id: guestId,
          type: 'guest',
          createdAt: new Date().toISOString()
        }
      });

    } catch (error) {
      console.error('Auth error:', error);
      return res.status(500).json({
        error: 'Authentication failed',
        details: error.message
      });
    }
  }

  // Method not allowed
  return res.status(405).json({
    error: 'Method not allowed',
    allowedMethods: ['POST', 'OPTIONS']
  });
}
