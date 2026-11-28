# SplitEasy - Week 1: The Expense Page

SplitEasy is an expense-sharing web app built for **Week 1 of 4 (CodGen MERN Full Stack Track)**. It enables friends to track shared expenses, view who paid what, and calculate net balances in real time.

---

## 🚀 Features

1. **Group Setup Box:**
   - Add **2 to 6 people** with input validation.
   - Theme selection: **Goa Trip 🏖️**, **Hostel Room 🏢**, **Flat Rent & Bills 🏠**, or **Weekend Party 🎉**.
   - One-click **"Load Example"** button to immediately test the PDF verification case (Aman, Riya, Karan).

2. **Expense Form:**
   - Description, amount, and payer dropdown.
   - **Stretch Goal included:** Custom splitter selector (choose which specific people share each expense or split equally among everyone).

3. **Real-time Totals:**
   - **Total Spent** across the group.
   - **Equal Share Per Person** derived dynamically.

4. **Balance View:**
   - Displays each person's total paid, their share, and net balance (`paid - share`).
   - Clear visual badges:
     - 🟢 **Is owed money** (e.g. `+₹500.00`)
     - 🔴 **Owes money** (e.g. `-₹100.00`)
     - ⚪ **Settled up** (`₹0.00`)

5. **Expense List:**
   - Detailed list of all expenses with who paid, split breakdown, and timestamps.
   - **Delete button** to remove any expense and automatically recalculate balances.

6. **Mobile Responsive:**
   - Fully optimized layout for phone screens and desktop browsers.

---

## 🧪 Verification Test Case

Using the PDF reference scenario:
- **People:** Aman, Riya, Karan
- **Expenses:**
  - Aman paid: ₹900 (Dinner)
  - Riya paid: ₹300 (Snacks)
  - Karan paid: ₹0
- **Results:**
  - **Total:** ₹1,200
  - **Share per person:** ₹400
  - **Aman:** Paid 900 - Share 400 = **+500 (Is owed ₹500)**
  - **Riya:** Paid 300 - Share 400 = **-100 (Owes ₹100)**
  - **Karan:** Paid 0 - Share 400 = **-400 (Owes ₹400)**

---

## 🛠️ Getting Started

```bash
# Install dependencies
npm install

# Start local development server
npm run dev

# Build for production
npm run build
```
