// ===== 전역 변수 =====
let stream = null;
let capturedImageData = null;

// ===== DOM 요소 =====
const videoPreview = document.getElementById('videoPreview');
const capturedImage = document.getElementById('capturedImage');
const startCameraBtn = document.getElementById('startCamera');
const captureBtn = document.getElementById('captureBtn');
const retakeBtn = document.getElementById('retakeBtn');
const status = document.getElementById('status');
const loading = document.getElementById('loading');
const guideBox = document.getElementById('guideBox');
const guideSteps = document.getElementById('guideSteps');
const readGuideBtn = document.getElementById('readGuideBtn');
const voiceBtn = document.getElementById('voiceBtn');
const voiceStatus = document.getElementById('voiceStatus');
const homeBtn = document.getElementById('homeBtn');
const progressSteps = document.getElementById('progressSteps');

// ===== 1. 카메라 기능 =====
startCameraBtn.addEventListener('click', async () => {
    try {
        status.textContent = '카메라를 시작하는 중...';
        
        // 모바일 최적화: 화면 크기에 따라 카메라 해상도 조정
        const isMobile = window.innerWidth <= 768;
        const videoConstraints = isMobile ? {
            facingMode: 'environment',
            width: { ideal: 1280 },
            height: { ideal: 720 }
        } : {
            facingMode: 'environment',
            width: { ideal: 1920 },
            height: { ideal: 1080 }
        };

        stream = await navigator.mediaDevices.getUserMedia({
            video: videoConstraints
        });
        
        videoPreview.srcObject = stream;
        videoPreview.style.display = 'block';
        capturedImage.style.display = 'none';

        startCameraBtn.style.display = 'none';
        captureBtn.disabled = false;
        captureBtn.style.display = 'block';

        // 홈 버튼 및 진행 단계 표시
        homeBtn.style.display = 'block';
        progressSteps.style.display = 'flex';
        updateProgressStep(1);  // 1단계 활성화

        status.textContent = '키오스크 화면을 비춰주세요 📸';
        
    } catch (error) {
        console.error('카메라 에러:', error);
        status.textContent = '❌ 카메라 접근 실패';
        alert('카메라를 사용할 수 없습니다. 브라우저 설정을 확인해주세요.');
    }
});

// ===== 2. 사진 촬영 기능 =====
captureBtn.addEventListener('click', () => {
    const canvas = document.createElement('canvas');
    canvas.width = videoPreview.videoWidth;
    canvas.height = videoPreview.videoHeight;

    const ctx = canvas.getContext('2d');
    ctx.drawImage(videoPreview, 0, 0);

    // 모바일 최적화: 이미지 압축률 조정
    const isMobile = window.innerWidth <= 768;
    const imageQuality = isMobile ? 0.7 : 0.8;
    capturedImageData = canvas.toDataURL('image/jpeg', imageQuality);

    capturedImage.src = capturedImageData;
    capturedImage.style.display = 'block';
    videoPreview.style.display = 'none';

    if (stream) {
        stream.getTracks().forEach(track => track.stop());
    }

    captureBtn.style.display = 'none';
    retakeBtn.style.display = 'block';

    updateProgressStep(2);  // 2단계 활성화
    status.textContent = '사진 촬영 완료! ✅';

    analyzeScreen();
});

// ===== 3. 다시 찍기 =====
retakeBtn.addEventListener('click', () => {
    capturedImage.style.display = 'none';
    retakeBtn.style.display = 'none';
    startCameraBtn.style.display = 'block';
    guideBox.style.display = 'none';
    capturedImageData = null;
    status.textContent = '👇 아래 \'카메라 켜기\' 버튼을 눌러주세요';
});

