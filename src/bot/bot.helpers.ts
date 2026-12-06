import { Context, InlineKeyboard, InputFile } from 'grammy';

export type QuizImage = string | InputFile;

export function createStartKeyboard(hasActiveSession: boolean): InlineKeyboard {
  const keyboard = new InlineKeyboard();

  if (hasActiveSession) {
    keyboard.text('▶️ Продолжить', 'quiz:continue').row();
  }

  keyboard.text(hasActiveSession ? '🔄 Начать заново' : '🚀 Начать', 'quiz:start');
  return keyboard;
}

export function createAnswerKeyboard(imageIndex: number): InlineKeyboard {
  return new InlineKeyboard()
    .text('🤖 ИИ', `quiz:answer:${imageIndex}:ai`)
    .text('📷 Не ИИ', `quiz:answer:${imageIndex}:not_ai`);
}

export function createRestartKeyboard(): InlineKeyboard {
  return new InlineKeyboard().text('🔄 Пройти ещё раз', 'quiz:start');
}

export async function sendQuizMessage(
  ctx: Context,
  text: string,
  keyboard: InlineKeyboard,
  image?: QuizImage,
): Promise<void> {
  if (image) {
    await ctx.replyWithPhoto(image, {
      caption: text,
      reply_markup: keyboard,
    });
    return;
  }

  await ctx.reply(text, { reply_markup: keyboard });
}
