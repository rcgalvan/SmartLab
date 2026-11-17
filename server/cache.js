import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = path.join(__dirname, '.cache');
fs.mkdirSync(CACHE_DIR, { recursive: true });

// Bump this whenever you change a SYSTEM_PROMPT or the JSON schema,
// so old cached manuals are not reused with the new rules.
export const PROMPT_VERSION = 'v3';

// Same meaning -> same text: trim, collapse whitespace, lowercase.
export const normalize = (s) =>
    String(s ?? '').replace(/\s+/g, ' ').trim().toLowerCase();

export function makeCacheKey(kind, fields) {
    const payload = JSON.stringify({
        v: PROMPT_VERSION,
        kind,
        ...Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, normalize(v)])),
    });
    return crypto.createHash('sha256').update(payload).digest('hex');
}

export function readCache(key) {
    try {
        return JSON.parse(fs.readFileSync(path.join(CACHE_DIR, `${key}.json`), 'utf8'));
    } catch {
        return null;
    }
}

export function writeCache(key, data) {
    try {
        fs.writeFileSync(path.join(CACHE_DIR, `${key}.json`), JSON.stringify(data));
    } catch (e) {
        console.warn('[SmartLab Cache] write failed:', e.message);
    }
}