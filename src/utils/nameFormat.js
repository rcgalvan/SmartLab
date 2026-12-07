/**
 * Shared name formatting and sorting helpers.
 * Formats names as "Lastname, Firstname M." without mutating stored data.
 */

export function parseNameParts(userOrName) {
  if (!userOrName) {
    return { lastName: "", firstName: "", middleName: "" };
  }

  if (typeof userOrName === "object") {
    const fn = String(userOrName.firstName || "").trim();
    const ln = String(userOrName.lastName || "").trim();
    const mn = String(userOrName.middleName || "").trim();
    if (ln || fn) {
      // If firstName already contains full name and lastName is empty, fall through to full-name split
      if (ln) {
        return { lastName: ln, firstName: fn, middleName: mn };
      }
    }
    const rawFull = String(userOrName.fullName || userOrName.name || fn || "").trim();
    return splitFullName(rawFull, mn);
  }

  return splitFullName(String(userOrName).trim(), "");
}

function splitFullName(raw, explicitMiddle = "") {
  if (!raw) return { lastName: "", firstName: "", middleName: explicitMiddle };

  // Handle "Lastname, Firstname M." format if already comma-separated
  if (raw.includes(",")) {
    const [lastPart, restPart] = raw.split(",").map((p) => p.trim());
    const tokens = (restPart || "").split(/\s+/).filter(Boolean);
    const firstName = tokens[0] || "";
    const middleName = explicitMiddle || tokens.slice(1).join(" ");
    return { lastName: lastPart || "", firstName, middleName };
  }

  const tokens = raw.split(/\s+/).filter(Boolean);
  if (tokens.length === 1) {
    return { lastName: tokens[0], firstName: "", middleName: explicitMiddle };
  }
  if (tokens.length === 2) {
    return { lastName: tokens[1], firstName: tokens[0], middleName: explicitMiddle };
  }
  // 3+ tokens: last token is lastName (unless suffix like Jr./III), middle tokens are middleName
  const suffixes = new Set(["jr", "jr.", "sr", "sr.", "ii", "iii", "iv"]);
  const lastTok = tokens[tokens.length - 1];
  if (suffixes.has(lastTok.toLowerCase()) && tokens.length >= 3) {
    const lastName = `${tokens[tokens.length - 2]} ${lastTok}`;
    const firstName = tokens[0];
    const middleName = explicitMiddle || tokens.slice(1, -2).join(" ");
    return { lastName, firstName, middleName };
  }
  const firstName = tokens[0];
  const lastName = tokens[tokens.length - 1];
  const middleName = explicitMiddle || tokens.slice(1, -1).join(" ");
  return { lastName, firstName, middleName };
}

/**
 * Formats a user object or full name string as "Lastname, Firstname M."
 */
export function formatLastFirstMiddle(userOrName) {
  const { lastName, firstName, middleName } = parseNameParts(userOrName);
  if (!lastName && !firstName) return "—";
  if (!firstName) return lastName;
  const midClean = String(middleName || "").replace(/\./g, "").trim();
  const midInitial = midClean ? ` ${midClean[0].toUpperCase()}.` : "";
  return `${lastName}, ${firstName}${midInitial}`;
}

/**
 * Comparator sorting records alphabetically by last name, then first name.
 */
export function compareByLastName(a, b) {
  const pa = parseNameParts(a);
  const pb = parseNameParts(b);
  const lastCmp = pa.lastName.localeCompare(pb.lastName, undefined, { sensitivity: "base" });
  if (lastCmp !== 0) return lastCmp;
  return pa.firstName.localeCompare(pb.firstName, undefined, { sensitivity: "base" });
}

export function sortByLastName(list = []) {
  return [...list].sort(compareByLastName);
}

/**
 * Masks an email address like "d......@gmail.com" when emails are hidden.
 */
export function maskEmailAddress(email) {
  const str = String(email || "").trim();
  if (!str || !str.includes("@")) return str || "—";
  const [local, domain] = str.split("@");
  if (!local) return `......@${domain}`;
  return `${local[0]}......@${domain}`;
}
