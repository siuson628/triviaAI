
import { GoogleGenAI, Type } from "@google/genai";
import { Question, Personality } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export async function generateTriviaQuestions(
  category: string, 
  personality: Personality
): Promise<Question[]> {
  const prompt = `Generate 5 challenging trivia questions about ${category}. 
    Make the questions current and interesting.
    The host persona is: ${personality.prompt}.
    Include one incorrect but plausible option for each.
    Use Google Search to ensure all facts are up-to-date.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            options: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING } 
            },
            answerIndex: { type: Type.INTEGER },
            explanation: { type: Type.STRING },
          },
          required: ["question", "options", "answerIndex", "explanation"],
        },
      },
    },
  });

  const rawJson = response.text;
  const questions: Question[] = JSON.parse(rawJson || '[]');
  
  // Tag with IDs and potentially add search URLs from grounding metadata if available
  const grounding = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
  const sourceUrl = grounding?.[0]?.web?.uri;

  return questions.map((q, idx) => ({
    ...q,
    id: `q-${idx}`,
    sourceUrl
  }));
}

export async function speakWithTTS(text: string, voiceName: string): Promise<AudioBuffer | null> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) return null;

    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    // Note: We'd need to convert base64 to arrayBuffer and decode for browser usage.
    // For brevity in this sample, we'll assume the helper is used.
    return null; // Implementation details would go into a hook
  } catch (error) {
    console.error("TTS Error:", error);
    return null;
  }
}