// ===== 4. AI 화면 분석 =====
async function analyzeScreen() {
    status.textContent = 'AI가 키오스크 화면을 분석하고 있어요... ⏳';
    loading.style.display = 'block';
    guideBox.style.display = 'none';

    try {
        // 캡처된 이미지가 없으면 에러
        if (!capturedImageData) {
            throw new Error('캡처된 이미지가 없습니다');
        }

        // Gemini API 호출
        const response = await fetch('/api/analyze-screen', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                image: capturedImageData,
                sessionId: Date.now().toString()
            })
        });

        if (!response.ok) {
            let errorMessage = `서버 에러: ${response.status}`;
            try {
                const errorData = await response.json();
                errorMessage = errorData.error || errorData.details || errorMessage;
            } catch (e) {
                // JSON 파싱 실패 시 기본 에러 메시지 사용
                console.error('Error response parsing failed:', e);
            }
            throw new Error(errorMessage);
        }

        const data = await response.json();

        // API 응답 확인
        if (!data.success || !data.analysis) {
            throw new Error('분석 결과를 받지 못했습니다');
        }

        console.log('분석 완료:', data.analysis);
        console.log('응답 시간:', data.metadata.responseTime + 'ms');

        // 분석 결과를 표시 형식에 맞게 변환
        const result = {
            screenType: data.analysis.currentStep || '키오스크',
            instruction: data.analysis.instruction,
            buttonLocation: data.analysis.buttonLocation,
            confidence: data.analysis.confidence,
            additionalGuidance: data.analysis.additionalGuidance
        };

        displayGuide(result);

    } catch (error) {
        console.error('❌ 분석 에러 상세:', error);
        console.error('에러 메시지:', error.message);
        console.error('에러 스택:', error.stack);
        status.textContent = '❌ 분석 실패';

        // 사용자에게 친절한 에러 메시지
        let errorMessage = '화면 분석에 실패했습니다. 다시 시도해주세요.';

        if (error.message.includes('401') || error.message.includes('Unauthorized')) {
            errorMessage = '로그인이 필요합니다. 다시 로그인해주세요.';
        } else if (error.message.includes('429') || error.message.includes('rate limit')) {
            errorMessage = '잠시 후 다시 시도해주세요. (요청이 많습니다)';
        } else if (error.message.includes('Unable to process input image')) {
            errorMessage = '이미지 처리에 실패했습니다. 더 밝은 곳에서 다시 촬영해주세요.';
            console.warn('💡 이미지 품질 문제 - 밝기나 해상도 확인 필요');
        } else if (error.message.includes('API') || error.message.includes('fetch')) {
            errorMessage = 'AI 서비스에 연결할 수 없습니다. 인터넷 연결을 확인해주세요.';
            console.warn('💡 네트워크 또는 API 키 문제');
        }

        alert(errorMessage);
        speak('죄송합니다. ' + errorMessage);

        // 디버깅용 추가 정보
        console.log('📸 이미지 크기:', capturedImageData ? Math.round(capturedImageData.length / 1024) + 'KB' : 'N/A');

    } finally {
        loading.style.display = 'none';
    }
}

// ===== 5. 가이드 표시 =====
function displayGuide(result) {
    updateProgressStep(3);  // 3단계 활성화
    status.textContent = `분석 완료! (${result.screenType}) ✨`;
    guideBox.style.display = 'block';

    // API 응답 형식에 맞게 가이드 표시
    let guideHTML = `
        <div class="guide-step" style="background: linear-gradient(135deg, #5B9BD5 0%, #4A7BA7 100%); color: white; padding: 25px; border-radius: 15px; margin-bottom: 15px; box-shadow: 0 4px 12px rgba(91, 155, 213, 0.3);">
            <div style="font-size: 24px; font-weight: bold; margin-bottom: 10px;">
                📍 다음 단계
            </div>
            <div style="font-size: 20px; line-height: 1.6;">
                ${result.instruction}
            </div>
        </div>
    `;

    // 추가 안내가 있으면 표시
    if (result.additionalGuidance) {
        guideHTML += `
            <div class="guide-step" style="background: #f0f4ff; border-left: 4px solid #667eea; padding: 20px; border-radius: 10px; margin-bottom: 15px;">
                <div style="font-size: 18px; color: #555;">
                    💡 ${result.additionalGuidance}
                </div>
            </div>
        `;
    }

    // 버튼 위치 시각화
    if (result.buttonLocation) {
        const locationMap = {
            'top-left': '왼쪽 위',
            'top-center': '위쪽 중앙',
            'top-right': '오른쪽 위',
            'middle-left': '왼쪽 중간',
            'middle-center': '중앙',
            'middle-right': '오른쪽 중간',
            'bottom-left': '왼쪽 아래',
            'bottom-center': '아래쪽 중앙',
            'bottom-right': '오른쪽 아래'
        };

        const locationText = locationMap[result.buttonLocation] || result.buttonLocation;

        guideHTML += `
            <div class="guide-step" style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 20px; border-radius: 10px;">
                <div style="font-size: 18px; color: #856404;">
                    👆 버튼 위치: <strong>${locationText}</strong>
                </div>
            </div>
        `;
    }

    // 신뢰도 표시 (낮으면 경고)
    if (result.confidence && result.confidence < 0.7) {
        guideHTML += `
            <div class="guide-step" style="background: #ffe6e6; border-left: 4px solid #ff6b6b; padding: 15px; border-radius: 10px; margin-top: 15px;">
                <div style="font-size: 16px; color: #c92a2a;">
                    ⚠️ 화면이 잘 보이지 않아요. 더 가까이서 찍어주세요.
                </div>
            </div>
        `;
    }

    guideSteps.innerHTML = guideHTML;

    // 음성으로 안내 읽어주기
    speak(result.instruction);
}

