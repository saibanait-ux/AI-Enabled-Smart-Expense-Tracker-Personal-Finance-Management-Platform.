const prisma = require("../config/prisma");

// Demonstration rates only. Not live exchange rates.
const rates = {
  USD: 1,
  INR: 83,
  EUR: 0.92,
  GBP: 0.79,
  CAD: 1.36,
  AUD: 1.52
};

async function convertToBase(userId, amount, currency) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { currency: true }
  });

  if (!user) throw new Error("User not found");

  const base = user.currency || "INR";

  if (!rates[currency] || !rates[base]) {
    throw new Error("Unsupported currency");
  }

  const usdValue = Number(amount) / rates[currency];

  return Number((usdValue * rates[base]).toFixed(2));
}

module.exports = { convertToBase };
