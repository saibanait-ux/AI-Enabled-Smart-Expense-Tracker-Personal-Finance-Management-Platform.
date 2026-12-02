
import csv
import os
from datetime import datetime, date
from collections import defaultdict

import matplotlib.pyplot as plt

# ==========================================
# AI-ENABLED SMART EXPENSE TRACKER
# Personal Finance Management Platform
# ==========================================

PROJECT_DIR = "Smart_Expense_Tracker"
DATA_DIR = os.path.join(PROJECT_DIR, "data")
OUTPUT_DIR = os.path.join(PROJECT_DIR, "outputs")

CSV_FILE = os.path.join(DATA_DIR, "transactions.csv")
REPORT_FILE = os.path.join(OUTPUT_DIR, "financial_report.txt")

os.makedirs(DATA_DIR, exist_ok=True)
os.makedirs(OUTPUT_DIR, exist_ok=True)

FIELDS = [
    "date", "description", "amount",
    "type", "category", "currency"
]

# ==========================================
# INITIALIZE DATA
# ==========================================

def initialize_data():
    if os.path.exists(CSV_FILE):
        return

    sample_data = [
        ["2026-12-01", "Monthly Groceries", "1500", "EXPENSE", "Food", "INR"],
        ["2026-12-02", "Electricity Bill", "1200", "EXPENSE", "Utilities", "INR"],
        ["2026-12-03", "Freelance Payment", "5000", "INCOME", "Freelance", "INR"],
        ["2026-12-04", "Restaurant Dinner", "850", "EXPENSE", "Food", "INR"],
        ["2026-12-05", "Metro Travel", "400", "EXPENSE", "Transport", "INR"],
        ["2026-12-06", "Monthly Salary", "25000", "INCOME", "Salary", "INR"],
        ["2026-12-07", "Online Shopping", "1800", "EXPENSE", "Shopping", "INR"],
        ["2026-12-08", "Medical Pharmacy", "650", "EXPENSE", "Healthcare", "INR"],
        ["2026-12-09", "Internet Recharge", "799", "EXPENSE", "Utilities", "INR"],
        ["2026-12-10", "Movie Entertainment", "500", "EXPENSE", "Entertainment", "INR"]
    ]

    with open(CSV_FILE, "w", newline="", encoding="utf-8") as file:
        writer = csv.writer(file)
        writer.writerow(FIELDS)
        writer.writerows(sample_data)


# ==========================================
# AUTOMATIC CATEGORIZATION
# ==========================================

CATEGORY_RULES = {
    "Food": ["food", "grocery", "groceries", "restaurant", "cafe", "swiggy", "zomato"],
    "Transport": ["uber", "ola", "metro", "bus", "taxi", "fuel", "petrol"],
    "Shopping": ["shopping", "amazon", "flipkart", "clothes", "myntra"],
    "Housing": ["rent", "house", "landlord"],
    "Utilities": ["electricity", "water", "internet", "recharge", "bill"],
    "Healthcare": ["hospital", "doctor", "medicine", "medical", "pharmacy"],
    "Entertainment": ["movie", "cinema", "game", "netflix"],
    "Salary": ["salary", "payroll"],
    "Freelance": ["freelance", "client payment", "project payment"]
}


def categorize(description, transaction_type):
    text = description.lower()

    for category, keywords in CATEGORY_RULES.items():
        if any(word in text for word in keywords):
            if transaction_type == "INCOME" and category not in ["Salary", "Freelance"]:
                continue
            if transaction_type == "EXPENSE" and category in ["Salary", "Freelance"]:
                continue
            return category

    return "Other Income" if transaction_type == "INCOME" else "Other Expense"


# ==========================================
# DATA OPERATIONS
# ==========================================

def read_transactions():
    with open(CSV_FILE, "r", newline="", encoding="utf-8") as file:
        return list(csv.DictReader(file))


def save_transaction(description, amount, transaction_type):
    category = categorize(description, transaction_type)

    record = {
        "date": date.today().isoformat(),
        "description": description,
        "amount": f"{amount:.2f}",
        "type": transaction_type,
        "category": category,
        "currency": "INR"
    }

    with open(CSV_FILE, "a", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=FIELDS)
        writer.writerow(record)

    print("\nTransaction saved successfully!")
    print("Automatically detected category:", category)


# ==========================================
# FINANCIAL ANALYTICS
# ==========================================

def calculate_summary():
    transactions = read_transactions()

    current_month = datetime.now().strftime("%Y-%m")

    income = 0
    expenses = 0
    count = 0

    category_totals = defaultdict(float)

    for transaction in transactions:
        if not transaction["date"].startswith(current_month):
            continue

        amount = float(transaction["amount"])
        count += 1

        if transaction["type"] == "INCOME":
            income += amount
        else:
            expenses += amount
            category_totals[transaction["category"]] += amount

    balance = income - expenses

    return income, expenses, balance, count, category_totals


def show_dashboard():
    income, expenses, balance, count, categories = calculate_summary()

    print("\n" + "=" * 48)
    print("        SMART FINANCE DASHBOARD")
    print("=" * 48)

    print("Month:", datetime.now().strftime("%B %Y"))
    print("-" * 48)
    print("Total Income       :", f"Rs. {income:,.2f}")
    print("Total Expenses     :", f"Rs. {expenses:,.2f}")
    print("Net Balance        :", f"Rs. {balance:,.2f}")
    print("Transactions       :", count)
    print("-" * 48)

    print("CATEGORY-WISE EXPENSES")

    if categories:
        for category, amount in sorted(
            categories.items(),
            key=lambda item: item[1],
            reverse=True
        ):
            print(f"{category:18} Rs. {amount:,.2f}")
    else:
        print("No expense records for this month.")

    print("=" * 48)


