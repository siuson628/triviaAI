
export interface Personality {
  id: string;
  name: string;
  description: string;
  prompt: string;
  color: string;
  icon: string;
  voice: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
}

export interface Question {
  id: string;
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  sourceUrl?: string;
}

export interface GameState {
  currentQuestionIndex: number;
  score: number;
  questions: Question[];
  status: 'idle' | 'loading' | 'playing' | 'finished';
  personality: Personality | null;
  mode: 'voice' | 'text';
}
