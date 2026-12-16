import { Pencil, Search } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Route } from '../domain/types';

// Small visual pieces with no state and no business rules.

const ColorSquare = ({ color }: { color: string }) => (
  <span className="color-square" style={{ background: color }} />
);

export const RouteTag = ({ route }: { route: Route }) => (
  <span className="inline-group">
    <ColorSquare color={route.color} />
    <strong>{route.id}</strong>
    <span className="muted">{route.region}</span>
  </span>
);

export const StatusTag = ({ color, children }: { color: string; children: ReactNode }) => (
  <span className="inline-group">
    <ColorSquare color={color} />
    {children}
  </span>
);

type MetricProps = { label: string; value: ReactNode; unit?: string; detail?: string };

export const Metric = ({ label, value, unit, detail }: MetricProps) => (
  <div className="metric">
    <span className="muted">{label}</span>
    <span className="metric__value">
      {value} {unit && <small>{unit}</small>}
    </span>
    {detail && <span className="muted">{detail}</span>}
  </div>
);

type PageHeaderProps = { title: string; subtitle?: string; children?: ReactNode };

export const PageHeader = ({ title, subtitle, children }: PageHeaderProps) => (
  <header className="page-header">
    <h1>{title}</h1>
    <span className="muted">{subtitle}</span>
    <div className="push-right">{children}</div>
  </header>
);

export const EditButton = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" className="edit-button" aria-label={label} title="Editar" onClick={onClick}>
    <Pencil size={14} />
  </button>
);

type SelectOption = { value: string; label: string; disabled?: boolean };

type SelectProps = {
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
};

export const Select = ({ label, value, options, onChange, disabled }: SelectProps) => (
  <select
    className="field"
    aria-label={label}
    value={value}
    disabled={disabled}
    onChange={(event) => onChange(event.target.value)}
  >
    {options.map((option) => (
      <option key={option.value} value={option.value} disabled={option.disabled}>
        {option.label}
      </option>
    ))}
  </select>
);

export const toOptions = (values: string[]): SelectOption[] =>
  values.map((value) => ({ value, label: value }));

type SearchFieldProps = { label: string; placeholder: string; value: string; onChange: (value: string) => void };

export const SearchField = ({ label, placeholder, value, onChange }: SearchFieldProps) => (
  <label className="field search">
    <Search size={15} />
    <input
      type="search"
      aria-label={label}
      placeholder={placeholder}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  </label>
);
