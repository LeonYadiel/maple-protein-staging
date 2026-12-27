/* PRESET COPYING */

export function copyPreset({ name, items }) {
  return {
    name,
    items: items.map(item => ({ ...item }))
  };
}


/* PRESET PREPARATION */

export function preparePreset(list, name, items) {
  name = name.trim();

  if (!name || !items.length) return null;

  const index = list.findIndex(
    p => p.name.trim().toLowerCase() === name.toLowerCase()
  );

  const next = list.slice();

  next[index < 0 ? list.length : index] = copyPreset({
    name,
    items
  });

  return {
    next,
    existing: list[index]
  };
}


/* PRESET REMOVAL */

export function removePreset(list, index) {
  return list.filter((_, i) => i !== index);
}
