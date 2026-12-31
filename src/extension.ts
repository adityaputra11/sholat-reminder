import * as vscode from "vscode";
import {
  searchCityCommand,
  searchCityStateCommand,
  searchCountryCommand,
  searchStateCommand,
  setCityIDCommand,
} from "./commands/city.command";
import { setReminderBeforePrayCommand } from "./commands/reminder.command";
import {
  getCheckedPrayers,
  getCityName,
  getIsShowCityName,
  getReminderBeforePray,
  getSettings,
  markPrayerChecked,
  saveIsShowCityName,
  toggleDoNotDisturb,
  togglePrayerChecked,
} from "./config/db";
import { Command } from "./constant/command.constant";
import { PrayName } from "./constant/pray.constant";
import { Schedule } from "./model/pray.model";
import { PrayerTreeDataProvider } from "./provider/prayerTreeDataProvider";
import { PrayService } from "./services/pray.service";
import {
  AlertCloseAction,
  buildInPrayerStatusBar,
  buildStatusBar,
  formatCityLabel,
  generatePrayerTooltip,
  showFullScreenAlert,
} from "./utils/alert";
import {
  calculateCountdown,
  getPrayerTimes,
  getToday,
  getTomorrowDate,
  parseTime,
} from "./utils/time";

let activeInterval: NodeJS.Timeout | undefined;
let snoozeTimeout: NodeJS.Timeout | undefined;

