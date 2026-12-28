import express from "express";
import cors from "cors";
import db from "./config.js";
import path from "path";
import multer from "multer";
import fs from "fs";
import { fileURLToPath } from "url";

const app = express();
app.use(cors()); // allow requests from the React app
app.use(express.json()); // to parse JSON bodies

const DELIVERY_FEE = 2;

// An order moves one step at a time and never goes back
const DELIVERY_STEPS = ["received", "preparing", "ready", "on_the_way", "delivered"];
const PICKUP_STEPS = ["received", "preparing", "ready", "delivered"];

// ---------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------

// Always work with clean text, whatever the user sends
const text = (value) => String(value || "").trim();

// "Tomato, Onion" -> ["Tomato", "Onion"]
const splitList = (value) => text(value).split(",").map((word) => word.trim()).filter((word) => word);

const isEmail = (value) => /^\S+@\S+\.\S+$/.test(value);

// Write the real error in the terminal and send a simple message to React
function databaseError(res, err) {
  console.log(err);
  return res.status(500).json({ error: "Database error. Please try again." });
}

// ---------------------------------------------------------------
// Images (Multer)
// ---------------------------------------------------------------

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const imagesDir = path.join(__dirname, "images");
fs.mkdirSync(imagesDir, { recursive: true }); // create the folder if it doesn't exist

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, imagesDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, "img-" + Date.now() + ext);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
  fileFilter: (req, file, cb) => cb(null, file.mimetype.startsWith("image/")),
});

// Two kinds of images are stored in the Image column:
//   "images/hummus.jpg"  -> a photo from the React project, sent as it is
//   "img-1765901.png"    -> uploaded by the admin, sent as base64
function readImage(fileName) {
  if (!fileName) return null;
  if (fileName.startsWith("images/")) return fileName;

  const filePath = path.join(imagesDir, path.basename(fileName));
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) return null;

  let type = path.extname(fileName).slice(1).toLowerCase();
  if (type === "jpg") type = "jpeg";
  if (type === "svg") type = "svg+xml";
  return `data:image/${type};base64,` + fs.readFileSync(filePath).toString("base64");
}

// Delete an uploaded image (the photos of the React project are never deleted)
function deleteImage(fileName) {
  if (!fileName || !fileName.startsWith("img-")) return;
  fs.unlink(path.join(imagesDir, path.basename(fileName)), (err) => {
    if (err && err.code !== "ENOENT") console.log(err);
  });
}

// ---------------------------------------------------------------
// Access control: these functions run before the protected routes,
// the same way upload.single("image") runs before a route.
// ---------------------------------------------------------------

// The user must be logged in
const checkLogin = (req, res, next) => {
  const token = text(req.headers.authorization);
  if (!token) return res.status(401).json({ error: "Please log in first." });

  const q = "SELECT id, name, email, phone, role FROM users WHERE token = ?";
  db.query(q, [token], (err, data) => {
    if (err) return databaseError(res, err);
    if (data.length === 0) {
      return res.status(401).json({ error: "Your session has ended. Please log in again." });
    }
    req.user = data[0]; // the next functions know who is asking
    next();
  });
};

// The user must work in the restaurant (used after checkLogin)
const checkStaff = (req, res, next) => {
  if (req.user.role !== "cashier" && req.user.role !== "admin") {
    return res.status(403).json({ error: "Only the restaurant team can do this." });
  }
  next();
};

// The user must be a cashier (used after checkLogin)
const checkCashier = (req, res, next) => {
  if (req.user.role !== "cashier") {
    return res.status(403).json({ error: "Only cashiers can do this." });
  }
  next();
};

// The user must be an admin (used after checkLogin)
const checkAdmin = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Only admins can do this." });
  }
  next();
};

// ---------------------------------------------------------------
// Users: signup, login, logout, profile
// ---------------------------------------------------------------

// The password is never saved as plain text: MySQL saves its SHA2 hash.
// The email is added before hashing, so two users with the same password
// have different hashes.
app.post("/signup", (req, res) => {
  const name = text(req.body.name);
  const email = text(req.body.email).toLowerCase();
  const phone = text(req.body.phone);
  const password = String(req.body.password || "");

  if (!name || !email || !phone || !password) {
    return res.status(400).json({ error: "All fields are required." });
  }
  if (!isEmail(email)) return res.status(400).json({ error: "Please enter a valid email." });
  if (password.length < 8) {
    return res.status(400).json({ error: "The password must be at least 8 characters." });
  }

  // The role is not read from the request: every new user is a customer
  const q =
    "INSERT INTO users (name, email, phone, password, role) " +
    "VALUES (?, ?, ?, SHA2(CONCAT(?, ?), 256), 'customer')";
  db.query(q, [name, email, phone, email, password], (err, data) => {
    if (err && err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "This email already has an account." });
    }
    if (err) return databaseError(res, err);
    return res.status(201).json({ id: data.insertId });
  });
});

