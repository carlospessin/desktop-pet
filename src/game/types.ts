// Tipos centrais do jogo. Mudar uma stat aqui propaga pra UI, engine e storage.

export type StatKey = "satiety" | "energy" | "hygiene" | "happiness";

export const STAT_KEYS: StatKey[] = ["satiety", "energy", "hygiene", "happiness"];

export const STAT_LABELS: Record<StatKey, string> = {
  satiety: "Fome",
  energy: "Energia",
  hygiene: "Higiene",
  happiness: "Felicidade",
};

export type Mood =
  | "idle"
  | "happy"
  | "hungry"
  | "tired"
  | "dirty"
  | "sad"
  | "sick"
  | "working"
  | "sleeping"
  | "dead";

export interface PetAppearance {
  skinColor: string;
  eyeColor: string;
}

export interface PetState {
  name: string;
  appearance: PetAppearance;
  stats: Record<StatKey, number>; // 0-100, 100 = ótimo
  isSleeping: boolean;
  isWorking: boolean;
  coins: number;
  initialCoinsGranted: boolean;
  isDead: boolean;
  bornAt: number; // epoch ms
  lastUpdate: number; // epoch ms - última vez que o tempo foi processado
  neglectHours: number; // horas acumuladas com alguma stat crítica (zerada)
}

export interface ActionResult {
  state: PetState;
  message?: string;
}
