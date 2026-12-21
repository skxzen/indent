import { useEffect, useRef } from "react";
import * as monaco from "monaco-editor/esm/vs/editor/editor.api.js";
import "monaco-editor/esm/vs/basic-languages/python/python.contribution.js";
import Worker from "monaco-editor/esm/vs/editor/editor.worker.js?worker";

self.MonacoEnvironment = { getWorker: () => new Worker() };
type Props = {
  value: string;
  light: boolean;
  change: (v: string) => void;
  execute: (value: string) => void;
};
export default function Editor(props: Props) {
  const node = useRef<HTMLDivElement>(null),
    editor = useRef<monaco.editor.IStandaloneCodeEditor | null>(null),
    current = useRef(props);
  current.current = props;
  useEffect(() => {
    const e = monaco.editor.create(node.current!, {
      language: "python",
      value: current.current.value,
      ariaLabel: "Python",
      automaticLayout: true,
      tabSize: 4,
      tabFocusMode: true,
      wordWrap: "on",
      minimap: { enabled: false },
      fontSize: 16,
      lineNumbersMinChars: 3,
      scrollBeyondLastLine: false,
      padding: { top: 14 },
    });
    editor.current = e;
    e.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () =>
      current.current.execute(e.getValue()),
    );
    e.onDidChangeModelContent(() => {
      const v = e.getValue();
      if (v.length > 16384) e.setValue(v.slice(0, 16384));
      else if (v !== current.current.value) current.current.change(v);
    });
    return () => {
      const model = e.getModel();
      e.dispose();
      model?.dispose();
    };
  }, []);
  useEffect(
    () => monaco.editor.setTheme(props.light ? "vs" : "vs-dark"),
    [props.light],
  );
  useEffect(() => {
    if (editor.current?.getValue() !== props.value)
      editor.current?.setValue(props.value);
  }, [props.value]);
  return <div ref={node} className="editor" />;
}
