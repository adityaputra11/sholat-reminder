import * as vscode from "vscode";
import { fetchInternationalSholatTime } from "../api/international.pray.api";
import { fetchMalaysiaSholatTime } from "../api/malaysia.pray.api";
import { fetchSholatTime } from "../api/pray.api";
import {
  getCachedSchedule,
  getCityID,
  getCountry,
  getSettings,
  getState,
  saveCachedSchedule,
  saveCityName,
  State,
} from "../config/db";
import {
  Schedule,
  ScheduleMalaysiaResponse,
  SchedulePrayer,
} from "../model/pray.model";
import {
  convertSchedulePrayerToSchedule,
  convertScheduleTimingToSchedule,
  parseTime,
} from "../utils/time";

function applyMinuteOffset(timeStr: string, offsetMinutes: number): string {
  if (!offsetMinutes) {return timeStr;}
  const [hours, minutes] = parseTime(timeStr);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) {return timeStr;}
  const total = ((hours * 60 + minutes + offsetMinutes) % 1440 + 1440) % 1440;
  const hh = String(Math.floor(total / 60)).padStart(2, "0");
  const mm = String(total % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

function applyScheduleOffset(schedule: Schedule, offsetMinutes: number): Schedule {
  if (!offsetMinutes) {return schedule;}
  return {
    subuh: applyMinuteOffset(schedule.subuh, offsetMinutes),
    terbit: applyMinuteOffset(schedule.terbit, offsetMinutes),
    dzuhur: applyMinuteOffset(schedule.dzuhur, offsetMinutes),
    ashar: applyMinuteOffset(schedule.ashar, offsetMinutes),
    maghrib: applyMinuteOffset(schedule.maghrib, offsetMinutes),
    isya: applyMinuteOffset(schedule.isya, offsetMinutes),
  };
}

export class PrayService {
  constructor(private context: vscode.ExtensionContext) {}

  async getSchedule(date: string): Promise<Schedule> {
    const { minuteOffset } = getSettings();
    try {
      let schedule: Schedule;
      const cityID = getCityID(this.context);
      const state = getState(this.context);

      if (cityID) {
        schedule = await this.fetchSholatTime(date, cityID);
      } else if (state) {
        const country = getCountry(this.context);
        if (country?.code === "MY") {
          schedule = await this.fetchMalaysiaSholatTime(date, state);
        } else {
          schedule = await this.fetchInternationalSholatTime(date, state);
        }
      } else {
        schedule = await this.fetchSholatTime(date, "1301");
      }

      await saveCachedSchedule(this.context, date, schedule);
      return applyScheduleOffset(schedule, minuteOffset);
    } catch (error) {
      const cached = getCachedSchedule(this.context);
      if (cached) {
        vscode.window.showWarningMessage(
          `Offline: menggunakan jadwal sholat tersimpan (${cached.date}).`
        );
        return applyScheduleOffset(cached.schedule, minuteOffset);
      }
      vscode.window.showErrorMessage("Gagal mengambil jadwal sholat.");
      throw error;
    }
  }

  private async fetchSholatTime(
    date: string,
    cityID: string
  ): Promise<Schedule> {
    try {
      const response = await fetchSholatTime(cityID, date);
      saveCityName(this.context, response.lokasi);
      return response.jadwal;
    } catch (error) {
      console.error("Error fetching sholat time:", error);
      throw new Error("Gagal mengambil jadwal sholat.");
    }
  }

  private async fetchInternationalSholatTime(
    date: string,
    localState: State
  ): Promise<Schedule> {
    try {
      const response = await fetchInternationalSholatTime(
        date,
        localState.latitude,
        localState.longitude
      );

      return convertScheduleTimingToSchedule(response.timings);
    } catch (error) {
      console.error("Error fetching sholat time:", error);
      throw new Error("Gagal mengambil jadwal sholat.");
    }
  }

  private async fetchMalaysiaSholatTime(
    date: string,
    localState: State
  ): Promise<Schedule> {
    try {
      const [year, month, day] = date.split("-").map(Number);
      const searchDate = new Date(year, month - 1, day);
      let schedule: SchedulePrayer | undefined;
      let response: ScheduleMalaysiaResponse | undefined;
      let adjust = 0;
      do {
        if (!response) {
          response = await fetchMalaysiaSholatTime(
            searchDate,
            localState.latitude,
            localState.longitude
          );
        }
        const now = new Date().getTime();
        schedule = response?.prayers.find((e) => e.isha * 1000 > now);
        searchDate.setDate(searchDate.getDate() + 1);

        if (searchDate.getMonth() + 1 !== month) {
          response = undefined;
        }
      } while (schedule === undefined && adjust++ < 1);

      if (schedule !== undefined) {
        return convertSchedulePrayerToSchedule(schedule);
      }
      throw new Error("Gagal mengambil jadwal sholat.");
    } catch (error) {
      console.error("Error fetching sholat time:", error);
      throw new Error("Gagal mengambil jadwal sholat.");
    }
  }
}
