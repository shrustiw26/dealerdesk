import { config } from '../config';
import { LeadInsight, LeadLike, ruleBasedInsight } from '../utils/leadInsights';

/**
 * Generates a short lead summary and next-best-action.
 * Uses any OpenAI-compatible chat completions API when LLM_API_KEY is set,
 * otherwise (or on any error) falls back to the rule-based insight.
 */
export async function generateLeadInsight(lead: LeadLike): Promise<LeadInsight & { source: 'llm' | 'rules' }> {
  const fallback = ruleBasedInsight(lead);
  if (!config.llm.key) return { ...fallback, source: 'rules' };

  const prompt =
    'You are a sales assistant at a two-wheeler dealership. Given this lead as JSON, ' +
    'reply ONLY with JSON: {"summary": string (max 2 sentences), "nextBestAction": string, ' +
    '"priority": "high"|"medium"|"low"}.\n\n' +
    JSON.stringify(lead);

  try {
    const res = await fetch(config.llm.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.llm.key}` },
      body: JSON.stringify({
        model: config.llm.model,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
      }),
    });
    if (!res.ok) throw new Error(`LLM API returned ${res.status}`);
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = data.choices?.[0]?.message?.content ?? '';
    const parsed = JSON.parse(content.replace(/```json|```/g, '').trim()) as LeadInsight;
    if (!parsed.summary || !parsed.nextBestAction) throw new Error('Incomplete LLM response');
    return { ...parsed, source: 'llm' };
  } catch (err) {
    console.warn('[ai] falling back to rule-based insight:', (err as Error).message);
    return { ...fallback, source: 'rules' };
  }
}
