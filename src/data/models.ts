export type Resource = 'dashboard' | 'grades' | 'announcements' | 'week';
export type Lesson = { course: string; details: string; time: string };
export type Grade = {
  course: string; code: string; grade: string; assessment: string;
  hours: string; date: string; lecturer: string; semester: string;
};
export type AnnouncementLink = { label: string; url: string };
export type Announcement = { title: string; author: string; body: string; links: AnnouncementLink[] };
export type FeedItem = { title: string; details: string; due: string };
export type Feed = 'marks' | 'tasks' | 'tests' | 'offers' | 'news' | 'notices';
export type DashboardData = { kind: 'dashboard'; schedule: Lesson[]; feeds?: Partial<Record<Feed, FeedItem[]>> };
export type GradesData = { kind: 'grades'; grades: Grade[] };
export type AnnouncementsData = { kind: 'announcements'; announcements: Announcement[] };
export type WeeklyLesson = { date: string; course: string; code: string; start: string; end: string; room: string; group: string; classType: string; remote: boolean };
export type WeeklyData = { kind: 'week'; weekStart: string; lessons: WeeklyLesson[] };
export type ResourceData = DashboardData | GradesData | AnnouncementsData | WeeklyData;
export type DataByResource = { dashboard: DashboardData; grades: GradesData; announcements: AnnouncementsData; week: WeeklyData };
