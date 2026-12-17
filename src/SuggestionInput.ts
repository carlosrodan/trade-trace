import { setIcon, setTooltip, TextComponent } from "obsidian";

const MAX_SUGGESTIONS = 100;
const MAX_POPOVER_HEIGHT = 240;
const CLOSE_DELAY_MS = 150;

export interface SuggestionInputOptions {
  ariaLabel: string;
  suggestions: string[];
  onChange: (value: string) => void;
}

/**
 * A free-text field with a suggestion dropdown.
 *
 * Opening the dropdown always lists every known suggestion, so a value already in the field never
 * hides the other options. Typing narrows the list down to the matching ones.
 */
export class SuggestionInput {
  readonly inputEl: HTMLInputElement;

  private readonly toggleEl: HTMLButtonElement;
  private readonly containerEl: HTMLElement;
  private readonly suggestions: string[];
  private popoverEl: HTMLElement | null = null;
  private visible: string[] = [];
  private selectedIndex = -1;
  private closeTimer: number | null = null;
  private suppressed = false;
  private focusRequested = false;

  constructor(
    private readonly text: TextComponent,
    controlEl: HTMLElement,
    private readonly options: SuggestionInputOptions,
  ) {
    this.suggestions = options.suggestions.slice(0, MAX_SUGGESTIONS);
    this.inputEl = text.inputEl;
    this.containerEl = controlEl;
    this.containerEl.addClass("trade-trace-suggestion-container");
    this.inputEl.addClass("trade-trace-suggestion-input");
    this.inputEl.setAttribute("aria-label", options.ariaLabel);
    this.inputEl.setAttribute("aria-autocomplete", "list");
    this.inputEl.setAttribute("aria-expanded", "false");
    this.inputEl.setAttribute("aria-haspopup", "listbox");
    this.inputEl.setAttribute("role", "combobox");
    this.inputEl.setAttribute("autocomplete", "off");

    this.toggleEl = controlEl.createEl("button", {
      cls: "trade-trace-suggestion-toggle",
      attr: {
        type: "button",
        "aria-label": `Show ${options.ariaLabel.toLowerCase()} suggestions`,
        "aria-haspopup": "listbox",
      },
    });
    setIcon(this.toggleEl, "chevron-down");
    setTooltip(this.toggleEl, `Show ${options.ariaLabel.toLowerCase()} suggestions`);

    this.text.onChange((value) => {
      options.onChange(value);
      if (!this.suppressed) this.showMatches(value);
    });

    this.toggleEl.addEventListener("pointerdown", (event) => event.preventDefault());
    this.toggleEl.addEventListener("click", (event) => {
      event.preventDefault();
      if (this.popoverEl) {
        this.closePopover();
        return;
      }
      this.showAll();
      this.suppressed = true;
      try {
        this.inputEl.focus();
      } finally {
        this.suppressed = false;
      }
    });

    this.inputEl.addEventListener("pointerdown", () => {
      this.focusRequested = true;
    });
    this.inputEl.addEventListener("focus", () => {
      const requested = this.focusRequested;
      this.focusRequested = false;
      if (requested) this.showAll();
    });
    this.inputEl.addEventListener("blur", () => this.scheduleClose());
    this.inputEl.addEventListener("keydown", (event) => this.handleKeydown(event));
  }

  destroy(): void {
    if (this.closeTimer !== null) window.clearTimeout(this.closeTimer);
    this.closeTimer = null;
    this.closePopover();
  }

  private showAll(): void {
    if (this.suppressed) return;
    this.openPopover(this.suggestions);
  }

  private showMatches(query: string): void {
    const normalized = query.trim().toLowerCase();
    const matches = normalized
      ? this.suggestions.filter((suggestion) => suggestion.toLowerCase().includes(normalized))
      : this.suggestions;
    this.openPopover(matches);
  }

