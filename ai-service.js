/**
 * AI Service for Study Hub
 * Unified multi-provider engine supporting:
 * - NVIDIA NIM (Llama 3.2 11B/90B, Nemotron)
 * - Google Gemini (gemini-1.5-flash, gemini-2.0-flash)
 * - OpenAI (gpt-4o-mini, gpt-4o)
 * - DeepSeek (deepseek-chat)
 * - Groq (llama-3.3-70b-versatile)
 * - Custom / Ollama / Local LLM (OpenAI-compatible)
 */

'use strict';

const PRECONFIGURED_KEYS = {
  gemini: process.env.GEMINI_API_KEY || '',
  nvidia: process.env.NVIDIA_API_KEY || ''
};

const DEFAULT_CONFIG = {
  provider: 'gemini',
  apiKey: PRECONFIGURED_KEYS.gemini,
  model: 'gemini-flash-lite-latest',
  baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai'
};

const PROVIDER_METADATA = {
  gemini: {
    name: 'Google Gemini',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    defaultModel: 'gemini-flash-lite-latest',
    preconfigured: true,
    models: [
      { id: 'gemini-flash-lite-latest', name: 'Gemini Flash-Lite Latest (Permanent Evergreen Alias)' },
      { id: 'gemini-3.5-flash-lite', name: 'Gemini 3.5 Flash-Lite (Dedicated Version)' },
      { id: 'gemini-3.8-flash', name: 'Gemini 3.8 Flash' }
    ]
  },
  nvidia: {
    name: 'NVIDIA NIM',
    defaultBaseUrl: 'https://integrate.api.nvidia.com/v1',
    defaultModel: 'meta/llama-3.2-11b-vision-instruct',
    preconfigured: true,
    models: [
      { id: 'meta/llama-3.2-11b-vision-instruct', name: 'Llama 3.2 11B Vision (Fastest & Verified)' },
      { id: 'meta/llama-3.2-90b-vision-instruct', name: 'Llama 3.2 90B Vision (High Intelligence)' },
      { id: 'deepseek-ai/deepseek-v4.1-flash', name: 'DeepSeek v4.1 Flash' }
    ]
  },
  openai: {
    name: 'OpenAI',
    defaultBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    models: [
      { id: 'gpt-4o-mini', name: 'GPT-4o Mini (Affordable & Fast)' },
      { id: 'gpt-4o', name: 'GPT-4o (Flagship Model)' }
    ]
  },
  deepseek: {
    name: 'DeepSeek',
    defaultBaseUrl: 'https://api.deepseek.com',
    defaultModel: 'deepseek-chat',
    models: [
      { id: 'deepseek-chat', name: 'DeepSeek Chat (V3)' },
      { id: 'deepseek-reasoner', name: 'DeepSeek Reasoner (R1 Thinking)' }
    ]
  },
  groq: {
    name: 'Groq',
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    models: [
      { id: 'llama-3.3-70b-versatile', name: 'Llama 3.3 70B (Near Instant Speed)' },
      { id: 'mixtral-8x7b-32768', name: 'Mixtral 8x7B' }
    ]
  },
  custom: {
    name: 'Custom / Local Ollama / vLLM',
    defaultBaseUrl: 'http://localhost:11434/v1',
    defaultModel: 'llama3:latest',
    models: [
      { id: 'llama3:latest', name: 'Ollama Llama 3' },
      { id: 'mistral:latest', name: 'Ollama Mistral' }
    ]
  }
};

class AiService {
  constructor(db) {
    this.db = db;
    this._ensureSettingsTable();
  }

