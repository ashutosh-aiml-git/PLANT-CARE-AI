export type NavSection =
  | 'home'
  | 'scanner'
  | 'doctor'
  | 'my-plants'
  | 'library'
  | 'care'
  | 'dashboard';

export type HealthStatus = 'Healthy' | 'Needs Attention' | 'Critical';

export type ReminderType =
  | 'Watering'
  | 'Fertilizing'
  | 'Repotting'
  | 'Sunlight'
  | 'Pruning';

export type PlantCategory =
  | 'Tropical'
  | 'Foliage & Fern'
  | 'Succulent & Arid'
  | 'Low Light';

export type CareDifficulty = 'Beginner' | 'Moderate' | 'Collector';

export type SvgSpecimenKind =
  | 'pothos'
  | 'zz-plant'
  | 'peace-lily'
  | 'boston-fern'
  | 'aloe-vera'
  | 'rubber-tree';

export interface UserPlant {
  id: string;
  name: string;
  species: string;
  location: string;
  imageUrl?: string;
  specimenKind?: SvgSpecimenKind;
  healthStatus: HealthStatus;
  healthScore: number;
  wateringIntervalDays: number;
  sunlightRequirement: string;
  lastWatered: string; // ISO date YYYY-MM-DD
  nextWatering: string; // ISO date YYYY-MM-DD
  favorite: boolean;
  notes: string;
  heightCm: number;
  wateringHistory: string[]; // ISO dates
}

export interface CareReminder {
  id: string;
  plantId: string;
  plantName: string;
  type: ReminderType;
  dueDate: string; // ISO date YYYY-MM-DD
  timeLabel: string;
  notes: string;
  completed: boolean;
  completedAt?: string;
  snoozedCount: number;
}

export interface GrowthJournalEntry {
  id: string;
  plantId: string;
  plantName: string;
  date: string; // ISO date YYYY-MM-DD
  heightCm: number;
  newLeavesCount: number;
  healthScore: number;
  notes: string;
  imageUrl?: string;
  specimenKind?: SvgSpecimenKind;
}

export interface LibraryPlant {
  id: string;
  commonName: string;
  scientificName: string;
  category: PlantCategory;
  difficulty: CareDifficulty;
  sunlight: string;
  wateringFrequency: string;
  wateringIntervalDays: number;
  humidity: string;
  temperature: string;
  soilMix: string;
  petFriendly: boolean;
  overview: string;
  commonIssues: string[];
  imageUrl?: string;
  specimenKind?: SvgSpecimenKind;
}

export interface ScanReport {
  id: string;
  isDemo: boolean;
  timestamp: string;
  imagePreviewUrl: string;
  plantName: string;
  scientificName: string;
  healthScore: number;
  healthStatus: HealthStatus;
  detectedIssue: string;
  confidenceScore: number;
  symptomsDetected: string[];
  possibleCauses: string[];
  treatmentRecommendations: string[];
  preventionTips: string[];
  recommendedWateringDays: number;
  recommendedSunlight: string;
}

export interface DoctorDiagnosisRequest {
  plantName: string;
  symptoms: string[];
  description: string;
  imagePreviewUrl?: string;
}

export interface DoctorDiagnosisResult {
  id: string;
  isDemo: boolean;
  timestamp: string;
  summaryTitle: string;
  severity: HealthStatus;
  possibleCauses: {
    cause: string;
    likelihoodLabel: 'High Match' | 'Moderate Match' | 'Secondary Factor';
    likelihoodPercent: number;
    explanation: string;
  }[];
  immediateTreatments: string[];
  environmentAdjustments: string[];
  preventiveCare: string[];
  suggestedReminder: {
    type: ReminderType;
    notes: string;
    daysFromNow: number;
  };
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  isDemo?: boolean;
}

export interface UserProfile {
  name: string;
  email: string;
  location: string;
  experienceLevel: 'Beginner' | 'Intermediate' | 'Botanical Enthusiast';
  remindersEnabled: boolean;
}

export interface ToastNotification {
  id: string;
  title: string;
  message?: string;
  variant: 'success' | 'info' | 'warning';
}

export type CanopyPreset = 'emerald-rainforest' | 'moonlit-fern' | 'deep-moss';

