/**
 * STAGE 2 — UI PREVIEW SAMPLE DATA ONLY
 *
 * Internal `id` strings simulate Firestore's auto-generated document IDs
 * and are kept strictly HIDDEN from students and administrators.
 * Users identify problem statements solely by their title.
 *
 * Firebase is NOT connected yet — this data resets on page refresh.
 */

export const PORTAL_CONFIG = {
  hackathonName: 'HackPortal 2026',
  collegeName: 'Kalasalingam Academy of Research and Education (KLU)',
  collegeShortName: 'KLU',
  allowedEmailDomain: '@klu.ac.in',
  tagline: 'Choose a Problem. Build a Solution.',
  eventDates: 'January 24–25, 2026',
  venue: 'Main Innovation Auditorium & Hybrid Labs',
  duration: '24 Hours',
  prizePool: '₹1,50,000',
  defaultMaxCapacity: 4,
  defaultSubmissionUrl: 'https://devpost.com',
  contactEmail: 'hackportal@klu.ac.in',
  contactPhone: '+91 98765 43210',
  officeLocation: 'Block C, Innovation Lab 204',
  coordinatorName: 'Department of Computer Science & Engineering',
}

// Mirrors Firestore collection: `problemStatements` (auto-generated internal doc IDs)
export const INITIAL_PROBLEM_STATEMENTS = [
  {
    id: 'ps_auto_1',
    title: 'AI Healthcare Triage Assistant',
    category: 'AI & Healthcare',
    shortDescription:
      'Build an intelligent symptom triage assistant that helps campus and rural clinics prioritize urgent patients quickly and accurately.',
    fullDescription:
      'Local college clinics and rural health centers often face long queues during peak hours. Nurses need a structured tool to capture patient vitals, classify urgency (Low / Moderate / Critical), and prepare clean handoff summaries before a doctor arrives.',
    expectedSolution:
      'A responsive web app featuring a guided symptom checklist, automated urgency priority score, multilingual input support, and a clean nurse dashboard with printable case summaries.',
    technologies: ['React', 'Python', 'FastAPI', 'TensorFlow', 'Firebase'],
    maxCapacity: 3,
    submissionUrl: 'https://devpost.com',
    published: true,
    isManuallyClosed: false,
    updatedAt: 'Jan 18, 2026',
  },
  {
    id: 'ps_auto_2',
    title: 'Smart Campus Energy & Occupancy Optimizer',
    category: 'Smart Campus',
    shortDescription:
      'Create a real-time dashboard that monitors classroom occupancy and idle lab equipment to cut wasted campus electricity.',
    fullDescription:
      'Academic blocks frequently keep lights, projectors, and AC units running inside empty lecture halls. Facility managers need centralized visibility and smart shutdown alerts to save electricity.',
    expectedSolution:
      'An interactive energy analytics portal showing building consumption trends, simulated occupancy status, automated alerts for idle rooms, and estimated monthly carbon savings.',
    technologies: ['React', 'Node.js', 'Recharts', 'MQTT', 'Firestore'],
    maxCapacity: 3,
    submissionUrl: 'https://devpost.com',
    published: true,
    isManuallyClosed: false,
    updatedAt: 'Jan 18, 2026',
  },
  {
    id: 'ps_auto_3',
    title: 'UPI Fraud & Phishing Link Shield',
    category: 'FinTech & Security',
    shortDescription:
      'Design a fast link and QR code scanner that warns students about spoofed scholarship portals and fake payment requests.',
    fullDescription:
      'College students increasingly encounter tampered payment QR codes and convincing SMS phishing links offering fake refunds or internships. They need an instant trust check before taking action.',
    expectedSolution:
      'A lightweight verification app that analyzes URLs and QR payloads, produces a clear risk score with human-readable reasons, and lets users report suspicious links.',
    technologies: ['React', 'TypeScript', 'NLP', 'QR Scanner', 'Cloud Functions'],
    maxCapacity: 3,
    submissionUrl: 'https://devpost.com',
    published: true,
    isManuallyClosed: false,
    updatedAt: 'Jan 19, 2026',
  },
  {
    id: 'ps_auto_4',
    title: 'Hyperlocal Food Waste Rescue Network',
    category: 'GreenTech',
    shortDescription:
      'Connect college canteens, event organizers, and nearby NGOs to redistribute surplus freshly cooked meals safely before spoilage.',
    fullDescription:
      'After hostel dinners and campus fests, safe edible food is often discarded simply because there is no rapid pickup coordination tool linking kitchens with verified local shelters.',
    expectedSolution:
      'A live surplus meal board where canteens post quantity and expiry window, NGOs claim batches instantly, and volunteers update pickup completion status.',
    technologies: ['React', 'Leaflet Maps', 'Tailwind CSS', 'Firebase'],
    maxCapacity: 2,
    submissionUrl: 'https://devpost.com',
    published: true,
    isManuallyClosed: false,
    updatedAt: 'Jan 19, 2026',
  },
  {
    id: 'ps_auto_5',
    title: 'Adaptive Exam Study Planner',
    category: 'EdTech',
    shortDescription:
      'Develop a personalized study planner that turns large syllabi into daily bite-sized missions adapted to exam dates and weak topics.',
    fullDescription:
      'Static study timetables fail as soon as a student falls behind on one tough topic. An adaptive planner should rebalance schedules automatically based on confidence levels and quiz scores.',
    expectedSolution:
      'A clean student workspace with syllabus topic tracking, spaced-repetition reminders, confidence ratings, daily streak goals, and automatic weekly schedule rebalancing.',
    technologies: ['React', 'Gemini API', 'Tailwind CSS', 'Firestore'],
    maxCapacity: 3,
    submissionUrl: 'https://devpost.com',
    published: true,
    isManuallyClosed: false,
    updatedAt: 'Jan 19, 2026',
  },
  {
    id: 'ps_auto_6',
    title: 'Campus & Street Hazard Reporter',
    category: 'CivicTech',
    shortDescription:
      'Build a mobile-first portal where students snap photos of broken streetlights or road hazards and transparently track repair progress.',
    fullDescription:
      'Manual complaint sheets make it hard for maintenance teams to spot duplicate reports or prioritize safety hazards in high-traffic walkways and streets.',
    expectedSolution:
      'An easy issue reporter with photo upload, location tagging, severity labels, duplicate grouping, and transparent resolution steps (Reported → Assigned → Resolved).',
    technologies: ['React', 'PWA', 'Maps API', 'Vision AI'],
    maxCapacity: 3,
    submissionUrl: 'https://devpost.com',
    published: true,
    isManuallyClosed: false,
    updatedAt: 'Jan 19, 2026',
  },
  {
    id: 'ps_auto_7',
    title: 'Live Lecture Caption & Glossary Bridge',
    category: 'AI & Healthcare',
    shortDescription:
      'Convert fast-paced spoken classroom lectures into high-contrast captions, keyword cards, and downloadable session summaries.',
    fullDescription:
      'Hard-of-hearing students and non-native speakers benefit strongly from accessible real-time transcripts paired with definitions of key technical terminology.',
    expectedSolution:
      'A live lecture companion with speech-to-text captions, highlighted technical glossary terms, adjustable font contrast, and one-click session notes export.',
    technologies: ['React', 'Web Speech API', 'Tailwind CSS', 'Node.js'],
    maxCapacity: 2,
    submissionUrl: 'https://devpost.com',
    published: true,
    isManuallyClosed: false,
    updatedAt: 'Jan 19, 2026',
  },
  {
    id: 'ps_auto_8',
    title: 'Hostel Expense & Scholarship Tracker',
    category: 'FinTech & Security',
    shortDescription:
      'Help hostellers track shared bills, mess budgets, and upcoming verified scholarship deadlines in one privacy-first application.',
    fullDescription:
      'Students juggle split expenses and tight monthly budgets while often missing scholarship application windows scattered across dozens of websites.',
    expectedSolution:
      'A budgeting dashboard with split-bill settlements, spending limit alerts, visual category charts, and a searchable scholarship deadline calendar.',
    technologies: ['React', 'Recharts', 'Tailwind CSS', 'Firebase'],
    maxCapacity: 3,
    submissionUrl: 'https://devpost.com',
    published: false,
    isManuallyClosed: false,
    updatedAt: 'Jan 20, 2026',
  },
]

