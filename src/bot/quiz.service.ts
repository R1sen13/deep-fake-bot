import { Injectable } from '@nestjs/common';
import { QUIZ_QUESTIONS } from './quiz.constants';
import { QuizAnswer, QuizQuestion } from './bot.types';

@Injectable()
export class QuizService {
  get totalQuestions(): number {
    return QUIZ_QUESTIONS.length;
  }

  getQuestion(index: number): QuizQuestion | undefined {
    return QUIZ_QUESTIONS[index];
  }

  isCorrect(question: QuizQuestion, answer: QuizAnswer): boolean {
    return question.correctAnswer === answer;
  }

  getResult(score: number): string {
    if (score <= 2) {
      return 'Визуальная уверенность может обманывать — отличить ИИ-контент без дополнительных данных непросто.';
    }

    if (score <= 4) {
      return 'Часть признаков распознана, но пограничные случаи всё равно требуют контекста и проверки.';
    }

    return 'Высокий результат, но даже он не доказывает происхождение изображения: в спорных случаях важны данные и экспертиза.';
  }
}
