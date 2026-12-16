import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { matchesSearch } from '../domain/collections';

export type SearchOption = { value: string; label: string; detail?: string };

type Props = {
  label: string;
  placeholder: string;
  value: string;
  options: SearchOption[];
  onChange: (value: string) => void;
};

/** Select with a search field. Follows the ARIA combobox pattern: arrows move, Enter picks, Escape closes. */
export function SearchSelect({ label, placeholder, value, options, onChange }: Props) {
  const listId = useId();
  const list = useRef<HTMLUListElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const selected = options.find((option) => option.value === value);
  const matches = options.filter((option) => matchesSearch([option.label, option.detail ?? ''], search));
  const getOptionId = (index: number) => `${listId}-${index}`;

  useEffect(() => {
    if (isOpen) list.current?.children[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [isOpen, activeIndex]);

  function open() {
    if (isOpen) return;
    setSearch('');
    setActiveIndex(Math.max(0, options.findIndex((option) => option.value === value)));
    setIsOpen(true);
  }

  function pick(option?: SearchOption) {
    if (option) onChange(option.value);
    setIsOpen(false);
  }

  function handleKey(event: KeyboardEvent) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) return open();
      const offset = event.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex(Math.max(0, Math.min(matches.length - 1, activeIndex + offset)));
    }
    if (event.key === 'Enter' && isOpen) {
      event.preventDefault();
      pick(matches[activeIndex]);
    }
    if (event.key === 'Escape' && isOpen) {
      event.preventDefault();
      setIsOpen(false);
    }
  }

  return (
    <div className="combobox">
      <input
        className="field"
        role="combobox"
        aria-label={label}
        aria-expanded={isOpen}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={isOpen && matches.length ? getOptionId(activeIndex) : undefined}
        autoComplete="off"
        placeholder={selected?.label ?? placeholder}
        value={isOpen ? search : (selected?.label ?? '')}
        onFocus={open}
        onClick={open}
        onBlur={() => setIsOpen(false)}
        onKeyDown={handleKey}
        onChange={(event) => {
          setIsOpen(true);
          setSearch(event.target.value);
          setActiveIndex(0);
        }}
      />
      {isOpen && (
        <ul ref={list} id={listId} role="listbox" aria-label={label} className="combobox__list">
          {matches.map((option, index) => (
            // The mouse press would blur the field and close the list before the click.
            <li
              key={option.value}
              id={getOptionId(index)}
              role="option"
              aria-selected={option.value === value}
              className={index === activeIndex ? 'active' : ''}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => pick(option)}
            >
              {option.label}
              {option.detail && <span className="muted">{option.detail}</span>}
            </li>
          ))}
          {!matches.length && <li className="empty">Nada encontrado</li>}
        </ul>
      )}
    </div>
  );
}
