const express = require("express");
const prisma = require("../config/prisma");
const auth = require("../middleware/auth");

const router = express.Router();

router.use(auth);

router.get("/", async (req, res, next) => {
  try {
    const items = await prisma.notification.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: "desc" },
      take: 50
    });

    const unreadCount = items.filter(item => !item.read).length;

    res.json({ items, unreadCount });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id/read", async (req, res, next) => {
  try {
    const result = await prisma.notification.updateMany({
      where: {
        id: req.params.id,
        userId: req.user.id
      },
      data: { read: true }
    });

    if (!result.count) {
      return res.status(404).json({
        message: "Notification not found"
      });
    }

    res.json({ message: "Notification marked as read" });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
