import { useEffect, useRef, useState } from "react";
import {
  DrawerBody,
  DrawerFooter,
  DrawerHeader,
  DrawerHeaderTitle,
  Field,
  Input,
  Link,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  OverlayDrawer,
  Select,
  Textarea,
} from "@fluentui/react-components";
import type { Profile } from "../../shared/schema";
import type { PlacementResponse } from "../../shared/api";
import { cellId } from "../../shared/api";
import { cellById, client, compare, intake, meridianAnswers } from "../content";
import { defaultProfile, exportRecord, importRecord, recordFileName, recordToCsv, type RecordState } from "../lib/record";
import { downloadText } from "../lib/markdown";
import { Button, cx, Icon, IconButton, SectionLabel } from "./ui";

const fields: { key: keyof Profile; label: string; placeholder?: string; wide?: boolean }[] = [
  { key: "name", label: "Customer name", wide: true },
  { key: "revenue", label: "Revenue", placeholder: "e.g. About $600M" },
  { key: "technicians", label: "Field technicians" },
  { key: "branches", label: "Service branches or locations" },
  { key: "systems", label: "Systems in use today", wide: true },
  { key: "contact", label: "Primary contact and role", wide: true },
];

interface Props {
  record: RecordState;
  placement?: PlacementResponse;
  setProfile: (p: Profile) => void;
  setNotes: (n: string) => void;
  onLoad: (r: RecordState) => void;
  saved: RecordState | null;
  onDiscardSaved: () => void;
  onClose: () => void;
}

