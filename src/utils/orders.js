// The steps of an order, in the same order as in server.js
export function stepsOf(method) {
  return method === "delivery"
    ? ["received", "preparing", "ready", "on_the_way", "delivered"]
    : ["received", "preparing", "ready", "delivered"];
}

// The status saved in the database and the text shown to the user
export function statusLabel(status, method) {
  if (status === "received") return "Order received";
  if (status === "preparing") return "Preparing";
  if (status === "ready") return method === "delivery" ? "Ready" : "Ready for pick-up";
  if (status === "on_the_way") return "On the way";
  if (status === "delivered") return method === "delivery" ? "Delivered" : "Picked up";
  return "Cancelled";
}

// How the customer gets the food
export function methodLabel(method) {
  if (method === "delivery") return "Delivery";
  return method === "counter" ? "Walk-in" : "Pick-up";
}

export function paymentLabel(payment) {
  if (payment === "whish") return "Whish";
  return payment === "cash" ? "Cash" : "Card";
}

// 7 -> "CS-0007"
export function orderNumber(id) {
  return "CS-" + String(id).padStart(4, "0");
}

export function isFinished(order) {
  return order.status === "delivered" || order.status === "cancelled";
}

export function itemsText(count) {
  return count === 1 ? "1 item" : `${count} items`;
}

export function countItems(order) {
  return order.items.reduce((sum, item) => sum + item.qty, 0);
}

// "2× Fattoush, 1× Pepsi": the order in one line
export function itemsLine(order) {
  return order.items.map((item) => `${item.qty}× ${item.name}${item.notes ? ` (${item.notes})` : ""}`).join(", ");
}

// The team can cancel an order until it leaves the restaurant
export function canCancel(order) {
  return ["received", "preparing", "ready"].includes(order.status);
}
