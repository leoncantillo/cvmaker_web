import type { ReactElement } from 'react';
import { MONTH_NAMES, splitDate, type DatePeriod } from '../config/dates';
import '../styles/PeriodFields.scss';

const FIRST_YEAR = 1950;
/** Leaves room for the expected end of ongoing studies. */
const YEARS_AHEAD = 8;

interface MonthYearSelectProps {
  label: string;
  value: string | null | undefined;
  disabled?: boolean;
  onChange: (value: string) => void;
}

function MonthYearSelect({ label, value, disabled = false, onChange }: MonthYearSelectProps): ReactElement {
  const { year, month } = splitDate(value);
  const lastYear = new Date().getFullYear() + YEARS_AHEAD;
  const years = Array.from({ length: lastYear - FIRST_YEAR + 1 }, (_, i) => String(lastYear - i));
  if (year && !years.includes(year)) years.push(year);

  const update = (nextYear: string, nextMonth: string): void => {
    onChange(nextYear && nextMonth ? `${nextYear}-${nextMonth}` : nextYear);
  };

  return (
    <div className="form-group period-date" role="group" aria-label={label}>
      <span className="period-label">{label}</span>
      <div className="period-selects">
        <select
          aria-label={`${label}: año`}
          value={year}
          disabled={disabled}
          onChange={(e) => update(e.target.value, month)}
        >
          <option value="">Año</option>
          {years.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
        <select
          aria-label={`${label}: mes`}
          value={month}
          disabled={disabled || !year}
          onChange={(e) => update(year, e.target.value)}
        >
          <option value="">Mes</option>
          {MONTH_NAMES.map((name, i) => (
            <option key={name} value={String(i + 1).padStart(2, '0')}>{name}</option>
          ))}
        </select>
      </div>
    </div>
  );
}

interface PeriodFieldsProps {
  value: DatePeriod;
  currentLabel: string;
  onChange: (changes: DatePeriod) => void;
}

export default function PeriodFields({ value, currentLabel, onChange }: PeriodFieldsProps): ReactElement {
  const current = value.current === true;

  return (
    <div className="period-fields">
      <div className="form-row">
        <MonthYearSelect
          label="Fecha de inicio"
          value={value.startDate}
          onChange={(startDate) => onChange({ startDate })}
        />
        <MonthYearSelect
          label="Fecha de fin"
          value={current ? null : value.endDate}
          disabled={current}
          onChange={(endDate) => onChange({ endDate: endDate || null })}
        />
      </div>
      <label className="period-current">
        <input
          type="checkbox"
          checked={current}
          onChange={(e) =>
            onChange(e.target.checked ? { current: true, endDate: null } : { current: false })
          }
        />
        <span>{currentLabel}</span>
      </label>
    </div>
  );
}
