export const CATEGORY_PREFERENCES_KEY = "pricely_preferred_categories";

export function normalizePreferred(value, categories) {
  if (!Array.isArray(value)) return [];
  const allowed = new Set(categories.filter(([id]) => id !== "Tutte").map(([id]) => id));
  return [...new Set(value.filter(id => allowed.has(id)))];
}

export function prioritizeCategories(categories, preferred) {
  const valid = normalizePreferred(preferred, categories);
  const byId = new Map(categories);
  const selected = new Set(valid);
  return [
    ...categories.filter(([id]) => id === "Tutte"),
    ...valid.map(id => [id, byId.get(id)]),
    ...categories.filter(([id]) => id !== "Tutte" && !selected.has(id))
  ];
}

export function readPreferredCategories(categories, storage) {
  try {
    return normalizePreferred(JSON.parse((storage ?? globalThis.localStorage).getItem(CATEGORY_PREFERENCES_KEY) || "[]"), categories);
  } catch {
    return [];
  }
}

export function writePreferredCategories(value, categories, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(CATEGORY_PREFERENCES_KEY, JSON.stringify(normalizePreferred(value, categories)));
    return true;
  } catch {
    return false;
  }
}
