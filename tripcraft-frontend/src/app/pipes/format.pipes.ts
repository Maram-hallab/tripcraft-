import { Pipe, PipeTransform } from '@angular/core';

const priceFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

/** 1350 → "1 350 DT" */
@Pipe({ name: 'dt' })
export class DtPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return `${priceFormat.format(value ?? 0)} DT`;
  }
}

const dateFormats = {
  short: new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }),
  long: new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }),
  weekday: new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }),
};

/** "2026-12-20" → "20 décembre 2026" (format long), "20 déc." (short)… */
@Pipe({ name: 'frDate' })
export class FrDatePipe implements PipeTransform {
  transform(
    value: string | Date | null | undefined,
    format: keyof typeof dateFormats = 'long',
  ): string {
    if (!value) {
      return '';
    }
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? '' : dateFormats[format].format(date);
  }
}
