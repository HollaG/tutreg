import { LessonType } from "./modules";

export type HalfInfo = {
  moduleCode: string;
  lessonType: LessonType;
};

export type FullInfo = HalfInfo & {
  classNo: string;
  isTA?: boolean;
};