// ===== 6. 음성 읽기 (TTS) =====
readGuideBtn.addEventListener('click', () => {
    const steps = Array.from(guideSteps.querySelectorAll('.guide-step span:last-child'));
    const text = steps.map((el, i) => `${i + 1}번. ${el.textContent}`).join('. ');
    
    console.log('음성 읽기 시작:', text);
    
    if ('speechSynthesis' in window) {
        speechSynthesis.cancel();
        
        setTimeout(() => {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'ko-KR';
            utterance.rate = 0.8;
            utterance.pitch = 1.0;
            
            readGuideBtn.textContent = '🔊 읽는 중...';
            readGuideBtn.disabled = true;
            
            utterance.onend = () => {
                readGuideBtn.textContent = '🔊 음성으로 듣기';
                readGuideBtn.disabled = false;
            };
            
            utterance.onerror = (event) => {
                console.error('음성 에러:', event);
                readGuideBtn.textContent = '🔊 음성으로 듣기';
                readGuideBtn.disabled = false;
            };
            
            speechSynthesis.speak(utterance);
        }, 100);
    } else {
        alert('이 브라우저는 음성 기능을 지원하지 않습니다.');
    }
});

// ===== 7. 음성 인식 (STT) - 안전하게 처리 =====
let recognition = null;
let voiceRecognitionAvailable = false;

function initVoiceRecognition() {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        try {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            recognition = new SpeechRecognition();
            recognition.lang = 'ko-KR';
            recognition.continuous = false;
            recognition.interimResults = false;
            
            recognition.onstart = () => {
                voiceBtn.classList.add('listening');
                voiceStatus.textContent = '듣고 있어요... 말씀하세요 🎤';
                voiceStatus.style.color = '#ff6b6b';
            };
            
            recognition.onresult = (event) => {
                const transcript = event.results[0][0].transcript;
                voiceStatus.textContent = `"${transcript}" 을(를) 들었어요`;
                handleVoiceCommand(transcript);
            };
            
            recognition.onerror = (event) => {
                console.log('음성 인식 에러:', event.error);
                
                if (event.error === 'not-allowed') {
                    voiceStatus.textContent = '마이크 권한이 필요해요';
                    voiceRecognitionAvailable = false;
                } else {
                    voiceStatus.textContent = '다시 시도해주세요';
                }
                
                voiceBtn.classList.remove('listening');
            };
            
            recognition.onend = () => {
                voiceBtn.classList.remove('listening');
                if (voiceStatus.textContent === '듣고 있어요... 말씀하세요 🎤') {
                    voiceStatus.textContent = '버튼을 눌러 말씀하세요';
                    voiceStatus.style.color = '#999';
                }
            };
            
            voiceRecognitionAvailable = true;
            
        } catch (error) {
            console.log('음성 인식 초기화 실패:', error);
            voiceRecognitionAvailable = false;
        }
    } else {
        console.log('이 브라우저는 음성 인식을 지원하지 않습니다.');
        voiceRecognitionAvailable = false;
    }
}

// 음성 인식 초기화 시도
initVoiceRecognition();

// 마이크 버튼 클릭
voiceBtn.addEventListener('click', () => {
    if (!voiceRecognitionAvailable) {
        speak('죄송해요. 음성 인식을 사용할 수 없어요. 버튼을 눌러주세요.');
        return;
    }
    
    if (recognition) {
        try {
            recognition.start();
        } catch (error) {
            console.log('음성 인식 시작 에러:', error);
            if (error.message.includes('already started')) {
                // 이미 실행 중이면 무시
            } else {
                voiceStatus.textContent = '음성 인식을 시작할 수 없어요';
            }
        }
    }
});

// ===== 8. 음성 명령 처리 =====
function handleVoiceCommand(command) {
    const lowerCommand = command.toLowerCase();
    
    if (lowerCommand.includes('카메라') || lowerCommand.includes('촬영')) {
        startCameraBtn.click();
    } else if (lowerCommand.includes('사진') || lowerCommand.includes('찍')) {
        if (!captureBtn.disabled) captureBtn.click();
    } else if (lowerCommand.includes('다시') || lowerCommand.includes('재촬영')) {
        retakeBtn.click();
    } else if (lowerCommand.includes('읽') || lowerCommand.includes('들려')) {
        readGuideBtn.click();
    } else if (lowerCommand.includes('체험') || lowerCommand.includes('연습')) {
        practiceBtn.click();
    } else if (lowerCommand.includes('도와') || lowerCommand.includes('뭐야') || lowerCommand.includes('어떻게')) {
        speak('화면을 보여주시면 어떻게 사용하는지 알려드릴게요. 또는 체험하기 버튼을 눌러서 연습할 수 있어요.');
    } else {
        speak('죄송해요, 이해하지 못했어요. 카메라, 사진찍기, 체험하기 같은 명령어를 말씀해주세요.');
    }
}

