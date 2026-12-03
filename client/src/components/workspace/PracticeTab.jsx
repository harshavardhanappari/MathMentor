import React, { useState } from 'react';
import { Lightbulb, Eye, EyeOff, Sparkles, Dumbbell } from 'lucide-react';
import { apiFetch } from '../../api/client.js';
import MathText from '../MathText.jsx';
import ErrorBanner from '../ErrorBanner.jsx';
import EmptyState from '../EmptyState.jsx';
import { CardSkeleton } from '../Skeleton.jsx';

export default function PracticeTab({ documentId }) {
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('medium');
  const [count, setCount] = useState(3);
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [visibleHints, setVisibleHints] = useState({});
  const [visibleSolutions, setVisibleSolutions] = useState({});

  const handleGenerate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setVisibleHints({});
    setVisibleSolutions({});

    try {
      const res = await apiFetch(`/api/documents/${documentId}/problems`, {
        method: 'POST',
        body: JSON.stringify({
          topic: topic.trim(),
          difficulty,
          count: Number(count),
        }),
      });
      setProblems(res.problems || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleHint = (idx) => {
    setVisibleHints((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const toggleSolution = (idx) => {
    setVisibleSolutions((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <div className="space-y-6">
      {/* Controls */}
      <form
        onSubmit={handleGenerate}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm grid gap-4 sm:grid-cols-4 items-end"
      >
        <div className="sm:col-span-2">
          <label
            htmlFor="practice-topic"
            className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
          >
            Topic (optional)
          </label>
          <input
            id="practice-topic"
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g., Eigenvalues, Laplace Transform"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div>
          <label
            htmlFor="practice-difficulty"
            className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
          >
            Difficulty
          </label>
          <select
            id="practice-difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>

        <div className="flex gap-2 items-end">
          <div className="w-20">
            <label
              htmlFor="practice-count"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
            >
              Count
            </label>
            <select
              id="practice-count"
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
            >
              {[1, 2, 3, 5, 8].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <Sparkles className="h-4 w-4" />
            <span>{loading ? 'Generating...' : 'Generate'}</span>
          </button>
        </div>
      </form>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {loading ? (
        <div className="space-y-4">
          <CardSkeleton lines={4} />
          <CardSkeleton lines={4} />
        </div>
      ) : problems.length === 0 ? (
        <EmptyState
          icon={Dumbbell}
          title="No practice problems yet"
          description="Choose a topic and difficulty above, then click Generate to create custom math problems from your PDF."
        />
      ) : (
        <div className="space-y-4">
          {problems.map((prob, idx) => (
            <article
              key={idx}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Problem {idx + 1}
                </span>
                <div className="flex items-center gap-2">
                  {prob.topic && (
                    <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                      {prob.topic}
                    </span>
                  )}
                  <span className="rounded-full bg-violet-50 dark:bg-violet-950 px-2.5 py-0.5 text-xs font-medium capitalize text-violet-700 dark:text-violet-300">
                    {prob.difficulty}
                  </span>
                </div>
              </div>

              <MathText className="text-slate-800 dark:text-slate-200 text-sm sm:text-base">
                {prob.question}
              </MathText>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => toggleHint(idx)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 px-3 py-1.5 text-xs font-medium text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/60 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  <span>{visibleHints[idx] ? 'Hide Hint' : 'Show Hint'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleSolution(idx)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/70 dark:bg-indigo-950/30 px-3 py-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-950/60 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {visibleSolutions[idx] ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                  <span>{visibleSolutions[idx] ? 'Hide Solution' : 'Reveal Solution'}</span>
                </button>
              </div>

              {visibleHints[idx] && (
                <div className="rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20 p-4 text-sm text-amber-950 dark:text-amber-200">
                  <p className="font-semibold text-xs uppercase tracking-wide mb-1">Hint</p>
                  <MathText>{prob.hint}</MathText>
                </div>
              )}

              {visibleSolutions[idx] && (
                <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 text-sm text-slate-800 dark:text-slate-200">
                  <p className="font-semibold text-xs uppercase tracking-wide text-emerald-700 dark:text-emerald-400 mb-1">
                    Step-by-Step Solution
                  </p>
                  <MathText>{prob.solution}</MathText>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
