import { createRoot } from "react-dom/client";
import { ArticleEditor } from "./editor";

const root = document.getElementById("root");
const file = root?.dataset.markdown;

if (root && file) {
  createRoot(root).render(<ArticleEditor file={file} />);
}
