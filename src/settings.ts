import { App, Notice, PluginSettingTab, Setting } from "obsidian";
import type LocalTradingJournalPlugin from "./main";
import { StrategyRenameModal } from "./StrategyRenameModal";
import { SuggestionInput } from "./SuggestionInput";

export interface JournalSettings {
  folder: string;
  accountName: string;
  symbol: string;
  strategy: string;
  riskAmount: number;
}

export const DEFAULT_SETTINGS: JournalSettings = {
  folder: "Trading Journal",
  accountName: "Main account",
  symbol: "",
  strategy: "",
  riskAmount: 100,
};

export class JournalSettingTab extends PluginSettingTab {
  private suggestionInputs: SuggestionInput[] = [];

  constructor(
    app: App,
    private readonly plugin: LocalTradingJournalPlugin,
  ) {
    super(app, plugin);
  }

  display(): void {
    void this.render();
  }

  hide(): void {
    this.destroySuggestionInputs();
  }

  private async render(): Promise<void> {
    this.destroySuggestionInputs();
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "TradeTrace" });
    containerEl.createEl("p", {
      text: "These are defaults for new trades. Account, symbol, strategy, and risk can also be changed in each trade.",
      cls: "setting-item-description",
    });

    const suggestions = await this.plugin.tradeSuggestions();
    this.addSuggestionSetting("Default account", "accountName", suggestions.accounts, "Main account");
    this.addSuggestionSetting("Default symbol", "symbol", suggestions.symbols, "AAPL");
    this.addSuggestionSetting("Default strategy", "strategy", suggestions.strategies, "Optional");

    new Setting(containerEl).setName("Default risk amount ($)").addText((text) => {
      text.inputEl.type = "number";
      text.inputEl.min = "0";
      text.inputEl.step = "any";
      text.setValue(String(this.plugin.settings.riskAmount)).onChange(async (value) => {
        const riskAmount = Number(value);
        if (!Number.isFinite(riskAmount) || riskAmount < 0) return;
        this.plugin.settings.riskAmount = riskAmount;
        await this.plugin.saveSettings();
        this.plugin.refreshViews();
      });
    });

    new Setting(containerEl)
      .setName("Journal folder")
      .setDesc("Folder for trade notes, images, and your trading plan.")
      .addText((text) =>
        text
          .setPlaceholder(DEFAULT_SETTINGS.folder)
          .setValue(this.plugin.settings.folder)
          .onChange(async (value) => {
            this.plugin.settings.folder = this.plugin.cleanFolderPath(value);
            await this.plugin.saveSettings();
            this.plugin.refreshViews();
          }),
      );

    containerEl.createEl("h3", { text: "Strategies" });
    containerEl.createEl("p", {
      text: "Rename a strategy to update every trade that uses it.",
      cls: "setting-item-description",
    });
    const strategies = await this.plugin.strategyUsage();
    if (strategies.length === 0) {
      containerEl.createEl("p", {
        text: "No strategies yet. Save a trade with a strategy to create one.",
        cls: "setting-item-description",
      });
    }
    for (const strategy of strategies) {
      new Setting(containerEl)
        .setName(strategy.name)
        .setDesc(`${strategy.count} trade${strategy.count === 1 ? "" : "s"}`)
        .addButton((button) =>
          button.setIcon("pencil").setTooltip(`Rename ${strategy.name}`).onClick(() => {
            new StrategyRenameModal(this.app, strategy.name, async (newName) => {
              await this.plugin.renameStrategy(strategy.name, newName);
              await this.render();
            }).open();
          }),
        );
    }

    containerEl.createEl("h3", { text: "Trading plan" });
    containerEl.createEl("p", {
      text: `Saved as ${this.plugin.tradingPlanPath()}. You can also edit the note directly.`,
      cls: "setting-item-description",
    });
    const plan = await this.plugin.readTradingPlan();
    let draft = plan;
    new Setting(containerEl).setClass("local-trading-journal-plan-setting").addTextArea((text) => {
      text.setPlaceholder("Write your entries, exits, risk rules, and conditions here.");
      text.setValue(plan).onChange((value) => (draft = value));
      text.inputEl.rows = 14;
      text.inputEl.addClass("local-trading-journal-plan-input");
    });
    new Setting(containerEl).addButton((button) =>
      button.setButtonText("Save trading plan").setCta().onClick(async () => {
        try {
          await this.plugin.saveTradingPlan(draft);
          new Notice("Trading plan saved.");
        } catch (error) {
          new Notice(error instanceof Error ? error.message : "The trading plan could not be saved.");
        }
      }),
    );
  }

  private addSuggestionSetting(
    name: string,
    key: "accountName" | "symbol" | "strategy",
    suggestions: string[],
    placeholder: string,
  ): void {
    const setting = new Setting(this.containerEl).setName(name);
    setting.addText((text) => {
      text.setPlaceholder(placeholder).setValue(this.plugin.settings[key]);
      this.suggestionInputs.push(
        new SuggestionInput(text, setting.controlEl, {
          ariaLabel: name,
          suggestions,
          onChange: (value) => {
            this.plugin.settings[key] = key === "symbol" ? value.trim().toUpperCase() : value.trim();
            void this.plugin.saveSettings();
            this.plugin.refreshViews();
          },
        }),
      );
    });
  }

  private destroySuggestionInputs(): void {
    for (const input of this.suggestionInputs) input.destroy();
    this.suggestionInputs = [];
  }
}
