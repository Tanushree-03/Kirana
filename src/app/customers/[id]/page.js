import { redirect } from "next/navigation";

export default async function CustomerPage({ params }) {
  const { id } = await params;
  redirect(/^[a-f0-9]{24}$/.test(id) ? "/#customer/" + id : "/#customers");
}
