import type { Award } from "./motion";
import {
  clamp,
  ease,
  pop,
  oval,
  star,
  path,
  glyph,
  tau,
  type Brush,
} from "./draw";

function target(c: Brush, t: number, precise: boolean) {
  for (const [r, color] of [
    [43, "#932140"],
    [40, "#ff4663"],
    [32, "#fff"],
    [24, "#ff3658"],
    [16, "#fff"],
    [9, "#f43152"],
  ] as const)
    oval(c, 0, 0, r, r, color);
  const drift = 1 - ease((t - 0.12) / 0.43);
  c.translate(94 * drift, -70 * drift);
  c.rotate(-0.8 + Math.sin(35 * t) * 0.13 * (1 - t));
  path(c, "M0 0 H68", "#12264e", 7);
  path(c, "M4 -1 H65", "#a1edff", 3);
  path(
    c,
    "M46 -2 L60 -16 H82 L68 -2Z M46 2 L60 16 H82 L68 2Z",
    precise ? "#7040eb" : "#0097d5",
  );
}

export function paintMini(c: Brush, a: Award, t: number, profile = false) {
  const code = a.code,
    icon = a.icon || "🏆";
  const epic = a.rarity === "epic";
  c.setTransform(c.canvas.width / 200, 0, 0, c.canvas.height / 200, 0, 0);
  c.clearRect(0, 0, 200, 200);
  c.translate(100, 100);
  c.lineCap = "round";
  c.save();
  const growth = profile ? 1 : pop(t / 0.27) * (1 - ease((t - 0.76) / 0.24));
  c.scale(growth, growth);
  const accent = epic ? "#9b4dfa" : a.rarity === "rare" ? "#378af4" : "#0fa974";
  if (!profile) {
    oval(c, 0, 4, 50, 50, accent + "50");
    oval(c, 0, 0, 50, 50, "#fff");
    oval(c, 0, 0, 45, 45, accent + "14");
  }
  const k = Math.sin(t * Math.PI),
    pulse = Math.sin(t * 4 * Math.PI);
  switch (code || icon) {
    case "TEN_LESSONS":
    case "PRECISION_15":
    case "🎯":
      target(c, t, code === "PRECISION_15");
      break;
    case "FIRST_RUN":
    case "🚀":
      c.translate(50 * (t - 0.5), 50 * (0.5 - t));
      for (let i = 1; i <= 3; i++)
        star(c, -20 - 7 * i, 20 + i * 7, 8 - i + pulse * 3, "#ffae00");
      glyph(c, icon, 0, 0, 55);
      break;
    case "FIVE_STEPS":
    case "👣":
      for (let i = 0; i < 5; i++) {
        c.save();
        c.globalAlpha = clamp((t - i * 0.11) * 9);
        c.translate(-30 + i * 15, (i % 2 ? 7 : -7) + 24 - 12 * i);
        c.rotate(0.8);
        oval(c, 0, 0, 5, 9, "#1663d1");
        oval(c, 0, 12, 4, 3, "#1663d1");
        c.restore();
      }
      break;
    case "STABLE_ROUTE":
    case "🧭":
      c.rotate(tau * pop(t / 0.72));
      glyph(c, icon, 0, 0, 62);
      break;
    case "HALFWAY":
    case "🛤️":
      glyph(c, "🛤️", 0, 10, 49);
      glyph(c, "🚂", 52 - 99 * t, -7, 42);
      break;
    case "ALMOST_RELEASE":
    case "🏁":
      c.rotate(0.29 * pulse);
      glyph(c, icon, 0, -6, 57);
      glyph(c, "🏎️", 64 - 132 * t, 22, 32);
      break;
    case "LEVEL_5":
    case "🔎":
      glyph(c, "🐞", -8, -2, 25);
      glyph(c, icon, 8 + 14 * pulse, 10 - 9 * Math.cos(t * tau), 55);
      break;
    case "LEVEL_10":
    case "💻":
      glyph(c, icon, 0, 0, 66);
      c.fillStyle = "#082444";
      c.fillRect(-21, -21, 42, 29);
      c.fillStyle = "#73ffaf";
      c.font = "bold 17px monospace";
      c.fillText("</>".slice(0, Math.floor(t * 6)), 0, -6);
      break;
    case "LEVEL_15":
    case "⚙️":
      c.rotate(tau * t);
      glyph(c, icon, 0, 0, 64);
      break;
    case "PYTHON_ROUTE":
      c.translate(10 * pulse, -12 * k);
      c.rotate(0.35 * pulse);
      glyph(c, icon, 0, 0, 74);
      break;
    case "GODOT_ROUTE":
    case "🎮":
      c.rotate(pulse * 0.21);
      glyph(c, icon, 0, 4, 68);
      glyph(c, "❤️", 10, -18 - 24 * t, 22);
      break;
    case "PROJECT_ROUTE":
    case "🛠️":
      glyph(c, "🔧", -12, 9, 47);
      c.translate(13, -6);
      c.rotate(0.73 * pulse);
      glyph(c, "🔨", 0, 0, 51);
      break;
    case "CLEAN_START":
    case "✨":
      for (let i = 0; i < 3; i++) {
        star(
          c,
          24 * (i - 1),
          i === 1 ? 10 : -12,
          16 + 8 * Math.sin(10 * t + i),
          "#ffb300",
        );
      }
      break;
    case "ATTENTIVE_5":
    case "👀":
      for (const x of [-18, 18]) {
        oval(c, x, 0, 18, 26, "#394460");
        oval(c, x, 0, 15, 23, "#ffffff");
        oval(c, x + pulse * 6, 1, 9, 13, "#152141");
        oval(c, x + pulse * 6 - 3, -4, 3, 4, "#fff");
      }
      break;
    case "SECOND_PILOT":
    case "🤝":
      if (t < 0.38) {
        glyph(c, "🤜", -48 + 77 * t, 0, 38);
        glyph(c, "🤛", 48 - 77 * t, 0, 38);
      } else glyph(c, icon, 0, 0, 65);
      break;
    case "REFACTOR":
    case "♻️":
      c.rotate(-tau * ease(t / 0.72));
      glyph(c, t < 0.62 ? icon : "✅", 0, 0, 56);
      break;
    case "EASTER_EGG":
    case "🥚":
      c.rotate(pulse * 0.28);
      glyph(c, t < 0.47 ? icon : "🐣", 0, -4 * k, 58);
      break;
    case "TECHNOGTO_PARTICIPANT":
    case "🏅":
      c.scale(Math.cos(tau * ease(t / 0.81)), 1);
      glyph(c, icon, 0, 0, 61);
      break;
    case "NTO_PARTICIPANT":
    case "🧠":
      glyph(c, icon, 0, 7, 56);
      glyph(c, "⚡", 12, -8 - 19 * k, 34);
      break;
    case "CONTEST_FARMER":
    case "🎟️":
      for (let i = -1; i <= 1; i++) {
        c.save();
        c.rotate(i * 0.55 * k);
        glyph(c, icon, 21 * i * k, Math.abs(i) * 10, 43);
        c.restore();
      }
      break;
    case "DIPLOMA_HUNTER":
    case "📜":
      glyph(c, icon, 0, 0, 60);
      if (t > 0.37) glyph(c, "🏅", 21, 12, pop((t - 0.37) / 0.28) * 32);
      break;
    case "MENTOR_RESPECT":
    case "🙌":
      glyph(c, icon, 0, 9 * pulse, 59);
      star(c, 0, -26 - 9 * k, 11, "#ffad00");
      break;
    default:
      c.rotate(pulse * 0.21);
      glyph(c, icon, 0, -10 * k, 57);
  }
  c.restore();
  const burst = ease((t - 0.31) / 0.52);
  if (burst > 0) {
    const count = epic ? 16 : a.rarity === "rare" ? 12 : 8;
    for (let i = 0; i < count; i++) {
      const a = (tau * i) / count;
      const r = (i % 2 ? 68 : 86) * burst;
      star(
        c,
        r * Math.cos(a),
        r * Math.sin(a),
        Math.sin(Math.PI * burst) * 12,
        i % 2 ? accent : "#ffbf26",
      );
    }
  }
}
