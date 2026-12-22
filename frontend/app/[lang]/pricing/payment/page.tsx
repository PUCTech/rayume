import { Suspense } from "react";
import { privateTitle } from "../../share";
import { Payment, PaymentFrame } from "./payment";

export const generateMetadata = privateTitle({ en: "Your payment", "pt-BR": "Seu pagamento" });

export default function Page() {
  return (
    <Suspense fallback={<PaymentFrame state="waiting" />}>
      <Payment />
    </Suspense>
  );
}
