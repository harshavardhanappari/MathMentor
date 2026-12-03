import React, { useEffect, useRef, useState } from 'react';
import { Send, Trash2, Bot, User, MessageSquare } from 'lucide-react';
import { apiFetch } from '../../api/client.js';
import MathText from '../MathText.jsx';
import ErrorBanner from '../ErrorBanner.jsx';
import ConfirmDialog from '../ConfirmDialog.jsx';
import { CardSkeleton } from '../Skeleton.jsx';

const STARTER_QUESTIONS = [
  'Explain the main theorem in this document step by step.',
  'Walk through a worked example using the formulas in this PDF.',
  'What are the key assumptions or boundary conditions mentioned?',
];

export default function ChatTab({ documentId }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    setLoadingHistory(true);
    setError('');
    apiFetch(`/api/documents/${documentId}/chat`)
      .then((res) => setMessages(res.messages || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoadingHistory(false));
  }, [documentId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (textToSend) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    setError('');
    setInput('');
    const optimisticUserMsg = {
      _id: `temp-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };
    setMessages((prev) => [...prev, optimisticUserMsg]);
    setSending(true);

    try {
      const res = await apiFetch(`/api/documents/${documentId}/chat`, {
        method: 'POST',
        body: JSON.stringify({ message: trimmed }),
      });
      setMessages((prev) => [
        ...prev,
        {
          _id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: res.reply,
        },
      ]);
    } catch (err) {
      setError(err.message);
      setMessages((prev) => prev.filter((m) => m._id !== optimisticUserMsg._id));
      setInput(trimmed);
    } finally {
      setSending(false);
    }
  };

  const handleClearChat = async () => {
    setClearing(true);
    setError('');
    try {
      await apiFetch(`/api/documents/${documentId}/chat`, { method: 'DELETE' });
      setMessages([]);
      setConfirmClearOpen(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setClearing(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Ask MathMentor about this PDF
          </h2>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            disabled={sending || clearing}
            onClick={() => setConfirmClearOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-rose-500"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear chat</span>
          </button>
        )}
      </div>

      {error && (
        <div className="p-4 pb-0">
          <ErrorBanner message={error} onDismiss={() => setError('')} />
        </div>
      )}

      {/* Messages area */}
      <div className="flex-1 min-h-[360px] max-h-[540px] overflow-y-auto p-5 space-y-4">
        {loadingHistory ? (
          <CardSkeleton lines={3} />
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
              <Bot className="h-6 w-6" />
            </div>
            <p className="text-sm font-medium text-slate-900 dark:text-white">
              Start a conversation with your document
            </p>
            <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
              Answers are grounded in your PDF with step-by-step LaTeX derivations.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {STARTER_QUESTIONS.map((q, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={sending}
                  onClick={() => sendMessage(q)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-xs text-slate-700 dark:text-slate-300 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors text-left"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg._id}
                className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                    isUser
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {isUser ? (
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  ) : (
                    <MathText>{msg.content}</MathText>
                  )}
                </div>

                {isUser && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            );
          })
        )}

        {sending && (
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
              <Bot className="h-4 w-4" />
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 animate-bounce rounded-full bg-indigo-500" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-indigo-500 [animation-delay:150ms]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-indigo-500 [animation-delay:300ms]" />
                <span className="ml-1">Analyzing PDF &amp; writing solution...</span>
              </span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input form */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-slate-200 dark:border-slate-800 p-4 flex gap-2.5 bg-slate-50/70 dark:bg-slate-900"
      >
        <label htmlFor="chat-input" className="sr-only">
          Ask a question about this PDF
        </label>
        <input
          id="chat-input"
          type="text"
          value={input}
          disabled={sending}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about a theorem, derivation, or equation..."
          className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <Send className="h-4 w-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear chat history?"
        message="This will permanently delete all messages in this document's conversation."
        confirmLabel="Clear chat"
        loading={clearing}
        onConfirm={handleClearChat}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
}
