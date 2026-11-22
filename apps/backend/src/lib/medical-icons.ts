/**
 * Icon keys a department can use. Rendered with @healthicons/react on the
 * website and dashboard. Mirrors (keep in sync):
 *   - apps/website/app/lib/medical-icons.tsx
 *   - apps/dashboard/src/lib/medical-icons.tsx
 */
export const MEDICAL_ICONS = [
  // specialties
  'cardiology', 'orthopaedics', 'neurology', 'neurosurgery', 'spine', 'general-surgery', 'vascular-surgery',
  'urology', 'nephrology', 'gastroenterology', 'endocrinology', 'diabetes', 'lungs', 'pediatrics',
  'dermatology', 'skin-layers', 'physical-therapy', 'gynecology', 'pregnant', 'oncology', 'ear-nose-throat',
  'eye', 'tooth', 'psychology', 'nutrition', 'pain-management',
  // hospital units & services
  'inpatient', 'intensive-care-unit', 'critical-care', 'accident-and-emergency', 'ambulance', 'radiology', 'xray',
  'ultrasound-scanner', 'biochemistry-laboratory', 'hematology-laboratory', 'microscope', 'stent',
  'heart-cardiogram', 'outpatient-department', 'pharmacy', 'hospital', 'doctor', 'stethoscope',
] as const

export type MedicalIcon = (typeof MEDICAL_ICONS)[number]
