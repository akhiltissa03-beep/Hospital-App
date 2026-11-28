export type ResourceType =
  | "ICU_BED"
  | "HDU_BED"
  | "GENERAL_BED"
  | "OXYGEN_BED"
  | "VENTILATOR"
  | "BLOOD"
  | "ANTIVENOM"
  | "DIALYSIS";

export type Status = "AVAILABLE" | "LOW" | "FULL" | "UNKNOWN";

export const RESOURCES: Record<ResourceType, { label: string; icon: string }> = {
  ICU_BED: { label: "ICU Bed", icon: "🛏️" },
  HDU_BED: { label: "HDU Bed", icon: "🏥" },
  GENERAL_BED: { label: "General Bed", icon: "🛌" },
  OXYGEN_BED: { label: "Oxygen Bed", icon: "💨" },
  VENTILATOR: { label: "Ventilator", icon: "🫁" },
  BLOOD: { label: "Blood", icon: "🩸" },
  ANTIVENOM: { label: "Antivenom", icon: "🐍" },
  DIALYSIS: { label: "Dialysis", icon: "💧" },
};

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export const HELPLINES = [
  { label: "Ambulance", number: "108" },
  { label: "Emergency", number: "112" },
  { label: "Poison Helpline", number: "1800116117" },
  { label: "Blood Helpline", number: "104" },
];

export interface InventoryItem {
  resourceType: ResourceType;
  subType?: string;
  total: number;
  available: number;
  lastUpdatedAt: string;
  status: Status;
}

export interface Facility {
  id: string;
  name: string;
  type: "GOVT_HOSPITAL" | "PRIVATE_HOSPITAL" | "MEDICAL_COLLEGE" | "BLOOD_BANK" | "CHC";
  verified: boolean;
  lat: number;
  lng: number;
  address: string;
  phone: string;
  altPhone?: string;
  inventory: InventoryItem[];
  distanceKm: number | null;
}

export const TYPE_LABEL: Record<Facility["type"], string> = {
  GOVT_HOSPITAL: "Govt Hospital",
  PRIVATE_HOSPITAL: "Private Hospital",
  MEDICAL_COLLEGE: "Medical College",
  BLOOD_BANK: "Blood Bank",
  CHC: "Community Health Centre",
};
