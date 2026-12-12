const ALLOWED_DOMAINS = [
  "syanic.org",
  "minecraftcapes.net",
  "wsrv.nl",
];

export function isAllowedUrl(value) {
  if (typeof value !== "string") return false;

  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;

    const hostname = url.hostname.toLowerCase();
    return ALLOWED_DOMAINS.some(
      (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
    );
  } catch {
    return false;
  }
}

export async function fetchAllowedUrl(value, options = {}) {
  if (!isAllowedUrl(value)) {
    throw new Error("URL is not from an allowed domain");
  }

  let url = value;
  for (let redirectCount = 0; redirectCount < 5; redirectCount += 1) {
    const response = await fetch(url, { ...options, redirect: "manual" });
    if (response.status < 300 || response.status >= 400) return response;

    const location = response.headers.get("location");
    if (!location) return response;

    url = new URL(location, url).href;
    if (!isAllowedUrl(url)) {
      throw new Error("Redirect target is not from an allowed domain");
    }
  }

  throw new Error("Too many redirects");
}
