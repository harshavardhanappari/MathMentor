import React, { useState } from 'react';
import { CheckCircle2, XCircle, Trophy, ArrowRight, RotateCcw, Sparkles } from 'lucide-react';
import { apiFetch } from '../../api/client.js';
import MathText from '../MathText.jsx';
import ErrorBanner from '../ErrorBanner.jsx';
import { CardSkeleton } from '../Skeleton.jsx';

export default function QuizTab({ documentId }) {
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('medium');
  const [count, setCount] = useState(5);

  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [finished, setFinished] = useState(false);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const startQuiz = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setQuestions([]);
    setCurrentIndex(0);
    setSelectedOption(null);
    setAnswers([]);
    setFinished(false);
    setSaved(false);

    try {
      const res = await apiFetch(`/api/documents/${documentId}/quiz`, {
        method: 'POST',
        body: JSON.stringify({
          topic: topic.trim(),
          difficulty,
          count: Number(count),
        }),
      });
      if (!res.questions?.length) {
        throw new Error('No quiz questions were generated. Please try again.');
      }
      setQuestions(res.questions);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOption = (optIndex) => {
    if (selectedOption !== null) return; // Lock answer once chosen
    setSelectedOption(optIndex);
    const currentQ = questions[currentIndex];
    const isCorrect = optIndex === currentQ.correctIndex;
    setAnswers((prev) => [
      ...prev,
      {
        topic: currentQ.topic || 'General',
        isCorrect,
      },
    ]);
  };

  const buildTopicBreakdown = (answerList) => {
    const map = {};
    for (const ans of answerList) {
      if (!map[ans.topic]) {
        map[ans.topic] = { topic: ans.topic, correct: 0, total: 0 };
      }
      map[ans.topic].total += 1;
      if (ans.isCorrect) map[ans.topic].correct += 1;
    }
    return Object.values(map);
  };

  // Saves the finished quiz to MongoDB (also used by the "Retry saving" button).
  const saveResult = async () => {
    const score = answers.filter((a) => a.isCorrect).length;
    setSaving(true);
    setError('');
    try {
      await apiFetch('/api/results/quiz', {
        method: 'POST',
        body: JSON.stringify({
          documentId,
          difficulty,
          score,
          total: questions.length,
          topicBreakdown: buildTopicBreakdown(answers),
        }),
      });
      setSaved(true);
    } catch (err) {
      setError(`Quiz completed, but failed to save result: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleNext = async () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      return;
    }

    // Quiz finished: show the score screen and persist the result to MongoDB
    setFinished(true);
    await saveResult();
  };

  const resetQuiz = () => {
    setQuestions([]);
    setFinished(false);
    setCurrentIndex(0);
    setSelectedOption(null);
    setAnswers([]);
    setSaved(false);
  };

  if (loading) {
    return <CardSkeleton lines={5} />;
  }

  // Setup screen
  if (questions.length === 0) {
    return (
      <div className="space-y-4">
        <ErrorBanner message={error} onDismiss={() => setError('')} />
        <form
          onSubmit={startQuiz}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-5 max-w-2xl"
        >
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Configure Your Quiz
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Test your understanding with AI-generated multiple-choice questions from this PDF.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-3">
              <label
                htmlFor="quiz-topic"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                Topic focus (optional)
              </label>
              <input
                id="quiz-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Leave blank to cover the whole PDF"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="quiz-difficulty"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                Difficulty
              </label>
              <select
                id="quiz-difficulty"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="quiz-count"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                Questions
              </label>
              <select
                id="quiz-count"
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
              >
                {[3, 5, 8, 10].map((n) => (
                  <option key={n} value={n}>
                    {n} Questions
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <Sparkles className="h-4 w-4" />
            <span>Start Quiz</span>
          </button>
        </form>
      </div>
    );
  }

  // Results screen
  if (finished) {
    const score = answers.filter((a) => a.isCorrect).length;
    const percentage = Math.round((score / questions.length) * 100);
    const breakdown = buildTopicBreakdown(answers);

    return (
      <div className="space-y-5 max-w-2xl">
        <ErrorBanner message={error} onDismiss={() => setError('')} />

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
                <Trophy className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Quiz Complete!
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {saving
                    ? 'Saving your result...'
                    : saved
                    ? 'Saved to your Dashboard'
                    : 'Completed'}
                </p>
              </div>
            </div>

            <div className="text-right">
              <p className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">
                {percentage}%
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {score} / {questions.length} correct
              </p>
            </div>
          </div>

          {/* Topic Breakdown */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Topic Breakdown
            </h3>
            {breakdown.map((item) => {
              const pct = Math.round((item.correct / item.total) * 100);
              return (
                <div key={item.topic} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-slate-700 dark:text-slate-300">{item.topic}</span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {item.correct}/{item.total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-indigo-600 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {!saving && !saved && (
            <button
              type="button"
              onClick={saveResult}
              className="mr-2 inline-flex items-center gap-2 rounded-xl border border-indigo-600 px-4 py-2.5 text-sm font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <span>Retry saving</span>
            </button>
          )}
          <button
            type="button"
            onClick={resetQuiz}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Take Another Quiz</span>
          </button>
        </div>
      </div>
    );
  }

  // Active question screen
  const currentQ = questions[currentIndex];
  const progressPct = Math.round(((currentIndex + 1) / questions.length) * 100);
  const hasAnswered = selectedOption !== null;

  return (
    <div className="space-y-5 max-w-2xl">
      {/* Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
          <span>
            Question {currentIndex + 1} of {questions.length}
          </span>
          <span>{currentQ.topic}</span>
        </div>
        <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-5">
        <MathText className="text-base font-medium text-slate-900 dark:text-white">
          {currentQ.question}
        </MathText>

        <div className="space-y-2.5">
          {currentQ.options.map((opt, idx) => {
            const isSelected = selectedOption === idx;
            const isCorrect = idx === currentQ.correctIndex;

            let optionStyle =
              'border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 bg-white dark:bg-slate-950';
            if (hasAnswered) {
              if (isCorrect) {
                optionStyle =
                  'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200';
              } else if (isSelected) {
                optionStyle =
                  'border-rose-500 bg-rose-50/70 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200';
              } else {
                optionStyle =
                  'border-slate-200 dark:border-slate-800 opacity-60 bg-white dark:bg-slate-950';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={hasAnswered}
                onClick={() => handleSelectOption(idx)}
                className={`w-full flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left text-sm transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500 ${optionStyle}`}
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <MathText className="flex-1 min-w-0">{opt}</MathText>
                </div>

                {hasAnswered && isCorrect && (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                )}
                {hasAnswered && isSelected && !isCorrect && (
                  <XCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                )}
              </button>
            );
          })}
        </div>

        {/* Instant Feedback & Explanation */}
        {hasAnswered && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 space-y-2">
            <p
              className={`text-xs font-semibold uppercase tracking-wide ${
                selectedOption === currentQ.correctIndex
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {selectedOption === currentQ.correctIndex ? 'Correct!' : 'Incorrect'}
            </p>
            <MathText className="text-sm text-slate-700 dark:text-slate-300">
              {currentQ.explanation}
            </MathText>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <span>
                  {currentIndex + 1 < questions.length ? 'Next Question' : 'Finish Quiz'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
