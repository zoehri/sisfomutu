const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const MODEL = import.meta.env.VITE_GEMINI_MODEL || 'models/text-bison-001';

async function extractTextFromResponse(data) {
  // Try several common shapes returned by generative APIs
  if (!data) return null;
  // shape: { candidates: [{ output: '...' }] }
  if (data.candidates && data.candidates.length) {
    const cand = data.candidates[0];
    if (cand.output) return cand.output;
    if (cand.outputText) return cand.outputText;
    if (cand.content && cand.content.length) {
      const found = cand.content.find(
        (c) => c.type === 'output_text' && c.text
      );
      if (found) return found.text;
      if (cand.content[0].text) return cand.content[0].text;
    }
  }
  // shape: { outputs: [{ content: [{ text: '...' }] }] }
  if (data.outputs && data.outputs.length) {
    const out = data.outputs[0];
    if (out.content && out.content.length && out.content[0].text)
      return out.content[0].text;
  }
  // shape: { text: '...' }
  if (typeof data.text === 'string') return data.text;
  // fallback stringify
  return JSON.stringify(data);
}

export async function generateFromGemini(prompt, opts = {}) {
  if (!API_KEY) throw new Error('VITE_GEMINI_API_KEY is not set');
  const url = `https://generativemodels.googleapis.com/v1/${MODEL}:generate?key=${API_KEY}`;
  const body = {
    prompt: {
      // simple text prompt; more structured prompts can be passed via opts
      text: prompt,
    },
    temperature: opts.temperature ?? 0.2,
    maxOutputTokens: opts.maxOutputTokens ?? 512,
  };

  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Gemini API error ${resp.status}: ${text}`);
  }

  const data = await resp.json();
  const text = await extractTextFromResponse(data);
  return text || '';
}

export default {
  generateFromGemini,
};
