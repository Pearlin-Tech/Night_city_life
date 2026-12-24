import { readdirSync } from "node:fs";
import path from "node:path";
import { Game } from "@/components/Game";

/** Drop images into public/photography/ and they appear in the darkroom and album. */
function photographs() {
  try {
    return readdirSync(path.join(process.cwd(), "public", "photography"))
      .filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f))
      .sort()
      .map((f) => `/photography/${encodeURIComponent(f)}`);
  } catch {
    return [];
  }
}

export default function Page() {
  return (
    <main>
      <Game photos={photographs()} />
      <noscript>Night City Life is an interactive 3D story city and needs JavaScript and WebGL.</noscript>
    </main>
  );
}
