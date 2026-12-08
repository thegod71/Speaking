const { QUIZ_CATEGORIES, selectFallbackQuiz } = require("./quizBank");

function getApiKey() {
  const key = (process.env.GEMINI_API_KEY || "").trim();
  if (!key || key === "your_gemini_api_key_here") return null;
  return key;
}

function getModelCandidates() {
  const configured = (process.env.GEMINI_MODEL || "").trim();
  const candidates = [
    configured,
    "gemini-3.8-flash",
    "gemini-3.6-flash",
    "gemini-2.5-flash"
  ].filter(Boolean);
  return [...new Set(candidates)];
}

function extractJsonText(rawText) {
  if (!rawText) throw new Error("Empty response from Gemini");
  let text = String(rawText).trim();
  // Strip optional markdown code fences
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    text = fenceMatch[1].trim();
  }
  return JSON.parse(text);
}

async function callGemini(parts, { expectJson = false, temperature = 0.4 } = {}) {
  const apiKey = getApiKey();
  if (!apiKey) {
    const err = new Error("GEMINI_API_KEY is not configured on the server.");
    err.code = "NO_GEMINI_KEY";
    throw err;
  }

  const models = getModelCandidates();
  let lastError = null;

  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const body = {
      contents: [{ role: "user", parts }],
      generationConfig: {
        temperature,
        ...(expectJson ? { responseMimeType: "application/json" } : {})
      }
    };

    try {
      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(45000)
      });

      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        const msg = data?.error?.message || `HTTP ${resp.status}`;
        lastError = new Error(`[${model}] ${msg}`);
        // Try next model on 404/400 model-not-found or overload
        if (resp.status === 404 || resp.status === 400 || resp.status === 429 || resp.status >= 500) {
          continue;
        }
        throw lastError;
      }

      const candidateText =
        data?.candidates?.[0]?.content?.parts
          ?.map((p) => p.text || "")
          .join("\n")
          .trim() || "";

      if (!candidateText) {
        lastError = new Error(`[${model}] Empty candidate text`);
        continue;
      }

      return {
        model,
        text: candidateText,
        json: expectJson ? extractJsonText(candidateText) : null
      };
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error("Gemini request failed across all candidate models.");
}

function computeSpeechMetrics(scriptText) {
  const words = String(scriptText || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const wordCount = words.length;
  const wpm = 140;
  const targetWords = 5 * wpm; // 700 words
  const estimatedSeconds = Math.round((wordCount / wpm) * 60);
  const targetSeconds = 300;
  const deltaSeconds = estimatedSeconds - targetSeconds;
  return {
    wordCount,
    wpm,
    targetWords,
    estimatedSeconds,
    targetSeconds,
    deltaSeconds
  };
}

function clampScore(n, min = 1, max = 10) {
  const v = Number(n);
  if (Number.isNaN(v)) return 6;
  return Math.max(min, Math.min(max, Math.round(v)));
}

function buildHeuristicScriptAnalysis(scriptText, topic, metrics, reason) {
  const sentences = scriptText
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const hasQuestion = /\?/.test(scriptText);
  const lengthRatio = metrics.wordCount / metrics.targetWords;
  const paceScore = lengthRatio >= 0.8 && lengthRatio <= 1.2 ? 8 : lengthRatio >= 0.5 ? 6 : 4;
  const lower = scriptText.toLowerCase();
  const topicWords = String(topic || "")
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 3);
  const topicHits = topicWords.filter((w) => lower.includes(w)).length;
  const topicScore = topic
    ? topicHits > 0
      ? Math.min(9, 5 + topicHits * 2)
      : 4
    : 7;

  return {
    aiUsed: false,
    fallbackReason: reason,
    metrics,
    scores: {
      grammar: 7,
      drama: hasQuestion ? 7 : 5,
      structure: sentences.length >= 6 ? 7 : 5,
      topicCoverage: topicScore
    },
    dramaBreakdown: {
      hook: hasQuestion
        ? "Contains a question, which helps pull listeners in."
        : "Opening reads as a statement; consider starting with a bold contrast or question.",
      emotion: "Add a personal stake or vivid concrete image to heighten emotion.",
      pacing: `Estimated ${Math.floor(metrics.estimatedSeconds / 60)}m ${
        metrics.estimatedSeconds % 60
      }s at 140 wpm (${metrics.wordCount}/${metrics.targetWords} words).`,
      ending: "Close with a crisp one-sentence takeaway your audience can repeat."
    },
    grammarFixes: [
      {
        original: "Offline heuristic check only",
        corrected: "Configure GEMINI_API_KEY for line-by-line grammar corrections",
        reason: "Deep grammar & phrasing analysis requires the Gemini API key."
      }
    ],
    dramaIdeas: [
      "Open in the middle of a real-world moment or surprising statistic before naming the concept.",
      "Insert a deliberate 2-second pause marker right before your key turn or misconception reveal.",
      "Echo your opening image or question in the final sentence for a memorable full-circle ending."
    ],
    strongerOpeningLine: topic
      ? `What if the smartest decision you made today was actually shaped by ${topic} without you noticing?`
      : "Most people think they choose freely—until you look at the hidden rule steering every choice.",
    summary: `Basic length & structure estimate (${paceScore}/10 pacing fit). Add GEMINI_API_KEY in .env for full AI coaching.`
  };
}

