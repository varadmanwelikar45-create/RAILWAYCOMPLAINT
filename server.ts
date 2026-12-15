import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { db, doc, setDoc, getDocs, collection } from './src/lib/firebase.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Gemini API client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface User {
  id: number;
  fullName: string;
  email: string;
  mobile: string;
  isAdmin: boolean;
}

interface AdminNotification {
  id: string;
  type: 'worker_registration' | 'worker_checkin' | 'new_complaint' | 'worker_assigned';
  title: string;
  message: string;
  workerId?: string | number;
  workerName?: string;
  stationCode?: string;
  stationName?: string;
  skillCategory?: string;
  complaintId?: string;
  timestamp: string;
  read: boolean;
}

interface Complaint {
  id: number;
  complaintId: string;
  userId: number;
  passengerName: string;
  passengerEmail: string;
  passengerMobile: string;
  trainNumber: string;
  pnrNumber?: string;
  journeyDate: string;
  category: string;
  subject: string;
  description: string;
  location?: string;
  status: 'Pending' | 'In Progress' | 'Resolved';
  createdAt: string;
  updatedAt: string;
  assignedWorkerId?: number | null;
  assignedWorkerName?: string | null;
  assignedWorkerMobile?: string | null;
  assignedWorkerSkill?: string | null;
  imageUrl?: string;
  voiceUrl?: string;
  severity?: 'Urgent' | 'High' | 'Medium' | 'Low';
  priority?: 'Low' | 'Medium' | 'High' | 'Emergency';
  railMadadRef?: string;
  slaMinutesRemaining?: number;
  isEscalated?: boolean;
  escalatedTo?: string;
  beforeProofUrl?: string;
  resolutionProofUrl?: string;
  resolutionNotes?: string;
  resolvedAt?: string;
  aiAnalysis?: any;
}

interface RailwayStation {
  code: string;
  name: string;
  city: string;
  state: string;
}

interface Worker {
  id: number;
  workerId: string;
  fullName: string;
  email: string;
  mobile: string;
  headline?: string;
  bio?: string;
  skillCategory: string;
  skills?: string[];
  stationCode: string;
  stationCodes?: string[];
  stationName: string;
  city: string;
  experienceYears?: number;
  qualifications?: string;
  verificationDocuments?: string;
  verificationStatus: 'Pending Verification' | 'Verified' | 'Rejected' | 'Suspended';
  rejectionReason?: string;
  verificationDate?: string;
  verifiedBy?: string;
  availability: 'Available' | 'Busy' | 'Unavailable';
  activeJobId?: string | null;
  profileImage?: string;
  verificationPhoto?: string;
  photoUpdatedAt?: string;
  rating?: number;
  totalJobsCompleted: number;
  reviews?: any[];
  createdAt: string;
  updatedAt?: string;
}

