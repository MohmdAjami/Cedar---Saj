export const KEYS = {
  cart: "cedar-cart",
  favourites: "cedar-favourites",
  user: "cedar-user",
  theme: "cedar-theme",
};

export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    const json = JSON.stringify(value);
    localStorage.setItem(key, json);
  } catch {
  }
}

export function formatPrice(value) {
  return "$" + Number(value).toFixed(2);
}
