import * as vscode from "vscode";
import { Schedule } from "../model/pray.model";

export type Country = {
  name: string;
  code: string;
};

export type State = {
  name: string;
  code: string;
  latitude: string;
  longitude: string;
};

export type CityState = {
  name: string;
  code: string;
  latitude: string;
  longitude: string;
};

export type AlertTheme = "mizan-editorial" | "glassmorphism";

export interface SholatSettings {
  doNotDisturb: boolean;
  alertTheme: AlertTheme;
  minuteOffset: number;
  inPrayerWindowMinutes: number;
}

type CachedScheduleEntry = {
  date: string;
  schedule: Schedule;
};

export function getSettings(): SholatSettings {
  const cfg = vscode.workspace.getConfiguration("sholatReminder");
  return {
    doNotDisturb: cfg.get<boolean>("doNotDisturb", false),
    alertTheme: cfg.get<AlertTheme>("alertTheme", "mizan-editorial"),
    minuteOffset: cfg.get<number>("minuteOffset", 0),
    inPrayerWindowMinutes: cfg.get<number>("inPrayerWindowMinutes", 10),
  };
}

export async function toggleDoNotDisturb(): Promise<boolean> {
  const cfg = vscode.workspace.getConfiguration("sholatReminder");
  const next = !cfg.get<boolean>("doNotDisturb", false);
  await cfg.update("doNotDisturb", next, vscode.ConfigurationTarget.Global);
  return next;
}

export function saveCachedSchedule(
  context: vscode.ExtensionContext,
  date: string,
  schedule: Schedule
): Thenable<void> {
  return context.globalState.update("cachedSchedule", {
    date,
    schedule,
  } satisfies CachedScheduleEntry);
}

export function getCachedSchedule(
  context: vscode.ExtensionContext
): CachedScheduleEntry | undefined {
  return context.globalState.get<CachedScheduleEntry>("cachedSchedule");
}

export function getCheckedPrayers(
  context: vscode.ExtensionContext,
  date: string
): string[] {
  return context.globalState.get<string[]>(`checkedPrayers:${date}`, []);
}

export async function togglePrayerChecked(
  context: vscode.ExtensionContext,
  date: string,
  prayerName: string
): Promise<string[]> {
  const key = `checkedPrayers:${date}`;
  const current = context.globalState.get<string[]>(key, []);
  const next = current.includes(prayerName)
    ? current.filter((p) => p !== prayerName)
    : [...current, prayerName];
  await context.globalState.update(key, next);
  return next;
}

export async function markPrayerChecked(
  context: vscode.ExtensionContext,
  date: string,
  prayerName: string
): Promise<string[]> {
  const key = `checkedPrayers:${date}`;
  const current = context.globalState.get<string[]>(key, []);
  if (current.includes(prayerName)) {
    return current;
  }
  const next = [...current, prayerName];
  await context.globalState.update(key, next);
  return next;
}

export function saveCityID(
  context: vscode.ExtensionContext,
  cityID: string | undefined
): Thenable<void> {
  return context.globalState.update("cityID", cityID);
}

export function getCityID(
  context: vscode.ExtensionContext
): string | undefined {
  return context.globalState.get<string>("cityID");
}

export function saveCityName(
  context: vscode.ExtensionContext,
  cityName: string | undefined
): Thenable<void> {
  return context.globalState.update("cityName", cityName);
}

export function getCityName(
  context: vscode.ExtensionContext
): string | undefined {
  return context.globalState.get<string>("cityName");
}

export function saveIsShowCityName(
  context: vscode.ExtensionContext,
  status: boolean
): Thenable<void> {
  return context.globalState.update("isShowCityName", status);
}

export function getIsShowCityName(
  context: vscode.ExtensionContext
): boolean | undefined {
  return context.globalState.get<boolean>("isShowCityName");
}

export function setCountry(
  context: vscode.ExtensionContext,
  country: Country | undefined
): Thenable<void> {
  return context.globalState.update("country", country);
}

export function getCountry(
  context: vscode.ExtensionContext
): Country | undefined {
  return context.globalState.get<Country>("country");
}

export function setState(
  context: vscode.ExtensionContext,
  country: State | undefined
): Thenable<void> {
  return context.globalState.update("state", country);
}

export function getState(context: vscode.ExtensionContext): State | undefined {
  return context.globalState.get<State>("state");
}

export function setCityState(
  context: vscode.ExtensionContext,
  country: CityState | undefined
): Thenable<void> {
  return context.globalState.update("state", country);
}

export function getCityState(
  context: vscode.ExtensionContext
): CityState | undefined {
  return context.globalState.get<State>("state");
}

export function getReminderBeforePray(
  context: vscode.ExtensionContext
): number {
  return context.globalState.get("reminderMinutes", 0);
}

export function setReminderBeforePray(
  context: vscode.ExtensionContext,
  minutes: number
) {
  context.globalState.update("reminderMinutes", minutes);
}
