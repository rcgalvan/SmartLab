import fs from "fs";
import path from "path";

const emojiRegex =
  /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]|✅|⚠️|❌|✕|✓|⏳|⏰|🔑|🚪|🏠|📚|🎓|🔬|📋|📊|👥|📜|📑|🌐|🛡️|👨‍🏫|➕|✏️|🗑️|✨|🤖|📄|📤|📥/gu;

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(jsx|js)$/.test(entry.name)) {
      const content = fs.readFileSync(full, "utf8");
      const lines = content.split(/\r?\n/);
      const matches = [];
      lines.forEach((line, i) => {
        if (emojiRegex.test(line)) {
          matches.push(`${i + 1}: ${line.trim().slice(0, 110)}`);
        }
        emojiRegex.lastIndex = 0;
      });
      if (matches.length > 0) {
        console.log(`\n=== ${full} (${matches.length} lines) ===`);
        matches.slice(0, 10).forEach((m) => console.log("  " + m));
        if (matches.length > 10) console.log(`  ... +${matches.length - 10} more`);
      }
    }
  }
}

walk("src");
