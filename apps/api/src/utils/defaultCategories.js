const prisma = require("../config/prisma");

async function createDefaultCategories(userId) {
  const categories = [
    { name: "Food", type: "EXPENSE", icon: "🍔" },
    { name: "Transport", type: "EXPENSE", icon: "🚕" },
    { name: "Shopping", type: "EXPENSE", icon: "🛍️" },
    { name: "Housing", type: "EXPENSE", icon: "🏠" },
    { name: "Utilities", type: "EXPENSE", icon: "💡" },
    { name: "Healthcare", type: "EXPENSE", icon: "🏥" },
    { name: "Entertainment", type: "EXPENSE", icon: "🎬" },
    { name: "Other Expense", type: "EXPENSE", icon: "📦" },
    { name: "Salary", type: "INCOME", icon: "💰" },
    { name: "Freelance", type: "INCOME", icon: "💻" },
    { name: "Other Income", type: "INCOME", icon: "💵" }
  ];

  await prisma.category.createMany({
    data: categories.map(category => ({
      ...category,
      userId
    })),
    skipDuplicates: true
  });
}

module.exports = createDefaultCategories;
