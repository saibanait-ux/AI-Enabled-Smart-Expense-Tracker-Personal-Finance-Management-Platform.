require("dotenv").config();

const app = require("./app");
const prisma = require("./config/prisma");
const { startRecurringWorker } = require("./worker");

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await prisma.$connect();

    app.listen(PORT, () => {
      console.log(`Expense Tracker API running on port ${PORT}`);

      startRecurringWorker();
    });
  } catch (error) {
    console.error("Unable to start API:", error);
    process.exit(1);
  }
}

startServer();

process.on("SIGINT", async () => {
  await prisma.$disconnect();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  await prisma.$disconnect();
  process.exit(0);
});
