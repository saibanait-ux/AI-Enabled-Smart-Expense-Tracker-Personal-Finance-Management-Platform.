const express = require("express");
const { z } = require("zod");

const prisma = require("../config/prisma");
const auth = require("../middleware/auth");

const router = express.Router();

router.use(auth);

const schema = z.object({
  name: z.string().min(2).max(40),
  type: z.enum(["EXPENSE", "INCOME"]),
  icon: z.string().optional()
});

router.get("/", async (req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      where: { userId: req.user.id },
      orderBy: { name: "asc" }
    });

    res.json(categories);
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const data = schema.parse(req.body);

    const category = await prisma.category.create({
      data: {
        ...data,
        userId: req.user.id
      }
    });

    res.status(201).json(category);
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const result = await prisma.category.deleteMany({
      where: {
        id: req.params.id,
        userId: req.user.id
      }
    });

    if (!result.count) {
      return res.status(404).json({
        message: "Category not found"
      });
    }

    res.json({ message: "Category deleted" });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
