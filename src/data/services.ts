import type Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import type { MessageKey } from '../i18n/messages.ts';
import type { Reader } from './serviceReads.ts';
import type { SavedPage } from './localFile.ts';

export type Destination = { label: MessageKey } & (
  { route: '/' | '/timetable' | '/grades' | '/announcements' } | { reader: Reader } |
  { unavailable: 'noReader' | 'separateAccess' } | { document: 'rules' | 'guide' | 'card' } | { saved: SavedPage }
);
type Service = { id: string; title: MessageKey; group: 'home' | 'learning' | 'student' | 'remaining'; icon: ComponentProps<typeof Ionicons>['name']; destinations: Destination[] };
const read = (reader: Reader & MessageKey): Destination => ({ reader, label: reader });
const unavailable = (label: MessageKey, separate = false): Destination => ({ label, unavailable: separate ? 'separateAccess' : 'noReader' });

export const services: Service[] = [
  { id: 'dashboard', title: 'dashboard', group: 'home', icon: 'grid-outline', destinations: [{ label: 'dashboard', route: '/' }] },
  { id: 'bonsai', title: 'bonsai', group: 'home', icon: 'sparkles-outline', destinations: [{ label: 'localGuide', document: 'guide' }] },
  { id: 'edux', title: 'edux', group: 'learning', icon: 'book-outline', destinations: [read('courseList'), { label: 'announcements', route: '/announcements' }] },
  { id: 'regulations', title: 'studentRegulations', group: 'learning', icon: 'document-text-outline', destinations: [{ label: 'studentRegulations', document: 'rules' }] },
  { id: 'deanery', title: 'deanery', group: 'student', icon: 'school-outline', destinations: [
    read('personalData'), read('contactDetails'), { label: 'studentCard', document: 'card' },
    read('studiesHistory'), read('resultsReport'), { label: 'gradeHistory', route: '/grades' }, read('curriculum'),
    read('fees'), read('charges'), read('payments'), read('invoice'), read('obligations'),
  ] },
  { id: 'classes', title: 'myClasses', group: 'student', icon: 'people-outline', destinations: [{ label: 'weeklyTimetable', route: '/timetable' }, read('attendance'), read('assessmentRules')] },
  { id: 'student-schedule', title: 'studentSchedule', group: 'student', icon: 'calendar-number-outline', destinations: [read('studentSchedule')] },
  { id: 'petitions', title: 'petitions', group: 'student', icon: 'documents-outline', destinations: [read('petitionManuals'), read('submittedPetitions'), { label: 'archive', reader: 'archivedPetitions' }, read('regulations')] },
  { id: 'appointments', title: 'appointments', group: 'student', icon: 'calendar-outline', destinations: [read('appointmentOffices'), read('currentAppointments'), unavailable('archive')] },
  { id: 'survey', title: 'teachingSurvey', group: 'student', icon: 'clipboard-outline', destinations: [read('teachingSurvey')] },
  { id: 'internships', title: 'internships', group: 'student', icon: 'briefcase-outline', destinations: [read('internships'), read('internshipStudies')] },
  { id: 'mobility', title: 'internationalMobility', group: 'student', icon: 'globe-outline', destinations: [unavailable('myApplications')] },
  { id: 'diploma', title: 'diplomaExamination', group: 'student', icon: 'ribbon-outline', destinations: [read('myTheses'), read('thesisReviews'), read('clearanceSlips'), read('defenses')] },
  { id: 'schedule', title: 'scheduleService', group: 'remaining', icon: 'calendar-outline', destinations: [read('studentSchedule'), { label: 'weeklyTimetable', route: '/timetable' }, unavailable('generalSchedule', true)] },
  { id: 'helpdesk', title: 'helpdesk', group: 'remaining', icon: 'help-circle-outline', destinations: [read('helpTopics'), read('issueList'), { label: 'archive', reader: 'archivedIssues' }] },
  { id: 'software', title: 'software', group: 'remaining', icon: 'download-outline', destinations: [unavailable('software')] },
  { id: 'email', title: 'email', group: 'remaining', icon: 'mail-outline', destinations: [unavailable('email', true)] },
  { id: 'suggester', title: 'suggester', group: 'remaining', icon: 'bulb-outline', destinations: [unavailable('suggester')] },
  { id: 'recruitment', title: 'recruitment', group: 'remaining', icon: 'person-add-outline', destinations: [unavailable('recruitment', true)] },
];

// Rendered tables are available in browser exports, not through the native GET transport.
const saved = (page: SavedPage): Destination => ({ label: page, saved: page });
export const webServices = services.map(service => {
  if (service.id === 'mobility') return { ...service, destinations: [saved('exchangeCalls'), saved('myApplications')] };
  if (service.id === 'appointments') return { ...service, destinations: service.destinations.map(d => d.label === 'archive' ? saved('appointmentArchive') : d) };
  if (service.id === 'deanery') return { ...service, destinations: service.destinations.flatMap(d => d.label === 'studentCard' ? [d, saved('cardRequirements')] : [d]) };
  return service;
});