// ===== 9. 음성 출력 헬퍼 함수 (개선된 Web Speech API) =====
async function speak(text) {
    // 이모지 제거 (음성으로 읽지 않도록)
    const textWithoutEmoji = text.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F1E6}-\u{1F1FF}\u{1F191}-\u{1F251}\u{1F004}\u{1F0CF}\u{1F170}-\u{1F171}\u{1F17E}-\u{1F17F}\u{1F18E}\u{3030}\u{2B50}\u{2B55}\u{2934}-\u{2935}\u{2B05}-\u{2B07}\u{2B1B}-\u{2B1C}\u{3297}\u{3299}\u{303D}\u{00A9}\u{00AE}\u{2122}\u{23F3}\u{24C2}\u{23E9}-\u{23EF}\u{25B6}\u{23F8}-\u{23FA}]/gu, '').trim();

    // 숫자 발음 수정
    const cleanedText = textWithoutEmoji.replace(/112/g, '일일이');

    // 브라우저 Web Speech API 사용 (최적화된 설정)
    if ('speechSynthesis' in window) {
        // 이전 음성 중단
        speechSynthesis.cancel();

        // 음성 목록 로드 대기 (iOS 호환성 개선)
        const voices = await new Promise((resolve) => {
            let voiceList = speechSynthesis.getVoices();
            if (voiceList.length > 0) {
                console.log(`✅ 음성 목록 즉시 로드됨 (${voiceList.length}개)`);
                resolve(voiceList);
            } else {
                console.log('⏳ 음성 목록 로드 대기 중...');
                speechSynthesis.onvoiceschanged = () => {
                    voiceList = speechSynthesis.getVoices();
                    console.log(`✅ 음성 목록 로드됨 (${voiceList.length}개)`);
                    resolve(voiceList);
                };

                // iOS용 타임아웃 (2초 후에도 로드 안 되면 빈 배열)
                setTimeout(() => {
                    if (voiceList.length === 0) {
                        voiceList = speechSynthesis.getVoices();
                        console.warn(`⚠️ 타임아웃: 음성 ${voiceList.length}개 강제 로드`);
                        resolve(voiceList);
                    }
                }, 2000);
            }
        });

        // 디버깅: 모든 사용 가능한 음성 출력
        console.log('📋 사용 가능한 모든 음성:');
        voices.forEach((voice, index) => {
            console.log(`  ${index + 1}. ${voice.name} (${voice.lang}) ${voice.default ? '[기본]' : ''}`);
        });

        // 한국어 음성만 필터링
        const koreanVoices = voices.filter(voice =>
            voice.lang.startsWith('ko') || voice.lang.includes('KR')
        );

        console.log(`🇰🇷 한국어 음성 ${koreanVoices.length}개 발견`);

        // 최적 음성 선택 (플랫폼별 우선순위)
        let selectedVoice = null;

        // 1순위: 고품질 여성 음성 (플랫폼별 최적화)
        const highQualityFemaleVoices = [
            '유나',            // iOS Yuna (한글) - 최우선! 젊고 친절한 여성
            'Yuna',            // iOS Yuna (영문)
            'Sandy',           // iOS 여성
            'Flo',             // iOS 여성
            'Shelley',         // iOS 여성
            'Google 한국의',   // Chrome 데스크톱
            'Heami',           // Microsoft
            'ko-KR-Wavenet',   // Google Cloud
            'ko-KR-Neural',    // Google Neural
            'Grandma',         // iOS 할머니 (낮은 우선순위)
        ];

        for (const voiceName of highQualityFemaleVoices) {
            selectedVoice = koreanVoices.find(v => v.name.includes(voiceName));
            if (selectedVoice) {
                console.log(`🎤 고품질 여성 음성 선택: ${selectedVoice.name}`);
                break;
            }
        }

        // 2순위: 일반 여성 음성
        if (!selectedVoice) {
            selectedVoice = koreanVoices.find(v =>
                v.name.toLowerCase().includes('female') ||
                v.name.includes('여성') ||
                v.name.includes('woman')
            );
            if (selectedVoice) {
                console.log(`🎤 여성 음성 선택: ${selectedVoice.name}`);
            }
        }

        // 3순위: Google/Microsoft 음성
        if (!selectedVoice) {
            selectedVoice = koreanVoices.find(v =>
                v.name.includes('Google') || v.name.includes('Microsoft')
            );
            if (selectedVoice) {
                console.log(`🎤 브랜드 음성 선택: ${selectedVoice.name}`);
            }
        }

        // 4순위: 첫 번째 한국어 음성 (단, 남성 음성 제외)
        if (!selectedVoice && koreanVoices.length > 0) {
            // 남성 음성 제외 (완전 목록)
            const maleVoices = [
                'Rocko',
                'Grandpa',     // 할아버지
                'Eddy',        // 남성
                'Reed',        // 남성
                'Male',
                '남성',
                'man'
            ];
            const nonMaleVoices = koreanVoices.filter(v =>
                !maleVoices.some(male => v.name.includes(male))
            );

            if (nonMaleVoices.length > 0) {
                selectedVoice = nonMaleVoices[0];
                console.log(`🎤 첫 번째 비남성 음성 선택: ${selectedVoice.name}`);
            } else {
                selectedVoice = koreanVoices[0];
                console.log(`🎤 기본 음성 선택 (남성 포함): ${selectedVoice.name}`);
            }
        }

        // 음성이 없으면 경고하되, 계속 진행 (iOS는 기본 음성 사용)
        if (!selectedVoice) {
            console.warn('⚠️ 한국어 음성을 찾을 수 없습니다. 기본 음성 사용');
            console.log('사용 가능한 음성:', voices.map(v => `${v.name} (${v.lang})`));

            // iOS의 경우 기본 음성 강제 사용
            const defaultVoice = voices.find(v => v.default);
            if (defaultVoice) {
                selectedVoice = defaultVoice;
                console.log(`🎤 기본 음성 강제 사용: ${defaultVoice.name}`);
            }
        }

        const utterance = new SpeechSynthesisUtterance(cleanedText);
        utterance.lang = 'ko-KR';

        // 시니어 친화적 설정 (자연스럽고 따뜻한 음성)
        utterance.rate = 0.95;  // 95% 속도 (조금 천천히, 자연스럽게)

        // 남성 음성(Rocko 등)을 여성처럼 들리게 pitch 조정
        if (selectedVoice && selectedVoice.name.includes('Rocko')) {
            utterance.pitch = 1.4; // Rocko는 더 높은 톤으로 (여성 느낌)
            console.log('⚠️ Rocko 남성 음성 → pitch 1.4로 조정');
        } else {
            utterance.pitch = 1.15; // 일반 여성 음성
        }

        utterance.volume = 1.0; // 최대 볼륨

        if (selectedVoice) {
            utterance.voice = selectedVoice;
            console.log(`🔊 최종 선택된 음성: ${selectedVoice.name} (${selectedVoice.lang})`);
        } else {
            console.log('🔊 음성 미지정 (시스템 기본값 사용)');
        }

        // 음성 재생
        speechSynthesis.speak(utterance);

        // 이벤트 핸들러
        utterance.onstart = () => {
            console.log(`🔊 음성 재생 시작: ${cleanedText.substring(0, 50)}...`);
        };

        utterance.onend = () => {
            console.log('✅ 음성 안내 완료');
        };

        utterance.onerror = (event) => {
            console.error('❌ 음성 재생 오류:', event.error);
        };

    } else {
        console.error('❌ 이 브라우저는 음성 기능을 지원하지 않습니다');
        alert('음성 안내를 사용할 수 없습니다. 최신 브라우저를 사용해주세요.');
    }
}

