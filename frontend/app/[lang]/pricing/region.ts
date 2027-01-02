import { headers } from "next/headers";
import type { Currency } from "./plans";

export async function regionCurrency(): Promise<Currency> {
  const seen = await headers();
  const country = seen.get("x-vercel-ip-country");
  if (country === "BR") return "brl";
  return seen.get("x-vercel-ip-continent") === "EU" || country === "CY" ? "eur" : "usd";
}
