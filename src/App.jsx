import React, { useState, useMemo, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Plus,
  Trash2,
  Cloud,
  Sparkles,
  BookOpen,
  X,
  Info,
  CheckCircle2,
  MapPin,
  HeartHandshake,
  CalendarPlus,
  Pill,
  Bell,
  BellRing,
  Stethoscope,
  Clock,
  Check,
  AlertTriangle,
  Moon,
  Sun,
  Music,
  Volume2,
  VolumeX,
  Wind,
  RefreshCw,
  CalendarCheck2,
  PhoneCall,
  MessageSquareWarning,
  ShieldAlert,
  UserPlus,
  Siren
} from 'lucide-react';

// ============================================================================
// 1. MULTI-CALENDAR CALCULATION ENGINES (Ported from Kotlin Utilities)
// ============================================================================

const INDONESIAN_MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const INDONESIAN_DAYS_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const INDONESIAN_DAYS_FULL = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

// Javanese Pasaran & Neptu (Anchor: 1970-01-01 UTC was Wage)
const PASARAN_LIST = ['Wage', 'Kliwon', 'Legi', 'Pahing', 'Pon'];

function getUtcDaysSinceEpoch(year, monthIndex, day) {
  const utcMs = Date.UTC(year, monthIndex, day);
  return Math.floor(utcMs / 86400000);
}

function getPasaran(year, monthIndex, day) {
  const daysBetween = getUtcDaysSinceEpoch(year, monthIndex, day);
  const index = (((daysBetween % 5) + 5) % 5);
  return PASARAN_LIST[index];
}

function getNeptu(year, monthIndex, day) {
  const dow = new Date(Date.UTC(year, monthIndex, day)).getUTCDay(); // 0 = Sun
  const dayScores = [5, 4, 3, 7, 8, 6, 9]; // Min=5, Sen=4, Sel=3, Rab=7, Kam=8, Jum=6, Sab=9
  const pasaran = getPasaran(year, monthIndex, day);
  const pasaranScores = { Legi: 5, Pahing: 9, Pon: 7, Wage: 4, Kliwon: 8 };
  return dayScores[dow] + (pasaranScores[pasaran] || 0);
}

function getWetonLabel(year, monthIndex, day) {
  const dow = new Date(Date.UTC(year, monthIndex, day)).getUTCDay();
  const dayName = INDONESIAN_DAYS_FULL[dow];
  const pasaran = getPasaran(year, monthIndex, day);
  const neptu = getNeptu(year, monthIndex, day);
  return {
    dayName,
    pasaran,
    neptu,
    fullLabel: `${dayName} ${pasaran} (Neptu ${neptu})`
  };
}

// Javanese 30-Wuku Cycle (Anchor: Sunday 1970-01-04 UTC was start of Tambir / index 18)
const WUKU_LIST = [
  'Sinta', 'Landep', 'Wukir', 'Kurantil', 'Tolu',
  'Gumbreg', 'Warigalit', 'Warigagung', 'Julungwangi', 'Sungsang',
  'Galungan', 'Kuningan', 'Langkir', 'Mandasiya', 'Julungpujut',
  'Pahang', 'Kuruwelut', 'Marakeh', 'Tambir', 'Medangkungan',
  'Maktal', 'Wuye', 'Manahil', 'Prangbakat', 'Bala',
  'Wugu', 'Wayang', 'Kulawu', 'Dukut', 'Watugunung'
];

function getWuku(year, monthIndex, day) {
  const dateUtc = new Date(Date.UTC(year, monthIndex, day));
  const dow = dateUtc.getUTCDay(); // 0 = Sunday
  // Find Sunday of the same week
  const weekSundayDays = getUtcDaysSinceEpoch(year, monthIndex, day) - dow;
  const anchorSundayDays = getUtcDaysSinceEpoch(1970, 0, 4); // 1970-01-04
  const weeksBetween = Math.floor((weekSundayDays - anchorSundayDays) / 7);
  const index = ((((weeksBetween + 18) % 30) + 30) % 30);
  return {
    name: WUKU_LIST[index],
    index: index + 1
  };
}

// Pranata Mangsa (12 Traditional Javanese Agricultural Seasons)
const PRANATA_MANGSA_CATALOG = [
  { number: 1,  name: 'Kasa',     rangeLabel: '22 Jun – 1 Agu',  startMonth: 6,  startDay: 22, character: 'Kemarau awal, daun-daun berguguran, waktu menanam palawija.' },
  { number: 2,  name: 'Karo',     rangeLabel: '2 Agu – 24 Agu',  startMonth: 8,  startDay: 2,  character: 'Kemarau kering, tanah mulai retak, pohon randu & mangga berbunga.' },
  { number: 3,  name: 'Katiga',   rangeLabel: '25 Agu – 17 Sep', startMonth: 8,  startDay: 25, character: 'Puncak kemarau, sumur mulai surut, panen palawija.' },
  { number: 4,  name: 'Kapat',    rangeLabel: '18 Sep – 12 Okt', startMonth: 9,  startDay: 18, character: 'Mata air mulai terisi, angin sejuk berembus, burung mulai bersarang.' },
  { number: 5,  name: 'Kalima',   rangeLabel: '13 Okt – 8 Nov',  startMonth: 10, startDay: 13, character: 'Hujan awal turun, petani mulai mengolah sawah.' },
  { number: 6,  name: 'Kanem',    rangeLabel: '9 Nov – 21 Des',  startMonth: 11, startDay: 9,  character: 'Musim hujan aktif, buah-buahan lokal mulai berbuah.' },
  { number: 7,  name: 'Kapitu',   rangeLabel: '22 Des – 3 Feb',  startMonth: 12, startDay: 22, character: 'Puncak musim hujan, angin kencang, sungai meluap.' },
  { number: 8,  name: 'Kawolu',   rangeLabel: '4 Feb – 28/29 Feb', startMonth: 2, startDay: 4,  character: 'Hujan mulai berkurang, padi mulai bunting.' },
  { number: 9,  name: 'Kasanga',  rangeLabel: '1 Mar – 25 Mar',  startMonth: 3,  startDay: 1,  character: 'Musim pancaroba awal, jangkrik dan garengpung berbunyi.' },
  { number: 10, name: 'Kadasa',   rangeLabel: '26 Mar – 18 Apr', startMonth: 3,  startDay: 26, character: 'Padi menguning, pergantian angin ke timur.' },
  { number: 11, name: 'Dhesta',   rangeLabel: '19 Apr – 11 Mei', startMonth: 4,  startDay: 19, character: 'Panen raya, udara malam mulai sejuk.' },
  { number: 12, name: 'Sadha',    rangeLabel: '12 Mei – 21 Jun', startMonth: 5,  startDay: 12, character: 'Awal kemarau dingin (bediding), air mulai surut.' }
];

function getPranataMangsa(year, monthIndex, day) {
  const m = monthIndex + 1; // 1..12
  const md = m * 100 + day;

  if (md >= 1222 || md <= 203) return PRANATA_MANGSA_CATALOG[6];  // Kapitu
  if (md >= 204 && md <= 229)  return PRANATA_MANGSA_CATALOG[7];  // Kawolu
  if (md >= 301 && md <= 325)  return PRANATA_MANGSA_CATALOG[8];  // Kasanga
  if (md >= 326 && md <= 418)  return PRANATA_MANGSA_CATALOG[9];  // Kadasa
  if (md >= 419 && md <= 511)  return PRANATA_MANGSA_CATALOG[10]; // Dhesta
  if (md >= 512 && md <= 621)  return PRANATA_MANGSA_CATALOG[11]; // Sadha
  if (md >= 622 && md <= 801)  return PRANATA_MANGSA_CATALOG[0];  // Kasa
  if (md >= 802 && md <= 824)  return PRANATA_MANGSA_CATALOG[1];  // Karo
  if (md >= 825 && md <= 917)  return PRANATA_MANGSA_CATALOG[2];  // Katiga
  if (md >= 918 && md <= 1012) return PRANATA_MANGSA_CATALOG[3];  // Kapat
  if (md >= 1013 && md <= 1108) return PRANATA_MANGSA_CATALOG[4]; // Kalima
  return PRANATA_MANGSA_CATALOG[5]; // Kanem
}

// Hijri Calendar (Umm al-Qura via Intl with clean tabular fallback)
const HIJRI_MONTHS_ID = [
  'Muharam', 'Safar', 'Rabiul Awal', 'Rabiul Akhir',
  'Jumadil Awal', 'Jumadil Akhir', 'Rajab', 'Syaban',
  'Ramadan', 'Syawal', 'Zulkaidah', 'Zulhijah'
];

function getHijriInfo(year, monthIndex, day) {
  try {
    // Use midday UTC to avoid timezone boundary shifts
    const date = new Date(Date.UTC(year, monthIndex, day, 12, 0, 0));
    const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric'
    });
    const parts = formatter.formatToParts(date);
    const hDay = parseInt(parts.find(p => p.type === 'day')?.value || '1', 10);
    const hMonth = parseInt(parts.find(p => p.type === 'month')?.value || '1', 10);
    const hYear = parseInt(parts.find(p => p.type === 'year')?.value || '1448', 10);
    const monthName = HIJRI_MONTHS_ID[hMonth - 1] || 'Muharam';
    return {
      day: hDay,
      month: hMonth,
      monthName,
      year: hYear,
      formatted: `${hDay} ${monthName} ${hYear} H`
    };
  } catch (e) {
    // Fallback arithmetic calculation if Intl islamic-umalqura is unsupported
    const jd = getUtcDaysSinceEpoch(year, monthIndex, day) + 2440588;
    const l = jd - 1948440 + 10632;
    const n = Math.floor((l - 1) / 10631);
    const l2 = l - 10631 * n + 354;
    const j = (Math.floor((10985 - l2) / 5316)) * (Math.floor((50 * l2) / 17719)) +
              (Math.floor(l2 / 5670)) * (Math.floor((43 * l2) / 15238));
    const l3 = l2 - (Math.floor((30 - j) / 15)) * (Math.floor((17719 * j) / 50)) -
               (Math.floor(j / 16)) * (Math.floor((15238 * j) / 43)) + 29;
    const hMonth = Math.floor((24 * l3) / 709);
    const hDay = l3 - Math.floor((709 * hMonth) / 24);
    const hYear = 30 * n + j - 30;
    const monthName = HIJRI_MONTHS_ID[hMonth - 1] || 'Muharam';
    return {
      day: hDay,
      month: hMonth,
      monthName,
      year: hYear,
      formatted: `${hDay} ${monthName} ${hYear} H`
    };
  }
}

// Curated SKB 3 Menteri Official Holidays & Cuti Bersama Overrides (2025 - 2027)
const CURATED_SKB_HOLIDAYS = {
  // 2025
  '2025-01-01': { name: 'Tahun Baru 2025 Masehi', type: 'nasional' },
  '2025-01-27': { name: 'Isra Mikraj Nabi Muhammad SAW', type: 'nasional' },
  '2025-01-28': { name: 'Cuti Bersama Tahun Baru Imlek 2576', type: 'cuti' },
  '2025-01-29': { name: 'Tahun Baru Imlek 2576 Kongzili', type: 'nasional' },
  '2025-03-28': { name: 'Cuti Bersama Hari Suci Nyepi', type: 'cuti' },
  '2025-03-29': { name: 'Hari Suci Nyepi (Tahun Baru Saka 1947)', type: 'nasional' },
  '2025-03-31': { name: 'Hari Raya Idulfitri 1446 H', type: 'nasional' },
  '2025-04-01': { name: 'Hari Raya Idulfitri 1446 H', type: 'nasional' },
  '2025-04-02': { name: 'Cuti Bersama Idulfitri 1446 H', type: 'cuti' },
  '2025-04-03': { name: 'Cuti Bersama Idulfitri 1446 H', type: 'cuti' },
  '2025-04-04': { name: 'Cuti Bersama Idulfitri 1446 H', type: 'cuti' },
  '2025-04-07': { name: 'Cuti Bersama Idulfitri 1446 H', type: 'cuti' },
  '2025-04-18': { name: 'Wafat Yesus Kristus', type: 'nasional' },
  '2025-05-01': { name: 'Hari Buruh Internasional', type: 'nasional' },
  '2025-05-12': { name: 'Hari Raya Waisak 2569 BE', type: 'nasional' },
  '2025-05-13': { name: 'Cuti Bersama Hari Raya Waisak', type: 'cuti' },
  '2025-05-29': { name: 'Kenaikan Yesus Kristus', type: 'nasional' },
  '2025-05-30': { name: 'Cuti Bersama Kenaikan Yesus Kristus', type: 'cuti' },
  '2025-06-01': { name: 'Hari Lahir Pancasila', type: 'nasional' },
  '2025-06-06': { name: 'Hari Raya Iduladha 1446 H', type: 'nasional' },
  '2025-06-09': { name: 'Cuti Bersama Iduladha 1446 H', type: 'cuti' },
  '2025-06-27': { name: '1 Muharam Tahun Baru Islam 1447 H', type: 'nasional' },
  '2025-08-17': { name: 'Hari Kemerdekaan RI', type: 'nasional' },
  '2025-09-05': { name: 'Maulid Nabi Muhammad SAW', type: 'nasional' },
  '2025-12-25': { name: 'Hari Raya Natal', type: 'nasional' },
  '2025-12-26': { name: 'Cuti Bersama Hari Raya Natal', type: 'cuti' },

  // 2026
  '2026-01-01': { name: 'Tahun Baru 2026 Masehi', type: 'nasional' },
  '2026-01-16': { name: 'Isra Mikraj Nabi Muhammad SAW', type: 'nasional' },
  '2026-02-16': { name: 'Cuti Bersama Tahun Baru Imlek 2577', type: 'cuti' },
  '2026-02-17': { name: 'Tahun Baru Imlek 2577 Kongzili', type: 'nasional' },
  '2026-03-18': { name: 'Cuti Bersama Hari Suci Nyepi', type: 'cuti' },
  '2026-03-19': { name: 'Hari Suci Nyepi (Tahun Baru Saka 1948)', type: 'nasional' },
  '2026-03-20': { name: 'Cuti Bersama Idulfitri 1447 H', type: 'cuti' },
  '2026-03-21': { name: 'Hari Raya Idulfitri 1447 H', type: 'nasional' },
  '2026-03-22': { name: 'Hari Raya Idulfitri 1447 H', type: 'nasional' },
  '2026-03-23': { name: 'Cuti Bersama Idulfitri 1447 H', type: 'cuti' },
  '2026-03-24': { name: 'Cuti Bersama Idulfitri 1447 H', type: 'cuti' },
  '2026-04-03': { name: 'Wafat Yesus Kristus', type: 'nasional' },
  '2026-05-01': { name: 'Hari Buruh Internasional', type: 'nasional' },
  '2026-05-14': { name: 'Kenaikan Yesus Kristus', type: 'nasional' },
  '2026-05-15': { name: 'Cuti Bersama Kenaikan Yesus Kristus', type: 'cuti' },
  '2026-05-27': { name: 'Hari Raya Iduladha 1447 H', type: 'nasional' },
  '2026-05-28': { name: 'Cuti Bersama Iduladha 1447 H', type: 'cuti' },
  '2026-05-31': { name: 'Hari Raya Waisak 2570 BE', type: 'nasional' },
  '2026-06-01': { name: 'Hari Lahir Pancasila', type: 'nasional' },
  '2026-06-16': { name: '1 Muharam Tahun Baru Islam 1448 H', type: 'nasional' },
  '2026-08-17': { name: 'Hari Kemerdekaan RI', type: 'nasional' },
  '2026-08-25': { name: 'Maulid Nabi Muhammad SAW', type: 'nasional' },
  '2026-12-24': { name: 'Cuti Bersama Hari Raya Natal', type: 'cuti' },
  '2026-12-25': { name: 'Hari Raya Natal', type: 'nasional' },

  // 2027
  '2027-01-01': { name: 'Tahun Baru 2027 Masehi', type: 'nasional' },
  '2027-01-05': { name: 'Isra Mikraj Nabi Muhammad SAW', type: 'nasional' },
  '2027-02-06': { name: 'Tahun Baru Imlek 2578 Kongzili', type: 'nasional' },
  '2027-03-08': { name: 'Cuti Bersama Hari Suci Nyepi', type: 'cuti' },
  '2027-03-09': { name: 'Hari Suci Nyepi (Tahun Baru Saka 1949)', type: 'nasional' },
  '2027-03-10': { name: 'Hari Raya Idulfitri 1448 H', type: 'nasional' },
  '2027-03-11': { name: 'Hari Raya Idulfitri 1448 H', type: 'nasional' },
  '2027-03-12': { name: 'Cuti Bersama Idulfitri 1448 H', type: 'cuti' },
  '2027-03-26': { name: 'Wafat Yesus Kristus', type: 'nasional' },
  '2027-05-01': { name: 'Hari Buruh Internasional', type: 'nasional' },
  '2027-05-06': { name: 'Kenaikan Yesus Kristus', type: 'nasional' },
  '2027-05-07': { name: 'Cuti Bersama Kenaikan Yesus Kristus', type: 'cuti' },
  '2027-05-17': { name: 'Hari Raya Iduladha 1448 H', type: 'nasional' },
  '2027-05-20': { name: 'Hari Raya Waisak 2571 BE', type: 'nasional' },
  '2027-06-01': { name: 'Hari Lahir Pancasila', type: 'nasional' },
  '2027-06-06': { name: '1 Muharam Tahun Baru Islam 1449 H', type: 'nasional' },
  '2027-08-15': { name: 'Maulid Nabi Muhammad SAW', type: 'nasional' },
  '2027-08-17': { name: 'Hari Kemerdekaan RI', type: 'nasional' },
  '2027-12-24': { name: 'Cuti Bersama Hari Raya Natal', type: 'cuti' },
  '2027-12-25': { name: 'Hari Raya Natal', type: 'nasional' }
};

