import type { MessageKey } from "./i18n";
import type { Facility, ResourceType, Status } from "./types";

/** Translation keys for labels that come from data (resource, status, facility type, helpline). */
export const RESOURCE_KEY: Record<ResourceType, MessageKey> = {
  ICU_BED: "icu",
  HDU_BED: "hdu",
  GENERAL_BED: "general",
  OXYGEN_BED: "oxygen",
  VENTILATOR: "ventilator",
  BLOOD: "blood",
  ANTIVENOM: "antivenom",
  DIALYSIS: "dialysis",
};

export const STATUS_KEY: Record<Status, MessageKey> = {
  AVAILABLE: "available",
  LOW: "fewLeft",
  FULL: "full",
  UNKNOWN: "notUpdated",
};

export const TYPE_KEY: Record<Facility["type"], MessageKey> = {
  GOVT_HOSPITAL: "govt",
  PRIVATE_HOSPITAL: "privateHospital",
  MEDICAL_COLLEGE: "medCollege",
  BLOOD_BANK: "bloodBank",
  CHC: "chc",
};

export const HELP_KEY: Record<string, MessageKey> = {
  "108": "helpAmbulance",
  "112": "helpEmergency",
  "1800116117": "helpPoison",
  "104": "helpBlood",
};