app.post("/login", (req, res) => {
  const email = text(req.body.email).toLowerCase();
  const password = String(req.body.password || "");
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  const q =
    "SELECT id FROM users WHERE email = ? AND password = SHA2(CONCAT(?, ?), 256)";
  db.query(q, [email, email, password], (err, data) => {
    if (err) return databaseError(res, err);
    if (data.length === 0) return res.status(401).json({ error: "Wrong email or password." });
    const id = data[0].id;

    // Create a new secret token. React sends it back with every request.
    const q2 =
      "UPDATE users SET token = SHA2(CONCAT(UUID(), RAND(), password), 256) WHERE id = ?";
    db.query(q2, [id], (err2) => {
      if (err2) return databaseError(res, err2);

      const q3 = "SELECT id, name, email, phone, role, token FROM users WHERE id = ?";
      db.query(q3, [id], (err3, rows) => {
        if (err3) return databaseError(res, err3);
        return res.json(rows[0]);
      });
    });
  });
});

app.post("/logout", checkLogin, (req, res) => {
  db.query("UPDATE users SET token = NULL WHERE id = ?", [req.user.id], (err) => {
    if (err) return databaseError(res, err);
    return res.json({ message: "Logged out" });
  });
});

app.get("/profile", checkLogin, (req, res) => {
  return res.json(req.user);
});

app.put("/profile", checkLogin, (req, res) => {
  const name = text(req.body.name);
  const phone = text(req.body.phone);
  if (!name || !phone) return res.status(400).json({ error: "All fields are required." });

  const q = "UPDATE users SET name = ?, phone = ? WHERE id = ?";
  db.query(q, [name, phone, req.user.id], (err) => {
    if (err) return databaseError(res, err);
    return res.json({ message: "Profile updated" });
  });
});

// Admin: list the users and change their role
app.get("/users", checkLogin, checkAdmin, (req, res) => {
  const q =
    "SELECT users.id, users.name, users.email, users.phone, users.role, " +
    "COUNT(orders.id) AS orderCount " +
    "FROM users LEFT JOIN orders ON orders.user_id = users.id " +
    "GROUP BY users.id, users.name, users.email, users.phone, users.role ORDER BY users.id";
  db.query(q, (err, data) => {
    if (err) return databaseError(res, err);
    return res.json(data);
  });
});

app.put("/users/:id/role", checkLogin, checkAdmin, (req, res) => {
  const { id } = req.params;
  const role = text(req.body.role);
  if (role !== "customer" && role !== "cashier" && role !== "admin") {
    return res.status(400).json({ error: "Unknown role." });
  }
  // So the restaurant never ends up without an admin
  if (Number(id) === req.user.id) {
    return res.status(400).json({ error: "You cannot change your own role." });
  }

  db.query("UPDATE users SET role = ? WHERE id = ?", [role, id], (err, result) => {
    if (err) return databaseError(res, err);
    if (result.affectedRows === 0) return res.status(404).json({ error: "User not found." });
    return res.json({ message: "Role updated" });
  });
});

// ---------------------------------------------------------------
// Menu: everybody can read, only admins can add, edit and delete
// ---------------------------------------------------------------

app.get("/menu", (req, res) => {
  const q =
    "SELECT menu_items.id, menu_items.name, arabic, menu_items.category, price, " +
    "menu_items.image, description, vegetarian, spicy, popular, rating, " +
    "prep_time AS prepTime, ingredients, stock_items.quantity AS stock " +
    "FROM menu_items LEFT JOIN stock_items ON stock_items.menu_item_id = menu_items.id " +
    "ORDER BY menu_items.id";
  db.query(q, (err, data) => {
    if (err) return databaseError(res, err);
    for (const d of data) {
      d.image = readImage(d.image);
      // MySQL sends DECIMAL as text and booleans as 0 or 1
      d.price = Number(d.price);
      d.rating = Number(d.rating);
      d.vegetarian = d.vegetarian === 1;
      d.spicy = d.spicy === 1;
      d.popular = d.popular === 1;
      // Only the drinks are counted. A dish cooked in the kitchen has no stock (null).
      d.stock = d.stock === null ? null : Number(d.stock);
    }
    return res.json(data);
  });
});

// Read the dish sent by the form (FormData sends everything as text)
function readDish(body) {
  return {
    name: text(body.name),
    arabic: text(body.arabic),
    category: text(body.category),
    price: Number(body.price),
    description: text(body.description),
    vegetarian: body.vegetarian === "true" ? 1 : 0,
    spicy: body.spicy === "true" ? 1 : 0,
    popular: body.popular === "true" ? 1 : 0,
    prepTime: Number(body.prepTime),
    ingredients: splitList(body.ingredients).join(","),
  };
}

