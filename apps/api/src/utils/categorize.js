const rules = [
  {
    category: "Transport",
    type: "EXPENSE",
    words: ["uber", "ola", "rapido", "metro", "bus", "taxi"]
  },
  {
    category: "Food",
    type: "EXPENSE",
    words: ["zomato", "swiggy", "cafe", "restaurant", "food"]
  },
  {
    category: "Shopping",
    type: "EXPENSE",
    words: ["amazon", "flipkart", "myntra", "shopping"]
  },
  {
    category: "Housing",
    type: "EXPENSE",
    words: ["rent", "landlord", "house"]
  },
  {
    category: "Utilities",
    type: "EXPENSE",
    words: ["electricity", "water bill", "internet", "recharge"]
  },
  {
    category: "Healthcare",
    type: "EXPENSE",
    words: ["hospital", "pharmacy", "medicine", "doctor"]
  },
  {
    category: "Salary",
    type: "INCOME",
    words: ["salary", "payroll"]
  },
  {
    category: "Freelance",
    type: "INCOME",
    words: ["freelance", "client payment", "project payment"]
  }
];

function suggestCategory(description, type) {
  const text = String(description || "").toLowerCase();

  for (const rule of rules) {
    if (
      rule.type === type &&
      rule.words.some(word => text.includes(word))
    ) {
      return {
        name: rule.category,
        method: "KEYWORD_RULE"
      };
    }
  }

  return {
    name: type === "INCOME" ? "Other Income" : "Other Expense",
    method: "FALLBACK"
  };
}

module.exports = { suggestCategory };
