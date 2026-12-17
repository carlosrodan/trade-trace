import { App, Modal, Setting } from "obsidian";

export class StrategyRenameModal extends Modal {
  private value: string;
  private errorEl!: HTMLElement;

  constructor(
    app: App,
    private readonly currentName: string,
    private readonly onRename: (newName: string) => Promise<void>,
  ) {
    super(app);
    this.value = currentName;
  }

  onOpen(): void {
    this.titleEl.setText("Rename strategy");
    this.contentEl.addClass("local-trading-journal-modal");

    new Setting(this.contentEl)
      .setName("Strategy name")
      .setDesc(`Renames "${this.currentName}" on every trade that uses it.`)
      .addText((text) => {
        text.setValue(this.currentName).onChange((value) => (this.value = value));
        text.inputEl.focus();
        text.inputEl.select();
      });

    this.errorEl = this.contentEl.createDiv({ cls: "local-trading-journal-error", attr: { role: "alert" } });
    const buttons = new Setting(this.contentEl).setClass("local-trading-journal-buttons");
    buttons.addButton((button) => button.setButtonText("Cancel").onClick(() => this.close()));
    buttons.addButton((button) =>
      button.setButtonText("Rename").setCta().onClick(async () => {
        const next = this.value.trim();
        if (!next) {
          this.errorEl.setText("Enter a strategy name.");
          return;
        }
        if (next === this.currentName) {
          this.errorEl.setText("The name is unchanged.");
          return;
        }
        try {
          await this.onRename(next);
          this.close();
        } catch (error) {
          this.errorEl.setText(error instanceof Error ? error.message : "The strategy could not be renamed.");
        }
      }),
    );
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
