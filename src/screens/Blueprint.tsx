import { useState } from "react";
import { CounterBadge, Field, Tab, TabList, Textarea, ToggleButton } from "@fluentui/react-components";
import { client, contrastBlueprint, contrastCell, deepBlueprint as bp, deepCell } from "../content";
import type { Kpi } from "../../shared/schema";
import { copyText, downloadText, questionSetMarkdown } from "../lib/markdown";
import { Button, Card, cx, Icon, SectionLabel, Tag } from "../components/ui";
import { cueRing, useCues } from "../lib/cues";

export type BlueprintTab = "jobs" | "kpis" | "questions" | "process";

const tabs: { id: BlueprintTab; label: string }[] = [
  { id: "jobs", label: "Jobs to be done" },
  { id: "kpis", label: "KPIs" },
  { id: "questions", label: "Question set" },
  { id: "process", label: "Baseline process" },
];

interface Props {
  tab: BlueprintTab;
  onTab: (t: BlueprintTab) => void;
  notes: Record<string, string>;
  setNotes: (n: Record<string, string>) => void;
  customerName: string;
}

export function Blueprint({ tab, onTab, notes, setNotes, customerName }: Props) {
  return (
    <div className="space-y-5">
      <Card className="p-5">
        <div className="flex flex-wrap items-center gap-2">
          <SectionLabel>Blueprint</SectionLabel>
          <Tag tone="accent">{deepCell.title}</Tag>
        </div>
        <p className="mt-2 max-w-4xl text-lg leading-relaxed">{bp.summary}</p>
      </Card>

      <TabList selectedValue={tab} onTabSelect={(_, d) => onTab(d.value as BlueprintTab)} aria-label="Blueprint sections" className="flex-wrap border-b border-line">
        {tabs.map((t) => (
          <Tab key={t.id} value={t.id} id={`tab-${t.id}`} aria-controls={`panel-${t.id}`}>
            {t.label}
          </Tab>
        ))}
      </TabList>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="animate-rise" key={tab}>
        {tab === "jobs" && <Jobs />}
        {tab === "kpis" && <Kpis />}
        {tab === "questions" && <Questions notes={notes} setNotes={setNotes} customerName={customerName} />}
        {tab === "process" && <Process />}
      </div>
    </div>
  );
}

const areaLabel = (id: string) => bp.processAreas.find((a) => a.id === id)?.label ?? id;

