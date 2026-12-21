import { useEffect, useRef } from "react";

// Integer coordinates keep the silhouettes crisp at small sizes.
export function Landscape() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    let seed = 5;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    function box(x: number, y: number, w: number, h: number, c: string) {
      ctx.fillStyle = c;
      ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
    }
    const sky = ctx.createLinearGradient(0, 0, 0, 75);
    ["#193451", "#21577b", "#3e9da5", "#ffbd88"].forEach((c, i) =>
      sky.addColorStop(i / 3, c),
    );
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 320, 100);
    for (let i = 0; i < 94; i++) {
      const x = rand() * 320,
        y = rand() * 47;
      box(x, y, 1, 1, "#b3f3f5");
      if (i % 11 === 0) {
        box(x - 1, y, 3, 1, "#9bdae9");
        box(x, y - 1, 1, 3, "#fff");
      }
    }
    for (let x = -14; x <= 14; x++)
      for (let y = -14; y <= 14; y++) {
        const r = x * x + y * y;
        if (r < 196)
          box(
            247 + x,
            24 + y,
            1,
            1,
            r < 100 ? "#fff5ce" : r < 135 ? "#ffebc329" : "#ffebc312",
          );
      }
    for (let i = 0; i < 22; i++)
      box(
        100 + rand() * 218,
        34 + rand() * 20,
        4 + Math.floor(rand() * 26),
        1,
        "#ffd9a840",
      );
    function pine(x: number, y: number, h: number, c: string) {
      box(x - 1, y - h, 2, h, c);
      for (let j = 2; j < h * 0.88; j++) {
        const w = Math.floor(
          j * 0.21 * (0.65 + ((j % (h / 5)) / (h / 5)) * 0.6),
        );
        box(x - w, y - h + j, 2 * w + 1, 1, c);
      }
    }
    for (let x = 0; x < 320; x++) {
      const d = Math.min(
        Math.abs(x - 191),
        Math.abs(x - 282) + 3,
        Math.abs(x - 215) + 9,
        Math.abs(x - 140) + 5,
      );
      const y = Math.floor(32 + d * 0.85 + rand() * 2);
      box(x, y, 1, 72, x < 191 || (x > 260 && x < 282) ? "#347797" : "#275479");
      if (d < 9) box(x, y, 1, Math.floor((10 - d) * rand() + 1), "#92d8d5");
      const h = Math.round(57 + 7 * Math.sin(x / 17) + rand() * 3);
      box(x, h, 1, 26, "#1c4963");
      if (x % 3 === 0) pine(x, h + 6, 5 + Math.floor(rand() * 12), "#1c4963");
      box(x, 69, 1, 22, "#348994");
      if (x % 3 === 0)
        box(
          x,
          70 + rand() * 10,
          Math.floor(rand() * 9),
          1,
          Math.abs(x - 247) < 9 ? "#ffda9d" : "#58aeaa",
        );
      box(x, 83 + 4 * Math.sin(x / 23) + rand() * 2, 1, 24, "#0c2739");
    }
    for (const x of [133, 145, 163, 180, 185, 201, 293, 302, 312, 318])
      pine(x, 89, Math.floor(23 + rand() * 36), "#0c283b");
    for (let i = 0; i < 35; i++)
      box(
        193 + rand() * 94,
        85 + rand() * 13,
        2 + Math.floor(rand() * 7),
        1,
        "#16505a",
      );
    for (let y = 0; y < 22; y++) {
      box(226 - y * 0.7, 63 + y, Math.floor(23 + 1.4 * y), 1, "#fc9148");
      box(226 - y * 0.7, 63 + y, Math.floor(1.4 * y) + 1, 1, "#ffe083");
      box(226 - y * 0.42, 63 + y, Math.floor(0.83 * y), 1, "#873e37");
      box(226 + y * 0.69, 63 + y, 2, 1, "#ffe594");
    }
    box(260, 88, 11, 2, "#9c5035");
    for (let i = 0; i < 9; i++) {
      box(261 + i, 87 - (i % 4), 1, 2 + (i % 4), "#ff6926");
      box(262 + i, 86 - rand() * 8, 1, 1, "#ffcf65");
    }
    box(264, 83, 3, 5, "#ffdf66");
  }, []);
  return <canvas aria-hidden ref={ref} width="320" height="100" />;
}
