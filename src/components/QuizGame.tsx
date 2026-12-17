
import { useEffect, useState } from "react";
import Icon from "./Icon";
import type {
  PersonalityResult,
  QuizCategory,
  QuizQuestion,
} from "../types/quiz";

const QUESTIONS_PER_ROUND = 10;

function shuffle<T>(items: T[]): T[] {
  const result = [...items];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

function createRound(category: QuizCategory): QuizQuestion[] {
  return shuffle(category.questions)
    .slice(0, Math.min(QUESTIONS_PER_ROUND, category.questions.length))
    .map((question) => {
      if (category.mode === "personality" && question.outcomes) {
        const pairedOptions = shuffle(
          question.options.map((option, index) => ({
            option,
            outcome: question.outcomes?.[index] ?? "",
          })),
        );

        return {
          ...question,
          options: pairedOptions.map(({ option }) => option),
          outcomes: pairedOptions.map(({ outcome }) => outcome),
        };
      }

      return { ...question, options: shuffle(question.options) };
    });
}

function getPersonalityResult(
  category: QuizCategory,
  scores: Record<string, number>,
  picks: string[],
): PersonalityResult | null {
  const results = category.results ?? [];
  if (results.length === 0) return null;

  const highestScore = Math.max(
    ...results.map((result) => scores[result.id] ?? 0),
  );
  const tiedResultIds = new Set(
    results
      .filter((result) => (scores[result.id] ?? 0) === highestScore)
      .map((result) => result.id),
  );
  const winnerId = picks.find((resultId) => tiedResultIds.has(resultId));

  return results.find((result) => result.id === winnerId) ?? results[0];
}

type QuizGameProps = {
  category: QuizCategory;
};

export default function QuizGame({ category }: QuizGameProps) {
  const [questions, setQuestions] = useState<QuizQuestion[]>(() =>
    category.questions.slice(
      0,
      Math.min(QUESTIONS_PER_ROUND, category.questions.length),
    ),
  );
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [personalityScores, setPersonalityScores] = useState<
    Record<string, number>
  >({});
  const [personalityPicks, setPersonalityPicks] = useState<string[]>([]);
  const [finished, setFinished] = useState(false);
  const isPersonality = category.mode === "personality";

  useEffect(() => {
    setQuestions(createRound(category));
  }, [category.id]);

  useEffect(() => {
    if (!finished) return;

    try {
      const today = new Date().toLocaleDateString("sv-SE");
      const previous = JSON.parse(
        localStorage.getItem("playmind-progress") ?? "{}",
      ) as {
        gamesPlayed?: number;
        streak?: number;
        lastPlayed?: string;
        bestScore?: number;
      };
      const yesterdayDate = new Date();
      yesterdayDate.setDate(yesterdayDate.getDate() - 1);
      const yesterday = yesterdayDate.toLocaleDateString("sv-SE");
      const percentage = isPersonality
        ? undefined
        : Math.round((score / questions.length) * 100);

      localStorage.setItem(
        "playmind-progress",
        JSON.stringify({
          gamesPlayed: (previous.gamesPlayed ?? 0) + 1,
          streak:
            previous.lastPlayed === today
              ? (previous.streak ?? 1)
              : previous.lastPlayed === yesterday
                ? (previous.streak ?? 0) + 1
                : 1,
          lastPlayed: today,
          lastQuiz: category.title,
          lastQuizHref: `/quiz/${category.id}/`,
          bestScore:
            percentage === undefined
              ? (previous.bestScore ?? 0)
              : Math.max(previous.bestScore ?? 0, percentage),
        }),
      );
      window.dispatchEvent(new Event("playmind:progress"));
    } catch {
      // Finishing the quiz does not depend on browser storage being available.
    }
  }, [finished]);

  const question = questions[current];
  const isCorrect = !isPersonality && selected === question.answer;
  const personalityResult = getPersonalityResult(
    category,
    personalityScores,
    personalityPicks,
  );

  function chooseAnswer(option: string, optionIndex: number) {
    if (selected !== null) return;

    setSelected(option);

    if (isPersonality) {
      const outcome = question.outcomes?.[optionIndex];
      if (outcome) {
        setPersonalityScores((previous) => ({
          ...previous,
          [outcome]: (previous[outcome] ?? 0) + 1,
        }));
        setPersonalityPicks((previous) => [...previous, outcome]);
      }
    } else if (option === question.answer) {
      setScore((previous) => previous + 1);
    }
  }

  function nextQuestion() {
    if (current === questions.length - 1) {
      setFinished(true);
      return;
    }

    setCurrent((previous) => previous + 1);
    setSelected(null);
  }

  function restartQuiz() {
    setQuestions(createRound(category));
    setCurrent(0);
    setSelected(null);
    setScore(0);
    setPersonalityScores({});
    setPersonalityPicks([]);
    setFinished(false);
  }

  return (
    <section className="quiz">
      {finished ? (
        <div className="result">
          {isPersonality ? (
            <>
              <span className="result-mark" aria-hidden="true">
                <Icon name={personalityResult?.icon ?? "sparkles"} size={30} />
              </span>
              <p className="eyebrow">YOUR PLAYMIND PROFILE</p>
              <h2>{personalityResult?.title ?? "A one-of-a-kind mix"}</h2>
              <p className="result-text">
                {personalityResult?.description ??
                  "Your answers show a mix of strengths."}
              </p>
              {personalityResult && (
                <>
                  <p className="strengths-label">YOUR NATURAL STRENGTHS</p>
                  <ul className="strengths-list">
                    {personalityResult.strengths.map((strength) => (
                      <li key={strength}>{strength}</li>
                    ))}
                  </ul>
                </>
              )}
            </>
          ) : (
            <>
              <span className="result-mark" aria-hidden="true">
                <Icon name={score === questions.length ? "trophy" : "check"} size={29} />
              </span>
              <p className="eyebrow">ROUND COMPLETE</p>
              <h2>
                {score === questions.length
                  ? "Perfect score!"
                  : score / questions.length >= 0.8
                    ? "Excellent work!"
                    : score / questions.length >= 0.6
                      ? "Good game!"
                      : "Keep practising!"}
              </h2>

              <p className="score">
                {score} <span>/ {questions.length}</span>
              </p>

              <p className="result-text">
                You got {score} out of {questions.length} questions correct
                ({Math.round((score / questions.length) * 100)}%).
              </p>
            </>
          )}

          <button
            type="button"
            className="primary-button"
            onClick={restartQuiz}
          >
            Play again
          </button>
        </div>
      ) : (
        <>
          <div className="quiz-top">
            <span className="quiz-label">
              {category.title.toUpperCase()}
            </span>
            <span className="question-count">
              {current + 1} of {questions.length}
            </span>
          </div>

          <div
            className="progress-track"
            role="progressbar"
            aria-label="Quiz progress"
            aria-valuemin={1}
            aria-valuemax={questions.length}
            aria-valuenow={current + 1}
          >
            <div
              className="progress-fill"
              style={{
                width: `${((current + 1) / questions.length) * 100}%`,
              }}
            />
          </div>

          <p className="question-label">QUESTION {current + 1}</p>
          <h2 className="question">{question.clue}</h2>
          <p className="instruction">
            {isPersonality
              ? "Choose the answer that feels most like you."
              : "Choose the correct answer."}
          </p>

          <div className="options">
            {question.options.map((option, index) => {
              let stateClass = "";

              if (
                !isPersonality &&
                selected !== null &&
                option === question.answer
              ) {
                stateClass = "correct";
              } else if (isPersonality && selected === option) {
                stateClass = "selected";
              } else if (selected === option) {
                stateClass = "incorrect";
              }

              return (
                <button
                  key={option}
                  type="button"
                  className={`option ${stateClass}`}
                  onClick={() => chooseAnswer(option, index)}
                  disabled={selected !== null}
                  aria-pressed={selected === option}
                >
                  <span className="option-letter">
                    {String.fromCharCode(65 + index)}
                  </span>
                  <span className="option-text">{option}</span>

                  {!isPersonality &&
                    selected !== null &&
                    option === question.answer && (
                    <span className="answer-mark" aria-label="Correct answer"><Icon name="check" size={18} /></span>
                  )}

                  {!isPersonality &&
                    selected === option &&
                    !isCorrect && (
                    <span className="answer-mark" aria-label="Incorrect answer"><Icon name="x" size={17} /></span>
                  )}
                </button>
              );
            })}
          </div>

          {selected !== null && (
            <div
              className={`feedback ${
                isPersonality
                  ? "feedback-personality"
                  : isCorrect
                    ? "feedback-correct"
                    : "feedback-incorrect"
              }`}
              role="status"
            >
              {isPersonality ? (
                <>
                  <strong>Choice saved</strong>
                  <p>
                    There are no wrong answers here. Keep going with your first
                    instinct.
                  </p>
                </>
              ) : (
                <>
                  <strong>{isCorrect ? "Correct answer!" : "Not quite!"}</strong>
                  <p>{question.fact}</p>
                  {question.sourceUrl && (
                    <a
                      className="source-link"
                      href={question.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Official source <Icon name="arrow-up-right" size={13} />
                    </a>
                  )}
                </>
              )}
            </div>
          )}

          <div className="quiz-bottom">
            <span className="score-label">
              {isPersonality ? (
                "GO WITH YOUR GUT"
              ) : (
                <>Score <strong>{score}</strong></>
              )}
            </span>

            <button
              type="button"
              className="primary-button"
              onClick={nextQuestion}
              disabled={selected === null}
            >
              {current === questions.length - 1
                ? "See results"
                : "Next question"}
            </button>
          </div>
        </>
      )}

      <style>{`
        .quiz {
          width: 100%;
          max-width: 720px;
          margin: 0 auto;
          padding: 30px;
          border: 1px solid var(--line);
          border-radius: 10px;
          background: var(--surface);
          color: var(--text);
          font-family: var(--font-body);
          font-size: 15px;
          -webkit-font-smoothing: antialiased;
        }

        .quiz *,
        .quiz *::before,
        .quiz *::after {
          box-sizing: border-box;
        }

        .quiz button { font: inherit; }

        .quiz button:focus-visible {
          outline: 3px solid #ffb16f;
          outline-offset: 3px;
        }

        .quiz-top, .quiz-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
        }

        .quiz-label, .question-count, .question-label, .score-label {
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.6px;
        }

        .quiz-label, .question-label { color: var(--accent-strong); }
        .question-count { color: var(--muted); font-family: var(--font-display); }
        .score-label { color: var(--muted); }

        .progress-track {
          height: 6px;
          margin-top: 18px;
          overflow: hidden;
          border-radius: 6px;
          background: var(--line);
        }

        .progress-fill {
          height: 100%;
          border-radius: 6px;
          background: var(--accent);
          transition: width 180ms ease;
        }

        .question-label { margin: 34px 0 12px; }

        .question {
          margin: 0;
          color: var(--text);
          font: 650 clamp(22px, 3vw, 27px)/1.5 var(--font-body);
          letter-spacing: -0.015em;
        }

        .instruction {
          margin: 12px 0 22px;
          color: var(--muted);
          font-size: 15px;
          line-height: 1.6;
        }

        .options { display: grid; gap: 9px; }

        .option {
          display: flex;
          width: 100%;
          min-height: 56px;
          align-items: center;
          gap: 14px;
          padding: 12px 16px;
          border: 1px solid var(--line);
          border-radius: 6px;
          background: var(--surface-soft);
          color: var(--text);
          font-family: var(--font-body);
          text-align: left;
          font-size: 16px !important;
          line-height: 1.55;
          cursor: pointer;
          transition: border-color 150ms ease, background 150ms ease;
        }

        .option:hover:not(:disabled) {
          border-color: var(--accent-strong);
          background: var(--surface-strong);
        }

        .option:disabled { cursor: default; }

        .option-letter {
          display: grid;
          width: 32px;
          height: 32px;
          flex-shrink: 0;
          place-items: center;
          border: 1px solid var(--line);
          border-radius: 4px;
          color: var(--muted);
          font-family: var(--font-body);
          font-size: 13px;
          font-weight: 700;
        }

        .option-text { flex: 1; }

        .correct {
          border-color: #70c98a;
          background: #1c3024;
        }

        .correct .option-letter {
          border-color: #70c98a;
          color: #a8efbb;
        }

        .incorrect {
          border-color: #ed6868;
          background: #351f22;
        }

        .incorrect .option-letter {
          border-color: #ed6868;
          color: #ffaaaa;
        }

        .selected {
          border-color: #ff8a35;
          background: #30251c;
        }

        .selected .option-letter {
          border-color: #ff8a35;
          color: #ffc078;
        }

        .answer-mark {
          margin-left: auto;
          font-size: 18px;
          font-weight: 800;
        }

        .feedback {
          margin-top: 18px;
          padding: 16px;
          border-radius: 6px;
          font-size: 14px;
          line-height: 1.7;
        }

        .feedback-correct { background: #1c3024; color: #a8efbb; }
        .feedback-incorrect { background: #351f22; color: #ffaaaa; }
        .feedback-personality { background: #28231f; color: #ffc078; }

        .feedback p {
          margin: 6px 0 0;
          color: var(--text);
        }

        .source-link {
          display: inline-flex;
          margin-top: 10px;
          color: var(--accent-strong);
          font-size: 12px;
          font-weight: 700;
          text-decoration: underline;
          text-underline-offset: 3px;
        }

        .source-link:hover { color: #fff; }

        .quiz-bottom {
          margin-top: 26px;
          padding-top: 20px;
          border-top: 1px solid var(--line);
        }

        .score-label strong {
          margin-left: 7px;
          color: var(--text);
          font-family: var(--font-display);
          font-size: 17px;
        }

        .primary-button {
          display: inline-flex;
          min-height: 48px;
          align-items: center;
          justify-content: center;
          padding: 12px 22px;
          border: 0;
          border-radius: 6px;
          background: var(--accent);
          color: var(--accent-ink);
          font-family: var(--font-body);
          font-size: 15px !important;
          font-weight: 800;
          text-align: center;
          cursor: pointer;
          transition: background 150ms ease;
        }

        .primary-button:hover:not(:disabled) { background: var(--accent-strong); }

        .primary-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .result {
          display: flex;
          min-height: 390px;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
        }

        .result-mark {
          display: grid;
          width: 62px;
          height: 62px;
          margin-bottom: 18px;
          place-items: center;
          border: 1px solid color-mix(in srgb, var(--accent) 40%, var(--line));
          border-radius: 50%;
          background: color-mix(in srgb, var(--accent) 12%, var(--surface));
          color: var(--accent-strong);
          font-size: 30px;
        }

        .eyebrow {
          margin: 0;
          color: var(--accent-strong);
          font-size: 12px;
          font-weight: 800;
          letter-spacing: 1.3px;
        }

        .result h2 {
          margin: 12px 0;
          font: 600 28px/1.3 var(--font-display);
          letter-spacing: 0;
        }

        .score {
          margin: 4px 0;
          color: var(--accent-strong);
          font: 600 50px/1 var(--font-display);
        }

        .score span { color: var(--muted); font-size: 22px; }

        .result-text {
          margin: 8px 0 25px;
          color: var(--muted);
          font-size: 15px;
          line-height: 1.6;
        }

        .strengths-label {
          margin: 0 0 10px;
          color: var(--accent-strong);
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .strengths-list {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 8px;
          margin: 0 0 24px;
          padding: 0;
          list-style: none;
        }

        .strengths-list li {
          padding: 8px 11px;
          border: 1px solid var(--line);
          border-radius: 5px;
          background: var(--surface-soft);
          color: var(--text);
          font-size: 12px;
        }

        @media (max-width: 500px) {
          .quiz { padding: 20px; }
          .quiz-label, .question-count { font-size: 11px; }
          .option { min-height: 54px; padding: 11px; }
          .primary-button { padding-right: 16px; padding-left: 16px; }
        }

        @media (prefers-reduced-motion: reduce) {
          .quiz *, .quiz *::before, .quiz *::after {
            transition-duration: 0.01ms !important;
            transform: none !important;
          }
        }

        html[data-theme="light"] .quiz {
          border-color: #e2ddd4;
          background: var(--surface);
          color: #222229;
        }

        html[data-theme="light"] .question-count,
        html[data-theme="light"] .score-label,
        html[data-theme="light"] .instruction,
        html[data-theme="light"] .result-text {
          color: #686872;
        }

        html[data-theme="light"] .progress-track {
          background: #e3dfd7;
        }

        html[data-theme="light"] .option {
          border-color: #dfdbd3;
          background: #fffdf9;
          color: #24242a;
        }

        html[data-theme="light"] .option:hover:not(:disabled) {
          border-color: #d9682b;
          background: #fff4e8;
        }

        html[data-theme="light"] .option-letter {
          border-color: #d9d4cb;
          color: #5f5d5c;
        }

        html[data-theme="light"] .correct { background: #e7f5e9; }
        html[data-theme="light"] .incorrect { background: #fff0ef; }
        html[data-theme="light"] .selected { background: #fff1e5; }

        html[data-theme="light"] .feedback-correct { background: #e8f4e9; color: #21623a; }
        html[data-theme="light"] .feedback-incorrect { background: #fff0ef; color: #a33e3a; }
        html[data-theme="light"] .feedback-personality { background: #fff0e4; color: #984819; }
        html[data-theme="light"] .feedback p { color: #34343a; }
        html[data-theme="light"] .source-link { color: #984819; }
        html[data-theme="light"] .source-link:hover { color: #48200c; }

        html[data-theme="light"] .quiz-bottom { border-color: #e2ddd4; }
        html[data-theme="light"] .score-label strong { color: #222229; }
        html[data-theme="light"] .score span { color: #777681; }
        html[data-theme="light"] .strengths-list li {
          border-color: #e0d9d1;
          background: #fffdf9;
          color: #343239;
        }
      `}</style>
    </section>
  );
}
