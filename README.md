# 19-ai-color-changer

## 개요
AI를 활용한 오브젝트 컬러 체인저. 원본 이미지에서 특정 오브젝트의 색상을 참조 텍스처 이미지의 색상으로 변경.

## 기술 스택
- **프론트엔드**: React + TypeScript + Tailwind CSS (Vite)
- **AI 모델**: Google Gemini (`gemini-2.5-flash-image`)
- **의존성**: `@google/genai`, `lucide-react`

## 사용 흐름
1. 변경할 오브젝트 입력 (예: bed, sofa, shirt)
2. 원본 이미지 업로드
3. 참조 텍스처/컬러 이미지 업로드
4. "Change Color" 클릭 → AI가 오브젝트 색상 변경

## 환경 설정
- `.env` 파일에 Gemini API 키 필요:
  ```
  VITE_GEMINI_API_KEY=your-api-key
  ```
- API 키 발급: https://aistudio.google.com/apikey

## 실행
```bash
cd 10-projects/19-ai-color-changer
npm run dev
```

## 비용
- Gemini API 무료 티어로 사용 가능
- 결제 정보 미등록 시 한도 초과해도 과금 없음 (에러만 발생)
