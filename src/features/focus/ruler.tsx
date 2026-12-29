import { Progress } from '@/components/progress';

export function Ruler({ ratio, label }: { ratio: number; label: string }) {
  return <Progress value={ratio * 100} label={label} className="md:h-6" />;
}
