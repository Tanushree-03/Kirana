"use server";

import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { getDatabase } from "../../lib/mongodb";

export async function saveLedgerEntry(customerId, _previousState, formData) {
  if (!mongoose.isObjectIdOrHexString(customerId)) {
    return { ok: false, message: "Invalid customer ID." };
  }

  const type = formData.get("type");
  const amount = String(formData.get("amount") ?? "").trim();
  const date = String(formData.get("date") ?? "");
  const note = String(formData.get("note") ?? "").trim();

  if (type !== "credit" && type !== "payment") {
    return { ok: false, message: "Choose credit or payment." };
  }

  if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
    return {
      ok: false,
      message: "Enter an amount with up to two decimal places.",
    };
  }

  const [rupees, paise = ""] = amount.split(".");
  const amountPaise = Number(rupees + paise.padEnd(2, "0"));

  if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
    return { ok: false, message: "Enter a valid amount greater than zero." };
  }

  const parsedDate = new Date(`${date}T00:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== date
  ) {
    return { ok: false, message: "Choose a valid date." };
  }

  const database = await getDatabase();
  const objectId = new mongoose.Types.ObjectId(customerId);
  const customer = await database
    .collection("customers")
    .findOne({ _id: objectId });

  if (!customer) {
    return { ok: false, message: "Customer not found." };
  }

  await database.collection("ledgerEntries").insertOne({
    customerId: objectId,
    type,
    amountPaise,
    date,
    note,
  });

  revalidatePath(`/customers/${customerId}`);
  return { ok: true, message: "Entry saved." };
}
