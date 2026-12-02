const prisma = require("./config/prisma");

async function checkBudgetAlerts() {
  const budgets = await prisma.budget.findMany({
    include: { category: true }
  });

  const now = new Date();

  for (const budget of budgets) {
    let start;

    if (budget.period === "MONTHLY") {
      start = new Date(now.getFullYear(), now.getMonth(), 1);
    } else {
      start = new Date(now);
      const day = (now.getDay() + 6) % 7;
      start.setDate(now.getDate() - day);
      start.setHours(0, 0, 0, 0);
    }

    const where = {
      userId: budget.userId,
      type: "EXPENSE",
      date: { gte: start }
    };

    if (budget.categoryId) {
      where.categoryId = budget.categoryId;
    }

    const transactions = await prisma.transaction.findMany({ where });

    const spent = transactions.reduce(
      (sum, item) => sum + Number(item.amountBase),
      0
    );

    const limit = Number(budget.amount);
    const percentage = limit ? (spent / limit) * 100 : 0;

    if (percentage >= 80) {
      const periodKey = budget.period === "MONTHLY"
        ? `${now.getFullYear()}-${now.getMonth() + 1}`
        : `${start.getFullYear()}-${start.getMonth() + 1}-${start.getDate()}`;

      await prisma.notification.upsert({
        where: {
          dedupeKey: `budget-${budget.id}-${periodKey}-80`
        },
        update: {},
        create: {
          userId: budget.userId,
          title: "Budget alert",
          message: `${budget.category?.name || "Your"} budget has reached ${percentage.toFixed(0)}% usage.`,
          type: "BUDGET_WARNING",
          dedupeKey: `budget-${budget.id}-${periodKey}-80`
        }
      });
    }
  }
}

module.exports = { checkBudgetAlerts };
