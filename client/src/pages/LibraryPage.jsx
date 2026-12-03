import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { UploadCloud, FileText, Trash2, ArrowRight, BookOpen } from 'lucide-react';
import { apiFetch, uploadPdfWithProgress } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate, formatFileSize } from '../utils/formatters.js';
import ErrorBanner from '../components/ErrorBanner.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { CardSkeleton } from '../components/Skeleton.jsx';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export default function LibraryPage() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fileInputRef = useRef(null);
  const { addToast } = useToast();

  const fetchDocuments = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/api/documents');
      setDocuments(res.documents || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const handleFileSelected = async (file) => {
    if (!file) return;
    setError('');

    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('Only PDF files (.pdf) are supported.');
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError(
        `This file is ${formatFileSize(file.size)}, which exceeds the 10 MB limit. Please upload a smaller PDF.`
      );
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    try {
      const res = await uploadPdfWithProgress(file, '', (pct) => setUploadProgress(pct));
      setDocuments((prev) => [res.document, ...prev]);
      addToast('PDF uploaded successfully!');
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    handleFileSelected(file);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    try {
      await apiFetch(`/api/documents/${deleteTarget._id}`, { method: 'DELETE' });
      setDocuments((prev) => prev.filter((d) => d._id !== deleteTarget._id));
      addToast('Document deleted.');
      setDeleteTarget(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Document Library
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Upload a math or engineering PDF (up to 10 MB) to summarize, chat, practice, and take quizzes.
        </p>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {/* Drag-and-drop Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
          isDragging
            ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30'
            : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,.pdf"
          disabled={uploading}
          onChange={(e) => handleFileSelected(e.target.files?.[0])}
          className="sr-only"
          id="pdf-upload-input"
        />

        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
          <UploadCloud className="h-6 w-6" />
        </div>

        <p className="text-sm font-medium text-slate-900 dark:text-white">
          {uploading
            ? `Uploading PDF... ${uploadProgress}%`
            : 'Drag and drop your PDF here, or browse from your computer'}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          PDF only · Maximum size 10 MB
        </p>

        {uploading ? (
          <div className="mx-auto mt-4 max-w-xs">
            <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-150"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        ) : (
          <label
            htmlFor="pdf-upload-input"
            className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors focus-within:ring-2 focus-within:ring-indigo-500"
          >
            <span>Select PDF</span>
          </label>
        )}
      </div>

      {/* Document Grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <CardSkeleton lines={2} />
          <CardSkeleton lines={2} />
          <CardSkeleton lines={2} />
        </div>
      ) : documents.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Your library is empty"
          description="Upload your first lecture notes, textbook chapter, or problem set PDF above to get started."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {documents.map((doc) => (
            <article
              key={doc._id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm hover:shadow-md transition-shadow"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
                    <FileText className="h-5 w-5" />
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(doc)}
                    aria-label={`Delete ${doc.title}`}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 transition-colors focus:outline-none focus:ring-2 focus:ring-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-white line-clamp-2">
                  {doc.title}
                </h2>
                <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                  {doc.fileName}
                </p>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {formatFileSize(doc.fileSize)} · {formatDate(doc.createdAt)}
                </span>
                <Link
                  to={`/documents/${doc._id}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 focus:outline-none focus:underline"
                >
                  <span>Open</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete document?"
        message={`"${deleteTarget?.title}" and all of its chat history and quiz results will be permanently deleted.`}
        confirmLabel="Delete PDF"
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
