import { ParagraphPlugin, PlateElement, type PlateElementProps } from "platejs/react";
import {
  BasicBlocksPlugin,
  BasicMarksPlugin,
} from "@platejs/basic-nodes/react";
import {
  CodeBlockPlugin,
  CodeLinePlugin,
} from "@platejs/code-block/react";
import { LinkPlugin } from "@platejs/link/react";
import { ListPlugin } from "@platejs/list-classic/react";
import { MarkdownPlugin } from "@platejs/markdown";
import {
  TableCellHeaderPlugin,
  TableCellPlugin,
  TablePlugin,
  TableRowPlugin,
} from "@platejs/table/react";
import remarkGfm from "remark-gfm";

function element(tag: keyof HTMLElementTagNameMap) {
  return function TaggedElement(props: PlateElementProps) {
    return <PlateElement {...props} as={tag} />;
  };
}

function TableElement({ children, ...props }: PlateElementProps) {
  return (
    <PlateElement {...props}>
      <table>
        <tbody>{children}</tbody>
      </table>
    </PlateElement>
  );
}

export const plugins = [
  ParagraphPlugin.withComponent(element("p")),
  BasicBlocksPlugin,
  BasicMarksPlugin,
  ListPlugin,
  CodeBlockPlugin,
  CodeLinePlugin.withComponent(element("div")),
  LinkPlugin.withComponent(element("a")),
  TablePlugin.withComponent(TableElement),
  TableRowPlugin.withComponent(element("tr")),
  TableCellPlugin.withComponent(element("td")),
  TableCellHeaderPlugin.withComponent(element("th")),
  MarkdownPlugin.configure({
    options: {
      remarkPlugins: [remarkGfm],
      remarkStringifyOptions: {
        bullet: "-",
        emphasis: "*",
      },
    },
  }),
];
