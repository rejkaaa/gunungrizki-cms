import { Mark } from "@tiptap/core";

// Subscript and superscript marks. The public sanitizer already allows <sub> and <sup>.
export const Subscript = Mark.create({
  name: "subscript",
  excludes: "superscript",
  parseHTML: () => [{ tag: "sub" }, { style: "vertical-align=sub" }],
  renderHTML: ({ HTMLAttributes }) => ["sub", HTMLAttributes, 0],
});

export const Superscript = Mark.create({
  name: "superscript",
  excludes: "subscript",
  parseHTML: () => [{ tag: "sup" }, { style: "vertical-align=super" }],
  renderHTML: ({ HTMLAttributes }) => ["sup", HTMLAttributes, 0],
});
