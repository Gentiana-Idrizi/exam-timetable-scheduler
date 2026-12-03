export type Role = "admin" | "staff" | "student";

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: Role;
  studentCode: string | null;
  phone?: string | null;
  birthplace?: string | null;
  faculty?: string | null;
  program?: string | null;
  studyYear?: number | null;
  academicTitle?: string | null;
  department?: string | null;
  createdAt?: string;
  courses?: string[];
}

export interface ProfileInput {
  name?: string;
  phone?: string;
  birthplace?: string;
  faculty?: string;
  program?: string;
  studyYear?: number | null;
  academicTitle?: string;
  department?: string;
  studentCode?: string | null;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface Course {
  code: string;
  name: string;
  program: string;
  year: number;
  students: number;
}

export interface CourseNode extends Course {
  degree: number;
}

export interface GraphEdge {
  source: string;
  target: string;
  weight: number;
}

export interface DSaturStep {
  index: number;
  node: string;
  color: number;
  saturation: number;
  degree: number;
  uncoloredDegree: number;
  neighborColors: number[];
  tiedWith: string[];
  reason: "saturation" | "degree" | "name";
  explanation: string;
}

export interface AlgorithmResult {
  algorithm: string;
  slots: number;
  timeMs: number;
  colors: Record<string, number>;
  valid: boolean;
  conflicts: number;
  steps?: DSaturStep[];
}

export interface TimetableSlot {
  slot: number;
  label: string;
  date: string;
  weekday: string;
  time: string;
  courses: Course[];
}

export interface GraphStats {
  students: number;
  courses: number;
  enrollments: number;
  edges: number;
  density: number;
  maxDegree: number;
}

export interface VisualData {
  stats: GraphStats;
  graph: { nodes: CourseNode[]; edges: GraphEdge[] };
  results: {
    dsatur: AlgorithmResult & { steps: DSaturStep[] };
    greedy: AlgorithmResult;
    welshPowell: AlgorithmResult;
  };
  timetable: TimetableSlot[];
}

export interface SolveParams {
  courses: number;
  students: number;
  programs: number;
  years: number;
  seed: number;
  startDate?: string;
}

export interface SolveResponse extends VisualData {
  params: SolveParams & { startDate: string; times: string[] };
}

export interface Batch {
  id: number;
  source: "csv" | "generator";
  fileName: string | null;
  students: number;
  courses: number;
  enrollments: number;
  createdAt: string;
  createdBy: string | null;
}

export interface GraphResponse extends VisualData {
  batch: Batch;
}

export interface DataSummary {
  batch: Batch | null;
  publishedBatchId?: number | null;
  courses: Course[];
  history: Batch[];
}

export interface ImportReport {
  fileName: string;
  dataRows: number;
  imported: number;
  duplicates: number;
  merged: { code: string; name: string; codes: string[] }[];
  errorCount: number;
  errors: { line: number; message: string }[];
  hasHeader: boolean;
  delimiter: string;
}

export type Algorithm = "dsatur" | "greedy" | "welsh-powell";

export interface ScheduleSummary {
  id: number;
  batchId: number;
  algorithm: Algorithm;
  status: "draft" | "published";
  slots: number;
  timeMs: number;
  startDate: string | null;
  times: string[];
  excludedDates: string[];
  onePerDay: boolean;
  days: number | null;
  firstDate: string | null;
  lastDate: string | null;
  createdAt: string;
  publishedAt: string | null;
  createdBy: string | null;
  dataset: {
    source: "csv" | "generator";
    fileName: string | null;
    students: number;
    courses: number;
    enrollments: number;
  };
}

export interface ScheduleDetail extends ScheduleSummary {
  timetable: TimetableSlot[];
  validation: { valid: boolean; conflicts: number; unassigned: number; edges: number; sameDayConflicts: number };
}

export interface BenchmarkAlgo {
  avgSlots: number;
  minSlots: number;
  maxSlots: number;
  avgTimeMs: number;
  allValid: boolean;
}

export interface BenchmarkRow {
  courses: number;
  students: number;
  enrollments: number;
  edges: number;
  density: number;
  repeats: number;
  dsatur: BenchmarkAlgo;
  greedy: BenchmarkAlgo;
  welshPowell: BenchmarkAlgo;
  dsaturBetterThanGreedy: number;
}

export interface BenchmarkResponse {
  rows: BenchmarkRow[];
  repeats: number;
  totalMs: number;
  phpVersion: string;
}

export interface Health {
  ok: boolean;
  php: string;
  db: { status: string; tables?: number; admins?: number; message?: string };
}

export interface Holiday {
  date: string;
  name: string;
}

export type PublishedResponse =
  | { published: false; message: string }
  | { published: true; schedule: ScheduleDetail; myCourses: string[] | null; studentCode: string | null };
