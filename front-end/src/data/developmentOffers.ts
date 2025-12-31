export interface DevelopmentOffer {
  id: number;
  title: string;
  description: string;
  icon?: string;
  color?: string;
  features?: string[];
  fullPrice?: number;
  installmentAmount?: number;
  installmentMonths?: number;
  link?: string;
}

// الكارت الأول
const card1Title = "    علي ";
const card1Description = "تجربه ";
const card1Icon = "brain";
const card1Color = "primary";
const card1FullPrice = 20000;
const card1InstallmentAmount = 200;
const card1InstallmentMonths = 10;

// الكارت الثاني
const card2Title = "نظام الإشعارات الذكية";
const card2Description = "إرسال تنبيهات تلقائية على الواتساب أو البريد عند قرب انتهاء الاشتراكات أو نفاد المواد.";
const card2Icon = "bell";
const card2Color = "secondary";
const card2FullPrice = 50000;
const card2InstallmentAmount = 25000;
const card2InstallmentMonths = 2;

// الكارت الثالث
const card3Title = "لوحة تحليلات متقدمة";
const card3Description = "تحليل دقيق لأداء الفروع والإيرادات والمصروفات مع تقارير PDF تلقائية.";
const card3Icon = "bar-chart-3";
const card3Color = "accent";
const card3FullPrice = 120000;
const card3InstallmentAmount = 40000;
const card3InstallmentMonths = 3;

// الكارت الرابع
const card4Title = "نظام الفواتير الإلكترونية";
const card4Description = "إنشاء وطباعة فواتير تلقائية مع كود QR وسجل مفصل لكل عملية.";
const card4Icon = "file-text";
const card4Color = "primary";
const card4FullPrice = 90000;
const card4InstallmentAmount = 30000;
const card4InstallmentMonths = 3;

// الكارت الخامس
const card5Title = "تطبيق موبايل مصغر";
const card5Description = "تطبيق صغير لعرض التنبيهات والإحصائيات مباشرة على الهاتف.";
const card5Icon = "smartphone";
const card5Color = "secondary";
const card5FullPrice = 250000;
const card5InstallmentAmount = 62500;
const card5InstallmentMonths = 4;

// الكارت السادس
const card6Title = "نظام ولاء المشتركين";
const card6Description = "يمنح نقاط وخصومات للمشتركين الدائمين لتحفيز التجديد.";
const card6Icon = "gift";
const card6Color = "accent";
const card6FullPrice = 75000;
const card6InstallmentAmount = 25000;
const card6InstallmentMonths = 3;

// الكارت السابع
const card7Title = "ربط النظام بالفروع عبر الإنترنت";
const card7Description = "تزامن فوري بين جميع الفروع لتحديث البيانات في الوقت الحقيقي.";
const card7Icon = "cloud";
const card7Color = "primary";
const card7FullPrice = 180000;
const card7InstallmentAmount = 45000;
const card7InstallmentMonths = 4;

export const developmentOffers: DevelopmentOffer[] = [
  {
    id: 1,
    title: card1Title,
    description: card1Description,
    icon: card1Icon,
    color: card1Color,
    fullPrice: card1FullPrice,
    installmentAmount: card1InstallmentAmount,
    installmentMonths: card1InstallmentMonths
  },
  {
    id: 2,
    title: card2Title,
    description: card2Description,
    icon: card2Icon,
    color: card2Color,
    fullPrice: card2FullPrice,
    installmentAmount: card2InstallmentAmount,
    installmentMonths: card2InstallmentMonths
  },
  {
    id: 3,
    title: card3Title,
    description: card3Description,
    icon: card3Icon,
    color: card3Color,
    fullPrice: card3FullPrice,
    installmentAmount: card3InstallmentAmount,
    installmentMonths: card3InstallmentMonths
  },
  {
    id: 4,
    title: card4Title,
    description: card4Description,
    icon: card4Icon,
    color: card4Color,
    fullPrice: card4FullPrice,
    installmentAmount: card4InstallmentAmount,
    installmentMonths: card4InstallmentMonths
  },
  {
    id: 5,
    title: card5Title,
    description: card5Description,
    icon: card5Icon,
    color: card5Color,
    fullPrice: card5FullPrice,
    installmentAmount: card5InstallmentAmount,
    installmentMonths: card5InstallmentMonths
  },
  {
    id: 6,
    title: card6Title,
    description: card6Description,
    icon: card6Icon,
    color: card6Color,
    fullPrice: card6FullPrice,
    installmentAmount: card6InstallmentAmount,
    installmentMonths: card6InstallmentMonths
  },
  {
    id: 7,
    title: card7Title,
    description: card7Description,
    icon: card7Icon,
    color: card7Color,
    fullPrice: card7FullPrice,
    installmentAmount: card7InstallmentAmount,
    installmentMonths: card7InstallmentMonths
  }
];

