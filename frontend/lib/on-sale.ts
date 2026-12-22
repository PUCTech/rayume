import { cacheLife } from "next/cache";

// Whether Plus and Pro can be bought (GET /plans): true once the API has its Stripe keys, so nothing on the site has a
// switch of its own. Pages follow within an hour, or at the next deploy. When the API doesn't answer, nothing is on sale.
export async function plansOnSale(): Promise<boolean> {
  "use cache";
  try {
    // no-store: this function is what's cached. The fetch would keep its own copy, for longer and across builds
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/plans`, { cache: "no-store", signal: AbortSignal.timeout(3000) });
    const { on_sale } = await res.json();
    cacheLife("hours");
    return on_sale === true;
  } catch {
    cacheLife("minutes"); // ask again soon
    return false;
  }
}
