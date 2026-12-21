import frame from "./frame.js?raw";
import worker from "./python.js?raw";

async function assets() {
  const local = async (name: string) => {
    const response = await fetch(
      new URL("./python/0.29.5/" + name, document.baseURI),
    );
    if (!response.ok) throw Error(name + " " + response.status);
    return response;
  };
  const [bootstrap, asm, wasm, zip, lock] = await Promise.all([
    local("pyodide.js").then((r) => r.text()),
    local("pyodide.asm.js").then((r) => r.text()),
    local("pyodide.asm.wasm").then((r) => r.arrayBuffer()),
    local("python_stdlib.zip").then((r) => r.arrayBuffer()),
    local("pyodide-lock.json").then((r) => r.text()),
  ]);
  return { source: [bootstrap, asm, worker].join("\n"), wasm, zip, lock };
}

let cached: ReturnType<typeof assets> | undefined;
type Result = { out: string; error: string };
export async function run(
  code: string,
  input: string[] = [],
  signal?: AbortSignal,
  timeout = 3000,
): Promise<Result> {
  if (
    typeof code !== "string" ||
    code.length > 32768 ||
    !Array.isArray(input) ||
    input.length > 256 ||
    input.some((line) => typeof line !== "string" || line.length > 1024) ||
    input.join("\n").length > 16384 ||
    !Number.isFinite(timeout) ||
    timeout <= 0 ||
    timeout > 10000
  )
    return { out: "", error: "InputLimitError" };
  if (signal?.aborted) return { out: "", error: "AbortError" };
  return new Promise((resolve) => {
    const sandbox = document.createElement("iframe");
    sandbox.hidden = true;
    sandbox.sandbox.add("allow-scripts");
    const { port1, port2 } = new MessageChannel();
    let done = false;
    const finish = (error: string, out = "") => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      signal?.removeEventListener("abort", stop);
      port1.close();
      sandbox.remove();
      resolve({ out, error });
    };
    const stop = () => finish("AbortError");
    let timer = setTimeout(() => finish("AssetTimeoutError"), 30000);
    signal?.addEventListener("abort", stop, { once: true });
    port1.onmessage = ({ data }) => {
      if (
        typeof data?.out !== "string" ||
        typeof data?.error !== "string" ||
        data.out.length > 8192 ||
        data.error.length > 8192
      )
        return finish("ProtocolError");
      finish(data.error, data.out);
    };
    sandbox.onload = async () => {
      try {
        cached ??= assets().catch((e) => {
          cached = undefined;
          throw e;
        });
        const { source, ...binaries } = await cached;
        if (done) return;
        clearTimeout(timer);
        timer = setTimeout(() => finish("TimeoutError"), timeout);
        sandbox.contentWindow?.postMessage(
          { source, request: { ...binaries, code, input } },
          "*",
          [port2],
        );
      } catch (e) {
        finish(String(e));
      }
    };
    const policy =
      "default-src 'none'; script-src 'sha256-bhecWRd7I5q9PaRp6lCkiQOttDoQirJ2MQekbDMuhTU=' 'wasm-unsafe-eval'; worker-src blob:; connect-src 'none'; base-uri 'none'";
    sandbox.srcdoc = `<meta http-equiv="Content-Security-Policy" content="${policy}"><script>${frame}</script>`;
    document.body.append(sandbox);
  });
}
