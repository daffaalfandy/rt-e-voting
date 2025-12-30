// Immutable candidates data
export const CANDIDATES = [
  {
    id: "cand_001",
    name: "01. Mas Ucup",
    description: "Visi: RT yang harmonis, sejahtera, dan gotong royong.\n\nMisi:\n1. Pelayanan cepat dan transparan untuk warga.\n2. Perkuat gotong royong dan kerja bakti.\n3. Dukung kegiatan sosial dan keagamaan.\n4. Tingkatkan keamanan dan kebersihan lingkungan.",
  },
  {
    id: "cand_002",
    name: "02. Mas Sahid",
    description: "Visi: Lestari Budaya, Lingkungan dan Keharmonisan\n\nMisi: Meningkatkan semangat gotong royong demi memupuk tali silaturahmi antar warga",
  },
  {
    id: "cand_003",
    name: "03. Mas Sigit",
    description: "Visi: RT yang sejahtera, aman, dan berdaya saing.\n\nMisi:\n1. Pelayanan warga cepat dan responsif.\n2. Tingkatkan kebersihan dan keamanan lingkungan.\n3. Dukung kegiatan ekonomi dan UMKM warga.\n4. Perkuat gotong royong dan solidaritas warga.",
  },
  {
    id: "cand_004",
    name: "04. Mas Prayit",
    description: "Foto calon belum tersedia. Silakan hubungi panitia untuk informasi lengkap.",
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
