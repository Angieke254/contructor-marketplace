// One-shot: writes .env.local with the right values for your local Docker Postgres.
// Run with: node setup-env.js
const fs = require("fs");
const path = ".env.local";
let t = fs.readFileSync(path, "utf8");
const secret = require("crypto").randomBytes(32).toString("base64");
t = t.replace(/^DATABASE_URL=.*$/m, 'DATABASE_URL="postgresql://postgres:postgres@localhost:5433/contractor_marketplace"');
t = t.replace(/^NEXTAUTH_SECRET=.*$/m, 'NEXTAUTH_SECRET="' + secret + '"');
t = t.replace(/^NEXTAUTH_URL=.*$/m, 'NEXTAUTH_URL="http://localhost:3000"');
fs.writeFileSync(path, t);
console.log("Wrote .env.local with:");
console.log("  DATABASE_URL = postgresql://postgres:postgres@localhost:5433/contractor_marketplace");
console.log("  NEXTAUTH_SECRET = " + secret);
console.log("  NEXTAUTH_URL = http://localhost:3000");
