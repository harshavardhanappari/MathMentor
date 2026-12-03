const TOKEN_KEY = 'mathmentor_token';
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const buildUrl = (path) => (path.startsWith('http') ? path : `${API_BASE}${path}`);

export const getStoredToken = () => localStorage.getItem(TOKEN_KEY);
export const setStoredToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearStoredToken = () => localStorage.removeItem(TOKEN_KEY);

let onUnauthorizedHandler = null;
export const registerUnauthorizedHandler = (fn) => {
  onUnauthorizedHandler = fn;
};

// Centralized fetch wrapper: attaches JWT Bearer header and converts errors into readable messages.
export async function apiFetch(path, options = {}) {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  // Only set JSON content-type when body is not FormData.
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response;
  try {
    response = await fetch(buildUrl(path), { ...options, headers });
  } catch {
    throw new Error('Network error. Please check your connection and make sure the server is running.');
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (response.status === 401) {
    clearStoredToken();
    if (onUnauthorizedHandler) {
      onUnauthorizedHandler();
    }
    throw new Error(data?.error || 'Session expired. Please log in again.');
  }

  if (!response.ok) {
    throw new Error(data?.error || `Request failed with status ${response.status}.`);
  }

  return data;
}

// Uploads a PDF with XMLHttpRequest so we can display a real upload progress bar.
export function uploadPdfWithProgress(file, title, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', buildUrl('/api/documents'));

    const token = getStoredToken();
    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      let data = null;
      try {
        data = JSON.parse(xhr.responseText || '{}');
      } catch {
        data = null;
      }

      if (xhr.status === 401) {
        clearStoredToken();
        if (onUnauthorizedHandler) {
          onUnauthorizedHandler();
        }
        reject(new Error(data?.error || 'Session expired. Please log in again.'));
        return;
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data);
      } else {
        reject(new Error(data?.error || `Upload failed with status ${xhr.status}.`));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error during upload. Please try again.'));
    };

    const formData = new FormData();
    formData.append('file', file);
    if (title) {
      formData.append('title', title);
    }

    xhr.send(formData);
  });
}
