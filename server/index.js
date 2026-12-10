const express = require("express");
const mongoose = require("mongoose");
const app = express();

app.get("/health", (request, response) => {
  response.json({ status: "ok" });
});
const customers = [
  { id: 1, name: "Asha Sharma", phone: "0000000001" },
  { id: 2, name: "Ravi Kumar", phone: "0000000002" },
];

app.get("/api/customers", (request, response) => {
  response.json(customers);
});
app.get("/api/customers/:id", (request, response) => {
  const { id } = request.params;
  const customer = customers.find((customer) => String(customer.id) === id);

  if (!customer) {
    return response.status(404).json({ message: "Customer not found" });
  }

  response.json(customer);
});
const ledgerEntries = [
  {
    id: 1,
    customerId: 1,
    type: "credit",
    amount: 500,
    date: "2026-12-01",
    note: "Groceries bought on credit",
  },
  {
    id: 2,
    customerId: 1,
    type: "payment",
    amount: 200,
    date: "2026-12-03",
    note: "Partial repayment",
  },
];

app.get("/api/customers/:id/entries", (request, response) => {
  const { id } = request.params;
  const customer = customers.find((customer) => String(customer.id) === id);

  if (!customer) {
    return response.status(404).json({ message: "Customer not found" });
  }

  const customerEntries = ledgerEntries.filter(
    (entry) => entry.customerId === customer.id,
  );

  response.json(customerEntries);
});
async function startServer() {
  await mongoose.connect(process.env.MONGODB_URI, {
    dbName: "kirana",
  });

  console.log("Connected to MongoDB");

  app.listen(4001, "127.0.0.1", () => {
    console.log("Kirana API is running at http://127.0.0.1:4001");
  });
}

startServer().catch((error) => {
  console.error("MongoDB connection failed:", error.message);

  for (const server of error.reason?.servers?.values() ?? []) {
    if (server.error) {
      console.error("Atlas server error:", server.error.message);
    }
  }

  process.exitCode = 1;
});