export function activate(context: vscode.ExtensionContext) {
  let latestSchedule: Schedule | undefined;
  let activePrayerName: string | undefined;
  let inPrayerName: string | undefined;
  let loadedDate: string = getToday();
  let syncToken = 0;

  const prayerTreeDataProvider = new PrayerTreeDataProvider();
  vscode.window.registerTreeDataProvider(
    "sholat-schedule",
    prayerTreeDataProvider
  );

  const statusBar = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Right,
    100
  );
  statusBar.command = Command.SHOW_QUICK_MENU;
  statusBar.text = "$(clock) Memuat jadwal sholat...";
  statusBar.show();
  context.subscriptions.push(statusBar);

  function refreshSidebar() {
    const checked = getCheckedPrayers(context, getToday());
    prayerTreeDataProvider.refresh(
      latestSchedule,
      checked,
      inPrayerName ?? activePrayerName
    );
  }

  async function triggerPrayerAlert(sholatName: string, sholatTime: string) {
    const { doNotDisturb } = getSettings();
    if (doNotDisturb) {
      vscode.window.setStatusBarMessage(
        `$(bell-slash) Waktu sholat ${sholatName} telah tiba (${sholatTime}).`,
        10000
      );
      getSholatTime(getToday());
      return;
    }

    vscode.window.showInformationMessage(
      `Waktu sholat ${sholatName} telah tiba (${sholatTime}).`
    );

    await showFullScreenAlert(
      context,
      sholatName,
      sholatTime,
      async (action: AlertCloseAction) => {
        if (action === "done") {
          await markPrayerChecked(context, getToday(), sholatName);
          refreshSidebar();
        } else if (action === "snooze") {
          if (snoozeTimeout) {clearTimeout(snoozeTimeout);}
          vscode.window.showInformationMessage(
            `Pengingat ${sholatName} ditunda 5 menit.`
          );
          snoozeTimeout = setTimeout(() => {
            triggerPrayerAlert(sholatName, sholatTime);
          }, 5 * 60 * 1000);
        }
        getSholatTime(getToday());
      }
    );
  }

  async function showQuickMenu() {
    const today = getToday();
    const checked = getCheckedPrayers(context, today);
    const { doNotDisturb, minuteOffset } = getSettings();
    const lokasi = formatCityLabel(getCityName(context));
    const isFriday = new Date().getDay() === 5;

    type MenuActionItem = vscode.QuickPickItem & {
      actionType?: "prayer" | "command" | "dnd" | "settings" | "mizan";
      prayerName?: string;
      commandId?: string;
    };

    const items: MenuActionItem[] = [];

    if (latestSchedule) {
      const prayerTimes = getPrayerTimes(latestSchedule);
      const displayTimes = [
        ...prayerTimes.slice(0, 1),
        { name: PrayName.Terbit, time: latestSchedule.terbit },
        ...prayerTimes.slice(1),
      ];

      items.push({
        label: lokasi ? `Jadwal Hari Ini · ${lokasi}` : "Jadwal Sholat Hari Ini",
        kind: vscode.QuickPickItemKind.Separator,
      });

      for (const p of displayTimes) {
        const isTerbit = p.name === PrayName.Terbit;
        const isChecked = !isTerbit && checked.includes(p.name);
        const isInPrayer = inPrayerName === p.name;
        const isNext = !inPrayerName && activePrayerName === p.name;

        let displayName: string = p.name;
        if (p.name === PrayName.Dzuhur && isFriday) {
          displayName = `${PrayName.Dzuhur} (Jum'at)`;
        }

        const icon = isChecked
          ? "$(pass-filled)"
          : isInPrayer || isNext
            ? "$(bell)"
            : "$(clock)";

        const statusTag = isChecked
          ? "Selesai ✓"
          : isInPrayer
            ? "Sedang Masuk"
            : isNext
              ? "Berikutnya"
              : "";

        items.push({
          label: `${icon}  ${displayName}`,
          description: statusTag ? `${p.time} · ${statusTag}` : p.time,
          detail: isTerbit
            ? undefined
            : isChecked
              ? "Klik untuk batalkan tanda sudah sholat"
              : "Klik untuk tandai sudah sholat",
          actionType: isTerbit ? undefined : "prayer",
          prayerName: p.name,
        });
      }
    }

    items.push({
      label: "Aksi Cepat",
      kind: vscode.QuickPickItemKind.Separator,
    });

    items.push(
      {
        label: doNotDisturb
          ? "$(bell)  Matikan Mode Fokus (DND: Aktif)"
          : "$(bell-slash)  Aktifkan Mode Fokus (Do Not Disturb)",
        description: doNotDisturb
          ? "Popup dimatikan sementara"
          : "Senyapkan popup saat meeting/fokus",
        actionType: "dnd",
      },
      {
        label: "$(refresh)  Segarkan Jadwal Sholat",
        description:
          minuteOffset !== 0 ? `Koreksi ${minuteOffset > 0 ? "+" : ""}${minuteOffset} menit` : undefined,
        actionType: "command",
        commandId: Command.REFRESH,
      },
      {
        label: "$(location)  Ganti Kota (Indonesia)",
        actionType: "command",
        commandId: Command.SEARCH_CITY,
      },
      {
        label: "$(globe)  Ganti Lokasi (Internasional / Malaysia)",
        actionType: "command",
        commandId: Command.SEARCH_COUNTRY,
      },
      {
        label: "$(watch)  Atur Pengingat Sebelum Adzan",
        description: `${getReminderBeforePray(context)} menit sebelumnya`,
        actionType: "command",
        commandId: Command.SET_REMINDER_BEFORE_PRAY,
      },
      {
        label: "$(settings-gear)  Buka Pengaturan Sholat Reminder",
        description: "Tema alert Mizan, koreksi menit, mode fokus",
        actionType: "settings",
      },
      {
        label: "$(link-external)  Buka Ruang Digital Mizan (mizans.xyz)",
        actionType: "mizan",
      }
    );

    const selected = await vscode.window.showQuickPick(items, {
      title: "Sholat Reminder · Mizan",
      placeHolder: "Pilih sholat untuk checklist atau jalankan aksi cepat...",
    });

    if (!selected) {return;}

    if (selected.actionType === "prayer" && selected.prayerName) {
      await togglePrayerChecked(context, today, selected.prayerName);
      refreshSidebar();
      return;
    }

    if (selected.actionType === "dnd") {
      const next = await toggleDoNotDisturb();
      vscode.window.showInformationMessage(
        next
          ? "Mode Fokus aktif: popup sholat disenyapkan, status bar tetap berjalan."
          : "Mode Fokus dimatikan: pengingat penuh kembali aktif."
      );
      getSholatTime(getToday());
      return;
    }

    if (selected.actionType === "settings") {
      await vscode.commands.executeCommand(
        "workbench.action.openSettings",
        "sholatReminder"
      );
      return;
    }

    if (selected.actionType === "mizan") {
      await vscode.env.openExternal(vscode.Uri.parse("https://mizans.xyz"));
      return;
    }

    if (selected.actionType === "command" && selected.commandId) {
      await vscode.commands.executeCommand(selected.commandId);
    }
  }

  async function getSholatTime(date: string) {
    const token = ++syncToken;
    try {
      const service = new PrayService(context);
      const schedule = await service.getSchedule(date);
      if (token !== syncToken) {
        return;
      }
      latestSchedule = schedule;
      loadedDate = date;

      const lokasi = getCityName(context);
      const nowDateTime = new Date();
      const prayTime = getPrayerTimes(schedule);
      const { inPrayerWindowMinutes } = getSettings();

      statusBar.tooltip = generatePrayerTooltip(schedule, lokasi);

      // Check if we are currently inside the "just started" prayer window
      inPrayerName = undefined;
      for (let i = prayTime.length - 1; i >= 0; i--) {
        const sholat = prayTime[i];
        const [hours, minutes] = parseTime(sholat.time);
        if (Number.isNaN(hours) || Number.isNaN(minutes)) {
          continue;
        }
        const prayTimeDate = new Date();
        prayTimeDate.setHours(hours, minutes, 0, 0);
        const elapsedMs = nowDateTime.getTime() - prayTimeDate.getTime();
        if (elapsedMs >= 0 && elapsedMs < inPrayerWindowMinutes * 60 * 1000) {
          inPrayerName = sholat.name;
          break;
        }
      }

      for (const sholat of prayTime) {
        const [hours, minutes] = parseTime(sholat.time);
        if (Number.isNaN(hours) || Number.isNaN(minutes)) {
          continue;
        }
        const prayTimeDate = new Date();
        prayTimeDate.setHours(hours, minutes, 0, 0);

        if (prayTimeDate >= nowDateTime) {
          activePrayerName = sholat.name;
          refreshSidebar();
          handlePrayerCountdown(
            prayTimeDate,
            sholat,
            schedule,
            statusBar,
            lokasi
          );
          return;
        }
        if (nowDateTime >= prayTimeDate && sholat.name === PrayName.Isya) {
          const [tomorrowDate, tomorrowDateStr] = getTomorrowDate();
          let tomorrowSchedule = schedule;
          try {
            const fetchedTomorrow = await service.getSchedule(tomorrowDateStr);
            if (token !== syncToken) {
              return;
            }
            tomorrowSchedule = fetchedTomorrow;
          } catch {
            // Fallback to today's schedule if fetching tomorrow's schedule fails
          }
          activePrayerName = PrayName.Subuh;
          refreshSidebar();
          handleTomorrowCountdown(
            tomorrowDate,
            tomorrowSchedule,
            schedule,
            statusBar,
            lokasi
          );
          return;
        }
      }
    } catch (error) {
      if (token !== syncToken) {
        return;
      }
      statusBar.text = "$(warning) Jadwal sholat gagal dimuat";
      console.error(error);
    }
  }

  function updateStatusBarForCurrentTick(
    prayTimeDate: Date,
    sholat: { name: string; time: string },
    schedule: Schedule,
    remainingTime: number,
    lokasi: string | undefined
  ) {
    const now = new Date();
    const { inPrayerWindowMinutes } = getSettings();
    const prayTimes = getPrayerTimes(schedule);

    let currentWindowPrayer: { name: string; time: string } | undefined;
    if (inPrayerWindowMinutes > 0) {
      for (let i = prayTimes.length - 1; i >= 0; i--) {
        const item = prayTimes[i];
        const [h, m] = parseTime(item.time);
        const dt = new Date();
        dt.setHours(h, m, 0, 0);
        const elapsed = now.getTime() - dt.getTime();
        if (elapsed >= 0 && elapsed < inPrayerWindowMinutes * 60 * 1000) {
          currentWindowPrayer = item;
          break;
        }
      }
    }

    if (currentWindowPrayer) {
      inPrayerName = currentWindowPrayer.name;
      statusBar.text = buildInPrayerStatusBar(
        context,
        currentWindowPrayer.name,
        currentWindowPrayer.time,
        lokasi
      );
      statusBar.backgroundColor = new vscode.ThemeColor(
        "statusBarItem.warningBackground"
      );
    } else {
      if (inPrayerName !== undefined) {
        inPrayerName = undefined;
        refreshSidebar();
      }
      statusBar.text = buildStatusBar(
        context,
        sholat.name,
        sholat.time,
        calculateCountdown(remainingTime),
        lokasi
      );
      statusBar.backgroundColor =
        remainingTime <= 5 * 60 * 1000
          ? new vscode.ThemeColor("statusBarItem.warningBackground")
          : undefined;
    }

    // Silence unused parameter warning if prayTimeDate is kept for clarity
    void prayTimeDate;
  }

  async function handlePrayerCountdown(
    prayTimeDate: Date,
    sholat: { name: string; time: string },
    schedule: Schedule,
    bar: vscode.StatusBarItem,
    lokasi: string | undefined
  ) {
    if (activeInterval) {clearInterval(activeInterval);}
    let reminderShown = false;
    const reminderMinutes = getReminderBeforePray(context);

    const tick = async () => {
      if (getToday() !== loadedDate) {
        if (activeInterval) {
          clearInterval(activeInterval);
        }
        getSholatTime(getToday());
        return;
      }

      const now = new Date();
      const remainingTime = prayTimeDate.getTime() - now.getTime();
      const remainingMinutes = Math.ceil(remainingTime / (1000 * 60));

      // Guard against laptop sleep/hibernate: if > 1 minute overdue, re-sync without stale alert
      if (remainingTime < -60 * 1000) {
        if (activeInterval) {
          clearInterval(activeInterval);
        }
        getSholatTime(getToday());
        return;
      }

      if (
        reminderMinutes > 0 &&
        remainingMinutes === reminderMinutes &&
        !reminderShown &&
        remainingTime > 0
      ) {
        reminderShown = true;
        const { doNotDisturb } = getSettings();
        if (!doNotDisturb) {
          vscode.window.showInformationMessage(
            `${sholat.name} ${reminderMinutes} menit lagi (${sholat.time}).`
          );
        }
      }

      if (remainingTime <= 0) {
        if (activeInterval) {
          clearInterval(activeInterval);
        }
        await triggerPrayerAlert(sholat.name, sholat.time);
      } else {
        updateStatusBarForCurrentTick(
          prayTimeDate,
          sholat,
          schedule,
          remainingTime,
          lokasi
        );
      }
    };

    void bar;
    await tick();
    activeInterval = setInterval(tick, 1000);
  }

  async function handleTomorrowCountdown(
    tomorrowDate: Date,
    tomorrowSchedule: Schedule,
    todaySchedule: Schedule,
    bar: vscode.StatusBarItem,
    lokasi: string | undefined
  ) {
    if (activeInterval) {
      clearInterval(activeInterval);
    }
    let reminderShown = false;
    const reminderMinutes = getReminderBeforePray(context);
    const [subuhHours, subuhMinutes] = parseTime(tomorrowSchedule.subuh);
    tomorrowDate.setHours(subuhHours, subuhMinutes, 0, 0);

    const tick = async () => {
      if (getToday() !== loadedDate) {
        if (activeInterval) {
          clearInterval(activeInterval);
        }
        getSholatTime(getToday());
        return;
      }

      const now = new Date();
      const remainingTime = tomorrowDate.getTime() - now.getTime();
      const remainingMinutes = Math.ceil(remainingTime / (1000 * 60));

      if (remainingTime < -60 * 1000) {
        if (activeInterval) {
          clearInterval(activeInterval);
        }
        getSholatTime(getToday());
        return;
      }

      if (
        reminderMinutes > 0 &&
        remainingMinutes === reminderMinutes &&
        !reminderShown &&
        remainingTime > 0
      ) {
        reminderShown = true;
        const { doNotDisturb } = getSettings();
        if (!doNotDisturb) {
          vscode.window.showInformationMessage(
            `${PrayName.Subuh} ${reminderMinutes} menit lagi (${tomorrowSchedule.subuh}).`
          );
        }
      }

      if (remainingTime <= 0) {
        if (activeInterval) {
          clearInterval(activeInterval);
        }
        await triggerPrayerAlert(PrayName.Subuh, tomorrowSchedule.subuh);
      } else {
        updateStatusBarForCurrentTick(
          tomorrowDate,
          { name: PrayName.Subuh, time: tomorrowSchedule.subuh },
          todaySchedule,
          remainingTime,
          lokasi
        );
      }
    };

    void bar;
    await tick();
    activeInterval = setInterval(tick, 1000);
  }

  context.subscriptions.push(
    vscode.commands.registerCommand(Command.SHOW_QUICK_MENU, () =>
      showQuickMenu()
    ),
    vscode.commands.registerCommand(Command.TOGGLE_DND, async () => {
      const next = await toggleDoNotDisturb();
      vscode.window.showInformationMessage(
        next ? "Mode Fokus (DND) aktif." : "Mode Fokus (DND) dimatikan."
      );
      getSholatTime(getToday());
    }),
    vscode.commands.registerCommand(
      Command.TOGGLE_PRAYER_CHECK,
      async (prayerName?: string) => {
        if (!prayerName) {return;}
        await togglePrayerChecked(context, getToday(), prayerName);
        refreshSidebar();
      }
    ),
    vscode.commands.registerCommand(Command.SEARCH_COUNTRY, async () => {
      searchCountryCommand(context);
    }),
    vscode.commands.registerCommand(Command.SEARCH_STATE, async () => {
      searchStateCommand(context);
    }),
    vscode.commands.registerCommand(Command.SEARCH_CITY_STATE, async () => {
      searchCityStateCommand(context);
    }),
    vscode.commands.registerCommand(Command.SET_CITY_ID, async () => {
      setCityIDCommand(context);
    }),
    vscode.commands.registerCommand(Command.SEARCH_CITY, async () => {
      searchCityCommand(context);
    }),
    vscode.commands.registerCommand(Command.TOGGLE_CITY_NAME, async () => {
      const current = getIsShowCityName(context) ?? false;
      await saveIsShowCityName(context, !current);
      vscode.window.showInformationMessage(
        !current
          ? "Nama kota ditampilkan di status bar."
          : "Nama kota disembunyikan dari status bar."
      );
      getSholatTime(getToday());
    }),
    vscode.commands.registerCommand(Command.REFRESH, async () => {
      getSholatTime(getToday());
    }),
    vscode.commands.registerCommand(
      Command.SET_REMINDER_BEFORE_PRAY,
      async () => {
        setReminderBeforePrayCommand(context);
      }
    ),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration("sholatReminder")) {
        getSholatTime(getToday());
      }
    })
  );

  getSholatTime(getToday());
}

export function deactivate() {
  if (activeInterval) {
    clearInterval(activeInterval);
    activeInterval = undefined;
  }
  if (snoozeTimeout) {
    clearTimeout(snoozeTimeout);
    snoozeTimeout = undefined;
  }
}
