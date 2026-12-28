import { useContext, useEffect, useRef, useState } from "react";
import axios from "axios";
import { AuthContext } from "../../context/AuthContext";
import { DELIVERY_FEE } from "../../context/CartContext";
import { API, errorMessage, withToken } from "../../utils/api";
import { itemsText } from "../../utils/orders";
import { EMPTY_ORDER, isChanged, totalsOf } from "../../utils/pos";
import { formatPrice, load, save } from "../../utils/storage";
import PosChanges from "./PosChanges";
import PosDone from "./PosDone";
import PosKeys from "./PosKeys";
import PosPay from "./PosPay";
import PosTicket from "./PosTicket";
import "../../styles/Pos.css";

const DRAFT = "cedar-pos-draft";
const HELD = "cedar-pos-held";

// The counter: the cashier or the admin takes an order from a walk-in customer or a phone call.
// The left side shows one of four things: the keys, the changes of a dish, the payment, the result.
function Pos() {
  const { user } = useContext(AuthContext);
  const [dishes, setDishes] = useState([]);
  const [order, setOrder] = useState(() => load(DRAFT, EMPTY_ORDER)); // a page refresh loses nothing
  const [held, setHeld] = useState(() => load(HELD, [])); // orders waiting for their customer
  const [view, setView] = useState("keys");
  const [openKey, setOpenKey] = useState(null); // the line being changed
  const [done, setDone] = useState(null); // the order saved by the server
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [showTicket, setShowTicket] = useState(false); // phones show the keys or the ticket
  const nextKey = useRef(Date.now());

  useEffect(() => save(DRAFT, order), [order]);
  useEffect(() => save(HELD, held), [held]);

  const fetchMenu = async () => {
    try {
      const res = await axios.get(`${API}/menu`);
      setDishes(res.data);
    } catch (err) {
      setError(errorMessage(err, "Failed to load the menu. Check the connection, then open this page again."));
    }
  };

  useEffect(() => {
    fetchMenu();
  }, []);

  const totals = totalsOf(order, DELIVERY_FEE);
  const openLine = order.lines.find((line) => line.key === openKey);
  const qtyOf = (id) => order.lines.filter((l) => l.id === id).reduce((sum, l) => sum + l.qty, 0);
  const canAdd = (dish) => dish.stock === null || qtyOf(dish.id) < dish.stock;

  // "fields" can also be a function that receives the newest order
  const change = (fields) => {
    setError("");
    setOrder((current) => ({ ...current, ...(typeof fields === "function" ? fields(current) : fields) }));
  };
  const newKey = () => (nextKey.current += 1);

  const addDish = (dish) => {
    if (!canAdd(dish)) return;
    setError("");
    // The same dish without changes goes on the same line
    const same = order.lines.find((line) => line.id === dish.id && !isChanged(line));
    if (same) {
      change({ lines: order.lines.map((l) => (l === same ? { ...l, qty: l.qty + 1 } : l)) });
      return;
    }
    const line = {
      key: newKey(), id: dish.id, name: dish.name, category: dish.category, price: dish.price, qty: 1,
      without: [], extras: [], requests: [], note: "",
    };
    change({ lines: [...order.lines, line] });
  };

  const changeLine = (key, fields) => {
    change({ lines: order.lines.map((l) => (l.key === key ? { ...l, ...fields } : l)).filter((l) => l.qty > 0) });
  };

  const changeQty = (line, amount) => {
    const dish = dishes.find((d) => d.id === line.id);
    if (amount > 0 && dish && !canAdd(dish)) return;
    changeLine(line.key, { qty: line.qty + amount });
    if (line.qty + amount <= 0 && line.key === openKey) setView("keys");
  };

  // "Three taouk, but one without garlic": take one out of the line and change only that one
  const splitLine = (line) => {
    const one = { ...line, key: newKey(), qty: 1 };
    const lines = order.lines.flatMap((l) => (l.key === line.key ? [{ ...l, qty: l.qty - 1 }, one] : [l]));
    change({ lines });
    setOpenKey(one.key);
  };

  const openChanges = (key) => {
    setOpenKey(key);
    setView("changes");
    setShowTicket(false);
  };

  const holdOrder = () => {
    setHeld([...held, { ...order, heldAt: newKey() }]);
    setOrder(EMPTY_ORDER);
    setView("keys");
  };

  const resumeOrder = (chosen) => {
    const others = held.filter((o) => o !== chosen);
    // The order on the screen takes its place, so nothing is lost
    setHeld(order.lines.length > 0 ? [...others, { ...order, heldAt: newKey() }] : others);
    setOrder(chosen);
    setView("keys");
  };

  const startNew = () => {
    setOrder(EMPTY_ORDER);
    setDone(null);
    setError("");
    setView("keys");
    setShowTicket(false);
  };

  const goToPay = () => {
    const digits = order.phone.replace(/[^0-9]/g, "");
    if (order.method !== "counter" && (!order.name.trim() || digits.length < 8)) {
      setError("Enter the name and the phone number of the customer.");
      return;
    }
    if (order.method === "delivery" && order.address.trim().length < 5) {
      setError("Enter the delivery address.");
      return;
    }
    setError("");
    setView("pay");
    setShowTicket(false);
  };

  const sendOrder = async (payment) => {
    setError("");
    setSending(true);
    const items = order.lines.map((line) => ({
      id: line.id, qty: line.qty, without: line.without, extras: line.extras.map((extra) => extra.id),
      note: [...line.requests, line.note.trim()].filter((word) => word).join(". "),
    }));
    try {
      const res = await axios.post(`${API}/counter-orders`, { ...order, lines: undefined, items, ...payment }, withToken(user));
      setDone(res.data[0]);
      setOrder(EMPTY_ORDER);
      setView("done");
      fetchMenu(); // the stock of the drinks changed
    } catch (err) {
      setError(errorMessage(err, "The order was not sent. Check the connection, then try again."));
    }
    setSending(false);
  };

  return (
    <div className={showTicket ? "pos show-ticket" : "pos"}>
      <div className="pos-main">
        {view === "keys" && <PosKeys dishes={dishes} qtyOf={qtyOf} canAdd={canAdd} onAdd={addDish} />}
        {view === "changes" && openLine && (
          <PosChanges
            line={openLine}
            dish={dishes.find((d) => d.id === openLine.id)}
            extras={dishes.filter((d) => d.category === "Extras")}
            onChange={(fields) => changeLine(openLine.key, fields)}
            onSplit={() => splitLine(openLine)}
            onClose={() => setView("keys")}
          />
        )}
        {view === "pay" && (
          <PosPay order={order} totals={totals} sending={sending} error={error} onBack={() => { setError(""); setView("keys"); }} onSend={sendOrder} />
        )}
        {view === "done" && done && <PosDone order={done} onNew={startNew} />}
      </div>

      <PosTicket
        order={order}
        totals={totals}
        held={held}
        error={view === "pay" ? "" : error}
        locked={view === "pay" || view === "done"}
        openKey={view === "changes" ? openKey : null}
        onChange={change}
        onQty={changeQty}
        onOpen={openChanges}
        onHold={holdOrder}
        onResume={resumeOrder}
        onClear={startNew}
        onPay={goToPay}
      />

      {view !== "done" && (
        <button className="pos-switch" onClick={() => setShowTicket(!showTicket)}>
          {showTicket ? "Back to the menu" : `See the order: ${itemsText(totals.count)}, ${formatPrice(totals.total)}`}
        </button>
      )}
    </div>
  );
}

export default Pos;
