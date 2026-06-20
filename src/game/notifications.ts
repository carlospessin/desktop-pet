import { PetState, STAT_KEYS, STAT_LABELS } from "./types";
import { CRITICAL_THRESHOLD } from "./engine";

const COOLDOWN_KEY = "no-excuse-pet-notif-cooldown";
const COOLDOWN_MS = 30 * 60 * 1000; // não repete o aviso da mesma stat por 30min

export async function ensureNotificationPermission(): Promise<boolean> {
  if (!("Notification" in window)) return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;
  const result = await Notification.requestPermission();
  return result === "granted";
}

function getCooldowns(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(COOLDOWN_KEY) ?? "{}");
  } catch {
    return {};
  }
}

function setCooldown(key: string, when: number) {
  const cooldowns = getCooldowns();
  cooldowns[key] = when;
  localStorage.setItem(COOLDOWN_KEY, JSON.stringify(cooldowns));
}

/** Verifica as stats e dispara notificação nativa se alguma estiver crítica. */
export function maybeNotify(state: PetState) {
  if (state.isDead || state.isSleeping) return;
  if (!("Notification" in window) || Notification.permission !== "granted") return;

  const now = Date.now();
  const cooldowns = getCooldowns();

  for (const key of STAT_KEYS) {
    if (state.stats[key] > CRITICAL_THRESHOLD) continue;
    const last = cooldowns[key] ?? 0;
    if (now - last < COOLDOWN_MS) continue;

    new Notification(`${state.name} precisa de você`, {
      body: `${STAT_LABELS[key]} está baixa. Dá uma olhada nele!`,
      silent: false,
    });
    setCooldown(key, now);
  }
}
