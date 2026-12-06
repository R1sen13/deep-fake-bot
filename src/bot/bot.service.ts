import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Bot, Context } from 'grammy';
import { TELEGRAM_BOT } from './bot.constants';
import {
  createAnswerKeyboard,
  createRestartKeyboard,
  createStartKeyboard,
  sendQuizMessage,
} from './bot.helpers';
import { QuizService } from './quiz.service';
import { SessionService } from './session.service';
import { QuizAnswer, QuizSession } from './bot.types';

@Injectable()
export class BotService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(BotService.name);

  constructor(
    @Inject(TELEGRAM_BOT) private readonly bot: Bot,
    private readonly quizService: QuizService,
    private readonly sessionService: SessionService,
  ) {}

  onModuleInit(): void {
    this.bot.command('start', (ctx) => this.handleStart(ctx));
    this.bot.on('callback_query:data', (ctx) => this.handleCallback(ctx));

    this.bot.catch((error) => {
      this.logger.error('Telegram bot error', error.error);
    });

    void this.bot.start({
      onStart: ({ username }) => {
        this.logger.log(`Bot started: @${username}`);
      },
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.bot.stop();
  }

  private async handleStart(ctx: Context): Promise<void> {
    const telegramUserId = ctx.from?.id;

    if (!telegramUserId) {
      return;
    }

    const session = this.sessionService.get(telegramUserId);
    const text = session?.status === 'in_progress'
      ? '⏸️ Есть незавершённая игра. Можно продолжить с текущего изображения или начать заново.'
      : '👋 В презентации прозвучал важный вывод: дипфейк — это не только технология, но и вопрос доверия, ответственности и защиты человека. А теперь проверим, насколько легко отличить изображение, созданное ИИ, от обычной фотографии. Здесь можно проверить свою насмотренность, получить разбор ответов и увидеть итоговый результат.';

    await ctx.reply(text, {
      reply_markup: createStartKeyboard(session?.status === 'in_progress'),
    });
  }

  private async handleCallback(ctx: Context): Promise<void> {
    const telegramUserId = ctx.from?.id;
    const data = ctx.callbackQuery?.data;

    if (!telegramUserId || !data) {
      return;
    }

    await ctx.answerCallbackQuery();

    if (data === 'quiz:start') {
      await this.startQuiz(ctx, telegramUserId);
      return;
    }

    if (data === 'quiz:continue') {
      const session = this.sessionService.get(telegramUserId);

      if (!session || session.status !== 'in_progress') {
        await ctx.reply('⚠️ Активная сессия не найдена. Запускаем новую игру.');
        await this.startQuiz(ctx, telegramUserId);
        return;
      }

      await this.sendCurrentQuestion(ctx, session);
      return;
    }

    const answerMatch = /^quiz:answer:(\d+):(ai|not_ai)$/.exec(data);

    if (answerMatch) {
      await this.handleAnswer(
        ctx,
        telegramUserId,
        Number(answerMatch[1]),
        answerMatch[2] as QuizAnswer,
      );
    }
  }

  private async startQuiz(ctx: Context, telegramUserId: number): Promise<void> {
    const session = this.sessionService.create(
      telegramUserId,
      this.quizService.createSessionQuestions(),
    );

    await ctx.reply('🚀 Начинаем! Для каждого изображения выберите один вариант ответа.', {
      reply_markup: { remove_keyboard: true },
    });
    await this.sendCurrentQuestion(ctx, session);
  }

  private async handleAnswer(
    ctx: Context,
    telegramUserId: number,
    imageIndex: number,
    answer: QuizAnswer,
  ): Promise<void> {
    const session = this.sessionService.get(telegramUserId);

    if (!session || session.status !== 'in_progress') {
      await ctx.reply('ℹ️ Сессия уже завершена. Выберите «Пройти ещё раз», чтобы начать новую.');
      return;
    }

    if (session.currentImageIndex !== imageIndex) {
      await ctx.reply('ℹ️ Этот шаг уже обработан. Используйте последнее сообщение бота.');
      return;
    }

    const question = this.quizService.getQuestion(session.questions, imageIndex);

    if (!question) {
      await ctx.reply('⚠️ Не удалось найти это изображение.');
      return;
    }

    const isCorrect = this.quizService.isCorrect(question, answer);

    if (isCorrect) {
      session.score += 1;
    }

    session.currentImageIndex += 1;

    await ctx.reply(
      `${isCorrect ? '✅ Верно' : '🤔 Не совсем'}. Правильный ответ: ${question.correctAnswer === 'ai' ? 'ИИ' : 'не ИИ'}\n\n${question.explanation}`,
    );

    if (session.currentImageIndex >= this.quizService.totalQuestions) {
      session.status = 'completed';
      this.sessionService.save(session);
      this.logGameCompletion(ctx, session);
      await this.sendResult(ctx, session);
      return;
    }

    this.sessionService.save(session);
    await this.sendCurrentQuestion(ctx, session);
  }

  private logGameCompletion(ctx: Context, session: QuizSession): void {
    const user = ctx.from;
    const totalQuestions = this.quizService.totalQuestions;
    const username = user?.username ? `@${user.username}` : `Telegram ID ${session.telegramUserId}`;
    const percentage = Math.round((session.score / totalQuestions) * 100);
    const completedAt = new Date().toISOString();

    this.logger.log(
      `${username} завершил игру с ${session.score} из ${totalQuestions} очков. Это ${percentage}%. Завершил в ${completedAt}.`,
    );
  }

  private async sendCurrentQuestion(ctx: Context, session: QuizSession): Promise<void> {
    const question = this.quizService.getQuestion(session.questions, session.currentImageIndex);

    if (!question) {
      await this.sendResult(ctx, session);
      return;
    }

    const text = `🖼️ Шаг ${session.currentImageIndex + 1} из ${session.questions.length}\n\n${question.title}\n\nВыберите вариант ответа: ИИ или не ИИ.`;

    await sendQuizMessage(
      ctx,
      text,
      createAnswerKeyboard(session.currentImageIndex),
      question.image,
    );
  }

  private async sendResult(ctx: Context, session: QuizSession): Promise<void> {
    await ctx.reply(
      `🎉 Игра завершена!\n\n📊 Результат: ${session.score} из ${session.questions.length}.\n\n${this.quizService.getResult(session.score, session.questions.length)}\n\n🔎 Критическая насмотренность особенно важна в современном мире: дипфейки становятся убедительнее, поэтому полезно не только искать визуальные признаки ИИ, но и проверять источник, контекст, дату и подтверждение информации в других источниках.\n\nГлавный вывод: одного взгляда недостаточно, чтобы надёжно установить происхождение изображения.`,
      { reply_markup: createRestartKeyboard() },
    );
  }
}
