import { useEffect, useRef, useState } from "react";
import type { TElement, Value } from "platejs";
import { Plate, PlateContent, usePlateEditor } from "platejs/react";
import { unwrapLink, upsertLink } from "@platejs/link";
import { deserializeMd } from "@platejs/markdown";
import { plugins } from "./plugins";
import "./editor.css";

type SaveState = "idle" | "saving" | "saved" | "error";

function canonical(markdown: string) {
  return markdown.replaceAll("\u200B", " ").replaceAll("\r\n", "\n").replace(/\n+$/, "");
}

function toFile(markdown: string) {
  const text = markdown.replaceAll("\u200B", " ");
  return text.endsWith("\n") ? text : `${text}\n`;
}

function plainText(node: unknown): string {
  if (!node || typeof node !== "object") return "";
  if ("text" in node && typeof node.text === "string") return node.text;
  if (!("children" in node) || !Array.isArray(node.children)) return "";
  return node.children.map(plainText).join("");
}

function documentTitle(value: Value) {
  const heading = value.find((node) => (node as TElement).type === "h1");
  const title = plainText(heading).trim();
  return title || "Article";
}

async function readMarkdown(file: string) {
  const response = await fetch(`${file}?t=${Date.now()}`, { cache: "no-store" });
  if (!response.ok) throw new Error(String(response.status));
  return response.text();
}

async function writeMarkdown(file: string, markdown: string) {
  const response = await fetch("/api/markdown", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ file, markdown }),
  });
  if (!response.ok) throw new Error(String(response.status));
}

