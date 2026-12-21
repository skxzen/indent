import { useState, useEffect, useRef, lazy, Suspense } from "react";
import {
  ArrowDown,
  ArrowUp,
  Lightbulb,
  Play,
  RotateCcw,
  Square,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import {
  type State,
  type Lesson,
  initial,
  grade,
  answer,
  finished,
} from "../core";
import { run } from "../runner";
const Editor = lazy(() => import("./Editor"));
export type Props = { s: State; edit: (f: (a: State) => void) => void };
export function Work({
  s,
  edit,
  l,
  item,
  leave,
}: { l?: Lesson; item?: number; leave: () => void } & Props) {
  const lang = s.lang,
    t = (a: string, b: string) => (lang === "en" ? b : a);
  const pos = item ?? (l && l.exercises[s.cursor[l.id]] ? s.cursor[l.id] : 0),
    x = l?.exercises[pos] ?? l?.exercises[0];
  const value = x ? (s.draft[x.id] ?? initial(x)) : s.play,
    code = !x || ["gap", "code", "bug"].includes(x.type);
  const feedback = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false),
    [out, log] = useState(""),
    [result, setResult] = useState<boolean>(),
    [hint, hints] = useState(0);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (result !== undefined)
      feedback.current?.scrollIntoView({ block: "nearest" });
  }, [result]);
  function change(v: string) {
    if (busy) controller.current?.abort();
    edit((a) => {
      if (x) a.draft[x.id] = v;
      else a.play = v;
    });
    setResult(undefined);
    log("");
  }
  function check(ok: boolean) {
    if (!x) return;
    edit((a) => grade(a, x.id, ok));
    setResult(ok);
  }
  async function execute(example = false, source = value) {
    if (busy) return;
    if (x && !code && !example) return check(answer(x, value));
    const c = (controller.current = new AbortController());
    setBusy(true);
    log("");
    setResult(undefined);
    const tests = example
      ? [{ input: [], out: "" }]
      : (x?.tests ?? [{ input: s.stdin ? s.stdin.split("\n") : [], out: "" }]);
    let report = "";
    try {
      for (const test of tests) {
        const r = await run(
          example ? l!.example : source,
          test.input,
          c.signal,
          x ? 3000 : 10000,
        );
        if (c.signal.aborted) {
          log(t("Exécution arrêtée", "Execution stopped"));
          return;
        }
        report +=
          (test.input.length ? "› " + test.input.join(" · ") + "\n" : "") +
          r.out +
          (r.error ? "\n" + r.error : "") +
          "\n";
        if (r.error) {
          log(
            report +
              (r.error.includes("Timeout")
                ? t(
                    "Durée dépassée. Vérifie tes boucles.",
                    "Time limit. Check your loops.",
                  )
                : t(
                    "Vérifie la ligne indiquée et les noms utilisés.",
                    "Check the indicated line and the names you used.",
                  )),
          );
          if (!example && !/Timeout|Protocol|Asset|fetch/i.test(r.error))
            check(false);
          return;
        }
        if (!example && x && r.out.trim() !== test.out.trim()) {
          log(report + t("Attendu", "Expected") + " → " + test.out);
          check(false);
          return;
        }
      }
      log(report.trimEnd() || t("(aucune sortie)", "(no output)"));
      if (!example) check(true);
    } catch (e) {
      log(String(e));
    } finally {
      setBusy(false);
    }
  }
  const ids = value.split(",").filter(Boolean);
  function move(i: number, j: number) {
    const a = [...ids];
    a.splice(j, 0, ...a.splice(i, 1));
    change(a.join(","));
  }
  const types =
    lang === "fr"
      ? {
          single: "Choix unique",
          multi: "Choix multiples",
          order: "Remise en ordre",
          gap: "Remplace ___",
          predict: "Prédiction",
          bug: "Débogage",
          code: "Écriture libre",
        }
      : {
          single: "Single choice",
          multi: "Multiple choice",
          order: "Reorder",
          gap: "Replace ___",
          predict: "Prediction",
          bug: "Debug",
          code: "Write code",
        };
  function advance() {
    if (!l) return;
    const last = pos >= l.exercises.length - 1;
    window.scrollTo(0, 0);
    edit((a) => {
      if (x) delete a.draft[x.id];
      if (item === undefined) a.cursor[l.id] = last ? 0 : pos + 1;
    });
    if (last || item !== undefined) leave();
  }
  return (
    <div className="work">
      <div className="between">
        <h1>{l?.title[lang] ?? "Playground"}</h1>
        <button aria-label={t("Quitter", "Exit")} onClick={leave}>
          <X />
        </button>
      </div>
      {l && (
        <>
          <progress max={l.exercises.length} value={pos + (result ? 1 : 0)} />
          <section>
            <p>{l.intro[lang]}</p>
            <pre>{l.example}</pre>
            <button disabled={busy} onClick={() => execute(true)}>
              <Play size={16} />
              {t("Tester l’exemple", "Run example")}
            </button>
          </section>
        </>
      )}
      <section>
        {x && l && (
          <>
            <small>
              {types[x.type]} · {t("Difficulté", "Difficulty")} {x.difficulty}/3
              · {pos + 1} / {l.exercises.length}
            </small>
            <h3>{x.prompt[lang]}</h3>
            {["multi", "single"].includes(x.type) &&
              x.options.map((o, i) => (
                <button
                  className="option"
                  key={i}
                  aria-pressed={ids.includes(String(i))}
                  onClick={() =>
                    change(
                      x.type === "single"
                        ? String(i)
                        : ids.includes(String(i))
                          ? ids.filter((k) => k !== String(i)).join(",")
                          : [...ids, String(i)].join(","),
                    )
                  }
                >
                  {String.fromCharCode(i + 65)}　{o[lang]}
                </button>
              ))}
            {x.type === "predict" && (
              <>
                <pre>{x.starter}</pre>
                <textarea
                  aria-label={types.predict}
                  maxLength={16384}
                  value={value}
                  onChange={(e) => change(e.target.value)}
                />
              </>
            )}
            {x.type === "order" &&
              ids.map((k, i) => (
                <div
                  className="row line"
                  key={k}
                  draggable
                  onDragStart={(e) =>
                    e.dataTransfer.setData("text/plain", String(i))
                  }
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    const n = Number(e.dataTransfer.getData("text/plain"));
                    if (Number.isInteger(n) && n >= 0 && n < ids.length)
                      move(n, i);
                  }}
                >
                  <code>{x.options[+k]?.[lang]}</code>
                  <button
                    aria-label={t("Monter", "Move up")}
                    disabled={!i}
                    onClick={() => move(i, i - 1)}
                  >
                    <ArrowUp />
                  </button>
                  <button
                    aria-label={t("Descendre", "Move down")}
                    disabled={i === ids.length - 1}
                    onClick={() => move(i, i + 1)}
                  >
                    <ArrowDown />
                  </button>
                </div>
              ))}
          </>
        )}
        {code && (
          <>
            <Suspense fallback="Python…">
              <Editor
                value={value}
                light={s.light}
                change={change}
                execute={(v) => execute(false, v)}
              />
            </Suspense>
            {!x && (
              <label>
                {t(
                  "Entrées simulées · une par ligne",
                  "Simulated inputs · one per line",
                )}
                <textarea
                  value={s.stdin}
                  maxLength={16384}
                  onChange={(e) => edit((a) => (a.stdin = e.target.value))}
                />
              </label>
            )}
          </>
        )}
        <div className="actions row">
          {busy ? (
            <button onClick={() => controller.current?.abort()}>
              <Square />
              {t("Arrêter", "Stop")}
            </button>
          ) : (
            <button className="primary" onClick={() => execute()}>
              {code ? (
                <>
                  <Play size={16} />
                  {t("Exécuter", "Run")}
                </>
              ) : (
                t("Vérifier", "Check")
              )}
            </button>
          )}
          {code && (
            <button disabled={busy} onClick={() => change(x ? initial(x) : "")}>
              <RotateCcw size={17} />
              {t("Réinitialiser", "Reset")}
            </button>
          )}
          {x && hint < x.hints.length && (
            <button onClick={() => hints(hint + 1)}>
              <Lightbulb size={18} />
              {t("Indice", "Hint")}
            </button>
          )}
        </div>
        {x?.hints.slice(0, hint).map((h, i) => (
          <p key={i}>{h[lang]}</p>
        ))}
        {(code || out || busy) && (
          <pre role="log">
            {busy ? t("Exécution…", "Running…") : out || "Console"}
          </pre>
        )}
        {x && l && result !== undefined && (
          <motion.div
            ref={feedback}
            role="status"
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className={result ? "yes" : "no"}
          >
            <h3>
              {result
                ? finished(s, l)
                  ? t("Étape terminée !", "Step complete!")
                  : t("Bravo !", "Well done!")
                : t("Essaie encore", "Try again")}
            </h3>
            {result ? (
              <>
                <p>{x.explanation[lang]}</p>
                <button className="primary" onClick={advance}>
                  {t("Continuer", "Continue")}
                </button>
              </>
            ) : (
              <>
                <p>{x.hints[0][lang]}</p>
                <details>
                  <summary>Solution</summary>
                  <pre>
                    {x.options.length
                      ? x.solution
                          .split(",")
                          .map((k) => x.options[+k][lang])
                          .join("\n")
                      : x.solution}
                  </pre>
                  {x.explanation[lang]}
                </details>
              </>
            )}
          </motion.div>
        )}
      </section>
    </div>
  );
}
