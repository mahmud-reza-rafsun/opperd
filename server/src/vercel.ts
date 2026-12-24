// Vercel serverless entry source. Build-e bun diye bundle hoye
// api/index.js hoy (vercel.json buildCommand) — karon extensionless
// ESM import ("./app") Node-e sorasori chole na, crash kore.
// Local/dev-e src/server.ts app.listen kore.
import { app } from "./app";

export default app;
