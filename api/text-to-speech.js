/**
 * Text-to-Speech API using Google Cloud TTS
 *
 * Endpoint: POST /api/text-to-speech
 * Body: { text: string }
 * Returns: { audio: base64-encoded MP3 }
 */

import https from 'https';

export default async function handler(req, res) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { text } = req.body;

  // Validate input
  if (!text || typeof text !== 'string') {
    return res.status(400).json({ error: 'Text is required and must be a string' });
  }

  if (text.length > 5000) {
    return res.status(400).json({ error: 'Text too long (max 5000 characters)' });
  }

  // Check for API key
  const apiKey = process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    console.warn('GOOGLE_API_KEY is not set - TTS API unavailable');
    return res.status(503).json({
      error: 'TTS service unavailable',
      message: 'Google Cloud TTS API key not configured. Please use browser TTS instead.'
    });
  }

  try {
    // Prepare Google Cloud TTS API request
    const requestBody = JSON.stringify({
      input: { text },
      voice: {
        languageCode: 'ko-KR',
        name: 'ko-KR-Neural2-A',  // 최고 품질 Neural2 음성 (자연스러운 여성)
        ssmlGender: 'FEMALE'
      },
      audioConfig: {
        audioEncoding: 'MP3',
        speakingRate: 0.9,   // 90% 속도 (자연스럽고 편안한 속도)
        pitch: 1.5,          // 부드럽고 따뜻한 여성 목소리 (너무 높지 않게)
        volumeGainDb: 3.0    // 볼륨 증가 (시니어 친화)
      }
    });

    const options = {
      hostname: 'texttospeech.googleapis.com',
      path: `/v1/text:synthesize?key=${apiKey}`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(requestBody)
      }
    };

    // Make HTTPS request to Google Cloud TTS API
    const audioContent = await new Promise((resolve, reject) => {
      const request = https.request(options, (response) => {
        let data = '';

        response.on('data', (chunk) => {
          data += chunk;
        });

        response.on('end', () => {
          try {
            const parsedData = JSON.parse(data);

            // Check for API errors
            if (response.statusCode !== 200) {
              console.error('Google TTS API error:', parsedData);
              reject(new Error(parsedData.error?.message || 'TTS API request failed'));
              return;
            }

            // Extract audio content (already base64 encoded)
            if (!parsedData.audioContent) {
              reject(new Error('No audio content returned from API'));
              return;
            }

            resolve(parsedData.audioContent);
          } catch (parseError) {
            console.error('Failed to parse Google TTS response:', parseError);
            reject(new Error('Invalid response from TTS API'));
          }
        });
      });

      request.on('error', (error) => {
        console.error('HTTPS request error:', error);
        reject(error);
      });

      request.write(requestBody);
      request.end();
    });

    // Return base64-encoded MP3 audio
    return res.status(200).json({
      audio: audioContent,
      format: 'mp3',
      voice: 'ko-KR-Wavenet-A',
      text: text.substring(0, 100) // Return first 100 chars for verification
    });

  } catch (error) {
    console.error('Text-to-Speech error:', error);

    // Return appropriate error message
    return res.status(500).json({
      error: 'Failed to generate speech',
      message: error.message
    });
  }
}