async function analyzeScript(scriptText, topic) {
  const cleanText = String(scriptText || "").trim();
  const metrics = computeSpeechMetrics(cleanText);

  if (!cleanText) {
    throw new Error("Please paste or upload a script first.");
  }

  const topicLine = topic
    ? `Today's assigned speaking topic: "${topic}".`
    : "No specific topic was locked; evaluate focus and clarity on the script's own topic.";

  const prompt = `You are an expert English public-speaking and drama coach helping a non-native English speaker deliver a compelling 5-minute talk (~700 words at 140 wpm).

${topicLine}

Analyze the script below and respond ONLY with valid JSON matching this exact schema:
{
  "scores": {
    "grammar": <integer 1-10>,
    "drama": <integer 1-10 evaluating hook, emotion, pacing, and ending>,
    "structure": <integer 1-10 evaluating intro, body transitions, examples, takeaway>,
    "topicCoverage": <integer 1-10 evaluating depth, accuracy, examples, and misconception handling>
  },
  "dramaBreakdown": {
    "hook": "<1 concise sentence>",
    "emotion": "<1 concise sentence>",
    "pacing": "<1 concise sentence>",
    "ending": "<1 concise sentence>"
  },
  "grammarFixes": [
    {
      "original": "<exact phrase from script>",
      "corrected": "<natural improved phrase>",
      "reason": "<short 1-line grammar or word-choice reason>"
    }
  ],
  "dramaIdeas": [
    "<idea 1 to make the talk more dramatic/engaging>",
    "<idea 2>",
    "<idea 3>"
  ],
  "strongerOpeningLine": "<one punchy, speakable opening line>",
  "summary": "<2-sentence encouraging overall verdict>"
}

Rules:
- Provide 3 to 8 concrete grammarFixes if issues exist (or 1-2 subtle polish suggestions if grammar is already strong).
- Provide exactly 3 dramaIdeas.
- Keep reasons and notes concise and practical for spoken delivery.

SCRIPT (${metrics.wordCount} words):
"""
${cleanText.slice(0, 18000)}
"""`;

  try {
    const res = await callGemini([{ text: prompt }], {
      expectJson: true,
      temperature: 0.35
    });
    const j = res.json || {};
    return {
      aiUsed: true,
      model: res.model,
      metrics,
      scores: {
        grammar: clampScore(j?.scores?.grammar),
        drama: clampScore(j?.scores?.drama),
        structure: clampScore(j?.scores?.structure),
        topicCoverage: clampScore(j?.scores?.topicCoverage)
      },
      dramaBreakdown: {
        hook: String(j?.dramaBreakdown?.hook || "Evaluate your opening hook."),
        emotion: String(j?.dramaBreakdown?.emotion || "Add concrete human stakes."),
        pacing: String(j?.dramaBreakdown?.pacing || "Vary sentence length for rhythm."),
        ending: String(j?.dramaBreakdown?.ending || "End with a crisp takeaway.")
      },
      grammarFixes: Array.isArray(j.grammarFixes)
        ? j.grammarFixes.slice(0, 10).map((f) => ({
            original: String(f.original || ""),
            corrected: String(f.corrected || ""),
            reason: String(f.reason || "")
          }))
        : [],
      dramaIdeas: Array.isArray(j.dramaIdeas) && j.dramaIdeas.length > 0
        ? j.dramaIdeas.slice(0, 3).map((x) => String(x))
        : [
            "Start with a vivid 10-second scene instead of announcing your topic.",
            "Contrast a common myth with a surprising real study.",
            "Pause for two full beats before your closing line."
          ],
      strongerOpeningLine: String(
        j.strongerOpeningLine ||
          "Have you ever noticed how one tiny assumption quietly steers your biggest decisions?"
      ),
      summary: String(j.summary || "Solid draft—polish the fixes below and rehearse aloud.")
    };
  } catch (err) {
    return buildHeuristicScriptAnalysis(cleanText, topic, metrics, err.message);
  }
}