  _ensureSettingsTable() {
    if (!this.db) return;
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TEXT DEFAULT (datetime('now'))
      );
    `);
  }

  getConfig() {
    let conf = { ...DEFAULT_CONFIG };
    if (this.db) {
      try {
        const rows = this.db.prepare("SELECT key, value FROM settings WHERE key LIKE 'ai_%'").all();
        rows.forEach(r => {
          if (r.key === 'ai_provider' && r.value) conf.provider = r.value;
          if (r.key === 'ai_api_key' && r.value) conf.apiKey = r.value;
          if (r.key === 'ai_model' && r.value) conf.model = r.value;
          if (r.key === 'ai_base_url' && r.value) conf.baseUrl = r.value;
        });
      } catch (err) {
        console.warn('[AiService] Failed to load settings from DB:', err.message);
      }
    }

    // Auto-fallback: ensure preconfigured providers always have their key and proper settings
    if (conf.provider === 'gemini') {
      if (!conf.apiKey || conf.apiKey.startsWith('nvapi-')) {
        conf.apiKey = PRECONFIGURED_KEYS.gemini;
      }
      if (!conf.model || conf.model.includes('llama') || conf.model.includes('deepseek')) {
        conf.model = 'gemini-flash-lite-latest';
      }
      if (!conf.baseUrl || conf.baseUrl.includes('nvidia')) {
        conf.baseUrl = PROVIDER_METADATA.gemini.defaultBaseUrl;
      }
    } else if (conf.provider === 'nvidia') {
      if (!conf.apiKey || conf.apiKey.startsWith('AQ.')) {
        conf.apiKey = PRECONFIGURED_KEYS.nvidia;
      }
      if (!conf.model || conf.model.startsWith('gemini')) {
        conf.model = PROVIDER_METADATA.nvidia.defaultModel;
      }
      if (!conf.baseUrl || conf.baseUrl.includes('googleapis')) {
        conf.baseUrl = PROVIDER_METADATA.nvidia.defaultBaseUrl;
      }
    }

    return conf;
  }

  saveConfig(newConf) {
    if (!this.db) return this.getConfig();
    const current = this.getConfig();
    let keyToSave = newConf.apiKey !== undefined && newConf.apiKey !== '' ? newConf.apiKey : current.apiKey;
    
    // Auto-fill preconfigured key if blank when saving
    if (newConf.provider === 'gemini' && (!keyToSave || keyToSave.startsWith('nvapi-'))) {
      keyToSave = PRECONFIGURED_KEYS.gemini;
    } else if (newConf.provider === 'nvidia' && (!keyToSave || keyToSave.startsWith('AQ.'))) {
      keyToSave = PRECONFIGURED_KEYS.nvidia;
    }

    const updated = {
      provider: newConf.provider || current.provider,
      apiKey: keyToSave,
      model: newConf.model || current.model,
      baseUrl: newConf.baseUrl || current.baseUrl
    };

    const stmt = this.db.prepare(`
      INSERT INTO settings (key, value, updated_at) 
      VALUES (?, ?, datetime('now'))
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
    `);

    const tx = this.db.transaction(() => {
      stmt.run('ai_provider', updated.provider);
      stmt.run('ai_api_key', updated.apiKey);
      stmt.run('ai_model', updated.model);
      stmt.run('ai_base_url', updated.baseUrl);
    });
    tx();

    return updated;
  }

  getPublicConfig() {
    const conf = this.getConfig();
    const key = conf.apiKey || '';
    const keyMasked = key.length > 8 ? `${key.slice(0, 6)}...${key.slice(-4)}` : (key ? '••••••••' : '');
    return {
      provider: conf.provider,
      model: conf.model,
      baseUrl: conf.baseUrl,
      hasKey: Boolean(key),
      keyMasked,
      providers: PROVIDER_METADATA
    };
  }

  /**
   * Unified chat completion call adhering to standard OpenAI schema
   */
  async _chatCompletion({ messages, temperature = 0.2, maxTokens = 2048, customConfig = null }) {
    const saved = this.getConfig();
    let config = saved;
    if (customConfig) {
      const customBase = (customConfig.baseUrl || '').trim().replace(/\/+$/, '');
      const savedBase = (saved.baseUrl || '').trim().replace(/\/+$/, '');
      const providedKey = (customConfig.apiKey || '').trim();
      if (customBase && customBase !== savedBase && !providedKey) {
        throw new Error('Providing a custom baseUrl requires explicitly providing an apiKey');
      }
      config = { ...saved, ...customConfig };
    }
    if (!config.apiKey && PRECONFIGURED_KEYS[config.provider]) {
      config.apiKey = PRECONFIGURED_KEYS[config.provider];
    }

    let baseUrl = (config.baseUrl || '').trim().replace(/\/+$/, '');
    if (!baseUrl) {
      const meta = PROVIDER_METADATA[config.provider] || PROVIDER_METADATA.gemini;
      baseUrl = meta.defaultBaseUrl;
    }

    const endpoint = baseUrl.endsWith('/chat/completions') ? baseUrl : `${baseUrl}/chat/completions`;
    const headers = {
      'Content-Type': 'application/json'
    };

    if (config.apiKey) {
      headers['Authorization'] = `Bearer ${config.apiKey.trim()}`;
    }

    const body = {
      model: (config.model || 'gemini-flash-lite-latest').trim(),
      messages,
      temperature,
      max_tokens: maxTokens
    };

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 90000); // 90s timeout

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: controller.signal
      });

      clearTimeout(timeout);

      if (!response.ok) {
        let errBody = '';
        try {
          errBody = await response.text();
        } catch (_) {}
        throw new Error(`AI Provider HTTP ${response.status}: ${errBody || response.statusText}`);
      }

      const data = await response.json();
      const choice = data.choices && data.choices[0];
      if (!choice || !choice.message) {
        throw new Error('Invalid AI response structure: missing choices[0].message');
      }

      let content = choice.message.content || '';
      if (!content && choice.message.reasoning_content) {
        content = choice.message.reasoning_content;
      }
      return content.trim();
    } catch (err) {
      clearTimeout(timeout);
      if (err.name === 'AbortError') {
        throw new Error('AI request timed out after 90 seconds');
      }
      throw err;
    }
  }

  /**
   * Safe JSON extraction from LLM text output
   */
  _extractJson(text) {
    if (!text) return null;
    let cleaned = text.trim();

    // Strip markdown fences
    if (cleaned.startsWith('```json')) cleaned = cleaned.slice(7);
    else if (cleaned.startsWith('```')) cleaned = cleaned.slice(3);
    if (cleaned.endsWith('```')) cleaned = cleaned.slice(0, -3);
    cleaned = cleaned.trim();

