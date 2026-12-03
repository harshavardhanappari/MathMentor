import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, FileText, Sparkles, MessageSquare, Dumbbell, CheckSquare } from 'lucide-react';
import { apiFetch } from '../api/client.js';
import { formatDate, formatFileSize } from '../utils/formatters.js';
import ErrorBanner from '../components/ErrorBanner.jsx';
import { Skeleton } from '../components/Skeleton.jsx';
import SummaryTab from '../components/workspace/SummaryTab.jsx';
import ChatTab from '../components/workspace/ChatTab.jsx';
import PracticeTab from '../components/workspace/PracticeTab.jsx';
import QuizTab from '../components/workspace/QuizTab.jsx';

const TABS = [
  { id: 'summary', label: 'Summary', icon: Sparkles },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'practice', label: 'Practice', icon: Dumbbell },
  { id: 'quiz', label: 'Quiz', icon: CheckSquare },
];

export default function WorkspacePage() {
  const { id } = useParams();
  const [doc, setDoc] = useState(null);
  const [activeTab, setActiveTab] = useState('summary');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    apiFetch(`/api/documents/${id}`)
      .then((res) => setDoc(res.document))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/library"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Library</span>
        </Link>

        {loading ? (
          <div className="mt-3 space-y-2">
            <Skeleton className="h-7 w-64" />
            <Skeleton className="h-4 w-40" />
          </div>
        ) : doc ? (
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                {doc.title}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {doc.fileName} · {formatFileSize(doc.fileSize)} · Uploaded {formatDate(doc.createdAt)}
              </p>
            </div>
          </div>
        ) : null}
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {doc && (
        <>
          {/* Tab Bar */}
          <div
            role="tablist"
            aria-label="Document workspace tabs"
            className="flex flex-wrap gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-3"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={isActive}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Active Tab Panel */}
          <div role="tabpanel">
            {activeTab === 'summary' && <SummaryTab documentId={doc._id} />}
            {activeTab === 'chat' && <ChatTab documentId={doc._id} />}
            {activeTab === 'practice' && <PracticeTab documentId={doc._id} />}
            {activeTab === 'quiz' && <QuizTab documentId={doc._id} />}
          </div>
        </>
      )}
    </div>
  );
}
