import { useCallback, useLayoutEffect, useReducer } from "react";
import type { PageLayoutEditorData } from "@/features/pages/page-layout";

export type PageBuilderSelection = {
  sectionId: string;
  blockId: string;
};

export type PageBuilderInspectorTarget = {
  sectionId: string;
  blockId: string | null;
};

export type PageBuilderView =
  | "canvas"
  | "desktop-preview"
  | "mobile-preview";

export type PageBuilderSessionState = {
  selected: PageBuilderSelection | null;
  /** Blok lain di section yang sama yang ikut terpilih (Shift/Ctrl+klik). `selected` adalah jangkarnya. */
  extraSelectedIds: string[];
  activeSectionId: string | null;
  settingsTarget: PageBuilderInspectorTarget | null;
  view: PageBuilderView;
  toolDialogOpen: boolean;
  galleryOpen: boolean;
};

type SessionAction =
  | { type: "set-active-section"; sectionId: string }
  | { type: "select-block"; sectionId: string; blockId: string }
  | { type: "toggle-block"; sectionId: string; blockId: string }
  | { type: "select-blocks"; sectionId: string; blockIds: string[] }
  | { type: "open-section-settings"; sectionId: string }
  | { type: "show-section-settings"; sectionId: string }
  | { type: "target-section"; sectionId: string }
  | { type: "blank-canvas"; sectionId: string | null }
  | { type: "escape" }
  | { type: "open-library"; sectionId?: string }
  | { type: "close-library" }
  | { type: "open-gallery" }
  | { type: "close-gallery" }
  | { type: "enter-view"; view: PageBuilderView }
  | { type: "reconcile-layout"; layout: PageLayoutEditorData };

function findSection(layout: PageLayoutEditorData, sectionId: string) {
  return layout.sections.find((section) => section.id === sectionId);
}

function hasBlock(
  layout: PageLayoutEditorData,
  sectionId: string,
  blockId: string,
) {
  return Boolean(
    findSection(layout, sectionId)?.blocks.some((block) => block.id === blockId),
  );
}

export function createPageBuilderSessionState(
  layout: PageLayoutEditorData,
): PageBuilderSessionState {
  const firstSectionId = layout.sections[0]?.id ?? null;
  return {
    selected: null,
    extraSelectedIds: [],
    activeSectionId: firstSectionId,
    settingsTarget: firstSectionId
      ? { sectionId: firstSectionId, blockId: null }
      : null,
    view: "canvas",
    toolDialogOpen: false,
    galleryOpen: false,
  };
}

export function reconcilePageBuilderSession(
  state: PageBuilderSessionState,
  layout: PageLayoutEditorData,
): PageBuilderSessionState {
  const activeSectionId = state.activeSectionId &&
    findSection(layout, state.activeSectionId)
    ? state.activeSectionId
    : layout.sections[0]?.id ?? null;

  let selected = state.selected;
  if (
    selected &&
    !hasBlock(layout, selected.sectionId, selected.blockId)
  ) {
    selected = null;
  }

  const extraSelectedIds = selected
    ? state.extraSelectedIds.filter((id) => hasBlock(layout, selected!.sectionId, id))
    : [];
  const extraChanged =
    extraSelectedIds.length !== state.extraSelectedIds.length;

  let settingsTarget = state.settingsTarget;
  if (settingsTarget && !findSection(layout, settingsTarget.sectionId)) {
    settingsTarget = null;
  } else if (
    settingsTarget?.blockId &&
    !hasBlock(layout, settingsTarget.sectionId, settingsTarget.blockId)
  ) {
    settingsTarget = {
      sectionId: settingsTarget.sectionId,
      blockId: null,
    };
    selected = null;
  }

  if (
    activeSectionId === state.activeSectionId &&
    selected === state.selected &&
    settingsTarget === state.settingsTarget &&
    !extraChanged
  ) {
    return state;
  }

  return {
    ...state,
    activeSectionId,
    selected,
    extraSelectedIds,
    settingsTarget,
  };
}

