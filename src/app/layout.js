import "@fontsource-variable/geist";
import "./globals.css";

export const metadata = {
  title: "Kirana · Udhaar Ledger",
  description: "A daily credit and payment ledger for your shop.",
  icons: { icon: "/ledger.svg" },
};

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
