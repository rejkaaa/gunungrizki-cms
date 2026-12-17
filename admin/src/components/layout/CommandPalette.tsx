import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CornerDownLeft, FilePlus2, LogOut, Search } from "lucide-react";
import { visibleMenuGroups } from "./navigation";
import styles from "./CommandPalette.module.css";

type Command = {
  id: string;
  group: string;
  label: string;
  icon: typeof Search;
  run: () => void;
};

type Props = {
  isAdmin: boolean;
  onClose: () => void;
  onLogout: () => void;
};

export function CommandPalette({ isAdmin, onClose, onLogout }: Props) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const commands = useMemo<Command[]>(() => {
    const pages: Command[] = visibleMenuGroups(isAdmin).flatMap((group) =>
      group.items.map((item) => ({
        id: `go:${item.to}`,
        group: "Go to",
        label: item.label,
        icon: item.icon,
        run: () => navigate(item.to),
      })),
    );
    const actions: Command[] = [
      { id: "new:post", label: "New article", to: "/artikel/baru" },
      { id: "new:page", label: "New page", to: "/halaman/baru" },
      { id: "new:product", label: "New product", to: "/produk/baru" },
    ].map(({ id, label, to }) => ({
      id,
      group: "Quick actions",
      label,
      icon: FilePlus2,
      run: () => navigate(to),
    }));
    actions.push({
      id: "logout",
      group: "Quick actions",
      label: "Sign out",
      icon: LogOut,
      run: onLogout,
    });
    return [...pages, ...actions];
  }, [isAdmin, navigate, onLogout]);

  const results = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("id-ID");
    if (!term) return commands;
    return commands.filter((command) =>
      command.label.toLocaleLowerCase("id-ID").includes(term),
    );
  }, [commands, query]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>('[aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [active, results]);

  function choose(command: Command | undefined) {
    if (!command) return;
    onClose();
    command.run();
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => (results.length ? (index + 1) % results.length : 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) =>
        results.length ? (index - 1 + results.length) % results.length : 0,
      );
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(results[active]);
    }
  }

  let lastGroup = "";

  return (
    <div
      className={styles.overlay}
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-label="Search and commands"
        onKeyDown={onKeyDown}
      >
        <div className={styles.searchRow}>
          <Search size={18} aria-hidden="true" />
          <input
            ref={inputRef}
            className={styles.input}
            type="text"
            value={query}
            placeholder="Go to a page or run an action"
            aria-label="Search pages and actions"
            aria-controls="command-palette-list"
            aria-activedescendant={
              results[active] ? `cmd-${results[active].id}` : undefined
            }
            autoComplete="off"
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
          />
          <kbd className={styles.kbd}>Esc</kbd>
        </div>

        {results.length === 0 ? (
          <p className={styles.empty}>
            Tidak ada hasil untuk “{query.trim()}”.
          </p>
        ) : (
          <ul
            id="command-palette-list"
            ref={listRef}
            className={styles.list}
            role="listbox"
          >
            {results.map((command, index) => {
              const showGroup = command.group !== lastGroup;
              lastGroup = command.group;
              const Icon = command.icon;
              return (
                <li key={command.id} role="presentation">
                  {showGroup && (
                    <p className={styles.groupLabel}>{command.group}</p>
                  )}
                  <div
                    id={`cmd-${command.id}`}
                    role="option"
                    aria-selected={index === active}
                    className={`${styles.item} ${index === active ? styles.itemActive : ""}`}
                    onMouseMove={() => setActive(index)}
                    onClick={() => choose(command)}
                  >
                    <Icon size={17} aria-hidden="true" />
                    <span className={styles.itemLabel}>{command.label}</span>
                    {index === active && (
                      <CornerDownLeft size={14} aria-hidden="true" />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
