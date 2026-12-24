import {
  Activity,
  Apple,
  Ear,
  Footprints,
  Hand,
  Heart,
  Pencil,
  ScanLine,
  Sparkles,
  Target,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  activity: Activity,
  apple: Apple,
  ear: Ear,
  footprints: Footprints,
  hand: Hand,
  heart: Heart,
  pencil: Pencil,
  scan: ScanLine,
  sparkles: Sparkles,
  target: Target,
};

export function ExerciseIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? Sparkles;
  return <Icon aria-hidden className={className} strokeWidth={1.75} />;
}
