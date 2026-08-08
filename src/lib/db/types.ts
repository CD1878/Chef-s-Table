export interface Client {
  id: string; // e.g. 'flos-deli'
  name: string;
  brand: Record<string, any>;
  locale: string;
  plan: string;
  kitchen_id?: string;
  created_at?: string;
}

export interface Venue {
  id: string;
  client_id: string;
  name: string;
  timezone: string; // e.g. 'Europe/Amsterdam'
  address?: string;
  house_knowledge?: Record<string, any>;
  created_at?: string;
}

export interface Area {
  id: string;
  venue_id: string;
  name: string; // 'Binnen', 'Terras'
  online_bookable: boolean;
  created_at?: string;
}

export interface Table {
  id: string;
  area_id: string;
  venue_id: string;
  number: string;
  min_seats: number;
  max_seats: number;
  combinable_with: string[];
  active: boolean;
  created_at?: string;
}

export interface OpeningWindow {
  id: string;
  venue_id: string;
  weekday: number; // 0=Sun, 1=Mon, ..., 6=Sat
  open_time: string; // '12:00'
  close_time: string; // '22:00'
  service_type: 'lunch' | 'diner';
  valid_from?: string;
  valid_to?: string;
  created_at?: string;
}

export interface Closure {
  id: string;
  venue_id: string;
  date_from: string; // ISO timestamptz
  date_to: string; // ISO timestamptz
  reason?: string;
  created_at?: string;
}

export interface Policy {
  id: string;
  venue_id: string;
  dining_duration_min: number;
  buffer_min: number; // Turnaround buffer time between seatings
  max_concurrent_guests: number;
  group_threshold: number;
  waitlist_enabled: boolean;
  reconfirm_hours_before: number;
  updated_at?: string;
}

export interface Guest {
  id: string;
  client_id: string;
  name: string;
  email: string;
  phone: string;
  language: string;
  preferences?: Record<string, any>;
  allergies: string[];
  tags: string[];
  no_show_score: number;
  visit_count: number;
  last_visit?: string;
  created_at?: string;
}

export type ReservationStatus = 'pending' | 'confirmed' | 'arrived' | 'no_show' | 'cancelled' | 'waitlist';

export interface Reservation {
  id: string;
  venue_id: string;
  guest_id: string;
  start_time: string; // ISO timestamptz
  end_time: string; // ISO timestamptz
  party_size: number;
  area_pref?: string;
  status: ReservationStatus;
  table_ids: string[];
  source: 'widget' | 'whatsapp' | 'walkin' | 'phone' | 'kitchen_campaign';
  notes_guest?: string;
  notes_internal?: string;
  risk_score?: number;
  campaign_id?: string;
  created_at?: string;
}

export interface WaitlistEntry {
  id: string;
  venue_id: string;
  guest_id: string;
  date: string;
  window_start: string;
  window_end: string;
  party_size: number;
  status: 'waiting' | 'offered' | 'accepted' | 'expired' | 'cancelled';
  offered_at?: string;
  expires_at?: string;
  created_at?: string;
}

export interface Message {
  id: string;
  reservation_id: string;
  channel: 'email' | 'whatsapp';
  direction: 'inbound' | 'outbound';
  template?: string;
  status: string;
  sent_at?: string;
}

export interface AiAction {
  id: string;
  venue_id: string;
  actor: 'ai' | 'owner';
  function_name: string;
  params: Record<string, any>;
  result: Record<string, any>;
  confirmation_class: 'green' | 'orange' | 'red';
  undone: boolean;
  explanation: string;
  created_at?: string;
}

export interface ProactiveCard {
  id: string;
  venue_id: string;
  type: string;
  payload: Record<string, any>;
  status: 'open' | 'accepted' | 'dismissed' | 'expired';
  created_at?: string;
}
