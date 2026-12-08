# 5-Minute Speaking Practice

A mobile-friendly public speaking and English practice web app powered by Node.js, Express, MongoDB, and the Google Gemini API.

## Features
- **Single Self-Contained Page (`public/index.html`)**: Light & dark mode, big mobile tap targets, no frontend build step.
- **Daily Mystery Topic Draw**: Hidden pool of 80 research-worthy speaking topics, 1 draw per day, immediate pool decrement (`80 -> 79`), automatic new round after all 80 are used.
- **5-Step Research Checklist & 5-Minute Timer**: Define it, origin/study, 2 examples, misconception, hook & closing takeaway.
- **Post-Talk Self-Rating & Coaching**: Rate 1–5 across 6 delivery skills and get your average, strongest skill, specific fix for tomorrow, and comparison with your previous session.
- **AI Script Test & Photo Reader**: Paste text, upload `.txt`/`.md`, or upload script photos (Gemini Vision OCR). Scores grammar, drama, structure, and topic coverage (/10), checks word count vs 5 minutes at 140 wpm, lists grammar fixes with reasons, 3 drama ideas, and a stronger opening line.
- **Practice Video Visual Check**: Samples 6 evenly spaced frames in-browser and scores eye contact, posture, gestures, expression, and framing with strengths and 3 fixes (audio is not analyzed).
- **Daily 8-Question English Quiz**: Fresh daily MCQs across spelling, subject-verb agreement, prepositions, tenses, articles, and question word order, avoiding recent repeats with a 72-question built-in fallback bank.
- **Permanent Account Persistence + Local Backup**: Saves to MongoDB with `localStorage` backup and zero reset buttons.

## Quick Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create `.env` from `.env.example` and fill in your credentials:
   ```bash
   cp .env.example .env
   ```
   Set:
   - `MONGODB_URI`: Your MongoDB Atlas connection string
   - `MONGODB_DB_NAME`: Database name (e.g. `speaking_practice`)
   - `GEMINI_API_KEY`: Your Google Gemini API key
   - `SESSION_SECRET`: A long random secret string for signing auth cookies

3. Start the app:
   ```bash
   npm start
   ```
   Open `http://localhost:3000`.

## Hosting on Vercel
The repo includes [api/index.js](api/index.js) and [vercel.json](vercel.json) for serverless deployment on Vercel:
1. Push your code (`.env` is gitignored) and import the project in Vercel.
2. In **Vercel Project → Settings → Environment Variables**, add:
   - `MONGODB_URI`
   - `MONGODB_DB_NAME`
   - `GEMINI_API_KEY`
   - `SESSION_SECRET`
3. In **MongoDB Atlas → Network Access**, allow `0.0.0.0/0` so Vercel's serverless functions can connect.
4. Redeploy.

## Hosting on Render / Railway / Fly / VPS
This app also runs as a standard Node.js web service (`npm start`):
- Build command: `npm install`
- Start command: `npm start`
- Environment variables: `MONGODB_URI`, `MONGODB_DB_NAME`, `GEMINI_API_KEY`, `SESSION_SECRET` (and `NODE_ENV=production`).
