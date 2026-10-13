// Chapter metadata only. Source: https://api.quran.com/api/v4/chapters?language=ar
// Retrieved 2026-10-10. No Quran or tafsir text is stored here.
export type Surah = { id: number; name: string; verses: number; englishName: string; revelation: 'meccan' | 'medinan' };
export const surahs: Surah[] = [
  {
    "verses": 7,
    "englishName": "Al-Fatihah",
    "name": "الفاتحة",
    "revelation": "meccan",
    "id": 1
  },
  {
    "verses": 286,
    "englishName": "Al-Baqarah",
    "name": "البقرة",
    "revelation": "medinan",
    "id": 2
  },
  {
    "verses": 200,
    "englishName": "Ali 'Imran",
    "name": "آل عمران",
    "revelation": "medinan",
    "id": 3
  },
  {
    "verses": 176,
    "englishName": "An-Nisa",
    "name": "النساء",
    "revelation": "medinan",
    "id": 4
  },
  {
    "verses": 120,
    "englishName": "Al-Ma'idah",
    "name": "المائدة",
    "revelation": "medinan",
    "id": 5
  },
  {
    "verses": 165,
    "englishName": "Al-An'am",
    "name": "الأنعام",
    "revelation": "meccan",
    "id": 6
  },
  {
    "verses": 206,
    "englishName": "Al-A'raf",
    "name": "الأعراف",
    "revelation": "meccan",
    "id": 7
  },
  {
    "verses": 75,
    "englishName": "Al-Anfal",
    "name": "الأنفال",
    "revelation": "medinan",
    "id": 8
  },
  {
    "verses": 129,
    "englishName": "At-Tawbah",
    "name": "التوبة",
    "revelation": "medinan",
    "id": 9
  },
  {
    "verses": 109,
    "englishName": "Yunus",
    "name": "يونس",
    "revelation": "meccan",
    "id": 10
  },
  {
    "verses": 123,
    "englishName": "Hud",
    "name": "هود",
    "revelation": "meccan",
    "id": 11
  },
  {
    "verses": 111,
    "englishName": "Yusuf",
    "name": "يوسف",
    "revelation": "meccan",
    "id": 12
  },
  {
    "verses": 43,
    "englishName": "Ar-Ra'd",
    "name": "الرعد",
    "revelation": "medinan",
    "id": 13
  },
  {
    "verses": 52,
    "englishName": "Ibrahim",
    "name": "ابراهيم",
    "revelation": "meccan",
    "id": 14
  },
  {
    "verses": 99,
    "englishName": "Al-Hijr",
    "name": "الحجر",
    "revelation": "meccan",
    "id": 15
  },
  {
    "verses": 128,
    "englishName": "An-Nahl",
    "name": "النحل",
    "revelation": "meccan",
    "id": 16
  },
  {
    "verses": 111,
    "englishName": "Al-Isra",
    "name": "الإسراء",
    "revelation": "meccan",
    "id": 17
  },
  {
    "verses": 110,
    "englishName": "Al-Kahf",
    "name": "الكهف",
    "revelation": "meccan",
    "id": 18
  },
  {
    "verses": 98,
    "englishName": "Maryam",
    "name": "مريم",
    "revelation": "meccan",
    "id": 19
  },
  {
    "verses": 135,
    "englishName": "Taha",
    "name": "طه",
    "revelation": "meccan",
    "id": 20
  },
  {
    "verses": 112,
    "englishName": "Al-Anbya",
    "name": "الأنبياء",
    "revelation": "meccan",
    "id": 21
  },
  {
    "verses": 78,
    "englishName": "Al-Hajj",
    "name": "الحج",
    "revelation": "medinan",
    "id": 22
  },
  {
    "verses": 118,
    "englishName": "Al-Mu'minun",
    "name": "المؤمنون",
    "revelation": "meccan",
    "id": 23
  },
  {
    "verses": 64,
    "englishName": "An-Nur",
    "name": "النور",
    "revelation": "medinan",
    "id": 24
  },
  {
    "verses": 77,
    "englishName": "Al-Furqan",
    "name": "الفرقان",
    "revelation": "meccan",
    "id": 25
  },
  {
    "verses": 227,
    "englishName": "Ash-Shu'ara",
    "name": "الشعراء",
    "revelation": "meccan",
    "id": 26
  },
  {
    "verses": 93,
    "englishName": "An-Naml",
    "name": "النمل",
    "revelation": "meccan",
    "id": 27
  },
  {
    "verses": 88,
    "englishName": "Al-Qasas",
    "name": "القصص",
    "revelation": "meccan",
    "id": 28
  },
  {
    "verses": 69,
    "englishName": "Al-'Ankabut",
    "name": "العنكبوت",
    "revelation": "meccan",
    "id": 29
  },
  {
    "verses": 60,
    "englishName": "Ar-Rum",
    "name": "الروم",
    "revelation": "meccan",
    "id": 30
  },
  {
    "verses": 34,
    "englishName": "Luqman",
    "name": "لقمان",
    "revelation": "meccan",
    "id": 31
  },
  {
    "verses": 30,
    "englishName": "As-Sajdah",
    "name": "السجدة",
    "revelation": "meccan",
    "id": 32
  },
  {
    "verses": 73,
    "englishName": "Al-Ahzab",
    "name": "الأحزاب",
    "revelation": "medinan",
    "id": 33
  },
  {
    "verses": 54,
    "englishName": "Saba",
    "name": "سبإ",
    "revelation": "meccan",
    "id": 34
  },
  {
    "verses": 45,
    "englishName": "Fatir",
    "name": "فاطر",
    "revelation": "meccan",
    "id": 35
  },
  {
    "verses": 83,
    "englishName": "Ya-Sin",
    "name": "يس",
    "revelation": "meccan",
    "id": 36
  },
  {
    "verses": 182,
    "englishName": "As-Saffat",
    "name": "الصافات",
    "revelation": "meccan",
    "id": 37
  },
  {
    "verses": 88,
    "englishName": "Sad",
    "name": "ص",
    "revelation": "meccan",
    "id": 38
  },
  {
    "verses": 75,
    "englishName": "Az-Zumar",
    "name": "الزمر",
    "revelation": "meccan",
    "id": 39
  },
  {
    "verses": 85,
    "englishName": "Ghafir",
    "name": "غافر",
    "revelation": "meccan",
    "id": 40
  },
  {
    "verses": 54,
    "englishName": "Fussilat",
    "name": "فصلت",
    "revelation": "meccan",
    "id": 41
  },
  {
    "verses": 53,
    "englishName": "Ash-Shuraa",
    "name": "الشورى",
    "revelation": "meccan",
    "id": 42
  },
  {
    "verses": 89,
    "englishName": "Az-Zukhruf",
    "name": "الزخرف",
    "revelation": "meccan",
    "id": 43
  },
  {
    "verses": 59,
    "englishName": "Ad-Dukhan",
    "name": "الدخان",
    "revelation": "meccan",
    "id": 44
  },
  {
    "verses": 37,
    "englishName": "Al-Jathiyah",
    "name": "الجاثية",
    "revelation": "meccan",
    "id": 45
  },
  {
    "verses": 35,
    "englishName": "Al-Ahqaf",
    "name": "الأحقاف",
    "revelation": "meccan",
    "id": 46
  },
  {
    "verses": 38,
    "englishName": "Muhammad",
    "name": "محمد",
    "revelation": "medinan",
    "id": 47
  },
  {
    "verses": 29,
    "englishName": "Al-Fath",
    "name": "الفتح",
    "revelation": "medinan",
    "id": 48
  },
  {
    "verses": 18,
    "englishName": "Al-Hujurat",
    "name": "الحجرات",
    "revelation": "medinan",
    "id": 49
  },
  {
    "verses": 45,
    "englishName": "Qaf",
    "name": "ق",
    "revelation": "meccan",
    "id": 50
  },
  {
    "verses": 60,
    "englishName": "Adh-Dhariyat",
    "name": "الذاريات",
    "revelation": "meccan",
    "id": 51
  },
  {
    "verses": 49,
    "englishName": "At-Tur",
    "name": "الطور",
    "revelation": "meccan",
    "id": 52
  },
  {
    "verses": 62,
    "englishName": "An-Najm",
    "name": "النجم",
    "revelation": "meccan",
    "id": 53
  },
  {
    "verses": 55,
    "englishName": "Al-Qamar",
    "name": "القمر",
    "revelation": "meccan",
    "id": 54
  },
  {
    "verses": 78,
    "englishName": "Ar-Rahman",
    "name": "الرحمن",
    "revelation": "medinan",
    "id": 55
  },
  {
    "verses": 96,
    "englishName": "Al-Waqi'ah",
    "name": "الواقعة",
    "revelation": "meccan",
    "id": 56
  },
  {
    "verses": 29,
    "englishName": "Al-Hadid",
    "name": "الحديد",
    "revelation": "medinan",
    "id": 57
  },
  {
    "verses": 22,
    "englishName": "Al-Mujadila",
    "name": "المجادلة",
    "revelation": "medinan",
    "id": 58
  },
  {
    "verses": 24,
    "englishName": "Al-Hashr",
    "name": "الحشر",
    "revelation": "medinan",
    "id": 59
  },
  {
    "verses": 13,
    "englishName": "Al-Mumtahanah",
    "name": "الممتحنة",
    "revelation": "medinan",
    "id": 60
  },
  {
    "verses": 14,
    "englishName": "As-Saf",
    "name": "الصف",
    "revelation": "medinan",
    "id": 61
  },
  {
    "verses": 11,
    "englishName": "Al-Jumu'ah",
    "name": "الجمعة",
    "revelation": "medinan",
    "id": 62
  },
  {
    "verses": 11,
    "englishName": "Al-Munafiqun",
    "name": "المنافقون",
    "revelation": "medinan",
    "id": 63
  },
  {
    "verses": 18,
    "englishName": "At-Taghabun",
    "name": "التغابن",
    "revelation": "medinan",
    "id": 64
  },
  {
    "verses": 12,
    "englishName": "At-Talaq",
    "name": "الطلاق",
    "revelation": "medinan",
    "id": 65
  },
  {
    "verses": 12,
    "englishName": "At-Tahrim",
    "name": "التحريم",
    "revelation": "medinan",
    "id": 66
  },
  {
    "verses": 30,
    "englishName": "Al-Mulk",
    "name": "الملك",
    "revelation": "meccan",
    "id": 67
  },
  {
    "verses": 52,
    "englishName": "Al-Qalam",
    "name": "القلم",
    "revelation": "meccan",
    "id": 68
  },
  {
    "verses": 52,
    "englishName": "Al-Haqqah",
    "name": "الحاقة",
    "revelation": "meccan",
    "id": 69
  },
  {
    "verses": 44,
    "englishName": "Al-Ma'arij",
    "name": "المعارج",
    "revelation": "meccan",
    "id": 70
  },
  {
    "verses": 28,
    "englishName": "Nuh",
    "name": "نوح",
    "revelation": "meccan",
    "id": 71
  },
  {
    "verses": 28,
    "englishName": "Al-Jinn",
    "name": "الجن",
    "revelation": "meccan",
    "id": 72
  },
  {
    "verses": 20,
    "englishName": "Al-Muzzammil",
    "name": "المزمل",
    "revelation": "meccan",
    "id": 73
  },
  {
    "verses": 56,
    "englishName": "Al-Muddaththir",
    "name": "المدثر",
    "revelation": "meccan",
    "id": 74
  },
  {
    "verses": 40,
    "englishName": "Al-Qiyamah",
    "name": "القيامة",
    "revelation": "meccan",
    "id": 75
  },
  {
    "verses": 31,
    "englishName": "Al-Insan",
    "name": "الانسان",
    "revelation": "medinan",
    "id": 76
  },
  {
    "verses": 50,
    "englishName": "Al-Mursalat",
    "name": "المرسلات",
    "revelation": "meccan",
    "id": 77
  },
  {
    "verses": 40,
    "englishName": "An-Naba",
    "name": "النبإ",
    "revelation": "meccan",
    "id": 78
  },
  {
    "verses": 46,
    "englishName": "An-Nazi'at",
    "name": "النازعات",
    "revelation": "meccan",
    "id": 79
  },
  {
    "verses": 42,
    "englishName": "'Abasa",
    "name": "عبس",
    "revelation": "meccan",
    "id": 80
  },
  {
    "verses": 29,
    "englishName": "At-Takwir",
    "name": "التكوير",
    "revelation": "meccan",
    "id": 81
  },
  {
    "verses": 19,
    "englishName": "Al-Infitar",
    "name": "الإنفطار",
    "revelation": "meccan",
    "id": 82
  },
  {
    "verses": 36,
    "englishName": "Al-Mutaffifin",
    "name": "المطففين",
    "revelation": "meccan",
    "id": 83
  },
  {
    "verses": 25,
    "englishName": "Al-Inshiqaq",
    "name": "الإنشقاق",
    "revelation": "meccan",
    "id": 84
  },
  {
    "verses": 22,
    "englishName": "Al-Buruj",
    "name": "البروج",
    "revelation": "meccan",
    "id": 85
  },
  {
    "verses": 17,
    "englishName": "At-Tariq",
    "name": "الطارق",
    "revelation": "meccan",
    "id": 86
  },
  {
    "verses": 19,
    "englishName": "Al-A'la",
    "name": "الأعلى",
    "revelation": "meccan",
    "id": 87
  },
  {
    "verses": 26,
    "englishName": "Al-Ghashiyah",
    "name": "الغاشية",
    "revelation": "meccan",
    "id": 88
  },
  {
    "verses": 30,
    "englishName": "Al-Fajr",
    "name": "الفجر",
    "revelation": "meccan",
    "id": 89
  },
  {
    "verses": 20,
    "englishName": "Al-Balad",
    "name": "البلد",
    "revelation": "meccan",
    "id": 90
  },
  {
    "verses": 15,
    "englishName": "Ash-Shams",
    "name": "الشمس",
    "revelation": "meccan",
    "id": 91
  },
  {
    "verses": 21,
    "englishName": "Al-Layl",
    "name": "الليل",
    "revelation": "meccan",
    "id": 92
  },
  {
    "verses": 11,
    "englishName": "Ad-Duhaa",
    "name": "الضحى",
    "revelation": "meccan",
    "id": 93
  },
  {
    "verses": 8,
    "englishName": "Ash-Sharh",
    "name": "الشرح",
    "revelation": "meccan",
    "id": 94
  },
  {
    "verses": 8,
    "englishName": "At-Tin",
    "name": "التين",
    "revelation": "meccan",
    "id": 95
  },
  {
    "verses": 19,
    "englishName": "Al-'Alaq",
    "name": "العلق",
    "revelation": "meccan",
    "id": 96
  },
  {
    "verses": 5,
    "englishName": "Al-Qadr",
    "name": "القدر",
    "revelation": "meccan",
    "id": 97
  },
  {
    "verses": 8,
    "englishName": "Al-Bayyinah",
    "name": "البينة",
    "revelation": "medinan",
    "id": 98
  },
  {
    "verses": 8,
    "englishName": "Az-Zalzalah",
    "name": "الزلزلة",
    "revelation": "medinan",
    "id": 99
  },
  {
    "verses": 11,
    "englishName": "Al-'Adiyat",
    "name": "العاديات",
    "revelation": "meccan",
    "id": 100
  },
  {
    "verses": 11,
    "englishName": "Al-Qari'ah",
    "name": "القارعة",
    "revelation": "meccan",
    "id": 101
  },
  {
    "verses": 8,
    "englishName": "At-Takathur",
    "name": "التكاثر",
    "revelation": "meccan",
    "id": 102
  },
  {
    "verses": 3,
    "englishName": "Al-'Asr",
    "name": "العصر",
    "revelation": "meccan",
    "id": 103
  },
  {
    "verses": 9,
    "englishName": "Al-Humazah",
    "name": "الهمزة",
    "revelation": "meccan",
    "id": 104
  },
  {
    "verses": 5,
    "englishName": "Al-Fil",
    "name": "الفيل",
    "revelation": "meccan",
    "id": 105
  },
  {
    "verses": 4,
    "englishName": "Quraysh",
    "name": "قريش",
    "revelation": "meccan",
    "id": 106
  },
  {
    "verses": 7,
    "englishName": "Al-Ma'un",
    "name": "الماعون",
    "revelation": "meccan",
    "id": 107
  },
  {
    "verses": 3,
    "englishName": "Al-Kawthar",
    "name": "الكوثر",
    "revelation": "meccan",
    "id": 108
  },
  {
    "verses": 6,
    "englishName": "Al-Kafirun",
    "name": "الكافرون",
    "revelation": "meccan",
    "id": 109
  },
  {
    "verses": 3,
    "englishName": "An-Nasr",
    "name": "النصر",
    "revelation": "medinan",
    "id": 110
  },
  {
    "verses": 5,
    "englishName": "Al-Masad",
    "name": "المسد",
    "revelation": "meccan",
    "id": 111
  },
  {
    "verses": 4,
    "englishName": "Al-Ikhlas",
    "name": "الإخلاص",
    "revelation": "meccan",
    "id": 112
  },
  {
    "verses": 5,
    "englishName": "Al-Falaq",
    "name": "الفلق",
    "revelation": "meccan",
    "id": 113
  },
  {
    "verses": 6,
    "englishName": "An-Nas",
    "name": "الناس",
    "revelation": "meccan",
    "id": 114
  }
];