# ==========================================
# BUDGET MANAGEMENT
# ==========================================

def check_budget():
    try:
        budget = float(input("Enter your monthly budget (INR): "))
        if budget <= 0:
            print("Budget must be greater than zero.")
            return
    except ValueError:
        print("Please enter a valid number.")
        return

    income, expenses, balance, count, categories = calculate_summary()

    print("\nMONTHLY BUDGET REPORT")
    print("-" * 35)
    print("Budget Limit :", f"Rs. {budget:,.2f}")
    print("Spent        :", f"Rs. {expenses:,.2f}")
    print("Remaining    :", f"Rs. {budget - expenses:,.2f}")

    percentage = expenses / budget * 100

    print("Budget Used  :", f"{percentage:.1f}%")

    if percentage >= 100:
        print("ALERT: You have exceeded your budget!")
    elif percentage >= 80:
        print("WARNING: You have used 80% or more of your budget.")
    else:
        print("STATUS: You are within your budget.")


# ==========================================
# TRANSACTION HISTORY
# ==========================================

def show_transactions():
    transactions = read_transactions()

    print("\nTRANSACTION HISTORY")
    print("-" * 75)

    if not transactions:
        print("No transactions found.")
        return

    for item in transactions:
        print(
            f"{item['date']} | "
            f"{item['type']:7} | "
            f"{item['description'][:20]:20} | "
            f"Rs. {float(item['amount']):10.2f} | "
            f"{item['category']}"
        )

    print("-" * 75)


# ==========================================
# CHART GENERATION
# ==========================================

def generate_charts():
    income, expenses, balance, count, categories = calculate_summary()

    if not categories and income == 0:
        print("No current-month data available for charts.")
        return

    # Income and expense chart
    plt.figure(figsize=(8, 5))
    plt.bar(
        ["Income", "Expenses", "Net Balance"],
        [income, expenses, balance]
    )
    plt.title("Monthly Financial Overview")
    plt.ylabel("Amount (INR)")
    plt.tight_layout()

    plt.savefig(
        os.path.join(OUTPUT_DIR, "financial_overview.png"),
        dpi=150
    )
    plt.show()
    plt.close()

    # Category chart
    if categories:
        plt.figure(figsize=(8, 6))
        plt.pie(
            list(categories.values()),
            labels=list(categories.keys()),
            autopct="%1.1f%%",
            startangle=90
        )
        plt.title("Expense Distribution by Category")
        plt.tight_layout()

        plt.savefig(
            os.path.join(OUTPUT_DIR, "category_expenses.png"),
            dpi=150
        )
        plt.show()
        plt.close()

    print("Charts saved in:", OUTPUT_DIR)


# ==========================================
# FINANCIAL REPORT
# ==========================================

def generate_report():
    income, expenses, balance, count, categories = calculate_summary()

    with open(REPORT_FILE, "w", encoding="utf-8") as file:
        file.write("SMART EXPENSE TRACKER - FINANCIAL REPORT\n")
        file.write("=" * 45 + "\n")
        file.write("Generated: " + datetime.now().strftime("%Y-%m-%d %H:%M") + "\n\n")

        file.write(f"Total Income: Rs. {income:.2f}\n")
        file.write(f"Total Expenses: Rs. {expenses:.2f}\n")
        file.write(f"Net Balance: Rs. {balance:.2f}\n")
        file.write(f"Transaction Count: {count}\n\n")

        file.write("CATEGORY-WISE EXPENSES\n")
        file.write("-" * 30 + "\n")

        for category, amount in sorted(categories.items()):
            file.write(f"{category}: Rs. {amount:.2f}\n")

    print("Financial report saved:", REPORT_FILE)


# ==========================================
# MAIN MENU
# ==========================================

def main():
    initialize_data()

    while True:
        print("\n")
        print("=" * 48)
        print(" AI-ENABLED SMART EXPENSE TRACKER")
        print(" PERSONAL FINANCE MANAGEMENT PLATFORM")
        print("=" * 48)

        print("1. Financial Dashboard")
        print("2. Add Income")
        print("3. Add Expense")
        print("4. Transaction History")
        print("5. Monthly Budget Management")
        print("6. Generate Financial Charts")
        print("7. Generate Financial Report")
        print("8. Exit")

        choice = input("\nSelect an option (1-8): ").strip()

        if choice == "1":
            show_dashboard()

        elif choice in ["2", "3"]:
            description = input("Enter description: ").strip()

            if not description:
                print("Description cannot be empty.")
                continue

            try:
                amount = float(input("Enter amount (INR): "))

                if amount <= 0:
                    print("Amount must be greater than zero.")
                    continue

                transaction_type = (
                    "INCOME" if choice == "2" else "EXPENSE"
                )

                save_transaction(description, amount, transaction_type)

            except ValueError:
                print("Please enter a valid amount.")

        elif choice == "4":
            show_transactions()

        elif choice == "5":
            check_budget()

        elif choice == "6":
            generate_charts()

        elif choice == "7":
            generate_report()

        elif choice == "8":
            print("Thank you for using Smart Expense Tracker!")
            break

        else:
            print("Invalid option. Please select 1-8.")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\nApplication stopped.")
