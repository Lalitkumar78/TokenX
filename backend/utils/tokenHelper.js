const QRCode = require('qrcode');

// Converts a counter name like "Counter 1" or "OPD - Dr. Sharma" into a short prefix letter(s)
// Falls back to first letters of each word, max 2 chars.
const getCounterPrefix = (counterName) => {
  const words = counterName.trim().split(/\s+/);
  if (words.length === 1) return words[0].substring(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
};

// Builds a human-friendly display code, e.g. "A-014"
const buildDisplayCode = (counterName, tokenNumber) => {
  const prefix = getCounterPrefix(counterName);
  const padded = String(tokenNumber).padStart(3, '0');
  return `${prefix}-${padded}`;
};

// Generates a base64 QR code image encoding the token's check-in payload
const generateQRCode = async (payload) => {
  try {
    const qrDataUrl = await QRCode.toDataURL(JSON.stringify(payload), {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 300,
    });
    return qrDataUrl; // e.g. "data:image/png;base64,...."
  } catch (error) {
    console.error('QR generation failed:', error.message);
    return null;
  }
};

// Returns today's date as 'YYYY-MM-DD' (server-local time)
const getTodayDateString = () => {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

module.exports = { getCounterPrefix, buildDisplayCode, generateQRCode, getTodayDateString };
