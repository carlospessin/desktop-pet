import { PetAppearance, PetState, Mood, STAT_KEYS } from "./types";

// ---- Configuração de balanceamento ----------------------------------
// Tudo aqui é "por hora real". Ajuste à vontade pra deixar o jogo
// mais leniente ou mais punitivo.

export const DECAY_PER_HOUR = {
  satiety: 9, // fica com fome rápido
  energy: 5,
  hygiene: 4,
  happiness: 6,
} as const;

export const SLEEP_ENERGY_RECOVERY_PER_HOUR = 30;
export const SLEEP_OTHER_DECAY_MULTIPLIER = 0.35; // dormindo, as outras stats decaem mais devagar
export const WORK_COINS_PER_HOUR = 12;
export const STARTING_COINS = 10;
export const DEFAULT_PET_APPEARANCE: PetAppearance = {
  skinColor: "#8FBF7F",
  eyeColor: "#222222",
};

export const CRITICAL_THRESHOLD = 12; // abaixo disso, a stat é considerada crítica
export const NEGLECT_HOURS_TO_DEATH = 18; // horas acumuladas em estado crítico até "morrer"

export const ACTION_EFFECTS = {
  feed: { satiety: 38, energy: -2 },
  play: { happiness: 28, energy: -12, hygiene: -8, satiety: -5 },
  clean: { hygiene: 100 },
} as const;

const MS_PER_HOUR = 1000 * 60 * 60;

export function createNewPet(name = "Pixel", appearance: PetAppearance = DEFAULT_PET_APPEARANCE): PetState {
  const now = Date.now();
  return {
    name,
    appearance,
    stats: { satiety: 80, energy: 80, hygiene: 90, happiness: 80 },
    isSleeping: false,
    isWorking: false,
    coins: STARTING_COINS,
    initialCoinsGranted: true,
    isDead: false,
    bornAt: now,
    lastUpdate: now,
    neglectHours: 0,
  };
}

function clamp(value: number): number {
  return Math.max(0, Math.min(100, value));
}

/**
 * Avança o estado do bichinho de `state.lastUpdate` até `now`, aplicando
 * decaimento proporcional ao tempo real passado (inclusive enquanto o
 * app estava fechado). Chame isso sempre que carregar o save e a cada
 * tick do loop principal.
 */
export function applyElapsedTime(state: PetState, now: number = Date.now()): PetState {
  if (state.isDead) return state;

  const elapsedHours = Math.max(0, (now - state.lastUpdate) / MS_PER_HOUR);
  if (elapsedHours <= 0) return state;

  const stats = { ...state.stats };
  const coins = state.isWorking ? state.coins + WORK_COINS_PER_HOUR * elapsedHours : state.coins;

  if (state.isSleeping) {
    stats.energy = clamp(stats.energy + SLEEP_ENERGY_RECOVERY_PER_HOUR * elapsedHours);
    stats.satiety = clamp(stats.satiety - DECAY_PER_HOUR.satiety * SLEEP_OTHER_DECAY_MULTIPLIER * elapsedHours);
    stats.hygiene = clamp(stats.hygiene - DECAY_PER_HOUR.hygiene * SLEEP_OTHER_DECAY_MULTIPLIER * elapsedHours);
    stats.happiness = clamp(stats.happiness - DECAY_PER_HOUR.happiness * SLEEP_OTHER_DECAY_MULTIPLIER * elapsedHours);

    // acorda sozinho quando a energia enche
    if (stats.energy >= 99) {
      state = { ...state, isSleeping: false };
    }
  } else {
    stats.satiety = clamp(stats.satiety - DECAY_PER_HOUR.satiety * elapsedHours);
    stats.energy = clamp(stats.energy - DECAY_PER_HOUR.energy * elapsedHours);
    stats.hygiene = clamp(stats.hygiene - DECAY_PER_HOUR.hygiene * elapsedHours);
    stats.happiness = clamp(stats.happiness - DECAY_PER_HOUR.happiness * elapsedHours);
  }

  const anyCritical = STAT_KEYS.some((key) => stats[key] <= CRITICAL_THRESHOLD);
  const neglectHours = anyCritical ? state.neglectHours + elapsedHours : Math.max(0, state.neglectHours - elapsedHours);

  const isDead = neglectHours >= NEGLECT_HOURS_TO_DEATH;

  return {
    ...state,
    stats,
    coins,
    neglectHours,
    isDead,
    lastUpdate: now,
  };
}

