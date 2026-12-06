import { Injectable } from '@nestjs/common';
import { QuizSession } from './bot.types';

@Injectable()
export class SessionService {
  private readonly sessions = new Map<number, QuizSession>();

  get(telegramUserId: number): QuizSession | undefined {
    return this.sessions.get(telegramUserId);
  }

  create(telegramUserId: number): QuizSession {
    const session: QuizSession = {
      telegramUserId,
      score: 0,
      currentImageIndex: 0,
      status: 'in_progress',
    };

    this.sessions.set(telegramUserId, session);
    return session;
  }

  save(session: QuizSession): void {
    this.sessions.set(session.telegramUserId, session);
  }
}
