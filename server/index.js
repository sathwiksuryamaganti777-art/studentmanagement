import app from "./app.js";
import process from "node:process";

const port = Number(process.env.PORT) || 3001;
const server = app.listen(port, "127.0.0.1", () => {
  console.log(`Campus Portal API listening at http://127.0.0.1:${port}`);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
