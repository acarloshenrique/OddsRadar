import { SAFETY_NOTE } from "@/lib/safety";

export function SafetyNote() {
  return (
    <aside className="flex items-start gap-3 rounded-xl border border-emerald-100/8 bg-white/[0.018] px-4 py-3 text-xs leading-5 text-emerald-100/45">
      <span aria-hidden="true" className="mt-0.5 text-[#a9ff6a]">ⓘ</span>
      <p>
        <span className="font-semibold text-emerald-100/65">Informational layer.</span> {SAFETY_NOTE}
      </p>
    </aside>
  );
}