// Returns an error message, or "" if the dish is correct
function validateDish(dish) {
  if (!dish.name || !dish.category || !dish.description) {
    return "Name, category and description are required.";
  }
  if (!(dish.price > 0 && dish.price < 10000)) return "Please enter a valid price.";
  if (!(dish.prepTime > 0 && dish.prepTime <= 240)) {
    return "The preparation time must be between 1 and 240 minutes.";
  }
  if (dish.ingredients.length > 255) return "The list of ingredients is too long.";
  return "";
}

app.post("/menu", checkLogin, checkAdmin, upload.single("image"), (req, res) => {
  const image = req.file ? req.file.filename : null;
  const dish = readDish(req.body);
  const problem = validateDish(dish);
  if (problem) {
    deleteImage(image); // the dish is refused, so don't keep its image
    return res.status(400).json({ error: problem });
  }

  const q =
    "INSERT INTO menu_items (name, arabic, category, price, image, description, " +
    "vegetarian, spicy, popular, prep_time, ingredients) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
  const values = [
    dish.name, dish.arabic, dish.category, dish.price, image, dish.description,
    dish.vegetarian, dish.spicy, dish.popular, dish.prepTime, dish.ingredients,
  ];
  db.query(q, values, (err, data) => {
    if (err) {
      deleteImage(image);
      return databaseError(res, err);
    }
    return res.status(201).json({ id: data.insertId });
  });
});

app.put("/menu/:id", checkLogin, checkAdmin, upload.single("image"), (req, res) => {
  const { id } = req.params;
  const newImage = req.file ? req.file.filename : null;
  const dish = readDish(req.body);
  const problem = validateDish(dish);
  if (problem) {
    deleteImage(newImage);
    return res.status(400).json({ error: problem });
  }

  // 1. Read the current image name
  db.query("SELECT image FROM menu_items WHERE id = ?", [id], (err, rows) => {
    if (err || rows.length === 0) {
      deleteImage(newImage);
      if (err) return databaseError(res, err);
      return res.status(404).json({ error: "Dish not found." });
    }
    const oldImage = rows[0].image;

    // 2. Update the dish and keep the old image if no new one was sent
    const q =
      "UPDATE menu_items SET name = ?, arabic = ?, category = ?, price = ?, image = ?, " +
      "description = ?, vegetarian = ?, spicy = ?, popular = ?, prep_time = ?, " +
      "ingredients = ? WHERE id = ?";
    const values = [
      dish.name, dish.arabic, dish.category, dish.price, newImage || oldImage,
      dish.description, dish.vegetarian, dish.spicy, dish.popular, dish.prepTime,
      dish.ingredients, id,
    ];
    db.query(q, values, (err2) => {
      if (err2) {
        deleteImage(newImage);
        return databaseError(res, err2);
      }
      // 3. The old image is not used anymore
      if (newImage) deleteImage(oldImage);
      return res.json({ message: "Dish updated" });
    });
  });
});

app.delete("/menu/:id", checkLogin, checkAdmin, (req, res) => {
  const { id } = req.params;

  // Read the image name before the row disappears
  db.query("SELECT image FROM menu_items WHERE id = ?", [id], (err, rows) => {
    if (err) return databaseError(res, err);
    if (rows.length === 0) return res.status(404).json({ error: "Dish not found." });

    db.query("DELETE FROM menu_items WHERE id = ?", [id], (err2) => {
      if (err2) return databaseError(res, err2);
      deleteImage(rows[0].image);
      return res.json({ message: "Dish deleted" });
    });
  });
});

// ---------------------------------------------------------------
// Orders
// ---------------------------------------------------------------

// Remember when a status started and who set it
function saveStep(orderId, userId, status) {
  const q = "INSERT INTO order_steps (order_id, user_id, status) VALUES (?, ?, ?)";
  db.query(q, [orderId, userId, status], (err) => {
    if (err) console.log(err);
  });
}

// Add the items and the steps to each order, then send the orders to React
function sendOrders(res, orders) {
  if (orders.length === 0) return res.json([]);

  const ids = orders.map((order) => order.id);
  const q = "SELECT id, order_id, name, price, qty, notes FROM order_items WHERE order_id IN (?)";
  db.query(q, [ids], (err, items) => {
    if (err) return databaseError(res, err);
    for (const item of items) item.price = Number(item.price);
    for (const order of orders) {
      order.deliveryFee = Number(order.deliveryFee);
      order.total = Number(order.total);
      order.discount = Number(order.discount);
      order.paid = order.paid === 1;
      order.cashReceived = order.cashReceived === null ? null : Number(order.cashReceived);
      order.items = items.filter((item) => item.order_id === order.id);
    }

    const q2 =
      "SELECT order_steps.order_id, order_steps.status, order_steps.created_at AS createdAt, " +
      "users.name AS doneBy FROM order_steps LEFT JOIN users ON users.id = order_steps.user_id " +
      "WHERE order_steps.order_id IN (?) ORDER BY order_steps.id";
    db.query(q2, [ids], (err2, steps) => {
      if (err2) return databaseError(res, err2);
      for (const order of orders) {
        order.steps = steps.filter((step) => step.order_id === order.id);
      }
      return res.json(orders);
    });
  });
}

