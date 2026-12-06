import { Module } from '@nestjs/common';
import { Bot } from 'grammy';
import { TELEGRAM_BOT } from './bot.constants';
import { BotService } from './bot.service';
import { QuizService } from './quiz.service';
import { SessionService } from './session.service';

@Module({
  providers: [
    {
      provide: TELEGRAM_BOT,
      useFactory: (): Bot => {
        const token = process.env.TELEGRAM_BOT_TOKEN;

        if (!token) {
          throw new Error('TELEGRAM_BOT_TOKEN is not set');
        }

        return new Bot(token);
      },
    },
    BotService,
    QuizService,
    SessionService,
  ],
})
export class BotModule {}
