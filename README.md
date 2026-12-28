# Cedar & Saj – Lebanese Restaurant Ordering System

**CSCI426 Advanced Web Programming – Project Phase 2 (Fall 2026-2027)**

Cedar & Saj is a full-stack restaurant ordering website. Customers browse a Lebanese menu, create an account, order for delivery or pick-up and follow the order live. The restaurant team manages the orders, the menu, the messages and the users from an admin dashboard.

- **Frontend:** ReactJS, hosted on GitHub Pages: https://mohmdajami.github.io/Cedar---Saj/
- **Backend:** Node.js + Express, hosted on Railway: https://backend-production-392e8a97.up.railway.app
- **Database:** MySQL

![Home page](docs/screenshots/home.jpg)

---

## Features

| Who | What they can do |
|-----|------------------|
| **Visitor** | Browse, search, filter and sort the menu, fill the cart, send a contact message, sign up, log in |
| **Customer** | Everything above + place orders, follow them live, cancel an order before it is prepared, customer dashboard, edit profile |
| **Cashier** | Own dashboard: takes orders at the counter and on the phone, a board that moves each order one step at a time, open the full order, cancel it before it leaves, count the stock |
| **Admin** | Own dashboard: takes orders at the counter, sales overview with cash and Whish, follow every order and who moved it, add / edit / delete dishes and stock items with an image, read and delete messages, choose the cashiers and admins |

Also included: responsive design, dark / light theme, favourites and cart saved in the browser.

## Technologies

| Part | Technologies |
|------|--------------|
| Frontend | ReactJS (`useState`, `useEffect`, `useContext`), React Router, Axios, MUI Icons, CSS3 |
| Backend | Node.js, Express, mysql2, cors, Multer (image upload), fs |
| Database | MySQL (phpMyAdmin / XAMPP on the computer, Railway online) |
| Tools | Git, GitHub, GitHub Actions |

## Project Structure

```
Cedar---Saj/
├── backend/
│   ├── server.js             # the API
│   ├── config.js             # connection to MySQL
│   ├── database.sql          # tables, relationships and the 51 dishes and drinks, the extras, and the stock
│   └── images/               # images uploaded by the admin
├── public/                   # index.html and the food photos
├── src/
│   ├── components/           # NavBar, MenuCard, CashierBoard, Stock, CartBar, AdminOrders, AdminMenu, AdminMessages, AdminUsers...
│   ├── context/              # AuthContext, CartContext, ThemeContext
│   ├── pages/                # Home, Menu, Cart, TrackOrder, Login, Account, Staff...
│   ├── styles/
│   ├── utils/                # api.js, orders.js, storage.js
│   └── App.js                # routes
└── .github/workflows/deploy.yml
```

## Database

```
users 1 ──── many orders 1 ──── many order_items many ──── 1 menu_items
orders 1 ──── many order_steps
menu_items 1 ──── 0..1 stock_items
messages (contact form)
```

The soft drinks are linked to the stock: an order takes them from it, a cancelled order gives them back, and an empty drink shows **Sold out** on the menu. The team counts the ingredients by hand.

An order moves one step at a time, and the server refuses to skip a step:

- Delivery: received → preparing → ready → on the way → delivered
- Pick-up: received → preparing → ready → picked up

| Relationship | When the parent is deleted |
|--------------|----------------------------|
| `orders.user_id` → `users.id` | `CASCADE`: the orders of the user are deleted |
| `order_items.order_id` → `orders.id` | `CASCADE`: the items of the order are deleted |
| `order_steps.order_id` → `orders.id` | `CASCADE`: the steps of the order are deleted |
| `orders.taken_by` → `users.id` | `SET NULL`: the order stays without the name of the cashier |
| `order_steps.user_id` → `users.id` | `SET NULL`: the step stays without a name |
| `stock_items.menu_item_id` → `menu_items.id` | `SET NULL`: the item stays in the stock |
| `order_items.menu_item_id` → `menu_items.id` | `SET NULL`: old orders keep the name and price of the dish |

## Counter screen

**New order** is for customers who come to the restaurant or call:

- Walk-in, pick-up or delivery. A phone number that ordered before fills in the name and the address.
- Each dish can be changed: leave out an ingredient, add an extra with its price, or add a request. One of several equal dishes can be changed alone.
- Cash (dollars and Lebanese pounds together, with the change to give) or Whish, now or later.
- Discount, hold an order and serve the next customer, wanted time, printed receipt.
- Keyboard: type a dish and press Enter.

The exchange rate is `LBP_RATE` in `src/utils/pos.js`. The server calculates every price again.

## API