  private openPopover(options: string[]): void {
    this.closePopover();
    if (this.closeTimer !== null) {
      window.clearTimeout(this.closeTimer);
      this.closeTimer = null;
    }

    this.visible = options;
    const popover = this.containerEl.createDiv({
      cls: "trade-trace-suggestion-popover",
      attr: { role: "listbox", "aria-label": `${this.options.ariaLabel} suggestions` },
    });
    this.popoverEl = popover;

    if (options.length === 0) {
      popover.createDiv({ text: "No matching suggestions", cls: "trade-trace-suggestion-empty" });
    } else {
      for (const option of options) {
        const item = popover.createDiv({ text: option, cls: "trade-trace-suggestion-option" });
        item.setAttribute("role", "option");
        item.addEventListener("pointerdown", (event) => event.preventDefault());
        item.addEventListener("click", () => this.choose(option));
      }
    }

    const current = this.inputEl.value.trim();
    this.selectedIndex = options.findIndex((option) => option === current);
    if (this.selectedIndex === -1) {
      this.selectedIndex = options.findIndex((option) => option.toLowerCase() === current.toLowerCase());
    }
    // Only preselect a suggestion for an empty field, so typing a value is never overwritten by Enter.
    if (this.selectedIndex === -1 && current === "" && options.length > 0) this.selectedIndex = 0;

    this.renderSelection();
    this.positionPopover();
    this.inputEl.setAttribute("aria-expanded", "true");
    window.addEventListener("scroll", this.handleViewportChange, true);
    window.addEventListener("resize", this.handleViewportChange);
  }

  private closePopover(): void {
    this.popoverEl?.remove();
    this.popoverEl = null;
    this.visible = [];
    this.selectedIndex = -1;
    this.inputEl.setAttribute("aria-expanded", "false");
    window.removeEventListener("scroll", this.handleViewportChange, true);
    window.removeEventListener("resize", this.handleViewportChange);
  }

  private scheduleClose(): void {
    if (this.closeTimer !== null) window.clearTimeout(this.closeTimer);
    this.closeTimer = window.setTimeout(() => {
      this.closeTimer = null;
      this.closePopover();
    }, CLOSE_DELAY_MS);
  }

  private choose(value: string): void {
    this.suppressed = true;
    try {
      this.closePopover();
      this.text.setValue(value);
      // Notify the consumer directly: setting the component value does not report the change by itself.
      this.options.onChange(value);
      this.inputEl.focus();
    } finally {
      this.suppressed = false;
    }
  }

  private moveSelection(delta: number): void {
    if (this.visible.length === 0) return;
    const next = this.selectedIndex + delta;
    this.selectedIndex =
      next < 0 ? this.visible.length - 1 : next >= this.visible.length ? 0 : next;
    this.renderSelection();
  }

  private renderSelection(): void {
    const items = this.popoverEl?.querySelectorAll<HTMLElement>(".trade-trace-suggestion-option");
    items?.forEach((item, index) => {
      const selected = index === this.selectedIndex;
      item.classList.toggle("is-selected", selected);
      item.setAttribute("aria-selected", String(selected));
    });
  }

  /**
   * Places the popover directly under the field. The popover lives inside the field's own
   * container, so it follows the field wherever the panel scrolls it to.
   */
  private positionPopover(): void {
    const popover = this.popoverEl;
    if (!popover) return;
    const rect = this.inputEl.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUpwards = spaceBelow < 140 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(72, Math.min(MAX_POPOVER_HEIGHT, openUpwards ? spaceAbove : spaceBelow));
    const width = this.inputEl.offsetWidth || this.containerEl.offsetWidth;
    popover.style.left = `${this.inputEl.offsetLeft}px`;
    popover.style.width = `${width}px`;
    popover.style.maxHeight = `${Math.round(maxHeight)}px`;
    if (openUpwards) {
      popover.style.top = "auto";
      popover.style.bottom = "100%";
    } else {
      popover.style.bottom = "auto";
      popover.style.top = `${this.inputEl.offsetTop + this.inputEl.offsetHeight}px`;
    }
  }

  private readonly handleViewportChange = (): void => {
    this.positionPopover();
  };

  private handleKeydown(event: KeyboardEvent): void {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!this.popoverEl) this.showAll();
      else this.moveSelection(event.key === "ArrowDown" ? 1 : -1);
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (event.key === "Escape") {
      if (!this.popoverEl) return;
      this.closePopover();
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (event.key === "Enter" && this.popoverEl) {
      if (this.selectedIndex >= 0) {
        this.choose(this.visible[this.selectedIndex]);
      } else {
        this.closePopover();
      }
      event.preventDefault();
      event.stopPropagation();
    }
  }
}