// ===== 10. 초기 안내 =====
window.addEventListener('load', () => {
    speak('안녕하세요. 화면을 보여주시면 도와드릴게요.');
});

// ===== 11. 파일 업로드 기능 =====
document.getElementById('fileInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        status.textContent = '이미지를 불러오는 중...';
        
        const reader = new FileReader();
        reader.onload = (event) => {
            capturedImageData = event.target.result;
            
            capturedImage.src = capturedImageData;
            capturedImage.style.display = 'block';
            videoPreview.style.display = 'none';
            
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
            }
            
            startCameraBtn.style.display = 'none';
            captureBtn.style.display = 'none';
            retakeBtn.style.display = 'block';
            
            status.textContent = '이미지 업로드 완료! ✅';
            
            analyzeScreen();
        };
        reader.readAsDataURL(file);
    }
});

// ===== 12. 가상 키오스크 체험 기능 =====
const practiceBtn = document.getElementById('practiceBtn');
const practiceModal = document.getElementById('practiceModal');
const closeModal = document.getElementById('closeModal');
const practiceStep = document.getElementById('practiceStep');
const prevPracticeBtn = document.getElementById('prevPracticeBtn');
const nextPracticeBtn = document.getElementById('nextPracticeBtn');
const practiceProgress = document.getElementById('practiceProgress');

