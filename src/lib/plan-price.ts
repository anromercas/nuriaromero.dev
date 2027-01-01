/**
 * Text of a plan card price. A monthly price (`€/mes`) is shown as written; any
 * other one is a one-time minimum: "149 €" -> "Desde 149 €".
 */
export function planPriceLabel(from: string): string {
  return from.includes("€/mes") ? from : `Desde ${from}`;
}
