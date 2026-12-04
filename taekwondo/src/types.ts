export interface Grade {
  id: string;
  name: string;
  rank: number;
  beltColor: string;
  stripeColor: string | null;
}

export interface Member {
  id: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  phone: string;
  address: string;
  fatherName: string;
  motherName: string;
  photo: string;
}

export interface GradeHistory {
  id: string;
  memberId: string;
  gradeId: string;
  obtainedAt: string;
  gradeName: string;
  beltColor: string;
  stripeColor: string | null;
  rank: number;
}

export interface MemberNote {
  id: string;
  memberId: string;
  content: string;
  createdAt: string;
}

export interface Tul {
  id: string;
  name: string;
  grade: string;
  gradeRank: number;
  tulNumber: number;
  movementCount: number;
  beltColor: string;
  summary: string;
  meaning: string;
  techniques: string;
  remember: string;
}

export interface TheoryNote {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClubEvent {
  id: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  details: string;
}

export interface TrainingDay {
  id: string;
  date: string;
  title: string;
  notes: string;
  exercises: TrainingExercise[];
}

export interface TrainingExercise {
  id: string;
  trainingDayId: string;
  title: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  details: string;
  completed: boolean;
}

export interface TrainingAttendanceMember {
  memberId: string;
  firstName: string;
  lastName: string;
  phone: string;
  photo: string;
  currentGrade: string | null;
  present: boolean;
  tracked: boolean;
}

export interface MemberAttendance {
  trainingDayId: string;
  date: string;
  trainingTitle: string;
  present: boolean;
}

export type MemberInput = Omit<Member, 'id'>;
export type GradeInput = Omit<Grade, 'id'>;
export type TulInput = Omit<Tul, 'id'>;
export type ClubEventInput = Omit<ClubEvent, 'id'>;
export type TrainingDayInput = Omit<TrainingDay, 'id' | 'exercises'>;
export type TrainingExerciseInput = Omit<TrainingExercise, 'id'>;
