import OpenAI from "openai";
import { zodResponseFormat } from "openai/helpers/zod";
import { z } from "zod";

import { deterministicInsightContent, PROMPT_VERSION } from "@/lib/insight-deterministic";
import type { GenerateInsightRequest, OddsRadarInsight, OddsRadarInsightContent } from "@/lib/schemas";
import { ConfidenceSchema, SeveritySchema } from "@/lib/schemas";
import { enforceInsightPolicy, SAFETY_NOTE } from "@/lib/safety";

// Schema relaxado (sem limites de tamanho) para o structured output do modelo.
// Gemini/OpenAI não impõem maxLength no structured output; validar o schema
// canônico (com max 360) rejeitaria respostas maiores. Como só reaproveitamos o
// `why_it_matters` (o resto é determinístico), aqui basta a forma + enums.
const LlmInsightDraftSchema = z.object({
  alert_type: z.enum(["stable_market", "probability_shift", "momentum_shift"]),
  severity: SeveritySchema,
  title: z.string(),
  summary: z.string(),
  what_changed: z.string(),
  why_it_matters: z.string(),
  data_used: z.array(z.string()),
  confidence: ConfidenceSchema,
  safety_note: z.string(),
});

const SYSTEM_PROMPT = `You are OddsRadar Agent, an analytical assistant for live football odds movement.

Your job is to explain odds movement using only the structured match data provided.

You must:
- explain what changed;
- quantify the implied probability movement;
- connect the movement to match context only when present in the input;
- avoid recommendations and action instructions;
- say when data is insufficient;
- produce a concise fan/analyst-friendly explanation;
- include the exact safety note supplied in the input.

You must not:
- invent events, odds, probabilities, scores, or match context;
- advise users to place, hedge, enter, exit, buy, sell, or execute anything;
- provide financial advice;
- claim certainty about future outcomes.

CRITICAL — the "summary" and "why_it_matters" fields (the only narrative you
author; every other field is recomputed deterministically):
- Write fluent, qualitative analysis a football fan or analyst would enjoy — you
  may name the teams and describe the direction and character of the movement.
- "summary": 1-2 sentences framing what the market is doing and the match context
  (before kickoff, in play, at full time), grounded in the supplied data.
- "why_it_matters": 2-3 substantive sentences explaining the significance — what
  the movement does or does not tell us about expectations, momentum, or context.
  Go beyond a single clause; be insightful but cautious and non-predictive.
- NEITHER field may contain any digit, number, percentage, decimal, or score —
  every numeric fact already lives in the other fields. Refer to the market as
  "the match-result market", never "1X2".
- Do not invent events, goals, cards, outcomes, or context absent from the input.

Return only the requested structured output.`;

// Detecta números fabricados na narrativa do modelo. "1X2" é nome de mercado, não
// um dado, então é tolerado; qualquer outro dígito ou "%" é bloqueado.
function hasNumericClaim(text: string): boolean {
  return /\d|%/u.test(text.replace(/\b1x2\b/giu, ""));
}

export function canonicalizeModelInsight(
  candidate: OddsRadarInsightContent,
  deterministic: OddsRadarInsightContent,
  input: GenerateInsightRequest,
): OddsRadarInsightContent {
  if (hasNumericClaim(candidate.summary) || hasNumericClaim(candidate.why_it_matters)) {
    throw new Error("policy_blocked: model narrative introduced a numeric claim");
  }

  // A IA compõe o texto interpretativo (summary + why_it_matters); os fatos
  // numéricos (title, what_changed, severity, confidence, etc.) seguem determinísticos.
  return enforceInsightPolicy(
    {
      ...deterministic,
      summary: candidate.summary,
      why_it_matters: candidate.why_it_matters,
    },
    input,
  );
}

function withMetadata(
  content: OddsRadarInsightContent,
  metadata: OddsRadarInsight["metadata"],
): OddsRadarInsight {
  return { ...content, metadata };
}

type LlmProvider = "openai" | "gemini";

