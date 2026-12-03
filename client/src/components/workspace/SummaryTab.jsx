import React, { useEffect, useState } from 'react';
import { Copy, RefreshCw, Sparkles, BookMarked } from 'lucide-react';
import { apiFetch } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import MathText from '../MathText.jsx';
import ErrorBanner from '../ErrorBanner.jsx';
import { CardSkeleton } from '../Skeleton.jsx';

const formatLatexBlock = (latex) => {
  const trimmed = (latex || '').trim();
  if (trimmed.startsWith('$$') && trimmed.endsWith('$$')) return trimmed;
  if (trimmed.startsWith('$') && trimmed.endsWith('$')) return `$$${trimmed.slice(1, -1)}$$`;
  return `$$${trimmed}$$`;
};

export default function SummaryTab({ documentId }) {
  const [mode, setMode] = useState('exam');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { addToast } = useToast();

  const loadSummary = async (targetMode, refresh = false) => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch(`/api/documents/${documentId}/summary`, {
        method: 'POST',
        body: JSON.stringify({ mode: targetMode, refresh }),
      });
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary(mode, false);
  }, [documentId, mode]);

  const handleCopyLatex = async (latex) => {
    try {
      await navigator.clipboard.writeText(latex);
      addToast('LaTeX copied to clipboard!');
    } catch {
      addToast('Could not access clipboard.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Mode Toggle + Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Summary mode"
          className="inline-flex rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 shadow-sm"
        >
          {[
            { id: 'exam', label: 'Exam Mode' },
            { id: 'beginner', label: 'Beginner Mode' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={loading}
              onClick={() => setMode(item.id)}
              className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                mode === item.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => loadSummary(mode, true)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Regenerate</span>
        </button>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {loading ? (
        <div className="space-y-4">
          <CardSkeleton lines={5} />
          <CardSkeleton lines={3} />
        </div>
      ) : data ? (
        <>
          {/* Summary Card */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
            <div className="mb-3 flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
              <Sparkles className="h-5 w-5" />
              <h2 className="text-base font-semibold">
                {mode === 'exam' ? 'Exam-Ready Summary' : 'Beginner-Friendly Summary'}
              </h2>
            </div>
            <MathText className="text-slate-700 dark:text-slate-300 text-sm sm:text-base">
              {data.summary}
            </MathText>
          </section>

          {/* Key Concepts */}
          {data.keyConcepts?.length > 0 && (
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
              <h2 className="mb-3 text-base font-semibold text-slate-900 dark:text-white">
                Key Concepts
              </h2>
              <div className="flex flex-wrap gap-2">
                {data.keyConcepts.map((concept, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center rounded-full bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-100 dark:border-indigo-900 px-3.5 py-1 text-xs sm:text-sm font-medium text-indigo-700 dark:text-indigo-300"
                  >
                    <MathText>{concept}</MathText>
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Formula Sheet */}
          {data.formulas?.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <BookMarked className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Formula Sheet
                </h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {data.formulas.map((formula, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                          {formula.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => handleCopyLatex(formula.latex)}
                          aria-label={`Copy LaTeX for ${formula.name}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy LaTeX</span>
                        </button>
                      </div>

                      <div className="my-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 px-3 py-2 border border-slate-100 dark:border-slate-800">
                        <MathText>{formatLatexBlock(formula.latex)}</MathText>
                      </div>
                    </div>

                    {formula.description && (
                      <MathText className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                        {formula.description}
                      </MathText>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      ) : null}
    </div>
  );
}
