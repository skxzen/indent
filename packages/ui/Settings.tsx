import { useEffect, useRef, useState } from "react";
import { backup, save, serialize, native } from "../storage";
import { fresh, schema, lessons, type Pack, type State } from "../core";
import { community, verify } from "../core/packs";
import type { Props } from "./Work";
import Updater from "../../apps/desktop/Updater";

export function Offline({ s }: { s: State }) {
  const en = s.lang === "en";
  const [status, set] = useState("loading"),
    [waiting, update] = useState<ServiceWorker | null>(null);
  async function install() {
    set("loading");
    try {
      const r = await navigator.serviceWorker.register("./sw.js");
      const track = () => {
        if (r.waiting && navigator.serviceWorker.controller) update(r.waiting);
        if (r.active) set("ready");
        const w = r.installing;
        if (w)
          w.onstatechange = () => {
            if (w.state === "redundant") set("error");
            else if (w.state === "installed" || w.state === "activated")
              track();
          };
      };
      track();
      r.onupdatefound = track;
    } catch {
      set("error");
    }
  }
  useEffect(() => {
    void install();
  }, []);
  return (
    <section>
      <h3>{en ? "Offline" : "Hors ligne"}</h3>
      {status === "ready" ? (
        en ? (
          "Python and editor installed"
        ) : (
          "Python et éditeur installés"
        )
      ) : status === "loading" ? (
        en ? (
          "Downloading…"
        ) : (
          "Téléchargement…"
        )
      ) : (
        <button onClick={install}>{en ? "Retry" : "Réessayer"}</button>
      )}
      {waiting && (
        <button
          onClick={async () => {
            await save(s);
            navigator.serviceWorker.addEventListener(
              "controllerchange",
              () => location.reload(),
              { once: true },
            );
            waiting.postMessage("apply");
          }}
        >
          {en ? "Save and update" : "Sauvegarder et mettre à jour"}
        </button>
      )}
    </section>
  );
}
export function SettingsPage({
  s,
  edit,
  base,
  reset,
}: { base: Pack; reset: (state: State) => void } & Props) {
  const en = s.lang === "en",
    t = (a: string, b: string) => (en ? b : a);
  const [message, tell] = useState(""),
    [pending, preview] = useState<State>();
  const dialog = useRef<HTMLDialogElement>(null);
  const [question, ask] = useState("");
  function confirmAction(question: string) {
    const d = dialog.current!;
    ask(question);
    d.returnValue = "cancel";
    d.showModal();
    return new Promise<boolean>((resolve) => {
      d.onclose = () => resolve(d.returnValue === "ok");
    });
  }
  const key = import.meta.env.VITE_PACK_KEY,
    url = import.meta.env.VITE_PACK_URL;
  async function apply(a: State) {
    serialize(a);
    await save(a);
    reset(a);
  }
  async function attempt(f: () => Promise<void>) {
    tell("…");
    try {
      await f();
      tell("✓");
    } catch (e) {
      tell(
        t("Opération refusée · ", "Could not complete · ") +
          String(e).slice(0, 200),
      );
    }
  }
  function upload(label: string, course: boolean) {
    return (
      <label>
        {label}
        <input
          type="file"
          accept=".json"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            preview(undefined);
            void attempt(async () => {
              if (file.size > (course ? 2000000 : 8388608)) throw Error("Size");
              const data = JSON.parse(await file.text());
              if (course) {
                const custom = community(data);
                if (
                  await confirmAction(
                    t(
                      "Installer ce pack non officiel ? ",
                      "Install unofficial pack? ",
                    ) +
                      custom.id +
                      " · " +
                      lessons(custom).length,
                  )
                )
                  await apply({ ...s, custom, community: true });
              } else {
                const a = schema.parse(data);
                // Only locally verified official releases can replace the bundled curriculum.
                a.official = s.official;
                a.previous = s.previous;
                if (
                  a.custom &&
                  !lessons(a.custom).every((l) =>
                    [l.id, ...l.exercises.map((x) => x.id)].every((id) =>
                      id.startsWith("local-" + a.custom!.id + "-"),
                    ),
                  )
                )
                  throw Error("Pack IDs");
                serialize(a);
                preview(a);
              }
            });
          }}
        />
      </label>
    );
  }
  return (
    <>
      <dialog ref={dialog} aria-labelledby="question">
        <form method="dialog">
          <h3 id="question">{question}</h3>
          <div className="actions row">
            <button value="cancel">{t("Annuler", "Cancel")}</button>
            <button className="primary" value="ok">
              {t("Confirmer", "Confirm")}
            </button>
          </div>
        </form>
      </dialog>
      <section>
        <h3>{t("Préférences", "Preferences")}</h3>
        <div className="actions row">
          <button
            aria-pressed={s.light}
            onClick={() => edit((a) => (a.light = !a.light))}
          >
            {t("Thème clair", "Light theme")}
          </button>
          <button
            aria-pressed={s.quiet}
            onClick={() => edit((a) => (a.quiet = !a.quiet))}
          >
            {t("Réduire les animations", "Reduce motion")}
          </button>
          <select
            aria-label={t("Objectif", "Goal")}
            value={s.goal}
            onChange={(e) =>
              edit((a) => (a.goal = Number(e.target.value) as State["goal"]))
            }
          >
            {[5, 10, 15, 20].map((n) => (
              <option key={n} value={n}>
                {n} min
              </option>
            ))}
          </select>
        </div>
      </section>
      <div role="status">{message}</div>
      <section>
        <h3>{t("Données locales", "Local data")}</h3>
        <p>
          {t(
            "Exporte régulièrement tes progrès. Le navigateur peut effacer les données locales.",
            "Export regularly. Your browser may clear local data.",
          )}
        </p>
        <button
          onClick={() =>
            attempt(async () => {
              await backup(s);
            })
          }
        >
          {t("Exporter", "Export")} JSON
        </button>
        {upload(t("Restaurer une sauvegarde", "Restore backup"), false)}
        {pending && (
          <div>
            {pending.lang} · {pending.goal} min ·{" "}
            {Object.keys(pending.results).length} {t("résultats", "results")}
            <button
              onClick={() =>
                attempt(async () => {
                  if (
                    (await confirmAction(
                      t(
                        "Sauvegarder puis remplacer les données ?",
                        "Back up and replace data?",
                      ),
                    )) &&
                    (await backup(s))
                  )
                    await apply(pending);
                })
              }
            >
              {t("Confirmer la restauration", "Confirm restore")}
            </button>
          </div>
        )}
        <button
          onClick={() =>
            attempt(async () => {
              if (
                (await confirmAction(
                  t(
                    "Exporter puis effacer les données ?",
                    "Export and clear all data?",
                  ),
                )) &&
                (await backup(s))
              )
                await apply(fresh());
            })
          }
        >
          {t("Réinitialiser", "Reset")}
        </button>
      </section>
      <section>
        <h3>{t("Cours", "Courses")}</h3>
        <p>Python · {(s.official ?? base).version}</p>
        {key && url && (
          <button
            onClick={() =>
              attempt(async () => {
                if (
                  !/^https:\/\/[a-z\d-]+\.github\.io\//i.test(url) &&
                  !/^https:\/\/github\.com\//.test(url)
                )
                  throw Error("GitHub");
                const res = await fetch(url, {
                  cache: "no-store",
                  credentials: "omit",
                  signal: AbortSignal.timeout(15000),
                });
                if (!res.ok) throw Error(String(res.status));
                const official = await verify(
                  await res.json(),
                  key,
                  s.official ?? base,
                );
                if (
                  await confirmAction(
                    t("Installer la version ", "Install version ") +
                      official.version +
                      " ?",
                  )
                )
                  await apply({
                    ...s,
                    official,
                    previous: s.official ?? base,
                    community: false,
                  });
              })
            }
          >
            {t("Chercher une mise à jour", "Check for updates")}
          </button>
        )}
        {s.previous && (
          <button
            onClick={() =>
              attempt(() =>
                apply({
                  ...s,
                  official: s.previous,
                  previous: undefined,
                  community: false,
                }),
              )
            }
          >
            {t("Revenir à la version ", "Revert to ")}
            {s.previous.version}
          </button>
        )}
        {upload(
          t("Pack communautaire · non officiel", "Community pack · unofficial"),
          true,
        )}
        {s.custom && (
          <button
            onClick={() =>
              attempt(() => apply({ ...s, community: !s.community }))
            }
          >
            {s.community
              ? t("Cours officiel", "Official course")
              : t("Non officiel · ", "Unofficial · ") + s.custom.id}
          </button>
        )}
      </section>
      {native ? (
        <Updater en={en} />
      ) : import.meta.env.PROD ? (
        <Offline s={s} />
      ) : null}
    </>
  );
}