    // Extract outermost JSON block { ... } or [ ... ]
    const match = cleaned.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
    if (match) cleaned = match[0];

    try {
      return JSON.parse(cleaned);
    } catch (e1) {
      // Auto repair trailing commas
      try {
        const repaired = cleaned
          .replace(/,\s*([\}\]])/g, '$1')
          .replace(/[\u0000-\u001F]+/g, ' ');
        return JSON.parse(repaired);
      } catch (e2) {
        console.error('[AiService] JSON parse failed:', e1.message, 'Raw was:', text.slice(0, 300));
        throw new Error(`AI generated non-parseable output: ${e1.message}`);
      }
    }
  }

  /**
   * Test Connection with provider
   */
  async testConnection(customConfig = null) {
    const start = Date.now();
    try {
      const reply = await this._chatCompletion({
        messages: [
          { role: 'user', content: 'Reply with the single word: OK' }
        ],
        maxTokens: 10,
        temperature: 0.1,
        customConfig
      });
      const latencyMs = Date.now() - start;
      return { success: true, latencyMs, reply };
    } catch (err) {
      return { success: false, latencyMs: Date.now() - start, error: err.message };
    }
  }

  /**
   * FEATURE 1: Subjective Answer Grader
   * Evaluates student's answer against the question and model answer
   */
  async gradeAnswer({ question, modelAnswer, userAnswer, maxMarks = 4 }) {
    if (!question || !question.trim()) throw new Error('Question is required');
    if (!modelAnswer || !modelAnswer.trim()) throw new Error('Model answer is required');
    if (!userAnswer || !userAnswer.trim()) {
      return {
        score: 0,
        maxMarks: Number(maxMarks) || 4,
        percentage: 0,
        verdict: 'Incomplete',
        feedback: 'No answer submitted. Write down your understanding first to receive constructive examiner evaluation.',
        key_points_covered: [],
        missing_points: ['No response provided'],
        examiner_tip: 'Always attempt questions even with partial points—every relevant keyword carries marks in board evaluations.'
      };
    }

    const marksNum = Number(maxMarks) || 4;

    const messages = [
      {
        role: 'system',
        content: `You are an expert senior academic board examiner. Grade the student's handwritten/typed subjective response strictly yet constructively against the official question and model answer.
Marks allocated: ${marksNum}.

CRITICAL: You must return ONLY raw JSON, starting directly with { and ending with }. No conversation, no markdown code blocks.
The JSON must follow this exact schema:
{
  "score": <number between 0 and ${marksNum}, decimals allowed like 2.5 or 3.5>,
  "maxMarks": ${marksNum},
  "percentage": <integer 0 to 100>,
  "verdict": <string: "Full Marks" | "Good Attempt" | "Partial Knowledge" | "Needs Improvement">,
  "key_points_covered": [<string list of 1 to 3 concepts/keywords the student correctly captured>],
  "missing_points": [<string list of 1 to 3 crucial keywords or explanations the student omitted>],
  "feedback": <concise 2-sentence explanation of the marks breakdown>,
  "examiner_tip": <actionable 1-sentence tip on how to gain full marks on this exact question in an exam>
}`
      },
      {
        role: 'user',
        content: `Question:
${question}

Model Answer:
${modelAnswer}

Student's Answer:
${userAnswer}`
      }
    ];

    const raw = await this._chatCompletion({ messages, temperature: 0.1, maxTokens: 800 });
    const parsed = this._extractJson(raw);
    if (!parsed || typeof parsed.score !== 'number') {
      throw new Error('AI failed to generate structured grading data');
    }
    return parsed;
  }

  /**
   * FEATURE 2: Micro-Tutor (Explain / Analogy on Text Selection)
   */
  async simplifyConcept({ text, context = '', mode = 'explain' }) {
    if (!text || !text.trim()) throw new Error('Selected text is required');

    let promptInstruction = '';
    if (mode === 'analogy') {
      promptInstruction = `Provide a vivid, intuitive real-world analogy from daily life or everyday experience explaining this highlighted concept.
Keep it strictly under 3 sentences and under 70 words. No greetings or filler.`;
    } else {
      promptInstruction = `Explain this highlighted concept simply and clearly without confusing academic jargon.
If there are mathematical formulas, format them in KaTeX ($...$).
Keep the explanation strictly to 2 to 3 concise sentences and under 70 words. No greetings or filler.`;
    }

    const messages = [
      {
        role: 'system',
        content: `You are an intuitive academic micro-tutor. Your job is to make complex study concepts instantly understandable in 2 to 3 sentences.`
      },
      {
        role: 'user',
        content: `Highlighted concept: "${text}"
${context ? `Lesson / Subject context: "${context}"` : ''}

Instruction:
${promptInstruction}`
      }
    ];

    const reply = await this._chatCompletion({ messages, temperature: 0.3, maxTokens: 250 });
    return {
      text,
      mode,
      result: reply.replace(/^["']|["']$/g, '').trim()
    };
  }

  /**
   * FEATURE 3: 1-Click Lesson Ingestion (Auto-Builder)
   * Converts raw textbook or chapter text into Notes + Flashcard bolding + Q&As + MCQs
   */
  async generateChapterPackage({ rawText, subjectName = '', lessonName = '', lessonNumber = 1 }) {
    if (!rawText || !rawText.trim()) throw new Error('Raw text is required for chapter generation');

    // Truncate safely to ~12k characters if huge to avoid provider token limit exceed
    const trimmedText = rawText.length > 15000 ? rawText.slice(0, 15000) + '\n...[Text excerpted for processing]' : rawText;

    const messages = [
      {
        role: 'system',
        content: `You are a master curriculum textbook author and instructional designer.
Convert the provided raw chapter text into a complete, structured study module.

You must return ONLY raw valid JSON, starting directly with { and ending with }.
Schema:
{
  "notes": "<Comprehensive Markdown study notes with # Title, ## Section Headings, bullet points, **key terms in bold** for flashcards, and KaTeX math formulas like $E=mc^2$ where relevant. Include a ## Key Takeaways section at the bottom>",
  "qa": "<Markdown string containing 6 to 8 high-yield questions with model answers. Each question formatted strictly as:\n## Q1. [Question Text with (Marks)]\n**Answer:** [Comprehensive structured answer with key terms in bold]\n---\n>",
  "mcq": "<Markdown string containing 8 to 10 MCQ quiz questions. Each question formatted strictly as:\n## Q1. [Question Text]\nA) [Option A]\nB) [Option B]\nC) [Option C]\nD) [Option D]\n\n**Answer:** A\n**Explanation:** [Concise explanation of the correct choice]\n---\n>"
}`
      },
      {
        role: 'user',
        content: `Subject: ${subjectName || 'General Studies'}
Lesson ${lessonNumber}: ${lessonName || 'Chapter Review'}

Raw Chapter Text:
${trimmedText}`
      }
    ];

    const raw = await this._chatCompletion({ messages, temperature: 0.2, maxTokens: 4096 });
    const parsed = this._extractJson(raw);
    if (!parsed || !parsed.notes) {
      throw new Error('AI failed to generate chapter package structure');
    }

    return {
      notes: parsed.notes || '',
      qa: parsed.qa || '',
      mcq: parsed.mcq || ''
    };
  }
}

module.exports = {
  AiService,
  PROVIDER_METADATA,
  DEFAULT_CONFIG
};
