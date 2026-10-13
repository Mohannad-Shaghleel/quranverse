'use client';
import {useI18n} from '@/components/i18n';

import { implementedJuzBuildings, juzDistricts } from '@/lib/juz-exploration';

/** A readable spatial directory, not a religious or historical map. */
export function JuzOverview({ selectedId, onSelect }: { selectedId: string; onSelect: (id: string) => void }) {
 const {t,tr,n,locale,dir,href}=useI18n();

  return <div className="juz-overview" data-testid="juz-overview" aria-label={t("خريطة الأجزاء الثلاثين")}>
    <div className="juz-overview-centre">{t("المسجد الرئيسي")}<small>{t("ستة أحياء · ثلاثون وجهة")}</small></div>
    <div className="juz-overview-districts">{juzDistricts.map(district => <section key={district.id} data-overview-district={district.id}>
      <h2>{tr(district.label)}</h2>
      <div>{implementedJuzBuildings.filter(building => building.districtId === district.id).map(building => <button type="button" key={building.juzId} data-juz-building={building.juzId} aria-label={t("اختر مبنى الجزء {p0}",{p0:building.juzId.toLocaleString(locale)})} aria-pressed={selectedId === building.stationId} onClick={() => onSelect(building.stationId)}><span aria-hidden="true">⌂</span>{building.juzId.toLocaleString(locale)}</button>)}</div>
    </section>)}</div>
    <p>{t("اختر مبنى، ثم اضغط «ادخل مبنى الجزء». القراءة مستقلة عن الاستكشاف.")}</p>
  </div>;
}
