import React, { useState, useEffect } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Upload, Image as ImageIcon, Loader2, Sparkles, Target, MessageCircle, X, Send } from 'lucide-react';

const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY });
const FEEDBACK_SCRIPT_URL = import.meta.env.VITE_FEEDBACK_SCRIPT_URL || '';
const FEEDBACK_STORAGE_KEY = 'ai-color-changer-feedback';

interface FeedbackEntry {
  name: string;
  type: 'feature' | 'improvement';
  message: string;
  timestamp: string;
}

export default function App() {
  const [baseImage, setBaseImage] = useState<File | null>(null);
  const [textureImage, setTextureImage] = useState<File | null>(null);
  const [baseImagePreview, setBaseImagePreview] = useState<string | null>(null);
  const [textureImagePreview, setTextureImagePreview] = useState<string | null>(null);
  const [targetObject, setTargetObject] = useState<string>('bed');
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [fbName, setFbName] = useState('');
  const [fbType, setFbType] = useState<'feature' | 'improvement'>('feature');
  const [fbMessage, setFbMessage] = useState('');
  const [fbSubmitting, setFbSubmitting] = useState(false);
  const [fbSuccess, setFbSuccess] = useState(false);
  const [showFeedbackList, setShowFeedbackList] = useState(false);
  const [feedbackList, setFeedbackList] = useState<FeedbackEntry[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem(FEEDBACK_STORAGE_KEY);
    if (stored) setFeedbackList(JSON.parse(stored));
  }, []);

  const submitFeedback = async () => {
    if (!fbName.trim() || !fbMessage.trim()) return;
    setFbSubmitting(true);
    const entry: FeedbackEntry = {
      name: fbName.trim(),
      type: fbType,
      message: fbMessage.trim(),
      timestamp: new Date().toISOString(),
    };
    const updated = [...feedbackList, entry];
    setFeedbackList(updated);
    localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(updated));
    if (FEEDBACK_SCRIPT_URL) {
      try {
        await fetch(FEEDBACK_SCRIPT_URL, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(entry),
        });
      } catch (e) {
        console.warn('Google Sheets 전송 실패:', e);
      }
    }
    setFbSubmitting(false);
    setFbSuccess(true);
    setTimeout(() => {
      setFbSuccess(false);
      setShowFeedbackModal(false);
      setFbName('');
      setFbMessage('');
      setFbType('feature');
    }, 1500);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'base' | 'texture') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      if (type === 'base') {
        setBaseImage(file);
        setBaseImagePreview(reader.result as string);
      } else {
        setTextureImage(file);
        setTextureImagePreview(reader.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64String = reader.result as string;
        const base64Data = base64String.split(',')[1];
        resolve(base64Data);
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const generateImage = async () => {
    if (!baseImage || !textureImage) {
      setError('Please upload both images.');
      return;
    }
    if (!targetObject.trim()) {
      setError('Please specify the target object.');
      return;
    }

    setIsGenerating(true);
    setError(null);
    setResultImage(null);

    try {
      const baseBase64 = await fileToBase64(baseImage);
      const textureBase64 = await fileToBase64(textureImage);

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              inlineData: {
                data: baseBase64,
                mimeType: baseImage.type,
              },
            },
            {
              inlineData: {
                data: textureBase64,
                mimeType: textureImage.type,
              },
            },
            {
              text: `Change the color of the ${targetObject} in the first image to exactly match the color of the texture in the second image. Keep the rest of the image exactly the same.`,
            },
          ],
        },
      });

      let foundImage = false;
      if (response.candidates && response.candidates.length > 0) {
        for (const part of response.candidates[0].content!.parts!) {
          if (part.inlineData) {
            const imageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
            setResultImage(imageUrl);
            foundImage = true;
            break;
          }
        }
      }

      if (!foundImage) {
        setError('No image was generated. Please try again.');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An error occurred while generating the image.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 p-8 font-sans">
      <div className="max-w-5xl mx-auto space-y-12">
        <header className="text-center space-y-4 pt-8">
          <h1 className="text-4xl font-semibold tracking-tight text-stone-800">AI Object Color Changer</h1>
          <p className="text-stone-500 max-w-2xl mx-auto">
            Upload an image, specify the object you want to change, and provide a reference texture. Our AI will seamlessly apply the new color/texture.
          </p>
        </header>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-stone-200 max-w-2xl mx-auto">
          <label className="block text-sm font-medium text-stone-700 mb-2">
            What object do you want to change?
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Target className="h-5 w-5 text-stone-400" />
            </div>
            <input
              type="text"
              value={targetObject}
              onChange={(e) => setTargetObject(e.target.value)}
              placeholder="e.g., bed, sofa, shirt, curtain..."
              className="block w-full pl-10 pr-3 py-3 border border-stone-300 rounded-xl leading-5 bg-stone-50 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-stone-500 focus:border-stone-500 sm:text-sm transition-colors"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <h2 className="text-lg font-medium text-stone-700">1. Original Image</h2>
            <label className="block w-full aspect-square md:aspect-[4/3] border-2 border-dashed border-stone-300 rounded-2xl overflow-hidden hover:border-stone-400 transition-colors cursor-pointer bg-white relative group">
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleImageUpload(e, 'base')}
              />
              {baseImagePreview ? (
                <img src={baseImagePreview} alt="Base preview" className="w-full h-full object-cover" />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-stone-400 group-hover:text-stone-500">
                  <Upload className="w-8 h-8 mb-2" />
                  <span className="text-sm font-medium">Click to upload image</span>
                </div>
              )}
            </label>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-medium text-stone-700">2. Reference Texture</h2>
            <label className="block w-full aspect-square md:aspect-[4/3] border-2 border-dashed border-stone-300 rounded-2xl overflow-hidden hover:border-stone-400 transition-colors cursor-pointer bg-white relative group">
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleImageUpload(e, 'texture')}
              />
              {textureImagePreview ? (
                <img src={textureImagePreview} alt="Texture preview" className="w-full h-full object-cover" />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-stone-400 group-hover:text-stone-500">
                  <ImageIcon className="w-8 h-8 mb-2" />
                  <span className="text-sm font-medium">Click to upload texture</span>
                </div>
              )}
            </label>
          </div>
        </div>

        <div className="flex flex-col items-center space-y-4">
          <button
            onClick={generateImage}
            disabled={!baseImage || !textureImage || !targetObject.trim() || isGenerating}
            className={`flex items-center space-x-2 px-8 py-4 rounded-full font-medium text-white transition-all ${
              !baseImage || !textureImage || !targetObject.trim() || isGenerating
                ? 'bg-stone-300 cursor-not-allowed'
                : 'bg-stone-900 hover:bg-stone-800 hover:shadow-md active:scale-95'
            }`}
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Processing Image...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                <span>Change Color</span>
              </>
            )}
          </button>

          {error && (
            <p className="text-red-500 text-sm font-medium">{error}</p>
          )}
        </div>

        {resultImage && (
          <div className="space-y-6 pt-8 border-t border-stone-200">
            <h2 className="text-2xl font-semibold text-center text-stone-800">Result</h2>
            <div className="max-w-3xl mx-auto rounded-2xl overflow-hidden shadow-lg border border-stone-200 bg-white">
              <img src={resultImage} alt="Generated result" className="w-full h-auto" />
            </div>
            <div className="flex justify-center">
               <a
                 href={resultImage}
                 download="edited-image.png"
                 className="text-stone-500 hover:text-stone-800 underline text-sm font-medium"
               >
                 Download Image
               </a>
            </div>
          </div>
        )}

        {/* Feedback floating button */}
        <button
          onClick={() => setShowFeedbackModal(true)}
          className="fixed bottom-6 right-6 bg-stone-900 text-white p-4 rounded-full shadow-lg hover:bg-stone-800 hover:shadow-xl transition-all active:scale-95 z-40"
          title="피드백 보내기"
        >
          <MessageCircle className="w-6 h-6" />
        </button>

        {/* Admin: feedback list toggle (bottom-left) */}
        <button
          onClick={() => setShowFeedbackList(!showFeedbackList)}
          className="fixed bottom-6 left-6 text-stone-400 hover:text-stone-600 text-xs underline z-40"
        >
          {showFeedbackList ? '닫기' : `피드백 목록 (${feedbackList.length})`}
        </button>

        {/* Feedback list panel */}
        {showFeedbackList && feedbackList.length > 0 && (
          <div className="fixed bottom-14 left-6 w-96 max-h-96 overflow-y-auto bg-white border border-stone-200 rounded-2xl shadow-xl z-50 p-4 space-y-3">
            <h3 className="font-semibold text-stone-800 text-sm">받은 피드백</h3>
            {feedbackList.map((fb, i) => (
              <div key={i} className="border border-stone-100 rounded-xl p-3 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-sm text-stone-700">{fb.name}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${fb.type === 'feature' ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-600'}`}>
                    {fb.type === 'feature' ? '기능 요청' : '개선 요청'}
                  </span>
                </div>
                <p className="text-sm text-stone-600">{fb.message}</p>
                <p className="text-xs text-stone-400">{new Date(fb.timestamp).toLocaleString('ko-KR')}</p>
              </div>
            ))}
          </div>
        )}

        {/* Feedback modal */}
        {showFeedbackModal && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => !fbSubmitting && setShowFeedbackModal(false)}>
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-5" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-stone-800">피드백 보내기</h2>
                <button onClick={() => setShowFeedbackModal(false)} className="text-stone-400 hover:text-stone-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {fbSuccess ? (
                <div className="text-center py-8 space-y-2">
                  <div className="text-3xl">&#10003;</div>
                  <p className="text-stone-600 font-medium">감사합니다! 피드백이 전송되었습니다.</p>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-sm font-medium text-stone-700 mb-1">이름</label>
                    <input
                      type="text"
                      value={fbName}
                      onChange={(e) => setFbName(e.target.value)}
                      placeholder="이름을 입력해주세요"
                      className="w-full px-3 py-2.5 border border-stone-300 rounded-xl bg-stone-50 text-sm focus:outline-none focus:ring-2 focus:ring-stone-500 focus:border-stone-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-stone-700 mb-2">유형</label>
                    <div className="flex gap-3">
                      <button
                        onClick={() => setFbType('feature')}
                        className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-colors ${
                          fbType === 'feature'
                            ? 'bg-blue-50 border-blue-200 text-blue-700'
                            : 'bg-white border-stone-200 text-stone-500 hover:border-stone-300'
                        }`}
                      >
                        이런 기능이 필요해요
                      </button>
                      <button
                        onClick={() => setFbType('improvement')}
                        className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-colors ${
                          fbType === 'improvement'
                            ? 'bg-amber-50 border-amber-200 text-amber-700'
                            : 'bg-white border-stone-200 text-stone-500 hover:border-stone-300'
                        }`}
                      >
                        개선이 필요해요
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-stone-700 mb-1">내용</label>
                    <textarea
                      value={fbMessage}
                      onChange={(e) => setFbMessage(e.target.value)}
                      placeholder={fbType === 'feature' ? '어떤 기능이 있으면 좋을까요?' : '어떤 부분이 불편하거나 개선이 필요한가요?'}
                      rows={4}
                      className="w-full px-3 py-2.5 border border-stone-300 rounded-xl bg-stone-50 text-sm focus:outline-none focus:ring-2 focus:ring-stone-500 focus:border-stone-500 resize-none"
                    />
                  </div>

                  <button
                    onClick={submitFeedback}
                    disabled={!fbName.trim() || !fbMessage.trim() || fbSubmitting}
                    className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-medium text-white transition-all ${
                      !fbName.trim() || !fbMessage.trim() || fbSubmitting
                        ? 'bg-stone-300 cursor-not-allowed'
                        : 'bg-stone-900 hover:bg-stone-800 active:scale-[0.98]'
                    }`}
                  >
                    {fbSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>보내기</span>
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
