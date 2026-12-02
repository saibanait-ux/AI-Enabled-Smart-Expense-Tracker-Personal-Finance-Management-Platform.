const express = require("express");
const multer = require("multer");
const auth = require("../middleware/auth");

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp"];

    if (!allowed.includes(file.mimetype)) {
      return cb(new Error("Only JPG, PNG, or WEBP images are allowed"));
    }

    cb(null, true);
  }
});

router.use(auth);

router.post("/ocr", upload.single("receipt"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      message: "Receipt image is required"
    });
  }

  // Demonstration response only.
  // Connect an OCR engine for actual receipt text extraction.
  res.json({
    message: "Demo receipt analysis completed",
    isDemo: true,
    receipt: {
      merchant: "Demo Cafe",
      currency: "INR",
      subtotal: 180,
      tax: 9,
      total: 189,
      date: new Date().toISOString().slice(0, 10),
      items: [
        { name: "Coffee", amount: 100 },
        { name: "Sandwich", amount: 80 }
      ]
    }
  });
});

module.exports = router;
