const mysql = require("mysql2");
const { database } = require("./environment");

const pool = mysql.createPool({
  ...database,
  waitForConnections: true,
  queueLimit: 0,
  connectTimeout: 10000,
  charset: "utf8mb4",
  timezone: "Z",
  dateStrings: true,
});

const db = pool.promise();

module.exports = db;
