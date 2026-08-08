import { Table, OpeningWindow, Closure, Policy, Reservation } from '../db/types';

export interface AvailabilityRequest {
  venue_id: string;
  date: string; // 'YYYY-MM-DD'
  party_size: number;
  area_pref?: string; // e.g. 'Terras', 'Binnen'
  requested_time?: string; // '19:00'
}

export interface TableCombination {
  table_ids: string[];
  table_numbers: string[];
  total_max_seats: number;
  total_min_seats: number;
  area_id: string;
}

export interface AvailableSlot {
  start_time: string; // ISO timestamptz
  end_time: string; // ISO timestamptz (start_time + dining_duration_min)
  buffer_end_time: string; // ISO timestamptz (end_time + buffer_min)
  table_combination: TableCombination;
  available: boolean;
  block_reason?: string;
  machine_explanation: {
    code: 'AVAILABLE' | 'CLOSED_ON_DATE' | 'OUTSIDE_OPENING_HOURS' | 'PACING_LIMIT_EXCEEDED' | 'TABLE_UNAVAILABLE' | 'BUFFER_OVERLAP';
    details: string;
  };
}

export interface VenueContext {
  timezone: string; // e.g. 'Europe/Amsterdam'
  tables: Table[];
  opening_windows: OpeningWindow[];
  closures: Closure[];
  policy: Policy;
  existing_reservations: Reservation[];
}

export interface AvailabilityResult {
  date: string;
  party_size: number;
  is_open: boolean;
  close_reason?: string;
  available_slots: AvailableSlot[];
  alternatives: {
    other_times: string[]; // ISO timestamptz strings
    other_days?: string[];
    waitlist_recommended: boolean;
  };
}
