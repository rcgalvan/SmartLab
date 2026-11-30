import crypto from "crypto";
import fs from "fs";

const password = "Super@123";
// SHA-256 base64
const hash = crypto.createHash("sha256").update(password).digest("base64");

const userToImport = {
  users: [
    {
      localId: "AwTyJTiLdBNxBYrJiWZQxF1dCh92",
      email: "superadmin@smartlab.edu",
      emailVerified: true,
      passwordHash: hash,
    },
  ],
};

fs.writeFileSync("scripts/superadmin_import.json", JSON.stringify(userToImport, null, 2));
console.log("Written scripts/superadmin_import.json with base64 hash:", hash);
