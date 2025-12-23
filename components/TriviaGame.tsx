
import React, { useState, useEffect, useRef } from 'react';
import { GameState } from '../types';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { createPcmBlob, decode, decodeAudioData } from '../services/audioUtils';

interface TriviaGameProps {
  gameState: GameState;
  onAnswer: (correct: boolean) => void;
  onReset: () => void;
}

const TriviaGame: React.FC<TriviaGameProps> = ({ gameState, onAnswer, onReset }) => {
  const { currentQuestionIndex, questions, personality, mode } = gameState;
  const currentQuestion = questions[currentQuestionIndex];
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; show: boolean } | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [transcription, setTranscription] = useState('');

  // Live API Refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const sessionPromiseRef = useRef<any>(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  // Init Audio for Live API
  useEffect(() => {
    if (mode === 'voice' && personality) {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      
      const setupSession = async () => {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
        outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        
        sessionPromiseRef.current = ai.live.connect({
          model: 'gemini-2.5-flash-native-audio-preview-09-2025',
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: personality.voice } }
            },
            systemInstruction: `You are hosting a trivia game. Your personality is: ${personality.prompt}. 
              The current question is: ${currentQuestion.question}. 
              The options are: ${currentQuestion.options.join(', ')}. 
              The correct answer is index ${currentQuestion.answerIndex}.
              React to the user's answers and keep the game moving. Be very short and punchy.`,
            inputAudioTranscription: {},
            outputAudioTranscription: {},
          },
          callbacks: {
            onopen: () => {
              const source = audioContextRef.current!.createMediaStreamSource(stream);
              const scriptProcessor = audioContextRef.current!.createScriptProcessor(4096, 1, 1);
              
              scriptProcessor.onaudioprocess = (e) => {
                if (!isListening) return;
                const inputData = e.inputBuffer.getChannelData(0);
                const pcmBlob = createPcmBlob(inputData);
                sessionPromiseRef.current?.then((session: any) => {
                  session.sendRealtimeInput({ media: pcmBlob });
                });
              };
              
              source.connect(scriptProcessor);
              scriptProcessor.connect(audioContextRef.current!.destination);
              setIsListening(true);
            },
            onmessage: async (message: LiveServerMessage) => {
              const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
              if (base64Audio && outputAudioContextRef.current) {
                const ctx = outputAudioContextRef.current;
                nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
                const buffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
                const source = ctx.createBufferSource();
                source.buffer = buffer;
                source.connect(ctx.destination);
                source.start(nextStartTimeRef.current);
                nextStartTimeRef.current += buffer.duration;
                sourcesRef.current.add(source);
              }
              
              if (message.serverContent?.inputTranscription) {
                setTranscription(prev => prev + message.serverContent?.inputTranscription?.text);
              }
            },
            onclose: () => setIsListening(false),
            onerror: (e) => console.error("Live API Error", e),
          }
        });
      };

      setupSession();
    }

    return () => {
      // Cleanup
      sessionPromiseRef.current?.then((s: any) => s.close());
      audioContextRef.current?.close();
      outputAudioContextRef.current?.close();
    };
  }, [mode, personality, currentQuestionIndex]);

  const handleOptionSelect = (idx: number) => {
    if (feedback?.show) return;
    const isCorrect = idx === currentQuestion.answerIndex;
    setFeedback({ isCorrect, show: true });

    setTimeout(() => {
      setFeedback(null);
      onAnswer(isCorrect);
    }, 2500);
  };

  if (!currentQuestion) return null;

  return (
    <div className="flex flex-col gap-8">
      {/* Game Header */}
      <div className="flex justify-between items-center bg-slate-900 p-6 rounded-2xl border border-slate-800">
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 ${personality?.color} rounded-full flex items-center justify-center text-2xl shadow-xl`}>
            {personality?.icon}
          </div>
          <div>
            <h4 className="font-bold text-slate-200">{personality?.name}</h4>
            <div className="flex gap-1">
              {questions.map((_, i) => (
                <div 
                  key={i} 
                  className={`h-1.5 w-6 rounded-full transition-all duration-500 ${
                    i < currentQuestionIndex ? 'bg-emerald-500' : i === currentQuestionIndex ? 'bg-cyan-500 w-10 animate-pulse' : 'bg-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-sm text-slate-500 uppercase tracking-widest font-bold">Score</div>
          <div className="text-3xl bungee text-cyan-400">{gameState.score}</div>
        </div>
      </div>

      {/* Main Game Stage */}
      <div className="relative min-h-[400px] flex flex-col items-center justify-center p-8 glass rounded-3xl border-slate-800 overflow-hidden">
        {feedback?.show && (
          <div className={`absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-300`}>
            <div className="text-center space-y-4 animate-in zoom-in duration-300">
              <div className={`text-9xl ${feedback.isCorrect ? 'scale-110 drop-shadow-[0_0_20px_rgba(16,185,129,0.5)]' : ''}`}>
                {feedback.isCorrect ? '✅' : '❌'}
              </div>
              <h3 className={`text-4xl bungee ${feedback.isCorrect ? 'text-emerald-400' : 'text-rose-400'}`}>
                {feedback.isCorrect ? 'CORRECT!' : 'NOT QUITE...'}
              </h3>
              <p className="text-slate-300 max-w-sm mx-auto italic">{currentQuestion.explanation}</p>
            </div>
          </div>
        )}

        <div className="space-y-8 w-full max-w-2xl text-center relative z-10">
          <h2 className="text-2xl md:text-3xl font-bold leading-tight">
            {currentQuestion.question}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentQuestion.options.map((opt, i) => (
              <button
                key={i}
                onClick={() => handleOptionSelect(i)}
                className="group relative p-6 bg-slate-900/50 hover:bg-slate-800 border border-slate-800 rounded-2xl transition-all duration-300 text-lg font-medium hover:scale-[1.03] active:scale-95 text-left"
              >
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-700 font-black text-2xl group-hover:text-slate-600">
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="ml-8">{opt}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Citations / Grounding */}
        {currentQuestion.sourceUrl && (
          <div className="absolute bottom-4 right-4">
            <a 
              href={currentQuestion.sourceUrl} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-[10px] text-slate-500 hover:text-cyan-400 transition-colors flex items-center gap-1 uppercase tracking-tighter"
            >
              Verify Fact <span className="text-xs">↗</span>
            </a>
          </div>
        )}
      </div>

      {/* Voice Controls */}
      {mode === 'voice' && (
        <div className="flex flex-col items-center gap-4 bg-slate-900/80 p-6 rounded-2xl border border-slate-800">
          <div className="flex items-center gap-6">
            <div className={`w-3 h-3 rounded-full ${isListening ? 'bg-rose-500 animate-ping' : 'bg-slate-700'}`}></div>
            <div className="text-sm font-medium text-slate-400 uppercase tracking-widest">
              {isListening ? 'Voice Interaction Active' : 'Initializing Host...'}
            </div>
            {isListening && (
              <button 
                onClick={() => setIsListening(prev => !prev)}
                className="px-4 py-1 text-xs bg-slate-800 rounded-md hover:bg-slate-700"
              >
                {isListening ? 'Mute Mic' : 'Unmute Mic'}
              </button>
            )}
          </div>
          {transcription && (
             <div className="w-full bg-slate-950/50 p-3 rounded-xl border border-slate-800/50 text-sm text-slate-400 text-center italic">
               "{transcription.length > 100 ? '...' + transcription.slice(-100) : transcription}"
             </div>
          )}
        </div>
      )}

      <button 
        onClick={onReset}
        className="text-slate-600 hover:text-slate-400 transition-colors uppercase text-xs font-bold tracking-widest text-center"
      >
        Quit Game
      </button>
    </div>
  );
};

export default TriviaGame;
