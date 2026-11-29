/**
 * Reuse a pure result while the project snapshot is the same.
 *
 * The UI recomputes readiness and water balances on every render, from several components, for the
 * same project. Caching by object identity alone would be wrong if a caller mutated the object in
 * place, so each entry also stores the snapshot's JSON and is only reused when it still matches.
 * Serialising is far cheaper than the computations it saves (schema validation, ledgers).
 */
type Entry = { json: string; value: unknown };
const MAX_KEYS = 24;

export function snapshotMemo<T>(cache: WeakMap<object, Map<string, Entry>>, project: object, key: string, compute: () => T): T {
  const json = JSON.stringify(project);
  let entries = cache.get(project);
  const hit = entries?.get(key);
  if (hit && hit.json === json) return hit.value as T;
  const value = compute();
  if (!entries) { entries = new Map(); cache.set(project, entries); }
  if (entries.size >= MAX_KEYS) entries.delete(entries.keys().next().value!);
  entries.set(key, { json, value });
  return value;
}