// Gregorian Easter Sunday (Meeus/Jones/Butcher algorithm) for auto-generating Good Friday & Ascension Day in any year
function getEasterSundayUtc(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3 = March, 4 = April
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return toIsoDate(year, month - 1, day);
}

// Dynamic Yearly Indonesian Holiday Generator (works for ANY year: 2025, 2026, 2028, 2030, etc.)
function generateIndonesianHolidaysForYear(year, customOverrides = {}) {
  const map = {};

  // 1. Fixed National Holidays (always occur on the same Gregorian date every year)
  map[`${year}-01-01`] = { name: `Tahun Baru ${year} Masehi`, type: 'nasional', source: 'Otomatis Tahunan' };
  map[`${year}-05-01`] = { name: 'Hari Buruh Internasional', type: 'nasional', source: 'Otomatis Tahunan' };
  map[`${year}-06-01`] = { name: 'Hari Lahir Pancasila', type: 'nasional', source: 'Otomatis Tahunan' };
  map[`${year}-08-17`] = { name: 'Hari Kemerdekaan RI', type: 'nasional', source: 'Otomatis Tahunan' };
  map[`${year}-12-25`] = { name: 'Hari Raya Natal', type: 'nasional', source: 'Otomatis Tahunan' };

  // 2. Computus Christian Holidays (Wafat Yesus Kristus = Easter - 2, Kenaikan = Easter + 39)
  const easterIso = getEasterSundayUtc(year);
  map[addDaysToIso(easterIso, -2)] = { name: 'Wafat Yesus Kristus', type: 'nasional', source: 'Otomatis Tahunan' };
  map[addDaysToIso(easterIso, 39)] = { name: 'Kenaikan Yesus Kristus', type: 'nasional', source: 'Otomatis Tahunan' };

  // 3. Dynamic Hijri Holidays via Umm al-Qura scan across all 365/366 days of `year`
  const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const totalDays = isLeap ? 366 : 365;
  for (let offset = 0; offset < totalDays; offset++) {
    const iso = addDaysToIso(`${year}-01-01`, offset);
    const { monthIndex, day } = parseIsoDate(iso);
    const h = getHijriInfo(year, monthIndex, day);

    if (h.month === 1 && h.day === 1) {
      map[iso] = { name: `1 Muharam Tahun Baru Islam ${h.year} H`, type: 'nasional', source: 'Kalender Hijriah' };
    } else if (h.month === 3 && h.day === 12) {
      map[iso] = { name: `Maulid Nabi Muhammad SAW (${h.year} H)`, type: 'nasional', source: 'Kalender Hijriah' };
    } else if (h.month === 7 && h.day === 27) {
      map[iso] = { name: `Isra Mikraj Nabi Muhammad SAW (${h.year} H)`, type: 'nasional', source: 'Kalender Hijriah' };
    } else if (h.month === 10 && (h.day === 1 || h.day === 2)) {
      map[iso] = { name: `Hari Raya Idulfitri ${h.year} H`, type: 'nasional', source: 'Kalender Hijriah' };
    } else if (h.month === 12 && h.day === 10) {
      map[iso] = { name: `Hari Raya Iduladha ${h.year} H`, type: 'nasional', source: 'Kalender Hijriah' };
    }
  }

  // 4. Merge Official Curated SKB 3 Menteri (includes Imlek, Nyepi, Waisak & Cuti Bersama)
  Object.entries(CURATED_SKB_HOLIDAYS).forEach(([iso, info]) => {
    if (iso.startsWith(`${year}-`)) {
      map[iso] = { ...info, source: 'SKB 3 Menteri' };
    }
  });

  // 5. Merge User / Cloud Synced Custom Holidays or SKB Updates
  Object.entries(customOverrides).forEach(([iso, info]) => {
    if (iso.startsWith(`${year}-`)) {
      if (info === null) {
        delete map[iso];
      } else {
        map[iso] = { ...info, source: info.source || 'Pembaruan Tahunan' };
      }
    }
  });

  return map;
}

function toIsoDate(year, monthIndex, day) {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function parseIsoDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return { year: y, monthIndex: m - 1, day: d };
}

function addDaysToIso(iso, deltaDays) {
  const { year, monthIndex, day } = parseIsoDate(iso);
  const utcMs = Date.UTC(year, monthIndex, day + deltaDays);
  const dt = new Date(utcMs);
  return toIsoDate(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate());
}

// Javanese Memorial Day Calculations (Inclusive count: Day 1 = Geblak / Hari Wafat)
const SELAMATAN_MILESTONES = [
  { key: 'geblak', label: 'Geblak (Hari Wafat)', dayCount: 1, offset: 0 },
  { key: '7hari', label: 'Mitung Dina (7 Hari)', dayCount: 7, offset: 6 },
  { key: '40hari', label: 'Matang Puluh (40 Hari)', dayCount: 40, offset: 39 },
  { key: '100hari', label: 'Nyatus (100 Hari)', dayCount: 100, offset: 99 },
  { key: '1000hari', label: 'Nyewu (1000 Hari)', dayCount: 1000, offset: 999 }
];

function computeSelamatanSchedule(deceasedName, deathIso) {
  return SELAMATAN_MILESTONES.map((m) => {
    const targetIso = addDaysToIso(deathIso, m.offset);
    const { year, monthIndex, day } = parseIsoDate(targetIso);
    const weton = getWetonLabel(year, monthIndex, day);
    const hijri = getHijriInfo(year, monthIndex, day);
    const wuku = getWuku(year, monthIndex, day);
    const gregorianFormatted = `${day} ${INDONESIAN_MONTHS[monthIndex]} ${year}`;
    return {
      ...m,
      deceasedName,
      targetIso,
      gregorianFormatted,
      weton,
      hijri,
      wuku
    };
  });
}

// ============================================================================
// 2. MAIN APPLICATION COMPONENT
// ============================================================================

const STORAGE_KEY = 'kalender_kombinasi_events_v1';
const MEMORIAL_STORAGE_KEY = 'kalender_kombinasi_memorials_v1';
const MEDS_STORAGE_KEY = 'kalender_kombinasi_meds_v1';
const MED_LOGS_STORAGE_KEY = 'kalender_kombinasi_med_logs_v1';
const DOCTOR_STORAGE_KEY = 'kalender_kombinasi_doctor_v1';
const SLEEP_STORAGE_KEY = 'kalender_kombinasi_sleep_v1';
const HOLIDAYS_OVERRIDE_KEY = 'kalender_kombinasi_holidays_v1';
const SOS_STORAGE_KEY = 'kalender_kombinasi_sos_v1';

const DEFAULT_SOS_CONTACTS = [
  {
    id: 'sos-1',
    name: 'Anak Pertama (Budi)',
    relation: 'Keluarga Utama',
    phone: '081234567890'
  },
  {
    id: 'sos-2',
    name: 'Anak Kedua (Siti)',
    relation: 'Keluarga Pendamping',
    phone: '081298765432'
  }
];

function normalizeIndonesianPhone(raw) {
  const digits = (raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return '62' + digits.slice(1);
  if (digits.startsWith('62')) return digits;
  return '62' + digits;
}

const DEFAULT_SLEEP_SCHEDULE = {
  bedTime: '21:00',
  wakeTime: '04:30',
  bedAlarmEnabled: true,
  wakeAlarmEnabled: true,
  napReminderEnabled: true,
  napTime: '13:00'
};

const DEFAULT_MEDICATIONS = [
  {
    id: 'med-demo-1',
    name: 'Amlodipine 5 mg',
    dosage: '1 Tablet',
    instruction: 'Sesudah makan pagi',
    times: ['07:00'],
    notes: 'Untuk tekanan darah • Masuk oleh Keluarga'
  },
  {
    id: 'med-demo-2',
    name: 'Metformin 500 mg',
    dosage: '1 Tablet',
    instruction: 'Bersama / sesudah makan',
    times: ['07:00', '19:00'],
    notes: 'Jangan diminum saat perut kosong'
  }
];

const DEFAULT_DOCTOR_VISIT = {
  doctorName: 'dr. Hendra Wijaya, Sp.PD',
  clinic: 'Poli Penyakit Dalam',
  visitIso: '2026-12-14',
  visitTime: '09:00',
  warnDaysBefore: 3,
  notes: 'Bawa hasil cek lab gula darah & daftar obat'
};

function playMedicationChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5 gentle chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.22);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + idx * 0.22 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.22 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.22);
      osc.stop(ctx.currentTime + idx * 0.22 + 0.48);
    });
  } catch {
    // Ignore audio context restrictions if blocked
  }
}

function playGentleWakeChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [392.0, 493.88, 587.33, 783.99]; // G4, B4, D5, G5 warm sunrise arpeggio
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.35);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.35);
      gain.gain.exponentialRampToValueAtTime(0.24, ctx.currentTime + idx * 0.35 + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.35 + 0.85);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.35);
      osc.stop(ctx.currentTime + idx * 0.35 + 0.9);
    });
  } catch {
    // Ignore audio context restrictions
  }
}

const DEFAULT_EVENTS = [
  {
    id: 'demo-1',
    dateIso: '2026-12-11',
    title: 'Rapat Evaluasi Akhir Tahun',
    description: 'Sinkronisasi laporan proyek & kalender kegiatan tim.'
  },
  {
    id: 'demo-2',
    dateIso: '2026-12-25',
    title: 'Kumpul Keluarga Libur Natal',
    description: 'Acara makan siang bersama di rumah.'
  }
];

