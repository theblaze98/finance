import { IonButton, IonIcon, IonModal } from '@ionic/react';
import { checkmarkOutline, chevronDownOutline, closeOutline, searchOutline } from 'ionicons/icons';
import { useMemo, useRef, useState } from 'react';

export interface AppSelectOption<T extends string> {
  value: T;
  label: string;
  description?: string;
}

interface Props<T extends string> {
  value: T | null | undefined;
  options: readonly AppSelectOption<T>[];
  onChange: (value: T) => void;
  /** Nombre accesible del campo y título del panel. */
  ariaLabel: string;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  searchable?: boolean;
  error?: string;
  className?: string;
}

/**
 * Selector visual propio: conserva el valor y el callback de un IonSelect,
 * pero presenta las opciones en una hoja con título, búsqueda y marca de selección.
 */
export function AppSelect<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  label,
  placeholder,
  disabled,
  searchable,
  error,
  className,
}: Props<T>) {
  const modalRef = useRef<HTMLIonModalElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selected = options.find((option) => option.value === value);
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase('es');
    if (term === '') return options;
    return options.filter((option) => option.label.toLocaleLowerCase('es').includes(term));
  }, [options, query]);

  const close = (): void => {
    void modalRef.current?.dismiss();
  };

  const choose = (option: AppSelectOption<T>): void => {
    onChange(option.value);
    close();
  };

  return (
    <div className={`ui-select ${error ? 'has-error' : ''} ${className ?? ''}`}>
      <button
        type="button"
        className="ui-select-trigger"
        disabled={disabled}
        onClick={() => {
          setQuery('');
          setOpen(true);
        }}
        aria-label={ariaLabel}
        aria-haspopup="dialog"
      >
        {label ? <span className="ui-field-label">{label}</span> : null}
        <span className="ui-select-row">
          <span className={`ui-select-value ${selected ? '' : 'is-placeholder'}`}>
            {selected?.label ?? placeholder ?? 'Seleccionar'}
          </span>
          <span className="ui-select-chevron" aria-hidden="true">
            <IonIcon icon={chevronDownOutline} />
          </span>
        </span>
        {error ? <span className="ui-field-error">{error}</span> : null}
      </button>

      <IonModal
        ref={modalRef}
        className="sheet-modal ui-select-modal"
        isOpen={open}
        onIonModalDidDismiss={() => setOpen(false)}
        initialBreakpoint={0.75}
        breakpoints={[0, 0.75]}
      >
        <div className="sheet-surface">
          <span className="sheet-handle" aria-hidden="true" />
          <header className="sheet-header">
            <div className="min-w-0">
              <p className="sheet-eyebrow">Selecciona</p>
              <h2 className="sheet-title">{label ?? ariaLabel}</h2>
            </div>
            <IonButton fill="clear" className="sheet-close" onClick={close} aria-label="Cerrar selector">
              <IonIcon icon={closeOutline} slot="icon-only" />
            </IonButton>
          </header>

          {searchable && options.length > 5 ? (
            <div className="ui-search">
              <span aria-hidden="true"><IonIcon icon={searchOutline} /></span>
              <input
                type="search"
                value={query}
                placeholder="Buscar opción"
                aria-label="Buscar opción"
                onInput={(event) => setQuery(event.currentTarget.value)}
              />
            </div>
          ) : null}

          <div className="ui-option-list" role="listbox" aria-label={ariaLabel}>
            {filtered.map((option) => {
              const isSelected = option.value === value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`ui-option ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => choose(option)}
                >
                  <span className="ui-option-text">
                    <span className="ui-option-label">{option.label}</span>
                    {option.description ? <span className="ui-option-description">{option.description}</span> : null}
                  </span>
                  {isSelected ? (
                    <span className="ui-option-check" aria-hidden="true">
                      <IonIcon icon={checkmarkOutline} />
                    </span>
                  ) : null}
                </button>
              );
            })}
            {filtered.length === 0 ? <p className="ui-empty">Sin resultados</p> : null}
          </div>
        </div>
      </IonModal>
    </div>
  );
}
