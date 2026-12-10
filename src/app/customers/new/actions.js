"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDatabase } from "../../lib/mongodb";

export async function addCustomer(_previousMessage, formData) {
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();

  if (!name) {
    return "Enter the customer's name.";
  }

  if (!/^[0-9]{10}$/.test(phone)) {
    return "Enter a 10-digit phone number.";
  }

  try {
    const database = await getDatabase();
    await database.collection("customers").insertOne({ name, phone });
  } catch (error) {
    console.error("Could not save customer:", error.message);
    return "Could not save the customer. Try again.";
  }

  revalidatePath("/customers");
  redirect("/customers");
}