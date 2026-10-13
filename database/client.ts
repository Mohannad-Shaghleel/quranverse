import { DatabaseSync } from 'node:sqlite';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

export type SourceRecord = {
  id: number;
  title: string;
  kind: 'quran' | 'tafsir';
  file_name: string;
  sha256: string | null;
  byte_size: number | null;
  import_status: string;
  notes: string;
};

export type VerifiedVerse = { id: number; surah_number: number; ayah_number: number; text_ar: string; source_id: number; page_number: number };
export type VerifiedTafsir = { id: number; surah_number: number; ayah_from: number; ayah_to: number; text_ar: string; source_id: number; page_number: number };

function readDatabase<T>(query: (db: DatabaseSync) => T, empty: T): T {
  const path = join(process.cwd(), 'database', 'quranverse.sqlite');
  if (!existsSync(path)) return empty;
  const db = new DatabaseSync(path, { readOnly: true });
  try { return query(db); } finally { db.close(); }
}

export function getSources(): SourceRecord[] {
  return readDatabase(db => db.prepare('SELECT id, title, kind, file_name, sha256, byte_size, import_status, notes FROM sources ORDER BY id').all() as SourceRecord[], []);
}

export function getContentStatus() {
  return readDatabase(db => ({
    databaseReady: true,
    surahs: Number(db.prepare('SELECT count(*) AS count FROM surahs').get()?.count),
    sources: Number(db.prepare('SELECT count(*) AS count FROM sources').get()?.count),
    verifiedVerses: Number(db.prepare('SELECT count(*) AS count FROM published_verses').get()?.count),
    verifiedTafsir: Number(db.prepare('SELECT count(*) AS count FROM published_tafsir').get()?.count),
  }), { databaseReady: false, surahs: 0, sources: 0, verifiedVerses: 0, verifiedTafsir: 0 });
}

export function getVerifiedVerses(surahNumber: number): VerifiedVerse[] {
  return readDatabase(db => db.prepare('SELECT id, surah_number, ayah_number, text_ar, source_id, page_number FROM published_verses WHERE surah_number = ? ORDER BY ayah_number').all(surahNumber) as VerifiedVerse[], []);
}

export function getVerifiedTafsir(surahNumber: number, ayahNumber: number): VerifiedTafsir[] {
  return readDatabase(db => db.prepare('SELECT id, surah_number, ayah_from, ayah_to, text_ar, source_id, page_number FROM published_tafsir WHERE surah_number = ? AND ayah_from <= ? AND ayah_to >= ? ORDER BY id').all(surahNumber, ayahNumber, ayahNumber) as VerifiedTafsir[], []);
}
