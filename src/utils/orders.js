// The status saved in the database and the text shown to the user
export const STATUSES = ["received", "preparing", "on_the_way", "delivered", "cancelled"];

export function statusLabel(status, method) {
  if (status === "received") return "Order received";
  if (status === "preparing") return "Preparing";
  if (status === "on_the_way") return method === "delivery" ? "On the way" : "Ready for pick-up";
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
