import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";

export function Updater({ en }: { en: boolean }) {
  const [state, setState] = useState<
    "check" | "disabled" | "ready" | "busy" | "current" | "cancel" | "error"
  >("check");
  useEffect(() => {
    invoke<boolean>("updater_enabled")
      .then((enabled) => setState(enabled ? "ready" : "disabled"))
      .catch(() => setState("error"));
  }, []);
  const label = {
    check: "…",
    disabled: en
      ? "Manual updates only in this build."
      : "Mises à jour manuelles pour cette version.",
    ready: en ? "Check and download" : "Vérifier et télécharger",
    busy: en ? "Downloading… Cancel" : "Téléchargement… Annuler",
    current: en ? "Up to date." : "Application à jour.",
    cancel: en ? "Update cancelled." : "Mise à jour annulée.",
    error: en
      ? "Update failed. Check your connection or the package signature."
      : "Échec de mise à jour. Vérifiez la connexion ou la signature du paquet.",
  };
  async function handle() {
    try {
      if (state === "busy") {
        await invoke("cancel_update");
      } else {
        setState("busy");
        setState(await invoke<"cancel" | "current">("update", { en }));
      }
    } catch {
      setState("error");
    }
  }
  return (
    <section>
      <h3>{en ? "Desktop updates" : "Mises à jour du logiciel"}</h3>
      <p role="status">
        {state !== "ready" && state !== "busy" && label[state]}
      </p>
      {state !== "check" && state !== "disabled" && (
        <button type="button" onClick={handle}>
          {state === "busy" ? label.busy : label.ready}
        </button>
      )}
    </section>
  );
}

export default Updater;
