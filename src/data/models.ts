export type Resource = 'dashboard' | 'grades' | 'announcements';
export type Lesson = { course: string; details: string; time: string };
export type Grade = {
  course: string; code: string; grade: string; assessment: string;
  hours: string; date: string; lecturer: string; semester: string;
};
export type AnnouncementLink = { label: string; url: string };
export type Announcement = { title: string; author: string; body: string; links: AnnouncementLink[] };
export type DashboardData = { kind: 'dashboard'; schedule: Lesson[] };
export type GradesData = { kind: 'grades'; grades: Grade[] };
export type AnnouncementsData = { kind: 'announcements'; announcements: Announcement[] };
export type ResourceData = DashboardData | GradesData | AnnouncementsData;
export type DataByResource = { dashboard: DashboardData; grades: GradesData; announcements: AnnouncementsData };
