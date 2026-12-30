// Request/response shapes for the route handlers in app/api.
// Kept separate from the handlers so client components can import them
// without pulling server-only code into the bundle.
import type { TelegramUser } from "telegram-login-button";
import type { ModuleWithClassDB } from "./db";
import type { FullInfo, HalfInfo } from "./swap";
import type {
  BasicResponse,
  ClassOverview,
  ClassSwapRequest,
  ModuleCodeLessonType,
} from "./types";
import { RankingChoice } from "../lib/rankings";

// /api/import
export interface Data {
  selectedClasses: ModuleCodeLessonType;
  totalModuleCodeLessonTypeMap: ModuleCodeLessonType;
  moduleOrder: string[];
}

export type ImportResponseData = {
  success: boolean;
  error?: string;
  data?: Data;
};

// /api/modules
export type ModulesResponseData = {
  success: boolean;
  error?: string;
  data?: ModuleCodeLessonType;
};

// /api/swap/[swapId]
export type GetSwapClassesData = {
  drawnClasses: ClassOverview[];
  swap: ClassSwapRequest;
  currentClassInfo: FullInfo;
  desiredClasses: FullInfo[];
  desiredModules: HalfInfo[];
  isInternalSwap: boolean; // true when the moduleCode and lessonType are the same, and there is only one desired moduleCode/LessonType combi
};

export type SpecificSwapResponseData = {
  error?: string;
  success: boolean;
  data?: GetSwapClassesData | TelegramUser[];
};

// /api/swap
export type SwapData = {
  openSwaps: GetSwapClassesData[];
};

export type GetSwapDataResponse = {
  success: boolean;
  data?: SwapData;
  error?: string;
};

// /api/swap/getClasses
export type GroupedByClassNo = {
  [classNo: string]: ModuleWithClassDB[];
};

export type GetClassesResponse = {
  success: boolean;
  error?: string;
  data?: GroupedByClassNo;
};

// /api/swap/request-specific
export interface RequestSwapResponseData extends Omit<BasicResponse, "data"> {
  data?: any;
}

// /api/users/login
export type LoginResponse = {
  success: boolean;
  data?: TelegramUser;
  error?: string;
};

// /api/rankings
export type RankingResponse = {
  success: boolean;
  error?: string;
  data?: { saved: boolean };
};

// /api/rankings/demand
export type ClassDemand = {
  moduleCode: string;
  lessonType: string;
  classNo: string;
  people: number; // browsers that ranked this class
  inTop3: number;
  averageRank: number;
};

export type DemandResponse = {
  success: boolean;
  error?: string;
  data?: {
    round: number;
    totalRankings: number;
    classes: ClassDemand[];
    rankings: RankingChoice[][]; // The raw rankings, for debugging. Never include browser IDs or other sensitive info.
  };
};

// /api/classes
export type ClassSize = {
  moduleCode: string;
  lessonType: string;
  classNo: string;
  size: number;
};

export type ClassSizesResponse = {
  success: boolean;
  error?: string;
  data?: ClassSize[];
};
