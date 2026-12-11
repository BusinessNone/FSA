import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  Dialog,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Link,
  ToggleButton,
} from "@fluentui/react-components";
import { grid, intake } from "../content";
import type { Grid } from "../../shared/schema";
import { Icon, IconButton, SectionLabel } from "./ui";

type SourceSet = Grid["sources"]["rows"];

// The conversation guide for one business model: who to talk to, what they care about,
// what gets in their way, and questions that open the conversation.
export function ModelGuide({ rowId, onClose, onSwitch }: { rowId: string; onClose: () => void; onSwitch: (rowId: string) => void }) {
  const row = grid.rows.find((r) => r.id === rowId)!;
  const p = row.profile;
  // Fluent Dialog: focus trap, Escape to close, and themed portal come with it.
  return (
    <Dialog open onOpenChange={(_, d) => !d.open && onClose()}>
      <DialogSurface className="!max-w-4xl">
        <DialogBody>
          <DialogTitle
            action={<IconButton label="Close conversation guide" icon={<Icon name="dismiss" />} onClick={onClose} />}
          >
            <span className="block text-xs font-semibold text-accent-text">{row.label}</span>
            {p.model}
            <span className="mt-0.5 block text-sm font-normal text-muted">{p.headline}</span>
          </DialogTitle>
          <DialogContent>
        <div className="grid gap-5 py-2 md:grid-cols-[11rem_repeat(3,minmax(0,1fr))]">
          <section className="rounded-lg bg-grid-head p-3 text-grid-head-ink">
            <div className="text-xs font-semibold opacity-80">Likely audience</div>
            <div className="mt-1 text-lg font-bold leading-snug">{p.audience}</div>
            <div className="mt-3 text-xs font-semibold opacity-80">They say</div>
            <ul className="mt-1 space-y-2 text-xs leading-snug">
              {intake.claim.selfRating.map((q) => (
                <li key={q.id}>“{p.says[q.id]}”</li>
              ))}
            </ul>
          </section>
          <section>
            <SectionLabel>What they care about</SectionLabel>
            {p.caresAbout.map((c) => (
              <div key={c.lead} className="mt-2 text-sm">
                <div className="font-semibold text-ink">{c.lead}</div>
                <ul className="mt-1 list-disc space-y-0.5 pl-5 text-ink">
                  {c.items.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
          <section>
            <SectionLabel>Challenges they face</SectionLabel>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-ink">
              {p.challenges.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </section>
          <section>
            <SectionLabel>Start the conversation</SectionLabel>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-ink">
              {p.starters.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </section>
        </div>

        <footer className="mt-2 flex flex-wrap items-start justify-between gap-3 border-t border-line pt-3">
          <div className="flex flex-wrap gap-1" role="group" aria-label="Business models">
            {modelsByMaturity.map((r) => (
              <ToggleButton key={r.id} size="small" checked={r.id === rowId} onClick={() => onSwitch(r.id)}>
                {r.profile.model}
              </ToggleButton>
            ))}
          </div>
          <Sources set={grid.sources.rows} label="Sources for the business models" />
        </footer>
          </DialogContent>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}

// Business models in maturity order, the way customers self-rate: cost center first.
export const modelsByMaturity = [...grid.rows].reverse();

// Where an axis comes from, as a disclosure with linked references.
export function Sources({ set, label }: { set: SourceSet; label: string }) {
  return (
    <Accordion collapsible className="text-xs text-muted">
      <AccordionItem value="sources">
      <AccordionHeader size="small" expandIconPosition="start">{label}</AccordionHeader>
      <AccordionPanel>
      <p className="mt-1 max-w-prose leading-relaxed">{set.summary}</p>
      <ul className="mt-2 space-y-1">
        {set.refs.map((r) => (
          <li key={r.title} className="leading-snug">
            <span className="font-semibold text-ink">{r.publisher}</span>, {r.url ? (
              <Link href={r.url} target="_blank" rel="noreferrer" inline>
                {r.title}
              </Link>
            ) : (
              r.title
            )}
            {r.year ? ` (${r.year})` : ""}
            {r.note ? `. ${r.note}` : ""}
          </li>
        ))}
      </ul>
      </AccordionPanel>
      </AccordionItem>
    </Accordion>
  );
}
