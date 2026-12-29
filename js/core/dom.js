export const $ = id => document.getElementById(id);

export function fmt(grams) {
  return Number(grams.toFixed(1)) + ' g';
}

export function el(tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}
