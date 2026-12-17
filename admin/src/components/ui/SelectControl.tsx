import {
  Children,
  Fragment,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Check } from "lucide-react";
import styles from "./SelectControl.module.css";

type SelectOption = {
  value: string;
  label: ReactNode;
  group?: string;
  disabled: boolean;
};

type NativeOptionProps = {
  value?: string | number;
  label?: string;
  disabled?: boolean;
  children?: ReactNode;
};

type SelectControlChangeEvent = {
  target: { value: string };
  currentTarget: { value: string };
};

type SelectControlProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "children" | "defaultValue" | "onChange" | "type" | "value"
> & {
  children?: ReactNode;
  defaultValue?: string | number;
  form?: string;
  iconOnly?: boolean;
  menuZIndex?: number;
  name?: string;
  onChange?: (event: SelectControlChangeEvent) => void;
  required?: boolean;
  triggerIcon?: ReactNode;
  value?: string | number;
};

function optionText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(optionText).join("");
  if (isValidElement<{ children?: ReactNode }>(node))
    return optionText(node.props.children);
  return "";
}

function collectOptions(children: ReactNode, group?: string): SelectOption[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement<NativeOptionProps>(child)) return [];

    if (child.type === Fragment)
      return collectOptions(child.props.children, group);
    if (child.type === "optgroup") {
      const label = child.props.label?.trim() || undefined;
      return collectOptions(child.props.children, label);
    }
    if (child.type !== "option") return [];

    const label = child.props.children ?? child.props.label ?? "";
    const value = child.props.value ?? optionText(label);
    return [
      {
        value: String(value),
        label,
        group,
        disabled: Boolean(child.props.disabled),
      },
    ];
  });
}

function firstEnabledIndex(
  options: SelectOption[],
  start = 0,
  direction: 1 | -1 = 1,
) {
  if (!options.length) return -1;
  for (let offset = 0; offset < options.length; offset += 1) {
    const index =
      (start + offset * direction + options.length) % options.length;
    if (!options[index].disabled) return index;
  }
  return -1;
}

