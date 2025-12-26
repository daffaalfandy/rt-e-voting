
import { Candidate } from './types';

export const CANDIDATES: Candidate[] = [
  {
    id: "cand_001",
    name: "Bapak Dedi",
    description: "Pensiunan PNS, pengalaman administrasi"
  },
  {
    id: "cand_002",
    name: "Ibu Siti",
    description: "Kader PKK, fokus pada kesejahteraan RT"
  },
  {
    id: "cand_003",
    name: "Pak Ahmad",
    description: "Wiraswasta, berpengalaman dalam keuangan"
  },
  {
    id: "cand_004",
    name: "Mbak Rina",
    description: "Guru, berdedikasi untuk komunitas"
  }
];

export const STORAGE_KEYS = {
  VOTES: 'rt_election_votes',
  IS_LOCKED: 'rt_election_locked',
  CLIENT_ID: 'rt_client_id'
};

