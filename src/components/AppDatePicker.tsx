import { IonButton, IonIcon, IonModal } from '@ionic/react';
import { chevronBackOutline, chevronForwardOutline, closeOutline } from 'ionicons/icons';
import { useId, useRef, useState } from 'react';
import { formatLongDate, formatTime } from '@/utils/dates';

const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
] as const;

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'] as const;

const pad = (value: number): string => String(value).padStart(2, '0');

interface Draft {
  year: number;
  month: number;
  day: number;
  time: string;
}

interface Cell {
  day: number;
  offset: -1 | 0 | 1;
}

type Mode = 'days' | 'months' | 'years';

interface Props {
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
  label?: string;
  error?: string;
  disabled?: boolean;
  dateOnly?: boolean;
  className?: string;
}

function parse(value: string): Draft {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(value ?? '');
  const now = new Date();
  return {
    year: match?.[1] ? Number(match[1]) : now.getFullYear(),
    month: match?.[2] ? Number(match[2]) - 1 : now.getMonth(),
    day: match?.[3] ? Number(match[3]) : now.getDate(),
    time: match?.[4] && match[5] ? `${match[4]}:${match[5]}` : `${pad(now.getHours())}:${pad(now.getMinutes())}`,
  };
}

function display(value: string, dateOnly: boolean): string {
  if (dateOnly) {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? '');
    if (!match?.[1] || !match[2] || !match[3]) return 'Seleccionar fecha';
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return new Intl.DateTimeFormat('es-VE', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value || 'Seleccionar fecha';
  return `${formatLongDate(value)} · ${formatTime(value)}`;
}

/**
 * Calendario propio en bottom sheet. Mantiene el mismo formato de valor que
 * usaba IonDatetime (`YYYY-MM-DDTHH:mm`), por lo que no cambia la lógica.
 */
export function AppDatePicker({ value, onChange, ariaLabel, label, error, disabled, dateOnly, className }: Props) {
  const modalRef = useRef<HTMLIonModalElement>(null);
  const timeId = useId();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => parse(value));
  const [mode, setMode] = useState<Mode>('days');

  const openPicker = (): void => {
    setDraft(parse(value));
    setMode('days');
    setOpen(true);
  };

  const close = (): void => {
    void modalRef.current?.dismiss();
  };

  const shift = (direction: number): void => {
    setDraft((current) => {
      if (mode === 'years') return { ...current, year: current.year + direction * 10 };
      if (mode === 'months') return { ...current, year: current.year + direction };
      const date = new Date(current.year, current.month + direction, 1);
      const maxDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
      return {
        ...current,
        year: date.getFullYear(),
        month: date.getMonth(),
        day: Math.min(current.day, maxDay),
      };
    });
  };

  const shiftMonth = (direction: number): void => {
    setDraft((current) => {
      const date = new Date(current.year, current.month + direction, 1);
      const maxDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
      return {
        ...current,
        year: date.getFullYear(),
        month: date.getMonth(),
        day: Math.min(current.day, maxDay),
      };
    });
    setMode('days');
  };

  const selectCell = (cell: Cell): void => {
    const date = new Date(draft.year, draft.month + cell.offset, cell.day);
    setDraft((current) => ({
      ...current,
      year: date.getFullYear(),
      month: date.getMonth(),
      day: date.getDate(),
    }));
  };

  const confirm = (): void => {
    const maxDay = new Date(draft.year, draft.month + 1, 0).getDate();
    const hours = draft.time.slice(0, 2) || '00';
    const minutes = draft.time.slice(3, 5) || '00';
    const date = `${draft.year}-${pad(draft.month + 1)}-${pad(Math.min(draft.day, maxDay))}`;
    onChange(dateOnly ? date : `${date}T${hours}:${minutes}`);
    close();
  };

  const firstWeekday = (new Date(draft.year, draft.month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(draft.year, draft.month + 1, 0).getDate();
  const daysInPreviousMonth = new Date(draft.year, draft.month, 0).getDate();
  const cells: Cell[] = [];
  for (let index = 0; index < firstWeekday; index += 1) {
    cells.push({ day: daysInPreviousMonth - firstWeekday + 1 + index, offset: -1 });
  }
  for (let day = 1; day <= daysInMonth; day += 1) cells.push({ day, offset: 0 });
  let nextDay = 1;
  while (cells.length % 7 !== 0) {
    cells.push({ day: nextDay, offset: 1 });
    nextDay += 1;
  }

  const today = new Date();
  const years = Array.from({ length: 21 }, (_, index) => draft.year - 10 + index);
  const monthName = MONTHS[draft.month] ?? '';

  return (
    <div className={`ui-date ${error ? 'has-error' : ''} ${className ?? ''}`}>
      <button
        type="button"
        className="ui-date-trigger"
        disabled={disabled}
        onClick={openPicker}
        aria-label={ariaLabel ?? label ?? 'Fecha y hora'}
        aria-haspopup="dialog"
      >
        {label ? <span className="ui-field-label">{label}</span> : null}
        <span className="ui-select-row">
          <span className="ui-select-value">{display(value, dateOnly ?? false)}</span>
          <span className="ui-date-icon" aria-hidden="true">
            <IonIcon icon={chevronForwardOutline} />
          </span>
        </span>
        {error ? <span className="ui-field-error">{error}</span> : null}
      </button>

      <IonModal
        ref={modalRef}
        className="sheet-modal ui-date-modal"
        isOpen={open}
        onIonModalDidDismiss={() => setOpen(false)}
        initialBreakpoint={0.92}
        breakpoints={[0, 0.92, 1]}
      >
        <div className="sheet-surface ui-calendar">
          <span className="sheet-handle" aria-hidden="true" />
          <header className="sheet-header">
            <div className="min-w-0">
              <p className="sheet-eyebrow">{dateOnly ? 'Fecha' : 'Fecha y hora'}</p>
              <h2 className="sheet-title">Elegir fecha</h2>
            </div>
            <IonButton fill="clear" className="sheet-close" onClick={close} aria-label="Cerrar calendario">
              <IonIcon icon={closeOutline} slot="icon-only" />
            </IonButton>
          </header>

          <div className="ui-calendar-head">
            <button type="button" className="ui-nav-button" onClick={() => shift(-1)} aria-label="Anterior">
              <IonIcon icon={chevronBackOutline} />
            </button>
            <div className="ui-nav-titles">
              <button
                type="button"
                className={`ui-nav-label ${mode === 'months' ? 'is-active' : ''}`}
                onClick={() => setMode(mode === 'months' ? 'days' : 'months')}
              >
                {monthName}
              </button>
              <button
                type="button"
                className={`ui-nav-label ui-nav-year ${mode === 'years' ? 'is-active' : ''}`}
                onClick={() => setMode(mode === 'years' ? 'days' : 'years')}
              >
                {draft.year}
              </button>
            </div>
            <button type="button" className="ui-nav-button" onClick={() => shift(1)} aria-label="Siguiente">
              <IonIcon icon={chevronForwardOutline} />
            </button>
          </div>

          {mode === 'days' ? (
            <>
              <div className="ui-weekdays" aria-hidden="true">
                {WEEKDAYS.map((day) => <span key={day} className="ui-weekday">{day}</span>)}
              </div>
              <div className="ui-days-grid">
                {cells.map((cell, index) => {
                  const date = new Date(draft.year, draft.month + cell.offset, cell.day);
                  const isSelected =
                    date.getFullYear() === draft.year &&
                    date.getMonth() === draft.month &&
                    date.getDate() === draft.day;
                  const isToday =
                    date.getFullYear() === today.getFullYear() &&
                    date.getMonth() === today.getMonth() &&
                    date.getDate() === today.getDate();
                  return (
                    <button
                      key={`${cell.offset}-${index}`}
                      type="button"
                      className={[
                        'ui-day',
                        cell.offset !== 0 ? 'is-outside' : '',
                        isSelected ? 'is-selected' : '',
                        isToday ? 'is-today' : '',
                      ].filter(Boolean).join(' ')}
                      onClick={() => selectCell(cell)}
                      aria-label={date.toLocaleDateString('es-VE', { day: 'numeric', month: 'long', year: 'numeric' })}
                      aria-pressed={isSelected}
                    >
                      {cell.day}
                    </button>
                  );
                })}
              </div>
            </>
          ) : null}

          {mode === 'months' ? (
            <div className="ui-grid-panel">
              {MONTHS.map((name, index) => (
                <button
                  key={name}
                  type="button"
                  className={`ui-grid-option ${index === draft.month ? 'is-selected' : ''}`}
                  onClick={() => shiftMonth(index - draft.month)}
                >
                  {name}
                </button>
              ))}
            </div>
          ) : null}

          {mode === 'years' ? (
            <div className="ui-grid-panel">
              {years.map((year) => (
                <button
                  key={year}
                  type="button"
                  className={`ui-grid-option ${year === draft.year ? 'is-selected' : ''}`}
                  onClick={() => {
                    setDraft((current) => ({ ...current, year }));
                    setMode('days');
                  }}
                >
                  {year}
                </button>
              ))}
            </div>
          ) : null}

          {dateOnly ? null : (
            <div className="ui-time-row">
              <label className="ui-field-label" htmlFor={timeId}>Hora</label>
              <input
                id={timeId}
                type="time"
                className="ui-time-input"
                value={draft.time}
                onChange={(event) => setDraft((current) => ({ ...current, time: event.currentTarget.value }))}
              />
            </div>
          )}

          <div className="ui-sheet-actions">
            <IonButton fill="clear" onClick={close}>Cancelar</IonButton>
            {dateOnly && value ? (
              <IonButton fill="clear" onClick={() => { onChange(''); close(); }}>Limpiar</IonButton>
            ) : null}
            <IonButton type="button" className="primary-action" onClick={confirm}>Confirmar</IonButton>
          </div>
        </div>
      </IonModal>
    </div>
  );
}