| Method | Route | Who | Purpose |
|--------|-------|-----|---------|
| POST | `/signup`, `/login` | Everybody | Create an account, log in |
| POST | `/logout` | Logged in | Log out |
| GET, PUT | `/profile` | Logged in | Read or edit my details |
| GET | `/menu` | Everybody | List the dishes |
| POST | `/menu` | Admin | Add a dish |
| PUT, DELETE | `/menu/:id` | Admin | Edit or delete a dish |
| POST | `/orders` | Logged in | Place an order |
| GET | `/my-orders` | Logged in | My orders |
| PUT | `/my-orders/:id/cancel` | Logged in | Cancel my order |
| GET | `/orders` | Cashier, admin | All the orders with their steps |
| POST | `/counter-orders` | Cashier, admin | Order of a walk-in or phone customer, with changes on each dish |
| GET | `/customers?phone=` | Cashier, admin | Name and address of a customer who ordered before |
| PUT | `/orders/:id/pay` | Cashier, admin | The customer paid: cash or Whish |
| PUT | `/orders/:id/next` | Cashier | Move the order to its next step |
| PUT | `/orders/:id/cancel` | Cashier, admin | Cancel before the order leaves |
| GET | `/stock` | Cashier, admin | Ingredients and drinks |
| PUT | `/stock/:id/quantity` | Cashier, admin | Something arrived (+) or was used (−) |
| POST | `/stock` | Admin | Add an item |
| PUT, DELETE | `/stock/:id` | Admin | Edit or delete an item |
| POST | `/messages` | Everybody | Send a message |
| GET | `/messages` | Admin | Read the messages |
| DELETE | `/messages/:id` | Admin | Delete a message |
| GET | `/users` | Admin | List the users |
| PUT | `/users/:id/role` | Admin | Change a role |

**Login and roles.** Passwords are saved as SHA2 hashes. At login the server creates a secret token, saves it in the `users` table and sends it to React, which adds it to the `Authorization` header of each request. In `server.js`, `checkLogin` finds the user of the token and `checkCashier`, `checkStaff` and `checkAdmin` check the role before a protected route runs.

## Setup Instructions

**Requirements:** [Node.js](https://nodejs.org/) 20 or newer and [XAMPP](https://www.apachefriends.org/).

```bash
git clone https://github.com/MohmdAjami/Cedar---Saj.git
cd Cedar---Saj
```

**1. Database**

1. Start **Apache** and **MySQL** in the XAMPP Control Panel and open http://localhost/phpmyadmin.
2. Create a database called `cedar_saj` with the collation `utf8mb4_general_ci`.
3. Open it, click **Import**, choose `backend/database.sql` and click **Import**.

**2. Backend** (port 5000)

```bash
cd backend
npm install
npm start
```

**3. Frontend** (port 3000), in a second terminal in the main folder

```bash
npm install
npm start
```

**4. First admin**

Sign up on the website, then run this in the **SQL** tab of phpMyAdmin with your email and refresh the website. This admin can then change the role of the other users from the dashboard.

```sql
UPDATE users SET role = 'admin' WHERE email = 'your@email.com';
```

## Deployment

**Backend and database (Railway)**

1. Create a project on Railway and add a **MySQL** database.
2. Import `backend/database.sql` into it. The database is private, so the tables were imported once from inside the Railway project.
3. Add a service called `backend` and deploy the `backend` folder to it with the Railway CLI (`railway up`).
4. Add these variables to the service (`MySQL` is the name of the database service):

   | Variable | Value |
   |----------|-------|
   | `DB_HOST` | `${{MySQL.MYSQLHOST}}` |
   | `DB_PORT` | `${{MySQL.MYSQLPORT}}` |
   | `DB_USER` | `${{MySQL.MYSQLUSER}}` |
   | `DB_PASSWORD` | `${{MySQL.MYSQLPASSWORD}}` |
   | `DB_NAME` | `${{MySQL.MYSQLDATABASE}}` |

5. Add a **Volume** to the service with the mount path `/app/images`, so uploaded images are kept after each deployment.
6. In **Settings → Networking**, generate a domain.
7. In **Settings → Deploy**, set the **Restart Policy** to **Always**: if MySQL closes the connection, the server stops and Railway starts it again.

**Frontend (GitHub Pages)**

1. `REACT_APP_API_URL` in `.github/workflows/deploy.yml` is the link of the backend (without `/` at the end).
2. In **Settings → Pages**, the **Source** must be **GitHub Actions**.
3. Push to `main`: the workflow builds the app and publishes it.

## Screenshots

### Log in and customer dashboard
![Login page](docs/screenshots/login.jpg)
![Customer dashboard](docs/screenshots/account.jpg)

### Menu, cart and order tracking
![Menu page](docs/screenshots/menu.jpg)
![Cart page](docs/screenshots/cart.jpg)
![Track order page](docs/screenshots/track-order.jpg)

### Admin dashboard
![Overview](docs/screenshots/admin-overview.jpg)
![Orders](docs/screenshots/admin-orders.jpg)
![Menu management](docs/screenshots/admin-menu.jpg)
![Users and roles](docs/screenshots/admin-users.jpg)

### Counter screen
![New order](docs/screenshots/counter.jpg)
![Changes](docs/screenshots/counter-changes.jpg)
![Payment](docs/screenshots/counter-payment.jpg)
![Receipt](docs/screenshots/counter-receipt.jpg)

### Cashier board
![Cashier board](docs/screenshots/cashier.jpg)

### Stock
![Stock](docs/screenshots/stock.jpg)

### Dark mode and mobile
![Dark mode](docs/screenshots/dark-mode.jpg)
![Mobile](docs/screenshots/mobile.jpg)

## Notes

The restaurant, its address, team and reviews are **fictional**. The food photos come from Wikimedia Commons; the authors and licenses are listed on the **Photo Credits** page (`/credits`).

## Team

- Mohammad Ajami – 72130193

Instructor: Kawthar Messelmani
