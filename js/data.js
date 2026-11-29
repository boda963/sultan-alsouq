/* سلطان السوق — بيانات اللعبة (أسماء وأرقام أصلية) */
window.GD = {
  meta: {
    name: 'سلطان السوق',
    tagline: 'من بسطة صغيرة… لسلطان السوق',
    version: '1.0.0',
    currency: 'دينار'
  },

  /* ===== قوة الضغطة ===== */
  clickTiers: [
    { name: 'يد التاجر',  mult: 1,  cost: 0 },
    { name: 'خاتم الفضة', mult: 2,  cost: 300 },
    { name: 'قفاز الذهب', mult: 3.5, cost: 4500 },
    { name: 'خنجر السلطان', mult: 6, cost: 55000 },
    { name: 'صولجان الملك', mult: 10, cost: 750000 },
    { name: 'تاج السلطنة', mult: 18, cost: 12000000 }
  ],

  /* ===== المشاريع (12) ===== */
  projects: [
    { id: 'p1',  name: 'بسطة فول',       emoji: '🥘', cost: 15,      income: 0.5,     note: 'أول خطوة في السوق' },
    { id: 'p2',  name: 'عربية كشري',     emoji: '🍛', cost: 110,     income: 3,       note: 'الزحمة بتبدأ' },
    { id: 'p3',  name: 'كشك عصير',       emoji: '🥤', cost: 780,     income: 16,      note: 'برتقال على البحر' },
    { id: 'p4',  name: 'محل عطارة',      emoji: '🌿', cost: 4800,    income: 88,      note: 'ريحة السوق الحلوة' },
    { id: 'p5',  name: 'مخبز الحي',      emoji: '🥖', cost: 27000,   income: 430,     note: 'عيش سخن كل يوم' },
    { id: 'p6',  name: 'ورشة نجارة',     emoji: '🪚', cost: 150000,  income: 2300,    note: 'صناعة بإيد مصرية' },
    { id: 'p7',  name: 'معرض سيارات',    emoji: '🚗', cost: 850000,  income: 12000,   note: 'مفاتيح بتتسلم' },
    { id: 'p8',  name: 'مول تجاري',      emoji: '🏬', cost: 4600000, income: 66000,   note: 'كل حاجة تحت سقف' },
    { id: 'p9',  name: 'مخازن لوجستية',  emoji: '📦', cost: 26000000, income: 380000,  note: 'الشحن ماشي ٢٤ ساعة' },
    { id: 'p10', name: 'مصنع نسيج',      emoji: '🏭', cost: 150000000, income: 2200000, note: 'قطن بيخرج قماش' },
    { id: 'p11', name: 'بنك إقليمي',     emoji: '🏦', cost: 850000000, income: 13000000, note: 'فلوسك بقت بنك' },
    { id: 'p12', name: 'برج السلطان',    emoji: '🏙️', cost: 5200000000, income: 80000000, note: 'أطول برج في السوق' }
  ],
  projectGrowth: 1.15,
  milestoneEvery: 10,
  milestoneBonus: 0.15,

  /* ===== المهارات (4 × 3 مستويات) ===== */
  skills: [
    { id: 's_auto',   name: 'المساعد الآلي', emoji: '🤖', desc: 'ضغطات تلقائية كل ثانية',
      levels: [ { cost: 6000, value: 1 }, { cost: 90000, value: 4 }, { cost: 2200000, value: 14 } ] },
    { id: 's_luck',   name: 'الحظ الذهبي',   emoji: '🍀', desc: 'فرصة ظهور الصندوق الذهبي',
      levels: [ { cost: 30000, value: 2.2 }, { cost: 500000, value: 4 }, { cost: 9000000, value: 7 } ] },
    { id: 's_hype',   name: 'تبريد الحماس',  emoji: '❄️', desc: 'هبوط مؤشر الحماس أبطأ',
      levels: [ { cost: 18000, value: 0.72 }, { cost: 320000, value: 0.5 }, { cost: 4500000, value: 0.34 } ] },
    { id: 's_broker', name: 'عمولة الوسيط',  emoji: '🤝', desc: 'عمولة أقل في الصرافة والبورصة',
      levels: [ { cost: 65000, value: 0.0075 }, { cost: 950000, value: 0.005 }, { cost: 15000000, value: 0.0025 } ] }
  ],

  /* ===== الصرافة ===== */
  assets: [
    { id: 'gold', code: 'XAU', name: 'ذهب',   unit: 'جرام', emoji: '🪙', price: 4800, vol: 0.0022, drift: 0.000045, exempt: true },
    { id: 'usd',  code: 'USD', name: 'دولار', unit: 'دولار', emoji: '💵', price: 48.4, vol: 0.0008, drift: 0.000008, exempt: false },
    { id: 'eur',  code: 'EUR', name: 'يورو',  unit: 'يورو',  emoji: '💶', price: 52.6, vol: 0.0009, drift: 0.000006, exempt: false },
    { id: 'sar',  code: 'SAR', name: 'ريال',  unit: 'ريال',  emoji: '🇸🇦', price: 12.9, vol: 0.0006, drift: 0.000004, exempt: false }
  ],

  /* ===== البورصة (15 شركة خيالية) ===== */
  stocks: [
    { code: 'NILC', name: 'النيل للأسمنت',   sector: 'صناعة',  price: 142, vol: 0.0057, div: 0.000004000, drift: 0.000012 },
    { code: 'SAFA', name: 'صفا للأغذية',     sector: 'تجزئة',  price: 86,  vol: 0.0043, div: 0.000006250,  drift: 0.00001 },
    { code: 'ORXT', name: 'أوريكس للتقنية',  sector: 'تقنية',  price: 310, vol: 0.0095,  div: 0.000002250, drift: 0.00002 },
    { code: 'BAHR', name: 'بحر للشحن',       sector: 'نقل',    price: 64,  vol: 0.0055,  div: 0.000005250, drift: 0.000008 },
    { code: 'SHMS', name: 'شمس للطاقة',      sector: 'طاقة',   price: 205, vol: 0.0070,  div: 0.000003750,  drift: 0.000014 },
    { code: 'QUTN', name: 'قطن الدلتا',      sector: 'زراعة',  price: 48,  vol: 0.0040,  div: 0.000007500,  drift: 0.000006 },
    { code: 'HORS', name: 'حورس للأدوية',    sector: 'أدوية',  price: 176, vol: 0.0053, div: 0.000005000,  drift: 0.000012 },
    { code: 'ZHRT', name: 'زهرة للتجزئة',    sector: 'تجزئة',  price: 92,  vol: 0.0063, div: 0.000004250, drift: 0.00001 },
    { code: 'ASWN', name: 'أسوان للمياه',    sector: 'مرافق',  price: 118, vol: 0.0030,  div: 0.000006500, drift: 0.000008 },
    { code: 'RMLS', name: 'رمال للسياحة',    sector: 'سياحة',  price: 73,  vol: 0.0080,  div: 0.000002750, drift: 0.00001 },
    { code: 'VNUS', name: 'فينوس للتأمين',   sector: 'تأمين',  price: 158, vol: 0.0045,  div: 0.000004750, drift: 0.000009 },
    { code: 'NJOM', name: 'نجوم للإعلام',    sector: 'إعلام',  price: 54,  vol: 0.0092, div: 0.000001750, drift: 0.000012 },
    { code: 'HDDL', name: 'حديد الدلتا',     sector: 'صناعة',  price: 240, vol: 0.0055,  div: 0.000005250, drift: 0.000011 },
    { code: 'NHAS', name: 'نحاس سيناء',      sector: 'تعدين',  price: 132, vol: 0.0075,  div: 0.000006000, drift: 0.00001 },
    { code: 'LOTS', name: 'لوتس للعقارات',   sector: 'عقارات', price: 275, vol: 0.0060,  div: 0.000003500, drift: 0.000013 }
  ],

  /* ===== أخبار السوق ===== */
  news: [
    { text: 'البنك المركزي يخفض الفائدة', scope: 'all', pct: 0.035 },
    { text: 'البنك المركزي يرفع الفائدة', scope: 'all', pct: -0.028 },
    { text: 'توترات عالمية تدفع المستثمرين للذهب', scope: 'gold', pct: 0.045 },
    { text: 'طلب قوي على المعدن الأصفر', scope: 'gold', pct: 0.028 },
    { text: 'تعافي السياحة يرفع حجوزات الفنادق', scope: 'sector', sector: 'سياحة', pct: 0.055 },
    { text: 'قرارات دعم جديدة للقطاع الصناعي', scope: 'sector', sector: 'صناعة', pct: 0.05 },
    { text: 'موجة صادرات زراعية قياسية', scope: 'sector', sector: 'زراعة', pct: 0.06 },
    { text: 'شركة تقنية تعلن عن استحواذ كبير', scope: 'sector', sector: 'تقنية', pct: 0.075 },
    { text: 'أزمة شحن ترفع تكاليف النقل', scope: 'sector', sector: 'نقل', pct: -0.05 },
    { text: 'تراجع أسعار الطاقة عالميًا', scope: 'sector', sector: 'طاقة', pct: -0.045 },
    { text: 'حملة رقابية على شركات الأدوية', scope: 'sector', sector: 'أدوية', pct: -0.04 },
    { text: 'صعود مفاجئ لمؤشر السوق العام', scope: 'all', pct: 0.022 },
    { text: 'عمليات بيع واسعة في نهاية الجلسة', scope: 'all', pct: -0.02 },
    { text: 'استثمار أجنبي جديد يضخ سيولة', scope: 'all', pct: 0.03 },
    { text: 'توقعات بتثبيت أسعار الفائدة', scope: 'all', pct: 0.012 }
  ],

  /* ===== السياسات (3) ===== */
  policies: [
    { id: 'pol_trade',  name: 'قانون التجارة الحرة', emoji: '📜', desc: '+40% دخل المشاريع', dur: 300, cd: 900, costPct: 0.03, minCost: 3000 },
    { id: 'pol_tax',    name: 'قانون الضرائب المخففة', emoji: '🏛️', desc: '−60% من الضريبة', dur: 360, cd: 900, costPct: 0.04, minCost: 4000 },
    { id: 'pol_shield', name: 'قانون حماية السوق',    emoji: '🛡️', desc: '−50% فوائد القروض ولا حجز على أموالك', dur: 480, cd: 1200, costPct: 0.05, minCost: 5000 }
  ],

  /* ===== المراحل (20) ===== */
  stages: [
    { at: 0,        name: 'بداية الحكاية' },
    { at: 300,      name: 'أول بسطة' },
    { at: 3000,     name: 'تاجر الحي' },
    { at: 20000,    name: 'معروف في السوق' },
    { at: 100000,   name: 'صاحب دكان' },
    { at: 500000,   name: 'رجل أعمال' },
    { at: 2000000,  name: 'تاجر جملة' },
    { at: 8000000,  name: 'مستثمر محترف' },
    { at: 30000000, name: 'رأس مال كبير' },
    { at: 100000000, name: 'قطب اقتصادي' },
    { at: 400000000, name: 'مليونير' },
    { at: 1500000000, name: 'صاحب إمبراطورية' },
    { at: 6000000000, name: 'ملياردير' },
    { at: 25000000000, name: 'أيقونة السوق' },
    { at: 100000000000, name: 'قوة مالية' },
    { at: 400000000000, name: 'إمبراطور التجارة' },
    { at: 1500000000000, name: 'أسطورة المال' },
    { at: 6000000000000, name: 'حاكم الاقتصاد' },
    { at: 25000000000000, name: 'عملاق لا يُقهر' },
    { at: 100000000000000, name: 'سلطان السوق' }
  ],

  /* ===== المهام اليومية (5) ===== */
  quests: [
    { id: 'q_tap',  name: 'اضغط ٣٠٠ ضغطة على الميدالية', goal: 300, emoji: '👆' },
    { id: 'q_buy',  name: 'اشتري ١٥ مشروع', goal: 15, emoji: '🏗️' },
    { id: 'q_trade', name: 'اعمل ٦ صفقات في السوق', goal: 6, emoji: '🔁' },
    { id: 'q_hold', name: 'امتلك ٥ شركات مختلفة', goal: 5, emoji: '📈' },
    { id: 'q_loan', name: 'سدّد قرض واحد', goal: 1, emoji: '🧾' }
  ]
};
