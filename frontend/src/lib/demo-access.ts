const DEMO_BROWSER_TOKEN_KEY = "thrive-hq-demo-browser-token";

const createRandomToken = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID().replace(/-/g, "");
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2, 18)}`;
};

const sha256 = async (value: string) => {
  if (!crypto?.subtle) {
    return btoa(value).replace(/=/g, "").slice(0, 32);
  }

  const buffer = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
};

const getOrCreateBrowserToken = () => {
  const existing = window.localStorage.getItem(DEMO_BROWSER_TOKEN_KEY);

  if (existing) {
    return existing;
  }

  const created = createRandomToken();
  window.localStorage.setItem(DEMO_BROWSER_TOKEN_KEY, created);
  return created;
};

export const getDemoAccessIdentity = async () => {
  const browserToken = getOrCreateBrowserToken();
  const fingerprintSource = [
    navigator.userAgent,
    navigator.language,
    navigator.platform,
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    String(window.screen.width),
    String(window.screen.height),
    String(navigator.hardwareConcurrency ?? "unknown")
  ].join("|");

  return {
    browserToken,
    deviceHash: await sha256(fingerprintSource)
  };
};
