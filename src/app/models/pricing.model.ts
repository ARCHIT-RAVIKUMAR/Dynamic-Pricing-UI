export interface SizeTierEntry {
  size: number;
  price: (number | string)[];
}

export interface AdditionalChargeSize {
  size_tier: number[];
  percentage: (number | string)[];
}

export interface AdditionalChargeVelcro {
  price: number[];
  size_tier: number[];
}

export interface AdditionalChargeStitch {
  over: number;
  every: number;
  price: number;
}

export interface AdditionalChargePressure {
  price: number[];
  size_tier: number[];
}

export interface AdditionalChargeColorOvercharge {
  over: number;
  price: number;
}

export interface AdditionalCharge {
  size?: AdditionalChargeSize;
  blunt_corners?: { price: number };
  square_corners?: { price: number };
  irregular_shape?: { percentage: number };
  metallic_merrow?: { price: number };
  metallic_thread?: { price: number };
  velcro_one_side?: AdditionalChargeVelcro;
  velcro_two_side?: AdditionalChargeVelcro;
  stitch_overcharge?: AdditionalChargeStitch;
  pressure_sensitive?: AdditionalChargePressure;
  sharp_round_corners?: { price: number };
  metallic_merrow_thread?: { price: number };
  no_of_color_overcharge?: AdditionalChargeColorOvercharge;
}

export interface FlatPricingSection {
  price: (number | string)[];
  discount: number;
  item_tier: number[];
}

export interface FrPricingSection {
  discount: number;
  item_tier: number[];
  size_tier: SizeTierEntry[];
  additional_charge: AdditionalCharge;
}

export interface RuiSections {
  fr: FrPricingSection;
  fancy: FlatPricingSection;
  hi_vis: FlatPricingSection;
  default: FlatPricingSection;
  inserts: FlatPricingSection;
  reflective: FlatPricingSection;
  fancy_inserts: FlatPricingSection;
  additional_charge: AdditionalCharge;
}

export interface PricingData {
  data: {
    embroidered_specials: {
      rui: RuiSections;
    };
  };
}

export type SectionKey = 'default' | 'inserts' | 'fancy' | 'hi_vis' | 'reflective' | 'fancy_inserts' | 'fr';

export interface ColumnTier {
  id: string;
  value: number;
}

export type CellValue = number | string;

export interface PricingRow {
  rowId: string;
  label: string;
  cells: CellValue[];
}

export interface SectionViewModel {
  key: SectionKey;
  label: string;
  columns: ColumnTier[];
  rows: PricingRow[];
  discount: number;
  additionalCharge?: AdditionalCharge;
  isFr: boolean;
}