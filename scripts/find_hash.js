import crypto from "crypto";
const hash = "910a6dcddd60dd06a7a2bca84dc2cfb0ec55dd3dec55c19c58eb2c86bd86a92b";
const candidates = [
  "Super@123", "SuperAdmin@123", "Admin@123", "Student@123", "password", "password123",
  "superadmin", "superadmin123", "smartlab", "SmartLab@123", "SmartLab2026", "Super@2026",
  "SuperAdmin", "Admin2026", "admin", "12345678", "Super!123", "Super#123", "Super$123",
  "superadmin@smartlab.edu", "Superadmin@smartlab.edu", "STI@123", "sti@123", "Smartlab@123"
];

for (const c of candidates) {
  const h = crypto.createHash("sha256").update(c).digest("hex");
  if (h === hash) {
    console.log("MATCH FOUND:", c);
  }
}
console.log("Super@123 hash is:", crypto.createHash("sha256").update("Super@123").digest("hex"));