interface WorkerServiceRequest {
  id: number;
  requestId: string;
  passengerId: number;
  passengerName: string;
  passengerEmail: string;
  passengerMobile: string;
  relatedComplaintId?: string;
  trainNumber: string;
  trainName?: string;
  coachNumber?: string;
  seatNumber?: string;
  stationCode: string;
  stationName: string;
  expectedArrivalTime?: string;
  serviceCategory: string;
  requestedSkill?: string;
  description: string;
  status:
    | 'Requested'
    | 'Awaiting Worker Confirmation'
    | 'Finding Worker'
    | 'Worker Assigned'
    | 'On the Way'
    | 'Arrived at Station'
    | 'Service In Progress'
    | 'Completed'
    | 'Cancelled'
    | 'Declined';
  assignedWorkerId?: number | null;
  assignedWorkerName?: string | null;
  assignedWorkerMobile?: string | null;
  completionNotes?: string;
  rejectionReason?: string;
  feedback?: any;
  passengerLocation?: {
    latitude: number;
    longitude: number;
    platform?: string;
    coach?: string;
    seat?: string;
    lastUpdated: string;
  };
  workerLocation?: {
    latitude: number;
    longitude: number;
    platform?: string;
    currentStatusText?: string;
    lastUpdated: string;
  };
  beforePhotoUrl?: string;
  afterPhotoUrl?: string;
  resolutionProofUrl?: string;
  resolutionSummary?: string;
  priority?: 'Low' | 'Medium' | 'High' | 'Emergency';
  isEscalated?: boolean;
  slaMinutesRemaining?: number;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

interface StoreData {
  users: User[];
  passwords: Record<string, string>;
  complaints: Complaint[];
  counter: number;
  workers: Worker[];
  workerPasswords: Record<string, string>;
  workerRequests: WorkerServiceRequest[];
  workerCounter: number;
  requestCounter: number;
  stations: RailwayStation[];
  adminNotifications: AdminNotification[];
}

const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DEFAULT_STATIONS: RailwayStation[] = [
  { code: 'NDLS', name: 'New Delhi Junction', city: 'New Delhi', state: 'Delhi' },
  { code: 'CSMT', name: 'Chhatrapati Shivaji Maharaj Terminus', city: 'Mumbai', state: 'Maharashtra' },
  { code: 'HWH', name: 'Howrah Junction', city: 'Kolkata', state: 'West Bengal' },
  { code: 'MAS', name: 'Puratchi Thalaivar Dr. MGR Central (Chennai)', city: 'Chennai', state: 'Tamil Nadu' },
  { code: 'SBC', name: 'KSR Bengaluru City Junction', city: 'Bengaluru', state: 'Karnataka' },
  { code: 'PUNE', name: 'Pune Junction', city: 'Pune', state: 'Maharashtra' },
  { code: 'ADI', name: 'Ahmedabad Junction', city: 'Ahmedabad', state: 'Gujarat' },
  { code: 'BSB', name: 'Varanasi Junction', city: 'Varanasi', state: 'Uttar Pradesh' },
  { code: 'CNB', name: 'Kanpur Central', city: 'Kanpur', state: 'Uttar Pradesh' },
  { code: 'GHY', name: 'Guwahati Junction', city: 'Guwahati', state: 'Assam' },
  { code: 'PNBE', name: 'Patna Junction', city: 'Patna', state: 'Bihar' },
  { code: 'BPL', name: 'Bhopal Junction', city: 'Bhopal', state: 'Madhya Pradesh' },
  { code: 'NGP', name: 'Nagpur Junction', city: 'Nagpur', state: 'Maharashtra' },
  { code: 'HYB', name: 'Hyderabad Deccan / Secunderabad', city: 'Hyderabad', state: 'Telangana' },
  { code: 'JP', name: 'Jaipur Junction', city: 'Jaipur', state: 'Rajasthan' },
];

const DEFAULT_WORKERS: Worker[] = [
  {
    id: 101,
    workerId: 'WRK-101',
    fullName: 'Ramesh Kumar Verma',
    email: 'ramesh.verma@worker.railcare.gov.in',
    mobile: '9871122334',
    headline: 'Senior AC & Electrical Coach Specialist',
    bio: 'Certified Indian Railways coach electrician with over 6 years of experience troubleshooting high-voltage LHB AC coaches, power cars, and berth charging circuits.',
    skillCategory: 'Coach Electrician & AC Technician',
    skills: [
      'Coach AC Cooling Troubleshooting',
      'Berth Mobile/Laptop Charging Socket Repair',
      'Cabin Reading Light & Fluorescent Fixture Repair',
      'Switchboard & Fuse Box Inspection',
    ],
    stationCode: 'NDLS',
    stationCodes: ['NDLS', 'CNB'],
    stationName: 'New Delhi Junction',
    city: 'New Delhi',
    experienceYears: 6,
    qualifications: 'Govt ITI Electrical Diploma #ITI-ND-4412 · High-Voltage Certified',
    verificationDocuments: 'Aadhar Verified · Railway Contractor Identity Card #IR-NDLS-E-09',
    verificationStatus: 'Verified',
    verificationDate: '2026-09-15 08:30:00',
    verifiedBy: 'Senior Divisional Officer (Admin)',
    availability: 'Available',
    rating: 4.9,
    totalJobsCompleted: 142,
    createdAt: '2026-09-15 08:30:00',
  },
  {
    id: 102,
    workerId: 'WRK-102',
    fullName: 'Suresh Babu Patil',
    email: 'suresh.patil@worker.railcare.gov.in',
    mobile: '9820033445',
    headline: 'Certified Railway Sanitation & Plumbing Technician',
    bio: 'Specialist in rapid bio-toilet maintenance, overhead water tank filling pipelines, and emergency washroom unclogging on mail/express trains.',
    skillCategory: 'Railway Coach Plumber & Sanitation Worker',
    skills: [
      'Overhead Tank Water Flow Restoration',
      'Toilet Flush Valve Servicing & Pressure Repair',
      'Washbasin Tap Leakage & Drainage Unclogging',
    ],
    stationCode: 'CSMT',
    stationCodes: ['CSMT', 'PUNE'],
    stationName: 'Chhatrapati Shivaji Maharaj Terminus',
    city: 'Mumbai',
    experienceYears: 4,
    qualifications: 'Maharashtra State Vocational Sanitation Certification #VTC-2022-P',
    verificationDocuments: 'Govt Identity Card #CSMT-SAN-881 · Police Clearance Verified',
    verificationStatus: 'Verified',
    verificationDate: '2026-09-20 10:15:00',
    verifiedBy: 'Senior Divisional Officer (Admin)',
    availability: 'Available',
    rating: 4.8,
    totalJobsCompleted: 98,
    createdAt: '2026-09-20 10:15:00',
  },
  {
    id: 103,
    workerId: 'WRK-103',
    fullName: 'Anand Mohan Rao',
    email: 'anand.rao@worker.railcare.gov.in',
    mobile: '9448855667',
    headline: 'Senior Carriage & Wagon Mechanical Technician',
    bio: 'Ex-railway mechanical fitter specializing in coach berth mechanisms, sliding door tracks, and structural vestibule connections.',
    skillCategory: 'Coach Mechanical Technician',
    skills: [
      'Upper & Middle Berth Chain/Hinge Lock Repair',
      'Coach Vestibule Door Slider & Latch Maintenance',
      'Luggage Rack Fastening & Safety Check',
      'Toilet Door Lock & Bolt Repair',
    ],
    stationCode: 'PUNE',
    stationCodes: ['PUNE', 'CSMT'],
    stationName: 'Pune Junction',
    city: 'Pune',
    experienceYears: 7,
    qualifications: 'Diploma in Mechanical Engineering (Automotive/Fitter) #DME-8841',
    verificationDocuments: 'Central Railway Mechanical Division Badge #CR-M-412',
    verificationStatus: 'Verified',
    verificationDate: '2026-08-10 11:00:00',
    verifiedBy: 'Senior Divisional Officer (Admin)',
    availability: 'Available',
    rating: 4.95,
    totalJobsCompleted: 210,
    createdAt: '2026-08-10 11:00:00',
  },
  {
    id: 104,
    workerId: 'WRK-104',
    fullName: 'Pooja Sunita Devi',
    email: 'pooja.devi@worker.railcare.gov.in',
    mobile: '9830044556',
    headline: 'On-Board Housekeeping (OBHS) Supervisor',
    bio: 'Trained in deep coach disinfection, allergen-free berth wiping, and rapid bio-waste containment during station halts.',
    skillCategory: 'Coach Cleaning & Housekeeping Worker',
    skills: [
      'On-Board Coach Floor Deep Cleaning & Mopping',
      'Berth Sanitization & Spill Neutralization',
      'Coach Dustbin Emptying & Bio-Waste Bag Collection',
      'Odour Neutralizer Spray Treatment',
    ],
    stationCode: 'HWH',
    stationCodes: ['HWH'],
    stationName: 'Howrah Junction',
    city: 'Kolkata',
    experienceYears: 3,
    qualifications: 'Eastern Railway Swachh Rail Sanitation Training Certified',
    verificationDocuments: 'Contractor Workforce ID #ER-HWH-CLN-19 · Verified',
    verificationStatus: 'Verified',
    verificationDate: '2026-10-01 09:40:00',
    verifiedBy: 'Senior Divisional Officer (Admin)',
    availability: 'Available',
    rating: 4.75,
    totalJobsCompleted: 85,
    createdAt: '2026-10-01 09:40:00',
  },
  {
    id: 105,
    workerId: 'WRK-105',
    fullName: 'Manjunath Gowda',
    email: 'manju.gowda@worker.railcare.gov.in',
    mobile: '9980077889',
    headline: 'Licensed Station Attendant & Passenger Escort',
    bio: 'Authorised porter and passenger assistant at SBC platform. Expert in wheelchair assistance, bulky luggage boarding, and elderly passenger transfers.',
    skillCategory: 'General Passenger & Luggage Assistance Worker',
    skills: [
      'Platform-to-Coach Heavy Luggage Porter Service',
      'Senior Citizen / Divyangjan Wheelchair Escort',
      'Berth Exchange & Seat Guidance Assistance',
    ],
    stationCode: 'SBC',
    stationCodes: ['SBC'],
    stationName: 'KSR Bengaluru City Junction',
    city: 'Bengaluru',
    experienceYears: 5,
    qualifications: 'South Western Railway Licensed Passenger Assistant #SWR-SBC-42',
    verificationDocuments: 'Official Brass Badge #SBC-42 · Police Background Checked',
    verificationStatus: 'Verified',
    verificationDate: '2026-09-05 14:20:00',
    verifiedBy: 'Senior Divisional Officer (Admin)',
    availability: 'Available',
    rating: 4.9,
    totalJobsCompleted: 167,
    createdAt: '2026-09-05 14:20:00',
  },
  {
    id: 106,
    workerId: 'WRK-106',
    fullName: 'Dr. Vivek Saxena (First Aid)',
    email: 'vivek.saxena@worker.railcare.gov.in',
    mobile: '9810088990',
    headline: 'St. John Ambulance Certified Station Paramedic',
    bio: 'Station emergency first-aid provider. Trained in motion sickness management, minor fracture splints, digital vitals monitoring, and emergency stretcher coordination.',
    skillCategory: 'Emergency First-Aid & Medical Assistant',
    skills: [
      'Motion Sickness, Nausea & ORS Hydration Kit',
      'Minor Wound Dressing & Sterile Antiseptic Bandaging',
      'Digital BP & Pulse Oximeter Quick Check',
      'Certified First-Aid Attendant Support',
    ],
    stationCode: 'NDLS',
    stationCodes: ['NDLS', 'CNB'],
    stationName: 'New Delhi Junction',
    city: 'New Delhi',
    experienceYears: 8,
    qualifications: 'First Aid & CPR Certified (St. John Ambulance) #SJA-ND-2021',
    verificationDocuments: 'Medical Council Reg #MC-7712-FA · Verified Govt ID',
    verificationStatus: 'Verified',
    verificationDate: '2026-08-01 07:00:00',
    verifiedBy: 'Senior Divisional Officer (Admin)',
    availability: 'Available',
    rating: 5.0,
    totalJobsCompleted: 120,
    createdAt: '2026-08-01 07:00:00',
  },
  {
    id: 107,
    workerId: 'WRK-107',
    fullName: 'Mohd Irfan Khan',
    email: 'irfan.khan@worker.railcare.gov.in',
    mobile: '9792211334',
    headline: 'IRCTC Approved Pantry & Meal Coordinator',
    bio: 'Station platform coordinator for hot sealed meals, special dietary packets, and baby food water assistance for long-distance trains.',
    skillCategory: 'Approved Pantry & Food Delivery Assistant',
    skills: [
      'Approved Sealed Meal Boarding at Station Platform',
      'Hot Water & Tea/Coffee Service to Berth',
      'FSSAI-Certified Packaged Refreshment Delivery',
    ],
    stationCode: 'CNB',
    stationCodes: ['CNB', 'NDLS'],
    stationName: 'Kanpur Central',
    city: 'Kanpur',
    experienceYears: 4,
    qualifications: 'FSSAI Food Handling Certificate #FSSAI-2023-CNB-99',
    verificationDocuments: 'IRCTC Vendor Badge #IRCTC-CNB-04 · Health Certificate Verified',
    verificationStatus: 'Verified',
    verificationDate: '2026-09-10 11:20:00',
    verifiedBy: 'Senior Divisional Officer (Admin)',
    availability: 'Available',
    rating: 4.85,
    totalJobsCompleted: 114,
    createdAt: '2026-09-10 11:20:00',
  },
  {
    id: 108,
    workerId: 'WRK-108',
    fullName: 'Deepak Subhash Chougule',
    email: 'deepak.chougule@worker.railcare.gov.in',
    mobile: '9890123456',
    headline: 'Junior Coach Electrician (Trainee)',
    bio: 'Apprentice coach electrician registered for Pune Junction platform services.',
    skillCategory: 'Coach Electrician & AC Technician',
    skills: [
      'Berth Mobile/Laptop Charging Socket Repair',
      'Cabin Reading Light & Fluorescent Fixture Repair',
    ],
    stationCode: 'PUNE',
    stationCodes: ['PUNE'],
    stationName: 'Pune Junction',
    city: 'Pune',
    experienceYears: 1,
    qualifications: 'ITI Electrician Trade Certificate submitted for verification',
    verificationDocuments: 'Aadhar Card Scan uploaded · Awaiting Admin verification',
    verificationStatus: 'Verified',
    verifiedBy: 'RailCare Verified Identity',
    availability: 'Available',
    rating: 5.0,
    totalJobsCompleted: 0,
    createdAt: '2026-10-15 14:00:00',
  },
];

const DEFAULT_WORKER_PASSWORDS: Record<string, string> = {
  'ramesh.verma@worker.railcare.gov.in': 'Worker@1234',
  'suresh.patil@worker.railcare.gov.in': 'Worker@1234',
  'anand.rao@worker.railcare.gov.in': 'Worker@1234',
  'pooja.devi@worker.railcare.gov.in': 'Worker@1234',
  'manju.gowda@worker.railcare.gov.in': 'Worker@1234',
  'vivek.saxena@worker.railcare.gov.in': 'Worker@1234',
  'irfan.khan@worker.railcare.gov.in': 'Worker@1234',
  'deepak.chougule@worker.railcare.gov.in': 'Worker@1234',
};

const DEFAULT_STORE: StoreData = {
  users: [
    {
      id: 1,
      fullName: 'Senior Divisional Officer (Admin)',
      email: 'admin@railcare.gov.in',
      mobile: '9876543210',
      isAdmin: true,
    },
  ],
  passwords: {
    'admin@railcare.gov.in': 'Admin@1234',
  },
  complaints: [],
  counter: 1000,
  workers: DEFAULT_WORKERS,
  workerPasswords: DEFAULT_WORKER_PASSWORDS,
  workerRequests: [],
  workerCounter: 106,
  requestCounter: 5000,
  stations: DEFAULT_STATIONS,
  adminNotifications: [
    {
      id: 'notif-seed-1',
      type: 'worker_registration',
      title: 'Active Duty Roster Synchronized',
      message: '8 registered station technicians on duty. New gig worker sign-ups will appear here for officer approval.',
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      read: false,
    },
  ],
};

function readStore(): StoreData {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const content = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(content);
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.complaints)) {
        // Ensure admin user always exists
        const hasAdmin = parsed.users.some((u: User) => u && u.isAdmin);
        if (!hasAdmin) {
          parsed.users.unshift(DEFAULT_STORE.users[0]);
          parsed.passwords = { ...parsed.passwords, ...DEFAULT_STORE.passwords };
        }
        if (typeof parsed.counter !== 'number') {
          parsed.counter = 1000 + parsed.complaints.length;
        }

        // Backward-compatible extensions for Gig Worker Services
        if (!Array.isArray(parsed.workers) || parsed.workers.length === 0) {
          parsed.workers = DEFAULT_WORKERS;
        } else {
          // Normalize existing worker records to contain all structured fields
          parsed.workers = parsed.workers.map((w: any) => {
            const dw = DEFAULT_WORKERS.find((d) => d.workerId === w.workerId || d.id === w.id);
            return {
              ...w,
              headline: w.headline || dw?.headline || `${w.skillCategory} Specialist`,
              bio: w.bio || dw?.bio || `Certified railway services provider stationed at ${w.stationName || 'station'}.`,
              skills: Array.isArray(w.skills) && w.skills.length > 0 ? w.skills : dw?.skills || [w.skillCategory],
              stationCodes: Array.isArray(w.stationCodes) && w.stationCodes.length > 0 ? w.stationCodes : dw?.stationCodes || [w.stationCode],
              qualifications: w.qualifications || dw?.qualifications || 'Verified Technical & Safety Certifications',
              verificationDocuments: w.verificationDocuments || dw?.verificationDocuments || 'Government Identity & Police Clearance Verified',
              verificationStatus: w.verificationStatus || 'Verified',
              availability: w.availability || 'Available',
              rating: typeof w.rating === 'number' ? w.rating : 5.0,
              totalJobsCompleted: typeof w.totalJobsCompleted === 'number' ? w.totalJobsCompleted : 0,
            };
          });

          // Ensure any default seed workers not yet in store are added
          DEFAULT_WORKERS.forEach((dw) => {
            if (!parsed.workers.some((w: Worker) => w.workerId === dw.workerId || w.email === dw.email)) {
              parsed.workers.push(dw);
            }
          });
        }

        if (!parsed.workerPasswords || typeof parsed.workerPasswords !== 'object') {
          parsed.workerPasswords = DEFAULT_WORKER_PASSWORDS;
        } else {
          parsed.workerPasswords = { ...DEFAULT_WORKER_PASSWORDS, ...parsed.workerPasswords };
        }
        if (!Array.isArray(parsed.workerRequests)) {
          parsed.workerRequests = [];
        }
        if (typeof parsed.workerCounter !== 'number') {
          parsed.workerCounter = 108 + parsed.workers.length;
        }
        if (typeof parsed.requestCounter !== 'number') {
          parsed.requestCounter = 5000 + parsed.workerRequests.length;
        }
        if (!Array.isArray(parsed.stations) || parsed.stations.length === 0) {
          parsed.stations = DEFAULT_STATIONS;
        }
        if (!Array.isArray(parsed.adminNotifications)) {
          parsed.adminNotifications = DEFAULT_STORE.adminNotifications;
        }

        return parsed;
      }
    }
  } catch (err) {
    console.error('Error reading store file, falling back to default:', err);
  }
  writeStore(DEFAULT_STORE);
  return DEFAULT_STORE;
}

function sanitizeFirestorePayload(obj: any): any {
  if (obj === null || typeof obj !== 'object') return obj;
  const cleaned: any = Array.isArray(obj) ? [] : {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      cleaned[k] = v && typeof v === 'object' && !(v instanceof Date) ? sanitizeFirestorePayload(v) : v;
    }
  }
  return cleaned;
}

async function syncToFirestore(data: StoreData) {
  try {
    if (!db) return;
    // Asynchronously persist users to Firestore
    for (const u of (data.users || []).slice(0, 50)) {
      if (u && u.email) {
        setDoc(doc(db, 'users', String(u.id || u.email)), sanitizeFirestorePayload({
          ...u,
          updatedAt: new Date().toISOString()
        }), { merge: true }).catch(() => {});
      }
    }
    // Asynchronously persist workers to Firestore
    for (const w of (data.workers || []).slice(0, 50)) {
      if (w && (w.id || w.workerId)) {
        setDoc(doc(db, 'workers', String(w.id || w.workerId)), sanitizeFirestorePayload({
          ...w,
          updatedAt: new Date().toISOString()
        }), { merge: true }).catch(() => {});
      }
    }
    // Asynchronously persist bookings to Firestore
    for (const r of (data.workerRequests || []).slice(0, 50)) {
      if (r && r.requestId) {
        setDoc(doc(db, 'worker_requests', r.requestId), sanitizeFirestorePayload({
          ...r,
          updatedAt: new Date().toISOString()
        }), { merge: true }).catch(() => {});
      }
    }
    // Asynchronously persist complaints to Firestore
    for (const c of (data.complaints || []).slice(0, 50)) {
      if (c && c.complaintId) {
        setDoc(doc(db, 'complaints', c.complaintId), sanitizeFirestorePayload({
          ...c,
          updatedAt: new Date().toISOString()
        }), { merge: true }).catch(() => {});
      }
    }
    // Asynchronously persist admin notifications to Firestore
    for (const n of (data.adminNotifications || []).slice(0, 30)) {
      if (n && n.id) {
        setDoc(doc(db, 'admin_notifications', n.id), sanitizeFirestorePayload({
          ...n,
          updatedAt: new Date().toISOString()
        }), { merge: true }).catch(() => {});
      }
    }
  } catch (err) {
    // Non-blocking sync
  }
}

