import TradeLanding, { tradeMeta } from "../trade-page";
export const metadata = tradeMeta("lawn-care");
export default function Page() {
  return <TradeLanding slug="lawn-care" />;
}
