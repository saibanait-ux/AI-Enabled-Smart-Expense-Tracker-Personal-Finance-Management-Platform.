const express = require("express");
const multer = require("multer");
const csv = require("csv-parser");
const { Readable } = require("stream");

const prisma = require("../config/prisma");
const auth = require("../middleware/auth");
const { convertToBase } = require("../utils/currency");
const { suggestCategory } = require("../utils/categorize");

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!file.originalname.toLowerCase().endsWith(".csv")) {
      return cb(new Error("Only CSV files are allowed"));
    }
    cb(null, true);
  }
});

router.use(auth);

router.post("/csv", upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "CSV file is required" });
    }

    const rows = await new Promise((resolve, reject) => {
      const data = [];

      Readable.from(req.file.buffer)
        .pipe(csv())
        .on("data", row => data.push(row))
        .on("end", () => resolve(data))
        .on("error", reject);
    });

    let imported = 0;
    const failedRows = [];

    for (let index = 0; index < rows.length; index++) {
      try {
        const row = rows[index];
        const amount = Number(row.amount);
        const type = String(row.type || "EXPENSE").toUpperCase();
        const currency = String(row.currency || "INR").toUpperCase();
        const date = new Date(row.date);

        if (
          !Number.isFinite(amount) ||
          amount <= 0 ||
          !["EXPENSE", "INCOME"].includes(type) ||
          Number.isNaN(date.getTime())
        ) {
          throw new Error("Invalid amount, type, or date");
        }

        const description = String(row.description || "").slice(0, 250);
        const suggestion = suggestCategory(description, type);

        const category = await prisma.category.findFirst({
          where: {
            userId: req.user.id,
            name: suggestion.name,
            type
          }
        });

        const amountBase = await convertToBase(
          req.user.id,
          amount,
          currency
        );

        await prisma.transaction.create({
          data: {
            userId: req.user.id,
            amount,
            amountBase,
            currency,
            type,
            description,
            date,
            source: "CSV",
            categoryId: category?.id
          }
        });

        imported++;
      } catch (error) {
        failedRows.push({
          row: index + 2,
          error: error.message
        });
      }
    }

    res.json({
      message: "CSV import completed",
      totalRows: rows.length,
      imported,
      failed: failedRows.length,
      failedRows
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
