import { InputFile } from 'grammy';

export type QuizAnswer = 'ai' | 'not_ai';

export interface QuizQuestion {
  id: string;
  title: string;
  correctAnswer: QuizAnswer;
  explanation: string;
  image?: string | InputFile;
}

export interface QuizSession {
  telegramUserId: number;
  score: number;
  currentImageIndex: number;
  status: 'in_progress' | 'completed';
}
