import { ComplaintCategory, WorkerSkillCategory } from '../types';
import cleanlinessImg from '../assets/images/service_cleanliness_1797319703848.jpg';
import foodCateringImg from '../assets/images/service_food_catering_1797319703289.jpg';
import electricalAcImg from '../assets/images/service_electrical_ac_1797319703308.jpg';
import waterPlumbingImg from '../assets/images/service_water_plumbing_1797319703364.jpg';
import coachMaintenanceImg from '../assets/images/service_coach_maintenance_1797319702274.jpg';
import safetyAssistanceImg from '../assets/images/service_safety_assistance_1797319704977.jpg';

export interface ServiceVisualItem {
  id: string;
  title: string;
  shortTag: string;
  complaintCategory: ComplaintCategory;
  workerSkill: WorkerSkillCategory;
  image: string;
  badgeColor: string;
  description: string;
}

export const SERVICE_VISUALS: ServiceVisualItem[] = [
  {
    id: 'cleanliness',
    title: 'Coach Cleanliness',
    shortTag: 'Sanitation',
    complaintCategory: 'Cleanliness',
    workerSkill: 'Coach Cleaning & Housekeeping Worker',
    image: cleanlinessImg,
    badgeColor: 'bg-teal-600 text-white',
    description: 'Berth sweeping, linen replacement & washroom sanitization.',
  },
  {
    id: 'food',
    title: 'Food & Catering',
    shortTag: 'Pantry',
    complaintCategory: 'Catering and Food Quality',
    workerSkill: 'Approved Pantry & Food Delivery Assistant',
    image: foodCateringImg,
    badgeColor: 'bg-orange-600 text-white',
    description: 'Hygienic hot meals, drinking water & pantry inspection.',
  },
  {
    id: 'electrical',
    title: 'Electricity & AC',
    shortTag: 'Electrical',
    complaintCategory: 'Electrical Issues',
    workerSkill: 'Coach Electrician & AC Technician',
    image: electricalAcImg,
    badgeColor: 'bg-blue-600 text-white',
    description: 'AC cooling, berth charging points & cabin reading lights.',
  },
  {
    id: 'water',
    title: 'Water & Plumbing',
    shortTag: 'Plumbing',
    complaintCategory: 'Water Availability',
    workerSkill: 'Railway Coach Plumber & Sanitation Worker',
    image: waterPlumbingImg,
    badgeColor: 'bg-cyan-600 text-white',
    description: 'Coach tank refill, tap repair & washroom drainage.',
  },
  {
    id: 'maintenance',
    title: 'Coach Maintenance',
    shortTag: 'Mechanical',
    complaintCategory: 'Other',
    workerSkill: 'Coach Mechanical Technician',
    image: coachMaintenanceImg,
    badgeColor: 'bg-indigo-600 text-white',
    description: 'Sliding doors, berth latches, window locks & shutters.',
  },
  {
    id: 'safety',
    title: 'Safety & Assistance',
    shortTag: 'Porter & RPF',
    complaintCategory: 'Security and Safety',
    workerSkill: 'General Passenger & Luggage Assistance Worker',
    image: safetyAssistanceImg,
    badgeColor: 'bg-rose-600 text-white',
    description: 'Luggage porter, elderly escort & station safety help.',
  },
];

export function getComplaintCategoryImage(category: ComplaintCategory | string): string {
  switch (category) {
    case 'Cleanliness':
      return cleanlinessImg;
    case 'Catering and Food Quality':
      return foodCateringImg;
    case 'Electrical Issues':
      return electricalAcImg;
    case 'Water Availability':
      return waterPlumbingImg;
    case 'Security and Safety':
    case 'Staff Behaviour':
      return safetyAssistanceImg;
    case 'Ticketing Issues':
    case 'Train Delay':
    case 'Other':
    default:
      return coachMaintenanceImg;
  }
}

export function getWorkerSkillImage(skillCategory: WorkerSkillCategory | string): string {
  const lower = (skillCategory || '').toLowerCase();
  if (lower.includes('clean') || lower.includes('housekeeping')) return cleanlinessImg;
  if (lower.includes('pantry') || lower.includes('food')) return foodCateringImg;
  if (lower.includes('electric') || lower.includes('ac')) return electricalAcImg;
  if (lower.includes('plumb') || lower.includes('water') || lower.includes('sanitation')) return waterPlumbingImg;
  if (lower.includes('mechanical') || lower.includes('coach')) return coachMaintenanceImg;
  return safetyAssistanceImg;
}
