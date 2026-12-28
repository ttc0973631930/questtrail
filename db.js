require("dotenv").config();
const mysql = require("mysql2/promise"),
  bcrypt = require("bcryptjs"),
  crypto = require("crypto");
const pool = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "questtrail",
});
const q = async (sql, args) => (await pool.query(sql, args))[0];
// same hash format as the web page, then protected with bcrypt
const pre = (t) =>
  [...crypto.createHash("sha256").update(t).digest()]
    .map((x) => x.toString(16))
    .join("");
module.exports = { pool, q, pre, bcrypt, crypto };
