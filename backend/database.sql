-- Cedar & Saj database
-- 1. Create an empty database called cedar_saj (collation utf8mb4_general_ci)
-- 2. Import this file into it from the Import tab of phpMyAdmin

SET NAMES utf8mb4;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  phone VARCHAR(30) NOT NULL,
  password CHAR(64) NOT NULL,              -- SHA2 hash, never the real password
  role ENUM('customer', 'cashier', 'admin') NOT NULL DEFAULT 'customer',
  token CHAR(64) NULL UNIQUE,              -- filled at login, NULL after logout
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE menu_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  arabic VARCHAR(100) NOT NULL DEFAULT '',
  category VARCHAR(50) NOT NULL,
  price DECIMAL(6,2) NOT NULL,
  image VARCHAR(255) NULL,                 -- file name only, not the image itself
  description TEXT NOT NULL,
  vegetarian TINYINT NOT NULL DEFAULT 0,
  spicy TINYINT NOT NULL DEFAULT 0,
  popular TINYINT NOT NULL DEFAULT 0,
  rating DECIMAL(2,1) NOT NULL DEFAULT 5.0,
  prep_time INT NOT NULL,
  ingredients VARCHAR(255) NOT NULL DEFAULT ''  -- what the customer can ask to leave out: 'Tomato,Onion'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- One user has many orders. An order taken at the counter has no user, but it
