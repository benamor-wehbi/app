
export enum Rank {
  COLONEL = 'عميد',
  LIEUTENANT_COLONEL = 'عقيد',
  MAJOR = 'مقدم',
  CAPTAIN = 'رائد',
  LIEUTENANT_1ST = 'نقيب',
  LIEUTENANT = 'ملازم أول',
  SUB_LIEUTENANT = 'ملازم',
  CHIEF_WARRANT_OFFICER_1ST = 'ناظر أمن أول',
  CHIEF_WARRANT_OFFICER = 'ناظر أمن',
  ASSISTANT_WARRANT_OFFICER = 'ناظر أمن مساعد',
  STAFF_SERGEANT = 'حافظ أمن',
  SERGEANT_1ST = 'رقيب أمن أول',
  SERGEANT = 'رقيب أمن'
}

export const PromotionRules: Record<Rank, number> = {
  [Rank.COLONEL]: 0, 
  [Rank.LIEUTENANT_COLONEL]: 4,
  [Rank.MAJOR]: 3,
  [Rank.CAPTAIN]: 3,
  [Rank.LIEUTENANT_1ST]: 5,
  [Rank.LIEUTENANT]: 4,
  [Rank.SUB_LIEUTENANT]: 1,
  [Rank.CHIEF_WARRANT_OFFICER_1ST]: 5,
  [Rank.CHIEF_WARRANT_OFFICER]: 4,
  [Rank.ASSISTANT_WARRANT_OFFICER]: 5,
  [Rank.STAFF_SERGEANT]: 5,
  [Rank.SERGEANT_1ST]: 4,
  [Rank.SERGEANT]: 5,
};

export enum EmployeeStatus {
  ACTIVE = 'مباشر',
  SUSPENDED = 'إيقاف عن العمل',
  ATTACHED = 'إلحاق',
  TRANSFERRED = 'نقلة',
  RETIRED = 'تقاعد',
  ARCHIVED = 'أرشيف'
}

export enum LeaveType {
  ANNUAL = 'عطلة سنوية',
  MARRIAGE = 'إجازة زواج',
  PATERNITY = 'عطلة أبوة',
  MATERNITY = 'عطلة أمومة',
  HAJJ = 'الحج',
  OMRA = 'العمرة',
  SICK = 'عطلة مرض',
  OTHER = 'أخرى'
}

export interface Leave {
  id: string;
  employeeId: string;
  type: LeaveType;
  startDate: string;
  duration: number;
  endDate: string;
  deducted: boolean;
  notes?: string;
  sickType?: 'عادي' | 'نفسي' | 'حادث شغل';
  isHospitalized?: boolean;
  hospitalizationStartDate?: string;
  hospitalizationEndDate?: string;
  needsMedicalCheck?: boolean;
  decisionStatus?: 'مصادقة' | 'عدم مصادقة' | 'في الانتظار';
  decisionReference?: string;
  rejectionReference?: string; // برقية الرفض رقمها وتاريخها
  administrativeAction?: string; // الإجراء الإداري المتخذ
}

export interface Sanction {
  id: string;
  employeeId: string;
  type: 'إنذار' | 'توبيخ' | 'إيقاف عن العمل' | 'خصم من المرتب';
  source: 'الرئيس المباشر' | 'المجلس' | 'المدير العام' | 'التفقدية العامة';
  date: string;
  reason: string;
  duration?: number;
}

export interface Training {
  id: string;
  employeeId: string;
  type: string;
  center: string;
  startDate: string;
  duration: string;
  result: 'بنجاح' | 'وضع حد للتربص' | 'عدم اجتياز' | 'قيد الإنجاز';
}

export interface Medal {
  id: string;
  type: 'وسام الشرف (صنف 2)' | 'وسام الشرف (صنف 1)' | 'أخرى';
  date: string;
  notes?: string;
}

export interface Employee {
  id: string; 
  matricule: string;
  cnrps: string;
  name: string;
  // Organigram properties
  unitCategory: string;
  department: string;
  role?: string;
  
