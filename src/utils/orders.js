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

// 7 -> "CS-0007"
export function orderNumber(id) {
  return "CS-" + String(id).padStart(4, "0");
}

export function isFinished(order) {
  return order.status === "delivered" || order.status === "cancelled";
}
