// Immutable candidates data
export const CANDIDATES = [
  {
    id: "cand_001",
    name: "Bapak Dedi",
    description: "Pensiunan PNS, pengalaman administrasi",
  },
  {
    id: "cand_002",
    name: "Ibu Siti",
    description: "Kader PKK, fokus pada kesejahteraan RT",
  },
  {
    id: "cand_003",
    name: "Pak Ahmad",
    description: "Wiraswasta, berpengalaman dalam keuangan",
  },
  {
    id: "cand_004",
    name: "Mbak Rina",
    description: "Guru, berdedikasi untuk komunitas",
  },
];

// Database paths - use /data in Docker, ./data in development
const isDocker = process.env.NODE_ENV === "production";
export const DB_DIR = isDocker ? "/data" : "./data";
export const DB_PATH = `${DB_DIR}/rt_election.db`;

// API config
export const API_PORT = process.env.PORT || 3001;
export const API_VERSION = "0.1.0";

// Storage keys (for consistency with frontend constants)
export const STORAGE_KEYS = {
  VOTES: "rt_election_votes",
  IS_LOCKED: "rt_election_locked",
};
