const cron = require("node-cron");
const prisma = require("./config/prisma");
const { convertToBase } = require("./utils/currency");
const { checkBudgetAlerts } = require("./budgetAlerts");

function getNextRun(date, pattern) {
  const next = new Date(date);

  switch (pattern.toUpperCase()) {
    case "DAILY":
      next.setDate(next.getDate() + 1);
      break;
    case "WEEKLY":
      next.setDate(next.getDate() + 7);
      break;
    case "MONTHLY":
      next.setMonth(next.getMonth() + 1);
      break;
    case "YEARLY":
      next.setFullYear(next.getFullYear() + 1);
      break;
    default:
      throw new Error("Unsupported recurring pattern");
  }

  return next;
}

async function processRecurringRules() {
  const rules = await prisma.recurringRule.findMany({
    where: {
      active: true,
      nextRun: { lte: new Date() }
    }
  });

  for (const rule of rules) {
    try {
      const amountBase = await convertToBase(
        rule.userId,
        Number(rule.amount),
        rule.currency
      );

      const nextRun = getNextRun(rule.nextRun, rule.pattern);

      await prisma.$transaction([
        prisma.transaction.create({
          data: {
            userId: rule.userId,
            amount: rule.amount,
            currency: rule.currency,
            amountBase,
            type: rule.type,
            description: rule.description,
            categoryId: rule.categoryId,
            date: rule.nextRun,
            source: "RECURRING",
            recurringId: rule.id
          }
        }),
        prisma.recurringRule.update({
          where: { id: rule.id },
          data: { nextRun }
        })
      ]);
    } catch (error) {
      console.error("Recurring rule failed:", rule.id, error.message);
    }
  }
}

function startRecurringWorker() {
  cron.schedule(
    "0 6 * * *",
    async () => {
      try {
        await processRecurringRules();
        await checkBudgetAlerts();
        console.log("Scheduled finance jobs completed");
      } catch (error) {
        console.error("Finance worker error:", error);
      }
    },
    {
      timezone: process.env.WORKER_TIMEZONE || "Asia/Kolkata"
    }
  );
}

module.exports = {
  startRecurringWorker,
  processRecurringRules
};
