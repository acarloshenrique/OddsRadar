import type { GenerateInsightRequest, OddsRadarInsightContent } from "@/lib/schemas";
import { OddsRadarInsightContentSchema } from "@/lib/schemas";

export const SAFETY_NOTE =
  "This is informational sports data analysis, not betting or financial advice.";

const RESTRICTED_PATTERNS: RegExp[] = [
  /\baposte\b/iu,
  /\bcompre\b/iu,
  /\bvenda\b/iu,
  /\bentre no mercado\b/iu,
  /\blucro\b/iu,
  /\bgreen\b/iu,
  /\bvalue bet\b/iu,
  /\bplace (?:a )?bet\b/iu,
  /\bwager\b/iu,
  /\bhedge\b/iu,
  /\bbuy\b/iu,
  /\bsell\b/iu,
  /\bguaranteed\b/iu,
];

const UNSUPPORTED_EVENT_PATTERN = /\b(goal|red card|penalty|var)\b/iu;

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

  if (!input.last_event && UNSUPPORTED_EVENT_PATTERN.test(narrativeText(parsed))) {
    throw new Error("policy_blocked: unsupported match event detected");
  }

  return parsed;
}
