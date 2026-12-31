import { PrayName } from "../constant/pray.constant";
import { Schedule, SchedulePrayer, ScheduleTiming } from "../model/pray.model";

type CountDownTime = {
  hours: string;
  minutes: string;
  seconds: string;
};

export function calculateCountdown(selisihWaktu: number): CountDownTime {
  const hours = Math.floor((selisihWaktu / (1000 * 60 * 60)) % 24)
    .toString()
    .padStart(2, "0");
  const minutes = Math.floor((selisihWaktu / (1000 * 60)) % 60)
    .toString()
    .padStart(2, "0");
  const seconds = Math.floor((selisihWaktu / 1000) % 60)
    .toString()
    .padStart(2, "0");

  return {
    hours,
    minutes,
    seconds,
  };
}

export function getTomorrowDate(): [Date, string] {
  const newDate = new Date();
  newDate.setDate(newDate.getDate() + 1);
  const year = newDate.getFullYear();
  const month = String(newDate.getMonth() + 1).padStart(2, "0");
  const day = String(newDate.getDate()).padStart(2, "0");
  const stringDate = `${year}-${month}-${day}`;
  return [newDate, stringDate];
}

export function getToday() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const currentDate = `${year}-${month}-${day}`;
  return currentDate;
}

export function getInternationalToday() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const currentDate = `${day}-${month}-${year}`;
  return currentDate;
}

export function getPrayerTimes(schedule: Schedule) {
  return [
    { name: PrayName.Subuh, time: schedule.subuh },
    { name: PrayName.Dzuhur, time: schedule.dzuhur },
    { name: PrayName.Ashar, time: schedule.ashar },
    { name: PrayName.Maghrib, time: schedule.maghrib },
    { name: PrayName.Isya, time: schedule.isya },
  ];
}

/**
 * Parse a time string (e.g. "05:12" or "05:12 (WIB)") into hours and minutes.
 * @param time - The time string containing HH:mm
 * @returns An array containing hours and minutes as numbers
 */
export function parseTime(time: string): [number, number] {
  const match = time.match(/(\d{1,2}):(\d{2})/);
  if (!match) {
    return [NaN, NaN];
  }
  return [Number(match[1]), Number(match[2])];
}

export function convertScheduleTimingToSchedule(
  timing: ScheduleTiming
): Schedule {
  return {
    subuh: timing.Fajr,
    terbit: timing.Sunrise,
    dzuhur: timing.Dhuhr,
    ashar: timing.Asr,
    maghrib: timing.Maghrib,
    isya: timing.Isha,
  };
}

export function convertSchedulePrayerToSchedule(
  timing: SchedulePrayer
): Schedule {
  return {
    subuh: secondToTimeText(timing.fajr),
    terbit: secondToTimeText(timing.syuruk),
    dzuhur: secondToTimeText(timing.dhuhr),
    ashar: secondToTimeText(timing.asr),
    maghrib: secondToTimeText(timing.maghrib),
    isya: secondToTimeText(timing.isha),
  };
}

function secondToTimeText(n: number): string {
  const date = new Date(n * 1000);
  const formatter = new Intl.DateTimeFormat('en-US', {
    minute: "2-digit",
    hour: "2-digit",
    hour12: false,
  });
  return formatter.format(date);
}
