/** Dates are stored as `YYYY-MM`, or `YYYY` when the month is unknown. */
const PARTIAL_DATE = /^(\d{4})(?:-(0[1-9]|1[0-2]))?$/;

export const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

export interface DatePeriod {
  startDate?: string;
  endDate?: string | null;
  current?: boolean;
}

export function splitDate(value: string | null | undefined): { year: string; month: string } {
  const match = PARTIAL_DATE.exec(value ?? '');
  return { year: match?.[1] ?? '', month: match?.[2] ?? '' };
}

/** `2023-01` -> `Ene 2023`, `2023` -> `2023`, anything else -> ``. */
export function formatDate(value: string | null | undefined): string {
  const { year, month } = splitDate(value);
  const name = month ? MONTH_NAMES[Number(month) - 1]?.slice(0, 3) : undefined;
  return name ? `${name} ${year}` : year;
}

export function formatPeriod({ startDate, endDate, current }: DatePeriod): string {
  return [formatDate(startDate), current ? 'Actual' : formatDate(endDate)]
    .filter(Boolean)
    .join(' - ');
}