// The bottles and cans of an order, counted by drink
const SOLD_DRINKS =
  "UPDATE stock_items INNER JOIN (SELECT menu_item_id, SUM(qty) AS qty FROM order_items " +
  "WHERE order_id = ? GROUP BY menu_item_id) AS sold ON sold.menu_item_id = stock_items.menu_item_id ";

// A cancelled order gives its drinks back to the stock
function returnDrinks(orderId) {
  const q = SOLD_DRINKS + "SET stock_items.quantity = stock_items.quantity + sold.qty";
  db.query(q, [orderId], (err) => {
    if (err) console.log(err);
  });
}

// The CHECK of stock_items refused a negative quantity (3819 in MySQL, 4025 in MariaDB)
const isStockTooLow = (err) => err.errno === 3819 || err.errno === 4025;

const SELECT_ORDERS =
  "SELECT orders.id, orders.name, orders.phone, orders.method, orders.address, " +
  "orders.payment, orders.paid, orders.cash_received AS cashReceived, " +
  "orders.payment_ref AS paymentRef, orders.wanted_at AS wantedAt, orders.notes, " +
  "orders.delivery_fee AS deliveryFee, orders.discount, orders.total, " +
  "orders.estimate, orders.status, orders.created_at AS createdAt, staff.name AS takenBy " +
  "FROM orders LEFT JOIN users AS staff ON staff.id = orders.taken_by ";

const PAYMENTS = ["cash", "whish", "card"];
const isPhone = (value) => /^[0-9+\s]{8,}$/.test(value);
const isQuantity = (item) => item && Number.isInteger(item.id) && Number.isInteger(item.qty) && item.qty >= 1 && item.qty <= 100;

// Money is rounded to cents, because 0.1 + 0.2 is not exactly 0.3 in JavaScript
const cents = (value) => Math.round(value * 100) / 100;

// Save an order, its items and its steps, and take its drinks from the stock.
// "order" uses the column names of the table. It is used by the website and the counter.
function insertOrder(req, res, order, lines, steps, done) {
  const q = `INSERT INTO orders (${Object.keys(order).join(", ")}) VALUES (?)`;
  db.query(q, [Object.values(order)], (err, result) => {
    if (err) return databaseError(res, err);
    const orderId = result.insertId;

    const q2 = "INSERT INTO order_items (order_id, menu_item_id, name, price, qty, notes) VALUES ?";
    const rows = lines.map((line) => [orderId, ...line]);
    db.query(q2, [rows], (err2) => {
      if (err2) {
        // Don't keep an order without items
        db.query("DELETE FROM orders WHERE id = ?", [orderId], () => {});
        return databaseError(res, err2);
      }

      // Take its drinks from the stock. If one is missing, MySQL changes nothing.
      const q3 = SOLD_DRINKS + "SET stock_items.quantity = stock_items.quantity - sold.qty";
      db.query(q3, [orderId], (err3) => {
        if (err3) {
          db.query("DELETE FROM orders WHERE id = ?", [orderId], () => {});
          if (isStockTooLow(err3)) {
            return res.status(409).json({ error: "Sorry, we don't have enough of a drink in this order." });
          }
          return databaseError(res, err3);
        }
        for (const step of steps) saveStep(orderId, req.user.id, step);
        return done(orderId);
      });
    });
  });
}

// Customer: only my orders
app.get("/my-orders", checkLogin, (req, res) => {
  const q = SELECT_ORDERS + "WHERE orders.user_id = ? ORDER BY orders.id DESC";
  db.query(q, [req.user.id], (err, orders) => {
    if (err) return databaseError(res, err);
    return sendOrders(res, orders);
  });
});

// Cashier and admin: all the orders
app.get("/orders", checkLogin, checkStaff, (req, res) => {
  db.query(SELECT_ORDERS + "ORDER BY orders.id DESC", (err, orders) => {
    if (err) return databaseError(res, err);
    return sendOrders(res, orders);
  });
});

