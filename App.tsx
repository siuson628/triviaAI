
import React, { useState, useCallback } from 'react';
import { Personality, GameState, Question } from './types';
import { PERSONALITIES, CATEGORIES } from './constants';
import { generateTriviaQuestions } from './services/geminiService';
import TriviaGame from './components/TriviaGame';
import PersonalitySelector from './components/PersonalitySelector';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>({
    currentQuestionIndex: 0,
    score: 0,
    questions: [],
    status: 'idle',
    personality: null,
    mode: 'text',
  });

  const [selectedCategory, setSelectedCategory] = useState(CATEGORIES[0]);

  const startGame = useCallback(async (personality: Personality, mode: 'voice' | 'text') => {
    setGameState(prev => ({ ...prev, status: 'loading', personality, mode }));
    
    try {
      const questions = await generateTriviaQuestions(selectedCategory, personality);
      setGameState(prev => ({
        ...prev,
        questions,
        status: 'playing',
        currentQuestionIndex: 0,
        score: 0,
      }));
    } catch (error) {
      console.error("Failed to start game:", error);
      alert("Error generating questions. Please try again.");
      setGameState(prev => ({ ...prev, status: 'idle' }));
    }
  }, [selectedCategory]);

  const handleAnswer = useCallback((isCorrect: boolean) => {
    setGameState(prev => {
      const nextIndex = prev.currentQuestionIndex + 1;
      const isFinished = nextIndex >= prev.questions.length;
      return {
        ...prev,
        score: isCorrect ? prev.score + 100 : prev.score,
        currentQuestionIndex: nextIndex,
        status: isFinished ? 'finished' : 'playing'
      };
    });
  }, []);

  const resetGame = () => {
    setGameState({
      currentQuestionIndex: 0,
      score: 0,
      questions: [],
      status: 'idle',
      personality: null,
      mode: 'text',
    });
  };

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 min-h-screen flex flex-col justify-center">
      {gameState.status === 'idle' && (
        <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <header className="text-center space-y-4">
            <h1 className="text-6xl md:text-8xl bungee text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-fuchsia-500">
              TRIVIA AI
            </h1>
            <p className="text-slate-400 text-lg max-w-lg mx-auto">
              Dynamic personalities. Real-time grounding. High-stakes knowledge.
            </p>
          </header>

          <div className="grid gap-8">
            <section className="space-y-4">
              <label className="block text-sm font-bold uppercase tracking-widest text-slate-500">
                1. Select Category
              </label>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-2 rounded-full border transition-all ${
                      selectedCategory === cat 
                        ? 'bg-cyan-500 border-cyan-400 text-white shadow-[0_0_15px_rgba(6,182,212,0.5)]' 
                        : 'border-slate-800 text-slate-400 hover:border-slate-600'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-4">
              <label className="block text-sm font-bold uppercase tracking-widest text-slate-500">
                2. Choose Your Host
              </label>
              <PersonalitySelector 
                personalities={PERSONALITIES} 
                onSelect={startGame}
              />
            </section>
          </div>
        </div>
      )}

      {gameState.status === 'loading' && (
        <div className="flex flex-col items-center justify-center space-y-8 animate-pulse">
          <div className="w-24 h-24 border-t-4 border-cyan-500 rounded-full animate-spin"></div>
          <div className="text-center">
            <h2 className="text-2xl font-bold bungee">Generating Challenges...</h2>
            <p className="text-slate-500 italic mt-2">Searching the web for the latest facts...</p>
          </div>
        </div>
      )}

      {gameState.status === 'playing' && gameState.personality && (
        <TriviaGame 
          gameState={gameState} 
          onAnswer={handleAnswer} 
          onReset={resetGame} 
        />
      )}

      {gameState.status === 'finished' && (
        <div className="text-center space-y-8 glass p-12 rounded-3xl animate-in zoom-in-95">
          <div className="text-8xl mb-4">🏆</div>
          <h2 className="text-5xl bungee">Game Over!</h2>
          <div className="text-6xl font-black text-cyan-400">
            {gameState.score} <span className="text-2xl text-slate-500 uppercase tracking-tighter">Points</span>
          </div>
          <p className="text-slate-400 text-xl max-w-md mx-auto">
            You faced {gameState.personality?.name} and came out with a respectable score. Ready for another round?
          </p>
          <button
            onClick={resetGame}
            className="px-12 py-4 bg-gradient-to-r from-cyan-600 to-fuchsia-600 rounded-xl font-bold hover:scale-105 transition-transform shadow-2xl"
          >
            Play Again
          </button>
        </div>
      )}
    </div>
  );
};

export default App;
