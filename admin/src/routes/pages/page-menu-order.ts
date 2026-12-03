import type {
  HeaderMenuPosition,
  PageMenuOrderUpdate,
  PageSummary,
  ExternalMenuLinkSummary,
  StaticMenuLinkCatalogItem,
} from "@/features/pages/usePages";

export type MenuOrderScope =
  | { kind: "root-pages" }
  | { kind: "header-position"; position: HeaderMenuPosition }
  | { kind: "children"; parentId: string };

export type MenuOrderEntry =
  | { kind: "page"; page: PageSummary }
  | { kind: "static-link"; link: StaticMenuLinkCatalogItem }
  | { kind: "external-link"; link: ExternalMenuLinkSummary };

export function menuScopeForPage(page: PageSummary): MenuOrderScope {
  if (page.parentId) return { kind: "children", parentId: page.parentId };
  if (page.isMenuGroup) {
    return {
      kind: "header-position",
      position: page.headerPosition ?? "AFTER_PROFILE",
    };
  }
  return { kind: "root-pages" };
}

export function menuScopeKey(scope: MenuOrderScope) {
  if (scope.kind === "children") return `children:${scope.parentId}`;
  if (scope.kind === "header-position") return `header:${scope.position}`;
  return "root-pages";
}

export function getMenuOrderEntries(
  scope: MenuOrderScope,
  pages: readonly PageSummary[],
  catalog: readonly StaticMenuLinkCatalogItem[],
): MenuOrderEntry[] {
  if (scope.kind === "root-pages") {
    return pages
      .filter((page) => !page.isMenuGroup && !page.parentId)
      .map((page): MenuOrderEntry => ({ kind: "page", page }));
  }

  if (scope.kind === "header-position") {
    const groups = pages
      .filter(
        (page) =>
          page.isMenuGroup &&
          (page.headerPosition ?? "AFTER_PROFILE") === scope.position,
      )
      .map((page) => ({ kind: "page" as const, page }));
    const links = catalog
      .filter(
        (link) =>
          !link.groupId &&
          link.headerPosition === scope.position &&
          link.id !== null,
      )
      .map((link) => ({ kind: "static-link" as const, link }));
    return sortMenuEntries([...groups, ...links]);
  }

  const parent = pages.find((page) => page.id === scope.parentId);
  const children = (parent?.children ?? []).map((page) => ({
    kind: "page" as const,
    page,
  }));
  const links = (parent?.staticLinks ?? []).map((link) => ({
    kind: "static-link" as const,
    link,
  }));
  const externalLinks = (parent?.externalLinks ?? []).map((link) => ({
    kind: "external-link" as const,
    link,
  }));
  return sortMenuEntries([...children, ...links, ...externalLinks]);
}

export function sortMenuEntries(entries: MenuOrderEntry[]) {
  return [...entries].sort((a, b) => {
    const orderA = a.kind === "page" ? a.page.order : a.link.order;
    const orderB = b.kind === "page" ? b.page.order : b.link.order;
    const titleA = a.kind === "page" ? a.page.title : a.link.label;
    const titleB = b.kind === "page" ? b.page.title : b.link.label;
    return orderA - orderB || titleA.localeCompare(titleB, "id-ID");
  });
}

export function menuEntryKey(entry: MenuOrderEntry) {
  if (entry.kind === "page") return `PAGE:${entry.page.id}`;
  return `${entry.kind === "static-link" ? "STATIC_LINK" : "EXTERNAL_LINK"}:${entry.link.id}`;
}

export function movePageInMenuOrder(input: {
  page: PageSummary;
  pages: readonly PageSummary[];
  catalog: readonly StaticMenuLinkCatalogItem[];
  targetScope: MenuOrderScope;
  anchorKey?: string;
  side?: "before" | "after";
}): PageMenuOrderUpdate[] {
  const { page, pages, catalog, targetScope, anchorKey, side = "after" } = input;
  const sourceScope = menuScopeForPage(page);
  const sameScope = menuScopeKey(sourceScope) === menuScopeKey(targetScope);
  const sourceEntries = getMenuOrderEntries(sourceScope, pages, catalog);
  const targetEntries = sameScope
    ? sourceEntries
    : getMenuOrderEntries(targetScope, pages, catalog);
  const movingEntry: MenuOrderEntry = { kind: "page", page };
  const removeMovingPage = (entries: MenuOrderEntry[]) =>
    entries.filter((entry) => !(entry.kind === "page" && entry.page.id === page.id));
  const insertEntry = (entries: MenuOrderEntry[]) => {
    const nextEntries = removeMovingPage(entries);
    const anchorIndex = anchorKey
      ? nextEntries.findIndex((entry) => menuEntryKey(entry) === anchorKey)
      : -1;
    const insertionIndex = anchorIndex < 0
      ? nextEntries.length
      : anchorIndex + (side === "after" ? 1 : 0);
    nextEntries.splice(insertionIndex, 0, movingEntry);
    return nextEntries;
  };

  if (sameScope) {
    const nextEntries = insertEntry(targetEntries);
    return toMenuOrderUpdates(
      nextEntries,
      targetScope.kind === "children" ? targetScope.parentId : null,
    );
  }

  const sourceRemaining = removeMovingPage(sourceEntries);
  const targetNext = insertEntry(targetEntries);
  return [
    ...toMenuOrderUpdates(
      sourceRemaining,
      sourceScope.kind === "children" ? sourceScope.parentId : null,
    ),
    ...toMenuOrderUpdates(
      targetNext,
      targetScope.kind === "children" ? targetScope.parentId : null,
    ),
  ];
}

export function toMenuOrderUpdates(
  entries: readonly MenuOrderEntry[],
  parentId: string | null,
): PageMenuOrderUpdate[] {
  return entries.flatMap<PageMenuOrderUpdate>((entry, index) => {
    const order = index + 1;
    if (entry.kind === "page") {
      return [{ kind: "PAGE", id: entry.page.id, order, parentId }];
    }
    if (!entry.link.id) return [];
    return [{
      kind: entry.kind === "static-link" ? "STATIC_LINK" : "EXTERNAL_LINK",
      id: entry.link.id,
      order,
    }];
  });
}
