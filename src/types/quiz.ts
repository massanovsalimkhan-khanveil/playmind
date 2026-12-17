
import type { IconName } from "../components/Icon";

export type QuizQuestion = {
  id: string;
  clue: string;
  options: string[];
  answer?: string;
  fact?: string;
  sourceUrl?: string;
  outcomes?: string[];
};

export type PersonalityResult = {
  id: string;
  icon: IconName;
  title: string;
  description: string;
  strengths: string[];
};

export type QuizCategory = {
  id: string;
  title: string;
  description: string;
  mode?: "trivia" | "personality";
  questions: QuizQuestion[];
  results?: PersonalityResult[];
};

