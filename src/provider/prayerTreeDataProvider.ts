import * as vscode from "vscode";
import { Command } from "../constant/command.constant";
import { PrayName } from "../constant/pray.constant";
import { Schedule } from "../model/pray.model";
import { getPrayerTimes } from "../utils/time";

export class PrayerTreeDataProvider
  implements vscode.TreeDataProvider<PrayerItem>
{
  private _onDidChangeTreeData: vscode.EventEmitter<
    PrayerItem | undefined | null | void
  > = new vscode.EventEmitter<PrayerItem | undefined | null | void>();
  readonly onDidChangeTreeData: vscode.Event<
    PrayerItem | undefined | null | void
  > = this._onDidChangeTreeData.event;

  private schedule: Schedule | undefined;
  private checkedPrayers: string[] = [];
  private activePrayerName: string | undefined;

  refresh(
    schedule?: Schedule,
    checkedPrayers?: string[],
    activePrayerName?: string
  ): void {
    if (schedule !== undefined) {
      this.schedule = schedule;
    }
    if (checkedPrayers !== undefined) {
      this.checkedPrayers = checkedPrayers;
    }
    if (activePrayerName !== undefined) {
      this.activePrayerName = activePrayerName;
    }
    this._onDidChangeTreeData.fire();
  }

  getTreeItem(element: PrayerItem): vscode.TreeItem {
    return element;
  }

  getChildren(element?: PrayerItem): Thenable<PrayerItem[]> {
    if (element) {
      return Promise.resolve([]);
    }

    if (!this.schedule) {
      return Promise.resolve([
        new PrayerItem(
          "Memuat jadwal sholat...",
          "",
          vscode.TreeItemCollapsibleState.None,
          false,
          false,
          false
        ),
      ]);
    }

    const prayerTimes = getPrayerTimes(this.schedule);
    const isFriday = new Date().getDay() === 5;

    const displayPrayerTimes = [
      ...prayerTimes.slice(0, 1),
      { name: PrayName.Terbit, time: this.schedule.terbit },
      ...prayerTimes.slice(1),
    ];

    return Promise.resolve(
      displayPrayerTimes.map((p) => {
        let label: string = p.name;
        if (p.name === PrayName.Dzuhur && isFriday) {
          label = `${PrayName.Dzuhur} (Jum'at)`;
        }
        const isCheckable = p.name !== PrayName.Terbit;
        const isChecked = isCheckable && this.checkedPrayers.includes(p.name);
        const isActive = this.activePrayerName === p.name;

        const item = new PrayerItem(
          label,
          p.time,
          vscode.TreeItemCollapsibleState.None,
          isChecked,
          isActive,
          isCheckable
        );
        if (isCheckable) {
          item.command = {
            command: Command.TOGGLE_PRAYER_CHECK,
            title: "Tandai Sudah Sholat",
            arguments: [p.name],
          };
        }
        return item;
      })
    );
  }
}

class PrayerItem extends vscode.TreeItem {
  constructor(
    public readonly label: string,
    private readonly time: string,
    public readonly collapsibleState: vscode.TreeItemCollapsibleState,
    isChecked: boolean,
    isActive: boolean,
    isCheckable: boolean
  ) {
    super(label, collapsibleState);
    const suffix = isChecked
      ? " · Selesai"
      : isActive
        ? " · Berikutnya"
        : "";
    this.description = this.time ? `${this.time}${suffix}` : "";
    this.tooltip = isCheckable
      ? `${this.label}: ${this.time} (klik untuk ${isChecked ? "batalkan" : "tandai"} sudah sholat)`
      : `${this.label}: ${this.time}`;

    if (isChecked) {
      this.iconPath = new vscode.ThemeIcon(
        "pass-filled",
        new vscode.ThemeColor("testing.iconPassed")
      );
    } else if (isActive) {
      this.iconPath = new vscode.ThemeIcon("bell");
    } else {
      this.iconPath = new vscode.ThemeIcon("clock");
    }
  }
}
