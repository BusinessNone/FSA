import { useMemo, useRef, useState } from "react";
import {
  DrawerBody,
  DrawerHeader,
  DrawerHeaderTitle,
  OverlayDrawer,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  ToggleButton,
  Toolbar,
  Tooltip,
} from "@fluentui/react-components";
import type { Maturity } from "../../shared/schema";
import { cells, compare, grid } from "../content";
import { combinedCsv, industryOf, maturityRank, mergeEntries, parseRecordFile, rollUp, sampleEntries, type CompareEntry } from "../lib/compare";
import { downloadText } from "../lib/markdown";
import { Button, cx, Icon, IconButton, SectionLabel } from "./ui";

// One ordinal ramp for maturity (validated for light and dark): the order reads in the color.
const matStep: Record<Maturity, number> = { coherent: 1, misread: 2, transitional: 3, trap: 4, incoherent: 5 };
const matFill = (m: Maturity) => ({ background: `var(--mat-${matStep[m]})`, color: `var(--mat-ink-${matStep[m]})` });

const maturityLabel = Object.fromEntries(compare.maturity.map((m) => [m.id, m.label])) as Record<Maturity, string>;

function MaturityBadge({ m }: { m?: Maturity }) {
  if (!m) return <span className="text-xs text-muted">No placement</span>;
  return (
    <span className="inline-flex rounded px-2 py-0.5 text-xs font-semibold whitespace-nowrap" style={matFill(m)}>
      {maturityLabel[m]}
    </span>
  );
}

interface Props {
  entries: CompareEntry[];
  setEntries: (e: CompareEntry[]) => void;
  openRecordEntry: () => CompareEntry | null;
  onClose: () => void;
}

