import type { Unit } from '../db/types';

const KG_PER_LB = 0.45359237;

export function parseDecimal(text: string): number | null {
  const trimmed = text.trim();
  if (!/^(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(trimmed)) return null;
  const number = Number(trimmed.replace(',', '.'));
  return Number.isFinite(number) ? number : null;
}

export function toKg(weight: number, unit: Unit): number {
  return unit === 'kg' ? weight : weight * KG_PER_LB;
}

export function fromKg(weight: number, unit: Unit): number {
  return unit === 'kg' ? weight : weight / KG_PER_LB;
}

export function inputWeight(weightKg: number, unit: Unit): string {
  return String(Number(fromKg(weightKg, unit).toFixed(2)));
}

export function setWeightLabel(weightKg: number | undefined, unit: Unit, bodyweight: boolean): string {
  if (bodyweight && !weightKg) return 'Bodyweight';
  return `${bodyweight ? '+ ' : ''}${inputWeight(weightKg ?? 0, unit)} ${unit}`;
}