app.post("/orders", checkLogin, (req, res) => {
  const name = text(req.body.name);
  const phone = text(req.body.phone);
  const method = text(req.body.method);
  const address = method === "delivery" ? text(req.body.address) : "";
  const payment = text(req.body.payment);
  const notes = text(req.body.notes);
  const items = req.body.items;

  if (!name || !isPhone(phone)) {
    return res.status(400).json({ error: "Please enter your name and a valid phone number." });
  }
  if (method !== "delivery" && method !== "pickup") {
    return res.status(400).json({ error: "Please choose delivery or pick-up." });
  }
  if (method === "delivery" && address.length < 5) {
    return res.status(400).json({ error: "Please enter your delivery address." });
  }
  if (!PAYMENTS.includes(payment)) {
    return res.status(400).json({ error: "Please choose a payment method." });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Your cart is empty." });
  }
  if (!items.every(isQuantity)) {
    return res.status(400).json({ error: "Each dish needs a quantity between 1 and 100." });
  }

  // 1. Read the prices from the database. We never trust prices sent by the browser.
  const ids = items.map((item) => item.id);
  const q = "SELECT id, name, price, prep_time FROM menu_items WHERE id IN (?)";
  db.query(q, [ids], (err, dishes) => {
    if (err) return databaseError(res, err);

    let subtotal = 0;
    let longestPrep = 0;
    const lines = [];
    for (const item of items) {
      const dish = dishes.find((d) => d.id === item.id);
      if (!dish) {
        return res.status(400).json({ error: "A dish in your cart is no longer on the menu." });
      }
      subtotal += Number(dish.price) * item.qty;
      longestPrep = Math.max(longestPrep, dish.prep_time);
      lines.push([dish.id, dish.name, dish.price, item.qty, ""]);
    }
    const deliveryFee = method === "delivery" ? DELIVERY_FEE : 0;
    const total = subtotal + deliveryFee;
    const estimate = longestPrep + (method === "delivery" ? 20 : 5);

    // 2. Save it
    const order = {
      user_id: req.user.id, name, phone, method, address, payment, notes,
      delivery_fee: deliveryFee, total, estimate,
    };
    insertOrder(req, res, order, lines, ["received"], (orderId) => {
      return res.status(201).json({ id: orderId, total, estimate, method });
    });
  });
});