const practiceScenarios = {
    cafe: {
        name: '☕ 카페 음료 주문',
        icon: '☕',
        steps: [
            {
                title: '첫번째 단계: 음료 선택',
                image: '☕',
                description: '원하시는 음료를 선택해주세요',
                guide: [
                    '화면에서 음료 메뉴판을 보세요',
                    '"아메리카노"를 찾아서 눌러주세요',
                    '메뉴를 누르면 다음 화면으로 넘어갑니다'
                ]
            },
            {
                title: '두번째 단계: 사이즈 선택',
                image: '🥤',
                description: '음료 크기를 선택해주세요',
                guide: [
                    '화면에 세 가지 사이즈가 나타납니다',
                    '"톨(Tall)" 크기를 선택하세요',
                    '사이즈 버튼을 눌러주세요'
                ]
            },
            {
                title: '세번째 단계: 결제하기',
                image: '💳',
                description: '결제 방법을 선택해주세요',
                guide: [
                    '화면 하단의 "주문하기" 버튼을 누르세요',
                    '"카드 결제"를 선택하세요',
                    '카드를 리더기에 대주세요'
                ]
            }
        ]
    },
    burger: {
        name: '🍔 햄버거 가게 주문',
        icon: '🍔',
        steps: [
            {
                title: '첫번째 단계: 메뉴 선택',
                image: '🍔',
                description: '원하시는 세트를 선택해주세요',
                guide: [
                    '화면 중앙에 있는 메뉴판을 보세요',
                    '"불고기 버거 세트"를 찾아 눌러주세요',
                    '메뉴 사진을 손가락으로 눌러주세요'
                ]
            },
            {
                title: '두번째 단계: 세트 구성',
                image: '🍟',
                description: '음료와 사이드를 선택해주세요',
                guide: [
                    '음료 선택 화면이 나타납니다',
                    '"콜라"를 선택하세요',
                    '사이드는 "감자튀김"을 선택하세요'
                ]
            },
            {
                title: '세번째 단계: 결제하기',
                image: '💳',
                description: '결제 방법을 선택해주세요',
                guide: [
                    '"주문 완료" 버튼을 누르세요',
                    '"카드 결제"를 선택하세요',
                    '카드를 리더기에 꽂아주세요'
                ]
            }
        ]
    },
    bus: {
        name: '🚌 버스표 예매',
        icon: '🚌',
        steps: [
            {
                title: '첫번째 단계: 출발지와 도착지',
                image: '🚌',
                description: '어디로 가실 건가요?',
                guide: [
                    '화면에서 "출발지"를 먼저 선택하세요',
                    '예를 들어 "서울"을 누르세요',
                    '그 다음 "도착지"에서 "부산"을 선택하세요'
                ]
            },
            {
                title: '두번째 단계: 날짜와 시간',
                image: '📅',
                description: '언제 출발하실 건가요?',
                guide: [
                    '달력에서 원하시는 날짜를 선택하세요',
                    '시간대 목록에서 편한 시간을 고르세요',
                    '"좌석 선택" 버튼을 누르세요'
                ]
            },
            {
                title: '세번째 단계: 결제하기',
                image: '💳',
                description: '결제를 진행해주세요',
                guide: [
                    '좌석을 선택하세요',
                    '"예매하기" 버튼을 누르세요',
                    '카드를 리더기에 대주세요'
                ]
            }
        ]
    },
    hospital: {
        name: '🏥 병원 접수',
        icon: '🏥',
        steps: [
            {
                title: '첫번째 단계: 진료과 선택',
                image: '🏥',
                description: '어느 과를 방문하시나요?',
                guide: [
                    '화면에서 진료과 목록을 보세요',
                    '예를 들어 "내과"를 선택하세요',
                    '진료과 버튼을 눌러주세요'
                ]
            },
            {
                title: '두번째 단계: 환자 정보 입력',
                image: '👤',
                description: '환자 정보를 입력해주세요',
                guide: [
                    '"주민등록번호 뒷자리"를 입력하세요',
                    '또는 "진료카드"를 리더기에 대세요',
                    '"확인" 버튼을 누르세요'
                ]
            },
            {
                title: '세번째 단계: 접수 완료',
                image: '✅',
                description: '접수증을 받아가세요',
                guide: [
                    '증상을 간단히 선택하세요',
                    '"접수하기" 버튼을 누르세요',
                    '아래쪽에서 접수증이 나옵니다'
                ]
            }
        ]
    },
    bank: {
        name: '🏦 은행 ATM',
        icon: '🏦',
        steps: [
            {
                title: '첫번째 단계: 거래 종류 선택',
                image: '🏦',
                description: '어떤 거래를 하시겠어요?',
                guide: [
                    '화면 중앙에 거래 메뉴가 나타납니다',
                    '"출금", "입금", "이체", "공과금 납부" 중 선택하세요',
                    '예를 들어 "출금" 버튼을 눌러주세요'
                ]
            },
            {
                title: '두번째 단계: 금액 입력',
                image: '💰',
                description: '얼마를 출금하시겠어요?',
                guide: [
                    '화면에 나타난 금액 버튼을 보세요',
                    '"5만원", "10만원", "직접입력" 중 선택하세요',
                    '원하는 금액 버튼을 눌러주세요'
                ]
            },
            {
                title: '세번째 단계: 확인 및 수령',
                image: '💵',
                description: '거래를 확인하고 현금을 받으세요',
                guide: [
                    '화면에서 금액을 다시 확인하세요',
                    '"확인" 버튼을 눌러주세요',
                    '아래쪽 출구에서 현금과 카드를 받으세요'
                ]
            },
            {
                title: '⚠️ 보이스피싱 주의하세요!',
                image: '🚨',
                description: '이런 전화는 100% 사기입니다',
                guide: [
                    '📞 전화로 ATM 조작을 시키면 무조건 사기입니다',
                    '🏦 은행·경찰·검찰은 전화로 돈 이체를 요구하지 않습니다',
                    '❌ 모르는 사람 계좌로 절대 이체하지 마세요',
                    '✅ 의심되면 꼭 가족이나 일일이에 먼저 전화하세요'
                ]
            }
        ]
    },
    cinema: {
        name: '🎬 영화관 예매',
        icon: '🎬',
        steps: [
            {
                title: '첫번째 단계: 영화 선택',
                image: '🎬',
                description: '보고 싶은 영화를 고르세요',
                guide: [
                    '화면에 상영 중인 영화 목록이 나옵니다',
                    '영화 포스터를 보고 선택하세요',
                    '원하는 영화를 손가락으로 눌러주세요'
                ]
            },
            {
                title: '두번째 단계: 시간대 선택',
                image: '🕐',
                description: '언제 보실 건가요?',
                guide: [
                    '날짜를 먼저 선택하세요 (오늘, 내일 등)',
                    '그 다음 상영 시간을 선택하세요',
                    '원하는 시간대 버튼을 눌러주세요'
                ]
            },
            {
                title: '세번째 단계: 좌석 선택',
                image: '💺',
                description: '어디에 앉으실래요?',
                guide: [
                    '화면에 좌석 배치도가 나옵니다',
                    '빨간색은 이미 예매된 좌석입니다',
                    '흰색 좌석 중 원하는 곳을 눌러주세요'
                ]
            },
            {
                title: '네번째 단계: 할인 및 결제',
                image: '💳',
                description: '할인을 받고 결제하세요',
                guide: [
                    '"경로우대(시니어 할인)" 버튼을 누르세요',
                    '할인된 금액을 확인하세요',
                    '"카드 결제" 후 카드를 리더기에 대세요'
                ]
            }
        ]
    }
};

