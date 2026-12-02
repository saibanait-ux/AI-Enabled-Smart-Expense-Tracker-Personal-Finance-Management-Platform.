const express = require("express");
const prisma = require("../config/prisma");
const auth = require("../middleware/auth");

const router = express.Router();

router.use(auth);

function monthStart() {
  const date = new Date();
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

router.get("/summary", async (req, res, next) => {
  try {
    const start = req.query.period === "year"
      ? new Date(new Date().getFullYear(), 0, 1)
      : monthStart();

    const transactions = await prisma.transaction.findMany({
      where: {
        userId: req.user.id,
        date: { gte: start }
      }
    });

    let income = 0;
    let expense = 0;

    for (const item of transactions) {
      const amount = Number(item.amountBase);

      if (item.type === "INCOME") income += amount;
      else expense += amount;
    }

    res.json({
      monthIncome: Number(income.toFixed(2)),
      monthSpend: Number(expense.toFixed(2)),
      net: Number((income - expense).toFixed(2)),
      transactionCount: transactions.length
    });
  } catch (error) {
    next(error);
  }
});

router.get("/cashflow", async (req, res, next) => {
  try {
    const start = monthStart();

    const transactions = await prisma.transaction.findMany({
      where: {
        userId: req.user.id,
        date: { gte: start }
      },
      orderBy: { date: "asc" }
    });

    const daily = {};

    for (const item of transactions) {
      const day = item.date.toISOString().slice(0, 10);

      if (!daily[day]) {
        daily[day] = { date: day, income: 0, expense: 0 };
      }

      const amount = Number(item.amountBase);

      if (item.type === "INCOME") daily[day].income += amount;
      else daily[day].expense += amount;
    }

    res.json(
      Object.values(daily).map(item => ({
        ...item,
        net: Number((item.income - item.expense).toFixed(2))
      }))
    );
  } catch (error) {
    next(error);
  }
});

router.get("/categories", async (req, res, next) => {
  try {
    const transactions = await prisma.transaction.findMany({
      where: {
        userId: req.user.id,
        type: "EXPENSE",
        date: { gte: monthStart() }
      },
      include: { category: true }
    });

    const totals = {};

    for (const item of transactions) {
      const name = item.category?.name || "Uncategorized";
      totals[name] = (totals[name] || 0) + Number(item.amountBase);
    }

    res.json(
      Object.entries(totals).map(([name, value]) => ({
        name,
        value: Number(value.toFixed(2))
      }))
    );
  } catch (error) {
    next(error);
  }
});

router.get("/budgets", async (req, res, next) => {
  try {
    const budgets = await prisma.budget.findMany({
      where: { userId: req.user.id },
      include: { category: true }
    });

    const now = new Date();

    const result = await Promise.all(
      budgets.map(async budget => {
        let start = new Date(budget.startOn);

        if (budget.period === "MONTHLY") {
          start = new Date(now.getFullYear(), now.getMonth(), 1);
        } else {
          start = new Date(now);
          const day = (now.getDay() + 6) % 7;
          start.setDate(now.getDate() - day);
          start.setHours(0, 0, 0, 0);
        }

        const where = {
          userId: req.user.id,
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

        return {
          id: budget.id,
          category: budget.category,
          period: budget.period,
          spent: Number(spent.toFixed(2)),
          limit,
          remaining: Number((limit - spent).toFixed(2)),
          percentage: limit ? Number((spent / limit * 100).toFixed(1)) : 0
        };
      })
    );

    res.json(result);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
