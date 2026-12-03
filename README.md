# MathMentor — AI Math & Engineering Document Analyser

MathMentor is a full-stack MERN + Gemini AI web application where students and engineers upload math or engineering PDFs (up to 10 MB) and get:
- **Exam & Beginner Summaries** with key concept chips and a copyable **Formula Sheet** (rendered with KaTeX).
- **Document-Grounded Chat** with step-by-step LaTeX derivations and persistent conversation history.
- **Practice Problem Generator** with topic/difficulty controls, hints, and step-by-step solutions.
- **Interactive Quizzes** with instant feedback, explanations, and topic breakdowns saved to MongoDB.
- **Progress Dashboard** powered by Recharts (`LineChart` for score trends, `BarChart` for topic accuracy with the weakest topic highlighted).

Instead of RAG or text extraction—which breaks equations, matrices, and integrals—MathMentor sends the entire PDF directly to Gemini as inline base64 data.

---

## Tech Stack
- **Frontend:** React, Vite, Tailwind CSS, React Router, `react-markdown` + `remark-math` + `rehype-katex` + KaTeX, Recharts, Lucide Icons
- **Backend:** Node.js, Express (ES Modules), Mongoose + MongoDB, Multer, `bcryptjs`, `jsonwebtoken`, `express-rate-limit`, `@google/genai`

---

## Setup Steps

### 1. Prerequisites
- Node.js 18+ (`node -v`)
- MongoDB (local Community Server or MongoDB Atlas)
- A Google Gemini API key

### 2. Get a Gemini API Key
1. Go to [Google AI Studio](https://aistudio.google.com/).
2. Sign in with your Google account and click **Get API key** → **Create API key**.
3. Copy the key; you will paste it into `server/.env` as `GEMINI_API_KEY`.

### 3. MongoDB: Local vs Atlas
- **Local MongoDB:** Install MongoDB Community Server and start the service, then use:
  ```env
  MONGODB_URI=mongodb://127.0.0.1:27017/mathmentor
  ```
- **MongoDB Atlas (cloud):** Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas), add a database user, allow your IP (`0.0.0.0/0` for dev), and copy the connection string:
  ```env
  MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/mathmentor?retryWrites=true&w=majority
  ```

### 4. Configure & Run the Backend (`server/`)
```bash
cd server
npm install
cp .env.example .env      # Windows (cmd): copy .env.example .env
```
Edit `server/.env` and fill in `MONGODB_URI`, a long random `JWT_SECRET`, and your `GEMINI_API_KEY`.

Start the backend in development mode:
```bash
npm run dev
```
The API will run at `http://localhost:5000` (health check: `GET http://localhost:5000/api/health`).

### 5. Configure & Run the Frontend (`client/`)
Open a second terminal:
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173` in your browser. Vite's dev proxy automatically forwards `/api/*` requests to `http://localhost:5000`.

---

## Troubleshooting

| Issue | Likely Cause & Fix |
| :--- | :--- |
| **KaTeX math renders as raw text or misaligned symbols** | Ensure `import 'katex/dist/katex.min.css';` is present in `client/src/main.jsx` and `katex` is installed in `client/package.json`. |
| **429 Too Many Requests / Resource Exhausted** | Either the Express rate limiter (`server/middleware/rateLimiter.js`) or Gemini's free-tier quota was hit. Wait a minute; `gemini.js` automatically retries 429/503 with exponential backoff. |
| **Model not found / 404 from Gemini** | Check `GEMINI_MODEL` in `server/.env`. Use a valid Gemini model ID such as `gemini-3.5-flash-lite`. |
| **PDF upload rejected (413 / too large)** | MathMentor enforces a strict **10 MB** limit (both in `LibraryPage.jsx` and Multer `server/middleware/upload.js`). Compress or split the PDF before uploading. |
| **401 Unauthorized / redirected to Login** | Your JWT expired (7-day lifetime), `JWT_SECRET` changed on the server, or `localStorage` was cleared. Log in again to issue a fresh token. |