export function ComparePanel({ entries, setEntries, openRecordEntry, onClose }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string>();
  const [industry, setIndustry] = useState<string>();
  const [maturity, setMaturity] = useState<Maturity>();
  const [showSays, setShowSays] = useState(false);

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    let added: CompareEntry[] = [];
    const problems: string[] = [];
    for (const f of Array.from(files)) {
      try {
        added = added.concat(parseRecordFile(await f.text(), f.name));
      } catch (err) {
        problems.push((err as Error).message);
      }
    }
    setEntries(mergeEntries(entries, added));
    setMessage([added.length ? `Loaded ${added.length} customer${added.length === 1 ? "" : "s"}.` : "", ...problems].filter(Boolean).join(" "));
  };

  const industries = useMemo(() => {
    const present = new Set(entries.map(industryOf));
    const ordered = compare.industries.map((i) => i.name).filter((n) => present.has(n));
    return [...ordered, ...[...present].filter((n) => !ordered.includes(n)).sort()];
  }, [entries]);

  const shown = entries
    .filter((e) => !industry || industryOf(e) === industry)
    .filter((e) => !maturity || e.maturity === maturity)
    .sort((a, b) => maturityRank(a.maturity) - maturityRank(b.maturity) || a.name.localeCompare(b.name));

  const Chip = ({ active, onClick, children, title }: { active: boolean; onClick: () => void; children: string; title?: string }) => (
    <ToggleButton size="small" shape="circular" checked={active} onClick={onClick} title={title}>
      {children}
    </ToggleButton>
  );

  return (
    <OverlayDrawer open position="end" size="full" onOpenChange={(_, d) => !d.open && onClose()} className="!bg-bg">
        <DrawerHeader className="border-b border-line bg-surface">
          <DrawerHeaderTitle action={<IconButton label="Close compare" icon={<Icon name="dismiss" />} onClick={onClose} />}>
            {compare.title}
          </DrawerHeaderTitle>
          <p className="max-w-3xl text-sm text-muted">{compare.intro}</p>
        </DrawerHeader>

        <Toolbar aria-label="Compare actions" className="flex-wrap gap-1 border-b border-line bg-surface-2 !px-5 !py-2">
          <Button variant="primary" icon={<Icon name="upload" />} onClick={() => fileInput.current?.click()}>
            Add record files
          </Button>
          <input
            ref={fileInput}
            type="file"
            multiple
            accept="application/json,.json,text/csv,.csv"
            className="hidden"
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <Button
            onClick={() => {
              const e = openRecordEntry();
              if (e) {
                setEntries(mergeEntries(entries, [e]));
                setMessage(`Added ${e.name} from the open record.`);
              } else setMessage("Open a customer record first; the fictional demo client is not added.");
            }}
          >
            Add the open record
          </Button>
          <Button onClick={() => setEntries(mergeEntries(entries, sampleEntries()))}>
            {entries.some((e) => e.sample) ? "Reload sample customers" : "Load sample customers"}
          </Button>
          <Button icon={<Icon name="download" />} disabled={!entries.length} onClick={() => downloadText(`customer-records-${new Date().toISOString().slice(0, 10)}.csv`, combinedCsv(entries), "text/csv;charset=utf-8")}>
            Export combined CSV
          </Button>
          <Button variant="ghost" disabled={!entries.some((e) => e.sample)} onClick={() => setEntries(entries.filter((e) => !e.sample))}>
            Remove samples
          </Button>
          <Button variant="ghost" disabled={!entries.length} onClick={() => setEntries([])}>
            Clear all
          </Button>
          {message && (
            <span className="ml-2 text-sm text-ink" role="status">
              {message}
            </span>
          )}
        </Toolbar>

        <DrawerBody className="!bg-bg">
        <div className="space-y-6 py-5">
          {!entries.length ? (
            <div className="mx-auto max-w-xl rounded-lg border border-dashed border-line bg-surface px-6 py-10 text-center">
              <p className="font-semibold text-ink">No customers loaded yet.</p>
              <p className="mt-1 text-sm text-muted">Add exported record files (JSON or CSV, one or many customers each), add the open record, or load the fictional sample set to see how the comparison reads.</p>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by industry">
                  <span className="w-20 text-xs font-semibold text-muted">Industry</span>
                  <Chip active={!industry} onClick={() => setIndustry(undefined)}>
                    All
                  </Chip>
                  {industries.map((i) => (
                    <Chip key={i} active={industry === i} onClick={() => setIndustry(industry === i ? undefined : i)}>
                      {i}
                    </Chip>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by maturity">
                  <span className="w-20 text-xs font-semibold text-muted">Maturity</span>
                  <Chip active={!maturity} onClick={() => setMaturity(undefined)}>
                    All
                  </Chip>
                  {compare.maturity.map((m) => (
                    <Chip key={m.id} active={maturity === m.id} onClick={() => setMaturity(maturity === m.id ? undefined : m.id)} title={m.description}>
                      {m.label}
                    </Chip>
                  ))}
                </div>
              </div>

              <RollUp entries={entries.filter((e) => !industry || industryOf(e) === industry)} industries={industries.filter((i) => !industry || i === industry)} />

              <section className="card-shadow rounded-xl bg-surface p-4">
                <SectionLabel>Industry by TOM maturity</SectionLabel>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[44rem] border-separate border-spacing-1 text-sm">
                    <thead>
                      <tr>
                        <th className="w-56 text-left text-xs font-semibold text-muted">Industry</th>
                        {compare.maturity.map((m) => (
                          <th key={m.id} className="text-left" title={m.description}>
                            <MaturityBadge m={m.id} />
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {industries
                        .filter((i) => !industry || i === industry)
                        .map((i) => (
                          <tr key={i}>
                            <th className="rounded bg-grid-head px-2 py-1.5 text-left text-xs font-semibold text-grid-head-ink">{i}</th>
                            {compare.maturity.map((m) => {
                              const here = shown.filter((e) => industryOf(e) === i && e.maturity === m.id);
                              return (
                                <td key={m.id} className={cx("rounded px-2 py-1.5 align-top", here.length ? "bg-surface-2" : "bg-surface-2/40")}>
                                  {here.map((e) => (
                                    <div key={e.key} className="text-xs leading-snug text-ink">
                                      {e.name}
                                      {e.sector && <span className="text-muted"> · {e.sector}</span>}
                                    </div>
                                  ))}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="card-shadow rounded-xl bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <SectionLabel>Where their answers place them</SectionLabel>
                  <Switch checked={showSays} onChange={(_, d) => setShowSays(d.checked)} label="Also show where they say they are" />
                </div>
                <div className="mt-3 overflow-x-auto">
                  <div className="grid min-w-[44rem] gap-1.5" style={{ gridTemplateColumns: "8rem repeat(4, minmax(0, 1fr))" }}>
                    <div />
                    {grid.columns.map((c) => (
                      <div key={c.id} className="rounded bg-grid-head px-2 py-1 text-center text-xs font-semibold text-grid-head-ink">
                        {c.label}
                      </div>
                    ))}
                    {grid.rows.map((r) => (
                      <div key={r.id} className="contents">
                        <div className="flex items-center rounded bg-grid-head px-2 text-xs font-semibold text-grid-head-ink">{r.label}</div>
                        {cells
                          .filter((c) => c.row === r.id)
                          .map((c) => {
                            const does = shown.filter((e) => e.actual?.id === c.id);
                            const says = showSays ? shown.filter((e) => e.claimed?.id === c.id && e.actual?.id !== c.id) : [];
                            return (
                              <div key={c.id} className="min-h-[4.5rem] rounded border border-line bg-surface-2/50 p-1.5">
                                <div className="text-[0.625rem] font-semibold text-muted">{grid.coherence.find((x) => x.id === c.coherence)?.label}</div>
                                <div className="mt-1 flex flex-wrap gap-1">
                                  {does.map((e) => (
                                    <span key={e.key} className="rounded-full bg-ink px-2 py-0.5 text-xs font-semibold text-surface" title={`${e.name}: does`}>
                                      {e.name}
                                    </span>
                                  ))}
                                  {says.map((e) => (
                                    <span key={`s-${e.key}`} className="rounded-full border border-dashed border-ink px-2 py-0.5 text-xs font-medium text-ink" title={`${e.name}: says`}>
                                      {e.name}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    ))}
                  </div>
                </div>
                <p className="mt-2 text-xs text-muted">Solid: where the answers place the customer. Dashed: where the customer says it is, when different.</p>
              </section>

              <section className="card-shadow rounded-xl bg-surface p-4">
                <SectionLabel>Customers</SectionLabel>
                <div className="mt-3 overflow-x-auto">
                  <Table size="small" className="min-w-[52rem]" aria-label="Customers">
                    <TableHeader>
                      <TableRow>
                        {["Customer", "Industry", "Sector", "Revenue", "Technicians", "Says", "Does", "Maturity"].map((h) => (
                          <TableHeaderCell key={h} className="font-semibold">
                            {h}
                          </TableHeaderCell>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {shown.map((e) => (
                        <TableRow key={e.key}>
                          <TableCell className="!py-2">
                            <div className="font-semibold text-ink">{e.name}</div>
                            <div className="text-xs text-muted">{e.source}</div>
                          </TableCell>
                          <TableCell>{industryOf(e)}</TableCell>
                          <TableCell>{e.sector}</TableCell>
                          <TableCell>{e.revenue}</TableCell>
                          <TableCell>{e.technicians}</TableCell>
                          <TableCell>{e.claimed?.title ?? ""}</TableCell>
                          <TableCell>{e.actual?.title ?? ""}</TableCell>
                          <TableCell>
                            <MaturityBadge m={e.maturity} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <p className="mt-2 text-xs text-muted">
                  Maturity is read from the TOM: the rating of the cell the answers land in, and whether the customer describes itself accurately.
                </p>
              </section>
            </>
          )}
        </div>
        </DrawerBody>
    </OverlayDrawer>
  );
}

// Share of customers at each maturity level, per industry, as 100% stacked bars.
// Ignores the maturity filter on purpose: a share needs the whole distribution.
function RollUp({ entries, industries }: { entries: CompareEntry[]; industries: string[] }) {
  const rows = rollUp(entries, industries);
  return (
    <section className="card-shadow rounded-xl bg-surface p-4" aria-labelledby="rollup-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="rollup-title" className="text-xs font-semibold text-muted">
          Maturity mix by industry
        </h3>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink" aria-label="Legend">
          {compare.maturity.map((m) => (
            <li key={m.id} className="inline-flex items-center gap-1.5" title={m.description}>
              <span className="h-3 w-3 rounded-sm" style={{ background: `var(--mat-${matStep[m.id]})` }} aria-hidden />
              {m.label}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 space-y-2.5">
        {rows.map((r) => {
          const { total, counts } = r;
          return (
            <div key={r.label} className={cx("grid items-center gap-3 sm:grid-cols-[15rem_minmax(0,1fr)_7rem]", r.all && "border-b border-line pb-3")}>
              <div className="min-w-0 text-sm">
                <span className={cx("text-ink", r.all ? "font-bold" : "font-semibold")}>{r.label}</span>
                <span className="text-muted"> · {total} {total === 1 ? "customer" : "customers"}</span>
              </div>
              <div className="flex h-7 gap-0.5" role="img" aria-label={`${r.label}: ${counts.map((c) => `${maturityLabel[c.maturity]} ${c.n} of ${total} (${c.share}%)`).join(", ")}`}>
                {counts.map((c, i) => {
                  const share = c.share;
                  return (
                    <Tooltip key={c.maturity} content={`${maturityLabel[c.maturity]}: ${c.n} of ${total} (${share}%)`} relationship="description" withArrow>
                      <div
                        tabIndex={0}
                        className={cx("flex min-w-1.5 items-center justify-center text-xs font-semibold outline-offset-2", i === 0 && "rounded-l", i === counts.length - 1 && "rounded-r")}
                        style={{ ...matFill(c.maturity), flexGrow: c.n, flexBasis: 0 }}
                      >
                        {share >= 12 && <span aria-hidden>{share}%</span>}
                      </div>
                    </Tooltip>
                  );
                })}
              </div>
              <div className="text-right text-xs text-muted" title="Share in an aligned cell (Coherent or Aligned, misread)">
                <span className="text-sm font-semibold text-ink">{r.alignedShare}%</span> aligned
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-muted">
        Share of customers at each maturity level. Hover a segment for counts. The industry filter applies; the maturity filter does not, so each bar shows the full mix.
      </p>
    </section>
  );
}
