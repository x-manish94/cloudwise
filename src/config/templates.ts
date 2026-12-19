import { HOURS_PER_DAY } from "@/config/params";

export type TemplateId = "college-erp" | "food-delivery" | "flat";

export interface TrafficTemplate {
  id: TemplateId;
  name: string;
  description: string;
  /** Exactly 24 hourly requests-per-second (req/s) values, hour 0 to hour 23. */
  rps: readonly number[];
}

export const TRAFFIC_TEMPLATES: readonly TrafficTemplate[] = [
  {
    id: "college-erp",
    name: "College ERP",
    description: "Low overnight load, sharp peaks at 9-11 AM and around 2 PM.",
    // Hours:  0   1   2   3   4   5   6   7    8    9   10   11   12   13   14   15   16  17  18  19  20  21  22  23
    rps: [
      15, 10, 8, 8, 10, 15, 25, 50, 120, 260, 320, 280, 140, 110, 240, 190, 130, 80, 55, 40,
      35, 30, 22, 18,
    ],
  },
  {
    id: "food-delivery",
    name: "Food delivery",
    description: "Lunch surge (12-2 PM) and heavy dinner peak (7-10 PM).",
    // Hours:  0   1   2   3   4   5   6   7   8   9  10   11   12   13   14   15   16   17   18   19   20   21   22   23
    rps: [
      45, 25, 15, 10, 10, 12, 20, 35, 55, 70, 90, 140, 290, 310, 220, 110, 95, 130, 210, 360,
      420, 380, 270, 110,
    ],
  },
  {
    id: "flat",
    name: "Flat",
    description: "Steady, predictable traffic across all 24 hours.",
    rps: Array.from({ length: HOURS_PER_DAY }, () => 120),
  },
] as const;

export const DEFAULT_TEMPLATE_ID: TemplateId = "college-erp";

export function getTemplateById(id: TemplateId): TrafficTemplate {
  return TRAFFIC_TEMPLATES.find((t) => t.id === id) ?? TRAFFIC_TEMPLATES[0];
}
