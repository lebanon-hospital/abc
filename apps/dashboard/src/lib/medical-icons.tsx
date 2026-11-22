import {
  AccidentAndEmergency, Ambulance, BiochemistryLaboratory, Cardiology, CriticalCare, Dermatology, Diabetes, Doctor,
  EarNoseThroat, Endocrinology, Eye, Gastroenterology, GeneralSurgery, Gynecology, HeartCardiogram,
  HematologyLaboratory, Hospital, Inpatient, IntensiveCareUnit, Lungs, Microscope, Nephrology, NeuroSurgery,
  Neurology, Nutrition, Oncology, Orthopaedics, OutpatientDepartment, PainManagment, Pediatrics, Pharmacy,
  PhysicalTherapy, Pregnant, Psychology, Radiology, SkinLayers, Spine, Stent, Stethoscope, Tooth,
  UltrasoundScanner, Urology, VascularSurgery, Xray,
} from '@healthicons/react'

/**
 * Department icons (Health Icons, CC0). Keys are stored in departments.icon.
 * Source of truth for the key list: apps/backend/src/lib/medical-icons.ts —
 * this file is duplicated in the website and dashboard; keep all three in sync.
 */
export const medicalIcons = {
  cardiology: { Icon: Cardiology, ar: 'القلب', en: 'Cardiology' },
  orthopaedics: { Icon: Orthopaedics, ar: 'العظام', en: 'Orthopaedics' },
  neurology: { Icon: Neurology, ar: 'المخ والأعصاب', en: 'Neurology' },
  neurosurgery: { Icon: NeuroSurgery, ar: 'جراحة المخ والأعصاب', en: 'Neurosurgery' },
  spine: { Icon: Spine, ar: 'العمود الفقري', en: 'Spine' },
  'general-surgery': { Icon: GeneralSurgery, ar: 'الجراحة العامة', en: 'General surgery' },
  'vascular-surgery': { Icon: VascularSurgery, ar: 'جراحة الأوعية', en: 'Vascular surgery' },
  urology: { Icon: Urology, ar: 'المسالك البولية', en: 'Urology' },
  nephrology: { Icon: Nephrology, ar: 'الكلى', en: 'Nephrology' },
  gastroenterology: { Icon: Gastroenterology, ar: 'الجهاز الهضمي', en: 'Gastroenterology' },
  endocrinology: { Icon: Endocrinology, ar: 'الغدد الصماء', en: 'Endocrinology' },
  diabetes: { Icon: Diabetes, ar: 'السكر', en: 'Diabetes' },
  lungs: { Icon: Lungs, ar: 'الصدر', en: 'Lungs' },
  pediatrics: { Icon: Pediatrics, ar: 'الأطفال', en: 'Pediatrics' },
  dermatology: { Icon: Dermatology, ar: 'الجلدية', en: 'Dermatology' },
  'skin-layers': { Icon: SkinLayers, ar: 'التجميل / البشرة', en: 'Aesthetics / skin' },
  'physical-therapy': { Icon: PhysicalTherapy, ar: 'العلاج الطبيعي', en: 'Physical therapy' },
  gynecology: { Icon: Gynecology, ar: 'النساء', en: 'Gynecology' },
  pregnant: { Icon: Pregnant, ar: 'التوليد', en: 'Obstetrics' },
  oncology: { Icon: Oncology, ar: 'الأورام', en: 'Oncology' },
  'ear-nose-throat': { Icon: EarNoseThroat, ar: 'الأنف والأذن والحنجرة', en: 'ENT' },
  eye: { Icon: Eye, ar: 'العيون', en: 'Ophthalmology' },
  tooth: { Icon: Tooth, ar: 'الأسنان', en: 'Dentistry' },
  psychology: { Icon: Psychology, ar: 'النفسية', en: 'Psychology' },
  nutrition: { Icon: Nutrition, ar: 'التغذية', en: 'Nutrition' },
  'pain-management': { Icon: PainManagment, ar: 'علاج الألم', en: 'Pain management' },
  inpatient: { Icon: Inpatient, ar: 'الإقامة', en: 'Inpatient' },
  'intensive-care-unit': { Icon: IntensiveCareUnit, ar: 'العناية المركزة', en: 'Intensive care' },
  'critical-care': { Icon: CriticalCare, ar: 'الرعاية الحرجة', en: 'Critical care' },
  'accident-and-emergency': { Icon: AccidentAndEmergency, ar: 'الطوارئ', en: 'Emergency' },
  ambulance: { Icon: Ambulance, ar: 'الإسعاف', en: 'Ambulance' },
  radiology: { Icon: Radiology, ar: 'الأشعة', en: 'Radiology' },
  xray: { Icon: Xray, ar: 'أشعة إكس', en: 'X-ray' },
  'ultrasound-scanner': { Icon: UltrasoundScanner, ar: 'السونار', en: 'Ultrasound' },
  'biochemistry-laboratory': { Icon: BiochemistryLaboratory, ar: 'المعمل', en: 'Laboratory' },
  'hematology-laboratory': { Icon: HematologyLaboratory, ar: 'معمل الدم', en: 'Hematology lab' },
  microscope: { Icon: Microscope, ar: 'ميكروسكوب', en: 'Microscope' },
  stent: { Icon: Stent, ar: 'القسطرة', en: 'Cath lab / stent' },
  'heart-cardiogram': { Icon: HeartCardiogram, ar: 'رسم القلب', en: 'Cardiogram' },
  'outpatient-department': { Icon: OutpatientDepartment, ar: 'العيادات الخارجية', en: 'Outpatient clinics' },
  pharmacy: { Icon: Pharmacy, ar: 'الصيدلية', en: 'Pharmacy' },
  hospital: { Icon: Hospital, ar: 'المستشفى', en: 'Hospital' },
  doctor: { Icon: Doctor, ar: 'طبيب', en: 'Doctor' },
  stethoscope: { Icon: Stethoscope, ar: 'سماعة طبيب', en: 'Stethoscope' },
} as const

export type MedicalIconKey = keyof typeof medicalIcons
export const MEDICAL_ICON_KEYS = Object.keys(medicalIcons) as MedicalIconKey[]

/** Renders a department icon; unknown or empty keys fall back to a stethoscope. */
export function MedicalIcon({ name, size = 40, className, title }: { name?: string | null; size?: number; className?: string; title?: string }) {
  const { Icon } = (name && name in medicalIcons ? medicalIcons[name as MedicalIconKey] : medicalIcons.stethoscope)
  return <Icon size={size} className={className} title={title} />
}