export function feed(state: PetState): PetState {
  if (state.isDead || state.isSleeping) return state;
  return adjustStats(state, ACTION_EFFECTS.feed);
}

export function play(state: PetState): PetState {
  if (state.isDead || state.isSleeping) return state;
  return adjustStats(state, ACTION_EFFECTS.play);
}

export function clean(state: PetState): PetState {
  if (state.isDead) return state;
  return adjustStats(state, ACTION_EFFECTS.clean);
}

export function toggleSleep(state: PetState): PetState {
  if (state.isDead) return state;
  const isSleeping = !state.isSleeping;
  return { ...state, isSleeping, isWorking: isSleeping ? false : state.isWorking, lastUpdate: Date.now() };
}

export function toggleWork(state: PetState): PetState {
  if (state.isDead || state.isSleeping) return state;
  return { ...state, isWorking: !state.isWorking, lastUpdate: Date.now() };
}

export function buySleepHour(state: PetState): PetState {
  if (state.isDead || state.coins < 1 || state.stats.energy >= 100) return state;

  const energy = clamp(state.stats.energy + SLEEP_ENERGY_RECOVERY_PER_HOUR);
  return {
    ...state,
    stats: { ...state.stats, energy },
    coins: state.coins - 1,
    isSleeping: energy >= 99 ? false : state.isSleeping,
    lastUpdate: Date.now(),
  };
}

function adjustStats(state: PetState, deltas: Partial<Record<keyof PetState["stats"], number>>): PetState {
  const stats = { ...state.stats };
  for (const key of STAT_KEYS) {
    if (deltas[key] !== undefined) {
      stats[key] = clamp(stats[key] + (deltas[key] as number));
    }
  }
  return { ...state, stats, lastUpdate: Date.now() };
}

export function getMood(state: PetState): Mood {
  if (state.isDead) return "dead";
  if (state.isSleeping) return "sleeping";
  if (state.isWorking) return "working";

  const { satiety, energy, hygiene, happiness } = state.stats;
  const lowest = Math.min(satiety, energy, hygiene, happiness);

  if (state.neglectHours > NEGLECT_HOURS_TO_DEATH * 0.6) return "sick";
  if (lowest === satiety && satiety <= CRITICAL_THRESHOLD) return "hungry";
  if (lowest === energy && energy <= CRITICAL_THRESHOLD) return "tired";
  if (lowest === hygiene && hygiene <= CRITICAL_THRESHOLD) return "dirty";
  if (lowest === happiness && happiness <= CRITICAL_THRESHOLD) return "sad";
  if (happiness >= 75 && satiety >= 60 && energy >= 60 && hygiene >= 60) return "happy";
  return "idle";
}

export function getMoodMessage(mood: Mood, name: string): string {
  switch (mood) {
    case "happy":
      return `${name} está se sentindo ótimo!`;
    case "hungry":
      return `${name} está com fome...`;
    case "tired":
      return `${name} está exausto.`;
    case "dirty":
      return `${name} precisa de um banho.`;
    case "sad":
      return `${name} parece triste. Que tal brincar?`;
    case "sick":
      return `${name} está mal cuidado há um tempo. Cuidado!`;
    case "working":
      return `${name} estÃ¡ trabalhando.`;
    case "sleeping":
      return `${name} está dormindo...`;
    case "dead":
      return `${name} não resistiu à negligência.`;
    default:
      return `${name} está bem.`;
  }
}
