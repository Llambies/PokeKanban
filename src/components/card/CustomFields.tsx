import { useRef, useState } from 'react';
import { Check, ChevronDown, Plus, SlidersHorizontal } from 'lucide-react';
import type { Card, ColorKey, CustomField, CustomFieldValue } from '../../types';
import * as S from '../../store/store';
import { PALETTE_ROWS, getColor } from '../../lib/colors';
import { nextOptionColor } from '../../lib/fields';
import { Popover } from '../common/Popover';
import { FieldTypeIcon } from '../board/FieldsManager';

const NO_FIELDS: CustomField[] = [];

function SelectFieldInput({
  id,
  boardId,
  cardId,
  field,
  value,
  onChange,
}: {
  id: string;
  boardId: string;
  cardId: string;
  field: CustomField;
  value: CustomFieldValue | undefined;
  onChange: (v: CustomFieldValue | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState<ColorKey | null>(() => nextOptionColor(field.options.length));
  const [pickingColor, setPickingColor] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const option = field.options.find((o) => o.id === value);
  const color = getColor(option?.color);
  const pickedColor = getColor(newColor);

  const toggleOpen = () => {
    if (!open) {
      setNewName('');
      setNewColor(nextOptionColor(field.options.length));
      setPickingColor(false);
    }
    setOpen((v) => !v);
  };

  const onListKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const items = Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? []);
    if (items.length === 0) return;
    e.preventDefault();
    const idx = items.indexOf(document.activeElement as HTMLButtonElement);
    const next =
      e.key === 'ArrowDown'
        ? (idx + 1) % items.length
        : idx <= 0
          ? items.length - 1
          : idx - 1;
    items[next]?.focus();
  };

  const submitNewOption = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    S.addFieldOption(boardId, field.id, newName, newColor, cardId);
    setNewName('');
    setPickingColor(false);
    setOpen(false);
  };

  return (
    <>
      <button
        ref={btnRef}
        id={id}
        type="button"
        className="select select--sm custom-field__select custom-field__select-btn"
        style={color ? { background: color.bg, color: color.fg, borderColor: color.bg } : undefined}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={toggleOpen}
      >
        <span className="custom-field__select-text">{option?.name ?? '—'}</span>
        <ChevronDown size={14} className="custom-field__select-caret" />
      </button>
      {open && btnRef.current && (
        <Popover anchor={btnRef.current} onClose={() => setOpen(false)} width={260} className="select-popover">
          <div ref={listRef} className="select-popover__list" role="listbox" aria-label={field.name} onKeyDown={onListKeyDown}>
            <button
              type="button"
              role="option"
              aria-selected={!option}
              data-autofocus={!option && (field.options.length > 0 || field.editable === false) ? '' : undefined}
              className={`select-popover__item ${!option ? 'is-selected' : ''}`}
              onClick={() => {
                onChange(null);
                setOpen(false);
              }}
            >
              <span className="select-popover__label">—</span>
              {!option && <Check size={14} className="select-popover__check" />}
            </button>
            {field.options.map((o) => {
              const c = getColor(o.color);
              const selected = option?.id === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  data-autofocus={selected ? '' : undefined}
                  className={`select-popover__item ${selected ? 'is-selected' : ''}`}
                  onClick={() => {
                    onChange(o.id);
                    setOpen(false);
                  }}
                >
                  <span className="color-dot" style={c ? { background: c.bg } : undefined} />
                  <span className="select-popover__label">{o.name}</span>
                  {selected && <Check size={14} className="select-popover__check" />}
                </button>
              );
            })}
          </div>
          {field.editable !== false && (
            <form className="select-popover__add" onSubmit={submitNewOption}>
              <div className="select-popover__add-row">
                <button
                  type="button"
                  className="field-option__color"
                  style={pickedColor ? { background: pickedColor.bg } : undefined}
                  onClick={() => setPickingColor((p) => !p)}
                  aria-label="Color de la opción"
                  title="Color"
                />
                <input
                  className="input input--sm"
                  placeholder="Nueva opción…"
                  aria-label={`Nueva opción para ${field.name}`}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
                <button
                  type="submit"
                  className="btn btn--sm btn--primary select-popover__add-btn"
                  disabled={!newName.trim()}
                  aria-label="Añadir opción"
                >
                  <Plus size={14} />
                </button>
              </div>
              {pickingColor && (
                <div className="select-popover__palette">
                  <button
                    type="button"
                    className={`field-option__swatch field-option__swatch--none ${newColor === null ? 'is-selected' : ''}`}
                    onClick={() => {
                      setNewColor(null);
                      setPickingColor(false);
                    }}
                    aria-label="Sin color"
                    title="Sin color"
                  />
                  {PALETTE_ROWS[1].concat(PALETTE_ROWS[2]).map((c) => (
                    <button
                      type="button"
                      key={c.key}
                      className={`field-option__swatch ${newColor === c.key ? 'is-selected' : ''}`}
                      style={{ background: c.bg }}
                      aria-label={c.name}
                      title={c.name}
                      onClick={() => {
                        setNewColor(c.key);
                        setPickingColor(false);
                      }}
                    />
                  ))}
                </div>
              )}
            </form>
          )}
        </Popover>
      )}
    </>
  );
}

