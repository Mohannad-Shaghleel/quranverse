/** Owner-authorized external support destination. Never derive it from URL or environment. */
export const kofiDestination='https://ko-fi.com/quranverse';
export const kofiEmbedDestination='https://ko-fi.com/quranverse/?hidefeed=true&widget=true&embed=true';
export function kofiSupportCopy(locale:'ar'|'en'){
 return locale==='ar'?{
  title:'معًا لاستمرار التجربة',eyebrow:'Ko-fi · دعم اختياري',
  oneTime:'دعم لمرة واحدة',oneTimeDetail:'مساهمة اختيارية للاستضافة والصيانة والتطوير.',
  monthly:'عضوية شهرية',monthlyDetail:'تتجدد العضوية شهريًا حتى إلغائها. راجع السعر والشروط على Ko-fi قبل الاشتراك.',
  open:'ادعم QuranVerse',unavailable:'الدعم عبر Ko-fi',
  promise:'القراءة والاستكشاف متاحان مجانًا دائمًا. الدعم اختياري، وقد يكون لمرة واحدة أو عضوية شهرية متجددة.',
  management:'تُدار المدفوعات والاشتراكات لدى Ko-fi ومزوّد الدفع. لا يجمع QuranVerse بيانات البطاقات أو بيانات الدخول، ولا يعرض تأكيدًا للدفع.',
  benefits:'لا يتيح الدعم وصولًا حصريًا إلى القرآن، ولا نعد بمزايا غير منفّذة. لا يُوصف الدعم بأنه تبرع خيري معفى من الضرائب.',
  terms:'شروط Ko-fi',cancel:'إرشادات إدارة العضوية والإلغاء',refund:'إرشادات طلب استرداد',
  policy:'الأسعار وشروط العضوية والإلغاء والاسترداد تُدار من خلال مسار الدعم على Ko-fi.'
 }:{
  title:'Keep the experience growing',eyebrow:'Ko-fi · Optional support',
  oneTime:'One-time support',oneTimeDetail:'An optional contribution toward hosting, maintenance and development.',
  monthly:'Monthly membership',monthlyDetail:'Memberships renew monthly until cancelled. Review pricing and terms on Ko-fi before joining.',
  open:'Support QuranVerse',unavailable:'Support through Ko-fi',
  promise:'Reading and exploration always remain free. Support is optional and may be one-time or a renewing monthly membership.',
  management:'Payments and subscriptions are managed by Ko-fi and its payment provider. QuranVerse does not collect card details or sign-in credentials, or display payment confirmations.',
  benefits:'Support does not unlock exclusive Quran access or promise unimplemented benefits. It is not represented as a tax-deductible charitable donation.',
  terms:'Ko-fi terms',cancel:'Membership management and cancellation guidance',refund:'Refund request guidance',
  policy:'Membership pricing, terms, cancellation and refunds are managed through the Ko-fi support flow.'
 };
}
