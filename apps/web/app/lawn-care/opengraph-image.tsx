import { ogImage, ogSize } from "../og";
import { tradePage } from "../lib/trades";

const t = tradePage("lawn-care");
export const alt = `PorchPost for ${t.who}: ${t.headline}`;
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return ogImage({
    kicker: `For ${t.who}`,
    title: t.headline,
    accent: t.accent,
  });
}
