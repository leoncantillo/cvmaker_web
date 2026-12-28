import { useState, type ReactElement } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import PeriodFields from '../src/components/PeriodFields';
import { formatPeriod, type DatePeriod } from '../src/config/dates';

afterEach(cleanup);

function Harness({ initial }: { initial: DatePeriod }): ReactElement {
  const [value, setValue] = useState(initial);
  return (
    <>
      <PeriodFields
        value={value}
        currentLabel="Trabajo aquí actualmente"
        onChange={(changes) => setValue({ ...value, ...changes })}
      />
      <output>{JSON.stringify(value)}</output>
    </>
  );
}

const stored = (): DatePeriod => JSON.parse(screen.getByRole('status').textContent ?? '') as DatePeriod;
const pick = (label: string, value: string): void => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
};

describe('formatPeriod', () => {
  it('formats complete, year-only, ongoing and partial periods', () => {
    expect(formatPeriod({ startDate: '2023-01', endDate: '2023-12' })).toBe('Ene 2023 - Dic 2023');
    expect(formatPeriod({ startDate: '2016', endDate: '2020' })).toBe('2016 - 2020');
    expect(formatPeriod({ startDate: '2024-02', current: true })).toBe('Feb 2024 - Actual');
    expect(formatPeriod({ startDate: '2024-02' })).toBe('Feb 2024');
    expect(formatPeriod({})).toBe('');
  });

  it('never prints free text', () => {
    expect(formatPeriod({ startDate: 'Medellín', endDate: '2023-13' })).toBe('');
  });
});

describe('PeriodFields', () => {
  it('stores the year and month and offers no text input', () => {
    render(<Harness initial={{}} />);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Fecha de inicio: mes')).toBeDisabled();

    pick('Fecha de inicio: año', '2021');
    expect(stored().startDate).toBe('2021');
    pick('Fecha de inicio: mes', '03');
    expect(stored().startDate).toBe('2021-03');
    pick('Fecha de inicio: año', '');
    expect(stored().startDate).toBe('');
  });

  it('clears and disables the end date while ongoing', () => {
    render(<Harness initial={{ startDate: '2021-03', endDate: '2022-04' }} />);
    fireEvent.click(screen.getByLabelText('Trabajo aquí actualmente'));
    expect(stored()).toEqual({ startDate: '2021-03', endDate: null, current: true });
    expect(screen.getByLabelText('Fecha de fin: año')).toBeDisabled();
  });
});
