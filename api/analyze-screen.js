import { GoogleGenerativeAI } from '@google/generative-ai';

/**
 * Vercel Serverless Function: Analyze Kiosk Screen
 *
 * Receives a kiosk screen image (base64) and uses Gemini 2.0 Flash Exp
 * to generate senior-friendly step-by-step guidance.
 *
 * @route POST /api/analyze-screen
 * @auth Required (JWT token in cookie)
 */
export default async function handler(req, res) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Validate request body
    const { image, sessionId } = req.body;

    if (!image) {
      return res.status(400).json({
        error: 'Missing required field: image (base64 encoded)'
      });
    }

    // Validate API key
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error('GEMINI_API_KEY environment variable not set');
      return res.status(500).json({
        error: 'Server configuration error: API key missing'
      });
    }

    // Initialize Gemini API (2025: Using Gemini 2.5 Flash)
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash'
    });

    // Prepare the image for Gemini
    // Remove base64 prefix if present (e.g., "data:image/jpeg;base64,")
    const base64Image = image.replace(/^data:image\/[a-z]+;base64,/, '');

    // Senior-friendly Korean prompt for kiosk guidance
    const prompt = `
당신은 60-70대 어르신을 위한 키오스크 도우미입니다.
제공된 키오스크 화면 이미지를 분석하고, 다음 단계를 쉽게 설명해주세요.

**분석 요구사항:**
1. 현재 키오스크가 어떤 단계인지 파악 (메인 메뉴, 상품 선택, 결제 등)
2. 어르신이 다음에 눌러야 할 버튼 위치 설명 (화면의 어느 부분에 있는지)
3. 존댓말로 친절하게 설명 (최대 40자 이내)
4. 분석 확신도 (0.0 ~ 1.0 사이 값)

**매우 중요: 반드시 아래 JSON 형식으로만 응답하세요. 다른 텍스트는 포함하지 마세요.**

JSON 형식 예시:
{
  "instruction": "화면 아래쪽에 있는 초록색 '주문하기' 버튼을 눌러주세요",
  "buttonLocation": "bottom-center",
  "currentStep": "메인 메뉴 화면",
  "confidence": 0.95,
  "additionalGuidance": "버튼이 크고 초록색이라 쉽게 찾으실 수 있어요"
}

**buttonLocation 값 (반드시 아래 중 하나 선택):**
- "top-left", "top-center", "top-right"
- "middle-left", "middle-center", "middle-right"
- "bottom-left", "bottom-center", "bottom-right"

**응답 규칙:**
- 반드시 순수 JSON 형식으로만 응답 (마크다운 코드 블록 사용 금지)
- 짧고 명확한 한국어로 설명
- 색상과 위치를 함께 안내
- 어려운 용어 사용 금지
- JSON 외의 다른 설명이나 주석을 추가하지 마세요
`;

    // Prepare image part for Gemini
    const imagePart = {
      inlineData: {
        mimeType: 'image/jpeg',
        data: base64Image
      }
    };

    // Call Gemini API
    console.log(`[${new Date().toISOString()}] Calling Gemini API for session: ${sessionId || 'unknown'}`);
    const startTime = Date.now();

    const result = await model.generateContent([prompt, imagePart]);
    const response = await result.response;
    const analysisText = response.text();

    const endTime = Date.now();
    const responseTime = endTime - startTime;
    console.log(`[${new Date().toISOString()}] Gemini API responded in ${responseTime}ms`);

    // Parse JSON response
    let analysis;
    try {
      // Remove markdown code blocks if present (```json ... ```)
      let cleanedText = analysisText.trim();
      if (cleanedText.startsWith('```')) {
        cleanedText = cleanedText.replace(/^```(?:json)?\s*\n/, '').replace(/\n```$/, '');
      }

      analysis = JSON.parse(cleanedText);
    } catch (parseError) {
      console.error('Failed to parse Gemini response:', analysisText);
      return res.status(500).json({
        error: 'Failed to parse AI response',
        rawResponse: analysisText,
        parseError: parseError.message
      });
    }

    // Validate response structure
    if (!analysis.instruction || !analysis.buttonLocation) {
      console.error('Invalid Gemini response structure:', analysis);
      return res.status(500).json({
        error: 'Invalid AI response structure',
        details: 'Missing required fields: instruction or buttonLocation'
      });
    }

    // Return successful analysis
    return res.status(200).json({
      success: true,
      analysis: {
        instruction: analysis.instruction,
        buttonLocation: analysis.buttonLocation,
        currentStep: analysis.currentStep || '알 수 없음',
        confidence: analysis.confidence || 0.5,
        additionalGuidance: analysis.additionalGuidance || ''
      },
      metadata: {
        responseTime: responseTime,
        model: 'gemini-2.5-flash',
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('Error in analyze-screen API:', error);

    // Handle specific error types
    if (error.message?.includes('API key')) {
      return res.status(500).json({
        error: 'API authentication failed',
        details: 'Invalid or missing Gemini API key'
      });
    }

    if (error.message?.includes('quota') || error.message?.includes('rate limit')) {
      return res.status(429).json({
        error: 'API rate limit exceeded',
        details: 'Please try again in a few moments'
      });
    }

    // Generic error response
    return res.status(500).json({
      error: 'Internal server error',
      details: error.message || 'Unknown error occurred'
    });
  }
}
