/**
 * Formats an atomic ticket code following `ITSI-AAAA-NNNN`.
 * @param {number} year
 * @param {number} sequenceNumber
 * @returns {string}
 */
export function formatTicketCode(year, sequenceNumber) {
  const padded = String(sequenceNumber).padStart(4, '0');
  return `ITSI-${year}-${padded}`;
}
