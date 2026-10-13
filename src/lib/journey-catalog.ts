import type { EducationalJourney } from './discovery-types';

/** Owner-requested organizing headings only: no verses, claims, interpretation or citations. */
export const pilotJourney: EducationalJourney = {
  id: 'al-imran-pilot', surahId: 3, title: 'رحلة اكتشاف تجريبية',
  description: 'خمس محطات لتنظيم التعلم؛ المادة التعليمية تنتظر التوثيق والمراجعة البشرية.',
  presentationStatus: 'prototype',
  stations: [
    { id: 'al-imran-introduction', title: 'مدخل الرحلة', purpose: 'التعرف على طريقة الاستكشاف وحالة مراجعة المحتوى.', position: [-12, 0, 6] },
    { id: 'al-imran-themes', title: 'الموضوعات الرئيسية', purpose: 'موضع تنظيمي للموضوعات بعد اعتماد مصادرها.', position: [-8, 0, -5] },
    { id: 'al-imran-maryam', title: 'مواضع مريم — قيد المراجعة', purpose: 'عنوان تنظيمي أولي؛ لا تُعرض إحالات أو تفسيرات قبل التحقق.', position: [0, 0, -10] },
    { id: 'al-imran-isa', title: 'مواضع عيسى — قيد المراجعة', purpose: 'عنوان تنظيمي أولي؛ لا تُعرض إحالات أو تفسيرات قبل التحقق.', position: [8, 0, -5] },
    { id: 'al-imran-connections', title: 'الصلات بالسور', purpose: 'موضع للعلاقات الموثقة بعد مراجعة أدلتها.', position: [12, 0, 6] },
  ].map((station, order) => ({ ...station, position: station.position as [number, number, number],
    journeyId: 'al-imran-pilot', surahId: 3, order, contentStatus: 'pending' as const,
    content: null, verseReferences: [], tafsirReferences: [], relatedTopicIds: [],
  })),
};
