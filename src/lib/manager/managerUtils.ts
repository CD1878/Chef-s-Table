export interface ReservationItem {
  id: string;
  guest_name: string;
  phone: string;
  email: string;
  start_time: string; // ISO
  party_size: number;
  area_name: string;
  table_numbers: string[];
  status: 'confirmed' | 'arrived' | 'no_show' | 'cancelled';
  notes_guest?: string;
  tags?: string[];
  allergies?: string[];
  visit_count?: number;
}

export function sortReservationsChronologically(list: ReservationItem[]): ReservationItem[] {
  return [...list].sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
}
