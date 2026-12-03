import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import Module from "node:module";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (relativePath) =>
  readFileSync(path.join(repoRoot, relativePath), "utf8");
const contractFixture = JSON.parse(
  read("scripts/fixtures/page-layout-contract-v1.json"),
);

const adminLayout = read("admin/src/features/pages/page-layout.ts");
const apiLayout = read("api/src/modules/pages/page-layout.util.ts");
const webLayout = read("web/src/lib/page-layout.ts");
const toolUtils = read("admin/src/components/pages/page-builder/block-utils.tsx");
const blockModel = read("admin/src/components/pages/page-builder/block-model.ts");
const drawer = read("admin/src/components/pages/page-builder/BlockLibraryDrawer.tsx");
const pageBuilder = read("admin/src/components/pages/PageBuilder.tsx");
const editorBlock = read("admin/src/components/pages/page-builder/EditorBlock.tsx");
const sectionSettings = read("admin/src/components/pages/page-builder/SectionSettingsDialog.tsx");
const newBlockInspector = read("admin/src/components/pages/page-builder/new-block-inspector.tsx");
const publicRenderer = read("web/src/components/page-layout/PageLayoutRenderer.tsx");
const pagesService = read("api/src/modules/pages/pages.service.ts");

function readStringArray(source, name) {
  const match = source.match(
    new RegExp(
      `export\\s+const\\s+${name}\\s*=\\s*\\[([\\s\\S]*?)\\]\\s+as\\s+const`,
    ),
  );
  assert.ok(match, `Could not find exported ${name} array`);
  return [...match[1].matchAll(/["']([^"']+)["']/g)].map((item) => item[1]);
}

function sorted(values) {
  return [...values].sort();
}

const adminTypes = readStringArray(adminLayout, "PAGE_BLOCK_TYPES");
const activeTypes = readStringArray(adminLayout, "ACTIVE_BLOCK_TYPES");
const legacyTypes = readStringArray(adminLayout, "LEGACY_BLOCK_TYPES");
const apiTypes = readStringArray(apiLayout, "PAGE_BLOCK_TYPES");
const webTypeUnion = webLayout.match(
  /export\s+type\s+PageBlockType\s*=([\s\S]*?);/,
);
assert.ok(webTypeUnion, "Could not find web PageBlockType union");
const webTypes = [...webTypeUnion[1].matchAll(/["']([^"']+)["']/g)].map(
  (item) => item[1],
);

const expectedActiveTypes = [
  "text",
  "image",
  "button",
  "video",
  "pdf-viewer",
  "office-locations",
  "form",
  "line",
  "shape",
  "accordion",
  "feature-card",
  "callout",
  "article-feed",
  "company-history",
];
const expectedLegacyTypes = ["heading", "split", "cta", "gallery", "spacer"];

test("Admin, API, and web agree on persisted block kinds", () => {
  assert.deepEqual(sorted(apiTypes), sorted(adminTypes));
  assert.deepEqual(sorted(webTypes), sorted(adminTypes));
});

test("active and legacy kinds form the reviewed lifecycle partition", () => {
  assert.deepEqual(sorted(activeTypes), sorted(expectedActiveTypes));
  assert.deepEqual(sorted(legacyTypes), sorted(expectedLegacyTypes));
  assert.equal(new Set([...activeTypes, ...legacyTypes]).size, adminTypes.length);
  assert.deepEqual(sorted([...activeTypes, ...legacyTypes]), sorted(adminTypes));
});

test("tool definitions retain defaults and editor labels for all saved kinds", () => {
  const start = toolUtils.indexOf("export const TOOL_DEFINITIONS: ToolDefinition[] = [");
  const end = toolUtils.indexOf("\n];", start);
  assert.notEqual(start, -1, "Could not find TOOL_DEFINITIONS");
  assert.notEqual(end, -1, "Could not find end of TOOL_DEFINITIONS");
  const definitionTypes = [
    ...toolUtils
      .slice(start, end)
      .matchAll(/\btype:\s*["']([^"']+)["']/g),
  ]
    .map((item) => item[1])
    .filter((type) => adminTypes.includes(type));
  assert.deepEqual(sorted(new Set(definitionTypes)), sorted(adminTypes));
  assert.match(toolUtils, /ACTIVE_BLOCK_TYPES\.map\(\(type\)\s*=>\s*\(\{ \.\.\.TOOL_BY_TYPE\[type\], type \}\)\)/);
});