export function pageBuilderSessionReducer(
  state: PageBuilderSessionState,
  action: SessionAction,
): PageBuilderSessionState {
  switch (action.type) {
    case "set-active-section":
      return state.activeSectionId === action.sectionId
        ? state
        : { ...state, activeSectionId: action.sectionId };
    case "toggle-block": {
      if (!state.selected || state.selected.sectionId !== action.sectionId) {
        return {
          ...state,
          activeSectionId: action.sectionId,
          selected: { sectionId: action.sectionId, blockId: action.blockId },
          extraSelectedIds: [],
          settingsTarget: { sectionId: action.sectionId, blockId: action.blockId },
        };
      }
      const current = [state.selected.blockId, ...state.extraSelectedIds];
      const next = current.includes(action.blockId)
        ? current.filter((id) => id !== action.blockId)
        : [...current, action.blockId];
      if (next.length === 0) {
        return {
          ...state,
          selected: null,
          extraSelectedIds: [],
          settingsTarget: { sectionId: action.sectionId, blockId: null },
        };
      }
      return {
        ...state,
        selected: { sectionId: action.sectionId, blockId: next[0] },
        extraSelectedIds: next.slice(1),
        settingsTarget: {
          sectionId: action.sectionId,
          blockId: next.length === 1 ? next[0] : null,
        },
      };
    }
    case "select-blocks": {
      if (action.blockIds.length === 0) return state;
      return {
        ...state,
        activeSectionId: action.sectionId,
        selected: { sectionId: action.sectionId, blockId: action.blockIds[0] },
        extraSelectedIds: action.blockIds.slice(1),
        settingsTarget: {
          sectionId: action.sectionId,
          blockId: action.blockIds.length === 1 ? action.blockIds[0] : null,
        },
      };
    }
    case "select-block":
      return {
        ...state,
        activeSectionId: action.sectionId,
        selected: { sectionId: action.sectionId, blockId: action.blockId },
        extraSelectedIds: [],
        settingsTarget: { sectionId: action.sectionId, blockId: action.blockId },
      };
    case "open-section-settings":
      return {
        ...state,
        activeSectionId: action.sectionId,
        selected: null,
        extraSelectedIds: [],
        settingsTarget: { sectionId: action.sectionId, blockId: null },
      };
    case "show-section-settings":
      return {
        ...state,
        selected: null,
        extraSelectedIds: [],
        settingsTarget: { sectionId: action.sectionId, blockId: null },
      };
    case "target-section":
      return {
        ...state,
        settingsTarget: { sectionId: action.sectionId, blockId: null },
      };
    case "blank-canvas":
      return action.sectionId
        ? {
            ...state,
            activeSectionId: action.sectionId,
            selected: null,
            extraSelectedIds: [],
            settingsTarget: { sectionId: action.sectionId, blockId: null },
          }
        : { ...state, selected: null, extraSelectedIds: [], settingsTarget: null };
    case "escape":
      if (state.toolDialogOpen) {
        return { ...state, toolDialogOpen: false };
      }
      if (state.galleryOpen) {
        return { ...state, galleryOpen: false };
      }
      if (
        state.settingsTarget &&
        (state.settingsTarget.blockId || state.extraSelectedIds.length > 0)
      ) {
        return {
          ...state,
          selected: null,
          extraSelectedIds: [],
          settingsTarget: {
            sectionId: state.settingsTarget.sectionId,
            blockId: null,
          },
        };
      }
      return {
        ...state,
        selected: null,
        extraSelectedIds: [],
        settingsTarget: state.activeSectionId
          ? { sectionId: state.activeSectionId, blockId: null }
          : null,
      };
    case "open-library":
      return {
        ...state,
        ...(action.sectionId ? { activeSectionId: action.sectionId } : {}),
        toolDialogOpen: true,
      };
    case "close-library":
      return state.toolDialogOpen ? { ...state, toolDialogOpen: false } : state;
    case "open-gallery":
      return state.galleryOpen ? state : { ...state, galleryOpen: true };
    case "close-gallery":
      return state.galleryOpen ? { ...state, galleryOpen: false } : state;
    case "enter-view":
      return action.view === "canvas"
        ? { ...state, view: "canvas" }
        : {
            ...state,
            view: action.view,
            toolDialogOpen: false,
            galleryOpen: false,
          };
    case "reconcile-layout":
      return reconcilePageBuilderSession(state, action.layout);
  }
}

export function usePageBuilderSession(layout: PageLayoutEditorData) {
  const [state, dispatch] = useReducer(
    pageBuilderSessionReducer,
    layout,
    createPageBuilderSessionState,
  );

  useLayoutEffect(() => {
    dispatch({ type: "reconcile-layout", layout });
  }, [layout]);

  const setActiveSection = useCallback((sectionId: string) => {
    dispatch({ type: "set-active-section", sectionId });
  }, []);
  const selectBlock = useCallback((sectionId: string, blockId: string) => {
    dispatch({ type: "select-block", sectionId, blockId });
  }, []);
  const toggleBlock = useCallback((sectionId: string, blockId: string) => {
    dispatch({ type: "toggle-block", sectionId, blockId });
  }, []);
  const selectBlocks = useCallback((sectionId: string, blockIds: string[]) => {
    dispatch({ type: "select-blocks", sectionId, blockIds });
  }, []);
  const openSectionSettings = useCallback((sectionId: string) => {
    dispatch({ type: "open-section-settings", sectionId });
  }, []);
  const showSectionSettings = useCallback((sectionId: string) => {
    dispatch({ type: "show-section-settings", sectionId });
  }, []);
  const targetSection = useCallback((sectionId: string) => {
    dispatch({ type: "target-section", sectionId });
  }, []);
  const blankCanvasClick = useCallback((sectionId: string | null) => {
    dispatch({ type: "blank-canvas", sectionId });
  }, []);
  const escape = useCallback(() => dispatch({ type: "escape" }), []);
  const openLibrary = useCallback((sectionId?: string) => {
    dispatch({ type: "open-library", sectionId });
  }, []);
  const closeLibrary = useCallback(() => dispatch({ type: "close-library" }), []);
  const openGallery = useCallback(() => dispatch({ type: "open-gallery" }), []);
  const closeGallery = useCallback(() => dispatch({ type: "close-gallery" }), []);
  const enterView = useCallback((view: PageBuilderView) => {
    dispatch({ type: "enter-view", view });
  }, []);

  return {
    ...state,
    setActiveSection,
    selectBlock,
    toggleBlock,
    selectBlocks,
    openSectionSettings,
    showSectionSettings,
    targetSection,
    blankCanvasClick,
    escape,
    openLibrary,
    closeLibrary,
    openGallery,
    closeGallery,
    enterView,
  };
}
