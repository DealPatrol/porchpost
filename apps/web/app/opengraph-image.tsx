import { ogImage, ogSize } from "./og";

export const alt =
  "PorchPost: text a job photo and your local social posts write themselves";
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return ogImage({
    kicker: "For local trades",
    title: "Text a job photo.",
    accent: "Your posts write themselves.",
  });
}
