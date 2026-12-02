const express = require("express");
const { z } = require("zod");

const prisma = require("../config/prisma");
const auth = require("../middleware/auth");
const { convertToBase } = require("../utils/currency");
const { suggestCategory } = require("../utils/categorize");

const router = express.Router();

router.use(auth);

const schema = z.object({
  amount: z.coerce.number().positive(),
  currency: z.string().length(3).default("INR"),
  type: z.enum(["EXPENSE", "INCOME"]).default("EXPENSE"),
  description: z.string().max(250).optional(),
  categoryId: z.string().optional(),
  accountId: z.string().optional(),
  date: z.coerce.date(),
  source: z.enum(["MANUAL", "CSV", "OCR", "RECURRING"]).default("MANUAL")
});

router.get("/", async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));

    const where = {
      userId: req.user.id
    };

    if (["EXPENSE", "INCOME"].includes(req.query.type)) {
      where.type = req.query.type;
    }

    const [items, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        include: { category: true, account: true },
        orderBy: { date: "desc" },
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.transaction.count({ where })
    ]);

    res.json({
      items,
      total,
      page,
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const data = schema.parse(req.body);
    const userId = req.user.id;

    if (data.categoryId) {
      const category = await prisma.category.findFirst({
        where: {
          id: data.categoryId,
          userId,
          type: data.type
        }
      });

      if (!category) {
        return res.status(400).json({
          message: "Invalid category"
        });
      }
    }

    if (data.accountId) {
      const account = await prisma.account.findFirst({
        where: {
          id: data.accountId,
          userId
        }
      });

      if (!account) {
        return res.status(400).json({
          message: "Invalid account"
        });
      }
    }

    let categoryId = data.categoryId;
    const suggestion = suggestCategory(data.description, data.type);

    if (!categoryId) {
      const category = await prisma.category.findFirst({
        where: {
          userId,
          name: suggestion.name,
          type: data.type
        }
      });

      categoryId = category?.id;
    }

    const amountBase = await convertToBase(
      userId,
      data.amount,
      data.currency
    );

    const transaction = await prisma.transaction.create({
      data: {
        userId,
        amount: data.amount,
        currency: data.currency,
        amountBase,
        type: data.type,
        description: data.description,
        date: data.date,
        source: data.source,
        categoryId,
        accountId: data.accountId
      },
      include: { category: true }
    });

    res.status(201).json({
      transaction,
      categorizationMethod: data.categoryId
        ? "USER_SELECTED"
        : suggestion.method
    });
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const result = await prisma.transaction.deleteMany({
      where: {
        id: req.params.id,
        userId: req.user.id
      }
    });

    if (!result.count) {
      return res.status(404).json({
        message: "Transaction not found"
      });
    }

    res.json({ message: "Transaction deleted" });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