  rank: Rank;
  joinDate: string; // Recruitment date
  lastPromotionDate: string; // Last rank promotion date
  status: EmployeeStatus;
  
  // Status Change Details
  statusChangeDate?: string;      // بداية من تاريخ
  statusChangeReference?: string; // المرجع
  statusChangeReferenceDate?: string; // تاريخ المرجع

  cin: string;
  birthDate: string;
  birthPlace: string;
  maritalStatus: 'أعزب' | 'متزوج' | 'مطلق' | 'أرمل';
  address: string;
  phone1: string;
  phone2?: string;
  photoUrl?: string;

  // New fields
  governorate?: string; // الولاية
  policeStation?: string; // مركز شرطة / حرس مرجع النظر
  securityUnit?: string; // الوحدة الأمنية (في حالة النقلة أو الإلحاق)

  cooperativeNumber?: string; // رقم التعاونية
  weaponType?: string; // نوع السلاح
  weaponSerialNumber?: string; // رقم السلاح التسلسلي

  // Explicit Medal Dates
  medal2ndClassDate?: string; // تاريخ وسام الشرف صنف 2
  medal1stClassDate?: string; // تاريخ وسام الشرف صنف 1

  leaves: Leave[];
  sanctions: Sanction[];
  trainings: Training[];
  medals: Medal[]; // For other medals
  
  // New fields for tracking status
  promotionDeferral?: { date: string; reason: string };
  medalDeferral?: { type: string; date: string; reason: string };

  healthExemptions: HealthExemption[];
}

export interface HealthExemption {
  id: string;
  employeeId: string;
  type: string; // نوع الإعفاء
  duration: number; // مدّة الإعفاء (days)
  startDate: string; // بداية من تاريخ
  endDate: string; // تاريخ نهاية الإعفاء (calculated)
  status: 'في الانتظار' | 'مصادق عليه' | 'مرفوض'; // Approval status
  doctorNotes?: string; // ملاحظات الطبيب المراقب
  approvalReference?: string; // برقية رقمها وتاريخها
  rejectionReason?: string; // سبب الرفض
  rejectionReference?: string; // برقية الرفض رقمها وتاريخها
  administrativeAction?: string; // الإجراء الإداري المتخذ
}

export const DEPARTMENT_HIERARCHY = {
  MINISTRY: "وزارة الداخلية",
  SECRETARIAT: "كتابة الدولة للأمن",
  NATIONAL_SECURITY: "الإدارة العامة للأمن الوطني",
  GENERAL_DIR: "الإدارة العامة لوحدات التدخل",
  REGIONAL_DIR: "إدارة حفظ النظام الجهوي بالشمال",
  FIELD_UNIT: "الفوج الجهوي لحفظ النظام بالمنستير"
};

export const ORGANIZATION_STRUCTURE = {
  LEADERSHIP: {
    name: "قيادة الفوج",
    sections: ["آمر الفوج", "مساعد آمر الفوج"]
  },
  SUPPORT_COMPANY: {
    name: "سرية القيادة والإسناد",
    sections: [
      "كتابة الفوج",
      "كتابة السرايا",
      "قسم الأرشيف",
      "قسم الصيانة",
      "قسم المطعم",
      "قسم الملهى",
      "قسم السيارات",
      "قسم المحروقات",
      "قسم العمل الاجتماعي",
      "قاعة العمليات",
      "قسم الإكساء",
      "قسم التجهيز",
      "قسم الإعتمادات",
      "ضباط الإستمرار"
    ]
  },
  SERVICES_COMPANIES: {
    name: "سرايا الخدمات",
    sections: [
      "السريّة الأولى",
      "السريّة الثانية",
      "السريّة الثالثة",
      "السريّة الرابعة",
      "فريق الصدّ",
      "المنظومة الليلية الأولى",
      "المنظومة الليلية الثانية",
      "منظومة تأمين الإذاعة",
      "فرقة البنكية",
      "منظومة الرتل المشترك",
      "منظومة الخفارة"
    ]
  }
};