// Mirrors Firestore collection: `users` (sample KLU students)
export const INITIAL_USERS = [
  { uid: 'KLU-101', name: 'Aarav Sharma', email: '99220040101@klu.ac.in', role: 'student', status: 'Active', department: 'CSE' },
  { uid: 'KLU-102', name: 'Sneha Patel', email: '99220040102@klu.ac.in', role: 'student', status: 'Active', department: 'IT' },
  { uid: 'KLU-103', name: 'Vikram Joshi', email: '99220040103@klu.ac.in', role: 'student', status: 'Active', department: 'CSE' },
  { uid: 'KLU-104', name: 'Meera Iyer', email: '99220040104@klu.ac.in', role: 'student', status: 'Active', department: 'ECE' },
  { uid: 'KLU-105', name: 'Arjun Reddy', email: '99220040105@klu.ac.in', role: 'student', status: 'Active', department: 'AI & DS' },
  { uid: 'KLU-106', name: 'Riya Chatterjee', email: '99220040106@klu.ac.in', role: 'student', status: 'Active', department: 'CyberSec' },
  { uid: 'KLU-107', name: 'Ishaan Verma', email: '99220040107@klu.ac.in', role: 'student', status: 'Active', department: 'IT' },
  { uid: 'KLU-108', name: 'Aditya Singh', email: '99220040108@klu.ac.in', role: 'student', status: 'Active', department: 'CSE' },
  { uid: 'KLU-109', name: 'Pooja Krishnan', email: '99220040109@klu.ac.in', role: 'student', status: 'Active', department: 'CSE' },
  { uid: 'KLU-110', name: 'Zara Khan', email: '99220040110@klu.ac.in', role: 'student', status: 'Active', department: 'AI & DS' },
  { uid: 'KLU-DEMO', name: 'Demo KLU Student', email: 'student.demo@klu.ac.in', role: 'student', status: 'Active', department: 'CSE' },
]