async function extractTextFromImages(images) {
  if (!Array.isArray(images) || images.length === 0) {
    throw new Error("Please upload at least one script photo.");
  }

  const parts = [
    {
      text: "Transcribe all spoken-script text from these photo(s) accurately in natural reading order. Preserve paragraph breaks. Do not add commentary or markdown wrappers—output ONLY the extracted script text."
    }
  ];

  for (const img of images.slice(0, 5)) {
    if (!img?.dataBase64) continue;
    const cleanBase64 = String(img.dataBase64).replace(/^data:[^;]+;base64,/, "");
    parts.push({
      inlineData: {
        mimeType: img.mimeType || "image/jpeg",
        data: cleanBase64
      }
    });
  }

  const res = await callGemini(parts, { expectJson: false, temperature: 0.1 });
  return {
    text: res.text.trim(),
    model: res.model
  };
}

async function analyzeVideoFrames(frames, topic) {
  if (!Array.isArray(frames) || frames.length === 0) {
    throw new Error("No video frames were received for analysis.");
  }

  const parts = [
    {
      text: `You are a public-speaking visual delivery coach. You are inspecting ${frames.length} evenly spaced still frames sampled from a 5-minute practice video${
        topic ? ` on "${topic}"` : ""
      }.

IMPORTANT: Audio is NOT provided and NOT analyzed. Base your evaluation strictly on visual body-language and camera presence visible across these ${frames.length} frames.

Respond ONLY with valid JSON matching this exact schema:
{
  "scores": {
    "eyeContact": <integer 1-10>,
    "posture": <integer 1-10>,
    "gestures": <integer 1-10>,
    "expression": <integer 1-10>,
    "framing": <integer 1-10>
  },
  "strengths": [
    "<visual strength 1>",
    "<visual strength 2>"
  ],
  "fixes": [
    "<specific actionable visual fix 1>",
    "<specific actionable visual fix 2>",
    "<specific actionable visual fix 3>"
  ]
}

Be honest, constructive, and specific to what appears in the frames.`
    }
  ];

  for (let i = 0; i < Math.min(6, frames.length); i++) {
    const f = frames[i];
    const cleanBase64 = String(f.dataBase64 || "").replace(/^data:[^;]+;base64,/, "");
    parts.push({
      text: `Frame ${i + 1} (timestamp ~${f.timestampLabel || `${i + 1}`}):`
    });
    parts.push({
      inlineData: {
        mimeType: f.mimeType || "image/jpeg",
        data: cleanBase64
      }
    });
  }

  const res = await callGemini(parts, { expectJson: true, temperature: 0.35 });
  const j = res.json || {};

  return {
    aiUsed: true,
    model: res.model,
    audioAnalyzed: false,
    audioNotice:
      "Audio is NOT analyzed — this evaluation covers visual delivery only based on 6 sampled frames.",
    scores: {
      eyeContact: clampScore(j?.scores?.eyeContact),
      posture: clampScore(j?.scores?.posture),
      gestures: clampScore(j?.scores?.gestures),
      expression: clampScore(j?.scores?.expression),
      framing: clampScore(j?.scores?.framing)
    },
    strengths:
      Array.isArray(j.strengths) && j.strengths.length > 0
        ? j.strengths.slice(0, 4).map(String)
        : ["Clear visibility in frame across the sampled moments."],
    fixes:
      Array.isArray(j.fixes) && j.fixes.length > 0
        ? j.fixes.slice(0, 3).map(String)
        : [
            "Keep your camera lens at eye level so your gaze feels direct.",
            "Bring hand gestures into the mid-chest frame zone to emphasize key points.",
            "Relax your shoulders and pause cleanly between sections."
          ]
  };
}

