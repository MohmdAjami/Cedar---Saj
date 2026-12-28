// The sections of the menu, in the order the customer sees them
export const CATEGORIES = [
  "Mezze", "Salads", "Bakery", "Grills", "Main Dishes", "Desserts", "Drinks", "Soft Drinks",
];

// The admin can also add extras: "French Fries" next to a dish, sold only at the counter
export const ADMIN_CATEGORIES = [...CATEGORIES, "Extras"];

// Sorts category names: the known ones first, then any other
export function sortCategories(names) {
  const position = (name) => (CATEGORIES.includes(name) ? CATEGORIES.indexOf(name) : CATEGORIES.length);
  return [...names].sort((a, b) => position(a) - position(b));
}
