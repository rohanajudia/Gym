import type { AppState, BodyEntry, Site, Unit } from '../types';
import { fromIso } from './dates';
import { show, toKg } from './log';

export const SITES: [id: Site, name: string, how: string][] = [
  ['waist', 'Waist', 'Level with your navel, after breathing out'],
  ['chest', 'Chest', 'Around the fullest part, arms down'],
  ['hips', 'Hips', 'Around the widest part'],
  ['arm', 'Upper arm', 'Flexed, at the thickest part'],
  ['thigh', 'Thigh', 'Halfway between hip and knee'],
  ['calf', 'Calf', 'At the thickest part, standing'],
  ['neck', 'Neck', 'Just below the Adam’s apple'],
];
export const SITE_IDS = SITES.map((s) => s[0]);

export interface Point { d: string; v: number }
const CM = 2.54;
export const lengthUnit = (unit: Unit) => (unit === 'lb' ? 'in' : 'cm');
export const showLength = (cm: number, unit: Unit) => String(Math.round((unit === 'lb' ? cm / CM : cm) * 10) / 10);
export const toCm = (v: number, unit: Unit) => (unit === 'lb' ? v * CM : v);
export const inUnit = (kg: number, unit: Unit) => Number(show(kg, unit));

export const entries = (s: AppState): BodyEntry[] => Object.values(s.b).filter((e) => !e.del && (e.w != null || Object.keys(e.m).length)).sort((a, b) => (a.d < b.d ? -1 : 1));
export const weights = (s: AppState): Point[] => entries(s).flatMap((e) => (e.w == null ? [] : [{ d: e.d, v: e.w }]));
export const sizes = (s: AppState, site: Site): Point[] => entries(s).flatMap((e) => (e.m[site] == null ? [] : [{ d: e.d, v: e.m[site]! }]));

const days = (a: string, b: string) => Math.round((fromIso(b).getTime() - fromIso(a).getTime()) / 864e5);
/** The average of each week up to a point. Weight swings daily with food and water, and this shows the real direction. */
export const smooth = (points: Point[]): Point[] => points.map((p) => { const near = points.filter((q) => days(q.d, p.d) >= 0 && days(q.d, p.d) < 7); return { d: p.d, v: near.reduce((n, q) => n + q.v, 0) / near.length }; });
/** Change over about the last four weeks, from smoothed values. Null until there is at least a week to compare. */
export function change(points: Point[], window = 28): { by: number; days: number } | null {
  if (points.length < 2) return null;
  const line = smooth(points), last = line[line.length - 1], from = line.find((p) => days(p.d, last.d) <= window)!;
  const span = days(from.d, last.d);
  return span < 7 ? null : { by: last.v - from.v, days: span };
}
export const isWeight = (v: number | null, unit: Unit) => v == null || (v >= 20 && v <= 400 && Number.isFinite(toKg(String(v), unit)));
