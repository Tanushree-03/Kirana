export const shopDate = () => new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
}).format(new Date());

const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
export const money = (paise) => rupees.format(paise / 100);

export function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}
