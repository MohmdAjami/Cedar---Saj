// The helpers of the counter screen (New order)

// Lebanese pounds for one dollar. Change it here when the rate changes.
export const LBP_RATE = 89500;

// What a customer often asks, besides leaving an ingredient out
const FOOD_REQUESTS = ["Well done", "Not spicy", "Extra spicy", "Less salt", "Sauce on the side", "Packed separately"];
const DRINK_REQUESTS = ["Not cold", "Less sugar", "Extra sugar", "Extra ice"];

export function requestsFor(category) {
  if (category === "Soft Drinks") return ["Not cold"];
  if (category === "Drinks") return DRINK_REQUESTS;
  if (category === "Desserts" || category === "Extras") return ["Packed separately"];
  return FOOD_REQUESTS;
}

export const EMPTY_ORDER = {
  method: "counter", name: "", phone: "", address: "", wantedAt: "", notes: "", discount: 0, lines: [],
};

export const cents = (value) => Math.round(value * 100) / 100;

export function linePrice(line) {
  return cents(line.price + line.extras.reduce((sum, extra) => sum + extra.price, 0));
}

export function isChanged(line) {
  return line.without.length > 0 || line.extras.length > 0 || line.requests.length > 0 || line.note.trim() !== "";
}

// The same calculation as in server.js. The server has the last word.
export function totalsOf(order, deliveryFee) {
  const subtotal = cents(order.lines.reduce((sum, line) => sum + linePrice(line) * line.qty, 0));
  const discount = cents((subtotal * order.discount) / 100);
  const delivery = order.method === "delivery" ? deliveryFee : 0;
  return {
    count: order.lines.reduce((sum, line) => sum + line.qty, 0),
    subtotal, discount, delivery, total: cents(subtotal - discount + delivery),
  };
}

export function formatLbp(dollars) {
  return Math.round(dollars * LBP_RATE).toLocaleString("en-US") + " L.L.";
}

// The notes a customer is likely to hand over: the exact total, then the next round amounts
export function cashChoices(total) {
  const next = [5, 10, 20, 50, 100].map((note) => Math.ceil(total / note) * note);
  return [...new Set([total, ...next])].slice(0, 5);
}
