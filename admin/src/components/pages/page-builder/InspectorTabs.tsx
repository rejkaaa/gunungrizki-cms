import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";

/**
 * Tab inspector yang sama untuk semua jenis blok: navigasi panah kiri/kanan, Home/End,
 * dan hanya tab terpilih yang masuk urutan Tab.
 */
export function InspectorTabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
  trailing,
}: {
  tabs: readonly (readonly [T, string])[];
  value: T;
  onChange: (tab: T) => void;
  label: string;
  trailing?: ReactNode;
}) {
  const uid = useId();
  const listRef = useRef<HTMLDivElement>(null);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = tabs.findIndex(([tab]) => tab === value);
    let next: number;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else return;
    event.preventDefault();
    onChange(tabs[next][0]);
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    buttons?.[next]?.focus();
  };

  return (
    <div
      ref={listRef}
      className="page-builder-image-inspector-tabs"
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
    >
      {tabs.map(([tab, title]) => (
        <button
          type="button"
          role="tab"
          id={`${uid}-${tab}`}
          key={tab}
          aria-selected={value === tab}
          tabIndex={value === tab ? 0 : -1}
          onClick={() => onChange(tab)}
        >
          {title}
        </button>
      ))}
      {trailing}
    </div>
  );
}
