import type { SlotState } from '../../lib/types';
import { hh } from '../../lib/date';
import { useI18n, type StringKey } from '../../lib/i18n';

export type UiSlot = SlotState | 'selected';

export function SlotChip({
  hour, state, onClick, selected, compact,
}: {
  hour: number;
  state: SlotState;
  onClick?: () => void;
  selected?: boolean;
  compact?: boolean;
}) {
  const { t } = useI18n();
  const ui: UiSlot = selected ? 'selected' : state;
  const label = t(`slot.${ui}` as StringKey);
  const interactive = !!onClick;
  const content = (
    <>
      {!compact && <span className="slot-time tabular">{hh(hour)}</span>}
      <span className="slot-label">{label}</span>
    </>
  );
  if (!interactive)
    return (
      <span className={`slot slot-${ui}`} aria-label={`${hh(hour)} ${label}`}>
        {content}
      </span>
    );
  return (
    <button
      type="button"
      className={`slot slot-${ui}`}
      onClick={onClick}
      aria-pressed={state === 'available' ? !!selected : undefined}
      aria-label={`${hh(hour)}–${hh(hour + 1)} ${label}`}
    >
      {content}
    </button>
  );
}

export function SlotLegend() {
  const { t } = useI18n();
  return (
    <ul className="legend">
      {(['available', 'selected', 'mine', 'booked', 'closed'] as const).map((s) => (
        <li key={s}>
          <span className={`legend-dot legend-${s}`} aria-hidden="true" />
          {t(`slot.${s}` as StringKey)}
        </li>
      ))}
    </ul>
  );
}