-- remembers which cashier took it.
CREATE TABLE orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  taken_by INT NULL,
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  method ENUM('delivery', 'pickup', 'counter') NOT NULL,
  address VARCHAR(255) NOT NULL DEFAULT '',
  payment ENUM('cash', 'card', 'whish') NOT NULL,
  paid TINYINT NOT NULL DEFAULT 0,
  cash_received DECIMAL(10,2) NULL,        -- in dollars, to print the change
  payment_ref VARCHAR(50) NOT NULL DEFAULT '', -- the number of the Whish transfer
  wanted_at VARCHAR(5) NOT NULL DEFAULT '', -- '19:30', empty = as soon as possible
  notes VARCHAR(255) NOT NULL DEFAULT '',
  delivery_fee DECIMAL(6,2) NOT NULL,
  discount DECIMAL(10,2) NOT NULL DEFAULT 0,
  total DECIMAL(10,2) NOT NULL,
  estimate INT NOT NULL,                   -- minutes
  status ENUM('received', 'preparing', 'ready', 'on_the_way', 'delivered', 'cancelled')
    NOT NULL DEFAULT 'received',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_order_user FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_order_staff FOREIGN KEY (taken_by) REFERENCES users(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- One order has many items. The name and price are copied, so an old order
-- stays correct when the admin edits or deletes the dish.
CREATE TABLE order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  menu_item_id INT NULL,
  name VARCHAR(100) NOT NULL,
  price DECIMAL(6,2) NOT NULL,
  qty INT NOT NULL,
  notes VARCHAR(255) NOT NULL DEFAULT '',  -- 'Without tomato. Add extra cheese.'
  CONSTRAINT fk_item_order FOREIGN KEY (order_id) REFERENCES orders(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_item_dish FOREIGN KEY (menu_item_id) REFERENCES menu_items(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- One order has many steps: when each status started and who set it
CREATE TABLE order_steps (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  user_id INT NULL,
  status VARCHAR(20) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_step_order FOREIGN KEY (order_id) REFERENCES orders(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_step_user FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  phone VARCHAR(30) NOT NULL DEFAULT '',
  subject VARCHAR(100) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- What the restaurant has: ingredients and drinks. A drink is linked to its
-- menu item, so each sale lowers its quantity. The CHECK refuses a negative stock.
CREATE TABLE stock_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(50) NOT NULL,
  quantity DECIMAL(8,2) NOT NULL,
  unit VARCHAR(20) NOT NULL,
  low_level DECIMAL(8,2) NOT NULL,         -- at this quantity it is time to buy more
  image VARCHAR(255) NULL,
  menu_item_id INT NULL UNIQUE,
  CONSTRAINT chk_stock CHECK (quantity >= 0),
  CONSTRAINT fk_stock_dish FOREIGN KEY (menu_item_id) REFERENCES menu_items(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO menu_items
  (id, name, arabic, category, price, image, description, vegetarian, spicy, popular, rating, prep_time, ingredients)
VALUES
  (1, 'Classic Hummus', 'حمص', 'Mezze', 6.5, 'images/hummus.jpg', 'Creamy chickpeas blended with tahini, lemon and garlic, finished with olive oil and whole chickpeas.', 1, 0, 1, 4.9, 5, 'Tahini,Garlic,Olive oil'),
  (2, 'Hummus with Ful', 'حمص بالفول', 'Mezze', 7.5, 'images/hummus-ful.jpg', 'Our classic hummus topped with slow-cooked fava beans, chickpeas and chili.', 1, 0, 0, 4.7, 8, 'Fava beans,Chili,Garlic,Olive oil'),
  (3, 'Falafel Plate', 'فلافل', 'Mezze', 7, 'images/falafel.jpg', 'Crispy falafel made from chickpeas and fava beans, served with fresh salad and bread.', 1, 0, 1, 4.8, 10, 'Tomato,Lettuce,Onion,Pickles,Tahini sauce'),
  (4, 'Spicy Falafel Bites', 'فلافل حار', 'Mezze', 7.5, 'images/falafel-bites.jpg', 'Small falafel with green chili and coriander, made for sharing.', 1, 1, 0, 4.5, 10, 'Coriander,Chili,Tahini sauce'),
  (5, 'Za''atar Manakish', 'منقوشة زعتر', 'Bakery', 3.5, 'images/manakish.jpg', 'Fresh flatbread baked with wild thyme, sumac, sesame and olive oil. A Lebanese breakfast classic.', 1, 0, 1, 4.9, 7, 'Sesame,Olive oil,Olives,Tomato,Cucumber'),
  (6, 'Lahm Bi Ajin', 'لحم بعجين', 'Bakery', 5, 'images/lahm-bi-ajin.jpg', 'Thin crispy dough with spiced minced meat, tomato and parsley. Squeeze the lemon on top.', 0, 0, 0, 4.7, 9, 'Tomato,Onion,Parsley,Lemon,Chili'),
  (7, 'Saj Duo', 'مشكل عالصاج', 'Bakery', 5.5, 'images/saj-duo.jpg', 'Can''t decide? Two flatbreads hot from the saj: one with za''atar and one with red pepper paste.', 1, 0, 0, 4.6, 8, 'Sesame,Pepper paste,Olive oil'),
  (8, 'Fattoush', 'فتوش', 'Salads', 6, 'images/fattoush.jpg', 'Crunchy vegetables and toasted bread with a pomegranate molasses and sumac dressing.', 1, 0, 1, 4.8, 6, 'Tomato,Cucumber,Onion,Radish,Bread,Sumac,Garlic'),
  (9, 'Tabbouleh', 'تبولة', 'Salads', 6, 'images/tabbouleh.jpg', 'Finely chopped parsley, tomato, mint, onion and bulgur, dressed with lemon and olive oil.', 1, 0, 0, 4.7, 6, 'Tomato,Onion,Mint,Bulgur'),
  (10, 'Shish Taouk', 'شيش طاووق', 'Grills', 13, 'images/taouk.jpg', 'Chicken skewers marinated in yogurt, lemon and garlic, grilled over charcoal with peppers.', 0, 0, 1, 4.9, 18, 'Garlic sauce,Peppers,Onion,Pickles,Bread'),
  (11, 'Lamb Kafta', 'كفتة', 'Grills', 14, 'images/kafta.jpg', 'Minced lamb with parsley, onion and seven spices, grilled and served with fresh bread.', 0, 0, 0, 4.7, 18, 'Onion,Parsley,Tomato,Hummus,Bread'),
  (12, 'Spicy Lamb Kebab', 'كباب حار', 'Grills', 15, 'images/kebab.jpg', 'Tender lamb cubes marinated in Aleppo pepper, served with grilled green pepper.', 0, 1, 0, 4.6, 20, 'Onion,Chili,Grilled pepper,Bread'),
  (13, 'Mixed Grill', 'مشاوي مشكلة', 'Grills', 24, 'images/mixed-grill.jpg', 'Kafta and grilled meat on fresh parsley, with a plate of tahini. Serves two.', 0, 0, 1, 5.0, 25, 'Tahini,Onion,Parsley,Garlic sauce,Bread'),
  (14, 'Baklava', 'بقلاوة', 'Desserts', 5, 'images/baklava.jpg', 'A selection of crisp filo pastries with nuts, soaked in orange blossom syrup.', 1, 0, 1, 4.8, 3, 'Syrup'),
  (15, 'Knefeh', 'كنافة', 'Desserts', 6, 'images/knefeh.jpg', 'Warm crispy pastry over melted sweet cheese, topped with pistachios and syrup.', 1, 0, 0, 4.9, 8, 'Syrup,Pistachio'),
  (16, 'Fresh Mint Lemonade', 'ليموناضة بالنعنع', 'Drinks', 3.5, 'images/mint-lemonade.jpg', 'Freshly squeezed lemons blended with mint leaves and ice.', 1, 0, 1, 4.8, 3, 'Sugar,Mint,Ice'),
  (17, 'Jallab', 'جلاب', 'Drinks', 4, 'images/jallab.jpg', 'A sweet grape molasses and rose water drink, topped with nuts.', 1, 0, 0, 4.6, 3, 'Nuts,Ice'),
  (18, 'Lebanese Coffee', 'قهوة', 'Drinks', 2.5, 'images/coffee.jpg', 'Strong ground coffee boiled with cardamom and served in a small cup.', 1, 0, 0, 4.7, 4, 'Sugar,Cardamom'),
  (19, 'Moutabal', 'متبل', 'Mezze', 6.5, 'images/moutabal.jpg', 'Smoky grilled eggplant with tahini, lemon and olive oil.', 1, 0, 0, 4.7, 6, 'Tahini,Garlic,Parsley,Olive oil'),
  (20, 'Baba Ghanoush', 'بابا غنوج', 'Mezze', 6.5, 'images/baba-ghanoush.jpg', 'Charcoal-grilled eggplant mashed with garlic and lemon.', 1, 0, 0, 4.6, 6, 'Garlic,Tomato,Parsley,Olive oil'),
  (21, 'Muhammara', 'محمرة', 'Mezze', 7, 'images/muhammara.jpg', 'Red pepper and walnut dip with pomegranate molasses and a little heat.', 1, 1, 0, 4.7, 6, 'Walnuts,Chili,Olive oil'),
  (22, 'Fried Kibbeh', 'كبة مقلية', 'Mezze', 8, 'images/kibbeh.jpg', 'Crispy bulgur shells filled with minced meat, onion and pine nuts.', 0, 0, 1, 4.8, 12, 'Pine nuts,Onion'),
  (23, 'Warak Enab', 'ورق عنب', 'Mezze', 8.5, 'images/warak-enab.jpg', 'Vine leaves stuffed with rice and herbs, cooked slowly and served with yogurt.', 0, 0, 0, 4.7, 10, 'Yogurt,Lemon'),
  (24, 'Chickpea Fatteh', 'فتة حمص', 'Mezze', 8, 'images/fatteh.jpg', 'Toasted bread and warm chickpeas under garlic yogurt, with roasted nuts.', 1, 0, 0, 4.8, 10, 'Garlic,Nuts,Bread'),
  (25, 'Shanklish', 'شنكليش', 'Mezze', 7, 'images/shanklish.jpg', 'Aged cheese rolled in thyme and Aleppo pepper.', 1, 0, 0, 4.4, 5, 'Tomato,Onion,Olive oil'),
  (26, 'Halloumi', 'جبنة حلوم', 'Mezze', 7, 'images/halloumi.jpg', 'Slices of firm salty cheese with dried mint.', 1, 0, 0, 4.6, 6, 'Mint'),
  (27, 'Mezze Platter', 'مازة مشكلة', 'Mezze', 18, 'images/mezze-platter.jpg', 'Hummus, tabbouleh, falafel, kibbeh and more on one big plate. Made for sharing.', 0, 0, 1, 4.9, 15, 'Hummus,Tabbouleh,Falafel,Kibbeh,Bread'),
  (28, 'Lamb Shish Plate', 'صحن لحم مشوي', 'Grills', 16, 'images/shish-plate.jpg', 'Grilled lamb cubes with rice, bulgur, fries and grilled pepper.', 0, 0, 0, 4.7, 20, 'Rice,Fries,Bulgur,Grilled pepper'),
  (29, 'Taouk Plate', 'صحن طاووق', 'Grills', 14.5, 'images/taouk-plate.jpg', 'Grilled chicken cubes with bulgur, tomato salad and flatbread.', 0, 0, 0, 4.8, 18, 'Garlic sauce,Tomato salad,Bulgur,Bread'),
  (30, 'Fish Sayadieh', 'صيادية سمك', 'Main Dishes', 17, 'images/sayadieh.jpg', 'Whole fish over spiced rice with caramelised onions, a specialty of the coast.', 0, 0, 0, 4.7, 25, 'Onion,Tahini sauce,Lemon'),
  (31, 'Mloukhieh with Rice', 'ملوخية مع رز', 'Main Dishes', 13, 'images/mloukhieh.jpg', 'Jute leaves cooked with garlic, coriander and chicken, served over rice.', 0, 0, 0, 4.6, 18, 'Garlic,Coriander,Rice,Lemon'),
  (32, 'Msakhan', 'مسخن', 'Main Dishes', 14, 'images/msakhan.jpg', 'Chicken with sumac, onions and roasted nuts on warm bread.', 0, 0, 0, 4.8, 20, 'Onion,Sumac,Nuts'),
  (33, 'Pistachio Baklava', 'بقلاوة بالفستق', 'Desserts', 5.5, 'images/pistachio-baklava.jpg', 'A thick slice of nut baklava covered with pistachios.', 1, 0, 0, 4.7, 3, 'Syrup,Pistachio'),
  (34, 'Knefeh in Kaake', 'كنافة بكعكة', 'Desserts', 5, 'images/knefeh-kaake.jpg', 'The Beirut breakfast: warm cheese knefeh inside sesame bread.', 1, 0, 1, 4.9, 8, 'Syrup,Sesame'),
  (35, 'Halawet El Jibn', 'حلاوة الجبن', 'Desserts', 6, 'images/halawet-el-jibn.jpg', 'Soft sweet cheese rolls filled with cream, with pistachios and syrup.', 1, 0, 0, 4.8, 5, 'Syrup,Pistachio,Cream'),
  (36, 'Osmaliyeh', 'عثملية', 'Desserts', 7, 'images/osmaliyeh.jpg', 'Crispy golden kadayif filled with cream and topped with pistachios.', 1, 0, 0, 4.7, 6, 'Syrup,Pistachio,Cream'),
  (37, 'Madlouka', 'مدلوقة', 'Desserts', 6.5, 'images/madlouka.jpg', 'Soft semolina with cream and plenty of pistachios.', 1, 0, 0, 4.7, 5, 'Pistachio,Cream'),
  (38, 'Awamat', 'عوامات', 'Desserts', 4.5, 'images/awamat.jpg', 'Golden fried dough balls, crispy outside and soft inside.', 1, 0, 0, 4.6, 8, 'Syrup'),
  (39, 'Pink Lemonade', 'ليموناضة زهرية', 'Drinks', 4, 'images/pink-lemonade.jpg', 'Cold lemonade with red berries and ice.', 1, 0, 0, 4.5, 3, 'Sugar,Ice'),
  (40, 'Pepsi', 'بيبسي', 'Soft Drinks', 1.5, 'images/pepsi.jpg', 'Ice cold Pepsi.', 1, 0, 1, 4.8, 1, ''),
  (41, '7 Up', 'سفن أب', 'Soft Drinks', 1.5, 'images/7up.jpg', 'Ice cold lemon and lime 7 Up.', 1, 0, 1, 4.8, 1, ''),
  (42, 'Coca-Cola', 'كوكا كولا', 'Soft Drinks', 1.5, 'images/coca-cola.jpg', 'The classic glass bottle, ice cold.', 1, 0, 0, 4.8, 1, ''),
  (43, 'Diet Coke', 'دايت كولا', 'Soft Drinks', 1.5, 'images/diet-coke.jpg', 'The Coca-Cola taste without sugar.', 1, 0, 0, 4.5, 1, ''),
  (44, 'Sprite', 'سبرايت', 'Soft Drinks', 1.5, 'images/sprite.jpg', 'Fresh lemon and lime Sprite.', 1, 0, 0, 4.6, 1, ''),
  (45, 'Fanta Orange', 'فانتا برتقال', 'Soft Drinks', 1.5, 'images/fanta.jpg', 'Sparkling orange Fanta.', 1, 0, 0, 4.6, 1, ''),
  (46, 'Mirinda', 'ميرندا', 'Soft Drinks', 1.5, 'images/mirinda.jpg', 'Sparkling orange Mirinda.', 1, 0, 0, 4.7, 1, ''),
  (47, 'Red Bull', 'ريد بول', 'Soft Drinks', 3, 'images/red-bull.jpg', 'Energy drink, served cold.', 1, 0, 0, 4.4, 1, ''),
  (48, 'Mineral Water', 'مياه معدنية', 'Soft Drinks', 1, 'images/water.jpg', 'Still water, small bottle.', 1, 0, 0, 4.9, 1, ''),
  (49, 'Ayran', 'عيران', 'Drinks', 2.5, 'images/ayran.jpg', 'Cold salted yogurt drink. Perfect with grills and lahm bi ajin.', 1, 0, 0, 4.8, 2, 'Salt,Mint'),
  (50, 'Fresh Orange Juice', 'عصير برتقال', 'Drinks', 3.5, 'images/orange-juice.jpg', 'Oranges squeezed when you order.', 1, 0, 0, 4.9, 3, 'Ice'),
  (51, 'Lemon Iced Tea', 'شاي مثلج', 'Drinks', 3, 'images/iced-tea.jpg', 'Black tea with lemon and lots of ice.', 1, 0, 0, 4.5, 2, 'Sugar,Lemon,Ice'),
  (52, 'Garlic Sauce', 'توم', 'Extras', 0.75, NULL, 'A small cup of toum.', 1, 0, 0, 5.0, 2, ''),
  (53, 'Tahini Sauce', 'طراطور', 'Extras', 0.75, NULL, 'A small cup of tahini sauce.', 1, 0, 0, 5.0, 2, ''),
  (54, 'Extra Bread', 'خبز', 'Extras', 0.5, NULL, 'Two fresh loaves.', 1, 0, 0, 5.0, 2, ''),
  (55, 'Pickles', 'كبيس', 'Extras', 1, NULL, 'A small plate of pickles and olives.', 1, 0, 0, 5.0, 2, ''),
  (56, 'Extra Cheese', 'جبنة', 'Extras', 1.5, NULL, 'More melted cheese.', 1, 0, 0, 5.0, 2, ''),
  (57, 'Extra Meat', 'لحمة', 'Extras', 3.5, NULL, 'More grilled meat.', 0, 0, 0, 5.0, 2, ''),
  (58, 'Extra Chicken', 'دجاج', 'Extras', 3, NULL, 'More grilled chicken.', 0, 0, 0, 5.0, 2, ''),
  (59, 'French Fries', 'بطاطا', 'Extras', 3, NULL, 'A side of crispy fries.', 1, 0, 0, 5.0, 2, '');

INSERT INTO stock_items
  (name, category, quantity, unit, low_level, image, menu_item_id)
VALUES
  ('Pepsi', 'Drinks', 96, 'bottles', 24, 'images/pepsi.jpg', 40),
  ('7 Up', 'Drinks', 72, 'bottles', 24, 'images/7up.jpg', 41),
  ('Coca-Cola', 'Drinks', 60, 'bottles', 24, 'images/coca-cola.jpg', 42),
  ('Diet Coke', 'Drinks', 40, 'bottles', 12, 'images/diet-coke.jpg', 43),
  ('Sprite', 'Drinks', 48, 'bottles', 12, 'images/sprite.jpg', 44),
  ('Fanta Orange', 'Drinks', 36, 'bottles', 12, 'images/fanta.jpg', 45),
  ('Mirinda', 'Drinks', 54, 'bottles', 12, 'images/mirinda.jpg', 46),
  ('Red Bull', 'Drinks', 8, 'cans', 12, 'images/red-bull.jpg', 47),
  ('Mineral Water', 'Drinks', 120, 'bottles', 48, 'images/water.jpg', 48),
  ('Garlic', 'Vegetables', 12, 'kg', 4, 'images/stock/garlic.jpg', NULL),
  ('Onions', 'Vegetables', 30, 'kg', 10, 'images/stock/onions.jpg', NULL),
  ('Tomatoes', 'Vegetables', 25, 'kg', 10, 'images/stock/tomatoes.jpg', NULL),
  ('Cucumbers', 'Vegetables', 18, 'kg', 8, 'images/stock/cucumbers.jpg', NULL),
  ('Eggplants', 'Vegetables', 14, 'kg', 6, 'images/stock/eggplants.jpg', NULL),
  ('Bell Peppers', 'Vegetables', 9, 'kg', 4, 'images/stock/peppers.jpg', NULL),
  ('Parsley', 'Vegetables', 6, 'kg', 5, 'images/stock/parsley.jpg', NULL),
  ('Mint', 'Vegetables', 1.5, 'kg', 2, 'images/stock/mint.jpg', NULL),
  ('Lemons', 'Vegetables', 22, 'kg', 8, 'images/stock/lemons.jpg', NULL),
  ('Chicken', 'Meat & Fish', 28, 'kg', 10, 'images/stock/chicken.jpg', NULL),
  ('Lamb', 'Meat & Fish', 16, 'kg', 8, 'images/stock/lamb.jpg', NULL),
  ('Minced Meat', 'Meat & Fish', 7, 'kg', 8, 'images/stock/minced-meat.jpg', NULL),
  ('Sea Bream', 'Meat & Fish', 10, 'kg', 4, 'images/stock/sea-bream.jpg', NULL),
  ('Yogurt', 'Dairy', 15, 'kg', 6, 'images/stock/yogurt.jpg', NULL),
  ('Akkawi Cheese', 'Dairy', 11, 'kg', 5, 'images/stock/akkawi.jpg', NULL),
  ('Halloumi Cheese', 'Dairy', 8, 'kg', 3, 'images/stock/halloumi.jpg', NULL),
  ('Chickpeas', 'Pantry', 35, 'kg', 10, 'images/stock/chickpeas.jpg', NULL),
  ('Tahini', 'Pantry', 12, 'kg', 5, 'images/stock/tahini.jpg', NULL),
  ('Olive Oil', 'Pantry', 40, 'L', 15, 'images/stock/olive-oil.jpg', NULL),
  ('Flour', 'Pantry', 75, 'kg', 25, 'images/stock/flour.jpg', NULL),
  ('Bulgur', 'Pantry', 20, 'kg', 8, 'images/stock/bulgur.jpg', NULL),
  ('Za''atar', 'Pantry', 6, 'kg', 2, 'images/stock/zaatar.jpg', NULL),
  ('Sumac', 'Pantry', 3, 'kg', 1, 'images/stock/sumac.jpg', NULL),
  ('Pistachios', 'Pantry', 5, 'kg', 2, 'images/stock/pistachios.jpg', NULL),
  ('Walnuts', 'Pantry', 0, 'kg', 2, 'images/stock/walnuts.jpg', NULL),
  ('Sugar', 'Pantry', 24, 'kg', 10, 'images/stock/sugar.jpg', NULL),
  ('Fava Beans', 'Pantry', 14, 'kg', 5, 'images/stock/fava-beans.jpg', NULL),
  ('Semolina', 'Pantry', 10, 'kg', 4, 'images/stock/semolina.jpg', NULL),
  ('Pomegranate Molasses', 'Pantry', 4, 'L', 2, 'images/stock/pomegranate-molasses.jpg', NULL);
