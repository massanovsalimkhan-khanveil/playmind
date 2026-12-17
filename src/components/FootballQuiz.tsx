
import footballQuiz from "../data/quizzes/football.json";
import QuizGame from "./QuizGame";

export default function FootballQuiz() {
  return <QuizGame category={footballQuiz} />;
}
