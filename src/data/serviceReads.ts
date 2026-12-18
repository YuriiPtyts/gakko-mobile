export const servicePaths = {
  studentSchedule: '/apiv2/api/student-schedule/week',
  attendance: '/apiv2/api/attendance/student/semester-classes',
  assessmentRules: '/apiv2/api/assessment-rules/student/classes?page=1&pageSize=25',
  petitionManuals: '/apiv2/api/petitions/submit/init', appointmentOffices: '/apiv2/api/appointment-registrations/deaneries',
  internshipStudies: '/apiv2/api/internships/students/studies', helpTopics: '/helpdesk/new-issue',
  courseList: '/edux', personalData: '/deanery/personal-data', contactDetails: '/deanery/contact-details',
  studiesHistory: '/deanery/studies-history', curriculum: '/deanery/curriculum', invoice: '/deanery/invoice',
  obligations: '/deanery/obligations', issueList: '/helpdesk', archivedIssues: '/helpdesk/archived-issues',
  resultsReport: '/apiv2/api/deanery/oy/semester-registrations',
  fees: '/apiv2/api/payments/get-summary', charges: '/apiv2/api/payments/get-charges', payments: '/apiv2/api/payments/get-payments',
  submittedPetitions: '/apiv2/api/petitions/my/submitted?pageNumber=1&pageSize=10',
  archivedPetitions: '/apiv2/api/petitions/my/archive?pageNumber=1&pageSize=10',
  regulations: '/apiv2/api/petitions/regulations',
  currentAppointments: '/apiv2/api/appointment-registrations/appointments/current-for-student',
  teachingSurvey: '/apiv2/api/ankieta-dydaktyczna/pending', internships: '/apiv2/api/internships/progress',
  myTheses: '/apiv2/api/diploma-examination/theses/student', thesisReviews: '/apiv2/api/diploma-examination/reviews/student',
  clearanceSlips: '/apiv2/api/diploma-examination/clearance-slips/student', defenses: '/apiv2/api/diploma-examination/defenses/student',
} as const;
export type Reader = keyof typeof servicePaths;
export type AttendanceCounts = { classId: number; present: number; absent: number; excused: number; cancelled: number; marked: number; total: number | null };
export type Meeting = { type: string; group: string; date: string; savedDate?: string; time: string; room: string; upcoming?: number };
export type CourseModule = 'materials' | 'tests';
export type ScheduleQuery = { search: string; type: 2 | 3 } | { week: string; target?: { type: 2 | 3; id: number } };
export type ServiceRow = { title: string; details: string; portrait?: string; attendance?: AttendanceCounts; meeting?: Meeting; ruleId?: number;
  targetId?: number; slot?: { date: string; start: string; end: string; building: string; room: string; group: string };
  courseId?: number; badge?: string; folder?: string; score?: string; path?: string; results?: { path: string; label: string }[] };
export type ServiceData = { kind: Reader; rows: ServiceRow[] };