// Cashier and admin: an order taken at the counter or on the phone.
// Unlike the website, each line can be changed: { id, qty, without, extras, note }.
app.post("/counter-orders", checkLogin, checkStaff, (req, res) => {
  const method = text(req.body.method);
  const name = text(req.body.name) || (method === "counter" ? "Walk-in" : "");
  const phone = text(req.body.phone);
  const address = method === "delivery" ? text(req.body.address) : "";
  const payment = text(req.body.payment);
  const paid = req.body.paid === true;
  const paymentRef = payment === "whish" ? text(req.body.paymentRef) : "";
  const wantedAt = text(req.body.wantedAt);
  const notes = text(req.body.notes);
  const percent = Number(req.body.discount || 0);
  const items = req.body.items;

  if (!["counter", "pickup", "delivery"].includes(method)) {
    return res.status(400).json({ error: "Please choose walk-in, pick-up or delivery." });
  }
  if (method !== "counter" && (!name || !isPhone(phone))) {
    return res.status(400).json({ error: "A phone order needs a name and a phone number." });
  }
  if (phone && !isPhone(phone)) return res.status(400).json({ error: "Please enter a valid phone number." });
  if (method === "delivery" && address.length < 5) {
    return res.status(400).json({ error: "Please enter the delivery address." });
  }
  if (!PAYMENTS.includes(payment)) return res.status(400).json({ error: "Please choose cash or Whish." });
  if (wantedAt && !/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(wantedAt)) {
    return res.status(400).json({ error: "Please enter a valid time." });
  }
  if (!(percent >= 0 && percent <= 100)) return res.status(400).json({ error: "The discount must be between 0 and 100%." });
  if (name.length > 100 || phone.length > 30 || address.length > 255 || notes.length > 255 || paymentRef.length > 50) {
    return res.status(400).json({ error: "One of the texts is too long." });
  }
  if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ error: "The order is empty." });
  const listsAreCorrect = (item) => Array.isArray(item.without || []) && Array.isArray(item.extras || []);
  if (!items.every((item) => isQuantity(item) && listsAreCorrect(item))) {
    return res.status(400).json({ error: "Each dish needs a quantity between 1 and 100." });
  }

  // 1. Read the dishes and the extras. The prices always come from the database.
  const q =
    "SELECT menu_items.id, menu_items.name, menu_items.category, price, prep_time, ingredients, " +
    "stock_items.id AS stockId FROM menu_items " +
    "LEFT JOIN stock_items ON stock_items.menu_item_id = menu_items.id";
  db.query(q, (err, dishes) => {
    if (err) return databaseError(res, err);

    let subtotal = 0;
    let longestPrep = 0;
    let needsKitchen = false;
    const lines = [];
    for (const item of items) {
      const dish = dishes.find((d) => d.id === item.id);
      if (!dish) return res.status(400).json({ error: "A dish of this order is no longer on the menu." });

      const without = item.without || [];
      const allowed = splitList(dish.ingredients);
      if (!without.every((word) => allowed.includes(word))) {
        return res.status(400).json({ error: `${dish.name} has no such ingredient to leave out.` });
      }
      const extras = (item.extras || []).map((id) => dishes.find((d) => d.id === id && d.category === "Extras"));
      if (extras.includes(undefined)) return res.status(400).json({ error: "This extra is not on the menu." });

      const changes = [];
      if (without.length > 0) changes.push("Without " + without.join(", ").toLowerCase());
      if (extras.length > 0) changes.push("Add " + extras.map((extra) => extra.name).join(", ").toLowerCase());
      if (text(item.note)) changes.push(text(item.note));
      const lineNotes = changes.join(". ");
      if (lineNotes.length > 255) return res.status(400).json({ error: `Too many changes on ${dish.name}.` });

      const price = cents(extras.reduce((sum, extra) => sum + Number(extra.price), Number(dish.price)));
      subtotal += price * item.qty;
      longestPrep = Math.max(longestPrep, dish.prep_time);
      if (dish.stockId === null) needsKitchen = true; // bottles and cans are ready to go
      lines.push([dish.id, dish.name, price, item.qty, lineNotes]);
    }
    subtotal = cents(subtotal);
    const discount = cents((subtotal * percent) / 100);
    const deliveryFee = method === "delivery" ? DELIVERY_FEE : 0;
    const total = cents(subtotal - discount + deliveryFee);
    const estimate = longestPrep + (method === "delivery" ? 20 : 5);

    let cashReceived = null;
    if (paid && payment === "cash") {
      cashReceived = cents(Number(req.body.received));
      if (!(cashReceived >= total && cashReceived < 1000000)) {
        return res.status(400).json({ error: "The cash received is less than the total." });
      }
    }

    // 2. Save it. The cashier accepted it by typing it, so it goes straight to
    // the kitchen, or to "ready" when it is only bottles and cans.
    const status = needsKitchen ? "preparing" : "ready";
    const order = {
      taken_by: req.user.id, name, phone, method, address, payment, paid: paid ? 1 : 0,
      cash_received: cashReceived, payment_ref: paymentRef, wanted_at: wantedAt, notes,
      delivery_fee: deliveryFee, discount, total, estimate, status,
    };
    insertOrder(req, res, order, lines, ["received", status], (orderId) => {
      // Send the complete order back: the screen prints it as a receipt
      db.query(SELECT_ORDERS + "WHERE orders.id = ?", [orderId], (err2, rows) => {
        if (err2) return databaseError(res, err2);
        res.status(201);
        return sendOrders(res, rows);
      });
    });
  });
});

// Cashier and admin: who is calling? Finds the last order with this phone number.
app.get("/customers", checkLogin, checkStaff, (req, res) => {
  const digits = text(req.query.phone).replace(/[^0-9]/g, "");
  if (digits.length < 7) return res.json(null);

  // The last 7 digits are compared, so 70 123 456 also finds +961 70 123 456
  const q =
    "SELECT name, phone, address FROM orders WHERE REPLACE(phone, ' ', '') LIKE ? " +
    "ORDER BY address <> '' DESC, id DESC LIMIT 1";
  db.query(q, ["%" + digits.slice(-7)], (err, rows) => {
    if (err) return databaseError(res, err);
    return res.json(rows[0] || null);
  });
});

// Cashier and admin: the customer paid before the order was handed over
app.put("/orders/:id/pay", checkLogin, checkStaff, (req, res) => {
  const payment = text(req.body.payment);
  if (!PAYMENTS.includes(payment)) return res.status(400).json({ error: "Please choose cash or Whish." });

  const q =
    "UPDATE orders SET paid = 1, payment = ? WHERE id = ? AND paid = 0 AND status <> 'cancelled'";
  db.query(q, [payment, req.params.id], (err, result) => {
    if (err) return databaseError(res, err);
    if (result.affectedRows === 0) return res.status(400).json({ error: "This order is already paid or cancelled." });
    return res.json({ message: "Order paid" });
  });
});

// Customer: cancel my order, only before the kitchen starts
app.put("/my-orders/:id/cancel", checkLogin, (req, res) => {
  const q =
    "UPDATE orders SET status = 'cancelled' WHERE id = ? AND user_id = ? AND status = 'received'";
  db.query(q, [req.params.id, req.user.id], (err, result) => {
    if (err) return databaseError(res, err);
    if (result.affectedRows === 0) {
      return res.status(400).json({ error: "This order can no longer be cancelled." });
    }
    saveStep(req.params.id, req.user.id, "cancelled");
    returnDrinks(req.params.id);
    return res.json({ message: "Order cancelled" });
  });
});

