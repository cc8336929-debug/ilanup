const DEFAULT_CLIENT_ORIGINS = [
  "http://127.0.0.1:3000",
  "http://localhost:3000",
  "http://127.0.0.1:4173",
  "http://localhost:4173",
  "http://127.0.0.1:5173",
  "http://localhost:5173",
  "http://127.0.0.1:5500",
  "http://localhost:5500"
];

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

export function getAllowedOrigins() {
  return [
    ...DEFAULT_CLIENT_ORIGINS,
    ...(process.env.CLIENT_URL || "").split(","),
    ...(process.env.CLIENT_ORIGINS || "").split(",")
  ].map((origin) => origin.trim()).filter(Boolean);
}

function isLocalDevelopmentOrigin(origin) {
  if (process.env.NODE_ENV === "production") return false;

  try {
    const url = new URL(origin);
    return ["http:", "https:"].includes(url.protocol)
      && (LOCAL_HOSTS.has(url.hostname) || isPrivateNetworkHost(url.hostname));
  } catch {
    return false;
  }
}

function isPrivateNetworkHost(hostname) {
  const host = String(hostname || "").toLowerCase();
  if (host.endsWith(".local") || (!host.includes(".") && !host.includes(":"))) return true;

  const match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!match) return false;
  const [, aRaw, bRaw, cRaw, dRaw] = match;
  const parts = [aRaw, bRaw, cRaw, dRaw].map(Number);
  if (parts.some((part) => part < 0 || part > 255)) return false;
  const [a, b] = parts;
  return a === 10
    || (a === 172 && b >= 16 && b <= 31)
    || (a === 192 && b === 168)
    || (a === 169 && b === 254);
}

export function isAllowedOrigin(origin) {
  if (!origin || origin === "null") return true;
  if (getAllowedOrigins().includes(origin)) return true;
  return isLocalDevelopmentOrigin(origin);
}

export function corsOrigin(origin, callback) {
  if (isAllowedOrigin(origin)) {
    return callback(null, true);
  }

  return callback(new Error(`CORS origin not allowed: ${origin}`), false);
}