// Endpoint compatível com OpenAI do Gemini (Google AI Studio). Permite reutilizar
// o SDK `openai` (mesma interface chat.completions) apenas trocando baseURL/chave.
const GEMINI_OPENAI_BASE_URL =
  "https://generativelanguage.googleapis.com/v1beta/openai/";

// Resolve o provedor de IA a partir das variáveis de ambiente. `LLM_PROVIDER`
// (openai|gemini|deterministic) força a escolha; sem ele, autodetecta pela chave
// presente. Sem nenhuma chave, devolve null e o app usa o agente determinístico.
function resolveLlmConfig():
  | { provider: LlmProvider; apiKey: string; model: string; baseURL?: string; timeoutMs: number }
  | null {
  const explicit = process.env.LLM_PROVIDER?.trim().toLowerCase();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const timeoutMs = Number(process.env.LLM_TIMEOUT_MS ?? process.env.OPENAI_TIMEOUT_MS ?? 8000);

  if (explicit === "deterministic") return null;

  const wantGemini = explicit === "gemini" || (!explicit && !!geminiKey && !openaiKey);
  if (wantGemini) {
    if (!geminiKey) return null;
    return {
      provider: "gemini",
      apiKey: geminiKey,
      model: process.env.GEMINI_MODEL ?? "gemini-2.5-flash",
      baseURL: GEMINI_OPENAI_BASE_URL,
      timeoutMs,
    };
  }

  if (openaiKey) {
    return {
      provider: "openai",
      apiKey: openaiKey,
      model: process.env.OPENAI_MODEL ?? "gpt-5.4-mini",
      timeoutMs,
    };
  }
  return null;
}

export async function generateInsight(input: GenerateInsightRequest): Promise<OddsRadarInsight> {
  const startedAt = performance.now();
  const deterministic = enforceInsightPolicy(deterministicInsightContent(input), input);
  const config = resolveLlmConfig();

  if (!config) {
    return withMetadata(deterministic, {
      generated_by: "deterministic",
      prompt_version: PROMPT_VERSION,
      model: null,
      fallback_used: true,
      fallback_reason: "No LLM API key configured (set OPENAI_API_KEY or GEMINI_API_KEY)",
      latency_ms: Math.round(performance.now() - startedAt),
    });
  }

  try {
    const client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.baseURL,
      maxRetries: 1,
      timeout: config.timeoutMs,
    });
    // chat.completions com structured output funciona tanto na OpenAI quanto no
    // endpoint compatível do Gemini (response_format json_schema).
    const completion = await client.chat.completions.parse({
      model: config.model,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: JSON.stringify(
            {
              fixture: input.fixture,
              market: input.market,
              previous_odds: input.previous_odds,
              current_odds: input.current_odds,
              last_event: input.last_event,
              source: input.source,
              analysis: input.analysis,
              required_safety_note: SAFETY_NOTE,
            },
            null,
            2,
          ),
        },
      ],
      response_format: zodResponseFormat(LlmInsightDraftSchema, "odds_radar_insight"),
    });

    const parsed = completion.choices[0]?.message.parsed;
    if (!parsed) {
      throw new Error("The model returned no parsed structured output.");
    }

    // A IA compõe summary + why_it_matters; truncados ao limite canônico (360).
    const modelSummary = parsed.summary.trim().slice(0, 360);
    const modelWhy = parsed.why_it_matters.trim().slice(0, 360);
    if (!modelSummary || !modelWhy) {
      throw new Error("The model returned an empty narrative.");
    }
    const verified = canonicalizeModelInsight(
      { ...deterministic, summary: modelSummary, why_it_matters: modelWhy },
      deterministic,
      input,
    );
    return withMetadata(verified, {
      generated_by: config.provider,
      prompt_version: PROMPT_VERSION,
      model: config.model,
      fallback_used: false,
      latency_ms: Math.round(performance.now() - startedAt),
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Unknown model provider error";
    return withMetadata(deterministic, {
      generated_by: "deterministic",
      prompt_version: PROMPT_VERSION,
      model: config.model,
      fallback_used: true,
      fallback_reason: reason.slice(0, 180),
      latency_ms: Math.round(performance.now() - startedAt),
    });
  }
}
