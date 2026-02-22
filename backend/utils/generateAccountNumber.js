export function generateAccountNumber(customerId) {
  // very simple for now: OKA + customerId + random 4 digits
  const rand = Math.floor(1000 + Math.random() * 9000);
  const padded = String(customerId).padStart(6, "0");
  return `OKA-${padded}${rand}`;
}
