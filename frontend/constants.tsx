
import { Candidate } from './types';

export const CANDIDATES: Candidate[] = [
  {
    id: 1,
    name: "Bp. Bambang Susanto",
    number: 1,
    vision: "Mewujudkan RT yang Bersih, Hijau, dan Digital.",
    photoUrl: "https://picsum.photos/seed/candidate1/400/500"
  },
  {
    id: 2,
    name: "Ibu Siti Aminah",
    number: 2,
    vision: "Pemberdayaan Ekonomi Warga & Posyandu Aktif.",
    photoUrl: "https://picsum.photos/seed/candidate2/400/500"
  },
  {
    id: 3,
    name: "Bp. Agus Hermawan",
    number: 3,
    vision: "Keamanan Lingkungan 24 Jam & Sistem CCTV.",
    photoUrl: "https://picsum.photos/seed/candidate3/400/500"
  },
  {
    id: 4,
    name: "Ibu Rina Wijaya",
    number: 4,
    vision: "Harmonisasi Warga Melalui Kegiatan Sosial Terpadu.",
    photoUrl: "https://picsum.photos/seed/candidate4/400/500"
  }
];

export const STORAGE_KEYS = {
  VOTES: 'rt_election_votes',
  IS_LOCKED: 'rt_election_locked'
};
