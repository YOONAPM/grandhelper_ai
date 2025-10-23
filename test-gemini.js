import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

const apiKey = process.env.GEMINI_API_KEY;
console.log('API Key:', apiKey ? `${apiKey.substring(0, 10)}...` : 'Missing');

const genAI = new GoogleGenerativeAI(apiKey);

// 2025년 사용 가능한 모델들
const modelsToTest = [
  'gemini-2.0-flash-exp',
  'gemini-2.5-flash',
  'gemini-2.5-pro',
  'gemini-pro',
  'gemini-1.5-pro',
  'gemini-1.5-flash'
];

async function testModel(modelName) {
  try {
    console.log(`\n🔍 Testing: ${modelName}...`);
    const model = genAI.getGenerativeModel({ model: modelName });
    const result = await model.generateContent('Say hello in Korean');
    const text = result.response.text();
    console.log(`✅ ${modelName}: SUCCESS`);
    console.log(`   Response: ${text.substring(0, 50)}...`);
    return true;
  } catch (error) {
    console.log(`❌ ${modelName}: FAILED`);
    console.log(`   Error: ${error.message.substring(0, 100)}`);
    return false;
  }
}

async function main() {
  console.log('\n🚀 Testing Gemini Models for Vision API...\n');
  console.log('='.repeat(60));

  for (const modelName of modelsToTest) {
    await testModel(modelName);
    await new Promise(resolve => setTimeout(resolve, 1000)); // 1초 대기
  }

  console.log('\n' + '='.repeat(60));
  console.log('\n✨ Test complete!\n');
}

main();