function Jobs() {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {bp.tiers.map((t) => (
        <section key={t.tier} className="min-w-0">
          <div className={cx("mb-3 rounded-lg border-l-4 px-3 py-2", t.tier === 1 ? "border-accent bg-accent-soft" : "border-line bg-surface-2")}>
            <div className="font-semibold">{t.label}</div>
            <div className="text-sm text-muted">{t.description}</div>
          </div>
          <ul className="space-y-2.5">
            {bp.jobs
              .filter((j) => j.tier === t.tier)
              .map((j) => (
                <li key={j.id}>
                  <Card className="p-3.5">
                    <div className="font-medium leading-snug">{j.title}</div>
                    <p className="mt-1 text-sm text-muted">{j.detail}</p>
                    <Tag className="mt-2">{areaLabel(j.area)}</Tag>
                  </Card>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Direction({ kpi }: { kpi: Kpi }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-muted">
      <Icon name={kpi.direction === "higher" ? "arrowUp" : "arrowDown"} className="h-4 w-4" />
      {kpi.direction === "higher" ? "Higher is better" : "Lower is better"}
    </span>
  );
}

function Kpis() {
  const [compare, setCompare] = useState(false);
  const { active, complete } = useCues();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">Definitions and direction only. No benchmark values.</p>
        <ToggleButton
          className={cueRing(active, "compare-kpis")}
          checked={compare}
          onClick={() => {
            setCompare((c) => !c);
            complete("compare-kpis");
          }}
        >
          {compare ? "Hide comparison" : `Compare with ${contrastCell.title}`}
        </ToggleButton>
      </div>

      {compare && (
        <Card className="grid gap-4 p-4 md:grid-cols-2 animate-rise">
          <div>
            <Tag tone="accent">{deepCell.title}</Tag>
            <ul className="mt-3 space-y-1.5 text-sm">
              {bp.kpis.map((k) => (
                <li key={k.id} className="font-medium">{k.name}</li>
              ))}
            </ul>
          </div>
          <div>
            <Tag>{contrastCell.title}</Tag>
            <ul className="mt-3 space-y-1.5 text-sm">
              {contrastBlueprint.kpis.map((k) => (
                <li key={k.id} className="font-medium">{k.name}</li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-muted">{contrastBlueprint.contrastLine}</p>
          </div>
        </Card>
      )}

      <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-4">
        {bp.kpis.map((k) => (
          <Card key={k.id} className="flex flex-col p-4">
            <div className="font-semibold leading-snug">{k.name}</div>
            <Direction kpi={k} />
            <p className="mt-2 text-sm">{k.definition}</p>
            <div className="mt-3 text-sm">
              <div className="text-xs font-semibold text-muted">Why it matters here</div>
              <p className="mt-0.5 text-muted">{k.whyItMatters}</p>
            </div>
            <div className="mt-3 border-t border-line pt-3 text-sm">
              <div className="text-xs font-semibold text-muted">What good looks like</div>
              <p className="mt-0.5">{k.whatGoodLooksLike}</p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

function Questions({ notes, setNotes, customerName }: { notes: Record<string, string>; setNotes: (n: Record<string, string>) => void; customerName: string }) {
  const [area, setArea] = useState<string>(bp.processAreas[0].id);
  const [copied, setCopied] = useState<"idle" | "ok" | "fail">("idle");
  const { active, complete } = useCues();
  const markdown = () =>
    questionSetMarkdown(bp, customerName, customerName === client.name ? client.fictionalBadge.toLowerCase() : "customer record", notes);
  const numbered = bp.processAreas.flatMap((a) => bp.questionSet.filter((q) => q.area === a.id));
  const shown = area === "all" ? numbered : numbered.filter((q) => q.area === area);

  const copy = async () => {
    setCopied((await copyText(markdown())) ? "ok" : "fail");
    complete("copy-questions");
    setTimeout(() => setCopied("idle"), 2200);
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <nav aria-label="Process areas" className="space-y-1 lg:sticky lg:top-4 lg:self-start">
        <TabList vertical selectedValue={area} onTabSelect={(_, d) => setArea(d.value as string)} aria-label="Process areas">
          {[...bp.processAreas, { id: "all", label: "All areas" }].map((a) => {
            const count = a.id === "all" ? numbered.length : numbered.filter((q) => q.area === a.id).length;
            return (
              <Tab key={a.id} value={a.id}>
                <span className="flex items-center gap-2">
                  {a.label}
                  <CounterBadge count={count} appearance="ghost" color="informative" size="small" />
                </span>
              </Tab>
            );
          })}
        </TabList>
        <div className="space-y-2 pt-4">
          <Button onClick={copy} icon={<Icon name={copied === "ok" ? "check" : "copy"} />} className={cx("w-full", cueRing(active, "copy-questions"))}>
            {copied === "ok" ? "Copied as Markdown" : copied === "fail" ? "Copy blocked; use Download" : "Copy question set"}
          </Button>
          <Button
            icon={<Icon name="download" />}
            onClick={() => {
              downloadText("question-set-profit-center-equipment.md", markdown());
              complete("copy-questions");
            }}
            className="w-full"
          >
            Download as Markdown
          </Button>
        </div>
      </nav>

      <ol className="space-y-3">
        {shown.map((q) => (
          <li key={q.id}>
            <Card className="p-5">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 text-sm font-semibold text-muted tabular-nums">{numbered.indexOf(q) + 1}</span>
                <div className="min-w-0 flex-1">
                  {area === "all" && <Tag className="mb-2">{areaLabel(q.area)}</Tag>}
                  <p className="text-lg font-medium leading-snug">"{q.question}"</p>
                  <div className="mt-4 grid gap-4 md:grid-cols-3">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-muted">
                        <Icon name="question" className="h-4 w-4" /> Why we ask
                      </div>
                      <p className="mt-1 text-sm">{q.whyWeAsk}</p>
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-accent-text">
                        <Icon name="check" className="h-4 w-4" /> What a good answer sounds like
                      </div>
                      <p className="mt-1 text-sm">{q.goodAnswer}</p>
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-warn">
                        <Icon name="flag" className="h-4 w-4" /> Red-flag answers
                      </div>
                      <ul className="mt-1 space-y-2 text-sm">
                        {q.redFlags.map((rf) => (
                          <li key={rf.answer}>
                            <div className="font-medium">{rf.answer}</div>
                            <div className="text-muted">Signals: {rf.signals}</div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <Field label="Notes from the call" size="small" className="mt-4">
                    <Textarea
                      value={notes[q.id] ?? ""}
                      onChange={(_, d) => setNotes({ ...notes, [q.id]: d.value })}
                      rows={notes[q.id] ? 3 : 1}
                      resize="vertical"
                      placeholder="What the customer actually said"
                    />
                  </Field>
                </div>
              </div>
            </Card>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Process() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Tag tone="accent" icon={<Icon name="check" className="h-4 w-4" />}>
          {bp.process.label}
        </Tag>
        <span className="text-sm text-muted">{bp.process.note}</span>
      </div>
      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-9">
        {bp.process.steps.map((s, i) => (
          <li key={s.id} className="relative">
            <Card className="flex h-full flex-col p-3.5">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-ink tabular-nums">
                  {i + 1}
                </span>
                <span className="font-semibold leading-tight">{s.name}</span>
              </div>
              <p className="mt-2 flex-1 text-sm text-muted">{s.description}</p>
              <div className="mt-3 flex gap-1.5 border-t border-line pt-2.5 text-xs">
                <Icon name="shield" className="mt-px h-4 w-4 text-accent-text" />
                <span>{s.guardrail}</span>
              </div>
            </Card>
            {i < bp.process.steps.length - 1 && (
              <Icon name="arrowRight" className="absolute -right-2.5 top-5 z-10 hidden h-4 w-4 text-muted 2xl:block" />
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