export function ArticleEditor({ file }: { file: string }) {
  const [initialMarkdown, setInitialMarkdown] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    readMarkdown(file)
      .then((markdown) => {
        if (!cancelled) setInitialMarkdown(markdown);
      })
      .catch(() => {
        if (!cancelled) {
          setError(
            `Не удалось прочитать ${file}. Запустите в этой папке: npm run dev`,
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [file]);

  if (error) return <p className="message">{error}</p>;
  if (initialMarkdown === null) return <p className="message">Загрузка…</p>;
  return <LoadedEditor file={file} initialMarkdown={initialMarkdown} />;
}

function LoadedEditor({
  file,
  initialMarkdown,
}: {
  file: string;
  initialMarkdown: string;
}) {
  const editor = usePlateEditor({
    plugins,
    value: (instance) =>
      deserializeMd(instance, initialMarkdown, { withoutMdx: true }),
  });
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [, setFrame] = useState(0);
  const loadedCanonical = useRef(canonical(initialMarkdown));
  const revision = useRef(0);
  const savedRevision = useRef(0);
  const applying = useRef(false);
  const userGesture = useRef(false);
  const timer = useRef<number | null>(null);

  function syncTitle() {
    document.title = documentTitle(editor.children);
  }

  function markEdited() {
    revision.current += 1;
    setFrame(revision.current);
    const revisionAtEdit = revision.current;
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      void persist(revisionAtEdit);
    }, 600);
  }

  async function persist(revisionAtRead: number) {
    const markdown = toFile(editor.api.markdown.serialize());
    if (canonical(markdown) === loadedCanonical.current) {
      savedRevision.current = revisionAtRead;
      setSaveState("saved");
      syncTitle();
      return;
    }

    setSaveState("saving");
    try {
      await writeMarkdown(file, markdown);
    } catch {
      setSaveState("error");
      return;
    }

    loadedCanonical.current = canonical(markdown);
    savedRevision.current = revisionAtRead;
    syncTitle();
    if (revision.current !== revisionAtRead) {
      void persist(revision.current);
      return;
    }
    setSaveState("saved");
  }

  function replaceDocument(markdown: string) {
    applying.current = true;
    editor.tf.setValue(
      editor.api.markdown.deserialize(markdown, { withoutMdx: true }),
    );
    applying.current = false;
    loadedCanonical.current = canonical(markdown);
    savedRevision.current = revision.current;
    syncTitle();
  }

  useEffect(() => {
    syncTitle();
    const id = window.setInterval(() => {
      if (revision.current !== savedRevision.current) return;
      readMarkdown(file)
        .then((markdown) => {
          if (revision.current !== savedRevision.current) return;
          if (canonical(markdown) === loadedCanonical.current) return;
          const scroll = window.scrollY;
          replaceDocument(markdown);
          window.scrollTo(0, scroll);
        })
        .catch(() => {});
    }, 800);
    return () => window.clearInterval(id);
  }, [editor, file]);

  function noteGesture() {
    userGesture.current = true;
  }

  function run(action: () => void) {
    noteGesture();
    action();
    markEdited();
    editor.tf.focus();
  }

  function editLink() {
    const selection = editor.selection;
    const entry = editor.api.node({ match: { type: "a" } });
    const current =
      entry && "url" in entry[0] && typeof entry[0].url === "string"
        ? entry[0].url
        : "";
    const url = window.prompt("Адрес ссылки", current || "https://");
    if (url === null) return;
    if (selection) editor.tf.select(selection);
    run(() => {
      if (!url.trim()) {
        unwrapLink(editor);
        return;
      }
      upsertLink(editor, { url: url.trim() });
    });
  }

  const blockType = editor.api.block()?.[0]?.type;

  return (
    <Plate
      editor={editor}
      onChange={() => {
        if (applying.current || !userGesture.current) return;
        markEdited();
      }}
    >
      <div className="page">
        <div className="toolbar" onMouseDown={(event) => event.preventDefault()}>
          <ToolButton label="B" title="Жирный" onPress={() => run(() => editor.tf.toggleMark("bold"))} />
          <ToolButton label="I" title="Курсив" onPress={() => run(() => editor.tf.toggleMark("italic"))} />
          <ToolButton label="Код" title="Фрагмент кода" onPress={() => run(() => editor.tf.toggleMark("code"))} />
          <ToolButton label="H1" pressed={blockType === "h1"} title="Заголовок 1" onPress={() => run(() => editor.tf.toggleBlock("h1"))} />
          <ToolButton label="H2" pressed={blockType === "h2"} title="Заголовок 2" onPress={() => run(() => editor.tf.toggleBlock("h2"))} />
          <ToolButton label="H3" pressed={blockType === "h3"} title="Заголовок 3" onPress={() => run(() => editor.tf.toggleBlock("h3"))} />
          <ToolButton label="Абзац" pressed={blockType === "p"} title="Обычный текст" onPress={() => run(() => editor.tf.toggleBlock("p"))} />
          <ToolButton label="Список" pressed={blockType === "ul"} title="Маркированный список" onPress={() => run(() => editor.tf.toggle.bulletedList())} />
          <ToolButton label="1." pressed={blockType === "ol"} title="Нумерованный список" onPress={() => run(() => editor.tf.toggle.numberedList())} />
          <ToolButton label="Ссылка" title="Ссылка" onPress={editLink} />
          <ToolButton label="Блок" pressed={blockType === "code_block"} title="Блок кода" onPress={() => run(() => editor.tf.code_block.toggle())} />
          <span className="status">{statusLabel(saveState)}</span>
          {saveState === "error" ? (
            <button type="button" onClick={() => void persist(revision.current)}>
              Повторить
            </button>
          ) : null}
        </div>
        <PlateContent
          className="article"
          onPointerDown={noteGesture}
          onKeyDown={noteGesture}
          onPaste={noteGesture}
          onDrop={noteGesture}
        />
      </div>
    </Plate>
  );
}

function statusLabel(state: SaveState) {
  if (state === "saving") return "Сохранение…";
  if (state === "saved") return "Сохранено";
  if (state === "error") return "Не удалось сохранить";
  return "";
}

function ToolButton({
  label,
  title,
  pressed,
  onPress,
}: {
  label: string;
  title: string;
  pressed?: boolean;
  onPress: () => void;
}) {
  return (
    <button type="button" title={title} aria-pressed={pressed} onClick={onPress}>
      {label}
    </button>
  );
}
