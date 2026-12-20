import TradeLanding, { tradeMeta } from "../trade-page";
export const metadata = tradeMeta("hvac");
export default function Page() {
  return <TradeLanding slug="hvac" />;
}
