'use client';
import { useEffect, useState } from 'react';
import type { EducationalJourney } from '@/lib/discovery-types';
import { emptyProgress, parseProgress, PROGRESS_KEY, visitStation } from '@/lib/learning-progress';

export function useJourneyProgress(journey: EducationalJourney) {
  const [enabled, enable] = useState(false);
  const [progress, setProgress] = useState(() => emptyProgress(journey.id));
  const [error, setError] = useState<string | null>(null);
  const stationIds = journey.stations.map(station => station.id);
  useEffect(() => {
    try {
      const stored = parseProgress(localStorage.getItem(PROGRESS_KEY), journey.id, journey.stations.map(station => station.id));
      if (stored) { setProgress(stored); enable(true); }
    } catch { setError('التخزين المحلي غير متاح؛ يمكنك متابعة الرحلة دون حفظ.'); }
  }, [journey]);
  const save = (next: typeof progress) => {
    setProgress(next);
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(next)); setError(null); }
    catch { setError('تعذر حفظ التقدم على هذا الجهاز.'); }
  };
  const reset = () => {
    setProgress(emptyProgress(journey.id)); enable(false);
    try { localStorage.removeItem(PROGRESS_KEY); setError(null); }
    catch { setError('تعذر مسح التخزين المحلي؛ تحقق من إعدادات المتصفح.'); }
  };
  return {
    enabled, setEnabled: (value: boolean) => { if (!value) reset(); else { enable(true); save(progress); } },
    visited: progress.visited, visitedSurahs: progress.visitedSurahs,
    currentStationId: progress.currentStationId, resumeStationId: progress.currentStationId,
    markVisited: (id: string) => { if (enabled) save(visitStation(progress, id, stationIds, journey.surahId)); },
    reset, error,
  };
}
