require("./config/environment");
const app = require("./app");
const db = require("./config/database");
const { port } = require("./config/environment");

const server = app.listen(port, () => {
  console.info(`Sornelo API listening on port ${port}`);
});

let shuttingDown = false;
function shutDown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.info(`Received ${signal}. Closing the API server`);
  server.close(() => {
    db.end()
      .then(() => process.exit(0))
      .catch((error) => {
        console.error("Could not close the database pool cleanly:", error);
        process.exit(1);
      });
  });
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on("SIGINT", () => shutDown("SIGINT"));
process.on("SIGTERM", () => shutDown("SIGTERM"));
