/**
 * Extracts a trimmed product code from a backend product object.
 * Returns an empty string when absent, null, non-string, empty, or whitespace-only.
 */
export function getProductCode(product) {
  return typeof product?.product_code === "string"
    ? product.product_code.trim()
    : "";
}
