import { fileURLToPath } from 'url';

export function sortAndNormalizeChoices(options, answer = "") {
  if (!options) {
    return { options: null, choices: [], answer: answer || "" };
  }

  let items = [];
  const cleanAns = String(answer || "").trim().toLowerCase();

  if (Array.isArray(options)) {
    items = options.map((opt, idx) => {
      const str = String(opt).trim();
      const match = str.match(/^([a-zA-Z0-9])[\.\)]\s*(.*)$/);
      const key = match ? match[1].toLowerCase() : String.fromCharCode(97 + idx);
      const text = match ? match[2].trim() : str;
      return { origKey: key, text };
    });
  } else if (typeof options === "object") {
    // Preserve natural key ordering: a, b, c, d
    const sortedKeys = Object.keys(options).sort((k1, k2) => k1.localeCompare(k2, undefined, { numeric: true }));
    items = sortedKeys.map(k => ({
      origKey: k.toLowerCase().replace(/[^a-z0-9]/g, ""),
      text: String(options[k] || "").trim()
    }));
  }

  if (items.length === 0) {
    return { options: {}, choices: [], answer: answer || "" };
  }

  // Determine which item is currently correct
  items.forEach(item => {
    const kMatch = item.origKey === cleanAns;
    const textMatch = item.text.toLowerCase() === cleanAns;
    const prefixMatch = cleanAns.startsWith(item.origKey + ".") || cleanAns.startsWith(item.origKey + ")");
    item.isCorrect = kMatch || textMatch || prefixMatch;
  });

  // If none matched yet and cleanAns has only one letter (e.g. 'b')
  if (!items.some(i => i.isCorrect) && cleanAns.length === 1) {
    const found = items.find(i => i.origKey === cleanAns);
    if (found) found.isCorrect = true;
  }

  // Filter regular vs 'All of the above' vs 'None of the above'
  const allAbove = items.find(i => /all\s+of\s+the\s+above/i.test(i.text));
  const noneAbove = items.find(i => /none\s+of\s+the\s+above/i.test(i.text));
  const regulars = items.filter(i => i !== allAbove && i !== noneAbove);

  const reordered = [...regulars];
  if (allAbove) reordered.push(allAbove);
  if (noneAbove) reordered.push(noneAbove);

  const letters = ["a", "b", "c", "d", "e", "f", "g"];
  const newOptions = {};
  const newChoices = [];
  let newAnswer = "";

  reordered.forEach((item, idx) => {
    const k = letters[idx] || String(idx);
    newOptions[k] = item.text;
    newChoices.push(`${k.toUpperCase()}. ${item.text}`);
    if (item.isCorrect) {
      newAnswer = k;
    }
  });

  if (!newAnswer && cleanAns) {
    newAnswer = cleanAns;
  }

  return {
    options: newOptions,
    choices: newChoices,
    answer: newAnswer
  };
}

// Test cases
console.log("=== Test 1: All of the above at position B ===");
const t1 = sortAndNormalizeChoices({
  "a": "Red-Black Tree",
  "b": "All of the above",
  "c": "AVL Tree",
  "d": "B-Tree"
}, "b");
console.log(t1);

console.log("\n=== Test 2: None of the above and All of the above mixed ===");
const t2 = sortAndNormalizeChoices({
  "a": "None of the above",
  "b": "Process Memory",
  "c": "Stack Pointer",
  "d": "All of the above"
}, "d");
console.log(t2);

console.log("\n=== Test 3: Array of choices with letters ===");
const t3 = sortAndNormalizeChoices([
  "A. Linear Search",
  "B. All of the above",
  "C. Binary Search"
], "b");
console.log(t3);
