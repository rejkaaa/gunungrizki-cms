import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const adminRoot = path.join(repoRoot, "admin");
const adminRequire = createRequire(path.join(adminRoot, "package.json"));
const typescript = adminRequire("typescript");
const originalTsExtension = adminRequire.extensions[".ts"];

adminRequire.extensions[".ts"] = (loadedModule, filename) => {
  const source = typescript.sys.readFile(filename);
  const { outputText } = typescript.transpileModule(source, {
    compilerOptions: {
      module: typescript.ModuleKind.CommonJS,
      target: typescript.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
    fileName: filename,
  });
  loadedModule._compile(outputText, filename);
};

const {
  createPageBuilderSessionState,
  pageBuilderSessionReducer,
  reconcilePageBuilderSession,
} = adminRequire("./src/components/pages/page-builder/usePageBuilderSession.ts");

if (originalTsExtension) {
  adminRequire.extensions[".ts"] = originalTsExtension;
} else {
  delete adminRequire.extensions[".ts"];
}

function makeLayout(...sections) {
  return {
    version: 2,
    sections: sections.map(({ id, blocks = [] }) => ({ id, blocks })),
  };
}

const block = (id) => ({ id });

test("initial session targets the first section and starts on canvas", () => {
  const state = createPageBuilderSessionState(makeLayout({ id: "section-a" }));

  assert.equal(state.activeSectionId, "section-a");
  assert.deepEqual(state.settingsTarget, {
    sectionId: "section-a",
    blockId: null,
  });
  assert.equal(state.view, "canvas");
});

test("selecting a block updates selection, active section, and inspector target", () => {
  const state = pageBuilderSessionReducer(
    createPageBuilderSessionState(makeLayout({ id: "section-a" })),
    { type: "select-block", sectionId: "section-b", blockId: "block-b" },
  );

  assert.deepEqual(state.selected, {
    sectionId: "section-b",
    blockId: "block-b",
  });
  assert.equal(state.activeSectionId, "section-b");
  assert.deepEqual(state.settingsTarget, {
    sectionId: "section-b",
    blockId: "block-b",
  });
});

test("blank click inside a section opens its settings and outside closes the inspector", () => {
  const layout = makeLayout({ id: "section-a" }, { id: "section-b" });
  let state = createPageBuilderSessionState(layout);
  state = pageBuilderSessionReducer(state, {
    type: "select-block",
    sectionId: "section-a",
    blockId: "block-a",
  });
  state = pageBuilderSessionReducer(state, {
    type: "blank-canvas",
    sectionId: "section-b",
  });

  assert.equal(state.selected, null);
  assert.equal(state.activeSectionId, "section-b");
  assert.deepEqual(state.settingsTarget, {
    sectionId: "section-b",
    blockId: null,
  });

  state = pageBuilderSessionReducer(state, {
    type: "blank-canvas",
    sectionId: null,
  });
  assert.equal(state.selected, null);
  assert.equal(state.settingsTarget, null);
  assert.equal(state.activeSectionId, "section-b");
});

test("reconciliation falls back to section settings when a targeted block disappears", () => {
  const original = makeLayout({ id: "section-a", blocks: [block("block-a")] });
  let state = createPageBuilderSessionState(original);
  state = pageBuilderSessionReducer(state, {
    type: "select-block",
    sectionId: "section-a",
    blockId: "block-a",
  });

  state = reconcilePageBuilderSession(
    state,
    makeLayout({ id: "section-a" }),
  );
  assert.equal(state.selected, null);
  assert.deepEqual(state.settingsTarget, {
    sectionId: "section-a",
    blockId: null,
  });

  const restored = reconcilePageBuilderSession(state, original);
  assert.equal(restored.selected, null);
  assert.deepEqual(restored.settingsTarget, {
    sectionId: "section-a",
    blockId: null,
  });
});

test("reconciliation clears removed section targets and chooses a surviving active section", () => {
  const layout = makeLayout(
    { id: "section-a", blocks: [block("block-a")] },
    { id: "section-b", blocks: [block("block-b")] },
  );
  let state = createPageBuilderSessionState(layout);
  state = pageBuilderSessionReducer(state, {
    type: "select-block",
    sectionId: "section-b",
    blockId: "block-b",
  });

  state = reconcilePageBuilderSession(
    state,
    makeLayout({ id: "section-a", blocks: [block("block-a")] }),
  );
  assert.equal(state.selected, null);
  assert.equal(state.settingsTarget, null);
  assert.equal(state.activeSectionId, "section-a");
});

test("preview closes transient overlays and restores the canvas context", () => {
  let state = createPageBuilderSessionState(
    makeLayout({ id: "section-a", blocks: [block("block-a")] }),
  );
  state = pageBuilderSessionReducer(state, {
    type: "select-block",
    sectionId: "section-a",
    blockId: "block-a",
  });
  state = pageBuilderSessionReducer(state, {
    type: "open-library",
    sectionId: "section-a",
  });
  state = pageBuilderSessionReducer(state, { type: "open-gallery" });

  const preview = pageBuilderSessionReducer(state, {
    type: "enter-view",
    view: "mobile-preview",
  });
  assert.equal(preview.view, "mobile-preview");
  assert.equal(preview.toolDialogOpen, false);
  assert.equal(preview.galleryOpen, false);
  assert.deepEqual(preview.selected, state.selected);
  assert.equal(preview.activeSectionId, state.activeSectionId);
  assert.deepEqual(preview.settingsTarget, state.settingsTarget);

  const canvas = pageBuilderSessionReducer(preview, {
    type: "enter-view",
    view: "canvas",
  });
  assert.equal(canvas.view, "canvas");
  assert.deepEqual(canvas.selected, state.selected);
  assert.equal(canvas.activeSectionId, state.activeSectionId);
  assert.deepEqual(canvas.settingsTarget, state.settingsTarget);
  assert.equal(canvas.toolDialogOpen, false);
  assert.equal(canvas.galleryOpen, false);
});
