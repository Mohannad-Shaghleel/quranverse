export const arNumber = (value: number) => new Intl.NumberFormat('ar-EG', { useGrouping: false }).format(value);
export function normalizeSearch(value: string) {
  return value.normalize('NFD').replace(/[\u064B-\u065F\u0670]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').trim().toLowerCase();
}
