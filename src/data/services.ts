import type { MessageKey } from '../i18n/messages.ts';

type Destination = { label: MessageKey } & ({ route: '/' | '/timetable' | '/grades' | '/announcements' } | { url: string });
type Service = { id: string; title: MessageKey; group: 'home' | 'learning' | 'student' | 'remaining'; icon: 'grid-outline' | 'sparkles-outline' | 'book-outline' | 'document-text-outline' | 'school-outline' | 'calendar-outline' | 'documents-outline' | 'people-outline' | 'clipboard-outline' | 'briefcase-outline' | 'globe-outline' | 'ribbon-outline' | 'help-circle-outline' | 'download-outline' | 'mail-outline' | 'bulb-outline' | 'person-add-outline'; destinations: Destination[] };
const portal = (path: string) => `https://gakko.pjwstk.edu.pl${path}`;

/** Observed sidebar destinations, not inferred endpoints. Nothing is fetched or submitted by this directory. */
export const services: Service[] = [
  { id: 'dashboard', title: 'dashboard', group: 'home', icon: 'grid-outline', destinations: [{ label: 'dashboard', route: '/' }] },
  { id: 'bonsai', title: 'bonsai', group: 'home', icon: 'sparkles-outline', destinations: [{ label: 'bonsai', url: portal('/chat') }] },
  { id: 'edux', title: 'edux', group: 'learning', icon: 'book-outline', destinations: [{ label: 'courseList', url: portal('/edux') }, { label: 'announcements', route: '/announcements' }] },
  { id: 'regulations', title: 'studentRegulations', group: 'learning', icon: 'document-text-outline', destinations: [{ label: 'studentRegulations', url: portal('/docs/regulamin_dla_studentw_wmtko.pdf') }] },
  { id: 'deanery', title: 'deanery', group: 'student', icon: 'school-outline', destinations: [
    { label: 'gradeHistory', route: '/grades' }, { label: 'personalData', url: portal('/deanery/personal-data') }, { label: 'contactDetails', url: portal('/deanery/contact-details') },
    { label: 'studentCard', url: portal('/deanery/student-cards/student-card') }, { label: 'studiesHistory', url: portal('/deanery/studies-history') },
    { label: 'resultsReport', url: portal('/deanery/results-report') }, { label: 'curriculum', url: portal('/deanery/curriculum') },
    { label: 'fees', url: portal('/deanery/fees') }, { label: 'invoice', url: portal('/deanery/invoice') }, { label: 'obligations', url: portal('/deanery/obligations') },
  ] },
  { id: 'classes', title: 'myClasses', group: 'student', icon: 'people-outline', destinations: [{ label: 'weeklyTimetable', route: '/timetable' }] },
  { id: 'petitions', title: 'petitions', group: 'student', icon: 'documents-outline', destinations: [{ label: 'submittedPetitions', url: portal('/petitions/student/submitted') }, { label: 'archive', url: portal('/petitions/student/archive') }, { label: 'regulations', url: portal('/petitions/regulations') }] },
  { id: 'appointments', title: 'appointments', group: 'student', icon: 'calendar-outline', destinations: [{ label: 'currentAppointments', url: portal('/appointment-registration/list') }, { label: 'archive', url: portal('/appointment-registration/archive-list') }] },
  { id: 'survey', title: 'teachingSurvey', group: 'student', icon: 'clipboard-outline', destinations: [{ label: 'teachingSurvey', url: portal('/ankieta-dydaktyczna') }] },
  { id: 'internships', title: 'internships', group: 'student', icon: 'briefcase-outline', destinations: [{ label: 'internships', url: portal('/internships/student') }] },
  { id: 'mobility', title: 'internationalMobility', group: 'student', icon: 'globe-outline', destinations: [{ label: 'myApplications', url: portal('/international-exchange/applications') }] },
  { id: 'diploma', title: 'diplomaExamination', group: 'student', icon: 'ribbon-outline', destinations: [{ label: 'myTheses', url: portal('/diploma-examination/theses/student') }, { label: 'thesisReviews', url: portal('/diploma-examination/reviews/student') }, { label: 'clearanceSlips', url: portal('/diploma-examination/clearance-slips/student') }, { label: 'defenses', url: portal('/diploma-examination/defenses/student') }] },
  { id: 'schedule', title: 'scheduleService', group: 'remaining', icon: 'calendar-outline', destinations: [{ label: 'weeklyTimetable', route: '/timetable' }, { label: 'generalSchedule', url: 'https://planzajec.pjwstk.edu.pl/PlanOgolny.aspx' }, { label: 'groupSchedule', url: 'https://planzajec.pjwstk.edu.pl/PlanGrupy.aspx' }, { label: 'personalSchedule', url: 'https://planzajec.pjwstk.edu.pl/TwojPlan.aspx' }] },
  { id: 'helpdesk', title: 'helpdesk', group: 'remaining', icon: 'help-circle-outline', destinations: [{ label: 'issueList', url: portal('/helpdesk') }, { label: 'archive', url: portal('/helpdesk/archived-issues') }] },
  { id: 'software', title: 'software', group: 'remaining', icon: 'download-outline', destinations: [{ label: 'software', url: 'https://software.pjwstk.edu.pl/' }] },
  { id: 'email', title: 'email', group: 'remaining', icon: 'mail-outline', destinations: [{ label: 'email', url: 'https://mail.google.com/a/pjwstk.edu.pl' }] },
  { id: 'suggester', title: 'suggester', group: 'remaining', icon: 'bulb-outline', destinations: [{ label: 'suggester', url: 'https://suggester.pja.edu.pl/' }] },
  { id: 'recruitment', title: 'recruitment', group: 'remaining', icon: 'person-add-outline', destinations: [{ label: 'recruitment', url: 'https://rekrutacja.pjwstk.edu.pl/' }] },
];
