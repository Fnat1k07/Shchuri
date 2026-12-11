import { useEffect, useId, useRef, useState } from "react";
import "./Select.css";

/**
 * Власний випадаючий список замість <select>.
 * Керується з клавіатури: Enter/Пробіл/↓ відкривають, ↑↓ Home End вибирають,
 * Enter підтверджує, Esc закриває.
 *
 * Props:
 *  - id, value, options: [{ value, label }]
 *  - onChange(value)
 *  - className, disabled
 */
function Select({ id, value, options, onChange, className = "", disabled = false }) {
  const generatedId = useId();
  const baseId = id || generatedId;
  const listId = `${baseId}-list`;

  const rootRef = useRef(null);
  const listRef = useRef(null);

  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value)
  );

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(selectedIndex);
  const [dropUp, setDropUp] = useState(false);

  const selectedOption = options[selectedIndex];

  const openList = () => {
    if (disabled) return;

    // Якщо знизу мало місця, відкриваємо список угору
    const rect = rootRef.current?.getBoundingClientRect();
    const needed = Math.min(options.length * 42 + 16, 320);
    setDropUp(Boolean(rect) && window.innerHeight - rect.bottom < needed && rect.top > needed);

    setActiveIndex(selectedIndex);
    setOpen(true);
  };

  const closeList = () => setOpen(false);

  const choose = (index) => {
    const option = options[index];
    if (option) onChange(option.value);
    closeList();
  };

  // Закриття по кліку поза компонентом
  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [open]);

  // Підсвічений пункт завжди видно при прокрутці стрілками
  useEffect(() => {
    if (!open) return;
    listRef.current?.children[activeIndex]?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);

  const handleKeyDown = (event) => {
    if (disabled) return;

    if (!open) {
      if (["Enter", " ", "ArrowDown", "ArrowUp"].includes(event.key)) {
        event.preventDefault();
        openList();
      }
      return;
    }

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActiveIndex((index) => Math.min(index + 1, options.length - 1));
        break;
      case "ArrowUp":
        event.preventDefault();
        setActiveIndex((index) => Math.max(index - 1, 0));
        break;
      case "Home":
        event.preventDefault();
        setActiveIndex(0);
        break;
      case "End":
        event.preventDefault();
        setActiveIndex(options.length - 1);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        choose(activeIndex);
        break;
      case "Escape":
        event.preventDefault();
        closeList();
        break;
      case "Tab":
        closeList();
        break;
      default:
        break;
    }
  };

  return (
    <div
      ref={rootRef}
      className={`ui-select${open ? " is-open" : ""}${dropUp ? " drop-up" : ""} ${className}`}
    >
      <button
        type="button"
        id={baseId}
        className="ui-select-trigger"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${baseId}-option-${activeIndex}` : undefined}
        disabled={disabled}
        onClick={() => (open ? closeList() : openList())}
        onKeyDown={handleKeyDown}
      >
        <span className="ui-select-value">{selectedOption?.label}</span>

        <svg
          className="ui-select-chevron"
          viewBox="0 0 20 20"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m5 7.5 5 5 5-5" />
        </svg>
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          className="ui-select-menu"
          role="listbox"
          aria-labelledby={baseId}
        >
          {options.map((option, index) => (
            <li
              key={option.value}
              id={`${baseId}-option-${index}`}
              role="option"
              aria-selected={index === selectedIndex}
              className={`ui-select-option${
                index === selectedIndex ? " is-selected" : ""
              }${index === activeIndex ? " is-active" : ""}`}
              onMouseEnter={() => setActiveIndex(index)}
              // mousedown, щоб вибір спрацював до втрати фокусу кнопкою
              onMouseDown={(event) => {
                event.preventDefault();
                choose(index);
              }}
            >
              <span>{option.label}</span>

              {index === selectedIndex && (
                <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m4.5 10.5 3.5 3.5 7.5-8" />
                </svg>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default Select;