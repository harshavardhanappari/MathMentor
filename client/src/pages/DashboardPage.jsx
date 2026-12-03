import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { FileText, CheckSquare, TrendingUp, Award, BarChart3 } from 'lucide-react';
import { apiFetch } from '../api/client.js';
import { formatDate } from '../utils/formatters.js';
import ErrorBanner from '../components/ErrorBanner.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { CardSkeleton } from '../components/Skeleton.jsx';

export default function DashboardPage() {
  const [documentsCount, setDocumentsCount] = useState(0);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    Promise.all([apiFetch('/api/documents'), apiFetch('/api/results/quiz')])
      .then(([docRes, quizRes]) => {
        setDocumentsCount(docRes.documents?.length || 0);
        setResults(quizRes.results || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  // Compute summary stats, score-over-time series, and topic-wise accuracy.
  const { avgScore, bestScore, lineData, topicData, weakestTopic } = useMemo(() => {
    if (results.length === 0) {
      return {
        avgScore: 0,
        bestScore: 0,
        lineData: [],
        topicData: [],
        weakestTopic: null,
      };
    }

    const percentages = results.map((r) => Math.round((r.score / r.total) * 100));
    const avg = Math.round(percentages.reduce((a, b) => a + b, 0) / percentages.length);
    const best = Math.max(...percentages);

    const line = results.map((r, idx) => ({
      name: `Quiz ${idx + 1}`,
      date: formatDate(r.createdAt),
      doc: r.documentId?.title || 'Document',
      scorePct: Math.round((r.score / r.total) * 100),
    }));

    const topicMap = {};
    for (const r of results) {
      for (const item of r.topicBreakdown || []) {
        if (!topicMap[item.topic]) {
          topicMap[item.topic] = { topic: item.topic, correct: 0, total: 0 };
        }
        topicMap[item.topic].correct += item.correct;
        topicMap[item.topic].total += item.total;
      }
    }

    const topics = Object.values(topicMap).map((t) => ({
      topic: t.topic,
      accuracy: Math.round((t.correct / t.total) * 100),
      attempts: t.total,
    }));

    let weakest = null;
    if (topics.length > 0) {
      weakest = topics.reduce((min, curr) =>
        curr.accuracy < min.accuracy ? curr : min
      );
      // If every topic is 100%, there is no weak topic to highlight.
      if (weakest.accuracy === 100) weakest = null;
    }

    return {
      avgScore: avg,
      bestScore: best,
      lineData: line,
      topicData: topics,
      weakestTopic: weakest,
    };
  }, [results]);

  const statCards = [
    {
      label: 'Documents',
      value: documentsCount,
      icon: FileText,
      color: 'text-indigo-600 bg-indigo-50 dark:text-indigo-400 dark:bg-indigo-950',
    },
    {
      label: 'Quizzes Taken',
      value: results.length,
      icon: CheckSquare,
      color: 'text-violet-600 bg-violet-50 dark:text-violet-400 dark:bg-violet-950',
    },
    {
      label: 'Average Score',
      value: `${avgScore}%`,
      icon: TrendingUp,
      color: 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950',
    },
    {
      label: 'Best Score',
      value: `${bestScore}%`,
      icon: Award,
      color: 'text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-950',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Progress Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Track your quiz performance over time and spot topics that need extra practice.
        </p>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <CardSkeleton lines={1} />
          <CardSkeleton lines={1} />
          <CardSkeleton lines={1} />
          <CardSkeleton lines={1} />
        </div>
      ) : (
        <>
          {/* Stat Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm flex items-center gap-4"
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${card.color}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {card.label}
                    </p>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white">
                      {card.value}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {results.length === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No quiz results yet"
              description="Open any document in your library and complete a quiz to see your score trends and topic accuracy here."
              action={
                <Link
                  to="/library"
                  className="inline-flex items-center rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  Go to Library
                </Link>
              }
            />
          ) : (
            <div className="grid gap-6 lg:grid-cols-2">
              {/* LineChart: Quiz Score Over Time */}
              <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
                  Quiz Score (%) Over Time
                </h2>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={lineData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="#94a3b8" />
                      <Tooltip
                        formatter={(value) => [`${value}%`, 'Score']}
                        labelFormatter={(label, payload) => {
                          const item = payload?.[0]?.payload;
                          return item ? `${label} · ${item.doc} (${item.date})` : label;
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="scorePct"
                        stroke="#6366f1"
                        strokeWidth={3}
                        dot={{ r: 4, fill: '#6366f1' }}
                        activeDot={{ r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </section>

              {/* BarChart: Topic-Wise Accuracy (weakest topic highlighted in rose) */}
              <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    Topic-Wise Accuracy (%)
                  </h2>
                  {weakestTopic && (
                    <span className="rounded-full bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 px-3 py-0.5 text-xs font-medium text-rose-700 dark:text-rose-300">
                      Weakest: {weakestTopic.topic} ({weakestTopic.accuracy}%)
                    </span>
                  )}
                </div>

                {topicData.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400 py-12 text-center">
                    No topic breakdown recorded for your quizzes yet.
                  </p>
                ) : (
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={topicData}
                        margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
                        <XAxis dataKey="topic" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="#94a3b8" />
                        <Tooltip formatter={(value) => [`${value}%`, 'Accuracy']} />
                        <Bar dataKey="accuracy" radius={[8, 8, 0, 0]}>
                          {topicData.map((entry) => (
                            <Cell
                              key={entry.topic}
                              fill={
                                weakestTopic && entry.topic === weakestTopic.topic
                                  ? '#f43f5e'
                                  : '#6366f1'
                              }
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
}
