import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import type { ResourceType } from "./types";

type MciName = ComponentProps<typeof MaterialCommunityIcons>["name"];

const RESOURCE_ICON: Record<ResourceType | "ALL", MciName> = {
  ALL: "view-grid",
  ICU_BED: "bed",
  HDU_BED: "hospital-box",
  GENERAL_BED: "bed-outline",
  OXYGEN_BED: "gas-cylinder",
  VENTILATOR: "lungs",
  BLOOD: "water",
  ANTIVENOM: "snake",
  DIALYSIS: "water-pump",
};

/** Crisp vector icon for a resource type (replaces the small emoji). */
export function ResourceIcon({
  type,
  size = 20,
  color,
}: {
  type: ResourceType | "ALL";
  size?: number;
  color: string;
}) {
  return <MaterialCommunityIcons name={RESOURCE_ICON[type]} size={size} color={color} />;
}

export { Ionicons, MaterialCommunityIcons };