let selectedScenario = 'burger';
let currentPracticeStep = 0;

practiceBtn.addEventListener('click', () => {
    showScenarioSelection();
});

function showScenarioSelection() {
    practiceModal.style.display = 'block';

    practiceStep.innerHTML = `
        <h2 style="color: #5B9BD5; font-size: 20px; margin-bottom: 15px;">어떤 키오스크를 연습하시겠어요?</h2>

        <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; max-width: 500px; margin: 0 auto;">
            <button onclick="startScenario('cafe')" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; border: none; border-radius: 15px; padding: 30px 20px; font-size: 20px; cursor: pointer; transition: transform 0.2s;">
                <div style="font-size: 50px; margin-bottom: 10px;">☕</div>
                <div>카페<br>음료 주문</div>
            </button>

            <button onclick="startScenario('burger')" style="background: linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%); color: #333; border: none; border-radius: 15px; padding: 30px 20px; font-size: 20px; cursor: pointer; transition: transform 0.2s;">
                <div style="font-size: 50px; margin-bottom: 10px;">🍔</div>
                <div>햄버거 가게<br>주문</div>
            </button>

            <button onclick="startScenario('bus')" style="background: linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%); color: #333; border: none; border-radius: 15px; padding: 30px 20px; font-size: 20px; cursor: pointer; transition: transform 0.2s;">
                <div style="font-size: 50px; margin-bottom: 10px;">🚌</div>
                <div>버스표<br>예매</div>
            </button>

            <button onclick="startScenario('hospital')" style="background: linear-gradient(135deg, #d299c2 0%, #fef9d7 100%); color: #333; border: none; border-radius: 15px; padding: 30px 20px; font-size: 20px; cursor: pointer; transition: transform 0.2s;">
                <div style="font-size: 50px; margin-bottom: 10px;">🏥</div>
                <div>병원<br>접수</div>
            </button>

            <button onclick="startScenario('bank')" style="background: linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%); color: #333; border: none; border-radius: 15px; padding: 30px 20px; font-size: 20px; cursor: pointer; transition: transform 0.2s;">
                <div style="font-size: 50px; margin-bottom: 10px;">🏦</div>
                <div>은행 ATM<br>출금/이체</div>
            </button>

            <button onclick="startScenario('cinema')" style="background: linear-gradient(135deg, #fa709a 0%, #fee140 100%); color: #333; border: none; border-radius: 15px; padding: 30px 20px; font-size: 20px; cursor: pointer; transition: transform 0.2s;">
                <div style="font-size: 50px; margin-bottom: 10px;">🎬</div>
                <div>영화관<br>예매</div>
            </button>
        </div>
    `;

    prevPracticeBtn.style.display = 'none';
    nextPracticeBtn.style.display = 'none';
    practiceProgress.style.display = 'none';

    speak('어떤 키오스크를 연습하시겠어요? 원하시는 종류를 선택해주세요.');
}