async function generateDailyQuiz(recentQuestionTexts = []) {
  const recentSample = recentQuestionTexts.slice(-60);
  const recentSet = new Set(
    recentQuestionTexts.map((q) => String(q || "").trim().toLowerCase())
  );

  const prompt = `Generate a fresh 8-question multiple-choice English grammar quiz tailored to common mistakes made by non-native speakers preparing for public speaking.

Cover these 6 categories across the 8 questions (at least 1 from each category):
${QUIZ_CATEGORIES.map((c) => `- ${c}`).join("\n")}

Do NOT repeat or closely paraphrase any of these recent questions:
${recentSample.length > 0 ? recentSample.map((q) => `- ${q}`).join("\n") : "- (none yet)"}

Respond ONLY with valid JSON matching this exact schema:
{
  "questions": [
    {
      "category": "<one of: spelling | subject-verb agreement | prepositions | tenses | articles | question word order>",
      "question": "<clear prompt or sentence to complete/correct>",
      "options": ["<opt A>", "<opt B>", "<opt C>", "<opt D>"],
      "correctIndex": <integer 0, 1, 2, or 3>,
      "explanation": "<concise 1-line grammar explanation>"
    }
  ]
}

Rules:
- Exactly 8 questions.
- Exactly 4 distinct options per question, only 1 unambiguously correct.
- Keep explanations to one crisp, helpful sentence.`;

  try {
    const res = await callGemini([{ text: prompt }], {
      expectJson: true,
      temperature: 0.7
    });
    const rawList = res?.json?.questions;
    if (!Array.isArray(rawList) || rawList.length < 8) {
      throw new Error("Gemini returned fewer than 8 questions.");
    }

    const validated = [];
    const seenNow = new Set();

    for (let i = 0; i < rawList.length && validated.length < 8; i++) {
      const q = rawList[i];
      const text = String(q?.question || "").trim();
      const opts = Array.isArray(q?.options) ? q.options.map((o) => String(o).trim()) : [];
      const idx = Number(q?.correctIndex);
      const exp = String(q?.explanation || "").trim();
      const cat = QUIZ_CATEGORIES.includes(String(q?.category || "").toLowerCase())
        ? String(q.category).toLowerCase()
        : QUIZ_CATEGORIES[i % QUIZ_CATEGORIES.length];

      if (
        !text ||
        opts.length !== 4 ||
        opts.some((o) => !o) ||
        !Number.isInteger(idx) ||
        idx < 0 ||
        idx > 3 ||
        !exp
      ) {
        continue;
      }

      const norm = text.toLowerCase();
      if (recentSet.has(norm) || seenNow.has(norm)) continue;
      seenNow.add(norm);

      validated.push({
        id: `ai-${Date.now()}-${validated.length}`,
        category: cat,
        question: text,
        options: opts,
        correctIndex: idx,
        explanation: exp
      });
    }

    if (validated.length < 8) {
      // Top up cleanly from fallback bank avoiding repeats
      const extra = selectFallbackQuiz(
        [...recentQuestionTexts, ...validated.map((v) => v.question)],
        8 - validated.length
      );
      validated.push(...extra);
    }

    return {
      source: "gemini",
      model: res.model,
      questions: validated.slice(0, 8)
    };
  } catch (err) {
    return {
      source: "fallback",
      fallbackReason: err.message,
      questions: selectFallbackQuiz(recentQuestionTexts, 8)
    };
  }
}

module.exports = {
  analyzeScript,
  extractTextFromImages,
  analyzeVideoFrames,
  generateDailyQuiz,
  computeSpeechMetrics
};
