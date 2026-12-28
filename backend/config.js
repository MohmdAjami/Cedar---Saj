import mysql from "mysql2";

// On our computers we use the XAMPP defaults.
// On Railway the values come from the environment variables.
const db = mysql.createConnection({
  host: process.env.DB_HOST || "localhost",
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "cedar_saj",
  allowPublicKeyRetrieval: true, // needed by the login system of MySQL 8 and newer
});

export default db;
