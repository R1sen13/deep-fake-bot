import { InputFile } from 'grammy';

export type QuizAnswer = 'ai' | 'not_ai';

export interface QuizQuestion {
  id: string;
  pairId: string;
  title: string;
  correctAnswer: QuizAnswer;
  explanation: string;
  image?: string | InputFile;
}

export interface QuizQuestionVariant {
  image: InputFile;
  correctAnswer: QuizAnswer;
  explanation: string;
}

export interface QuizPair {
  id: string;
  title: string;
  ai: QuizQuestionVariant;
  notAi: QuizQuestionVariant;
}

export interface QuizSession {
  telegramUserId: number;
  score: number;
  currentImageIndex: number;
  status: 'in_progress' | 'completed';
  questions: QuizQuestion[];
}
