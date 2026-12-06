import { Injectable } from '@nestjs/common';
import { randomInt } from 'node:crypto';
import { QUIZ_PAIRS } from './quiz.constants';
import { QuizAnswer, QuizPair, QuizQuestion } from './bot.types';

@Injectable()
export class QuizService {
  get totalQuestions(): number {
    return QUIZ_PAIRS.length;
  }

  createSessionQuestions(): QuizQuestion[] {
    const questions = QUIZ_PAIRS.map((pair) => this.createQuestion(pair));

    for (let index = questions.length - 1; index > 0; index -= 1) {
      const randomIndex = randomInt(index + 1);
      [questions[index], questions[randomIndex]] = [questions[randomIndex], questions[index]];
    }

    return questions;
  }

  getQuestion(questions: QuizQuestion[], index: number): QuizQuestion | undefined {
    return questions[index];
  }

  isCorrect(question: QuizQuestion, answer: QuizAnswer): boolean {
    return question.correctAnswer === answer;
  }

  getResult(score: number, totalQuestions: number): string {
    const percentage = (score / totalQuestions) * 100;

    if (percentage <= 40) {
      return 'Визуальная уверенность может обманывать — отличить ИИ-контент без дополнительных данных непросто.';
    }

    if (percentage < 80) {
      return 'Часть признаков распознана, но пограничные случаи всё равно требуют контекста и проверки.';
    }

    return 'Высокий результат, но даже он не доказывает происхождение изображения: в спорных случаях важны данные и экспертиза.';
  }

  private createQuestion(pair: QuizPair): QuizQuestion {
    const variant = randomInt(2) === 0 ? pair.ai : pair.notAi;

    return {
      id: `${pair.id}-${variant.correctAnswer}`,
      pairId: pair.id,
      title: pair.title,
      correctAnswer: variant.correctAnswer,
      explanation: variant.explanation,
      image: variant.image,
    };
  }
}
