// Concatenated after the two local Pyodide classic scripts, inside an opaque worker.
self.onmessage = async ({ data: { code, input, wasm, zip, lock } }) => {
  self.onmessage = null;
  let out = "",
    error = "",
    overflow = false;
  const send = self.postMessage.bind(self);
  const append = (isError, line) => {
    const room = 8000 - out.length - error.length;
    if (room < line.length) overflow = true;
    if (isError) error += line.slice(0, room);
    else out += line.slice(0, room);
  };
  try {
    const base = "https://offline.invalid/";
    self.fetch = async (url) => {
      if (String(url) === base + "pyodide.asm.wasm")
        return new Response(wasm, {
          headers: { "Content-Type": "application/wasm" },
        });
      if (String(url) === base + "python_stdlib.zip") return new Response(zip);
      throw new Error("Offline");
    };
    const py = await loadPyodide({
      indexURL: base,
      packageBaseUrl: base,
      lockFileContents: lock,
      jsglobals: Object.create(null),
      stdin: () => input.shift(),
      stdout: (line) => append(false, line),
      stderr: (line) => append(true, line),
    });
    self.fetch = async () => {
      throw new Error("Offline");
    };
    const stream = (isError) => {
      const decoder = new TextDecoder();
      return {
        write(buffer) {
          append(isError, decoder.decode(buffer, { stream: true }));
          return buffer.length;
        },
      };
    };
    py.setStdout(stream(false));
    py.setStderr(stream(true));
    py.runPython(code);
    py.runPython("import sys; sys.stdout.flush(); sys.stderr.flush()");
  } catch (e) {
    append(true, String(e).slice(-2000));
  }
  send({ out, error: error + (overflow ? "OutputLimitError" : "") });
};
