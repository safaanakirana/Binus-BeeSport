import { Basketball, Dumbbell, type LucideProps } from 'lucide-react';
import type { Activity } from '../lib/types';

/** Shuttlecock drawn to match lucide's 24px grid and stroke */
export function Shuttlecock(props: LucideProps) {
  const { size = 24, strokeWidth = 2, color = 'currentColor', ...rest } = props;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      <path d="M9 16h6" />
      <path d="M9 16a3 3 0 0 0 6 0" />
      <path d="M9 16 6 4" />
      <path d="m15 16 3-12" />
      <path d="M6 4c4-1.3 8-1.3 12 0" />
      <path d="M12 16V3" />
    </svg>
  );
}

export function ActivityIcon({ activity, ...props }: { activity: Activity } & LucideProps) {
  if (activity === 'badminton') return <Shuttlecock {...props} />;
  if (activity === 'basketball') return <Basketball aria-hidden="true" {...props} />;
  return <Dumbbell aria-hidden="true" {...props} />;
}
