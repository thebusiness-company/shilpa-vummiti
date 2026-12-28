const CART_CODE_KEY = "cart_code";
export const CART_CODE_CHANGED_EVENT = "shilpa:cart-code-changed";

export function generateCartCode(length = 12) {
  const characters =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    let result = "";
    for (let i = 0; i < length; i += 1) {
      result += characters[bytes[i] % characters.length];
    }
    return result;
  }

  let result = "";
  for (let i = 0; i < length; i += 1) {
    result += characters[Math.floor(Math.random() * characters.length)];
  }
  return result;
}

export function getStoredCartCode() {
  const raw = localStorage.getItem(CART_CODE_KEY);
  return typeof raw === "string" ? raw.trim() : "";
}

function notifyCartCodeChanged(cartCode) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(CART_CODE_CHANGED_EVENT, { detail: { cartCode } })
    );
  }
}

export function setStoredCartCode(code) {
  const normalized = typeof code === "string" ? code.trim() : "";
  if (!normalized) {
    localStorage.removeItem(CART_CODE_KEY);
  } else {
    localStorage.setItem(CART_CODE_KEY, normalized);
  }
  notifyCartCodeChanged(normalized);
  return normalized;
}

export function clearStoredCartCode() {
  localStorage.removeItem(CART_CODE_KEY);
  notifyCartCodeChanged("");
}

export function ensureCartCode() {
  const existing = getStoredCartCode();
  if (existing) {
    return existing;
  }
  const fresh = generateCartCode();
  return setStoredCartCode(fresh);
}

// Legacy export kept for compatibility; prefer generateCartCode() / ensureCartCode().
export const randomValue = generateCartCode();