// Cashier: move an order to its next step. React sends the status it can see,
// so a double click or two cashiers can never skip a step.
app.put("/orders/:id/next", checkLogin, checkCashier, (req, res) => {
  const { id } = req.params;
  const current = text(req.body.status);

  db.query("SELECT method, status FROM orders WHERE id = ?", [id], (err, rows) => {
    if (err) return databaseError(res, err);
    if (rows.length === 0) return res.status(404).json({ error: "Order not found." });

    const steps = rows[0].method === "delivery" ? DELIVERY_STEPS : PICKUP_STEPS;
    const position = steps.indexOf(rows[0].status);
    const next = steps[position + 1];
    if (position === -1 || !next) {
      return res.status(400).json({ error: "This order is already finished." });
    }
    if (rows[0].status !== current) {
      return res.status(409).json({ error: "This order was already updated." });
    }

    // Nobody leaves without paying: the last step also marks the order as paid
    const last = next === "delivered";
    const payment = PAYMENTS.includes(req.body.payment) ? req.body.payment : null;
    const q =
      "UPDATE orders SET status = ?" +
      (last ? ", payment = IF(paid = 1, payment, COALESCE(?, payment)), paid = 1" : "") +
      " WHERE id = ? AND status = ?";
    db.query(q, last ? [next, payment, id, current] : [next, id, current], (err2, result) => {
      if (err2) return databaseError(res, err2);
      if (result.affectedRows === 0) {
        return res.status(409).json({ error: "This order was already updated." });
      }
      saveStep(id, req.user.id, next);
      return res.json({ status: next });
    });
  });
});

// Cashier and admin: cancel an order that did not leave the restaurant
app.put("/orders/:id/cancel", checkLogin, checkStaff, (req, res) => {
  const { id } = req.params;
  const q =
    "UPDATE orders SET status = 'cancelled' " +
    "WHERE id = ? AND status IN ('received', 'preparing', 'ready')";
  db.query(q, [id], (err, result) => {
    if (err) return databaseError(res, err);
    if (result.affectedRows === 0) {
      return res.status(400).json({ error: "This order can no longer be cancelled." });
    }
    saveStep(id, req.user.id, "cancelled");
    returnDrinks(id);
    return res.json({ message: "Order cancelled" });
  });
});

// ---------------------------------------------------------------
// Stock: the team counts it, only admins add, edit and delete items
// ---------------------------------------------------------------

app.get("/stock", checkLogin, checkStaff, (req, res) => {
  const q =
    "SELECT id, name, category, quantity, unit, low_level AS lowLevel, image, " +
    "menu_item_id AS menuItemId FROM stock_items ORDER BY name";
  db.query(q, (err, data) => {
    if (err) return databaseError(res, err);
    for (const item of data) {
      item.quantity = Number(item.quantity);
      item.lowLevel = Number(item.lowLevel);
      item.image = readImage(item.image);
    }
    return res.json(data);
  });
});

// Cashier and admin: something arrived (+5) or was used (-5). React sends the
// difference and not the new total, so a sale at the same moment is not lost.
app.put("/stock/:id/quantity", checkLogin, checkStaff, (req, res) => {
  const amount = Number(req.body.amount);
  if (!amount || Math.abs(amount) > 100000) {
    return res.status(400).json({ error: "Please enter a valid quantity." });
  }

  const q = "UPDATE stock_items SET quantity = quantity + ? WHERE id = ?";
  db.query(q, [amount, req.params.id], (err, result) => {
    if (err && isStockTooLow(err)) {
      return res.status(400).json({ error: "You cannot use more than what is left." });
    }
    if (err) return databaseError(res, err);
    if (result.affectedRows === 0) return res.status(404).json({ error: "Item not found." });
    return res.json({ message: "Stock updated" });
  });
});

// Read the stock item sent by the form (FormData sends everything as text)
function readStockItem(body) {
  return {
    name: text(body.name),
    category: text(body.category),
    unit: text(body.unit),
    lowLevel: Number(body.lowLevel),
    menuItemId: Number(body.menuItemId) || null,
  };
}

// Returns an error message, or "" if the item is correct
function validateStockItem(item) {
  if (!item.name || !item.category || !item.unit) return "Name, category and unit are required.";
  if (!(item.lowLevel >= 0 && item.lowLevel <= 100000)) return "Please enter a valid low level.";
  return "";
}

// The errors shared by the two routes below
function stockError(res, err) {
  if (err.code === "ER_DUP_ENTRY") {
    return res.status(409).json({ error: "This menu item already has a stock." });
  }
  if (err.code === "ER_NO_REFERENCED_ROW_2") {
    return res.status(400).json({ error: "This menu item does not exist." });
  }
  return databaseError(res, err);
}

