import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import "../styles/daily-challenge.css";
import Icon from "./Icon";
import { leaderboardEndpoint, leaderboardPublishableKey } from "../config/leaderboard";
import {
  buildDailyRound,
  DAILY_QUESTION_COUNT,
  getDailyDate,
  scoreDailyAnswers,
  type DailyAnswer,
} from "../lib/dailyChallenge";

type LeaderboardRow = {
  nickname: string;
  score: number;
  submitted_at: string;
};

type LeaderboardResponse = {
  rows?: LeaderboardRow[];
  existingRecord?: boolean;
  error?: string;
};

const PLAYER_ID_KEY = "playmind-player-id";
const NICKNAME_KEY = "playmind-nickname";

function getPlayerId(): string {
  try {
    const existing = localStorage.getItem(PLAYER_ID_KEY);
    if (existing && /^[0-9a-f-]{36}$/i.test(existing)) return existing;
    const created = crypto.randomUUID();
    localStorage.setItem(PLAYER_ID_KEY, created);
    return created;
  } catch {
    return crypto.randomUUID();
  }
}

function getSavedNickname(): string {
  try {
    return localStorage.getItem(NICKNAME_KEY) ?? "";
  } catch {
    return "";
  }
}

export default function DailyChallenge() {
  const [date, setDate] = useState("");
  const [playerId, setPlayerId] = useState("");
  const [nickname, setNickname] = useState("");
  const [step, setStep] = useState<"ready" | "playing" | "result">("ready");
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [board, setBoard] = useState<LeaderboardRow[]>([]);
  const [boardStatus, setBoardStatus] = useState<"loading" | "ready" | "offline" | "error">("loading");
  const [submitStatus, setSubmitStatus] = useState<"idle" | "saving" | "saved" | "already" | "error">("idle");
  const [message, setMessage] = useState("");

  const questions = useMemo(() => (date ? buildDailyRound(date) : []), [date]);
  const score = scoreDailyAnswers(
    questions,
    questions.map((question) => ({
      questionId: question.id,
      answer: answers[question.id] ?? "",
    })),
  );
  const configured = Boolean(leaderboardEndpoint && leaderboardPublishableKey);

  async function requestBoard(action: "board" | "submit", extra: Record<string, unknown> = {}) {
    if (!configured) {
      setBoardStatus("offline");
      return null;
    }

    try {
      const response = await fetch(leaderboardEndpoint, {
        method: "POST",
        headers: {
          apikey: leaderboardPublishableKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action, challengeDate: date, playerId, ...extra }),
      });
      const result = await response.json() as LeaderboardResponse;
      if (Array.isArray(result.rows)) setBoard(result.rows);
      if (!response.ok) {
        if (response.status === 409 && result.error === "already_submitted") {
          return { alreadySubmitted: true };
        }
        throw new Error(result.error || "The leaderboard could not be reached.");
      }
      setBoardStatus("ready");
      return { alreadySubmitted: false };
    } catch (error) {
      setBoardStatus("error");
      if (action === "submit") {
        setMessage(error instanceof Error ? error.message : "Please try again in a moment.");
      }
      return null;
    }
  }

  useEffect(() => {
    const challengeDate = getDailyDate();
    const currentPlayerId = getPlayerId();
    setDate(challengeDate);
    setPlayerId(currentPlayerId);
    setNickname(getSavedNickname());
  }, []);

  useEffect(() => {
    if (date) void requestBoard("board");
    // The initial board request follows the date and anonymous player ID setup.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, playerId]);

  const question = questions[current];
  const dateLabel = date
    ? new Date(`${date}T00:00:00Z`).toLocaleDateString(undefined, {
        weekday: "long",
        month: "long",
        day: "numeric",
        timeZone: "UTC",
      })
    : "Loading today's set";

  function chooseAnswer(answer: string) {
    if (!question || answers[question.id] !== undefined) return;
    setAnswers((previous) => ({ ...previous, [question.id]: answer }));
  }

  function nextQuestion() {
    if (current === questions.length - 1) {
      setStep("result");
      return;
    }
    setCurrent((previous) => previous + 1);
  }

  async function submitScore(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedNickname = nickname.trim().replace(/\s+/g, " ");
    if (!/^[\p{L}\p{N}_ -]{2,18}$/u.test(trimmedNickname)) {
      setMessage("Use 2–18 letters, numbers, spaces, hyphens, or underscores.");
      return;
    }
    if (Object.keys(answers).length !== questions.length) {
      setMessage("Finish the round before sending your score.");
      return;
    }
    if (!configured) {
      setSubmitStatus("error");
      setMessage("The shared leaderboard is waiting for its free database connection.");
      return;
    }

    setSubmitStatus("saving");
    setMessage("");
    try {
      localStorage.setItem(NICKNAME_KEY, trimmedNickname);
    } catch {
      // A nickname is required only for this submission, not for playing.
    }
    setNickname(trimmedNickname);

    const result = await requestBoard("submit", {
      nickname: trimmedNickname,
      answers: questions.map((item): DailyAnswer => ({
        questionId: item.id,
        answer: answers[item.id] ?? "",
      })),
    });

    if (!result) {
      setSubmitStatus("error");
      return;
    }
    if (result.alreadySubmitted) {
      setSubmitStatus("already");
      setMessage("A result from this browser is already on today's board.");
      await requestBoard("board");
      return;
    }
    setSubmitStatus("saved");
  }

  return (
    <div className="daily-challenge-layout">
      <section className="daily-game-card" aria-labelledby="daily-game-title">
        <div className="daily-game-topline">
          <div>
            <p className="daily-game-eyebrow">PLAYMIND DAILY / {dateLabel.toUpperCase()}</p>
            <h1 id="daily-game-title">The Daily Ten</h1>
          </div>
          <span className="daily-game-clock"><Icon name="clock" size={15} /> 4–5 min</span>
        </div>

        {step === "ready" && (
          <div className="daily-ready">
            <div className="daily-ready-art" aria-hidden="true"></div>
            <p>Ten questions from a rotating mix of football, World Cup history, anime, and logic. The set is the same for everyone today.</p>
            <div className="daily-rules"><span><Icon name="check" size={16} /> No account needed</span><span><Icon name="chart" size={16} /> One score per browser ID today</span></div>
            <button className="daily-primary" type="button" onClick={() => setStep("playing")}>
              Start today's round <Icon name="arrow-right" size={17} />
            </button>
          </div>
        )}

        {step === "playing" && question && (
          <div className="daily-question-panel">
            <div className="daily-progress-label"><span>{question.category}</span><span>{current + 1} / {questions.length}</span></div>
            <div className="daily-progress-track" role="progressbar" aria-label="Daily challenge progress" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={current + 1}>
              <span style={{ width: `${((current + 1) / questions.length) * 100}%` }} />
            </div>
            <p className="daily-question-kicker">QUESTION {current + 1}</p>
            <h2 className="daily-question-title">{question.clue}</h2>
            <div className="daily-options">
              {question.options.map((option, index) => {
                const selected = answers[question.id];
                const answered = selected !== undefined;
                const isCorrect = option === question.answer;
                const className = answered && isCorrect ? "is-correct" : answered && selected === option ? "is-incorrect" : "";
                return (
                  <button key={option} type="button" className={`daily-option ${className}`} onClick={() => chooseAnswer(option)} disabled={answered} aria-pressed={selected === option}>
                    <span className="daily-option-letter">{String.fromCharCode(65 + index)}</span>
                    <span>{option}</span>
                    {answered && isCorrect && <Icon name="check" size={17} />}
                    {answered && selected === option && !isCorrect && <Icon name="x" size={17} />}
                  </button>
                );
              })}
            </div>
            {answers[question.id] !== undefined && (
              <div className={`daily-feedback ${answers[question.id] === question.answer ? "good" : "miss"}`} role="status">
                <strong>{answers[question.id] === question.answer ? "That's right." : "Not this time."}</strong>
                {question.fact && <p>{question.fact}</p>}
              </div>
            )}
            <div className="daily-question-footer">
              <span>{DAILY_QUESTION_COUNT} questions · one daily set</span>
              <button className="daily-primary" type="button" onClick={nextQuestion} disabled={answers[question.id] === undefined}>
                {current === questions.length - 1 ? "See your score" : "Next question"} <Icon name="arrow-right" size={16} />
              </button>
            </div>
          </div>
        )}

        {step === "result" && (
          <div className="daily-result">
            <p className="daily-game-eyebrow">TODAY'S RESULT</p>
            <p className="daily-score">{score}<span> / {questions.length}</span></p>
            <h2>{score >= 9 ? "A sharp round." : score >= 6 ? "A good run." : "There is always tomorrow."}</h2>
            <p className="daily-result-copy">Answers are checked before the score is saved. Add a nickname to put this result on today's shared board.</p>
            <form className="daily-submit-form" onSubmit={(event) => void submitScore(event)}>
              <label htmlFor="daily-nickname">Nickname</label>
              <div className="daily-submit-row">
                <input id="daily-nickname" value={nickname} onChange={(event) => setNickname(event.target.value)} placeholder="Choose a name" maxLength={18} autoComplete="nickname" required />
                <button className="daily-primary" type="submit" disabled={submitStatus === "saving" || submitStatus === "saved" || submitStatus === "already" || !configured}>
                  {submitStatus === "saving" ? "Saving…" : submitStatus === "saved" ? "Saved" : submitStatus === "already" ? "Already added" : "Save score"}
                </button>
              </div>
              <p className="daily-privacy-note">No account or IP-based blocking. Nicknames and scores are public. A random browser ID limits one score per daily set; clearing browser data can reset it.</p>
              {message && <p className="daily-submit-message" role="status">{message}</p>}
              {!configured && <p className="daily-submit-message">The daily game works now. The shared table will appear after its free cloud database is connected.</p>}
            </form>
          </div>
        )}
      </section>

      <aside className="daily-leaderboard" aria-labelledby="daily-leaderboard-title">
        <div className="daily-board-heading">
          <p className="daily-game-eyebrow">TODAY / UTC</p>
          <h2 id="daily-leaderboard-title">Scoreboard</h2>
          <p>Quick rounds, names from around the world.</p>
        </div>
        {boardStatus === "loading" && <p className="daily-board-empty">Loading today's scores…</p>}
        {boardStatus === "offline" && <p className="daily-board-empty">The shared board will open when the free database is connected.</p>}
        {boardStatus === "error" && <p className="daily-board-empty">The score table is taking a short break. Your round is still safe.</p>}
        {boardStatus === "ready" && board.length === 0 && <p className="daily-board-empty">No scores yet today.<br />Be the first to put one up.</p>}
        {board.length > 0 && (
          <ol className="daily-board-list">
            {board.map((row, index) => (
              <li key={`${row.nickname}-${index}`} className={index < 3 ? `daily-board-rank rank-${index + 1}` : "daily-board-rank"}>
                <span className="daily-rank-number">{String(index + 1).padStart(2, "0")}</span>
                <span className="daily-rank-name">{row.nickname}</span>
                <strong>{row.score}<small>/10</small></strong>
              </li>
            ))}
          </ol>
        )}
        <div className="daily-board-note"><Icon name="check" size={16} /><span>A browser ID limits each daily set to one saved result. No email or account.</span></div>
      </aside>
    </div>
  );
}