test("CMS creation paths accept active kinds only and Hero uses text H1", () => {
  assert.match(blockModel, /type:\s*ActivePageBlockType/);
  assert.match(drawer, /onAddBlock:\s*\(type:\s*ActivePageBlockType\)/);
  assert.match(drawer, /blockFactory:\s*\(type:\s*ActivePageBlockType/);
  assert.match(drawer, /ACTIVE_TOOLS\.map/);
  assert.match(drawer, /place\(add\("text"\),\s*1,\s*1/);
  assert.match(drawer, /<h1>Solusi keuangan untuk kebutuhan Anda<\/h1>/);
  assert.doesNotMatch(drawer, /add\("(?:heading|split|cta|gallery|spacer)"\)/);
  assert.match(pageBuilder, /const addBlock = \(type:\s*ActivePageBlockType\)/);
});

test("legacy blocks cannot be duplicated from keyboard or editor actions", () => {
  assert.match(pageBuilder, /isLegacyPageBlockType\(original\.component\)/);
  assert.equal([...editorBlock.matchAll(/onDuplicate\(\)/g)].length, 1);
  assert.match(editorBlock, /component === "text"\s*\?/);
});

test("every persisted kind retains API sanitization and editor canvas handling", () => {
  const sanitizerCases = new Set(
    [...apiLayout.matchAll(/case\s+["']([^"']+)["']\s*:/g)].map(
      (item) => item[1],
    ),
  );
  for (const type of adminTypes) {
    assert.ok(sanitizerCases.has(type), `Missing API sanitizer case for ${type}`);
    assert.ok(
      editorBlock.includes(`component === "${type}"`),
      `Missing EditorBlock canvas handling for ${type}`,
    );
  }
});

test("every persisted kind retains a public render and inspector route", () => {
  for (const type of adminTypes.filter((item) => item !== "spacer")) {
    assert.ok(
      publicRenderer.includes(`component === "${type}"`),
      `Missing public renderer branch for ${type}`,
    );
    assert.ok(
      pageBuilder.includes(`"${type}"`) ||
        sectionSettings.includes(`"${type}"`) ||
        newBlockInspector.includes(`"${type}"`),
      `Missing CMS inspector route for ${type}`,
    );
  }
  const fallbackRoute = pageBuilder.match(
    /!\s*\[([\s\S]*?)\]\.includes\(settingsBlock\.component\)/,
  );
  assert.ok(fallbackRoute, "Could not find the generic inspector fallback route");
  assert.doesNotMatch(fallbackRoute[1], /["']spacer["']/);
  assert.match(publicRenderer, /className=\{styles\.spacer\}/);
});

test("company-history nested media remains connected to API validation and hydration", () => {
  assert.match(pagesService, /collectCompanyHistoryMediaIds\(block\.props\)/);
  assert.match(pagesService, /attachCompanyHistoryMedia\(/);
});

test("Admin normalization serializes a canonical payload accepted by NestJS", () => {
  const adminRoot = path.join(repoRoot, "admin");
  const apiRoot = path.join(repoRoot, "api");
  const adminRequire = createRequire(path.join(adminRoot, "package.json"));
  const apiRequire = createRequire(path.join(apiRoot, "package.json"));
  const typescript = adminRequire("typescript");
  const originalResolveFilename = Module._resolveFilename;
  const originalLoad = Module._load;
  const originalTsExtension = adminRequire.extensions[".ts"];
  const apiLayoutPath = path.join(apiRoot, "src/modules/pages/page-layout.util.ts");

  adminRequire.extensions[".ts"] = (loadedModule, filename) => {
    const source = readFileSync(filename, "utf8");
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
  Module._resolveFilename = function (request, parent, isMain, options) {
    const resolvedRequest =
      parent?.filename?.startsWith(adminRoot) && request.startsWith("@/")
        ? path.join(adminRoot, "src", request.slice(2))
        : request;
    return originalResolveFilename.call(
      this,
      resolvedRequest,
      parent,
      isMain,
      options,
    );
  };
  Module._load = function (request, parent, isMain) {
    if (
      parent?.filename === apiLayoutPath &&
      request === "../../common/utils/sanitize.util"
    ) {
      return { cleanHtml: (html) => html };
    }
    return originalLoad.call(this, request, parent, isMain);
  };

  try {
    const adminLayoutModule = adminRequire("./src/features/pages/page-layout.ts");
    const apiLayoutModule = apiRequire("./src/modules/pages/page-layout.util.ts");
    for (const version of [1, 2]) {
      for (const padding of [13, 26, 39, 0, 12, 20, 52, "26"]) {
        const input = structuredClone(contractFixture);
        input.version = version;
        input.sections[0].padding = padding;
        const expected = [13, 26, 39].includes(padding) ? padding : 13;
        assert.equal(
          adminLayoutModule.normalizePageLayout(input).sections[0].padding,
          expected,
        );
      }
    }
    const editorLayout = adminLayoutModule.normalizePageLayout(contractFixture);
    const image = editorLayout.sections[0].blocks.find(
      (block) => block.id === "contract-image",
    );
    const gallery = editorLayout.sections[0].blocks.find(
      (block) => block.id === "contract-gallery",
    );
    const feature = editorLayout.sections[0].blocks.find(
      (block) => block.id === "contract-feature",
    );
    const history = editorLayout.sections[0].blocks.find(
      (block) => block.id === "contract-history",
    );
    const mediaRecord = (id) => ({
      id,
      filename: `${id}.jpg`,
      storedName: `${id}.jpg`,
      alt: "Foto kontrak",
      width: 1200,
      height: 800,
    });

    image.props.media = mediaRecord(image.props.mediaId);
    gallery.props.mediaItems = gallery.props.mediaIds.map(mediaRecord);
    feature.props.media = mediaRecord(feature.props.mediaId);
    history.props.entries[0].media = mediaRecord(
      history.props.entries[0].mediaId,
    );

    const persistedLayout = adminLayoutModule.toPersistedPageLayout(editorLayout);
    const apiLayout = apiLayoutModule.sanitizePageLayout(persistedLayout);
    const envelope = (layout) => ({
      version: layout.version,
      sections: layout.sections.map((section) => ({
        id: section.id,
        minRows: section.minRows,
        mobileMinRows: section.mobileMinRows,
        padding: section.padding,
        themeMode: section.themeMode,
        backgroundColor: section.backgroundColor,
        color: section.color,
        blocks: section.blocks.map((block) => ({
          id: block.id,
          component: block.component,
          x: block.x,
          y: block.y,
          w: block.w,
          h: block.h,
          zIndex: block.zIndex,
          manualHeight: block.manualHeight,
          mobile: block.mobile,
        })),
      })),
    });

    assert.deepEqual(envelope(persistedLayout), envelope(apiLayout));
    assert.equal(persistedLayout.sections[0].padding, 13);
    for (const block of persistedLayout.sections[0].blocks) {
      assert.equal("media" in block.props, false);
      assert.equal("mediaItems" in block.props, false);
    }
    const persistedHistory = persistedLayout.sections[0].blocks.find(
      (block) => block.id === "contract-history",
    );
    assert.equal("media" in persistedHistory.props.entries[0], false);
    assert.equal(
      persistedHistory.props.entries[0].mediaId,
      "44444444-4444-4444-8444-444444444444",
    );
    assert.equal(apiLayout.sections[0].blocks.find(
      (block) => block.id === "contract-image",
    ).props.mediaId, "11111111-1111-4111-8111-111111111111");
  } finally {
    Module._resolveFilename = originalResolveFilename;
    Module._load = originalLoad;
    if (originalTsExtension) {
      adminRequire.extensions[".ts"] = originalTsExtension;
    } else {
      delete adminRequire.extensions[".ts"];
    }
  }
});
