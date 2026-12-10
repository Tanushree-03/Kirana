import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center bg-stone-100 px-6 py-12 text-stone-900">
      <section className="mx-auto w-full max-w-2xl rounded-3xl border border-stone-200 bg-white p-8 shadow-sm sm:p-12">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Kirana Udhaar Ledger
        </h1>

        <p className="mt-4 max-w-md text-lg text-stone-600">
          Record customer credit and repayments, and see how much each customer
          owes.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/customers"
            className="rounded-lg bg-emerald-800 px-5 py-3 text-center font-semibold text-white hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
          >
            View customers
          </Link>

          <Link
            href="/customers/new"
            className="rounded-lg border border-stone-300 px-5 py-3 text-center font-semibold hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
          >
            Add customer
          </Link>
        </div>
      </section>
    </main>
  );
}
