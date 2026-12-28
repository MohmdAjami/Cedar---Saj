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
  role ENUM('customer', 'admin') NOT NULL DEFAULT 'customer',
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
  status ENUM('received', 'preparing', 'on_the_way', 'delivered', 'cancelled')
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
  (1, 'Classic Hummus', 'حمص', 'Mezze', 6.5, 'images/hummus.svg', 'Creamy chickpeas blended with tahini, lemon and garlic, finished with olive oil and paprika.', 1, 0, 1, 4.9, 5),
  (2, 'Hummus with Meat', 'حمص باللحمة', 'Mezze', 9, 'images/hummus.svg', 'Our classic hummus topped with sautéed minced lamb and toasted pine nuts.', 0, 0, 0, 4.7, 8),
  (3, 'Falafel Plate', 'فلافل', 'Mezze', 7, 'images/falafel.svg', 'Six crispy falafel made from chickpeas and fava beans, served with tahini sauce and pickles.', 1, 0, 1, 4.8, 10),
  (4, 'Spicy Falafel Bites', 'فلافل حار', 'Mezze', 7.5, 'images/falafel.svg', 'Falafel with green chili and coriander, served with a garlic and chili dip.', 1, 1, 0, 4.5, 10),
  (5, 'Za''atar Manakish', 'منقوشة زعتر', 'Bakery', 3.5, 'images/manakish.svg', 'Fresh flatbread baked with wild thyme, sumac, sesame and olive oil. A Lebanese breakfast classic.', 1, 0, 1, 4.9, 7),
  (6, 'Cheese Manakish', 'منقوشة جبنة', 'Bakery', 4.5, 'images/cheese.svg', 'Flatbread with melted akkawi and mozzarella cheese, baked until golden.', 1, 0, 0, 4.7, 7),
  (7, 'Half & Half Manakish', 'نص ونص', 'Bakery', 4, 'images/cheese.svg', 'Can''t decide? Half za''atar, half cheese on one fresh flatbread.', 1, 0, 0, 4.6, 7),
  (8, 'Fattoush', 'فتوش', 'Salads', 6, 'images/fattoush.svg', 'Crunchy vegetables, toasted bread and purslane with a pomegranate molasses and sumac dressing.', 1, 0, 1, 4.8, 6),
  (9, 'Tabbouleh', 'تبولة', 'Salads', 6, 'images/tabbouleh.svg', 'Finely chopped parsley, tomato, mint, onion and bulgur, dressed with lemon and olive oil.', 1, 0, 0, 4.7, 6),
  (10, 'Shish Taouk', 'شيش طاووق', 'Grills', 13, 'images/taouk.svg', 'Chicken skewers marinated in yogurt, lemon and garlic, grilled over charcoal and served with toum.', 0, 0, 1, 4.9, 18),
  (11, 'Lamb Kafta', 'كفتة', 'Grills', 14, 'images/kebab.svg', 'Minced lamb with parsley, onion and seven spices, grilled with tomatoes and onions.', 0, 0, 0, 4.7, 18),
  (12, 'Spicy Lamb Kebab', 'كباب حار', 'Grills', 15, 'images/kebab.svg', 'Tender lamb cubes marinated in Aleppo pepper and grilled with green peppers.', 0, 1, 0, 4.6, 20),
  (13, 'Mixed Grill Platter', 'مشاوي مشكلة', 'Grills', 24, 'images/mixed-grill.svg', 'A sharing platter of shish taouk, kafta and lamb skewers with fries, toum and grilled vegetables. Serves two.', 0, 0, 1, 5.0, 25),
  (14, 'Baklava', 'بقلاوة', 'Desserts', 5, 'images/baklava.svg', 'Layers of crisp filo with pistachios and walnuts, soaked in orange blossom syrup.', 1, 0, 1, 4.8, 3),
  (15, 'Knefeh', 'كنافة', 'Desserts', 6, 'images/knefeh.svg', 'Warm semolina pastry over melted sweet cheese, topped with pistachios and syrup.', 1, 0, 0, 4.9, 8),
  (16, 'Fresh Mint Lemonade', 'ليموناضة بالنعنع', 'Drinks', 3.5, 'images/lemonade.svg', 'Freshly squeezed lemons blended with mint leaves and ice.', 1, 0, 1, 4.8, 3),
  (17, 'Jallab', 'جلاب', 'Drinks', 4, 'images/jallab.svg', 'A sweet grape molasses and rose water drink, topped with pine nuts and raisins.', 1, 0, 0, 4.6, 3),
  (18, 'Lebanese Coffee', 'قهوة', 'Drinks', 2.5, 'images/coffee.svg', 'Strong ground coffee boiled with cardamom and served in a small cup.', 1, 0, 0, 4.7, 4);
