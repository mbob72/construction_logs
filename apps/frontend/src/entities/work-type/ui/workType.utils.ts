import { WorkType } from '../model/types';

export function normalize(value: string): string {
  return value.trim().toLowerCase();
}

export function hasExactMatch(items: WorkType[], search: string): boolean {
  if (!search.trim()) return false;
  const norm = normalize(search);
  return items.some((item) => normalize(item.name) === norm);
}