window.startScenario = function(scenarioType) {
    selectedScenario = scenarioType;
    currentPracticeStep = 0;
    
    prevPracticeBtn.style.display = 'block';
    nextPracticeBtn.style.display = 'block';
    practiceProgress.style.display = 'block';
    
    showPracticeStep();
    speak(`${practiceScenarios[scenarioType].name} 체험을 시작합니다. 천천히 따라해보세요.`);
};

closeModal.addEventListener('click', () => {
    practiceModal.style.display = 'none';
    speechSynthesis.cancel();
});

practiceModal.addEventListener('click', (e) => {
    if (e.target === practiceModal) {
        practiceModal.style.display = 'none';
        speechSynthesis.cancel();
    }
});

function showPracticeStep() {
    const scenario = practiceScenarios[selectedScenario].steps[currentPracticeStep];
    
    practiceStep.innerHTML = `
        <div style="font-size: 80px; margin-bottom: 20px;">${scenario.image}</div>
        <h3 style="color: #333; font-size: 24px; margin-bottom: 15px;">${scenario.title}</h3>
        <p style="color: #666; font-size: 18px; margin-bottom: 20px;">${scenario.description}</p>
        
        <div style="background: #f8f9fa; border-radius: 15px; padding: 20px; margin: 20px 0; text-align: left;">
            <h4 style="color: #667eea; margin: 0 0 15px 0; font-size: 20px;">📋 따라하세요:</h4>
            ${scenario.guide.map((step, i) => `
                <div style="background: white; padding: 15px; border-radius: 10px; margin-bottom: 10px; border-left: 4px solid #667eea;">
                    <span style="display: inline-block; width: 30px; height: 30px; background: #667eea; color: white; border-radius: 50%; text-align: center; line-height: 30px; margin-right: 10px; font-weight: bold;">${i + 1}</span>
                    <span style="font-size: 18px;">${step}</span>
                </div>
            `).join('')}
        </div>
        
        <button onclick="speakPracticeGuide()" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border: none; border-radius: 15px; padding: 15px 30px; font-size: 18px; cursor: pointer; margin-top: 15px;">
            🔊 음성으로 듣기
        </button>
    `;
    
    practiceProgress.textContent = `${currentPracticeStep + 1} / ${practiceScenarios[selectedScenario].steps.length}`;
    
    prevPracticeBtn.disabled = currentPracticeStep === 0;
    prevPracticeBtn.style.opacity = currentPracticeStep === 0 ? '0.5' : '1';
    
    if (currentPracticeStep === practiceScenarios[selectedScenario].steps.length - 1) {
        nextPracticeBtn.textContent = '완료 ✅';
    } else {
        nextPracticeBtn.textContent = '다음 ▶️';
    }
    
    const guideText = scenario.guide.join('. ');
    speak(`${scenario.title}. ${guideText}`);
}

prevPracticeBtn.addEventListener('click', () => {
    if (currentPracticeStep > 0) {
        currentPracticeStep--;
        showPracticeStep();
    }
});

nextPracticeBtn.addEventListener('click', () => {
    if (currentPracticeStep < practiceScenarios[selectedScenario].steps.length - 1) {
        currentPracticeStep++;
        showPracticeStep();
    } else {
        practiceModal.style.display = 'none';
        speak('체험을 완료하셨습니다! 이제 실제 키오스크에서도 자신있게 사용하실 수 있어요.');
        alert('🎉 체험 완료!\n\n이제 실제 키오스크에서도 자신있게 사용하실 수 있어요!');
    }
});

window.speakPracticeGuide = function() {
    const scenario = practiceScenarios[selectedScenario].steps[currentPracticeStep];
    const guideText = scenario.guide.join('. ');
    speak(`${scenario.title}. ${guideText}`);
};

// ===== UX 개선: 진행 단계 업데이트 =====
function updateProgressStep(step) {
    const steps = document.querySelectorAll('.step');
    steps.forEach((el, index) => {
        if (index + 1 <= step) {
            el.classList.add('active');
        } else {
            el.classList.remove('active');
        }
    });
}

// ===== UX 개선: 홈 버튼 기능 =====
homeBtn.addEventListener('click', () => {
    // 스트림 중지
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }

    // 초기화
    videoPreview.style.display = 'none';
    capturedImage.style.display = 'none';
    startCameraBtn.style.display = 'block';
    captureBtn.style.display = 'none';
    retakeBtn.style.display = 'none';
    guideBox.style.display = 'none';
    loading.style.display = 'none';
    homeBtn.style.display = 'none';
    progressSteps.style.display = 'none';

    capturedImageData = null;
    status.textContent = '👇 아래 \'카메라 켜기\' 버튼을 눌러주세요';

    speak('처음으로 돌아갑니다');
});
