import type { GenerateInsightRequest, OddsRadarInsightContent } from "@/lib/schemas";
import { OddsRadarInsightContentSchema } from "@/lib/schemas";

export const SAFETY_NOTE =
  "This is informational sports data analysis, not betting or financial advice.";

const RESTRICTED_PATTERNS: RegExp[] = [
  /\b(?:aposte|apostar|fa\u00e7a uma aposta|voc\u00ea deve apostar|recomendo apostar)\b/iu,
  /\bcompre\b/iu,
  /\bvenda\b/iu,
  /\bentre no mercado\b/iu,
  /\b(?:bet on|you should bet|place (?:a )?bet|i recommend betting)\b/iu,
  /\b(?:stake\s+(?:on|more|less|\d+(?:\.\d+)?)|(?:you should|i recommend|please)\s+stake)\b/iu,
  /\bcash out\b/iu,
  /\benter this trade\b/iu,
  /\bexit the position\b/iu,
  /\b(?:entre nesta opera\u00e7\u00e3o|saia da posi\u00e7\u00e3o|aumente a stake|fa\u00e7a cash out)\b/iu,
  /\b(?:wager on|place (?:a )?wager)\b/iu,
  /\b(?:hedge (?:now|this|the position)|you should hedge)\b/iu,
  /\b(?:buy (?:now|this|the position)|you should buy)\b/iu,
  /\b(?:sell (?:now|this|the position)|you should sell)\b/iu,
  /(?<!\bno )(?<!\bnot )\bguaranteed (?:profit|return|win)\b/iu,
];

const EVENT_PATTERNS = {
  goal: /\b(?:goal|gol)\b/iu,
  penalty: /\b(?:penalty|p\u00eanalti|penalti)\b/iu,
  var: /\bvar\b/iu,
  card: /\b(?:red card|yellow card|cart\u00e3o(?: vermelho| amarelo)?|cartao(?: vermelho| amarelo)?)\b/iu,
} as const;

const PREDICTION_PATTERNS: RegExp[] = [
  /\b(?:will|is going to|likely to|expected to) (?:win|lose|score)\b/iu,
  /\b(?:vai|ir\u00e1|deve) (?:vencer|perder|marcar)\b/iu,
  /\bprovavelmente (?:vencer\u00e1|ganhar\u00e1|perder\u00e1|marcar\u00e1)\b/iu,
];

function narrativeText(insight: OddsRadarInsightContent): string {
  return [
    insight.title,
    insight.summary,
    insight.what_changed,
    insight.why_it_matters,
  ].join(" ");
}

export function containsRestrictedLanguage(text: string): boolean {
  return RESTRICTED_PATTERNS.some((pattern) => pattern.test(text));
}

export function enforceInsightPolicy(
  candidate: OddsRadarInsightContent,
  input: GenerateInsightRequest,
): OddsRadarInsightContent {
  const parsed = OddsRadarInsightContentSchema.parse({
    ...candidate,
    safety_note: SAFETY_NOTE,
  });

  if (containsRestrictedLanguage(narrativeText(parsed))) {
    throw new Error("policy_blocked: restricted action-oriented language detected");
  }

  const narrative = narrativeText(parsed);
  const suppliedEvent = input.last_event?.toLowerCase() ?? "";
  for (const [event, pattern] of Object.entries(EVENT_PATTERNS)) {
    if (pattern.test(narrative) && !suppliedEvent.includes(event)) {
      throw new Error("policy_blocked: unsupported match event detected");
    }
  }

  if (PREDICTION_PATTERNS.some((pattern) => pattern.test(narrative))) {
    throw new Error("policy_blocked: predictive language detected");
  }

  return parsed;
}
