// Wording rules from the style guide (section 6): fees look like "LKR 2,500.00".
export function formatFee(amount) {
  return `LKR ${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