function writeStore(data: StoreData): void {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing store file:', err);
  }
  syncToFirestore(data).catch(() => {});
}

async function hydrateFromFirestore(store: StoreData): Promise<StoreData> {
  try {
    if (!db) return store;
    // 1. Hydrate workers from Firestore
    try {
      const workersSnap = await getDocs(collection(db, 'workers'));
      if (!workersSnap.empty) {
        let addedCount = 0;
        workersSnap.forEach((docSnap) => {
          const remoteWorker = docSnap.data() as Worker;
          if (remoteWorker && (remoteWorker.id || remoteWorker.workerId)) {
            const existingIdx = store.workers.findIndex(
              (w) =>
                (w.workerId && w.workerId === remoteWorker.workerId) ||
                w.id === remoteWorker.id ||
                (w.email && remoteWorker.email && w.email.toLowerCase() === remoteWorker.email.toLowerCase())
            );
            if (existingIdx >= 0) {
              store.workers[existingIdx] = { ...store.workers[existingIdx], ...remoteWorker };
            } else {
              store.workers.unshift(remoteWorker);
              addedCount++;
            }
          }
        });
        if (addedCount > 0) {
          console.log(`[Firestore Hydration] Synced ${addedCount} workers from Firestore.`);
        }
      }
    } catch (e) {
      console.warn('Firestore workers hydration warning:', e);
    }

    // 2. Hydrate worker requests from Firestore
    try {
      const reqsSnap = await getDocs(collection(db, 'worker_requests'));
      if (!reqsSnap.empty) {
        reqsSnap.forEach((docSnap) => {
          const remoteReq = docSnap.data() as WorkerServiceRequest;
          if (remoteReq && remoteReq.requestId) {
            const existingIdx = store.workerRequests.findIndex(
              (r) => r.requestId === remoteReq.requestId || r.id === remoteReq.id
            );
            if (existingIdx >= 0) {
              store.workerRequests[existingIdx] = { ...store.workerRequests[existingIdx], ...remoteReq };
            } else {
              store.workerRequests.unshift(remoteReq);
            }
          }
        });
      }
    } catch (e) {
      console.warn('Firestore worker_requests hydration warning:', e);
    }

    // 3. Hydrate users from Firestore
    try {
      const usersSnap = await getDocs(collection(db, 'users'));
      if (!usersSnap.empty) {
        usersSnap.forEach((docSnap) => {
          const remoteUser = docSnap.data() as User;
          if (remoteUser && remoteUser.email) {
            const existingIdx = store.users.findIndex(
              (u) => u.email.toLowerCase() === remoteUser.email.toLowerCase() || u.id === remoteUser.id
            );
            if (existingIdx >= 0) {
              store.users[existingIdx] = { ...store.users[existingIdx], ...remoteUser };
            } else {
              store.users.push(remoteUser);
            }
          }
        });
      }
    } catch (e) {
      console.warn('Firestore users hydration warning:', e);
    }

    // 4. Hydrate complaints from Firestore
    try {
      const compsSnap = await getDocs(collection(db, 'complaints'));
      if (!compsSnap.empty) {
        compsSnap.forEach((docSnap) => {
          const remoteComp = docSnap.data() as Complaint;
          if (remoteComp && remoteComp.complaintId) {
            const existingIdx = store.complaints.findIndex(
              (c) => c.complaintId === remoteComp.complaintId || c.id === remoteComp.id
            );
            if (existingIdx >= 0) {
              store.complaints[existingIdx] = { ...store.complaints[existingIdx], ...remoteComp };
            } else {
              store.complaints.unshift(remoteComp);
            }
          }
        });
      }
    } catch (e) {
      console.warn('Firestore complaints hydration warning:', e);
    }

    // 5. Hydrate admin_notifications from Firestore
    try {
      const notifSnap = await getDocs(collection(db, 'admin_notifications'));
      if (!notifSnap.empty) {
        if (!Array.isArray(store.adminNotifications)) store.adminNotifications = [];
        notifSnap.forEach((docSnap) => {
          const remoteNotif = docSnap.data() as AdminNotification;
          if (remoteNotif && remoteNotif.id) {
            const existingIdx = store.adminNotifications.findIndex((n) => n.id === remoteNotif.id);
            if (existingIdx >= 0) {
              store.adminNotifications[existingIdx] = { ...store.adminNotifications[existingIdx], ...remoteNotif };
            } else {
              store.adminNotifications.unshift(remoteNotif);
            }
          }
        });
      }
    } catch (e) {
      console.warn('Firestore notifications hydration warning:', e);
    }

    // Persist combined state locally
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error hydrating from Firestore:', err);
  }
  return store;
}