function FieldInput({
  boardId,
  cardId,
  field,
  value,
  onChange,
}: {
  boardId: string;
  cardId: string;
  field: CustomField;
  value: CustomFieldValue | undefined;
  onChange: (v: CustomFieldValue | null) => void;
}) {
  const id = `cf-${field.id}`;
  const blurOnEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') e.currentTarget.blur();
  };
  let input: React.ReactNode;
  switch (field.type) {
    case 'checkbox':
      input = (
        <label className="checkbox-row custom-field__check">
          <input id={id} type="checkbox" checked={value === true} onChange={(e) => onChange(e.target.checked ? true : null)} />
          {value === true ? 'Sí' : 'No'}
        </label>
      );
      break;
    case 'date':
      input = <input id={id} type="date" className="input input--sm" value={typeof value === 'string' ? value : ''} onChange={(e) => onChange(e.target.value || null)} />;
      break;
    case 'number':
      input = (
        <input
          id={id}
          key={String(value)}
          type="number"
          step="any"
          className="input input--sm"
          defaultValue={value === undefined ? '' : String(value)}
          placeholder="—"
          onBlur={(e) => {
            const raw = e.target.value.trim();
            onChange(raw === '' ? null : Number(raw));
          }}
          onKeyDown={blurOnEnter}
        />
      );
      break;
    case 'select':
      input = <SelectFieldInput id={id} boardId={boardId} cardId={cardId} field={field} value={value} onChange={onChange} />;
      break;
    default:
      input = (
        <input
          id={id}
          key={String(value)}
          className="input input--sm"
          defaultValue={typeof value === 'string' ? value : ''}
          placeholder="—"
          onBlur={(e) => onChange(e.target.value.trim() || null)}
          onKeyDown={blurOnEnter}
        />
      );
  }
  return (
    <div className="custom-field">
      <label className="custom-field__label" htmlFor={id}>
        <FieldTypeIcon type={field.type} size={13} /> {field.name}
      </label>
      {input}
    </div>
  );
}

export function CustomFieldsSection({ card, onManage }: { card: Card; onManage: (anchor: HTMLElement) => void }) {
  const fields = S.useStore((s) => s.data.boards[card.boardId]?.fields ?? NO_FIELDS);
  if (fields.length === 0) return null;
  return (
    <section className="card-section">
      <div className="card-section__head">
        <SlidersHorizontal size={18} className="card-section__icon" />
        <h3 className="card-section__title">Campos personalizados</h3>
        <div className="card-section__tools">
          <button type="button" className="btn btn--sm" onClick={(e) => onManage(e.currentTarget)}>
            Editar campos
          </button>
        </div>
      </div>
      <div className="custom-fields">
        {fields.map((f) => (
          <FieldInput key={f.id} boardId={card.boardId} cardId={card.id} field={f} value={card.fields[f.id]} onChange={(v) => S.setCardField(card.id, f.id, v)} />
        ))}
      </div>
    </section>
  );
}
