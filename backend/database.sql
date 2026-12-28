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
  prep_time INT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- One user has many orders
CREATE TABLE orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  method ENUM('delivery', 'pickup') NOT NULL,
  address VARCHAR(255) NOT NULL DEFAULT '',
  payment ENUM('cash', 'card') NOT NULL,
  notes VARCHAR(255) NOT NULL DEFAULT '',
  delivery_fee DECIMAL(6,2) NOT NULL,
  total DECIMAL(10,2) NOT NULL,
  estimate INT NOT NULL,                   -- minutes
  status ENUM('received', 'preparing', 'ready', 'on_the_way', 'delivered', 'cancelled')
    NOT NULL DEFAULT 'received',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_order_user FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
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

INSERT INTO menu_items
  (id, name, arabic, category, price, image, description, vegetarian, spicy, popular, rating, prep_time)
VALUES
  (1, 'Classic Hummus', 'حمص', 'Mezze', 6.5, 'images/hummus.jpg', 'Creamy chickpeas blended with tahini, lemon and garlic, finished with olive oil and whole chickpeas.', 1, 0, 1, 4.9, 5),
  (2, 'Hummus with Ful', 'حمص بالفول', 'Mezze', 7.5, 'images/hummus-ful.jpg', 'Our classic hummus topped with slow-cooked fava beans, chickpeas and chili.', 1, 0, 0, 4.7, 8),
  (3, 'Falafel Plate', 'فلافل', 'Mezze', 7, 'images/falafel.jpg', 'Crispy falafel made from chickpeas and fava beans, served with fresh salad and bread.', 1, 0, 1, 4.8, 10),
  (4, 'Spicy Falafel Bites', 'فلافل حار', 'Mezze', 7.5, 'images/falafel-bites.jpg', 'Small falafel with green chili and coriander, made for sharing.', 1, 1, 0, 4.5, 10),
  (5, 'Za''atar Manakish', 'منقوشة زعتر', 'Bakery', 3.5, 'images/manakish.jpg', 'Fresh flatbread baked with wild thyme, sumac, sesame and olive oil. A Lebanese breakfast classic.', 1, 0, 1, 4.9, 7),
  (6, 'Lahm Bi Ajin', 'لحم بعجين', 'Bakery', 5, 'images/lahm-bi-ajin.jpg', 'Thin crispy dough with spiced minced meat, tomato and parsley. Squeeze the lemon on top.', 0, 0, 0, 4.7, 9),
  (7, 'Saj Duo', 'مشكل عالصاج', 'Bakery', 5.5, 'images/saj-duo.jpg', 'Can''t decide? Two flatbreads hot from the saj: one with za''atar and one with red pepper paste.', 1, 0, 0, 4.6, 8),
  (8, 'Fattoush', 'فتوش', 'Salads', 6, 'images/fattoush.jpg', 'Crunchy vegetables and toasted bread with a pomegranate molasses and sumac dressing.', 1, 0, 1, 4.8, 6),
  (9, 'Tabbouleh', 'تبولة', 'Salads', 6, 'images/tabbouleh.jpg', 'Finely chopped parsley, tomato, mint, onion and bulgur, dressed with lemon and olive oil.', 1, 0, 0, 4.7, 6),
  (10, 'Shish Taouk', 'شيش طاووق', 'Grills', 13, 'images/taouk.jpg', 'Chicken skewers marinated in yogurt, lemon and garlic, grilled over charcoal with peppers.', 0, 0, 1, 4.9, 18),
  (11, 'Lamb Kafta', 'كفتة', 'Grills', 14, 'images/kafta.jpg', 'Minced lamb with parsley, onion and seven spices, grilled and served with fresh bread.', 0, 0, 0, 4.7, 18),
  (12, 'Spicy Lamb Kebab', 'كباب حار', 'Grills', 15, 'images/kebab.jpg', 'Tender lamb cubes marinated in Aleppo pepper, served with grilled green pepper.', 0, 1, 0, 4.6, 20),
  (13, 'Mixed Grill', 'مشاوي مشكلة', 'Grills', 24, 'images/mixed-grill.jpg', 'Kafta and grilled meat on fresh parsley, with a plate of tahini. Serves two.', 0, 0, 1, 5.0, 25),
  (14, 'Baklava', 'بقلاوة', 'Desserts', 5, 'images/baklava.jpg', 'A selection of crisp filo pastries with nuts, soaked in orange blossom syrup.', 1, 0, 1, 4.8, 3),
  (15, 'Knefeh', 'كنافة', 'Desserts', 6, 'images/knefeh.jpg', 'Warm crispy pastry over melted sweet cheese, topped with pistachios and syrup.', 1, 0, 0, 4.9, 8),
  (16, 'Fresh Mint Lemonade', 'ليموناضة بالنعنع', 'Drinks', 3.5, 'images/mint-lemonade.jpg', 'Freshly squeezed lemons blended with mint leaves and ice.', 1, 0, 1, 4.8, 3),
  (17, 'Jallab', 'جلاب', 'Drinks', 4, 'images/jallab.jpg', 'A sweet grape molasses and rose water drink, topped with nuts.', 1, 0, 0, 4.6, 3),
  (18, 'Lebanese Coffee', 'قهوة', 'Drinks', 2.5, 'images/coffee.jpg', 'Strong ground coffee boiled with cardamom and served in a small cup.', 1, 0, 0, 4.7, 4),
  (19, 'Moutabal', 'متبل', 'Mezze', 6.5, 'images/moutabal.jpg', 'Smoky grilled eggplant with tahini, lemon and olive oil.', 1, 0, 0, 4.7, 6),
  (20, 'Baba Ghanoush', 'بابا غنوج', 'Mezze', 6.5, 'images/baba-ghanoush.jpg', 'Charcoal-grilled eggplant mashed with garlic and lemon.', 1, 0, 0, 4.6, 6),
  (21, 'Muhammara', 'محمرة', 'Mezze', 7, 'images/muhammara.jpg', 'Red pepper and walnut dip with pomegranate molasses and a little heat.', 1, 1, 0, 4.7, 6),
  (22, 'Fried Kibbeh', 'كبة مقلية', 'Mezze', 8, 'images/kibbeh.jpg', 'Crispy bulgur shells filled with minced meat, onion and pine nuts.', 0, 0, 1, 4.8, 12),
  (23, 'Warak Enab', 'ورق عنب', 'Mezze', 8.5, 'images/warak-enab.jpg', 'Vine leaves stuffed with rice and herbs, cooked slowly and served with yogurt.', 0, 0, 0, 4.7, 10),
  (24, 'Chickpea Fatteh', 'فتة حمص', 'Mezze', 8, 'images/fatteh.jpg', 'Toasted bread and warm chickpeas under garlic yogurt, with roasted nuts.', 1, 0, 0, 4.8, 10),
  (25, 'Shanklish', 'شنكليش', 'Mezze', 7, 'images/shanklish.jpg', 'Aged cheese rolled in thyme and Aleppo pepper.', 1, 0, 0, 4.4, 5),
  (26, 'Halloumi', 'جبنة حلوم', 'Mezze', 7, 'images/halloumi.jpg', 'Slices of firm salty cheese with dried mint.', 1, 0, 0, 4.6, 6),
  (27, 'Mezze Platter', 'مازة مشكلة', 'Mezze', 18, 'images/mezze-platter.jpg', 'Hummus, tabbouleh, falafel, kibbeh and more on one big plate. Made for sharing.', 0, 0, 1, 4.9, 15),
  (28, 'Lamb Shish Plate', 'صحن لحم مشوي', 'Grills', 16, 'images/shish-plate.jpg', 'Grilled lamb cubes with rice, bulgur, fries and grilled pepper.', 0, 0, 0, 4.7, 20),
  (29, 'Taouk Plate', 'صحن طاووق', 'Grills', 14.5, 'images/taouk-plate.jpg', 'Grilled chicken cubes with bulgur, tomato salad and flatbread.', 0, 0, 0, 4.8, 18),
  (30, 'Fish Sayadieh', 'صيادية سمك', 'Mains', 17, 'images/sayadieh.jpg', 'Whole fish over spiced rice with caramelised onions, a specialty of the coast.', 0, 0, 0, 4.7, 25),
  (31, 'Mloukhieh with Rice', 'ملوخية مع رز', 'Mains', 13, 'images/mloukhieh.jpg', 'Jute leaves cooked with garlic, coriander and chicken, served over rice.', 0, 0, 0, 4.6, 18),
  (32, 'Msakhan', 'مسخن', 'Mains', 14, 'images/msakhan.jpg', 'Chicken with sumac, onions and roasted nuts on warm bread.', 0, 0, 0, 4.8, 20),
  (33, 'Pistachio Baklava', 'بقلاوة بالفستق', 'Desserts', 5.5, 'images/pistachio-baklava.jpg', 'A thick slice of nut baklava covered with pistachios.', 1, 0, 0, 4.7, 3),
  (34, 'Knefeh in Kaake', 'كنافة بكعكة', 'Desserts', 5, 'images/knefeh-kaake.jpg', 'The Beirut breakfast: warm cheese knefeh inside sesame bread.', 1, 0, 1, 4.9, 8),
  (35, 'Halawet El Jibn', 'حلاوة الجبن', 'Desserts', 6, 'images/halawet-el-jibn.jpg', 'Soft sweet cheese rolls filled with cream, with pistachios and syrup.', 1, 0, 0, 4.8, 5),
  (36, 'Osmaliyeh', 'عثملية', 'Desserts', 7, 'images/osmaliyeh.jpg', 'Crispy golden kadayif filled with cream and topped with pistachios.', 1, 0, 0, 4.7, 6),
  (37, 'Madlouka', 'مدلوقة', 'Desserts', 6.5, 'images/madlouka.jpg', 'Soft semolina with cream and plenty of pistachios.', 1, 0, 0, 4.7, 5),
  (38, 'Awamat', 'عوامات', 'Desserts', 4.5, 'images/awamat.jpg', 'Golden fried dough balls, crispy outside and soft inside.', 1, 0, 0, 4.6, 8),
  (39, 'Pink Lemonade', 'ليموناضة زهرية', 'Drinks', 4, 'images/pink-lemonade.jpg', 'Cold lemonade with red berries and ice.', 1, 0, 0, 4.5, 3);