export function RecordPanel({ record, placement, setProfile, setNotes, onLoad, saved, onDiscardSaved, onClose }: Props) {
  const firstField = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string>();

  useEffect(() => {
    firstField.current?.focus();
  }, []);

  const claimedCell = cellById(cellId(record.claimed.row, record.claimed.column));
  const actualCell = placement ? cellById(placement.cell) : undefined;
  const noteCount = Object.values(record.questionNotes).filter((n) => n.trim()).length;
  const exportAs = (kind: "json" | "csv") => {
    const rec = exportRecord(record, placement);
    if (kind === "json") downloadText(recordFileName(record.profile, "json"), JSON.stringify(rec, null, 2) + "\n", "application/json");
    else downloadText(recordFileName(record.profile, "csv"), recordToCsv(rec), "text/csv;charset=utf-8");
    setMessage(`Exported ${kind.toUpperCase()}. File it with the customer's other records.`);
  };
  const open = async (file?: File) => {
    if (!file) return;
    try {
      onLoad(importRecord(await file.text(), record));
      setMessage(`Opened ${file.name}.`);
    } catch (err) {
      setMessage(`Could not open that file: ${(err as Error).message}.`);
    }
  };
  const newCustomer = () =>
    onLoad({
      profile: { name: "New customer", industry: "", sector: "", revenue: "", technicians: "", branches: "", systems: "", contact: "" },
      claimed: { ...intake.claim.meridian },
      answers: { ...meridianAnswers },
      questionNotes: {},
      notes: "",
    });
  const backToDemo = () =>
    onLoad({ profile: defaultProfile(), claimed: { ...intake.claim.meridian }, answers: { ...meridianAnswers }, questionNotes: {}, notes: "" });

  return (
    <OverlayDrawer open position="end" size="medium" onOpenChange={(_, d) => !d.open && onClose()}>
        <DrawerHeader>
          <DrawerHeaderTitle action={<IconButton label="Close customer record" icon={<Icon name="dismiss" />} onClick={onClose} />}>
            Customer record
          </DrawerHeaderTitle>
          <p className="text-xs text-muted">{client.record.notice}</p>
        </DrawerHeader>

        <DrawerBody>
        <div className="space-y-6 pb-4 pt-1">
          {saved && (
            <MessageBar intent="info" layout="multiline">
              <MessageBarBody>
                A saved copy of <span className="font-semibold">{saved.profile.name}</span> is in this browser.
              </MessageBarBody>
              <MessageBarActions>
                <Button size="small" onClick={() => onLoad(saved)}>
                  Resume it
                </Button>
                <Button size="small" variant="ghost" onClick={onDiscardSaved}>
                  Discard
                </Button>
              </MessageBarActions>
            </MessageBar>
          )}
          <section>
            <SectionLabel>Facts and figures</SectionLabel>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <IndustryPicker profile={record.profile} setProfile={setProfile} />
              {fields.map((f, i) => (
                <Field key={f.key} label={f.label} className={cx(f.wide && "sm:col-span-2")}>
                  <Input
                    ref={i === 0 ? firstField : undefined}
                    value={record.profile[f.key]}
                    placeholder={f.placeholder}
                    onChange={(_, d) => setProfile({ ...record.profile, [f.key]: d.value })}
                  />
                </Field>
              ))}
            </div>
          </section>

          <section>
            <SectionLabel>Placement</SectionLabel>
            <dl className="mt-2 grid grid-cols-[6rem_1fr] gap-x-3 gap-y-1.5 text-sm">
              <dt className="font-semibold">Says</dt>
              <dd>{claimedCell?.title}</dd>
              <dt className="font-semibold">Does</dt>
              <dd>{actualCell?.title ?? "Waiting for placement"}</dd>
              <dt className="font-semibold">Gap</dt>
              <dd>{!actualCell ? "" : actualCell.id === claimedCell?.id ? "None. Says and does agree." : "Yes. This is the engagement."}</dd>
            </dl>
            <p className="mt-2 text-xs text-muted">
              {intake.questions.length} intake answers and {noteCount} question-set {noteCount === 1 ? "note" : "notes"} are included. Add notes on the Question Set tab.
            </p>
          </section>

          <section>
            <Field label="General notes">
              <Textarea value={record.notes} onChange={(_, d) => setNotes(d.value)} rows={4} resize="vertical" placeholder="Context, stakeholders, next steps" />
            </Field>
          </section>
        </div>
        </DrawerBody>

        <DrawerFooter className="!flex-col !items-stretch border-t border-line">
          {message && (
            <p className="text-sm text-ink" role="status">
              {message}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" icon={<Icon name="download" />} onClick={() => exportAs("json")}>
              Export JSON
            </Button>
            <Button icon={<Icon name="download" />} onClick={() => exportAs("csv")}>
              Export CSV
            </Button>
            <Button icon={<Icon name="upload" />} onClick={() => fileInput.current?.click()}>
              Reimport past answers
            </Button>
            <input
              ref={fileInput}
              type="file"
              accept="application/json,.json,text/csv,.csv"
              className="hidden"
              onChange={(e) => {
                open(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <Link as="button" onClick={newCustomer}>
              Start a new customer
            </Link>
            <Link as="button" appearance="subtle" onClick={backToDemo}>
              Back to the {client.shortName} demo
            </Link>
          </div>
        </DrawerFooter>
    </OverlayDrawer>
  );
}


function IndustryPicker({ profile, setProfile }: { profile: Profile; setProfile: (p: Profile) => void }) {
  const known = compare.industries.find((i) => i.name === profile.industry);
  const sectors = known?.sectors ?? [];
  return (
    <>
      <Field label="Industry">
        <Select
          value={profile.industry}
          onChange={(_, d) => {
            const next = compare.industries.find((i) => i.name === d.value);
            setProfile({ ...profile, industry: d.value, sector: next?.sectors.length === 1 ? next.sectors[0] : "" });
          }}
        >
          <option value="">Choose an industry</option>
          {compare.industries.map((i) => (
            <option key={i.name} value={i.name}>
              {i.name}
            </option>
          ))}
          {profile.industry && !known && <option value={profile.industry}>{profile.industry} (unlisted)</option>}
        </Select>
      </Field>
      <Field label="Sector">
        <Select value={profile.sector} onChange={(_, d) => setProfile({ ...profile, sector: d.value })} disabled={!known}>
          <option value="">{known ? "Choose a sector" : "Choose an industry first"}</option>
          {sectors.map((sct) => (
            <option key={sct} value={sct}>
              {sct}
            </option>
          ))}
          {profile.sector && known && !sectors.includes(profile.sector) && <option value={profile.sector}>{profile.sector} (unlisted)</option>}
        </Select>
      </Field>
      <p className="-mt-1 text-xs text-muted sm:col-span-2">Industries and sectors follow {compare.industriesSource}.</p>
    </>
  );
}