export function SelectControl({
  children,
  className,
  defaultValue,
  disabled = false,
  form,
  iconOnly = false,
  id,
  menuZIndex,
  name,
  onChange,
  onClick,
  onKeyDown,
  required = false,
  triggerIcon,
  value,
  ...buttonProps
}: SelectControlProps) {
  const generatedId = useId();
  const triggerId = id ?? `${generatedId}-trigger`;
  const menuId = `${generatedId}-listbox`;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<Array<HTMLDivElement | null>>([]);
  const controlled = value !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState(
    String(defaultValue ?? ""),
  );
  const selectedValue = String(controlled ? value : uncontrolledValue);
  const options = useMemo(() => collectOptions(children), [children]);
  const selectedIndex = options.findIndex(
    (option) => option.value === selectedValue,
  );
  const [activeIndex, setActiveIndex] = useState(selectedIndex);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
    placement: "top" | "bottom";
  } | null>(null);
  const typeahead = useRef({ query: "", timer: 0 });
  const selectedOption =
    selectedIndex >= 0 ? options[selectedIndex] : undefined;
  const ariaLabel = buttonProps["aria-label"];
  const ariaLabelledBy = buttonProps["aria-labelledby"];

  useEffect(() => {
    if (selectedIndex >= 0 && !options[selectedIndex].disabled)
      setActiveIndex(selectedIndex);
  }, [selectedIndex, options]);

  const updateMenuPosition = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const width = Math.min(
      Math.max(rect.width, 220),
      Math.max(120, viewportWidth - 24),
    );
    const desiredHeight = Math.min(
      Math.max(options.length * 36 + 12, 48),
      280,
      viewportHeight * 0.44,
    );
    const belowSpace = viewportHeight - rect.bottom - 8;
    const aboveSpace = rect.top - 8;
    const opensBelow = belowSpace >= desiredHeight || belowSpace >= aboveSpace;
    const availableSpace = Math.max(48, opensBelow ? belowSpace : aboveSpace);
    const maxHeight = Math.min(desiredHeight, availableSpace);
    const left = Math.min(
      Math.max(12, rect.left),
      Math.max(12, viewportWidth - width - 12),
    );
    const top = opensBelow
      ? rect.bottom + 6
      : Math.max(8, rect.top - maxHeight - 6);

    setPosition({
      top,
      left,
      width,
      maxHeight,
      placement: opensBelow ? "bottom" : "top",
    });
  }, [options.length]);

  function openMenu() {
    if (disabled) return;
    updateMenuPosition();
    setActiveIndex(
      selectedIndex >= 0 && !options[selectedIndex].disabled
        ? selectedIndex
        : firstEnabledIndex(options),
    );
    setOpen(true);
  }

  function closeMenu(restoreFocus = false) {
    setOpen(false);
    if (restoreFocus)
      window.requestAnimationFrame(() => triggerRef.current?.focus());
  }

  function chooseOption(index: number) {
    const option = options[index];
    if (!option || option.disabled) return;
    if (!controlled) setUncontrolledValue(option.value);
    if (option.value !== selectedValue) {
      onChange?.({
        target: { value: option.value },
        currentTarget: { value: option.value },
      });
    }
    closeMenu(true);
  }

  function handleTriggerKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && !open) {
      event.preventDefault();
      openMenu();
    } else if ((event.key === "Enter" || event.key === " ") && !open) {
      event.preventDefault();
      openMenu();
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      closeMenu(true);
    }
  }

  function handleOptionKeyDown(
    event: ReactKeyboardEvent<HTMLDivElement>,
    index: number,
  ) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      const next = firstEnabledIndex(
        options,
        (index + direction + options.length) % options.length,
        direction,
      );
      if (next >= 0) setActiveIndex(next);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      const next =
        event.key === "Home"
          ? firstEnabledIndex(options)
          : firstEnabledIndex(options, options.length - 1, -1);
      if (next >= 0) setActiveIndex(next);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      chooseOption(index);
    } else if (event.key === "Escape") {
      event.preventDefault();
      closeMenu(true);
    } else if (event.key === "Tab") {
      closeMenu();
    } else if (
      event.key.length === 1 &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey
    ) {
      if (!options.length) return;
      event.preventDefault();
      const char = event.key.toLocaleLowerCase();
      const previous = typeahead.current.query;
      const query =
        previous.length === 1 && previous === char
          ? char
          : `${previous}${char}`;
      typeahead.current.query = query;
      window.clearTimeout(typeahead.current.timer);
      typeahead.current.timer = window.setTimeout(() => {
        typeahead.current.query = "";
      }, 700);

      for (let offset = 1; offset <= options.length; offset += 1) {
        const candidateIndex = (index + offset) % options.length;
        const candidate = options[candidateIndex];
        if (
          !candidate.disabled &&
          optionText(candidate.label)
            .trim()
            .toLocaleLowerCase()
            .startsWith(query)
        ) {
          setActiveIndex(candidateIndex);
          break;
        }
      }
    }
  }

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => {
      const activeOption = optionRefs.current[activeIndex];
      activeOption?.scrollIntoView({ block: "nearest" });
      activeOption?.focus({ preventScroll: true });
    });
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        !triggerRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      )
        setOpen(false);
    };
    const handleViewportChange = () => updateMenuPosition();

    document.addEventListener("pointerdown", handlePointerDown, true);
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);

    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", handlePointerDown, true);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [activeIndex, open, updateMenuPosition]);

  const menu =
    open && position ? (
      <div
        ref={menuRef}
        className={styles.menu}
        id={menuId}
        role="listbox"
        data-placement={position.placement}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabel ? undefined : (ariaLabelledBy ?? triggerId)}
        style={{
          top: position.top,
          left: position.left,
          width: position.width,
          maxHeight: position.maxHeight,
          zIndex: menuZIndex,
        }}
      >
        {options.map((option, index) => (
          <Fragment key={`${option.value}-${index}`}>
            {option.group && option.group !== options[index - 1]?.group && (
              <div className={styles.groupLabel} role="presentation">
                {option.group}
              </div>
            )}
            <div
              ref={(element) => {
                optionRefs.current[index] = element;
              }}
              className={styles.option}
              id={`${menuId}-option-${index}`}
              role="option"
              aria-selected={option.value === selectedValue}
              aria-disabled={option.disabled || undefined}
              tabIndex={activeIndex === index ? 0 : -1}
              onClick={() => chooseOption(index)}
              onKeyDown={(event) => handleOptionKeyDown(event, index)}
              onMouseEnter={() => !option.disabled && setActiveIndex(index)}
            >
              <span className={styles.optionLabel}>{option.label}</span>
              {option.value === selectedValue && (
                <Check className={styles.check} size={15} aria-hidden="true" />
              )}
            </div>
          </Fragment>
        ))}
      </div>
    ) : null;

  return (
    <>
      <button
        {...buttonProps}
        ref={triggerRef}
        id={triggerId}
        type="button"
        role="combobox"
        className={[styles.trigger, iconOnly && styles.iconOnly, className]
          .filter(Boolean)
          .join(" ")}
        data-select-control=""
        data-open={open || undefined}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-activedescendant={
          open && activeIndex >= 0
            ? `${menuId}-option-${activeIndex}`
            : undefined
        }
        aria-valuetext={optionText(selectedOption?.label ?? "")}
        aria-disabled={disabled || undefined}
        aria-required={required || undefined}
        disabled={disabled}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented) return;
          if (open) closeMenu();
          else openMenu();
        }}
        onKeyDown={handleTriggerKeyDown}
      >
        {triggerIcon && (
          <span className={styles.triggerIcon} aria-hidden="true">
            {triggerIcon}
          </span>
        )}
        {!iconOnly && (
          <span className={styles.value}>
            {selectedOption?.label ?? "Pilih opsi"}
          </span>
        )}
      </button>
      <select
        className={styles.nativeSelect}
        value={selectedValue}
        name={name}
        form={form}
        required={required}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden="true"
        onChange={() => undefined}
        onInvalid={(event) => {
          event.preventDefault();
          triggerRef.current?.focus();
        }}
      >
        {children}
      </select>
      {menu && createPortal(menu, document.body)}
    </>
  );
}
