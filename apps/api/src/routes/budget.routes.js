const express = require("express");
const { z } = require("zod");

const prisma = require("../config/prisma");
const auth = require("../middleware/auth");

const router = express.Router();

router.use(auth);

const schema = z.object({
  amount: z.coerce.number().positive(),
  currency: z.string().length(3).default("INR"),
  period: z.enum(["WEEKLY", "MONTHLY"]),
  categoryId: z.string().optional(),
  startOn: z.coerce.date().optional()
});

router.get("/", async (req, res, next) => {
  try {
    const budgets = await prisma.budget.findMany({
      where: { userId: req.user.id },
      include: { category: true },
      orderBy: { startOn: "desc" }
    });

    res.json(budgets);
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const data = schema.parse(req.body);

    if (data.categoryId) {
      const category = await prisma.category.findFirst({
        where: {
          id: data.categoryId,
          userId: req.user.id,
          type: "EXPENSE"
        }
      });

      if (!category) {
        return res.status(400).json({
          message: "Invalid expense category"
        });
      }
    }

    const budget = await prisma.budget.create({
      data: {
        ...data,
        userId: req.user.id,
        startOn: data.startOn || new Date()
      },
      include: { category: true }
    });

    res.status(201).json(budget);
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const result = await prisma.budget.deleteMany({
      where: {
        id: req.params.id,
        userId: req.user.id
      }
    });

    if (!result.count) {
      return res.status(404).json({
        message: "Budget not found"
      });
    }

    res.json({ message: "Budget deleted" });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
