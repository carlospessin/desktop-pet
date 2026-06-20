import { DEFAULT_PET_APPEARANCE, STARTING_COINS } from "./engine";
import { PetState } from "./types";

const STORAGE_KEY = "no-excuse-pet-save-v1";

export function saveGame(state: PetState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error("Falha ao salvar o jogo:", err);
  }
}

export function loadGame(): PetState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PetState>;
    const initialCoinsGranted = parsed.initialCoinsGranted ?? false;
    return {
      ...parsed,
      name: parsed.name ?? "Pixel",
      appearance: parsed.appearance ?? DEFAULT_PET_APPEARANCE,
      stats: parsed.stats ?? { satiety: 80, energy: 80, hygiene: 90, happiness: 80 },
      isSleeping: parsed.isSleeping ?? false,
      isWorking: parsed.isWorking ?? false,
      coins: initialCoinsGranted ? parsed.coins ?? STARTING_COINS : (parsed.coins ?? 0) + STARTING_COINS,
      initialCoinsGranted: true,
      isDead: parsed.isDead ?? false,
      bornAt: parsed.bornAt ?? Date.now(),
      lastUpdate: parsed.lastUpdate ?? Date.now(),
      neglectHours: parsed.neglectHours ?? 0,
    };
  } catch (err) {
    console.error("Falha ao carregar o save:", err);
    return null;
  }
}

export function clearGame(): void {
  localStorage.removeItem(STORAGE_KEY);
}
