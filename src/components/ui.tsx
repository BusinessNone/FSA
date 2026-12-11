import type { ReactElement, ReactNode } from "react";
import { Badge, Button as FluentButton, Tooltip, type ButtonProps as FluentButtonProps, type BadgeProps } from "@fluentui/react-components";
import {
  ArrowDownloadRegular,
  ArrowDownRegular,
  ArrowLeftRegular,
  ArrowResetRegular,
  ArrowRightRegular,
  ArrowUploadRegular,
  ArrowUpRegular,
  CheckmarkRegular,
  CopyRegular,
  DismissRegular,
  FlagRegular,
  LocationRegular,
  LockClosedRegular,
  PeopleTeamRegular,
  QuestionCircleRegular,
  ShieldRegular,
  WeatherMoonRegular,
  WeatherSunnyRegular,
} from "@fluentui/react-icons";
import { client, config } from "../content";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

// Fluent 2 card surface: colorNeutralBackground1, borderRadiusXLarge, shadow4.
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("card-shadow rounded-xl bg-surface", className)}>{children}</div>;
}

type Tone = "neutral" | "accent" | "warn" | "danger" | "success";
const badgeColor: Record<Tone, BadgeProps["color"]> = {
  neutral: "informative",
  accent: "brand",
  warn: "warning",
  danger: "danger",
  success: "success",
};

// Status and labels render as a tinted Fluent Badge.
export function Tag({ children, tone = "neutral", icon, className }: { children: ReactNode; tone?: Tone; icon?: ReactElement; className?: string }) {
  return (
    <Badge appearance="tint" color={badgeColor[tone]} shape="rounded" size="medium" icon={icon} className={cx("max-w-full", className)}>
      {children}
    </Badge>
  );
}

type ButtonProps = Omit<FluentButtonProps, "appearance"> & { variant?: "primary" | "secondary" | "ghost" | "link" };
const appearance = { primary: "primary", secondary: "secondary", ghost: "subtle", link: "transparent" } as const;

export function Button({ variant = "secondary", ...props }: ButtonProps) {
  return <FluentButton {...(props as FluentButtonProps)} appearance={appearance[variant]} />;
}

// Icon-only buttons carry an aria-label and a Tooltip.
export function IconButton({ label, icon, onClick, className }: { label: string; icon: ReactElement; onClick: () => void; className?: string }) {
  return (
    <Tooltip content={label} relationship="label">
      <FluentButton appearance="subtle" icon={icon} onClick={onClick} className={className} />
    </Tooltip>
  );
}

export function FictionalBadge({ className }: { className?: string }) {
  return (
    <Tooltip content={client.figuresNote} relationship="description">
      <span className={cx("inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted", className)} tabIndex={0}>
        <span className="font-semibold text-ink">{client.name}</span>
        <span aria-hidden>·</span>
        <span className="font-medium">{client.fictionalBadge}</span>
      </span>
    </Tooltip>
  );
}

export function IllustrativeTag() {
  return <Tag>{config.illustrativeLabel}</Tag>;
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <div className="text-xs font-semibold text-muted">{children}</div>;
}

// Fluent system icons, Regular by default.
const icons = {
  arrowRight: ArrowRightRegular,
  arrowLeft: ArrowLeftRegular,
  arrowUp: ArrowUpRegular,
  arrowDown: ArrowDownRegular,
  check: CheckmarkRegular,
  copy: CopyRegular,
  download: ArrowDownloadRegular,
  upload: ArrowUploadRegular,
  sun: WeatherSunnyRegular,
  moon: WeatherMoonRegular,
  shield: ShieldRegular,
  question: QuestionCircleRegular,
  flag: FlagRegular,
  reset: ArrowResetRegular,
  pin: LocationRegular,
  lock: LockClosedRegular,
  dismiss: DismissRegular,
  people: PeopleTeamRegular,
} as const;

export type IconName = keyof typeof icons;

export function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  const C = icons[name];
  return <C className={cx("shrink-0", className)} aria-hidden />;
}
