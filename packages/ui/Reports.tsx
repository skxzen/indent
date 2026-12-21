import {
  day,
  finished,
  lessons,
  streak,
  xp,
  type Pack,
  type State,
} from "../core";
import { Award, Check } from "lucide-react";
export function Reports({
  s,
  p,
  route,
  review,
}: {
  s: State;
  p: Pack;
  route: string;
  review: (id: string, n?: number) => void;
}) {
  const t = (a: string, b: string) => (s.lang === "fr" ? a : b);
  const all = lessons(p),
    complete = all.filter((l) => finished(s, l)),
    points = xp(s, p);
  const items = all
    .flatMap((l) =>
      l.exercises.map((x, i) => ({ x, l, i, r: s.results[x.id] })),
    )
    .filter((v) => v.r);
  const wins = items.reduce((a, v) => a + v.r.wins, 0),
    tries = items.reduce((a, v) => a + v.r.tries, 0);
  if (route === "/review") {
    const due = items
      .filter((v) => v.r.failed || v.r.due <= day())
      .sort((a, b) => a.r.due.localeCompare(b.r.due));
    return (
      <>
        <section>
          <h3>
            {t("À revoir", "To review")} · {due.length}
          </h3>
          {!due.length && (
            <p>
              {t(
                "Tout est à jour. Les premières révisions arrivent le lendemain.",
                "All caught up. Your first reviews are due the next day.",
              )}
            </p>
          )}
          {due.map(({ l, x, i, r }) => (
            <button key={x.id} onClick={() => review(l.id, i)}>
              {l.title[s.lang]} · {i + 1}{" "}
              {r.failed
                ? t("· À corriger", "· Retry")
                : r.wins
                  ? "· +5 XP"
                  : ""}
            </button>
          ))}
        </section>
        <section>
          <h3>{t("Étapes terminées", "Completed steps")}</h3>
          {complete.map((l) => (
            <button key={l.id} onClick={() => review(l.id)}>
              {l.title[s.lang]}
            </button>
          ))}
        </section>
      </>
    );
  }
  if (route === "/awards") {
    const badges: [string, string, boolean][] = [
      [
        t("Premier pas", "First step"),
        t("Réussir un exercice", "Pass one exercise"),
        wins > 0,
      ],
      [
        t("Bâtisseur", "Builder"),
        t("Terminer un projet", "Complete a project"),
        complete.some((l) => l.project),
      ],
      [
        t("Régularité", "Consistency"),
        t("Étudier trois jours de suite", "Study three consecutive days"),
        Object.keys(s.days).some((k) => streak(s, new Date(k + "T12:00")) >= 3),
      ],
      [
        t("Mémoire vive", "Total recall"),
        t("Réussir cinq révisions dues", "Pass five due reviews"),
        items.reduce((n, v) => n + v.r.reviews.length, 0) >= 5,
      ],
      [
        t("Sommet", "Summit"),
        t("Terminer toutes les étapes", "Finish every step"),
        complete.length === all.length,
      ],
    ];
    return badges.map(([title, desc, done]) => (
      <section key={title}>
        <h3>
          <Award />
          {title}
          {done && <Check />}
        </h3>
        {desc} · {done ? t("Obtenu", "Earned") : t("À débloquer", "Locked")}
      </section>
    ));
  }
  return (
    <>
      <section>
        <h3>
          {points} XP · {t("Niveau", "Level")} {1 + Math.floor(points / 100)}
        </h3>
        <p>
          {complete.filter((l) => !l.project).length} {t("leçons", "lessons")} ·{" "}
          {complete.filter((l) => l.project).length} {t("projets", "projects")}{" "}
          · {tries ? Math.round((wins * 100) / tries) + " %" : "—"}{" "}
          {t("de précision", "accuracy")}
        </p>
        <strong>
          {Math.floor(Object.values(s.seconds).reduce((a, b) => a + b, 0) / 60)}{" "}
          min · {t("28 derniers jours", "Last 28 days")}
        </strong>
        <div className="calendar">
          {Array.from({ length: 28 }, (_, i) => day(new Date(), i - 27)).map(
            (d) => (
              <span
                className={s.days[d] ? "on" : ""}
                key={d}
                title={d + " · " + (s.days[d] || 0)}
              >
                {d.slice(8)}
              </span>
            ),
          )}
        </div>
      </section>
      <section>
        <h3>{t("Maîtrise par module", "Module mastery")}</h3>
        {p.modules.map((m) => {
          const xs = m.lessons.flatMap((l) => l.exercises),
            n = xs.filter((x) => s.results[x.id]?.stage >= 3).length;
          return (
            <div key={m.id}>
              {m.title[s.lang]} · {n}/{xs.length}
              <progress max={xs.length} value={n} />
            </div>
          );
        })}
        {t(
          "Trois révisions espacées réussies par exercice.",
          "Three successful spaced reviews per exercise.",
        )}
      </section>
    </>
  );
}
