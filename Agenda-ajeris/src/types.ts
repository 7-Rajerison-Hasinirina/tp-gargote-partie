export type TaskKind = 'lesson' | 'assignment' | 'personal';
export type TaskStatus = 'todo' | 'done';

export interface Subject {
  id: string;
  name: string;
  credits: number;
  semester: string;
}

export interface StudyTask {
  id: string;
  subjectId: string;
  title: string;
  kind: TaskKind;
  status: TaskStatus;
  deadline: string;
  durationMinutes: number;
  photoAttached?: boolean;
  audioAttached?: boolean;
  audioDurationSeconds?: number;
  completedAt?: string;
}

export interface AppData {
  subjects: Subject[];
  tasks: StudyTask[];
  remindersEnabled: boolean;
}

export interface SubjectInput {
  name: string;
  credits: number;
  semester: string;
}

export interface TaskInput {
  subjectId: string;
  title: string;
  kind: TaskKind;
  status: TaskStatus;
  deadline: string;
  durationMinutes: number;
}