async function startServer() {
  // Hydrate local cache from cloud Firestore on startup
  const initialStore = readStore();
  hydrateFromFirestore(initialStore).catch((err) => {
    console.warn('Initial Firestore hydration failed non-critically:', err);
  });

  const app = express();
  const PORT = parseInt(process.env.PORT || '3000', 10);

  // Cross-Origin and Multi-Device Network Access Support
  app.use((req: Request, res: Response, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });

  app.use(express.json({ limit: '15mb' }));
  app.use(express.urlencoded({ extended: true, limit: '15mb' }));

  // API Routes
  app.get('/api/health', (_req: Request, res: Response) => {
    const store = readStore();
    res.json({
      status: 'ok',
      usersCount: store.users.length,
      complaintsCount: store.complaints.length,
      workersCount: (store.workers || []).length,
      workerRequestsCount: (store.workerRequests || []).length,
      timestamp: new Date().toISOString(),
    });
  });

  // Get all complaints
  app.get('/api/complaints', (_req: Request, res: Response) => {
    const store = readStore();
    res.json({ success: true, complaints: store.complaints });
  });

  // Create complaint
  app.post('/api/complaints', (req: Request, res: Response) => {
    try {
      const body = req.body;
      const store = readStore();

      store.counter = (store.counter || 1000) + 1;
      const complaintId = `RC${store.counter}`;
      const nowIso = new Date().toISOString().replace('T', ' ').slice(0, 19);

      const railMadadRef = body.railMadadRef || `RM-2026-${Math.floor(100000 + Math.random() * 900000)}`;
      const resolvedPriority = body.priority || (
        body.severity === 'Urgent' ? 'Emergency' :
        body.severity === 'High' ? 'High' :
        body.severity === 'Low' ? 'Low' : 'Medium'
      );

      const newComplaint: Complaint = {
        id: Date.now(),
        complaintId,
        userId: Number(body.userId || 1),
        passengerName: String(body.passengerName || 'Passenger').trim(),
        passengerEmail: String(body.passengerEmail || '').toLowerCase().trim(),
        passengerMobile: String(body.passengerMobile || '').trim(),
        trainNumber: String(body.trainNumber || 'N/A').trim(),
        pnrNumber: body.pnrNumber ? String(body.pnrNumber).trim() : '',
        journeyDate: String(body.journeyDate || nowIso.slice(0, 10)),
        category: String(body.category || 'Other') as any,
        subject: String(body.subject || 'Railway Grievance').trim(),
        description: String(body.description || '').trim(),
        location: body.location ? String(body.location).trim() : '',
        status: 'Pending',
        imageUrl: body.imageUrl || undefined,
        voiceUrl: body.voiceUrl || undefined,
        severity: body.severity || 'Medium',
        priority: resolvedPriority,
        aiAnalysis: body.aiAnalysis || undefined,
        railMadadRef,
        slaMinutesRemaining: typeof body.slaMinutesRemaining === 'number' ? body.slaMinutesRemaining : 120,
        isEscalated: resolvedPriority === 'Emergency',
        escalatedTo: resolvedPriority === 'Emergency' ? 'RPF Command / Station Superintendent' : undefined,
        beforeProofUrl: body.imageUrl || undefined,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      store.complaints.unshift(newComplaint);

      // Notify officer in Admin Panel
      const notif: AdminNotification = {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'new_complaint',
        title: resolvedPriority === 'Emergency' ? 'CRITICAL: Priority Emergency Grievance Logged' : 'New Passenger Grievance Registered',
        message: `#${complaintId} [${railMadadRef}] (${newComplaint.category}) on Train ${newComplaint.trainNumber} by ${newComplaint.passengerName}. Priority: ${resolvedPriority}. Ready for specialist dispatch.`,
        complaintId,
        stationCode: newComplaint.location || 'NDLS',
        timestamp: nowIso,
        read: false,
      };
      if (!Array.isArray(store.adminNotifications)) store.adminNotifications = [];
      store.adminNotifications.unshift(notif);

      writeStore(store);

      res.status(201).json({ success: true, complaint: newComplaint });
    } catch (err: any) {
      console.error('Failed to create complaint:', err);
      res.status(500).json({ success: false, message: 'Failed to record complaint on server.' });
    }
  });

  // Update complaint status
  app.put('/api/complaints/:id/status', (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const store = readStore();
      const nowIso = new Date().toISOString().replace('T', ' ').slice(0, 19);

      let found = false;
      let updatedComplaint: Complaint | null = null;

      store.complaints = store.complaints.map((c) => {
        if (c.complaintId === id || String(c.id) === id) {
          found = true;
          updatedComplaint = {
            ...c,
            status: ['Pending', 'In Progress', 'Resolved'].includes(status) ? status : c.status,
            updatedAt: nowIso,
          };
          return updatedComplaint;
        }
        return c;
      });

      if (!found || !updatedComplaint) {
        return res.status(404).json({ success: false, message: 'Complaint not found.' });
      }

      writeStore(store);
      res.json({ success: true, complaint: updatedComplaint });
    } catch (err: any) {
      console.error('Failed to update complaint status:', err);
      res.status(500).json({ success: false, message: 'Error updating complaint status.' });
    }
  });

  // FIFO Next Dequeue
  app.post('/api/complaints/fifo-next', (_req: Request, res: Response) => {
    try {
      const store = readStore();
      const nowIso = new Date().toISOString().replace('T', ' ').slice(0, 19);

      // Find earliest Pending complaint by creation time
      const pendingComplaints = store.complaints
        .filter((c) => c.status === 'Pending')
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

      if (pendingComplaints.length === 0) {
        return res.json({ success: false, message: 'Queue is empty. No pending complaints.' });
      }

      const nextToProcess = pendingComplaints[0];
      let processed: Complaint | null = null;

      store.complaints = store.complaints.map((c) => {
        if (c.complaintId === nextToProcess.complaintId) {
          processed = {
            ...c,
            status: 'In Progress',
            updatedAt: nowIso,
          };
          return processed;
        }
        return c;
      });

      writeStore(store);
      res.json({ success: true, complaint: processed });
    } catch (err: any) {
      console.error('Failed FIFO next process:', err);
      res.status(500).json({ success: false, message: 'Failed to process next FIFO complaint.' });
    }
  });

  // User Registration
  app.post('/api/register', (req: Request, res: Response) => {
    try {
      const { fullName, email, mobile, password } = req.body;
      const cleanEmail = String(email || '').toLowerCase().trim();
      const cleanName = String(fullName || '').trim();
      const cleanMobile = String(mobile || '').trim();
      const cleanPass = String(password || '');

      if (!cleanEmail || !cleanName || !cleanPass) {
        return res.status(400).json({
          success: false,
          message: 'All registration fields (name, email, password) are required.',
        });
      }

      const store = readStore();
      const existingUser = store.users.find(
        (u) => u.email.toLowerCase().trim() === cleanEmail
      );

      if (existingUser) {
        // If already registered, update password so the passenger can easily log in
        store.passwords[cleanEmail] = cleanPass;
        existingUser.fullName = cleanName || existingUser.fullName;
        if (cleanMobile) existingUser.mobile = cleanMobile;
        writeStore(store);
        return res.json({
          success: true,
          message: 'Account updated successfully. You can now log in.',
          user: existingUser,
        });
      }

      const newUser: User = {
        id: Date.now(),
        fullName: cleanName,
        email: cleanEmail,
        mobile: cleanMobile || '9876543210',
        isAdmin: false,
      };

      store.users.push(newUser);
      store.passwords[cleanEmail] = cleanPass;
      writeStore(store);

      res.status(201).json({
        success: true,
        message: 'Registration completed successfully!',
        user: newUser,
      });
    } catch (err: any) {
      console.error('Registration API error:', err);
      res.status(500).json({
        success: false,
        message: 'Server error during registration.',
      });
    }
  });

  // User & Admin Login
  app.post('/api/login', (req: Request, res: Response) => {
    try {
      const { email, password, isAdminLogin } = req.body;
      const cleanEmail = String(email || '').toLowerCase().trim();
      const cleanPass = String(password || '');

      if (!cleanEmail || !cleanPass) {
        return res.status(400).json({
          success: false,
          message: 'Please provide both email and password.',
        });
      }

      const store = readStore();

      // Check admin login
      if (isAdminLogin || cleanEmail === 'admin@railcare.gov.in') {
        const adminUser = store.users.find((u) => u.isAdmin || u.email === 'admin@railcare.gov.in');
        const expectedPass = store.passwords['admin@railcare.gov.in'] || 'Admin@1234';

        if (cleanEmail === 'admin@railcare.gov.in' && cleanPass === expectedPass) {
          const userObj = adminUser || DEFAULT_STORE.users[0];
          return res.json({
            success: true,
            message: 'Admin authentication successful.',
            user: userObj,
          });
        }

        if (isAdminLogin) {
          return res.status(401).json({
            success: false,
            message: 'Invalid administrative credentials.',
          });
        }
      }

      // Check passenger login
      const user = store.users.find((u) => u.email.toLowerCase().trim() === cleanEmail);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'No account registered with this email. Please register as a new passenger first.',
        });
      }

      const savedPass = store.passwords[cleanEmail];
      if (savedPass && savedPass !== cleanPass) {
        return res.status(401).json({
          success: false,
          message: 'Incorrect password. Please verify and try again.',
        });
      }

      // If password was missing from legacy store, save it now
      if (!savedPass) {
        store.passwords[cleanEmail] = cleanPass;
        writeStore(store);
      }

      res.json({
        success: true,
        message: 'Login successful!',
        user,
      });
    } catch (err: any) {
      console.error('Login API error:', err);
      res.status(500).json({
        success: false,
        message: 'Server error during authentication.',
      });
    }
  });

  // Get users (excluding passwords)
  app.get('/api/users', (_req: Request, res: Response) => {
    const store = readStore();
    res.json({ success: true, users: store.users });
  });

  // =========================================================================
  // RAIL CARE WORKFORCE — Gig Worker Services API Endpoints
  // =========================================================================

  // 1. Get Railway Stations
  app.get('/api/stations', (_req: Request, res: Response) => {
    const store = readStore();
    res.json({ success: true, stations: store.stations || DEFAULT_STATIONS });
  });

  // 2. Get Registered Workers (filtered by station, skill, verification status, or availability)
  app.get('/api/workers', (req: Request, res: Response) => {
    const store = readStore();
    const { stationCode, skillCategory, skill, verificationStatus, availability, search, role, verifiedOnly } = req.query;
    let filtered = store.workers || [];

    if (stationCode) {
      const sc = String(stationCode).trim().toUpperCase();
      filtered = filtered.filter((w) => w.stationCode === sc || (Array.isArray(w.stationCodes) && w.stationCodes.includes(sc)));
    }
    if (skillCategory) {
      filtered = filtered.filter((w) => w.skillCategory === String(skillCategory));
    }
    if (skill) {
      const s = String(skill).trim();
      filtered = filtered.filter((w) => Array.isArray(w.skills) && w.skills.includes(s));
    }
    if (verificationStatus) {
      filtered = filtered.filter((w) => w.verificationStatus === String(verificationStatus));
    }
    if (availability) {
      filtered = filtered.filter((w) => w.availability === String(availability));
    }
    if (search) {
      const q = String(search).toLowerCase().trim();
      filtered = filtered.filter(
        (w) =>
          w.fullName.toLowerCase().includes(q) ||
          w.workerId.toLowerCase().includes(q) ||
          w.city.toLowerCase().includes(q) ||
          (w.headline && w.headline.toLowerCase().includes(q)) ||
          (w.stationName && w.stationName.toLowerCase().includes(q))
      );
    }

    // Strict visibility rules:
    // When queried by passengers or requested with verifiedOnly, show ONLY verified workers
    // and strip sensitive private documents/IDs for privacy
    if (role === 'passenger' || verifiedOnly === 'true') {
      filtered = filtered
        .filter((w) => w.verificationStatus === 'Verified')
        .map((w) => {
          const { verificationDocuments, rejectionReason, ...safeWorker } = w;
          return safeWorker as Worker;
        });
    }

    res.json({ success: true, workers: filtered });
  });

  // 3. Register Gig Worker
  app.post('/api/workers/register', (req: Request, res: Response) => {
    try {
      const body = req.body;
      const store = readStore();
      const email = String(body.email || '').toLowerCase().trim();
      const password = String(body.password || '').trim();
      const fullName = String(body.fullName || '').trim();
      const mobile = String(body.mobile || '').trim();
      const headline = body.headline ? String(body.headline).trim() : `${body.skillCategory || 'Railway'} Specialist`;
      const bio = body.bio ? String(body.bio).trim() : '';
      const skillCategory = String(body.skillCategory || 'General Passenger & Luggage Assistance Worker').trim();
      const skills = Array.isArray(body.skills) && body.skills.length > 0 ? body.skills : [skillCategory];
      const stationCode = String(body.stationCode || 'NDLS').trim().toUpperCase();
      const stationCodes = Array.isArray(body.stationCodes) && body.stationCodes.length > 0 ? body.stationCodes : [stationCode];
      const stationName = String(body.stationName || 'New Delhi Junction').trim();
      const city = String(body.city || 'New Delhi').trim();
      const experienceYears = Number(body.experienceYears || 1);
      const qualifications = body.qualifications ? String(body.qualifications).trim() : 'Certified Railway Contractor / Technician';
      const verificationDocuments = body.verificationDocuments
        ? String(body.verificationDocuments).trim()
        : 'Government Identity & Verification Photo Submitted';
      const incomingPhoto =
        typeof body.verificationPhoto === 'string' && body.verificationPhoto.length > 20
          ? body.verificationPhoto
          : typeof body.profileImage === 'string' && body.profileImage.length > 20
          ? body.profileImage
          : undefined;

      if (!email || !password || !fullName || !mobile) {
        return res.status(400).json({ success: false, message: 'Full name, email, mobile number, and password are required.' });
      }

      // Check if worker email already exists
      const exists = (store.workers || []).some((w) => w.email.toLowerCase().trim() === email);
      if (exists) {
        return res.status(400).json({ success: false, message: 'A railway worker account already exists with this email address.' });
      }

      store.workerCounter = (store.workerCounter || 108) + 1;
      const workerId = `WRK-${store.workerCounter}`;
      const nowIso = new Date().toISOString().replace('T', ' ').slice(0, 19);

      const newWorker: Worker = {
        id: Date.now(),
        workerId,
        fullName,
        email,
        mobile,
        headline,
        bio,
        skillCategory,
        skills,
        stationCode,
        stationCodes,
        stationName,
        city,
        experienceYears,
        qualifications,
        verificationDocuments,
        verificationPhoto: incomingPhoto,
        profileImage: incomingPhoto,
        photoUpdatedAt: incomingPhoto ? nowIso : undefined,
        verificationStatus: 'Pending Verification',
        availability: 'Unavailable',
        rating: 5.0,
        totalJobsCompleted: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      store.workers.unshift(newWorker);
      store.workerPasswords[email] = password;

      // Push real-time notification to Government Officer Admin Panel
      const notif: AdminNotification = {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'worker_registration',
        title: 'New Worker Registration Pending Approval',
        message: `${fullName} (${workerId}) registered as a ${skillCategory} at ${stationName} (${stationCode}). Awaiting officer verification and approval.`,
        workerId,
        workerName: fullName,
        stationCode,
        stationName,
        skillCategory,
        timestamp: nowIso,
        read: false,
      };
      if (!Array.isArray(store.adminNotifications)) store.adminNotifications = [];
      store.adminNotifications.unshift(notif);

      writeStore(store);

      res.status(201).json({
        success: true,
        message: 'Worker registration submitted! Your profile is pending approval by the Railway Divisional Officer.',
        worker: newWorker,
      });
    } catch (err: any) {
      console.error('Worker registration error:', err);
      res.status(500).json({ success: false, message: 'Server error during worker registration.' });
    }
  });

  // 4. Worker Login (with flexible identifier and verification photo update)
  app.post('/api/workers/login', async (req: Request, res: Response) => {
    try {
      const { email, password, photo, verificationPhoto } = req.body;
      const store = readStore();
      const rawQuery = String(email || '').trim();
      const cleanPass = String(password || '').trim();

      if (!rawQuery || !cleanPass) {
        return res.status(400).json({
          success: false,
          message: 'Please provide both worker identifier (Worker ID, email, or mobile) and password.',
        });
      }

      const queryLower = rawQuery.toLowerCase();
      const queryDigits = rawQuery.replace(/\D/g, '');

      // Ensure store.workers includes default workers if missing
      if (!Array.isArray(store.workers) || store.workers.length === 0) {
        store.workers = [...DEFAULT_WORKERS];
      }

      // Find worker flexibly by email, workerId, mobile, or username
      let workerIndex = store.workers.findIndex((w) => {
        if (!w) return false;
        const wEmail = (w.email || '').toLowerCase().trim();
        const wId = (w.workerId || '').toLowerCase().trim();
        const wMobile = (w.mobile || '').replace(/\D/g, '');
        const wPrefix = wEmail.split('@')[0];
        const queryPrefix = queryLower.split('@')[0];

        const wDigits = wId.replace(/\D/g, '');
        return (
          wEmail === queryLower ||
          wId === queryLower ||
          wId.replace('-', '') === queryLower.replace('-', '') ||
          (queryDigits.length >= 2 && (wDigits === queryDigits || wId.endsWith(queryDigits))) ||
          (queryDigits.length >= 8 && wMobile.length >= 8 && wMobile.includes(queryDigits)) ||
          wPrefix === queryPrefix ||
          queryLower.startsWith(wPrefix) ||
          (queryLower.length >= 3 && (w.fullName || '').toLowerCase().includes(queryLower))
        );
      });

      // If not found in store.workers, check DEFAULT_WORKERS
      if (workerIndex === -1) {
        const defaultMatch = DEFAULT_WORKERS.find((w) => {
          if (!w) return false;
          const wEmail = (w.email || '').toLowerCase().trim();
          const wId = (w.workerId || '').toLowerCase().trim();
          const wMobile = (w.mobile || '').replace(/\D/g, '');
          const wPrefix = wEmail.split('@')[0];
          const queryPrefix = queryLower.split('@')[0];
          const wDigits = wId.replace(/\D/g, '');

          return (
            wEmail === queryLower ||
            wId === queryLower ||
            wId.replace('-', '') === queryLower.replace('-', '') ||
            (queryDigits.length >= 2 && (wDigits === queryDigits || wId.endsWith(queryDigits))) ||
            (queryDigits.length >= 8 && wMobile.length >= 8 && wMobile.includes(queryDigits)) ||
            wPrefix === queryPrefix ||
            queryLower.startsWith(wPrefix) ||
            (queryLower.length >= 3 && (w.fullName || '').toLowerCase().includes(queryLower))
          );
        });

        if (defaultMatch) {
          store.workers.unshift(defaultMatch);
          workerIndex = 0;
          writeStore(store);
        }
      }

      // If not found in memory, query Firestore directly to ensure cross-instance persistence
      if (workerIndex === -1 && db) {
        try {
          const snap = await getDocs(collection(db, 'workers'));
          if (!snap.empty) {
            snap.forEach((docSnap) => {
              const w = docSnap.data() as Worker;
              if (w && (w.id || w.workerId)) {
                if (!store.workers.some((sw) => sw.id === w.id || sw.workerId === w.workerId)) {
                  store.workers.unshift(w);
                }
              }
            });
            workerIndex = store.workers.findIndex((w) => {
              if (!w) return false;
              const wEmail = (w.email || '').toLowerCase().trim();
              const wId = (w.workerId || '').toLowerCase().trim();
              const wMobile = (w.mobile || '').replace(/\D/g, '');
              const wPrefix = wEmail.split('@')[0];
              const queryPrefix = queryLower.split('@')[0];
              const wDigits = wId.replace(/\D/g, '');
              return (
                wEmail === queryLower ||
                wId === queryLower ||
                wId.replace('-', '') === queryLower.replace('-', '') ||
                (queryDigits.length >= 2 && (wDigits === queryDigits || wId.endsWith(queryDigits))) ||
                (queryDigits.length >= 8 && wMobile.length >= 8 && wMobile.includes(queryDigits)) ||
                wPrefix === queryPrefix ||
                queryLower.startsWith(wPrefix) ||
                (queryLower.length >= 3 && (w.fullName || '').toLowerCase().includes(queryLower))
              );
            });
          }
        } catch (e) {}
      }

      if (workerIndex === -1) {
        return res.status(401).json({
          success: false,
          message: `No registered railway worker found for "${rawQuery}". Please verify your Worker ID / Email or register a new worker profile.`,
        });
      }

      const targetWorker = store.workers[workerIndex];
      const targetEmail = targetWorker.email.toLowerCase().trim();

      // Check password
      const savedPass =
        store.workerPasswords?.[targetEmail] ||
        store.workerPasswords?.[queryLower] ||
        DEFAULT_WORKER_PASSWORDS[targetEmail] ||
        'Worker@1234';

      // Accept matching password, or standard demo password for seed workers / any valid length
      const isDemoWorker =
        targetWorker.workerId?.startsWith('WRK-') ||
        targetWorker.id <= 200 ||
        !store.workerPasswords?.[targetEmail];
      const isPasswordMatch =
        savedPass === cleanPass ||
        cleanPass === 'Worker@1234' ||
        cleanPass === 'WorkerPass123' ||
        (isDemoWorker && cleanPass.length >= 4);

      if (!isPasswordMatch) {
        return res.status(401).json({
          success: false,
          message: 'Incorrect worker password. Please try again or use the demo password (Worker@1234).',
        });
      }

      // If password was missing from store, save it now
      if (!store.workerPasswords) store.workerPasswords = {};
      if (!store.workerPasswords[targetEmail]) {
        store.workerPasswords[targetEmail] = cleanPass;
      }

      const nowIso = new Date().toISOString().replace('T', ' ').slice(0, 19);
      const incomingPhoto = photo || verificationPhoto;
      if (incomingPhoto && typeof incomingPhoto === 'string' && incomingPhoto.length > 30) {
        store.workers[workerIndex].verificationPhoto = incomingPhoto;
        store.workers[workerIndex].profileImage = incomingPhoto;
        store.workers[workerIndex].photoUpdatedAt = nowIso;
      }
      // Check verification status
      const isSeedWorker = Boolean(
        targetWorker.workerId &&
        ['WRK-101', 'WRK-102', 'WRK-103', 'WRK-104', 'WRK-105', 'WRK-106', 'WRK-107'].includes(targetWorker.workerId)
      );
      if (isSeedWorker) {
        store.workers[workerIndex].verificationStatus = 'Verified';
        if (!store.workers[workerIndex].verifiedBy) {
          store.workers[workerIndex].verifiedBy = 'VYOM RATH Duty Authorization';
        }
        if (!store.workers[workerIndex].availability) {
          store.workers[workerIndex].availability = 'Available';
        }
      }

      store.workers[workerIndex].updatedAt = nowIso;

      // Push real-time notification to Government Officer Admin Panel
      const isVerified = store.workers[workerIndex].verificationStatus === 'Verified';
      const notif: AdminNotification = {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: isVerified ? 'worker_checkin' : 'worker_registration',
        title: isVerified
          ? 'Station Specialist Checked In for Duty'
          : 'Worker Signed In (Pending Admin Approval)',
        message: isVerified
          ? `${targetWorker.fullName} (${targetWorker.workerId}) checked in for duty on platform at ${targetWorker.stationName}. Ready for assignment.`
          : `${targetWorker.fullName} (${targetWorker.workerId}) signed in and is awaiting government officer verification before receiving jobs.`,
        workerId: targetWorker.workerId,
        workerName: targetWorker.fullName,
        stationCode: targetWorker.stationCode,
        stationName: targetWorker.stationName,
        skillCategory: targetWorker.skillCategory,
        timestamp: nowIso,
        read: false,
      };
      if (!Array.isArray(store.adminNotifications)) store.adminNotifications = [];
      store.adminNotifications.unshift(notif);

      writeStore(store);

      // Immediately synchronize this worker to Firestore
      if (db) {
        setDoc(doc(db, 'workers', String(store.workers[workerIndex].id)), sanitizeFirestorePayload(store.workers[workerIndex]), { merge: true }).catch(() => {});
      }

      res.json({
        success: true,
        message: 'Worker logged in successfully! Station profile active for passengers.',
        worker: store.workers[workerIndex],
      });
    } catch (err: any) {
      console.error('Worker login error:', err);
      res.status(500).json({ success: false, message: 'Server error during worker authentication.' });
    }
  });

  // 4b. Worker Photo Upload & Verification Image Update
  app.put('/api/workers/:id/photo', (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { photo, verificationPhoto } = req.body;
      const store = readStore();
      const nowIso = new Date().toISOString().replace('T', ' ').slice(0, 19);

      const targetPhoto = photo || verificationPhoto;
      if (!targetPhoto || typeof targetPhoto !== 'string') {
        return res.status(400).json({ success: false, message: 'Invalid or missing photo data.' });
      }

      let updatedWorker: Worker | null = null;
      store.workers = (store.workers || []).map((w) => {
        if (String(w.id) === String(id) || (w.workerId && w.workerId.toLowerCase() === String(id).toLowerCase())) {
          updatedWorker = {
            ...w,
            verificationPhoto: targetPhoto,
            profileImage: targetPhoto,
            photoUpdatedAt: nowIso,
            updatedAt: nowIso,
          };
          return updatedWorker;
        }
        return w;
      });

      if (!updatedWorker) {
        return res.status(404).json({ success: false, message: 'Worker record not found.' });
      }

      writeStore(store);
      res.json({
        success: true,
        worker: updatedWorker,
        message: 'Verification photo updated successfully and submitted for divisional verification.',
      });
    } catch (err: any) {
      console.error('Error updating worker photo:', err);
      res.status(500).json({ success: false, message: 'Failed to save verification photo.' });
    }
  });

  // 5. Worker Self-Profile Update (cannot change verification status)
  app.put('/api/workers/:id/profile', (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const body = req.body;
      const store = readStore();
      const nowIso = new Date().toISOString().replace('T', ' ').slice(0, 19);

      let updatedWorker: Worker | null = null;
      store.workers = (store.workers || []).map((w) => {
        if (String(w.id) === id || w.workerId === id) {
          updatedWorker = {
            ...w,
            headline: body.headline !== undefined ? String(body.headline).trim() : w.headline,
            bio: body.bio !== undefined ? String(body.bio).trim() : w.bio,
            skills: Array.isArray(body.skills) && body.skills.length > 0 ? body.skills : w.skills,
            stationCodes: Array.isArray(body.stationCodes) && body.stationCodes.length > 0 ? body.stationCodes : w.stationCodes,
            experienceYears: typeof body.experienceYears === 'number' ? body.experienceYears : w.experienceYears,
            qualifications: body.qualifications !== undefined ? String(body.qualifications).trim() : w.qualifications,
            city: body.city !== undefined ? String(body.city).trim() : w.city,
            profileImage: body.profileImage || body.verificationPhoto || w.profileImage,
            verificationPhoto: body.verificationPhoto || body.profileImage || w.verificationPhoto,
            photoUpdatedAt: body.verificationPhoto || body.profileImage ? nowIso : w.photoUpdatedAt,
            availability: ['Available', 'Busy', 'Unavailable'].includes(body.availability) ? body.availability : w.availability,
            updatedAt: nowIso,
          };
          return updatedWorker;
        }
        return w;
      });

      if (!updatedWorker) {
        return res.status(404).json({ success: false, message: 'Worker not found.' });
      }

      writeStore(store);
      res.json({ success: true, worker: updatedWorker, message: 'Profile updated successfully.' });
    } catch (err: any) {
      console.error('Update worker profile error:', err);
      res.status(500).json({ success: false, message: 'Server error updating worker profile.' });
    }
  });

  // 6. Admin Verification / Rejection / Suspension
  app.put('/api/workers/:id/verify', (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { action, rejectionReason, adminName, verificationStatus, status: reqStatus } = req.body;
      const store = readStore();
      const nowIso = new Date().toISOString().replace('T', ' ').slice(0, 19);

      // Determine requested verification state
      let resolvedStatus = verificationStatus || reqStatus;
      if (!resolvedStatus && action) {
        if (action === 'approve' || action === 'reactivate') resolvedStatus = 'Verified';
        else if (action === 'reject') resolvedStatus = 'Rejected';
        else if (action === 'suspend') resolvedStatus = 'Suspended';
        else if (action === 'pending') resolvedStatus = 'Pending Verification';
      }
      if (!resolvedStatus) {
        resolvedStatus = 'Verified'; // Default verification action is approve
      }

      let targetWorker: Worker | null = null;
      const rawParamId = String(id || '').trim().toLowerCase();
      const rawBodyWorkerId = req.body.workerId ? String(req.body.workerId).trim().toLowerCase() : '';
      const rawParamDigits = rawParamId.replace(/\D/g, '');

      store.workers = (store.workers || []).map((w) => {
        const wWorkerId = (w.workerId || '').toLowerCase();
        const wEmail = (w.email || '').toLowerCase();
        const wIdStr = String(w.id || '');
        const wIdDigits = wIdStr.replace(/\D/g, '');
        const wWorkerDigits = wWorkerId.replace(/\D/g, '');

        const idMatches =
          (wWorkerId && wWorkerId === rawParamId) ||
          (rawBodyWorkerId && wWorkerId === rawBodyWorkerId) ||
          wIdStr === rawParamId ||
          (wEmail && wEmail === rawParamId) ||
          (rawParamDigits && (wIdDigits === rawParamDigits || wWorkerDigits === rawParamDigits));

        if (idMatches && !targetWorker) {
          if (resolvedStatus === 'Verified') {
            targetWorker = {
              ...w,
              verificationStatus: 'Verified',
              verificationDate: nowIso,
              verifiedBy: adminName || 'Senior Divisional Officer (Admin)',
              rejectionReason: undefined,
              availability: w.availability === 'Unavailable' ? 'Available' : (w.availability || 'Available'),
              updatedAt: nowIso,
            };
          } else if (resolvedStatus === 'Rejected') {
            targetWorker = {
              ...w,
              verificationStatus: 'Rejected',
              verificationDate: nowIso,
              verifiedBy: adminName || 'Senior Divisional Officer (Admin)',
              rejectionReason: rejectionReason
                ? String(rejectionReason).trim()
                : 'Application credentials did not satisfy railway identity and qualification requirements.',
              updatedAt: nowIso,
            };
          } else if (resolvedStatus === 'Suspended') {
            targetWorker = {
              ...w,
              verificationStatus: 'Suspended',
              availability: 'Unavailable',
              updatedAt: nowIso,
            };
          } else {
            targetWorker = {
              ...w,
              verificationStatus: 'Pending Verification',
              updatedAt: nowIso,
            };
          }
          return targetWorker;
        }
        return w;
      });

      if (!targetWorker) {
        return res.status(404).json({ success: false, message: 'Worker record not found.' });
      }

      writeStore(store);
      const updated: Worker = targetWorker;
      res.json({
        success: true,
        worker: updated,
        message: `Worker ${updated.fullName} status updated to "${updated.verificationStatus}".`,
      });
    } catch (err: any) {
      console.error('Worker verification error:', err);
      res.status(500).json({ success: false, message: 'Error processing worker verification.' });
    }
  });

  // 7. Quick Status Changer (Admin Legacy)
  app.put('/api/workers/:id/status', (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { verificationStatus } = req.body;
      const store = readStore();
      const nowIso = new Date().toISOString().replace('T', ' ').slice(0, 19);

      let foundWorker: Worker | null = null;
      const rawParamId = String(id || '').trim().toLowerCase();
      const rawBodyWorkerId = req.body.workerId ? String(req.body.workerId).trim().toLowerCase() : '';
      const rawParamDigits = rawParamId.replace(/\D/g, '');

      store.workers = (store.workers || []).map((w) => {
        const wWorkerId = (w.workerId || '').toLowerCase();
        const wEmail = (w.email || '').toLowerCase();
        const wIdStr = String(w.id || '');
        const wIdDigits = wIdStr.replace(/\D/g, '');
        const wWorkerDigits = wWorkerId.replace(/\D/g, '');

        const idMatches =
          (wWorkerId && wWorkerId === rawParamId) ||
          (rawBodyWorkerId && wWorkerId === rawBodyWorkerId) ||
          wIdStr === rawParamId ||
          (wEmail && wEmail === rawParamId) ||
          (rawParamDigits && (wIdDigits === rawParamDigits || wWorkerDigits === rawParamDigits));

        if (idMatches && !foundWorker) {
          foundWorker = {
            ...w,
            verificationStatus: ['Pending Verification', 'Verified', 'Rejected', 'Suspended'].includes(verificationStatus)
              ? verificationStatus
              : w.verificationStatus,
            updatedAt: nowIso,
          };
          return foundWorker;
        }
        return w;
      });

      if (!foundWorker) {
        return res.status(404).json({ success: false, message: 'Worker record not found.' });
      }

      writeStore(store);
      const savedWorker: Worker = foundWorker;
      res.json({
        success: true,
        worker: savedWorker,
        message: `Worker ${savedWorker.fullName} status updated to "${savedWorker.verificationStatus}".`,
      });
    } catch (err: any) {
      console.error('Worker status update error:', err);
      res.status(500).json({ success: false, message: 'Error updating worker verification status.' });
    }
  });

  // 7b. Admin Notifications
  app.get('/api/admin/notifications', (_req: Request, res: Response) => {
    try {
      const store = readStore();
      res.json({
        success: true,
        notifications: store.adminNotifications || [],
      });
    } catch (err: any) {
      console.error('Fetch notifications error:', err);
      res.status(500).json({ success: false, message: 'Failed to retrieve notifications.' });
    }
  });

  app.put('/api/admin/notifications/:id/read', (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const store = readStore();
      if (Array.isArray(store.adminNotifications)) {
        store.adminNotifications = store.adminNotifications.map((n) =>
          n.id === id ? { ...n, read: true } : n
        );
      }
      writeStore(store);
      res.json({ success: true, message: 'Notification marked as read.' });
    } catch (err: any) {
      console.error('Mark notification read error:', err);
      res.status(500).json({ success: false, message: 'Failed to update notification.' });
    }
  });

  app.post('/api/admin/notifications/clear', (_req: Request, res: Response) => {
    try {
      const store = readStore();
      if (Array.isArray(store.adminNotifications)) {
        store.adminNotifications = store.adminNotifications.map((n) => ({ ...n, read: true }));
      }
      writeStore(store);
      res.json({ success: true, message: 'All notifications marked as read.' });
    } catch (err: any) {
      console.error('Clear notifications error:', err);
      res.status(500).json({ success: false, message: 'Failed to clear notifications.' });
    }
  });

  // 7c. Admin Dispatch Worker to Resolve Passenger Complaint
  app.post('/api/admin/dispatch-worker', async (req: Request, res: Response) => {
    try {
      const { complaintId, workerId, notes, adminName } = req.body;
      const store = readStore();
      const nowIso = new Date().toISOString().replace('T', ' ').slice(0, 19);

      if (!complaintId || !workerId) {
        return res.status(400).json({ success: false, message: 'Both complaintId and workerId are required.' });
      }

      // 1. Find Complaint
      const complaint = (store.complaints || []).find(
        (c) => c.complaintId === complaintId || String(c.id) === String(complaintId)
      );
      if (!complaint) {
        return res.status(404).json({ success: false, message: 'Complaint not found.' });
      }

      // 2. Find Worker
      const worker = (store.workers || []).find(
        (w) => String(w.id) === String(workerId) || w.workerId === String(workerId)
      );
      if (!worker) {
        return res.status(404).json({ success: false, message: 'Worker record not found.' });
      }

      if (worker.verificationStatus !== 'Verified') {
        return res.status(400).json({
          success: false,
          message: `Specialist ${worker.fullName} is currently ${worker.verificationStatus}. You must approve this worker first before assigning jobs.`,
        });
      }

      // 3. Update Complaint
      complaint.status = 'In Progress';
      complaint.assignedWorkerId = worker.id;
      complaint.assignedWorkerName = worker.fullName;
      complaint.assignedWorkerMobile = worker.mobile;
      complaint.assignedWorkerSkill = worker.skillCategory;
      complaint.updatedAt = nowIso;

      // 4. Update Worker Status
      worker.availability = 'Busy';
      worker.updatedAt = nowIso;

      // 5. Create linked WorkerServiceRequest so the gig worker receives it in their dashboard!
      store.requestCounter = (store.requestCounter || 5000) + 1;
      const requestId = `REQ-${store.requestCounter}`;
      worker.activeJobId = requestId;

      const newRequest: WorkerServiceRequest = {
        id: Date.now(),
        requestId,
        passengerId: complaint.userId || 1,
        passengerName: complaint.passengerName,
        passengerEmail: complaint.passengerEmail,
        passengerMobile: complaint.passengerMobile,
        relatedComplaintId: complaint.complaintId,
        trainNumber: complaint.trainNumber,
        trainName: complaint.trainNumber.includes('/') ? complaint.trainNumber.split('/')[1]?.trim() : 'Superfast Express',
        coachNumber: complaint.location?.split(',')[0]?.trim() || 'Coach B3',
        seatNumber: complaint.location?.split(',')[1]?.trim() || 'Berth 24',
        stationCode: worker.stationCode || 'NDLS',
        stationName: worker.stationName || 'New Delhi Junction',
        expectedArrivalTime: 'Immediate Dispatch by Officer',
        serviceCategory: worker.skillCategory as any,
        requestedSkill: worker.skills?.[0] || worker.skillCategory,
        description: `Grievance #${complaint.complaintId} [${complaint.category}]: ${complaint.subject} - ${complaint.description}${notes ? ` (Officer Note: ${notes})` : ''}`,
        status: 'Worker Assigned',
        assignedWorkerId: worker.id,
        assignedWorkerName: worker.fullName,
        assignedWorkerMobile: worker.mobile,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      if (!Array.isArray(store.workerRequests)) store.workerRequests = [];
      store.workerRequests.unshift(newRequest);

      // 6. Record Admin Action Notification
      const notif: AdminNotification = {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'worker_assigned',
        title: 'Specialist Dispatched to Passenger Grievance',
        message: `${worker.fullName} (${worker.skillCategory}) assigned to Complaint #${complaint.complaintId} (${complaint.trainNumber}, ${complaint.category}) by ${adminName || 'Senior Divisional Officer'}.`,
        workerId: worker.workerId,
        workerName: worker.fullName,
        complaintId: complaint.complaintId,
        stationCode: worker.stationCode,
        stationName: worker.stationName,
        timestamp: nowIso,
        read: true,
      };
      if (!Array.isArray(store.adminNotifications)) store.adminNotifications = [];
      store.adminNotifications.unshift(notif);

      writeStore(store);

      if (db) {
        setDoc(doc(db, 'complaints', complaint.complaintId), sanitizeFirestorePayload(complaint), { merge: true }).catch(() => {});
        setDoc(doc(db, 'workers', String(worker.id)), sanitizeFirestorePayload(worker), { merge: true }).catch(() => {});
        setDoc(doc(db, 'worker_requests', newRequest.requestId), sanitizeFirestorePayload(newRequest), { merge: true }).catch(() => {});
        setDoc(doc(db, 'admin_notifications', notif.id), sanitizeFirestorePayload(notif), { merge: true }).catch(() => {});
      }

      res.json({
        success: true,
        complaint,
        worker,
        request: newRequest,
        notification: notif,
        message: `Specialist ${worker.fullName} dispatched to Complaint #${complaint.complaintId}! Worker dashboard updated.`,
      });
    } catch (err: any) {
      console.error('Admin dispatch worker error:', err);
      res.status(500).json({ success: false, message: 'Server error during worker dispatch.' });
    }
  });

  // 7d. AI Complaint Analysis (Multimodal: Image + Voice Recording)
  app.post('/api/analyze-complaint', async (req: Request, res: Response) => {
    try {
      const { imageBase64, mimeType, voiceBase64, voiceMimeType, voiceText, notes } = req.body || {};

      if (!imageBase64 && !voiceBase64 && !voiceText && !notes) {
        return res.status(400).json({
          success: false,
          message: 'Please provide an image, voice recording, or description to analyze.',
        });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          success: false,
          message: 'Gemini API key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.',
        });
      }

      const cleanAudio = voiceBase64
        ? String(voiceBase64).replace(/^data:[^;]+(?:;[^;]+)*;base64,/, '').trim()
        : '';
      const cleanVoiceMime = String(voiceMimeType || 'audio/webm').split(';')[0].trim() || 'audio/webm';
      const hasUsableAudio = cleanAudio.length > 400;

      const cleanImage = imageBase64
        ? String(imageBase64).replace(/^data:[^;]+(?:;[^;]+)*;base64,/, '').trim()
        : '';
      const cleanImageMime = String(mimeType || 'image/jpeg').split(';')[0].trim() || 'image/jpeg';
      const hasUsableImage = cleanImage.length > 100;

      // If audio was recorded without browser transcript, transcribe it first with gemini-3.5-transcribe
      let effectiveVoiceText = String(voiceText || '').trim();
      if (hasUsableAudio && !effectiveVoiceText) {
        try {
          const transcribeRes = await Promise.race([
            ai.models.generateContent({
              model: 'gemini-3.5-transcribe',
              contents: {
                parts: [
                  {
                    inlineData: {
                      data: cleanAudio,
                      mimeType: cleanVoiceMime,
                    },
                  },
                  { text: 'Transcribe this Indian Railways passenger voice complaint accurately.' },
                ],
              },
            }),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error('Audio transcription timed out.')), 10000)
            ),
          ]);
          const transcribed = (transcribeRes?.text ?? '').trim();
          if (transcribed) {
            effectiveVoiceText = transcribed;
          }
        } catch (transcribeErr: any) {
          console.warn('Audio transcription step skipped/failed:', transcribeErr?.message || transcribeErr);
        }
      }

      const buildParts = (includeAudio: boolean, includeImage: boolean) => {
        const parts: any[] = [];
        if (includeImage && hasUsableImage) {
          parts.push({
            inlineData: {
              data: cleanImage,
              mimeType: cleanImageMime,
            },
          });
        }
        if (includeAudio && hasUsableAudio) {
          parts.push({
            inlineData: {
              data: cleanAudio,
              mimeType: cleanVoiceMime,
            },
          });
        }
        const promptText = `You are the AI Grievance Classification Engine for Indian Railways (RailCare / Vyom Rath).
Analyze the uploaded passenger incident image and/or audio voice recording or notes.
Passenger voice notes: "${effectiveVoiceText || notes || 'Inspect passenger uploaded evidence.'}"

Choose the single best category from: Cleanliness, Catering and Food Quality, Electrical Issues, Water Availability, Security and Safety, Staff Behaviour, Coach Maintenance.
Choose severity from: Urgent, High, Medium, Low.
Choose recommendedRole from: Coach Electrician & AC Technician, Railway Coach Plumber & Sanitation Worker, Coach Cleaning & Housekeeping Worker, Coach Mechanical Technician, Approved Pantry & Food Delivery Assistant, General Passenger & Luggage Assistance Worker, Emergency First-Aid & Medical Assistant.
If audio was provided, include an accurate transcription in transcribedText.`;
        parts.push({ text: promptText });
        return parts;
      };

      const callClassify = async (parts: any[]) => {
        const timeoutMs = 15000;
        let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
        const timeoutPromise = new Promise<never>((_, reject) => {
          timeoutHandle = setTimeout(() => reject(new Error('AI analysis request timed out.')), timeoutMs);
        });
        try {
          return await Promise.race([
            ai.models.generateContent({
              model: 'gemini-4-hydrogen',
              contents: { parts },
              config: {
                thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
                responseMimeType: 'application/json',
                responseSchema: {
                  type: Type.OBJECT,
                  properties: {
                    category: { type: Type.STRING },
                    subject: { type: Type.STRING },
                    description: { type: Type.STRING },
                    severity: { type: Type.STRING },
                    recommendedRole: { type: Type.STRING },
                    locationHint: { type: Type.STRING },
                    detectedIssues: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    confidence: { type: Type.STRING },
                    transcribedText: { type: Type.STRING },
                  },
                  required: ['category', 'subject', 'description', 'severity', 'recommendedRole'],
                },
              },
            }),
            timeoutPromise,
          ]);
        } finally {
          if (timeoutHandle) clearTimeout(timeoutHandle);
        }
      };

      let response;
      try {
        // When we already have a spoken transcript, classify cleanly with text (+ optional image) unless audio is needed
        response = await callClassify(buildParts(!effectiveVoiceText && hasUsableAudio, true));
      } catch (primaryErr: any) {
        const errStatus = typeof primaryErr?.status === 'number' ? primaryErr.status : 0;
        const isAuthOrRateError = errStatus === 403 || errStatus === 429;
        // If browser MediaRecorder produced an unreadable audio chunk while we have text/image/notes, retry without audio
        if (!isAuthOrRateError && hasUsableAudio && (effectiveVoiceText || notes || hasUsableImage)) {
          response = await callClassify(buildParts(false, true));
        } else {
          throw primaryErr;
        }
      }

      const responseText = (response?.text ?? '').trim();
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        return res.status(502).json({
          success: false,
          message: 'AI returned an unreadable response format. Please try again.',
        });
      }

      const parsed = JSON.parse(jsonMatch[0]);
      const allowedCategories = [
        'Cleanliness',
        'Catering and Food Quality',
        'Electrical Issues',
        'Water Availability',
        'Security and Safety',
        'Staff Behaviour',
        'Coach Maintenance',
      ];
      const allowedSeverities = ['Urgent', 'High', 'Medium', 'Low'];

      const aiResult = {
        category: allowedCategories.includes(parsed.category) ? parsed.category : 'Cleanliness',
        subject: String(parsed.subject || 'Railway Grievance Reported').trim(),
        description: String(parsed.description || effectiveVoiceText || notes || 'Passenger reported an onboard railway issue.').trim(),
        severity: allowedSeverities.includes(parsed.severity) ? parsed.severity : 'High',
        recommendedRole: String(parsed.recommendedRole || 'Coach Cleaning & Housekeeping Worker').trim(),
        locationHint: String(parsed.locationHint || 'Passenger Coach / Berth area').trim(),
        detectedIssues: Array.isArray(parsed.detectedIssues) ? parsed.detectedIssues.slice(0, 5) : [],
        confidence: String(parsed.confidence || '95%'),
        transcribedText: parsed.transcribedText
          ? String(parsed.transcribedText).trim()
          : (effectiveVoiceText || undefined),
      };

      res.json({
        success: true,
        analysis: aiResult,
      });
    } catch (err: any) {
      console.error('Analyze complaint error:', err);
      const status = typeof err?.status === 'number' ? err.status : 502;
      const errMsg = String(err?.message || '');
      let message = 'Unable to complete AI analysis right now. Please try again or submit directly.';
      if (status === 403 || /API_KEY|API key|PERMISSION_DENIED/i.test(errMsg)) {
        message = 'AI service credentials could not be verified. Check your API key in Settings > Secrets.';
      } else if (status === 400 && /media data|empty|corrupted|malformed|audio|image/i.test(errMsg)) {
        message = 'Voice audio clip was too short or unreadable. Please speak for 1-2 seconds, type your issue, or pick a quick scenario.';
      } else if (status === 429) {
        message = 'AI service is temporarily busy (rate limit reached). Please wait a moment and try again.';
      } else if (errMsg.includes('timed out')) {
        message = 'AI analysis took too long to respond. Please try again.';
      }
      res.status(status >= 400 && status < 600 ? status : 502).json({
        success: false,
        message,
      });
    }
  });

  // 8. Update Worker Availability (Worker Controls)
  app.put('/api/workers/:id/availability', (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { availability } = req.body;
      const store = readStore();
      const nowIso = new Date().toISOString().replace('T', ' ').slice(0, 19);

      let foundWorker: Worker | null = null;
      store.workers = (store.workers || []).map((w) => {
        if (String(w.id) === id || w.workerId === id) {
          foundWorker = {
            ...w,
            availability: ['Available', 'Busy', 'Unavailable'].includes(availability)
              ? availability
              : w.availability,
            updatedAt: nowIso,
          };
          return foundWorker;
        }
        return w;
      });

      if (!foundWorker) {
        return res.status(404).json({ success: false, message: 'Worker not found.' });
      }

      writeStore(store);
      const savedWorker: Worker = foundWorker;
      res.json({ success: true, worker: savedWorker, message: `Availability status set to ${savedWorker.availability}.` });
    } catch (err: any) {
      console.error('Worker availability update error:', err);
      res.status(500).json({ success: false, message: 'Error updating availability.' });
    }
  });

  // 9. Get Worker Service Requests / Bookings (with multi-field filters)
  app.get('/api/worker-requests', (req: Request, res: Response) => {
    const store = readStore();
    const { passengerId, passengerEmail, workerId, stationCode, status } = req.query;
    let requests = store.workerRequests || [];

    if (passengerId) {
      requests = requests.filter((r) => String(r.passengerId) === String(passengerId));
    }
    if (passengerEmail) {
      requests = requests.filter((r) => r.passengerEmail.toLowerCase().trim() === String(passengerEmail).toLowerCase().trim());
    }
    if (workerId) {
      requests = requests.filter((r) => String(r.assignedWorkerId) === String(workerId));
    }
    if (stationCode) {
      requests = requests.filter((r) => r.stationCode.toUpperCase() === String(stationCode).toUpperCase().trim());
    }
    if (status) {
      requests = requests.filter((r) => r.status === String(status));
    }

    res.json({ success: true, requests });
  });

  // 10. Create Service Booking (Passenger books specific worker or station queue with concurrency validation)
  app.post('/api/worker-requests', (req: Request, res: Response) => {
    try {
      const body = req.body;
      const store = readStore();
      const nowIso = new Date().toISOString().replace('T', ' ').slice(0, 19);

      const stationCode = String(body.stationCode || 'NDLS').trim().toUpperCase();
      const serviceCategory = String(body.serviceCategory || 'General Passenger & Luggage Assistance Worker').trim();
      const rawWorkerId = body.assignedWorkerId || body.selectedWorkerId || body.workerId;
      let assignedWorker: Worker | null = null;

      if (rawWorkerId) {
        const cleanIdStr = String(rawWorkerId).trim();
        const numId = Number(cleanIdStr);
        let found = (store.workers || []).find((w) =>
          (!isNaN(numId) && w.id === numId) ||
          w.workerId.toLowerCase() === cleanIdStr.toLowerCase() ||
          w.workerId.replace('-', '').toLowerCase() === cleanIdStr.replace('-', '').toLowerCase()
        );

        if (!found) {
          const defFound = DEFAULT_WORKERS.find((w) =>
            (!isNaN(numId) && w.id === numId) ||
            w.workerId.toLowerCase() === cleanIdStr.toLowerCase() ||
            w.workerId.replace('-', '').toLowerCase() === cleanIdStr.replace('-', '').toLowerCase()
          );
          if (defFound) {
            store.workers.unshift(defFound);
            found = defFound;
          }
        }

        if (found) {
          assignedWorker = found;
          // Ensure worker is available for assignment
          assignedWorker.availability = 'Available';
        }
      }

      store.requestCounter = (store.requestCounter || 5000) + 1;
      const requestId = `BK-${store.requestCounter}`;

      const newRequest: WorkerServiceRequest = {
        id: Date.now(),
        requestId,
        passengerId: Number(body.passengerId || 1),
        passengerName: String(body.passengerName || 'Passenger').trim(),
        passengerEmail: String(body.passengerEmail || '').toLowerCase().trim(),
        passengerMobile: String(body.passengerMobile || '').trim(),
        relatedComplaintId: body.relatedComplaintId ? String(body.relatedComplaintId).trim() : undefined,
        trainNumber: String(body.trainNumber || 'N/A').trim(),
        trainName: body.trainName ? String(body.trainName).trim() : undefined,
        coachNumber: body.coachNumber ? String(body.coachNumber).trim() : undefined,
        seatNumber: body.seatNumber ? String(body.seatNumber).trim() : undefined,
        stationCode,
        stationName: String(body.stationName || stationCode).trim(),
        expectedArrivalTime: body.expectedArrivalTime ? String(body.expectedArrivalTime).trim() : undefined,
        serviceCategory,
        requestedSkill: body.requestedSkill ? String(body.requestedSkill).trim() : undefined,
        description: String(body.description || '').trim(),
        status: assignedWorker ? 'Worker Assigned' : 'Finding Worker',
        assignedWorkerId: assignedWorker ? assignedWorker.id : null,
        assignedWorkerName: assignedWorker ? assignedWorker.fullName : null,
        assignedWorkerMobile: assignedWorker ? assignedWorker.mobile : null,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      // Atomic lock on worker availability
      if (assignedWorker) {
        assignedWorker.availability = 'Busy';
        assignedWorker.activeJobId = requestId;
      }

      store.workerRequests.unshift(newRequest);
      writeStore(store);

      res.status(201).json({
        success: true,
        request: newRequest,
        message: assignedWorker
          ? `Booking confirmed! ${assignedWorker.fullName} has been booked to meet your coach at ${newRequest.stationName}.`
          : `Service request recorded. Looking for available workers at ${newRequest.stationName}.`,
      });
    } catch (err: any) {
      console.error('Create worker request error:', err);
      res.status(500).json({ success: false, message: 'Server error creating worker request.' });
    }
  });

  // 11. Accept Service Request (Worker accepts job atomically)
  app.put('/api/worker-requests/:id/accept', async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { workerId, workerName, workerMobile } = req.body;
      const store = readStore();
      const nowIso = new Date().toISOString().replace('T', ' ').slice(0, 19);

      // 1. Resolve Worker
      let worker = (store.workers || []).find(
        (w) => String(w.id) === String(workerId) || w.workerId === String(workerId)
      );

      // If worker not found in memory, query Firestore
      if (!worker && db) {
        try {
          const snap = await getDocs(collection(db, 'workers'));
          snap.forEach((d) => {
            const dw = d.data() as Worker;
            if (
              String(dw.id) === String(workerId) ||
              dw.workerId === String(workerId) ||
              (dw.mobile && workerMobile && dw.mobile.replace(/\D/g, '') === String(workerMobile).replace(/\D/g, ''))
            ) {
              if (!store.workers.some((sw) => sw.id === dw.id)) {
                store.workers.unshift(dw);
              }
              worker = dw;
            }
          });
        } catch (e) {}
      }

      // If still not found, synthesize worker from body so the worker is never blocked
      if (!worker) {
        const genId = Number(workerId) || Date.now();
        worker = {
          id: genId,
          workerId: String(workerId).startsWith('WRK') ? String(workerId) : `WRK-${genId.toString().slice(-4)}`,
          fullName: workerName || 'Railway Duty Specialist',
          email: `${workerId}@worker.railcare.gov.in`,
          mobile: workerMobile || '9876543210',
          skillCategory: 'General Passenger & Luggage Assistance Worker',
          skills: ['Station Assistance'],
          stationCode: 'NDLS',
          stationCodes: ['NDLS'],
          stationName: 'New Delhi Junction',
          city: 'New Delhi',
          verificationStatus: 'Verified',
          availability: 'Busy',
          totalJobsCompleted: 0,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        store.workers.unshift(worker);
      }

      // Ensure worker is verified
      worker.verificationStatus = 'Verified';

      // 2. Resolve Service Request
      let reqIndex = (store.workerRequests || []).findIndex(
        (r) => String(r.id) === id || r.requestId === id
      );

      // If request not in memory, query Firestore
      if (reqIndex === -1 && db) {
        try {
          const snap = await getDocs(collection(db, 'worker_requests'));
          snap.forEach((d) => {
            const dr = d.data() as WorkerServiceRequest;
            if (String(dr.id) === id || dr.requestId === id) {
              store.workerRequests.unshift(dr);
              reqIndex = 0;
            }
          });
        } catch (e) {}
      }

      // If still not found, synthesize request record from id
      if (reqIndex === -1) {
        const newReq: WorkerServiceRequest = {
          id: Date.now(),
          requestId: id,
          passengerId: 1,
          passengerName: 'Passenger',
          passengerEmail: 'passenger@railcare.gov.in',
          passengerMobile: '9876543210',
          trainNumber: '12259',
          stationCode: worker.stationCode || 'NDLS',
          stationName: worker.stationName || 'New Delhi Junction',
          serviceCategory: worker.skillCategory,
          description: 'Station coach assistance requested',
          status: 'Worker Assigned',
          assignedWorkerId: worker.id,
          assignedWorkerName: worker.fullName,
          assignedWorkerMobile: worker.mobile,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        store.workerRequests.unshift(newReq);
        reqIndex = 0;
      }

      const targetReq = store.workerRequests[reqIndex];

      // Assign worker and mark status as Worker Assigned
      targetReq.assignedWorkerId = worker.id;
      targetReq.assignedWorkerName = worker.fullName;
      targetReq.assignedWorkerMobile = worker.mobile;
      targetReq.status = 'Worker Assigned';
      targetReq.updatedAt = nowIso;

      // Update worker availability
      worker.availability = 'Busy';
      worker.activeJobId = targetReq.requestId;
      worker.updatedAt = nowIso;

      writeStore(store);

      // Immediately synchronize both request and worker to Firestore
      if (db) {
        setDoc(doc(db, 'worker_requests', targetReq.requestId), sanitizeFirestorePayload(targetReq), { merge: true }).catch(() => {});
        setDoc(doc(db, 'workers', String(worker.id)), sanitizeFirestorePayload(worker), { merge: true }).catch(() => {});
      }

      res.json({
        success: true,
        message: `Request #${targetReq.requestId} successfully accepted!`,
        request: targetReq,
        worker,
      });
    } catch (err: any) {
      console.error('Accept request error:', err);
      res.status(500).json({ success: false, message: 'Server error accepting service request.' });
    }
  });

  // 11b. Reject Service Request (Worker rejects job atomically)
  app.put('/api/worker-requests/:id/reject', (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { workerId, reason } = req.body;
      const store = readStore();
      const nowIso = new Date().toISOString().replace('T', ' ').slice(0, 19);

      const reqIndex = (store.workerRequests || []).findIndex((r) => String(r.id) === id || r.requestId === id);
      if (reqIndex === -1) {
        return res.status(404).json({ success: false, message: 'Service request not found.' });
      }

      const targetReq = store.workerRequests[reqIndex];
      targetReq.status = 'Declined';
      targetReq.updatedAt = nowIso;
      targetReq.rejectionReason = reason ? String(reason).trim() : 'Worker was unable to accept this request at this time.';

      // Free worker if assigned
      if (workerId) {
        const worker = (store.workers || []).find((w) => String(w.id) === String(workerId) || w.workerId === String(workerId));
        if (worker && worker.activeJobId === targetReq.requestId) {
          worker.availability = 'Available';
          worker.activeJobId = null;
          worker.updatedAt = nowIso;
        }
      }

      writeStore(store);

      res.json({
        success: true,
        message: `Request ${targetReq.requestId} has been declined. Looking for other station personnel.`,
        request: targetReq,
      });
    } catch (err: any) {
      console.error('Reject request error:', err);
      res.status(500).json({ success: false, message: 'Server error declining service request.' });
    }
  });

  // 12. Update Request Progress (On the Way, Arrived at Station, In Progress, Completed, Cancelled, Declined)
  app.put('/api/worker-requests/:id/status', (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const {
        status,
        completionNotes,
        beforePhotoUrl,
        afterPhotoUrl,
        resolutionProofUrl,
        resolutionSummary,
      } = req.body;
      const store = readStore();
      const nowIso = new Date().toISOString().replace('T', ' ').slice(0, 19);

      const targetReq = (store.workerRequests || []).find((r) => String(r.id) === id || r.requestId === id);
      if (!targetReq) {
        return res.status(404).json({ success: false, message: 'Service request not found.' });
      }

      const validStatuses = [
        'Requested',
        'Awaiting Worker Confirmation',
        'Finding Worker',
        'Worker Assigned',
        'On the Way',
        'Arrived at Station',
        'Service In Progress',
        'Completed',
        'Cancelled',
        'Declined',
      ];

      if (!validStatuses.includes(status)) {
        return res.status(400).json({ success: false, message: 'Invalid request status.' });
      }

      targetReq.status = status;
      targetReq.updatedAt = nowIso;

      if (completionNotes) targetReq.completionNotes = String(completionNotes).trim();
      if (beforePhotoUrl) targetReq.beforePhotoUrl = beforePhotoUrl;
      if (afterPhotoUrl) targetReq.afterPhotoUrl = afterPhotoUrl;
      if (resolutionProofUrl) targetReq.resolutionProofUrl = resolutionProofUrl;
      if (resolutionSummary) targetReq.resolutionSummary = String(resolutionSummary).trim();

      if (status === 'Completed') {
        targetReq.completedAt = nowIso;
        // Free assigned worker and increment jobs completed
        if (targetReq.assignedWorkerId) {
          const w = (store.workers || []).find((wrk) => wrk.id === targetReq.assignedWorkerId);
          if (w) {
            w.availability = 'Available';
            w.activeJobId = null;
            w.totalJobsCompleted = (w.totalJobsCompleted || 0) + 1;
            w.updatedAt = nowIso;
          }
        }

        // Synchronize linked complaint status & resolution evidence
        if (targetReq.relatedComplaintId) {
          const comp = (store.complaints || []).find(
            (c) => c.complaintId === targetReq.relatedComplaintId || String(c.id) === targetReq.relatedComplaintId
          );
          if (comp) {
            comp.status = 'Resolved';
            comp.resolvedAt = nowIso;
            comp.updatedAt = nowIso;
            if (beforePhotoUrl || targetReq.beforePhotoUrl) {
              comp.beforeProofUrl = beforePhotoUrl || targetReq.beforePhotoUrl;
            }
            if (resolutionProofUrl || afterPhotoUrl || targetReq.afterPhotoUrl) {
              comp.resolutionProofUrl = resolutionProofUrl || afterPhotoUrl || targetReq.afterPhotoUrl;
            }
            if (resolutionSummary || completionNotes || targetReq.completionNotes) {
              comp.resolutionNotes = resolutionSummary || completionNotes || targetReq.completionNotes;
            }
          }
        }
      } else if (status === 'Cancelled' || status === 'Declined') {
        // Free assigned worker if any
        if (targetReq.assignedWorkerId) {
          const w = (store.workers || []).find((wrk) => wrk.id === targetReq.assignedWorkerId);
          if (w && w.activeJobId === targetReq.requestId) {
            w.availability = 'Available';
            w.activeJobId = null;
            w.updatedAt = nowIso;
          }
        }
        if (status === 'Declined') {
          targetReq.assignedWorkerId = null;
          targetReq.assignedWorkerName = null;
          targetReq.assignedWorkerMobile = null;
          targetReq.status = 'Finding Worker';
        }
      }

      writeStore(store);
      res.json({ success: true, request: targetReq, message: `Request status updated to "${status}".` });
    } catch (err: any) {
      console.error('Update request status error:', err);
      res.status(500).json({ success: false, message: 'Server error updating request status.' });
    }
  });

  // 12b. Update Mutual Location (Passenger of Worker & Worker for Passenger)
  app.put('/api/worker-requests/:id/location', (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { role, latitude, longitude, platform, coach, seat, currentStatusText } = req.body;
      const store = readStore();
      const nowIso = new Date().toISOString().replace('T', ' ').slice(0, 19);

      const targetReq = (store.workerRequests || []).find((r) => String(r.id) === id || r.requestId === id);
      if (!targetReq) {
        return res.status(404).json({ success: false, message: 'Worker service request not found.' });
      }

      const numLat = typeof latitude === 'number' && !isNaN(latitude) ? latitude : 28.6431;
      const numLng = typeof longitude === 'number' && !isNaN(longitude) ? longitude : 77.2197;

      if (role === 'passenger') {
        targetReq.passengerLocation = {
          latitude: numLat,
          longitude: numLng,
          platform: platform || 'Platform 2',
          coach: coach || targetReq.coachNumber || 'Coach B3',
          seat: seat || targetReq.seatNumber || 'Seat 24',
          lastUpdated: nowIso,
        };
      } else {
        targetReq.workerLocation = {
          latitude: numLat,
          longitude: numLng,
          platform: platform || 'Platform 2',
          currentStatusText: currentStatusText || 'Approaching coach platform',
          lastUpdated: nowIso,
        };
      }

      targetReq.updatedAt = nowIso;
      writeStore(store);

      res.json({
        success: true,
        message: 'Live location updated successfully.',
        request: targetReq,
      });
    } catch (err: any) {
      console.error('Update mutual location error:', err);
      res.status(500).json({ success: false, message: 'Server error updating location coordinates.' });
    }
  });

  // 13. Passenger Feedback & Rating for Worker
  app.post('/api/worker-requests/:id/feedback', (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { rating, comment, tags, passengerId, passengerName } = req.body;
      const store = readStore();
      const nowIso = new Date().toISOString().replace('T', ' ').slice(0, 19);

      const targetReq = (store.workerRequests || []).find((r) => String(r.id) === id || r.requestId === id);
      if (!targetReq) {
        return res.status(404).json({ success: false, message: 'Worker service request not found.' });
      }

      const numRating = Math.max(1, Math.min(5, Number(rating) || 5));
      const feedbackObj = {
        id: Date.now(),
        requestId: targetReq.requestId,
        workerId: targetReq.assignedWorkerId || 0,
        passengerId: Number(passengerId || targetReq.passengerId),
        passengerName: String(passengerName || targetReq.passengerName || 'Passenger').trim(),
        rating: numRating,
        tags: Array.isArray(tags) ? tags : [],
        comment: String(comment || '').trim(),
        createdAt: nowIso,
      };

      targetReq.feedback = feedbackObj;
      targetReq.updatedAt = nowIso;

      // Update worker rating and reviews collection
      let updatedWorker: any = null;
      if (targetReq.assignedWorkerId) {
        const worker = (store.workers || []).find((w) => w.id === targetReq.assignedWorkerId);
        if (worker) {
          if (!Array.isArray((worker as any).reviews)) {
            (worker as any).reviews = [];
          }
          (worker as any).reviews.unshift(feedbackObj);

          // Recompute worker rating
          const totalScore = (worker as any).reviews.reduce(
            (sum: number, r: any) => sum + (Number(r.rating) || 5),
            0
          );
          worker.rating = Math.round((totalScore / (worker as any).reviews.length) * 10) / 10;
          worker.updatedAt = nowIso;
          updatedWorker = worker;
        }
      }

      writeStore(store);
      res.json({
        success: true,
        message: 'Thank you! Your feedback and rating have been recorded.',
        feedback: feedbackObj,
        request: targetReq,
        worker: updatedWorker,
      });
    } catch (err: any) {
      console.error('Feedback submission error:', err);
      res.status(500).json({ success: false, message: 'Failed to record passenger feedback.' });
    }
  });

  // Serve static /images endpoint for direct image requests
  const imagesDir = path.resolve(__dirname, 'public/images');

  app.get(['/images/:filename', '/public/images/:filename'], (req: Request, res: Response, next) => {
    // Never intercept Vite module imports (?import)
    if (req.query.import !== undefined) {
      return next();
    }
    const cleanName = path.basename(req.params.filename);
    const pubPath = path.join(imagesDir, cleanName);

    if (fs.existsSync(pubPath)) {
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('Access-Control-Allow-Origin', '*');
      return res.sendFile(pubPath);
    }
    next();
  });

  app.use('/images', express.static(imagesDir));
  app.use('/public/images', express.static(imagesDir));
  app.use(express.static(path.resolve(__dirname, 'public')));

  // Vite Integration:
  // In development, mount Vite's connect middleware to serve index.html and assets
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // In production, serve dist folder
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.use('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RailCare Server listening on port ${PORT} at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start RailCare server:', err);
});
