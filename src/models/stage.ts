import { CustomCountry } from './custom_country';
import { Costs, Transportation, Validable } from './other_models';
import { PlaceToVisit } from './place';

export interface Stage {
  id: number;
  title: string;
  country: CustomCountry | null;
  scheduled_start_time: string;
  scheduled_end_time: string;
  duration_days: number;
  costs: Costs;
  position: number;
  transportations: Transportation[];
  accommodation: Accommodation;
  activities?: Activity[];
  placesToVisit?: PlaceToVisit[];
  currentStage?: boolean;
}

export interface StageValues {
  title: string;
  country: string;
  scheduled_start_time: string | null;
  scheduled_end_time: string | null;
  duration_days: number;
  budget: number;
  spent_money: number;
  accommodation_place: string;
  accommodation_costs: number;
  accommodation_booked: boolean;
  accommodation_latitude: number | undefined;
  accommodation_longitude: number | undefined;
  accommodation_link: string;
  position: number | null;
}

export interface StageFormValues {
  title: Validable<string>;
  country: Validable<string>;
  scheduled_start_time: Validable<string | null>;
  scheduled_end_time: Validable<string | null>;
  duration_days: Validable<number>;
  budget: Validable<number>;
  spent_money: Validable<number>;
  accommodation_place: Validable<string>;
  accommodation_costs: Validable<number>;
  unconvertedAmount: Validable<string>;
  accommodation_booked: Validable<boolean>;
  accommodation_latitude: Validable<number | undefined>;
  accommodation_longitude: Validable<number | undefined>;
  accommodation_link: Validable<string>;
  position: Validable<number>;
}

export interface Accommodation {
  place: string;
  costs: number;
  booked: boolean;
  link: string;
  latitude: number;
  longitude: number;
}

export interface Activity {
  id?: number;
  name: string;
  description: string;
  costs: number;
  unconvertedAmount?: string;
  booked: boolean;
  place: string;
  latitude: number | undefined;
  longitude: number | undefined;
  link: string;
}

export interface ActivityFormValues {
  name: Validable<string>;
  description: Validable<string>;
  costs: Validable<number>;
  unconvertedAmount: Validable<string>;
  booked: Validable<boolean>;
  place: Validable<string>;
  latitude: Validable<number | undefined>;
  longitude: Validable<number | undefined>;
  link: Validable<string>;
}