// Mirrors Firestore collection: `selections` (linked by hidden internal doc ID)
export const INITIAL_SELECTIONS = [
  { id: 'KLU-101', studentId: 'KLU-101', studentName: 'Aarav Sharma', studentEmail: '99220040101@klu.ac.in', problemId: 'ps_auto_1', selectedAt: 'Jan 18, 2026 • 10:14 AM' },
  { id: 'KLU-102', studentId: 'KLU-102', studentName: 'Sneha Patel', studentEmail: '99220040102@klu.ac.in', problemId: 'ps_auto_1', selectedAt: 'Jan 18, 2026 • 11:02 AM' },
  { id: 'KLU-103', studentId: 'KLU-103', studentName: 'Vikram Joshi', studentEmail: '99220040103@klu.ac.in', problemId: 'ps_auto_1', selectedAt: 'Jan 18, 2026 • 12:30 PM' },
  { id: 'KLU-104', studentId: 'KLU-104', studentName: 'Meera Iyer', studentEmail: '99220040104@klu.ac.in', problemId: 'ps_auto_2', selectedAt: 'Jan 18, 2026 • 02:18 PM' },
  { id: 'KLU-105', studentId: 'KLU-105', studentName: 'Arjun Reddy', studentEmail: '99220040105@klu.ac.in', problemId: 'ps_auto_2', selectedAt: 'Jan 18, 2026 • 03:45 PM' },
  { id: 'KLU-106', studentId: 'KLU-106', studentName: 'Riya Chatterjee', studentEmail: '99220040106@klu.ac.in', problemId: 'ps_auto_3', selectedAt: 'Jan 19, 2026 • 09:20 AM' },
  { id: 'KLU-107', studentId: 'KLU-107', studentName: 'Ishaan Verma', studentEmail: '99220040107@klu.ac.in', problemId: 'ps_auto_4', selectedAt: 'Jan 19, 2026 • 10:05 AM' },
  { id: 'KLU-108', studentId: 'KLU-108', studentName: 'Aditya Singh', studentEmail: '99220040108@klu.ac.in', problemId: 'ps_auto_4', selectedAt: 'Jan 19, 2026 • 11:40 AM' },
  { id: 'KLU-109', studentId: 'KLU-109', studentName: 'Pooja Krishnan', studentEmail: '99220040109@klu.ac.in', problemId: 'ps_auto_6', selectedAt: 'Jan 19, 2026 • 01:12 PM' },
  { id: 'KLU-110', studentId: 'KLU-110', studentName: 'Zara Khan', studentEmail: '99220040110@klu.ac.in', problemId: 'ps_auto_7', selectedAt: 'Jan 19, 2026 • 02:55 PM' },
]

// Mirrors Firestore collection: `announcements` (Admin Portal only)
export const INITIAL_ANNOUNCEMENTS = [
  {
    id: 'ANN-1',
    title: 'Problem Statement Selection Is Now Open!',
    category: 'Registration',
    priority: 'high',
    published: true,
    date: 'Jan 18, 2026 • 09:00 AM',
    author: 'HackPortal Admin',
    message:
      'All eligible KLU students can sign in with their @klu.ac.in email ID and lock in one problem statement. Full problems close automatically.',
  },
  {
    id: 'ANN-2',
    title: 'Important: Final Submission Deadline',
    category: 'Deadline',
    priority: 'urgent',
    published: true,
    date: 'Jan 19, 2026 • 11:30 AM',
    author: 'Organizing Committee',
    message:
      'Submit your GitHub repository, pitch deck, and demo video using the submission link on your My Selection page before January 25, 2026 at 04:00 PM IST.',
  },
]

export const SELECTION_TREND = [
  { day: 'Day 1', selections: 1 },
  { day: 'Day 2', selections: 3 },
  { day: 'Day 3', selections: 5 },
  { day: 'Day 4', selections: 7 },
  { day: 'Day 5', selections: 8 },
  { day: 'Day 6', selections: 9 },
  { day: 'Today', selections: 10 },
]
