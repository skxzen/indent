import { createRoot } from "react-dom/client";
import { HashRouter, NavLink, useLocation, useNavigate } from "react-router";
import { Work } from "../../packages/ui/Work";
import { SettingsPage } from "../../packages/ui/Settings";
import { Reports } from "../../packages/ui/Reports";
import { native } from "../../packages/storage";
import { useEffect, useState, useRef } from "react";
import {
  BookOpen,
  RotateCcw,
  SquareTerminal,
  Trophy,
  ChartColumn,
  Settings,
  Flame,
  Zap,
  ChevronDown,
  ChevronRight,
  LockKeyhole,
  Play,
  Check,
  Star,
  Target,
  ArrowRight,
  Gift,
  CloudCheck,
  Mountain,
  Terminal,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import "@fontsource-variable/manrope/index.css";
import "../../packages/ui/style.css";
import { Landscape } from "../../packages/ui/Landscape";
import { load, save, backup } from "../../packages/storage";
import {
  pack,
  day,
  daily,
  xp,
  streak,
  finished,
  lessons,
  unlocked,
  type State,
} from "../../packages/core";
import course from "../../content/python.json";

const base = pack.parse(course);
const root = createRoot(document.querySelector("#root")!);
function App({ start }: { start: State }) {
  const [s, set] = useState(start),
    [error, fail] = useState("");
  const latest = useRef(start);
  const nav = useNavigate(),
    path = useLocation().pathname,
    lang = s.lang,
    en = lang === "en",
    t = (a: string, b: string) => (en ? b : a);
  const p = s.community ? s.custom! : (s.official ?? base),
    all = lessons(p),
    next = all.find((l) => !finished(s, l)) ?? all[0];
  const active = all.find((l) => l.id === s.active && !finished(s, l)) ?? next;
  const [index, show] = useState(() =>
    p.modules.findIndex((m) => m.lessons.includes(active)),
  );
  const m = p.modules[index] ?? p.modules[0],
    current = m.lessons.find((l) => !finished(s, l)) ?? m.lessons[0];
  const points = xp(s, p),
    today = day(),
    minutes = Math.floor((s.seconds[today] || 0) / 60);
  const challenge = daily(s, p, today);
  function edit(f: (a: State) => void) {
    const a = structuredClone(latest.current);
    f(a);
    latest.current = a;
    set(a);
    save(a).catch((e) => fail(String(e)));
  }
  function open(key: string) {
    edit((a) => {
      a.started = true;
      a.active = key;
    });
    nav("/lesson/" + key);
  }
  useEffect(() => {
    document.documentElement.lang = lang;
    document.body.classList.toggle("light", s.light);
  }, [lang, s.light]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [path]);
  const [, mode, key, num] = path.split("/");
  const l = all.find((l) => l.id === key && unlocked(s, l, p));
  const item = mode === "item" && l?.exercises[+num] ? +num : undefined;
  useEffect(() => {
    if (import.meta.env.PROD && !native && "serviceWorker" in navigator)
      navigator.serviceWorker.register("./sw.js").catch(() => undefined);
  }, []);
  useEffect(() => {
    let last = Date.now(),
      previous = last;
    function touch() {
      last = Date.now();
    }
    const events = ["keydown", "pointerdown", "pointermove", "scroll"];
    for (const name of events) window.addEventListener(name, touch);
    const id = setInterval(() => {
      const now = Date.now(),
        elapsed = Math.min(5, Math.floor((now - previous) / 1000));
      previous = now;
      if (
        !document.hidden &&
        document.hasFocus() &&
        now - last < 60000 &&
        (l || path === "/play")
      )
        edit((a) => {
          const d = day();
          a.seconds[d] = (a.seconds[d] || 0) + elapsed;
        });
    }, 5000);
    return () => {
      clearInterval(id);
      for (const name of events) window.removeEventListener(name, touch);
    };
  }, [path]);
  const routes = ["/", "/review", "/play", "/awards", "/stats", "/settings"];
  const labels = en
    ? ["Learn", "Review", "Playground", "Badges", "Statistics", "Settings"]
    : [
        "Apprendre",
        "Réviser",
        "Playground",
        "Succès",
        "Statistiques",
        "Réglages",
      ];
  const navIcons = [
    BookOpen,
    RotateCcw,
    SquareTerminal,
    Trophy,
    ChartColumn,
    Settings,
  ];
  const title = labels[routes.indexOf(path)];
  return (
    <MotionConfig reducedMotion={s.quiet ? "always" : "user"}>
      <aside>
        <div className="brand">
          <Terminal strokeWidth={3} />
          indent
        </div>
        <nav>
          {navIcons.map((Icon, i) => (
            <NavLink aria-label={labels[i]} key={i} to={routes[i]}>
              <Icon />
              <span>{labels[i]}</span>
            </NavLink>
          ))}
        </nav>
        <footer>
          <CloudCheck size={19} />
          {t("Données locales", "Local data")}
        </footer>
      </aside>
      <main>
        <header>
          <div className="row">
            <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden>
              {["#56aceb", "#ffd65a"].map((c, i) => (
                <g key={i} transform={"rotate(" + i * 180 + " 16 16)"}>
                  <path
                    fill={c}
                    d="M9 8V5Q9 1 16 1T23 5V12Q23 15 20 15H12Q7 15 7 20V23H5Q1 23 1 16T5 9H16V8Z"
                  />
                  <circle cx="13" cy="5" r="1.5" fill="#192d41" />
                </g>
              ))}
            </svg>
            Python{" "}
            <span className="tag">
              {t("Niveau", "Level")} {1 + Math.floor(points / 100)}
            </span>
          </div>
          <div className="row">
            <span className="orange" title={t("Série", "Streak")}>
              <Flame fill="currentColor" />
              {streak(s)}
            </span>
            <span className="gold">
              <Zap fill="currentColor" />
              {points} XP
            </span>
            <select
              aria-label="Langue / Language"
              value={lang}
              onChange={(e) =>
                edit((a) => (a.lang = e.target.value === "fr" ? "fr" : "en"))
              }
            >
              <option value="fr">FR</option>
              <option value="en">EN</option>
            </select>
          </div>
        </header>
        {error && (
          <section role="alert">
            {t(
              "Sauvegarde impossible. Exportez avant de recharger.",
              "Cannot save. Export before reloading.",
            )}{" "}
            {error}
            <button onClick={() => backup(s)}>Export</button>
          </section>
        )}
        <div className={s.quiet ? "body quiet" : "body"}>
          {s.community && (
            <p>
              {t("Cours non officiel", "Unofficial course")} · {p.id}
            </p>
          )}
          {path === "/play" || l ? (
            <Work
              key={path + "-" + (l ? s.cursor[l.id] : 0)}
              l={l}
              item={item}
              s={s}
              edit={edit}
              leave={() => {
                const future =
                  all.find((a) => !finished(latest.current, a)) ?? all[0];
                show(p.modules.findIndex((m) => m.lessons.includes(future)));
                nav(mode === "item" ? "/review" : "/");
              }}
            />
          ) : path === "/" ? (
            <div className="grid">
              <div>
                <div className="between heading">
                  <h1>{t("Mon parcours", "My path")}</h1>
                  <label className="picker">
                    {t("Module", "Module")} {index + 1} / {p.modules.length}
                    <ChevronDown size={17} />
                    <select
                      aria-label="Module"
                      value={index}
                      onChange={(e) => show(+e.target.value)}
                    >
                      {p.modules.map((m, i) => (
                        <option key={m.id} value={i}>
                          {i + 1}. {m.title[lang]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="hero">
                  <Landscape />
                  <div className="heroText">
                    <small>MODULE {String(index + 1).padStart(2, "0")}</small>
                    <h2>{m.title[lang]}</h2>
                    <button
                      className="primary"
                      disabled={!unlocked(s, current, p)}
                      onClick={() => open(current.id)}
                    >
                      {!unlocked(s, current, p)
                        ? t("Verrouillé", "Locked")
                        : finished(s, current)
                          ? labels[1]
                          : s.started
                            ? t("Continuer", "Continue")
                            : t("Commencer", "Start")}
                      <ArrowRight size={19} />
                    </button>
                  </div>
                </div>
                <div className="between sub">
                  <h3>{t("Étapes du module", "Module steps")}</h3>
                  <span>
                    {m.lessons.filter((l) => finished(s, l)).length} /{" "}
                    {m.lessons.length}
                  </span>
                </div>
                {m.lessons.map((l, i) => {
                  const locked = !unlocked(s, l, p),
                    done = finished(s, l),
                    hot = !locked && !done,
                    mastered =
                      done &&
                      l.exercises.every((x) => s.results[x.id]?.stage >= 3);
                  const Icon = locked
                    ? LockKeyhole
                    : mastered
                      ? Star
                      : done
                        ? Check
                        : l.project
                          ? Mountain
                          : Play;
                  return (
                    <div
                      key={l.id}
                      className={"step " + (hot ? "hot" : done ? "done" : "")}
                    >
                      <div className="node">
                        <Icon fill={hot ? "currentColor" : "none"} />
                      </div>
                      <button disabled={locked} onClick={() => open(l.id)}>
                        <div>
                          <small>
                            {l.project
                              ? t("MINI-PROJET", "MINI PROJECT")
                              : t("LEÇON ", "LESSON ") + (i + 1)}
                            {hot && s.active === l.id
                              ? " · " + t("EN COURS", "IN PROGRESS")
                              : mastered
                                ? " · " + t("MAÎTRISÉ", "MASTERED")
                                : ""}
                          </small>
                          <strong>{l.title[lang]}</strong>
                        </div>
                        <span>
                          {l.exercises.length} {t("ex.", "ex.")}
                        </span>
                        {locked ? <LockKeyhole size={17} /> : <ChevronRight />}
                      </button>
                    </div>
                  );
                })}
              </div>
              <div className="rail">
                <section>
                  <h3>
                    <Target />
                    {t("Objectif du jour", "Daily goal")}
                  </h3>
                  <div className="goal">
                    <div
                      className="ring"
                      style={{
                        background:
                          "conic-gradient(var(--mint) " +
                          Math.min(100, (minutes / s.goal) * 100) +
                          "%, var(--edge) 0)",
                      }}
                    >
                      <div>
                        <Zap fill="currentColor" />
                      </div>
                    </div>
                    <div>
                      <b>
                        {minutes} <em>/ {s.goal} min</em>
                      </b>
                      <div>{t("Temps actif", "Active time")}</div>
                    </div>
                  </div>
                  <div className="choices">
                    {([5, 10, 15, 20] as const).map((n) => (
                      <button
                        key={n}
                        aria-pressed={s.goal === n}
                        onClick={() => edit((a) => (a.goal = n))}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </section>
                <section>
                  <h3>
                    <Gift />
                    {t("Défi du jour", "Daily challenge")}
                  </h3>
                  <p>{t("Réussis une étape", "Complete one step")}</p>
                  <strong>{challenge.title[lang]}</strong>
                  <button
                    className="secondary"
                    onClick={() => open(challenge.id)}
                  >
                    {finished(s, challenge)
                      ? labels[1]
                      : t("Relever le défi", "Take the challenge")}
                    <ChevronRight size={18} />
                  </button>
                </section>
                <section>
                  <h3>
                    <Star />
                    {t("Progression", "Progress")}
                  </h3>
                  <p className="between">
                    Python{" "}
                    <strong>
                      {Math.floor(
                        (100 * all.filter((l) => finished(s, l)).length) /
                          all.length,
                      )}{" "}
                      %
                    </strong>
                  </p>
                  <progress
                    value={all.filter((l) => finished(s, l)).length}
                    max={all.length}
                  />
                  <p>
                    {all.filter((l) => finished(s, l)).length} / {all.length}{" "}
                    {t("étapes terminées", "steps complete")}
                  </p>
                </section>
              </div>
            </div>
          ) : (
            <motion.div
              key={path}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <div className="page">
                <h1>{title}</h1>
                {path === "/settings" ? (
                  <SettingsPage
                    s={s}
                    edit={edit}
                    base={base}
                    reset={(replacement) => {
                      latest.current = replacement;
                      set(replacement);
                      const course = replacement.community
                        ? replacement.custom!
                        : (replacement.official ?? base);
                      show(
                        Math.max(
                          0,
                          course.modules.findIndex((m) =>
                            m.lessons.some((l) => !finished(replacement, l)),
                          ),
                        ),
                      );
                      nav("/");
                    }}
                  />
                ) : (
                  <Reports
                    s={s}
                    p={p}
                    route={path}
                    review={(id, n) =>
                      n === undefined ? open(id) : nav("/item/" + id + "/" + n)
                    }
                  />
                )}
              </div>
            </motion.div>
          )}
        </div>
      </main>
    </MotionConfig>
  );
}
load()
  .then((start) =>
    root.render(
      <HashRouter>
        <App start={start} />
      </HashRouter>,
    ),
  )
  .catch((e) => root.render(<div role="alert">Indent · {String(e)}</div>));