app.post("/stock", checkLogin, checkAdmin, upload.single("image"), (req, res) => {
  const image = req.file ? req.file.filename : null;
  const item = readStockItem(req.body);
  const quantity = Number(req.body.quantity);
  const problem =
    validateStockItem(item) ||
    (quantity >= 0 && quantity <= 100000 ? "" : "Please enter a valid quantity.");
  if (problem) {
    deleteImage(image);
    return res.status(400).json({ error: problem });
  }

  const q =
    "INSERT INTO stock_items (name, category, quantity, unit, low_level, image, menu_item_id) " +
    "VALUES (?, ?, ?, ?, ?, ?, ?)";
  const values = [item.name, item.category, quantity, item.unit, item.lowLevel, image, item.menuItemId];
  db.query(q, values, (err, data) => {
    if (err) {
      deleteImage(image);
      return stockError(res, err);
    }
    return res.status(201).json({ id: data.insertId });
  });
});

// The quantity is not changed here: that is the job of /stock/:id/quantity
app.put("/stock/:id", checkLogin, checkAdmin, upload.single("image"), (req, res) => {
  const { id } = req.params;
  const newImage = req.file ? req.file.filename : null;
  const item = readStockItem(req.body);
  const problem = validateStockItem(item);
  if (problem) {
    deleteImage(newImage);
    return res.status(400).json({ error: problem });
  }

  db.query("SELECT image FROM stock_items WHERE id = ?", [id], (err, rows) => {
    if (err || rows.length === 0) {
      deleteImage(newImage);
      if (err) return databaseError(res, err);
      return res.status(404).json({ error: "Item not found." });
    }
    const oldImage = rows[0].image;

    const q =
      "UPDATE stock_items SET name = ?, category = ?, unit = ?, low_level = ?, image = ?, " +
      "menu_item_id = ? WHERE id = ?";
    const values = [
      item.name, item.category, item.unit, item.lowLevel, newImage || oldImage, item.menuItemId, id,
    ];
    db.query(q, values, (err2) => {
      if (err2) {
        deleteImage(newImage);
        return stockError(res, err2);
      }
      if (newImage) deleteImage(oldImage);
      return res.json({ message: "Item updated" });
    });
  });
});

app.delete("/stock/:id", checkLogin, checkAdmin, (req, res) => {
  const { id } = req.params;
  db.query("SELECT image FROM stock_items WHERE id = ?", [id], (err, rows) => {
    if (err) return databaseError(res, err);
    if (rows.length === 0) return res.status(404).json({ error: "Item not found." });

    db.query("DELETE FROM stock_items WHERE id = ?", [id], (err2) => {
      if (err2) return databaseError(res, err2);
      deleteImage(rows[0].image);
      return res.json({ message: "Item deleted" });
    });
  });
});

// ---------------------------------------------------------------
// Contact messages
// ---------------------------------------------------------------

app.post("/messages", (req, res) => {
  const name = text(req.body.fname);
  const email = text(req.body.email);
  const phone = text(req.body.phone);
  const subject = text(req.body.subject);
  const message = text(req.body.message);

  if (!name || !isEmail(email) || !subject || message.length < 10) {
    return res.status(400).json({ error: "Please fill in the form correctly." });
  }

  const q = "INSERT INTO messages (name, email, phone, subject, message) VALUES (?, ?, ?, ?, ?)";
  db.query(q, [name, email, phone, subject, message], (err, data) => {
    if (err) return databaseError(res, err);
    return res.status(201).json({ id: data.insertId });
  });
});

app.get("/messages", checkLogin, checkAdmin, (req, res) => {
  const q =
    "SELECT id, name, email, phone, subject, message, created_at AS createdAt " +
    "FROM messages ORDER BY id DESC";
  db.query(q, (err, data) => {
    if (err) return databaseError(res, err);
    return res.json(data);
  });
});

app.delete("/messages/:id", checkLogin, checkAdmin, (req, res) => {
  db.query("DELETE FROM messages WHERE id = ?", [req.params.id], (err, result) => {
    if (err) return databaseError(res, err);
    if (result.affectedRows === 0) return res.status(404).json({ error: "Message not found." });
    return res.json({ message: "Message deleted" });
  });
});

// ---------------------------------------------------------------

app.get("/", (req, res) => {
  return res.json({ message: "Cedar & Saj API is running" });
});

// MySQL closes a connection that is not used for hours, so we use it every 10 minutes
setInterval(() => {
  db.query("SELECT 1", (err) => {
    if (err) console.log(err);
  });
}, 10 * 60 * 1000);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log("Server running on port " + PORT);
});
