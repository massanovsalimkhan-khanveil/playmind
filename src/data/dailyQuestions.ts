import footballQuiz from "./quizzes/football.json";
import worldCupQuiz from "./quizzes/world-cup.json";
import animeQuiz from "./quizzes/anime.json";
import logicQuiz from "./quizzes/logic.json";
import type { QuizQuestion } from "../types/quiz";

export type DailyQuestion = QuizQuestion & {
  answer: string;
  category: string;
};

export const dailyQuestionBank: DailyQuestion[] = [
  ...footballQuiz.questions.map((question) => ({ ...question, category: "Football" })),
  ...worldCupQuiz.questions.map((question) => ({ ...question, category: "World Cup" })),
  ...animeQuiz.questions.map((question) => ({ ...question, category: "Anime" })),
  ...logicQuiz.questions.map((question) => ({ ...question, category: "Logic" })),
];