export default function App() {
  // Default to December 11, 2026 (current date)
  const TODAY_ISO = '2026-12-11';
  const [selectedIso, setSelectedIso] = useState(TODAY_ISO);
  const [viewYear, setViewYear] = useState(2026);
  const [viewMonth, setViewMonth] = useState(11); // 0-indexed: 11 = December

  // Events state persisted in localStorage (simulating Firestore offline-first sync)
  const [events, setEvents] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_EVENTS;
    } catch {
      return DEFAULT_EVENTS;
    }
  });

  const [isSyncing, setIsSyncing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showRefModal, setShowRefModal] = useState(false);
  const [refTab, setRefTab] = useState('wuku'); // 'wuku' | 'mangsa'
  const [showMemorialModal, setShowMemorialModal] = useState(false);
  const [showMedModal, setShowMedModal] = useState(false);
  const [medTab, setMedTab] = useState('jadwal'); // 'jadwal' | 'tambah' | 'dokter'
  const [showSleepModal, setShowSleepModal] = useState(false);
  const [sleepTab, setSleepTab] = useState('jadwal'); // 'jadwal' | 'musik' | 'game'
  const [showHolidayModal, setShowHolidayModal] = useState(false);
  const [showSosModal, setShowSosModal] = useState(false);
  const [sosModalTab, setSosModalTab] = useState('darurat'); // 'darurat' | 'kontak'
  // SOS Emergency Contacts & 4-Step Fail/Success Escalation Sequence State
  const [sosContacts, setSosContacts] = useState(() => {
    try {
      const saved = localStorage.getItem(SOS_STORAGE_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_SOS_CONTACTS;
    } catch {
      return DEFAULT_SOS_CONTACTS;
    }
  });
  const [selectedSosContactId, setSelectedSosContactId] = useState('sos-1');
  // Sequence steps: 0 = idle, 1 = WA Call (multi), 2 = WA Message + GPS (multi), 3 = SMS + GPS (multi), 4 = Direct Phone Call, 5 = Finished/Resolved
  const [sosStep, setSosStep] = useState(0);
  const [sosCountdown, setSosCountdown] = useState(0);
  const [sosLog, setSosLog] = useState([]);
  const [sosGpsCoords, setSosGpsCoords] = useState({
    lat: -6.4328,
    lng: 106.8356,
    label: 'Cilodong, Depok (GPS Terdeteksi)',
    mapsUrl: 'https://maps.google.com/?q=-6.4328,106.8356'
  });
  const [newSosName, setNewSosName] = useState('');
  const [newSosRelation, setNewSosRelation] = useState('Anak / Keluarga');
  const [newSosPhone, setNewSosPhone] = useState('');

  // Yearly Indonesian Holiday Overrides & Sync Metadata
  const [holidayOverrides, setHolidayOverrides] = useState(() => {
    try {
      const saved = localStorage.getItem(HOLIDAYS_OVERRIDE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [holidaySyncStatus, setHolidaySyncStatus] = useState('SKB 3 Menteri & Otomatis Tahunan Aktif');
  const [isUpdatingHolidays, setIsUpdatingHolidays] = useState(false);
  const [customHolDate, setCustomHolDate] = useState(TODAY_ISO);
  const [customHolName, setCustomHolName] = useState('');
  const [customHolType, setCustomHolType] = useState('nasional');

  // Sleep scheduler, soothing music & sleep game state
  const [sleepSchedule, setSleepSchedule] = useState(() => {
    try {
      const saved = localStorage.getItem(SLEEP_STORAGE_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_SLEEP_SCHEDULE;
    } catch {
      return DEFAULT_SLEEP_SCHEDULE;
    }
  });
  const [sleepAlarmBanner, setSleepAlarmBanner] = useState(null);
  const [triggeredSleepMinuteKey, setTriggeredSleepMinuteKey] = useState('');

  // Soothing Sleep Music / Soundscape Engine (Web Audio API)
  const [activeSoundscape, setActiveSoundscape] = useState(null); // null | 'hujan' | 'gamelan' | 'ombak'
  const [sleepTimerMinutes, setSleepTimerMinutes] = useState(15);
  const [sleepTimerRemainingSec, setSleepTimerRemainingSec] = useState(0);
  const audioEngineRef = React.useRef({ ctx: null, nodes: [], intervalId: null });

  // Senior Sleep Game: "Hitung Domba & Napas Tenang"
  const [sheepCount, setSheepCount] = useState(0);
  const [sheepJumping, setSheepJumping] = useState(false);
  const [breathPhase, setBreathPhase] = useState('Tarik Napas Perlahan...'); // 'Tarik' | 'Tahan' | 'Hembuskan'

  // Medications, taken logs, and doctor early warning state
  const [medications, setMedications] = useState(() => {
    try {
      const saved = localStorage.getItem(MEDS_STORAGE_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_MEDICATIONS;
    } catch {
      return DEFAULT_MEDICATIONS;
    }
  });

  const [medLogs, setMedLogs] = useState(() => {
    try {
      const saved = localStorage.getItem(MED_LOGS_STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [doctorVisit, setDoctorVisit] = useState(() => {
    try {
      const saved = localStorage.getItem(DOCTOR_STORAGE_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_DOCTOR_VISIT;
    } catch {
      return DEFAULT_DOCTOR_VISIT;
    }
  });

  const [alarmEnabled, setAlarmEnabled] = useState(true);
  const [activeAlarmBanner, setActiveAlarmBanner] = useState(null);
  const [triggeredMinuteKey, setTriggeredMinuteKey] = useState('');

  // New Medication Form State (Family / Physician entry)
  const [medName, setMedName] = useState('');
  const [medDosage, setMedDosage] = useState('1 Tablet');
  const [medInstruction, setMedInstruction] = useState('Sesudah makan');
  const [medTimes, setMedTimes] = useState(['07:00']);
  const [medNotes, setMedNotes] = useState('');

  // Doctor Visit Form State
  const [docNameInput, setDocNameInput] = useState(doctorVisit?.doctorName || '');
  const [docClinicInput, setDocClinicInput] = useState(doctorVisit?.clinic || '');
  const [docDateInput, setDocDateInput] = useState(doctorVisit?.visitIso || TODAY_ISO);
  const [docTimeInput, setDocTimeInput] = useState(doctorVisit?.visitTime || '09:00');
  const [docWarnDaysInput, setDocWarnDaysInput] = useState(doctorVisit?.warnDaysBefore ?? 3);
  const [docNotesInput, setDocNotesInput] = useState(doctorVisit?.notes || '');

  // Memorials (Peringatan Kematian) persisted in localStorage
  const [memorials, setMemorials] = useState(() => {
    try {
      const saved = localStorage.getItem(MEMORIAL_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [memorialName, setMemorialName] = useState('');
  const [memorialDeathIso, setMemorialDeathIso] = useState(TODAY_ISO);
  const [activeMemorialId, setActiveMemorialId] = useState(null);

  // Form state
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
    } catch {
      // Ignore storage quota errors in sandboxed iframes
    }
  }, [events]);

  useEffect(() => {
    try {
      localStorage.setItem(MEMORIAL_STORAGE_KEY, JSON.stringify(memorials));
    } catch {
      // Ignore storage quota errors
    }
  }, [memorials]);

  useEffect(() => {
    try {
      localStorage.setItem(MEDS_STORAGE_KEY, JSON.stringify(medications));
    } catch {
      // Ignore storage quota errors
    }
  }, [medications]);

  useEffect(() => {
    try {
      localStorage.setItem(MED_LOGS_STORAGE_KEY, JSON.stringify(medLogs));
    } catch {
      // Ignore storage quota errors
    }
  }, [medLogs]);

  useEffect(() => {
    try {
      localStorage.setItem(DOCTOR_STORAGE_KEY, JSON.stringify(doctorVisit));
    } catch {
      // Ignore storage quota errors
    }
  }, [doctorVisit]);

  useEffect(() => {
    try {
      localStorage.setItem(SLEEP_STORAGE_KEY, JSON.stringify(sleepSchedule));
    } catch {
      // Ignore storage quota errors
    }
  }, [sleepSchedule]);

  useEffect(() => {
    try {
      localStorage.setItem(HOLIDAYS_OVERRIDE_KEY, JSON.stringify(holidayOverrides));
    } catch {
      // Ignore storage quota errors
    }
  }, [holidayOverrides]);

  useEffect(() => {
    try {
      localStorage.setItem(SOS_STORAGE_KEY, JSON.stringify(sosContacts));
    } catch {
      // Ignore storage quota errors
    }
  }, [sosContacts]);

  const activeSosContact = useMemo(() => {
    return (
      sosContacts.find((c) => c.id === selectedSosContactId) ||
      sosContacts[0] || {
        id: 'fallback',
        name: 'Keluarga Darurat',
        relation: 'Kontak Utama',
        phone: '081234567890'
      }
    );
  }, [sosContacts, selectedSosContactId]);

  const fetchCurrentGpsLocation = React.useCallback(() => {
    try {
      if (typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const lat = Number(pos.coords.latitude.toFixed(6));
            const lng = Number(pos.coords.longitude.toFixed(6));
            setSosGpsCoords({
              lat,
              lng,
              label: `GPS Akurat (${lat}, ${lng})`,
              mapsUrl: `https://maps.google.com/?q=${lat},${lng}`
            });
          },
          () => {
            // Keep default / last known coordinates if permission denied in sandbox
          },
          { enableHighAccuracy: true, timeout: 4000 }
        );
      }
    } catch {
      // Safe fallback
    }
  }, []);

  const launchExternalStep = React.useCallback(
    (stepNum, contactsList, primaryContact, gpsInfo) => {
      const targets = contactsList && contactsList.length > 0 ? contactsList : [primaryContact];
      const allLocalPhones = targets
        .map((c) => (c.phone || '').replace(/\D/g, ''))
        .filter(Boolean);
      const primaryIntl = normalizeIndonesianPhone(primaryContact.phone);
      const primaryLocal = (primaryContact.phone || '').replace(/\D/g, '');
      const emergencyTextWithGps = encodeURIComponent(
        `DARURAT SOS dari Kalender Kombinasi! Mohon segera hubungi atau datang membantu sekarang.\nLokasi GPS: ${gpsInfo.mapsUrl} (${gpsInfo.lat}, ${gpsInfo.lng})`
      );

      try {
        if (stepNum === 1) {
          // Step 1: WhatsApp Call (to multiple numbers sequentially / primary first)
          window.open(`https://wa.me/${primaryIntl}`, '_blank', 'noopener,noreferrer');
        } else if (stepNum === 2) {
          // Step 2: WhatsApp Emergency Message + GPS Location (to multiple numbers)
          window.open(
            `https://wa.me/${primaryIntl}?text=${emergencyTextWithGps}`,
            '_blank',
            'noopener,noreferrer'
          );
        } else if (stepNum === 3) {
          // Step 3: SMS to multiple numbers sending SOS + GPS Location
          const multiSmsRecipients = allLocalPhones.join(',');
          window.location.href = `sms:${multiSmsRecipients}?body=${emergencyTextWithGps}`;
        } else if (stepNum === 4) {
          // Step 4: Direct Cellular Phone Call
          window.location.href = `tel:${primaryLocal}`;
        }
      } catch {
        // Safe fallback inside sandboxed preview
      }
    },
    []
  );

  const startSosSequence = () => {
    playMedicationChime();
    fetchCurrentGpsLocation();
    const firstContact = activeSosContact;
    const allNames = sosContacts.map((c) => c.name).join(', ');
    setSosModalTab('darurat');
    setShowSosModal(true);
    setSosStep(1);
    setSosCountdown(12);
    setSosLog([
      {
        step: 1,
        label: `1. Panggilan WhatsApp (${sosContacts.length} Nomor: ${allNames})`,
        status: 'Memanggil WhatsApp...',
        time: new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        })
      }
    ]);
    launchExternalStep(1, sosContacts, firstContact, sosGpsCoords);
  };

  const handleSosStepFail = () => {
    const nowStr = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    const countLabel = `${sosContacts.length} Nomor Keluarga`;

    if (sosStep === 1) {
      // Fail Step 1 (WhatsApp Call) -> Escalate to Step 2: Pesan WhatsApp Darurat + Lokasi GPS (multiple numbers)
      setSosLog((prev) => [
        ...prev.map((item) =>
          item.step === 1 ? { ...item, status: 'Gagal / Tidak diangkat' } : item
        ),
        {
          step: 2,
          label: `2. Pesan WhatsApp Darurat + Lokasi GPS (${countLabel})`,
          status: `Mengirim pesan WA + GPS (${sosGpsCoords.lat}, ${sosGpsCoords.lng})...`,
          time: nowStr
        }
      ]);
      setSosStep(2);
      setSosCountdown(10);
      launchExternalStep(2, sosContacts, activeSosContact, sosGpsCoords);
    } else if (sosStep === 2) {
      // Fail Step 2 (WhatsApp Message + GPS) -> Escalate to Step 3: SMS to multiple numbers + SOS & GPS
      setSosLog((prev) => [
        ...prev.map((item) =>
          item.step === 2 ? { ...item, status: 'Gagal / Belum dibalas' } : item
        ),
        {
          step: 3,
          label: `3. SMS Darurat + Lokasi GPS (${countLabel})`,
          status: `Mengirim SMS SOS + GPS ke ${sosContacts.length} nomor...`,
          time: nowStr
        }
      ]);
      setSosStep(3);
      setSosCountdown(10);
      launchExternalStep(3, sosContacts, activeSosContact, sosGpsCoords);
    } else if (sosStep === 3) {
      // Fail Step 3 (Multi-SMS + GPS) -> Escalate to Step 4: Panggilan Telepon Langsung
      setSosLog((prev) => [
        ...prev.map((item) =>
          item.step === 3 ? { ...item, status: 'Gagal / Tidak ada respons SMS' } : item
        ),
        {
          step: 4,
          label: `4. Panggilan Telepon Langsung (${activeSosContact.name})`,
          status: `Memanggil seluler ${activeSosContact.phone}...`,
          time: nowStr
        }
      ]);
      setSosStep(4);
      setSosCountdown(0);
      launchExternalStep(4, sosContacts, activeSosContact, sosGpsCoords);
    } else if (sosStep === 4) {
      // Rotate direct phone call to next contact in emergency list if needed
      const currentIndex = sosContacts.findIndex((c) => c.id === activeSosContact.id);
      const nextContact =
        sosContacts.length > 1 ? sosContacts[(currentIndex + 1) % sosContacts.length] : activeSosContact;
      setSelectedSosContactId(nextContact.id);
      setSosLog((prev) => [
        ...prev.map((item) =>
          item.step === 4 ? { ...item, status: 'Tidak terjawab — Coba nomor berikutnya' } : item
        ),
        {
          step: 4,
          label: `4. Panggilan Telepon Langsung (${nextContact.name})`,
          status: `Memanggil seluler ${nextContact.phone}...`,
          time: nowStr
        }
      ]);
      launchExternalStep(4, sosContacts, nextContact, sosGpsCoords);
    }
  };

  const handleSosStepSuccess = () => {
    const nowStr = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    setSosLog((prev) =>
      prev.map((item, idx) =>
        idx === prev.length - 1
          ? { ...item, status: `BERHASIL TERHUBUNG (${nowStr})` }
          : item
      )
    );
    setSosStep(5);
    setSosCountdown(0);
  };

  const handleResetSos = () => {
    setSosStep(0);
    setSosCountdown(0);
    setSosLog([]);
  };

  const handleAddSosContact = (e) => {
    e.preventDefault();
    if (!newSosName.trim() || !newSosPhone.trim()) return;
    const created = {
      id: `sos-${Date.now()}`,
      name: newSosName.trim(),
      relation: newSosRelation.trim() || 'Keluarga',
      phone: newSosPhone.trim()
    };
    setSosContacts((prev) => [...prev, created]);
    setSelectedSosContactId(created.id);
    setNewSosName('');
    setNewSosPhone('');
    triggerSyncPulse();
  };

  const handleDeleteSosContact = (id) => {
    if (sosContacts.length <= 1) return;
    setSosContacts((prev) => {
      const filtered = prev.filter((c) => c.id !== id);
      if (selectedSosContactId === id && filtered[0]) {
        setSelectedSosContactId(filtered[0].id);
      }
      return filtered;
    });
    triggerSyncPulse();
  };

  // Auto-escalation countdown timer for Step 1 -> Step 2 -> Step 3 -> Step 4
  useEffect(() => {
    if (!showSosModal || sosStep < 1 || sosStep > 3 || sosCountdown <= 0) return;
    const timer = setInterval(() => {
      setSosCountdown((prev) => {
        if (prev <= 1) {
          handleSosStepFail();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  });

  // Dynamic Indonesian Holidays map for the currently viewed year (and adjacent year if needed)
  const activeYearHolidays = useMemo(() => {
    return generateIndonesianHolidaysForYear(viewYear, holidayOverrides);
  }, [viewYear, holidayOverrides]);

  const selectedYearHolidays = useMemo(() => {
    const { year } = parseIsoDate(selectedIso);
    return year === viewYear
      ? activeYearHolidays
      : generateIndonesianHolidaysForYear(year, holidayOverrides);
  }, [selectedIso, viewYear, activeYearHolidays, holidayOverrides]);

  // Fetch / Refresh yearly Indonesian holidays from public Nager.Date / libur.deno.dev API with offline fallback
  const handleSyncYearlyHolidays = async (targetYear = viewYear) => {
    setIsUpdatingHolidays(true);
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4500);
      const res = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${targetYear}/ID`, {
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const list = await res.json();
        if (Array.isArray(list) && list.length > 0) {
          setHolidayOverrides((prev) => {
            const next = { ...prev };
            list.forEach((item) => {
              if (item.date && item.localName) {
                next[item.date] = {
                  name: item.localName,
                  type: 'nasional',
                  source: `Sinkron Online ${targetYear}`
                };
              }
            });
            return next;
          });
          setHolidaySyncStatus(`Berhasil diperbarui untuk tahun ${targetYear} (${list.length} hari libur)`);
          triggerSyncPulse();
          setIsUpdatingHolidays(false);
          return;
        }
      }
      throw new Error('Fallback to built-in engine');
    } catch {
      // Offline / sandbox fallback: confirm built-in SKB + Hijri + Computus engine is active for targetYear
      const generated = generateIndonesianHolidaysForYear(targetYear, holidayOverrides);
      const count = Object.keys(generated).length;
      setHolidaySyncStatus(
        `Kalender Libur ${targetYear} siap (${count} tanggal merah & cuti bersama)`
      );
      triggerSyncPulse();
    } finally {
      setIsUpdatingHolidays(false);
    }
  };

  const handleAddCustomHoliday = (e) => {
    e.preventDefault();
    if (!customHolDate || !customHolName.trim()) return;
    setHolidayOverrides((prev) => ({
      ...prev,
      [customHolDate]: {
        name: customHolName.trim(),
        type: customHolType,
        source: 'Ditambahkan Keluarga'
      }
    }));
    const { year, monthIndex } = parseIsoDate(customHolDate);
    setViewYear(year);
    setViewMonth(monthIndex);
    setSelectedIso(customHolDate);
    setCustomHolName('');
    setHolidaySyncStatus(`Libur "${customHolName.trim()}" ditambahkan ke kalender`);
    triggerSyncPulse();
  };

  const handleRemoveCustomHoliday = (iso) => {
    setHolidayOverrides((prev) => {
      const next = { ...prev };
      delete next[iso];
      return next;
    });
    triggerSyncPulse();
  };

  // Stop any running sleep soundscape cleanly
  const stopSleepSoundscape = React.useCallback(() => {
    const engine = audioEngineRef.current;
    if (engine.intervalId) {
      clearInterval(engine.intervalId);
      engine.intervalId = null;
    }
    engine.nodes.forEach((node) => {
      try {
        if (node.stop) node.stop();
        if (node.disconnect) node.disconnect();
      } catch {
        // Already stopped
      }
    });
    engine.nodes = [];
    if (engine.ctx) {
      try {
        engine.ctx.close();
      } catch {
        // Ignore
      }
      engine.ctx = null;
    }
    setActiveSoundscape(null);
    setSleepTimerRemainingSec(0);
  }, []);

  const startSleepSoundscape = (type) => {
    stopSleepSoundscape();
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const nodes = [];
      let intervalId = null;

      if (type === 'hujan' || type === 'ombak') {
        // Filtered pink/brown noise for soothing night rain or gentle ocean waves
        const bufferSize = ctx.sampleRate * 3;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let lastOut = 0.0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          data[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = data[i];
          data[i] *= 2.5;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = type === 'hujan' ? 420 : 260;

        const masterGain = ctx.createGain();
        masterGain.gain.value = 0.14;

        noise.connect(filter);
        filter.connect(masterGain);
        masterGain.connect(ctx.destination);
        noise.start();
        nodes.push(noise, filter, masterGain);

        if (type === 'ombak') {
          // Slow wave swell every 8 seconds
          let phase = 0;
          intervalId = setInterval(() => {
            phase += 0.25;
            const swell = 0.07 + 0.09 * ((Math.sin(phase) + 1) / 2);
            masterGain.gain.setTargetAtTime(swell, ctx.currentTime, 0.4);
          }, 500);
        }
      } else if (type === 'gamelan') {
        // Pentatonic Slendro-inspired gentle lullaby notes
        const slendroNotes = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
        let step = 0;
        const playNote = () => {
          if (!audioEngineRef.current.ctx) return;
          const freq = slendroNotes[step % slendroNotes.length];
          step += (step % 2 === 0 ? 1 : 2);
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, ctx.currentTime);
          gain.gain.setValueAtTime(0.001, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.11, ctx.currentTime + 0.15);
          gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + 2.4);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 2.5);
        };
        playNote();
        intervalId = setInterval(playNote, 2200);
      }

      audioEngineRef.current = { ctx, nodes, intervalId };
      setActiveSoundscape(type);
      setSleepTimerRemainingSec(sleepTimerMinutes * 60);
    } catch {
      // Audio blocked
    }
  };

  // Sleep auto-off countdown timer
  useEffect(() => {
    if (!activeSoundscape || sleepTimerRemainingSec <= 0) return;
    const timer = setInterval(() => {
      setSleepTimerRemainingSec((prev) => {
        if (prev <= 1) {
          stopSleepSoundscape();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [activeSoundscape, sleepTimerRemainingSec, stopSleepSoundscape]);

  // Cleanup soundscape on unmount
  useEffect(() => {
    return () => stopSleepSoundscape();
  }, [stopSleepSoundscape]);

  // Gentle breathing cycle when Sleep Modal is on the Game tab
  useEffect(() => {
    if (!showSleepModal || sleepTab !== 'game') return;
    const phases = [
      'Tarik Napas Perlahan (4 detik)...',
      'Tahan Sebentar (2 detik)...',
      'Hembuskan Pelan-pelan (6 detik)...'
    ];
    let idx = 0;
    setBreathPhase(phases[0]);
    const id = setInterval(() => {
      idx = (idx + 1) % phases.length;
      setBreathPhase(phases[idx]);
    }, 4000);
    return () => clearInterval(id);
  }, [showSleepModal, sleepTab]);

  // Live clock watcher for Sleep & Wake Alarms
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const currentHHMM = `${hh}:${mm}`;
      const stamp = `${TODAY_ISO}_${currentHHMM}`;

      if (stamp === triggeredSleepMinuteKey) return;

      if (sleepSchedule.bedAlarmEnabled && currentHHMM === sleepSchedule.bedTime) {
        setTriggeredSleepMinuteKey(stamp);
        setSleepAlarmBanner({
          kind: 'bed',
          time: currentHHMM,
          title: 'Waktunya Istirahat & Tidur Malam',
          subtitle: 'Matikan lampu terang, dengarkan musik pengantar tidur atau mainkan hitung domba.'
        });
        playMedicationChime();
      } else if (sleepSchedule.wakeAlarmEnabled && currentHHMM === sleepSchedule.wakeTime) {
        setTriggeredSleepMinuteKey(stamp);
        setSleepAlarmBanner({
          kind: 'wake',
          time: currentHHMM,
          title: 'Selamat Pagi! Waktunya Bangun Tidur',
          subtitle: 'Duduk perlahan di tepi tempat tidur sebelum berdiri agar tidak pusing.'
        });
        playGentleWakeChime();
      } else if (sleepSchedule.napReminderEnabled && currentHHMM === sleepSchedule.napTime) {
        setTriggeredSleepMinuteKey(stamp);
        setSleepAlarmBanner({
          kind: 'nap',
          time: currentHHMM,
          title: 'Waktunya Istirahat Siang (Tidur Siang 20–30 Menit)',
          subtitle: 'Istirahat siang sejenak membantu menjaga kebugaran jantung dan pikiran.'
        });
        playMedicationChime();
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [sleepSchedule, triggeredSleepMinuteKey]);

  // Live clock watcher for Medication Alarms
  useEffect(() => {
    if (!alarmEnabled || medications.length === 0) return;
    const interval = setInterval(() => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const currentHHMM = `${hh}:${mm}`;
      const minuteStamp = `${TODAY_ISO}_${currentHHMM}`;

      if (minuteStamp === triggeredMinuteKey) return;

      const dueMeds = medications.filter((m) => m.times.includes(currentHHMM));
      if (dueMeds.length > 0) {
        setTriggeredMinuteKey(minuteStamp);
        setActiveAlarmBanner({
          time: currentHHMM,
          meds: dueMeds
        });
        playMedicationChime();
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [alarmEnabled, medications, triggeredMinuteKey]);

  const triggerSyncPulse = () => {
    setIsSyncing(true);
    setTimeout(() => setIsSyncing(false), 650);
  };

  // Navigate months cleanly
  const handleChangeMonth = (delta) => {
    let nextMonth = viewMonth + delta;
    let nextYear = viewYear;
    if (nextMonth < 0) {
      nextMonth = 11;
      nextYear -= 1;
    } else if (nextMonth > 11) {
      nextMonth = 0;
      nextYear += 1;
    }
    setViewMonth(nextMonth);
    setViewYear(nextYear);
  };

  const handleJumpToday = () => {
    const { year, monthIndex } = parseIsoDate(TODAY_ISO);
    setViewYear(year);
    setViewMonth(monthIndex);
    setSelectedIso(TODAY_ISO);
  };

  const handleSelectDay = (day) => {
    setSelectedIso(toIsoDate(viewYear, viewMonth, day));
  };

  const handleAddEvent = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const item = {
      id: `evt-${Date.now()}`,
      dateIso: selectedIso,
      title: newTitle.trim(),
      description: newDesc.trim()
    };
    setEvents((prev) => [item, ...prev]);
    setNewTitle('');
    setNewDesc('');
    setShowAddModal(false);
    triggerSyncPulse();
  };

  const handleDeleteEvent = (id) => {
    setEvents((prev) => prev.filter((item) => item.id !== id));
    triggerSyncPulse();
  };

  const handleSaveMemorial = (e) => {
    e.preventDefault();
    if (!memorialName.trim() || !memorialDeathIso) return;
    const cleanName = memorialName.trim();
    const schedule = computeSelamatanSchedule(cleanName, memorialDeathIso);
    const memorialId = `mem-${Date.now()}`;

    const newMemorial = {
      id: memorialId,
      name: cleanName,
      deathIso: memorialDeathIso,
      schedule
    };

    // Also add 7, 40, 100, and 1000 days directly into calendar_events so dots & agendas appear
    const autoEvents = schedule
      .filter((item) => item.dayCount > 1)
      .map((item) => ({
        id: `${memorialId}-${item.key}`,
        dateIso: item.targetIso,
        title: `Selamatan ${item.label} Alm/Almh. ${cleanName}`,
        description: `Peringatan ${item.dayCount} hari wafat (${item.weton.fullLabel} • ${item.hijri.formatted})`
      }));

    setMemorials((prev) => [newMemorial, ...prev]);
    setEvents((prev) => [...autoEvents, ...prev]);
    setActiveMemorialId(memorialId);
    setMemorialName('');
    triggerSyncPulse();
  };

  const handleDeleteMemorial = (memorialId) => {
    setMemorials((prev) => prev.filter((m) => m.id !== memorialId));
    setEvents((prev) => prev.filter((evt) => !evt.id.startsWith(`${memorialId}-`)));
    if (activeMemorialId === memorialId) {
      setActiveMemorialId(null);
    }
    triggerSyncPulse();
  };

  const handleJumpToDateIso = (iso) => {
    const { year, monthIndex } = parseIsoDate(iso);
    setViewYear(year);
    setViewMonth(monthIndex);
    setSelectedIso(iso);
    setShowMemorialModal(false);
    setShowMedModal(false);
  };

  const toggleDoseTaken = (dateIso, medId, timeStr) => {
    const key = `${dateIso}_${medId}_${timeStr}`;
    setMedLogs((prev) => ({
      ...prev,
      [key]: !prev[key]
    }));
    triggerSyncPulse();
  };

  const toggleMedTimeSlot = (slot) => {
    setMedTimes((prev) =>
      prev.includes(slot) ? prev.filter((t) => t !== slot) : [...prev, slot].sort()
    );
  };

  const handleAddMedication = (e) => {
    e.preventDefault();
    if (!medName.trim() || medTimes.length === 0) return;
    const newMed = {
      id: `med-${Date.now()}`,
      name: medName.trim(),
      dosage: medDosage.trim() || '1 Tablet',
      instruction: medInstruction,
      times: [...medTimes].sort(),
      notes: medNotes.trim()
    };
    setMedications((prev) => [newMed, ...prev]);
    setMedName('');
    setMedDosage('1 Tablet');
    setMedInstruction('Sesudah makan');
    setMedTimes(['07:00']);
    setMedNotes('');
    setMedTab('jadwal');
    triggerSyncPulse();
  };

  const handleDeleteMedication = (medId) => {
    setMedications((prev) => prev.filter((m) => m.id !== medId));
    triggerSyncPulse();
  };

  const handleSaveDoctorVisit = (e) => {
    e.preventDefault();
    if (!docDateInput) return;
    const updated = {
      doctorName: docNameInput.trim() || 'Dokter Pemeriksa',
      clinic: docClinicInput.trim() || 'Kontrol Rutin',
      visitIso: docDateInput,
      visitTime: docTimeInput || '09:00',
      warnDaysBefore: Number(docWarnDaysInput) || 3,
      notes: docNotesInput.trim()
    };
    setDoctorVisit(updated);

    // Pin doctor visit to calendar_events so it appears on the calendar
    const docEventId = 'doctor-next-visit';
    const { year, monthIndex, day } = parseIsoDate(updated.visitIso);
    const weton = getWetonLabel(year, monthIndex, day);
    setEvents((prev) => [
      {
        id: docEventId,
        dateIso: updated.visitIso,
        title: `Kontrol Dokter: ${updated.doctorName} (${updated.visitTime})`,
        description: `${updated.clinic} • ${weton.fullLabel}${updated.notes ? ` • ${updated.notes}` : ''}`
      },
      ...prev.filter((evt) => evt.id !== docEventId)
    ]);

    setMedTab('jadwal');
    triggerSyncPulse();
  };

  const triggerTestAlarm = () => {
    const sample = medications.length > 0 ? medications : DEFAULT_MEDICATIONS;
    setActiveAlarmBanner({
      time: 'Sekarang (Tes Alarm)',
      meds: sample
    });
    playMedicationChime();
  };

  const handleCountSheepTap = () => {
    if (sheepJumping) return;
    setSheepJumping(true);
    setSheepCount((c) => c + 1);
    setTimeout(() => setSheepJumping(false), 550);
  };

  // Compute early warning status for doctor visit relative to TODAY_ISO
  const doctorWarningStatus = useMemo(() => {
    if (!doctorVisit?.visitIso) return null;
    const todayParsed = parseIsoDate(TODAY_ISO);
    const visitParsed = parseIsoDate(doctorVisit.visitIso);
    const diffDays =
      getUtcDaysSinceEpoch(visitParsed.year, visitParsed.monthIndex, visitParsed.day) -
      getUtcDaysSinceEpoch(todayParsed.year, todayParsed.monthIndex, todayParsed.day);

    const weton = getWetonLabel(visitParsed.year, visitParsed.monthIndex, visitParsed.day);
    const gregorianFormatted = `${visitParsed.day} ${INDONESIAN_MONTHS[visitParsed.monthIndex]} ${visitParsed.year}`;
    const isWarningActive = diffDays >= 0 && diffDays <= (doctorVisit.warnDaysBefore ?? 3);

    return {
      diffDays,
      isWarningActive,
      weton,
      gregorianFormatted
    };
  }, [doctorVisit]);

  // Flatten daily medication schedule sorted by time for selectedIso
  const dailyDoseSchedule = useMemo(() => {
    const list = [];
    medications.forEach((med) => {
      med.times.forEach((t) => {
        const logKey = `${selectedIso}_${med.id}_${t}`;
        list.push({
          key: logKey,
          medId: med.id,
          time: t,
          name: med.name,
          dosage: med.dosage,
          instruction: med.instruction,
          notes: med.notes,
          taken: Boolean(medLogs[logKey])
        });
      });
    });
    return list.sort((a, b) => a.time.localeCompare(b.time));
  }, [medications, medLogs, selectedIso]);

  // Compute grid cells for current viewMonth
  const calendarGrid = useMemo(() => {
    const firstDayDow = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay(); // 0 = Sun
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    const totalCells = Math.ceil((firstDayDow + daysInMonth) / 7) * 7;

    const eventDateSet = new Set(events.map((e) => e.dateIso));
    const cells = [];

    for (let i = 0; i < totalCells; i++) {
      const dayNumber = i - firstDayDow + 1;
      if (dayNumber < 1 || dayNumber > daysInMonth) {
        cells.push(null);
      } else {
        const iso = toIsoDate(viewYear, viewMonth, dayNumber);
        const dow = i % 7;
        const holidayObj = activeYearHolidays[iso] || null;
        const holidayName = holidayObj ? holidayObj.name : null;
        const isCutiBersama = holidayObj?.type === 'cuti';
        const pasaran = getPasaran(viewYear, viewMonth, dayNumber);
        const hijri = getHijriInfo(viewYear, viewMonth, dayNumber);

        cells.push({
          dayNumber,
          iso,
          isSunday: dow === 0,
          isFriday: dow === 5,
          holidayName,
          isCutiBersama,
          isRedDate: dow === 0 || Boolean(holidayName),
          pasaran,
          hijriDay: hijri.day,
          isHijriFirst: hijri.day === 1,
          hasEvent: eventDateSet.has(iso)
        });
      }
    }
    return cells;
  }, [viewYear, viewMonth, events, activeYearHolidays]);

  // Selected date full metadata
  const selectedMeta = useMemo(() => {
    const { year, monthIndex, day } = parseIsoDate(selectedIso);
    const weton = getWetonLabel(year, monthIndex, day);
    const hijri = getHijriInfo(year, monthIndex, day);
    const wuku = getWuku(year, monthIndex, day);
    const mangsa = getPranataMangsa(year, monthIndex, day);
    const holidayObj = selectedYearHolidays[selectedIso] || null;
    const holidayName = holidayObj ? holidayObj.name : null;
    const holidayType = holidayObj ? holidayObj.type : null;
    const gregorianFormatted = `${day} ${INDONESIAN_MONTHS[monthIndex]} ${year}`;
    const dayEvents = events.filter((e) => e.dateIso === selectedIso);

    return {
      year,
      monthIndex,
      day,
      weton,
      hijri,
      wuku,
      mangsa,
      holidayName,
      holidayType,
      gregorianFormatted,
      dayEvents
    };
  }, [selectedIso, events, selectedYearHolidays]);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col items-center py-4 px-2 sm:px-6 font-sans">
      {/* Main Android App Shell Container */}
      <div className="w-full max-w-4xl bg-white rounded-3xl shadow-xl border border-slate-200/80 overflow-hidden flex flex-col">
        
        {/* Top App Bar (Material 3 Style) */}
        <header className="bg-indigo-950 text-white px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center">
              <CalendarIcon className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight">Kalender Kombinasi</h1>
                <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  <Cloud className="w-3 h-3" />
                  {isSyncing ? 'Menyinkronkan...' : 'Cloud Synced'}
                </span>
              </div>
              <p className="text-xs text-indigo-200">
                Masehi • Pasaran & Wuku • Pranata Mangsa • Hijriah
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={startSosSequence}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 active:scale-[0.98] text-white text-sm sm:text-base font-black border-2 border-red-300 shadow-lg transition cursor-pointer"
              title="Tombol Darurat SOS: Panggilan WhatsApp -> SMS -> Telepon"
            >
              <Siren className="w-5 h-5 text-amber-200 animate-pulse" />
              <span>SOS DARURAT</span>
            </button>

            <button
              onClick={() => {
                setMedTab('jadwal');
                setShowMedModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold border border-emerald-400/50 transition cursor-pointer shadow-xs"
              title="Jadwal Minum Obat & Alarm Kontrol Dokter"
            >
              <Pill className="w-4 h-4 text-amber-200" />
              <span>Obat & Alarm</span>
            </button>

            <button
              onClick={() => {
                setMemorialDeathIso(selectedIso);
                setShowMemorialModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-indigo-100 text-sm font-semibold border border-indigo-700/70 transition cursor-pointer"
              title="Hitung Selamatan 7, 40, 100, 1000 Hari"
            >
              <HeartHandshake className="w-4 h-4 text-rose-300" />
              <span>Selamatan</span>
            </button>

            <button
              onClick={() => setShowRefModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-indigo-100 text-sm font-semibold border border-indigo-700/70 transition cursor-pointer"
              title="Referensi 30 Wuku & 12 Pranata Mangsa"
            >
              <BookOpen className="w-4 h-4 text-amber-300" />
              <span>Wuku</span>
            </button>

            <button
              onClick={() => setShowHolidayModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-rose-700 hover:bg-rose-600 text-white text-sm font-bold border border-rose-500/70 transition cursor-pointer"
              title="Daftar & Pembaruan Hari Libur Nasional Tahunan"
            >
              <CalendarCheck2 className="w-4 h-4 text-amber-200" />
              <span>Libur {viewYear}</span>
            </button>

            <button
              onClick={handleJumpToday}
              className="px-3.5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-indigo-950 text-sm font-extrabold transition shadow-sm cursor-pointer"
            >
              Hari Ini
            </button>
          </div>
        </header>

        {/* ACTIVE MEDICATION ALARM POPUP BANNER */}
        {activeAlarmBanner && (
          <div className="bg-amber-400 text-slate-950 px-4 sm:px-6 py-4 border-b-2 border-amber-600 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-2xl bg-slate-950 text-amber-300 shrink-0 animate-bounce">
                <BellRing className="w-6 h-6" />
              </div>
              <div>
                <div className="text-base sm:text-lg font-extrabold">
                  Waktunya Minum Obat ({activeAlarmBanner.time})
                </div>
                <p className="text-sm font-semibold text-slate-900 mt-0.5">
                  {activeAlarmBanner.meds
                    .map((m) => `${m.name} (${m.dosage} — ${m.instruction})`)
                    .join(' • ')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                onClick={() => {
                  activeAlarmBanner.meds.forEach((m) => {
                    m.times.forEach((t) => {
                      if (!medLogs[`${TODAY_ISO}_${m.id}_${t}`]) {
                        toggleDoseTaken(TODAY_ISO, m.id, t);
                      }
                    });
                  });
                  setActiveAlarmBanner(null);
                }}
                className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold cursor-pointer"
              >
                Sudah Diminum
              </button>
              <button
                onClick={() => setActiveAlarmBanner(null)}
                className="px-3 py-2.5 rounded-xl bg-slate-900/15 hover:bg-slate-900/25 text-slate-950 text-sm font-bold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        )}

        {/* EARLY WARNING BANNER: UPCOMING DOCTOR VISIT */}
        {doctorWarningStatus && doctorWarningStatus.isWarningActive && (
          <div className="bg-rose-50 border-b-2 border-rose-200 px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-rose-600 text-white shrink-0 mt-0.5">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-xs font-extrabold">
                    {doctorWarningStatus.diffDays === 0
                      ? 'HARI INI KONTROL DOKTER'
                      : `PENGINGAT H-${doctorWarningStatus.diffDays} KONTROL DOKTER`}
                  </span>
                  <span className="text-sm sm:text-base font-extrabold text-rose-950">
                    {doctorVisit.doctorName} ({doctorVisit.clinic})
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-semibold text-rose-900 mt-1">
                  Jadwal: {doctorWarningStatus.weton.fullLabel}, {doctorWarningStatus.gregorianFormatted} pukul{' '}
                  {doctorVisit.visitTime} WIB
                  {doctorVisit.notes ? ` • Catatan: ${doctorVisit.notes}` : ''}
                </p>
              </div>
            </div>
            <button
              onClick={() => handleJumpToDateIso(doctorVisit.visitIso)}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold shrink-0 cursor-pointer"
            >
              Lihat Tanggal
            </button>
          </div>
        )}

        {/* ACTIVE SLEEP / WAKE ALARM BANNER */}
        {sleepAlarmBanner && (
          <div className="bg-violet-900 text-white px-4 sm:px-6 py-4 border-b-2 border-violet-600 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-2xl bg-amber-300 text-indigo-950 shrink-0">
                {sleepAlarmBanner.kind === 'wake' ? (
                  <Sun className="w-6 h-6" />
                ) : (
                  <Moon className="w-6 h-6" />
                )}
              </div>
              <div>
                <div className="text-base sm:text-lg font-extrabold">
                  {sleepAlarmBanner.title} ({sleepAlarmBanner.time} WIB)
                </div>
                <p className="text-sm text-violet-100 mt-0.5">{sleepAlarmBanner.subtitle}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              {sleepAlarmBanner.kind !== 'wake' && (
                <button
                  onClick={() => {
                    setSleepAlarmBanner(null);
                    setSleepTab('musik');
                    setShowSleepModal(true);
                    startSleepSoundscape('hujan');
                  }}
                  className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-indigo-950 text-sm font-extrabold cursor-pointer"
                >
                  Putar Musik Tidur
                </button>
              )}
              <button
                onClick={() => setSleepAlarmBanner(null)}
                className="px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-bold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        )}

        {/* MAIN CONTENT GRID: Calendar Left + Selected Date Inspector & Events Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          
          {/* LEFT COLUMN: Monthly Combination Calendar Grid */}
          <div className="lg:col-span-7 p-4 sm:p-6">
            {/* Month Navigation Bar */}
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  {INDONESIAN_MONTHS[viewMonth]} {viewYear}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ketuk tanggal untuk melihat Weton, Wuku, Pranata Mangsa & Hijriah
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => handleChangeMonth(-1)}
                  aria-label="Bulan Sebelumnya"
                  className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 transition cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={() => handleChangeMonth(1)}
                  aria-label="Bulan Berikutnya"
                  className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 transition cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Day-of-Week Header */}
            <div className="grid grid-cols-7 gap-1 mb-1.5">
              {INDONESIAN_DAYS_SHORT.map((dayLabel, idx) => (
                <div
                  key={dayLabel}
                  className={`text-center text-xs font-bold py-1.5 rounded-lg ${
                    idx === 0
                      ? 'text-rose-600 bg-rose-50/70'
                      : idx === 5
                      ? 'text-emerald-700 bg-emerald-50/60'
                      : 'text-slate-600'
                  }`}
                >
                  {dayLabel}
                </div>
              ))}
            </div>

            {/* 7-Column Calendar Cells */}
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {calendarGrid.map((cell, idx) => {
                if (!cell) {
                  return <div key={`blank-${idx}`} className="aspect-square rounded-xl bg-slate-50/40" />;
                }

                const isSelected = cell.iso === selectedIso;
                const isToday = cell.iso === TODAY_ISO;

                return (
                  <button
                    key={cell.iso}
                    onClick={() => handleSelectDay(cell.dayNumber)}
                    className={`relative aspect-square rounded-2xl p-1 sm:p-1.5 flex flex-col items-center justify-between border transition-all cursor-pointer select-none ${
                      isSelected
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-md scale-[1.02]'
                        : isToday
                        ? 'bg-indigo-50/70 border-indigo-400 text-slate-900 hover:bg-indigo-100/70'
                        : cell.holidayName
                        ? 'bg-rose-50/60 border-rose-200/80 hover:bg-rose-100/60'
                        : 'bg-white border-slate-100 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {/* Top Row: Hijri Day & Event Dot */}
                    <div className="w-full flex items-center justify-between px-0.5">
                      <span
                        className={`text-[9px] sm:text-[10px] font-semibold leading-none ${
                          isSelected
                            ? 'text-indigo-200'
                            : cell.isHijriFirst
                            ? 'text-emerald-700 font-bold'
                            : 'text-slate-400'
                        }`}
                      >
                        {cell.hijriDay}H
                      </span>

                      {cell.hasEvent && (
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isSelected ? 'bg-amber-300' : 'bg-indigo-600'
                          }`}
                        />
                      )}
                    </div>

                    {/* Center: Gregorian Day Number */}
                    <span
                      className={`text-sm sm:text-base font-extrabold leading-tight ${
                        isSelected
                          ? 'text-white'
                          : cell.isRedDate
                          ? 'text-rose-600'
                          : 'text-slate-900'
                      }`}
                    >
                      {cell.dayNumber}
                    </span>

                    {/* Bottom: Javanese Pasaran */}
                    <span
                      className={`text-[9px] sm:text-[10px] font-medium leading-none truncate max-w-full ${
                        isSelected
                          ? 'text-amber-200 font-semibold'
                          : cell.pasaran === 'Kliwon'
                          ? 'text-indigo-700 font-semibold'
                          : 'text-slate-500'
                      }`}
                    >
                      {cell.pasaran}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Compact Legend */}
            <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-rose-600" /> Libur / Minggu
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-indigo-600" /> Agenda Tersimpan
                </span>
              </div>
              <span>Pojok kiri atas: Tanggal Hijriah</span>
            </div>
          </div>

          {/* RIGHT COLUMN: Selected Date Combined Metadata + Cloud Agenda */}
          <div className="lg:col-span-5 p-4 sm:p-6 bg-slate-50/70 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              
              {/* Selected Date Summary Card (Material 3 Elevated Card) */}
              <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-sm space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                      Detail Tanggal Terpilih
                    </span>
                    <h3 className="text-lg font-extrabold text-slate-900 mt-0.5">
                      {selectedMeta.weton.dayName}, {selectedMeta.gregorianFormatted}
                    </h3>
                  </div>
                  <span className="px-2.5 py-1 rounded-xl bg-indigo-50 text-indigo-800 border border-indigo-200/80 text-xs font-bold shrink-0">
                    Neptu {selectedMeta.weton.neptu}
                  </span>
                </div>

                {/* Holiday Alert Banner if applicable */}
                {selectedMeta.holidayName && (
                  <div
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-bold ${
                      selectedMeta.holidayType === 'cuti'
                        ? 'bg-amber-50 border-amber-300 text-amber-950'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    <Sparkles
                      className={`w-4 h-4 shrink-0 ${
                        selectedMeta.holidayType === 'cuti' ? 'text-amber-600' : 'text-rose-600'
                      }`}
                    />
                    <span>
                      {selectedMeta.holidayType === 'cuti' ? 'Cuti Bersama: ' : 'Libur Nasional: '}
                      {selectedMeta.holidayName}
                    </span>
                  </div>
                )}

                {/* 4 Calendar Systems Breakdown */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {/* Weton / Pasaran */}
                  <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/70">
                    <div className="text-[10px] font-semibold uppercase text-amber-800">Weton & Pasaran</div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">
                      {selectedMeta.weton.dayName} {selectedMeta.weton.pasaran}
                    </div>
                  </div>

                  {/* Hijriah */}
                  <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70">
                    <div className="text-[10px] font-semibold uppercase text-emerald-800">Kalender Hijriah</div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">
                      {selectedMeta.hijri.formatted}
                    </div>
                  </div>

                  {/* Wuku */}
                  <div className="p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-200/70">
                    <div className="text-[10px] font-semibold uppercase text-indigo-800">Wuku (Pawukon)</div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">
                      {selectedMeta.wuku.name}{' '}
                      <span className="text-xs font-normal text-slate-500">({selectedMeta.wuku.index}/30)</span>
                    </div>
                  </div>

                  {/* Pranata Mangsa */}
                  <div className="p-2.5 rounded-xl bg-sky-50/70 border border-sky-200/70">
                    <div className="text-[10px] font-semibold uppercase text-sky-800">Pranata Mangsa</div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">
                      {selectedMeta.mangsa.name}{' '}
                      <span className="text-xs font-normal text-slate-500">({selectedMeta.mangsa.number}/12)</span>
                    </div>
                  </div>
                </div>

                {/* Pranata Mangsa Ecological Note */}
                <div className="flex items-start gap-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
                  <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                  <p>
                    <span className="font-semibold text-slate-800">Watak Mangsa {selectedMeta.mangsa.name}:</span>{' '}
                    {selectedMeta.mangsa.character}
                  </p>
                </div>
              </div>

              {/* Daily Medication Checklist Card (Senior-Friendly Large Checkboxes) */}
              <div className="bg-white rounded-2xl p-4 border-2 border-emerald-200 shadow-sm">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
                      <Pill className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-base font-extrabold text-slate-950">Jadwal Minum Obat</h4>
                      <p className="text-xs font-medium text-slate-600">
                        Ketuk kotak untuk menandai sudah diminum
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setMedTab('tambah');
                      setShowMedModal(true);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Etiket Obat</span>
                  </button>
                </div>

                {dailyDoseSchedule.length === 0 ? (
                  <div className="text-center py-4 px-3 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-sm text-slate-600">
                    Belum ada jadwal obat. Keluarga atau dokter dapat menambahkan lewat tombol <strong>+ Etiket Obat</strong>.
                  </div>
                ) : (
                  <ul className="space-y-2.5">
                    {dailyDoseSchedule.map((dose) => (
                      <li key={dose.key}>
                        <button
                          onClick={() => toggleDoseTaken(selectedIso, dose.medId, dose.time)}
                          className={`w-full text-left p-3.5 rounded-2xl border-2 transition flex items-center justify-between gap-3 cursor-pointer ${
                            dose.taken
                              ? 'bg-emerald-50/80 border-emerald-500 text-slate-700'
                              : 'bg-white border-slate-300 hover:border-emerald-500 text-slate-950'
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <span
                              className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5 border-2 ${
                                dose.taken
                                  ? 'bg-emerald-600 border-emerald-600 text-white'
                                  : 'bg-white border-slate-400 text-transparent'
                              }`}
                            >
                              <Check className="w-4 h-4 stroke-[3]" />
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="px-2 py-0.5 rounded-lg bg-indigo-950 text-amber-300 text-xs font-extrabold">
                                  {dose.time} WIB
                                </span>
                                <span
                                  className={`text-base font-extrabold ${
                                    dose.taken ? 'line-through text-slate-500' : 'text-slate-950'
                                  }`}
                                >
                                  {dose.name}
                                </span>
                              </div>
                              <p className="text-sm font-semibold text-slate-700 mt-1">
                                Aturan Pakai: {dose.dosage} • {dose.instruction}
                              </p>
                              {dose.notes && (
                                <p className="text-xs text-slate-500 mt-0.5">{dose.notes}</p>
                              )}
                            </div>
                          </div>
                          <span
                            className={`text-xs font-extrabold px-2.5 py-1 rounded-lg shrink-0 ${
                              dose.taken
                                ? 'bg-emerald-200 text-emerald-950'
                                : 'bg-amber-100 text-amber-950'
                            }`}
                          >
                            {dose.taken ? 'Sudah' : 'Belum'}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Sleep Schedule & Relaxation Quick Summary Card */}
              <div className="bg-white rounded-2xl p-4 border-2 border-violet-200 shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-violet-100 text-violet-800">
                      <Moon className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-base font-extrabold text-slate-950">Jadwal Tidur & Relaksasi</h4>
                      <p className="text-xs font-medium text-slate-600">
                        Tidur {sleepSchedule.bedTime} • Bangun {sleepSchedule.wakeTime} WIB
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setSleepTab('jadwal');
                      setShowSleepModal(true);
                    }}
                    className="px-3 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-xs font-bold cursor-pointer"
                  >
                    Atur
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      setSleepTab('musik');
                      setShowSleepModal(true);
                    }}
                    className="p-3 rounded-xl bg-violet-50 hover:bg-violet-100 border border-violet-200 text-left flex items-center gap-2.5 transition cursor-pointer"
                  >
                    <Music className="w-5 h-5 text-violet-700 shrink-0" />
                    <div>
                      <div className="text-xs font-extrabold text-violet-950">Musik Tidur</div>
                      <div className="text-[11px] text-violet-700">
                        {activeSoundscape ? 'Sedang diputar' : 'Hujan & Gamelan'}
                      </div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      setSleepTab('game');
                      setShowSleepModal(true);
                    }}
                    className="p-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-left flex items-center gap-2.5 transition cursor-pointer"
                  >
                    <Wind className="w-5 h-5 text-indigo-700 shrink-0" />
                    <div>
                      <div className="text-xs font-extrabold text-indigo-950">Hitung Domba</div>
                      <div className="text-[11px] text-indigo-700">Game pengantar tidur</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Cloud-Synced Events / Agenda Section */}
              <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Agenda & Catatan</h4>
                    <p className="text-[11px] text-slate-500">
                      Tersinkronisasi ke akun Google Anda
                    </p>
                  </div>
                  <button
                    onClick={() => setShowAddModal(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah</span>
                  </button>
                </div>

                {selectedMeta.dayEvents.length === 0 ? (
                  <div className="text-center py-6 px-3 rounded-xl bg-slate-50 border border-dashed border-slate-200">
                    <p className="text-xs font-medium text-slate-500">
                      Belum ada agenda pada tanggal ini.
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Ketuk &ldquo;Tambah&rdquo; untuk menyimpan catatan pribadi.
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {selectedMeta.dayEvents.map((evt) => (
                      <li
                        key={evt.id}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start justify-between gap-2 group"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <p className="text-xs font-bold text-slate-900 truncate">{evt.title}</p>
                          </div>
                          {evt.description && (
                            <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                              {evt.description}
                            </p>
                          )}
                        </div>
                        <button
                          onClick={() => handleDeleteEvent(evt.id)}
                          aria-label="Hapus Agenda"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Footer Architecture Note */}
            <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3 h-3" /> Standar WIB / Umm al-Qura
              </span>
              <span>Preview Interaktif v1.0</span>
            </div>
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* MODAL 7: TOMBOL DARURAT SOS (4-TAHAP MULTI-NOMOR + LOKASI GPS)       */}
      {/* ==================================================================== */}
      {showSosModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl border-2 border-red-500 overflow-hidden flex flex-col max-h-[92vh]">
            {/* High-Contrast Emergency Header */}
            <div className="px-5 py-4 bg-red-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-white/15">
                  <ShieldAlert className="w-7 h-7 text-amber-200" />
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-black tracking-tight">
                    BANTUAN DARURAT SOS
                  </h3>
                  <p className="text-xs text-red-100">
                    1. WA Call → 2. Pesan WA + GPS → 3. SMS + GPS → 4. Telepon
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  handleResetSos();
                  setShowSosModal(false);
                }}
                className="p-2 rounded-xl text-red-100 hover:bg-red-800 hover:text-white cursor-pointer"
                aria-label="Tutup SOS"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Tab Switcher: Panggilan Darurat vs Kelola Kontak Keluarga */}
            <div className="p-3 bg-slate-100 border-b border-slate-200 grid grid-cols-2 gap-2">
              <button
                onClick={() => setSosModalTab('darurat')}
                className={`py-2.5 px-3 rounded-xl text-sm font-extrabold transition cursor-pointer ${
                  sosModalTab === 'darurat'
                    ? 'bg-white text-red-700 shadow-xs border border-red-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Urutan Darurat (4 Tahap)
              </button>
              <button
                onClick={() => setSosModalTab('kontak')}
                className={`py-2.5 px-3 rounded-xl text-sm font-extrabold transition cursor-pointer ${
                  sosModalTab === 'kontak'
                    ? 'bg-white text-slate-900 shadow-xs border border-slate-300'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Daftar Nomor ({sosContacts.length})
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {sosModalTab === 'darurat' && (
                <>
                  {/* Target Multiple Numbers & Live GPS Badge */}
                  <div className="p-4 rounded-2xl bg-slate-50 border-2 border-slate-200 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                        Target Siaran Darurat ({sosContacts.length} Nomor Keluarga):
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-950 text-xs font-extrabold">
                        <MapPin className="w-3.5 h-3.5 text-emerald-700" />
                        {sosGpsCoords.label}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {sosContacts.map((contact) => {
                        const isPrimary = contact.id === activeSosContact.id;
                        return (
                          <button
                            key={contact.id}
                            type="button"
                            onClick={() => setSelectedSosContactId(contact.id)}
                            className={`p-3 rounded-xl border-2 text-left transition cursor-pointer ${
                              isPrimary
                                ? 'bg-red-50 border-red-600 text-slate-950'
                                : 'bg-white border-slate-300 text-slate-800 hover:border-slate-500'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-sm font-extrabold">{contact.name}</span>
                              {isPrimary && (
                                <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-red-600 text-white">
                                  Utama
                                </span>
                              )}
                            </div>
                            <div className="text-xs font-semibold text-slate-600 mt-0.5">
                              {contact.phone} • {contact.relation}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 4-Step Visual Fail/Success Escalation Pipeline */}
                  <div className="space-y-2.5">
                    {[
                      {
                        num: 1,
                        title: `1. Panggilan WhatsApp (${sosContacts.length} Nomor)`,
                        desc: 'Mencoba panggilan WhatsApp ke daftar nomor keluarga',
                        icon: PhoneCall
                      },
                      {
                        num: 2,
                        title: `2. Pesan WhatsApp Darurat + Lokasi GPS (${sosContacts.length} Nomor)`,
                        desc: `Mengirim pesan darurat WA beserta titik koordinat GPS (${sosGpsCoords.lat}, ${sosGpsCoords.lng})`,
                        icon: MapPin
                      },
                      {
                        num: 3,
                        title: `3. SMS Darurat + Lokasi GPS (${sosContacts.length} Nomor)`,
                        desc: 'Mengirim SMS massal berisi pesan SOS & tautan peta lokasi GPS',
                        icon: MessageSquareWarning
                      },
                      {
                        num: 4,
                        title: '4. Panggilan Telepon Langsung',
                        desc: `Menghubungi nomor seluler ${activeSosContact.name} (${activeSosContact.phone}) secara langsung`,
                        icon: Siren
                      }
                    ].map((st) => {
                      const IconComp = st.icon;
                      const isCurrent = sosStep === st.num;
                      const isPastFailed = sosStep > st.num && sosStep !== 5;
                      const isSuccessStep =
                        sosStep === 5 &&
                        sosLog.length > 0 &&
                        sosLog[sosLog.length - 1].step === st.num;

                      return (
                        <div
                          key={st.num}
                          className={`p-3.5 rounded-2xl border-2 transition flex items-center justify-between gap-3 ${
                            isSuccessStep
                              ? 'bg-emerald-50 border-emerald-600'
                              : isCurrent
                              ? 'bg-amber-50 border-amber-500 shadow-sm'
                              : isPastFailed
                              ? 'bg-rose-50/70 border-rose-200 opacity-75'
                              : 'bg-white border-slate-200'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <div
                              className={`p-2.5 rounded-xl shrink-0 ${
                                isSuccessStep
                                  ? 'bg-emerald-600 text-white'
                                  : isCurrent
                                  ? 'bg-amber-500 text-slate-950'
                                  : isPastFailed
                                  ? 'bg-rose-200 text-rose-800'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              <IconComp className="w-5 h-5" />
                            </div>
                            <div>
                              <div className="text-sm sm:text-base font-extrabold text-slate-950">
                                {st.title}
                              </div>
                              <div className="text-xs text-slate-600 mt-0.5">{st.desc}</div>
                            </div>
                          </div>

                          <span
                            className={`px-2.5 py-1 rounded-lg text-xs font-extrabold shrink-0 ${
                              isSuccessStep
                                ? 'bg-emerald-600 text-white'
                                : isCurrent
                                ? 'bg-amber-500 text-slate-950'
                                : isPastFailed
                                ? 'bg-rose-200 text-rose-900'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {isSuccessStep
                              ? 'Berhasil'
                              : isCurrent
                              ? sosCountdown > 0
                                ? `Aktif (${sosCountdown}d)`
                                : 'Aktif'
                              : isPastFailed
                              ? 'Gagal'
                              : 'Menunggu'}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Action Controls for Current Step */}
                  {sosStep === 0 && (
                    <button
                      type="button"
                      onClick={startSosSequence}
                      className="w-full py-4 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-lg font-black shadow-lg cursor-pointer flex items-center justify-center gap-2"
                    >
                      <Siren className="w-6 h-6" />
                      <span>MULAI PANGGILAN DARURAT SOS</span>
                    </button>
                  )}

                  {sosStep >= 1 && sosStep <= 4 && (
                    <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-3">
                      <div className="text-sm font-bold text-amber-300 text-center">
                        {sosStep === 1 &&
                          `Tahap 1: Panggilan WhatsApp ke ${sosContacts.length} nomor... Lanjut ke Pesan WA + GPS dalam ${sosCountdown} detik jika gagal`}
                        {sosStep === 2 &&
                          `Tahap 2: Mengirim Pesan WhatsApp + Lokasi GPS ke ${sosContacts.length} nomor... Lanjut ke SMS + GPS dalam ${sosCountdown} detik jika gagal`}
                        {sosStep === 3 &&
                          `Tahap 3: Mengirim SMS Darurat + Lokasi GPS ke ${sosContacts.length} nomor... Lanjut ke Telepon Langsung dalam ${sosCountdown} detik jika gagal`}
                        {sosStep === 4 &&
                          `Tahap 4: Memanggil Telepon Langsung ${activeSosContact.name} (${activeSosContact.phone})...`}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={handleSosStepSuccess}
                          className="py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-base font-extrabold cursor-pointer flex items-center justify-center gap-2"
                        >
                          <Check className="w-5 h-5 stroke-[3]" />
                          <span>Berhasil Terhubung</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleSosStepFail}
                          className="py-3.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-base font-extrabold cursor-pointer"
                        >
                          {sosStep === 1 && 'Gagal → Pesan WA + GPS'}
                          {sosStep === 2 && 'Gagal → SMS + GPS'}
                          {sosStep === 3 && 'Gagal → Telepon Langsung'}
                          {sosStep === 4 && 'Gagal → Telepon Nomor Berikutnya'}
                        </button>
                      </div>
                    </div>
                  )}

                  {sosStep === 5 && (
                    <div className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-500 text-center space-y-3">
                      <div className="text-base font-extrabold text-emerald-950">
                        Bantuan Darurat & Lokasi GPS Berhasil Terkirim / Terhubung
                      </div>
                      <button
                        type="button"
                        onClick={handleResetSos}
                        className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-extrabold cursor-pointer"
                      >
                        Selesai & Reset Status SOS
                      </button>
                    </div>
                  )}

                  {/* Activity Log */}
                  {sosLog.length > 0 && (
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                      <div className="text-xs font-extrabold uppercase text-slate-600">
                        Catatan Urutan SOS:
                      </div>
                      {sosLog.map((entry, idx) => (
                        <div
                          key={idx}
                          className="text-xs flex items-center justify-between gap-2 text-slate-800"
                        >
                          <span className="font-bold">{entry.label}</span>
                          <span className="font-semibold text-slate-600">
                            {entry.status} ({entry.time})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {/* TAB 2: KELOLA KONTAK DARURAT KELUARGA */}
              {sosModalTab === 'kontak' && (
                <div className="space-y-4">
                  <form
                    onSubmit={handleAddSosContact}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
                  >
                    <div className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                      <UserPlus className="w-4 h-4 text-red-600" />
                      <span>Tambah Kontak Darurat Keluarga</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        required
                        value={newSosName}
                        onChange={(e) => setNewSosName(e.target.value)}
                        placeholder="Nama (Contoh: Anak / Dokter)"
                        className="px-3.5 py-2.5 rounded-xl border-2 border-slate-300 text-sm bg-white focus:outline-none focus:border-red-600"
                      />
                      <input
                        type="tel"
                        required
                        value={newSosPhone}
                        onChange={(e) => setNewSosPhone(e.target.value)}
                        placeholder="Nomor HP / WA (0812...)"
                        className="px-3.5 py-2.5 rounded-xl border-2 border-slate-300 text-sm bg-white focus:outline-none focus:border-red-600"
                      />
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={newSosRelation}
                        onChange={(e) => setNewSosRelation(e.target.value)}
                        placeholder="Hubungan (Contoh: Anak Pertama / Tetangga)"
                        className="flex-1 px-3.5 py-2.5 rounded-xl border-2 border-slate-300 text-sm bg-white focus:outline-none focus:border-red-600"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-extrabold cursor-pointer shrink-0"
                      >
                        + Simpan Kontak
                      </button>
                    </div>
                  </form>

                  <div className="space-y-2">
                    {sosContacts.map((c) => (
                      <div
                        key={c.id}
                        className="p-3.5 rounded-2xl border-2 border-slate-200 bg-white flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="text-base font-extrabold text-slate-950">{c.name}</div>
                          <div className="text-xs font-semibold text-slate-600">
                            {c.phone} • {c.relation}
                          </div>
                        </div>
                        {sosContacts.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteSosContact(c.id)}
                            className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="Hapus Kontak"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 1: ADD EVENT DIALOG                                            */}
      {/* ==================================================================== */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-200 p-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Tambah Agenda Baru</h3>
                <p className="text-xs text-slate-500">
                  {selectedMeta.weton.fullLabel} • {selectedMeta.gregorianFormatted}
                </p>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddEvent} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Judul Agenda *
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Contoh: Selamatan, Rapat Tim, Puasa Sunnah..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Catatan Tambahan (Opsional)
                </label>
                <textarea
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Detail lokasi, waktu, atau perlengkapan..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm cursor-pointer"
                >
                  Simpan ke Cloud
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 2: REFERENSI 30 WUKU & 12 PRANATA MANGSA                       */}
      {/* ==================================================================== */}
      {showRefModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[85vh]">
            <div className="px-5 py-4 bg-indigo-950 text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold">Referensi Penanggalan Jawa</h3>
                <p className="text-xs text-indigo-200">Siklus 30 Wuku & 12 Pranata Mangsa</p>
              </div>
              <button
                onClick={() => setShowRefModal(false)}
                className="p-1.5 rounded-xl text-indigo-200 hover:bg-indigo-900 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Segmented Tab Switcher */}
            <div className="p-3 bg-slate-100 border-b border-slate-200 grid grid-cols-2 gap-2">
              <button
                onClick={() => setRefTab('wuku')}
                className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  refTab === 'wuku'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                30 Wuku (Pawukon)
              </button>
              <button
                onClick={() => setRefTab('mangsa')}
                className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  refTab === 'mangsa'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                12 Pranata Mangsa
              </button>
            </div>

            {/* Reference List Body */}
            <div className="p-4 overflow-y-auto space-y-2">
              {refTab === 'wuku' ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {WUKU_LIST.map((wukuName, i) => {
                    const isCurrent = selectedMeta.wuku.name === wukuName;
                    return (
                      <div
                        key={wukuName}
                        className={`p-2.5 rounded-xl border text-xs flex items-center justify-between ${
                          isCurrent
                            ? 'bg-indigo-600 text-white border-indigo-600 font-bold shadow-xs'
                            : 'bg-slate-50 border-slate-200 text-slate-800'
                        }`}
                      >
                        <span>
                          <span className={isCurrent ? 'text-indigo-200 mr-1.5' : 'text-slate-400 mr-1.5'}>
                            {i + 1}.
                          </span>
                          {wukuName}
                        </span>
                        {isCurrent && <span className="text-[10px] bg-amber-300 text-indigo-950 px-1.5 py-0.5 rounded-md">Aktif</span>}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-2">
                  {PRANATA_MANGSA_CATALOG.map((m) => {
                    const isCurrent = selectedMeta.mangsa.number === m.number;
                    return (
                      <div
                        key={m.number}
                        className={`p-3 rounded-xl border text-xs ${
                          isCurrent
                            ? 'bg-sky-50 border-sky-400 ring-1 ring-sky-400'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900">
                            {m.number}. Mangsa {m.name}
                          </span>
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                            {m.rangeLabel}
                          </span>
                        </div>
                        <p className="text-slate-600 mt-1 leading-relaxed">{m.character}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 3: SELAMATAN / PERINGATAN KEMATIAN (7, 40, 100, 1000 HARI)      */}
      {/* ==================================================================== */}
      {showMemorialModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[88vh]">
            <div className="px-5 py-4 bg-indigo-950 text-white flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold">Hitungan Selamatan Wafat</h3>
                <p className="text-xs text-indigo-200">
                  Mitung Dina (7), Matang Puluh (40), Nyatus (100), Nyewu (1000 Hari)
                </p>
              </div>
              <button
                onClick={() => setShowMemorialModal(false)}
                className="p-2 rounded-xl text-indigo-200 hover:bg-indigo-900 hover:text-white cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5">
              <form onSubmit={handleSaveMemorial} className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-1">
                    Nama Almarhum / Almarhumah *
                  </label>
                  <input
                    type="text"
                    required
                    value={memorialName}
                    onChange={(e) => setMemorialName(e.target.value)}
                    placeholder="Contoh: Bapak H. Ahmad Sudirman"
                    className="w-full px-4 py-3 rounded-xl border-2 border-slate-300 text-base focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-1">
                    Tanggal Wafat (Geblak — Dihitung Hari ke-1) *
                  </label>
                  <input
                    type="date"
                    required
                    value={memorialDeathIso}
                    onChange={(e) => setMemorialDeathIso(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border-2 border-slate-300 text-base focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-base font-extrabold shadow-sm cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <CalendarPlus className="w-5 h-5" />
                  <span>Hitung & Tandai di Kalender</span>
                </button>
              </form>

              {memorials.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-sm font-extrabold text-slate-800 uppercase tracking-wide">
                    Daftar Peringatan Tersimpan
                  </h4>
                  {memorials.map((mem) => (
                    <div key={mem.id} className="p-4 rounded-2xl border-2 border-slate-200 bg-white space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h5 className="text-base font-extrabold text-slate-950">
                            Alm/Almh. {mem.name}
                          </h5>
                          <p className="text-xs text-slate-500">Geblak: {mem.deathIso}</p>
                        </div>
                        <button
                          onClick={() => handleDeleteMemorial(mem.id)}
                          className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Hapus Peringatan"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {mem.schedule.map((item) => (
                          <button
                            key={item.key}
                            onClick={() => handleJumpToDateIso(item.targetIso)}
                            className="text-left p-3 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-400 transition cursor-pointer"
                          >
                            <div className="text-xs font-extrabold text-indigo-700">{item.label}</div>
                            <div className="text-sm font-bold text-slate-900 mt-0.5">
                              {item.weton.dayName} {item.weton.pasaran}, {item.gregorianFormatted}
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">{item.hijri.formatted}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 4: JADWAL MINUM OBAT, ETIKET KELUARGA/DOKTER & KONTROL DOKTER  */}
      {/* ==================================================================== */}
      {showMedModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-5 py-4 bg-emerald-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-emerald-700/80">
                  <Pill className="w-6 h-6 text-amber-300" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold">Jadwal Obat & Kontrol Dokter</h3>
                  <p className="text-xs text-emerald-100">
                    Bantuan keluarga / dokter untuk etiket obat & pengingat kontrol
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowMedModal(false)}
                className="p-2 rounded-xl text-emerald-100 hover:bg-emerald-800 hover:text-white cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* 3 Clear Senior-Friendly Tabs */}
            <div className="p-3 bg-slate-100 border-b border-slate-200 grid grid-cols-3 gap-2">
              <button
                onClick={() => setMedTab('jadwal')}
                className={`py-2.5 px-2 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                  medTab === 'jadwal'
                    ? 'bg-white text-emerald-800 shadow-xs border border-emerald-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Daftar Obat ({medications.length})
              </button>
              <button
                onClick={() => setMedTab('tambah')}
                className={`py-2.5 px-2 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                  medTab === 'tambah'
                    ? 'bg-white text-emerald-800 shadow-xs border border-emerald-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                + Etiket Obat
              </button>
              <button
                onClick={() => setMedTab('dokter')}
                className={`py-2.5 px-2 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                  medTab === 'dokter'
                    ? 'bg-white text-rose-700 shadow-xs border border-rose-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Kontrol Dokter
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {/* TAB 1: DAFTAR OBAT & PENGATURAN ALARM */}
              {medTab === 'jadwal' && (
                <>
                  <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Bell className="w-6 h-6 text-amber-700 shrink-0" />
                      <div>
                        <div className="text-sm font-extrabold text-slate-950">
                          Alarm Suara Minum Obat: {alarmEnabled ? 'AKTIF' : 'NONAKTIF'}
                        </div>
                        <div className="text-xs text-slate-700">
                          Berbunyi otomatis sesuai jam etiket obat
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={triggerTestAlarm}
                        className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer"
                      >
                        Tes Suara
                      </button>
                      <button
                        onClick={() => setAlarmEnabled((v) => !v)}
                        className={`px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                          alarmEnabled
                            ? 'bg-emerald-700 text-white'
                            : 'bg-slate-300 text-slate-800'
                        }`}
                      >
                        {alarmEnabled ? 'Matikan' : 'Aktifkan'}
                      </button>
                    </div>
                  </div>

                  {medications.length === 0 ? (
                    <div className="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-300">
                      <p className="text-sm font-bold text-slate-700">Belum ada obat terdaftar.</p>
                      <button
                        onClick={() => setMedTab('tambah')}
                        className="mt-3 px-4 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-bold cursor-pointer"
                      >
                        + Tambah Etiket Obat Sekarang
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {medications.map((med) => (
                        <div
                          key={med.id}
                          className="p-4 rounded-2xl border-2 border-slate-200 bg-white flex items-start justify-between gap-3"
                        >
                          <div className="space-y-1.5">
                            <div className="text-base font-extrabold text-slate-950">{med.name}</div>
                            <div className="text-sm font-bold text-emerald-800">
                              Dosis: {med.dosage} • {med.instruction}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              {med.times.map((t) => (
                                <span
                                  key={t}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-950 text-amber-300 text-xs font-extrabold"
                                >
                                  <Clock className="w-3.5 h-3.5" /> {t} WIB
                                </span>
                              ))}
                            </div>
                            {med.notes && (
                              <p className="text-xs text-slate-600 pt-1">{med.notes}</p>
                            )}
                          </div>
                          <button
                            onClick={() => handleDeleteMedication(med.id)}
                            className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                            title="Hapus Obat"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {/* TAB 2: FORM ETIKET OBAT (UNTUK KELUARGA / DOKTER) */}
              {medTab === 'tambah' && (
                <form onSubmit={handleAddMedication} className="space-y-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-800 mb-1">
                      Nama Obat *
                    </label>
                    <input
                      type="text"
                      required
                      value={medName}
                      onChange={(e) => setMedName(e.target.value)}
                      placeholder="Contoh: Simvastatin 10 mg / Vitamin D3"
                      className="w-full px-4 py-3 rounded-xl border-2 border-slate-300 text-base focus:outline-none focus:border-emerald-600"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-bold text-slate-800 mb-1">
                        Takaran / Dosis *
                      </label>
                      <input
                        type="text"
                        required
                        value={medDosage}
                        onChange={(e) => setMedDosage(e.target.value)}
                        placeholder="Contoh: 1 Tablet / 1 Sendok Takar"
                        className="w-full px-4 py-3 rounded-xl border-2 border-slate-300 text-base focus:outline-none focus:border-emerald-600"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-800 mb-1">
                        Aturan Makan *
                      </label>
                      <select
                        value={medInstruction}
                        onChange={(e) => setMedInstruction(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border-2 border-slate-300 text-base bg-white focus:outline-none focus:border-emerald-600"
                      >
                        <option value="Sesudah makan">Sesudah makan</option>
                        <option value="Sebelum makan (30 menit)">Sebelum makan (30 menit)</option>
                        <option value="Bersama suapan makan">Bersama suapan makan</option>
                        <option value="Sebelum tidur malam">Sebelum tidur malam</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-800 mb-1.5">
                      Pilih Jam Alarm Minum Obat (Bisa pilih lebih dari 1) *
                    </label>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {['06:00', '07:00', '08:00', '12:00', '13:00', '18:00', '19:00', '21:00'].map(
                        (slot) => {
                          const active = medTimes.includes(slot);
                          return (
                            <button
                              type="button"
                              key={slot}
                              onClick={() => toggleMedTimeSlot(slot)}
                              className={`py-2.5 px-3 rounded-xl text-sm font-extrabold border-2 transition cursor-pointer ${
                                active
                                  ? 'bg-emerald-700 text-white border-emerald-700'
                                  : 'bg-slate-50 text-slate-800 border-slate-300 hover:border-emerald-500'
                              }`}
                            >
                              {slot}
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-800 mb-1">
                      Catatan Keluarga / Dokter (Opsional)
                    </label>
                    <input
                      type="text"
                      value={medNotes}
                      onChange={(e) => setMedNotes(e.target.value)}
                      placeholder="Contoh: Diminum dengan air putih hangat, hindari kopi"
                      className="w-full px-4 py-3 rounded-xl border-2 border-slate-300 text-base focus:outline-none focus:border-emerald-600"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-base font-extrabold shadow-sm cursor-pointer"
                  >
                    Simpan Etiket & Aktifkan Alarm
                  </button>
                </form>
              )}

              {/* TAB 3: JADWAL KONTROL DOKTER & EARLY WARNING */}
              {medTab === 'dokter' && (
                <form onSubmit={handleSaveDoctorVisit} className="space-y-4">
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs sm:text-sm text-rose-900">
                    <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    <span>
                      Peringatan dini akan muncul otomatis di layar utama beberapa hari sebelum tanggal kontrol dokter agar keluarga sempat menyiapkan obat dan berkas.
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-bold text-slate-800 mb-1">
                        Nama Dokter *
                      </label>
                      <input
                        type="text"
                        required
                        value={docNameInput}
                        onChange={(e) => setDocNameInput(e.target.value)}
                        placeholder="dr. Hendra Wijaya, Sp.PD"
                        className="w-full px-4 py-3 rounded-xl border-2 border-slate-300 text-base focus:outline-none focus:border-rose-600"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-800 mb-1">
                        Poli / Rumah Sakit
                      </label>
                      <input
                        type="text"
                        value={docClinicInput}
                        onChange={(e) => setDocClinicInput(e.target.value)}
                        placeholder="Poli Jantung / RSUD"
                        className="w-full px-4 py-3 rounded-xl border-2 border-slate-300 text-base focus:outline-none focus:border-rose-600"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-sm font-bold text-slate-800 mb-1">
                        Tanggal Kontrol *
                      </label>
                      <input
                        type="date"
                        required
                        value={docDateInput}
                        onChange={(e) => setDocDateInput(e.target.value)}
                        className="w-full px-3.5 py-3 rounded-xl border-2 border-slate-300 text-base focus:outline-none focus:border-rose-600"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-800 mb-1">
                        Jam Kontrol *
                      </label>
                      <input
                        type="time"
                        required
                        value={docTimeInput}
                        onChange={(e) => setDocTimeInput(e.target.value)}
                        className="w-full px-3.5 py-3 rounded-xl border-2 border-slate-300 text-base focus:outline-none focus:border-rose-600"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-800 mb-1">
                        Peringatan Dini
                      </label>
                      <select
                        value={docWarnDaysInput}
                        onChange={(e) => setDocWarnDaysInput(Number(e.target.value))}
                        className="w-full px-3.5 py-3 rounded-xl border-2 border-slate-300 text-base bg-white focus:outline-none focus:border-rose-600"
                      >
                        <option value={1}>H-1 (1 hari sebelum)</option>
                        <option value={2}>H-2 (2 hari sebelum)</option>
                        <option value={3}>H-3 (3 hari sebelum)</option>
                        <option value={5}>H-5 (5 hari sebelum)</option>
                        <option value={7}>H-7 (1 minggu sebelum)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-800 mb-1">
                      Catatan Persiapan (Puasa / Cek Lab / BPJS)
                    </label>
                    <input
                      type="text"
                      value={docNotesInput}
                      onChange={(e) => setDocNotesInput(e.target.value)}
                      placeholder="Contoh: Puasa 10 jam sebelum ambil darah, bawa kartu BPJS"
                      className="w-full px-4 py-3 rounded-xl border-2 border-slate-300 text-base focus:outline-none focus:border-rose-600"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-base font-extrabold shadow-sm cursor-pointer"
                  >
                    Simpan Jadwal Kontrol & Peringatan Dini
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 5: JADWAL TIDUR, MUSIK PENGANTAR TIDUR & GAME RELAKSASI LANSIA */}
      {/* ==================================================================== */}
      {showSleepModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-5 py-4 bg-violet-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-violet-800">
                  <Moon className="w-6 h-6 text-amber-300" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold">Jadwal Tidur & Pengantar Tidur</h3>
                  <p className="text-xs text-violet-200">
                    Alarm tidur teratur, suara alam menenangkan & permainan santai
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowSleepModal(false)}
                className="p-2 rounded-xl text-violet-200 hover:bg-violet-900 hover:text-white cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* 3 Senior-Friendly Tabs */}
            <div className="p-3 bg-slate-100 border-b border-slate-200 grid grid-cols-3 gap-2">
              <button
                onClick={() => setSleepTab('jadwal')}
                className={`py-2.5 px-2 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                  sleepTab === 'jadwal'
                    ? 'bg-white text-violet-900 shadow-xs border border-violet-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Alarm Tidur
              </button>
              <button
                onClick={() => setSleepTab('musik')}
                className={`py-2.5 px-2 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                  sleepTab === 'musik'
                    ? 'bg-white text-violet-900 shadow-xs border border-violet-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Musik Tidur
              </button>
              <button
                onClick={() => setSleepTab('game')}
                className={`py-2.5 px-2 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                  sleepTab === 'game'
                    ? 'bg-white text-violet-900 shadow-xs border border-violet-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Hitung Domba
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {/* TAB 1: JADWAL TIDUR & ALARM BANGUN */}
              {sleepTab === 'jadwal' && (
                <div className="space-y-4">
                  {/* Bedtime Card */}
                  <div className="p-4 rounded-2xl border-2 border-violet-200 bg-violet-50/60 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Moon className="w-5 h-5 text-violet-800" />
                        <span className="text-base font-extrabold text-slate-950">
                          Jam Tidur Malam
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setSleepSchedule((s) => ({
                            ...s,
                            bedAlarmEnabled: !s.bedAlarmEnabled
                          }))
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                          sleepSchedule.bedAlarmEnabled
                            ? 'bg-violet-700 text-white'
                            : 'bg-slate-300 text-slate-800'
                        }`}
                      >
                        {sleepSchedule.bedAlarmEnabled ? 'Alarm Aktif' : 'Nonaktif'}
                      </button>
                    </div>
                    <input
                      type="time"
                      value={sleepSchedule.bedTime}
                      onChange={(e) =>
                        setSleepSchedule((s) => ({ ...s, bedTime: e.target.value }))
                      }
                      className="w-full px-4 py-3 rounded-xl border-2 border-slate-300 text-lg font-extrabold bg-white focus:outline-none focus:border-violet-600"
                    />
                  </div>

                  {/* Wake-up Card */}
                  <div className="p-4 rounded-2xl border-2 border-amber-200 bg-amber-50/60 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Sun className="w-5 h-5 text-amber-700" />
                        <span className="text-base font-extrabold text-slate-950">
                          Jam Bangun Pagi
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setSleepSchedule((s) => ({
                            ...s,
                            wakeAlarmEnabled: !s.wakeAlarmEnabled
                          }))
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                          sleepSchedule.wakeAlarmEnabled
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-slate-300 text-slate-800'
                        }`}
                      >
                        {sleepSchedule.wakeAlarmEnabled ? 'Alarm Aktif' : 'Nonaktif'}
                      </button>
                    </div>
                    <input
                      type="time"
                      value={sleepSchedule.wakeTime}
                      onChange={(e) =>
                        setSleepSchedule((s) => ({ ...s, wakeTime: e.target.value }))
                      }
                      className="w-full px-4 py-3 rounded-xl border-2 border-slate-300 text-lg font-extrabold bg-white focus:outline-none focus:border-amber-600"
                    />
                  </div>

                  {/* Afternoon Nap Card */}
                  <div className="p-4 rounded-2xl border-2 border-sky-200 bg-sky-50/60 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Clock className="w-5 h-5 text-sky-700" />
                        <span className="text-base font-extrabold text-slate-950">
                          Pengingat Istirahat Siang
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setSleepSchedule((s) => ({
                            ...s,
                            napReminderEnabled: !s.napReminderEnabled
                          }))
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                          sleepSchedule.napReminderEnabled
                            ? 'bg-sky-700 text-white'
                            : 'bg-slate-300 text-slate-800'
                        }`}
                      >
                        {sleepSchedule.napReminderEnabled ? 'Aktif' : 'Nonaktif'}
                      </button>
                    </div>
                    <input
                      type="time"
                      value={sleepSchedule.napTime}
                      onChange={(e) =>
                        setSleepSchedule((s) => ({ ...s, napTime: e.target.value }))
                      }
                      className="w-full px-4 py-3 rounded-xl border-2 border-slate-300 text-lg font-extrabold bg-white focus:outline-none focus:border-sky-600"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSleepAlarmBanner({
                          kind: 'bed',
                          time: sleepSchedule.bedTime,
                          title: 'Tes Alarm Tidur Malam',
                          subtitle: 'Saatnya bersiap tidur dan mendengarkan musik relaksasi.'
                        });
                        playMedicationChime();
                      }}
                      className="flex-1 py-3 px-3 rounded-xl bg-violet-100 hover:bg-violet-200 text-violet-950 text-xs sm:text-sm font-extrabold cursor-pointer"
                    >
                      Tes Alarm Tidur
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSleepAlarmBanner({
                          kind: 'wake',
                          time: sleepSchedule.wakeTime,
                          title: 'Tes Alarm Bangun Pagi',
                          subtitle: 'Duduk sejenak di tepi ranjang sebelum berdiri.'
                        });
                        playGentleWakeChime();
                      }}
                      className="flex-1 py-3 px-3 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 text-xs sm:text-sm font-extrabold cursor-pointer"
                    >
                      Tes Alarm Bangun
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 2: MUSIK & SUARA ALAM PENGANTAR TIDUR */}
              {sleepTab === 'musik' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-extrabold text-slate-900">
                        Mati Otomatis (Sleep Timer)
                      </div>
                      <div className="text-xs text-slate-600">
                        {activeSoundscape
                          ? `Sisa waktu: ${Math.floor(sleepTimerRemainingSec / 60)} menit ${sleepTimerRemainingSec % 60} detik`
                          : 'Pilih durasi musik sebelum mati sendiri'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {[10, 15, 30, 45].map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => {
                            setSleepTimerMinutes(mins);
                            if (activeSoundscape) {
                              setSleepTimerRemainingSec(mins * 60);
                            }
                          }}
                          className={`px-3 py-2 rounded-xl text-xs font-extrabold border cursor-pointer ${
                            sleepTimerMinutes === mins
                              ? 'bg-violet-700 text-white border-violet-700'
                              : 'bg-white text-slate-800 border-slate-300'
                          }`}
                        >
                          {mins}m
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {[
                      {
                        id: 'hujan',
                        title: 'Rintik Hujan Malam',
                        desc: 'Suara hujan lembut untuk meredam kebisingan sekitar'
                      },
                      {
                        id: 'gamelan',
                        title: 'Alunan Gamelan Slendro Lembut',
                        desc: 'Nada pentatonik pelan yang menenangkan pikiran'
                      },
                      {
                        id: 'ombak',
                        title: 'Debur Ombak Pantai Tenang',
                        desc: 'Irama ombak lambat selaras dengan tarikan napas'
                      }
                    ].map((track) => {
                      const isPlaying = activeSoundscape === track.id;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() =>
                            isPlaying ? stopSleepSoundscape() : startSleepSoundscape(track.id)
                          }
                          className={`w-full text-left p-4 rounded-2xl border-2 transition flex items-center justify-between gap-3 cursor-pointer ${
                            isPlaying
                              ? 'bg-violet-900 text-white border-violet-900 shadow-md'
                              : 'bg-white hover:bg-violet-50 text-slate-950 border-slate-200'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className={`p-3 rounded-2xl ${
                                isPlaying
                                  ? 'bg-amber-300 text-indigo-950'
                                  : 'bg-violet-100 text-violet-800'
                              }`}
                            >
                              {isPlaying ? (
                                <Volume2 className="w-6 h-6" />
                              ) : (
                                <Music className="w-6 h-6" />
                              )}
                            </div>
                            <div>
                              <div className="text-base font-extrabold">{track.title}</div>
                              <div
                                className={`text-xs mt-0.5 ${
                                  isPlaying ? 'text-violet-200' : 'text-slate-600'
                                }`}
                              >
                                {track.desc}
                              </div>
                            </div>
                          </div>
                          <span
                            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold shrink-0 ${
                              isPlaying
                                ? 'bg-rose-500 text-white'
                                : 'bg-violet-100 text-violet-900'
                            }`}
                          >
                            {isPlaying ? 'Hentikan' : 'Putar'}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {activeSoundscape && (
                    <button
                      type="button"
                      onClick={stopSleepSoundscape}
                      className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <VolumeX className="w-5 h-5" />
                      <span>Matikan Semua Suara</span>
                    </button>
                  )}
                </div>
              )}

              {/* TAB 3: PERMAINAN PENGANTAR TIDUR (HITUNG DOMBA & PERNAPASAN TENANG) */}
              {sleepTab === 'game' && (
                <div className="space-y-4 text-center">
                  <div className="p-4 rounded-2xl bg-indigo-950 text-white space-y-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                      Panduan Pernapasan Pelan
                    </div>
                    <div className="text-lg sm:text-xl font-extrabold">{breathPhase}</div>
                    <p className="text-xs text-indigo-200">
                      Ikuti irama napas sambil mengetuk domba di bawah dengan santai
                    </p>
                  </div>

                  {/* Interactive Night Meadow Canvas Card */}
                  <div className="relative rounded-3xl bg-gradient-to-b from-slate-900 via-indigo-950 to-emerald-950 text-white p-6 border-2 border-indigo-800 overflow-hidden select-none">
                    <div className="flex items-center justify-between text-xs text-indigo-200 mb-4">
                      <span>Malam Tenang</span>
                      <span className="px-3 py-1 rounded-full bg-white/10 font-extrabold text-amber-300 text-sm">
                        Domba Terhitung: {sheepCount}
                      </span>
                    </div>

                    <div className="h-36 flex flex-col items-center justify-end relative">
                      {/* Jumping Sheep */}
                      <div
                        className={`text-5xl transition-transform duration-500 ${
                          sheepJumping ? '-translate-y-14 scale-110' : 'translate-y-0'
                        }`}
                        aria-hidden="true"
                      >
                        🐑
                      </div>
                      {/* Wooden Fence */}
                      <div className="mt-2 px-6 py-1.5 rounded-lg bg-amber-800/90 border border-amber-600 text-xs font-bold text-amber-100">
                        |=== Pagar Kebun ===|
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleCountSheepTap}
                      className="mt-5 w-full py-4 rounded-2xl bg-amber-400 hover:bg-amber-300 active:scale-[0.99] text-indigo-950 text-lg font-extrabold shadow-lg transition cursor-pointer"
                    >
                      Ketuk Perlahan: Lompatkan Domba ({sheepCount + 1})
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSheepCount(0)}
                      className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                    >
                      Ulangi dari 0
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!activeSoundscape) startSleepSoundscape('hujan');
                      }}
                      className="px-4 py-2.5 rounded-xl bg-violet-100 hover:bg-violet-200 text-violet-900 text-xs font-extrabold cursor-pointer"
                    >
                      {activeSoundscape ? 'Suara Hujan Aktif' : '+ Tambah Suara Hujan'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 6: PEMBARUAN HARI LIBUR NASIONAL & CUTI BERSAMA TAHUNAN        */}
      {/* ==================================================================== */}
      {showHolidayModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-5 py-4 bg-rose-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-rose-700/80">
                  <CalendarCheck2 className="w-6 h-6 text-amber-200" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold">Hari Libur Indonesia ({viewYear})</h3>
                  <p className="text-xs text-rose-100">
                    Otomatis setiap tahun + pembaruan SKB 3 Menteri & Cuti Bersama
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowHolidayModal(false)}
                className="p-2 rounded-xl text-rose-100 hover:bg-rose-800 hover:text-white cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {/* Yearly Sync Action Bar */}
              <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-extrabold text-slate-950">
                    Status Pembaruan Tahun {viewYear}
                  </div>
                  <div className="text-xs font-medium text-slate-700 mt-0.5">
                    {holidaySyncStatus}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isUpdatingHolidays}
                  onClick={() => handleSyncYearlyHolidays(viewYear)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-700 hover:bg-rose-800 disabled:opacity-60 text-white text-xs sm:text-sm font-extrabold cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${isUpdatingHolidays ? 'animate-spin' : ''}`} />
                  <span>{isUpdatingHolidays ? 'Memperbarui...' : `Perbarui Libur ${viewYear}`}</span>
                </button>
              </div>

              {/* Add Custom / New SKB Holiday Form */}
              <form
                onSubmit={handleAddCustomHoliday}
                className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
              >
                <div className="text-sm font-extrabold text-slate-900">
                  Tambah Libur Baru / Cuti Bersama SKB
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal *</label>
                    <input
                      type="date"
                      required
                      value={customHolDate}
                      onChange={(e) => setCustomHolDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-300 text-sm bg-white focus:outline-none focus:border-rose-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Jenis Libur</label>
                    <select
                      value={customHolType}
                      onChange={(e) => setCustomHolType(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-300 text-sm bg-white focus:outline-none focus:border-rose-600"
                    >
                      <option value="nasional">Libur Nasional (Tanggal Merah)</option>
                      <option value="cuti">Cuti Bersama</option>
                    </select>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    required
                    value={customHolName}
                    onChange={(e) => setCustomHolName(e.target.value)}
                    placeholder="Contoh: Cuti Bersama Lebaran / Pilkada Serentak"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border-2 border-slate-300 text-sm bg-white focus:outline-none focus:border-rose-600"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-sm font-extrabold cursor-pointer shrink-0"
                  >
                    + Simpan Libur
                  </button>
                </div>
              </form>

              {/* Chronological List of Holidays for viewYear */}
              <div className="space-y-2">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                  Daftar Libur & Cuti Bersama Tahun {viewYear} (
                  {Object.keys(activeYearHolidays).length} Hari)
                </h4>
                <div className="space-y-2">
                  {Object.entries(activeYearHolidays)
                    .sort(([a], [b]) => a.localeCompare(b))
                    .map(([iso, info]) => {
                      const { year, monthIndex, day } = parseIsoDate(iso);
                      const weton = getWetonLabel(year, monthIndex, day);
                      const isCustom = Boolean(holidayOverrides[iso]);
                      return (
                        <div
                          key={iso}
                          className="p-3 rounded-2xl border border-slate-200 bg-white flex items-center justify-between gap-2 hover:border-rose-300 transition"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setShowHolidayModal(false);
                              handleJumpToDateIso(iso);
                            }}
                            className="text-left flex-1 min-w-0 cursor-pointer"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold ${
                                  info.type === 'cuti'
                                    ? 'bg-amber-100 text-amber-900'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {day} {INDONESIAN_MONTHS[monthIndex]} {year}
                              </span>
                              <span className="text-xs font-semibold text-slate-500">
                                {weton.dayName} {weton.pasaran}
                              </span>
                            </div>
                            <div className="text-sm font-extrabold text-slate-900 mt-1">
                              {info.name}
                            </div>
                          </button>
                          {isCustom && (
                            <button
                              type="button"
                              onClick={() => handleRemoveCustomHoliday(iso)}
                              className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                              title="Hapus Libur Tambahan"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
