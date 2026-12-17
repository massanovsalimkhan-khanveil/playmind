import { dailyQuestionBank, type DailyQuestion } from "../data/dailyQuestions";

export const DAILY_QUESTION_COUNT = 10;

export type DailyAnswer = {
  questionId: string;
  answer: string;
};

function seededShuffle<T>(items: T[], seedText: string): T[] {
  let state = 2_166_136_261;
  for (let index = 0; index < seedText.length; index += 1) {
    state = Math.imul(state ^ seedText.charCodeAt(index), 16_777_619);
  }

  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    const random = ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
    const swapIndex = Math.floor(random * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

export function getDailyDate(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function buildDailyRound(date: string): DailyQuestion[] {
  return seededShuffle(dailyQuestionBank, `playmind:${date}`)
    .slice(0, Math.min(DAILY_QUESTION_COUNT, dailyQuestionBank.length))
    .map((question) => ({
      ...question,
      options: seededShuffle(question.options, `${date}:${question.id}`),
    }));
}

export function scoreDailyAnswers(
  questions: DailyQuestion[],
  answers: DailyAnswer[],
): number {
  const selected = new Map(answers.map(({ questionId, answer }) => [questionId, answer]));
  return questions.reduce(
    (score, question) => score + Number(selected.get(question.id) === question.answer),
    0,
  );
}
