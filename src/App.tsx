import { useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import Pet from "./components/Pet";
import StatBar from "./components/StatBar";
import { PetState, STAT_KEYS, STAT_LABELS } from "./game/types";
import {
  applyElapsedTime,
  buySleepHour,
  clean,
  createNewPet,
  DEFAULT_PET_APPEARANCE,
  feed,
  getMood,
  getMoodMessage,
  play,
  SLEEP_ENERGY_RECOVERY_PER_HOUR,
  toggleSleep,
  toggleWork,
} from "./game/engine";
import { clearGame, loadGame, saveGame } from "./game/storage";
import { ensureNotificationPermission, maybeNotify } from "./game/notifications";
import "./App.css";

const TICK_MS = 1000;
const MINUTES_PER_HOUR = 60;

function init(): PetState {
  const saved = loadGame();
  const base = saved ?? createNewPet();
  return applyElapsedTime(base, Date.now());
}

function formatEnergyTimeRemaining(energy: number): string {
  const missingEnergy = Math.max(0, 100 - energy);
  const totalMinutes = Math.ceil((missingEnergy / SLEEP_ENERGY_RECOVERY_PER_HOUR) * MINUTES_PER_HOUR);

  if (totalMinutes <= 0) return "Energia quase completa.";

  const hours = Math.floor(totalMinutes / MINUTES_PER_HOUR);
  const minutes = totalMinutes % MINUTES_PER_HOUR;

  if (hours <= 0) return `Energia completa em ${minutes} min.`;
  if (minutes <= 0) return `Energia completa em ${hours} h.`;
  return `Energia completa em ${hours} h ${minutes} min.`;
}

export default function App() {
  const [state, setState] = useState<PetState>(init);
  const [showActions, setShowActions] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showNewPetForm, setShowNewPetForm] = useState(false);
  const [showShop, setShowShop] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [showWallet, setShowWallet] = useState(false);
  const [newPetName, setNewPetName] = useState("Pixel");
  const [newPetSkinColor, setNewPetSkinColor] = useState(DEFAULT_PET_APPEARANCE.skinColor);
  const [newPetEyeColor, setNewPetEyeColor] = useState(DEFAULT_PET_APPEARANCE.eyeColor);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Pede permissão de notificação uma vez, ao abrir.
  useEffect(() => {
    ensureNotificationPermission();
  }, []);

  // Loop principal: avança o tempo, salva e checa notificações.
  useEffect(() => {
    const id = setInterval(() => {
      setState((prev) => {
        const next = applyElapsedTime(prev, Date.now());
        saveGame(next);
        maybeNotify(next);
        return next;
      });
    }, TICK_MS);
    return () => clearInterval(id);
  }, []);

  // Salva também quando a janela for fechada/escondida.
  useEffect(() => {
    const handler = () => saveGame(stateRef.current);
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);

  function runAction(fn: (s: PetState) => PetState) {
    setState((prev) => {
      const next = fn(prev);
      saveGame(next);
      return next;
    });
  }

  function handleNewPet() {
    clearGame();
    const name = newPetName.trim() || "Pixel";
    const fresh = createNewPet(name, {
      skinColor: newPetSkinColor,
      eyeColor: newPetEyeColor,
    });
    saveGame(fresh);
    setState(fresh);
  }

  function handleNewPetFromSettings() {
    handleNewPet();
    setShowNewPetForm(false);
    setShowSettings(false);
  }

  function handleHide() {
    invoke("hide_window").catch(() => {
      // fora do Tauri (ex: navegador em modo dev) isso falha silenciosamente
    });
  }

  function handleQuit() {
    invoke("quit_app").catch(() => {});
  }

  function handleWindowDrag(event: React.MouseEvent<HTMLDivElement>) {
    if (event.button !== 0) return;

    const target = event.target as HTMLElement;
    if (target.closest("button, [data-no-window-drag]")) return;

    getCurrentWindow().startDragging().catch(() => {
      // fora do Tauri (ex: navegador em modo dev) isso falha silenciosamente
    });
  }

  function handleStatsToggle(event: React.MouseEvent<HTMLDivElement>) {
    event.preventDefault();
    setShowStats((visible) => !visible);
  }

  const mood = getMood(state);
  const isPreviewingNewPet = showSettings && showNewPetForm;
  const previewName = isPreviewingNewPet ? newPetName.trim() || "Pixel" : state.name;
  const previewAppearance = isPreviewingNewPet
    ? { skinColor: newPetSkinColor, eyeColor: newPetEyeColor }
    : state.appearance;
  const message = getMoodMessage(mood, previewName);
  const sleepTimeRemaining = state.isSleeping ? formatEnergyTimeRemaining(state.stats.energy) : null;

  return (
    <div className="app-card" onMouseDown={handleWindowDrag} onContextMenu={handleStatsToggle}>
      <div className="title-bar">
        <span className="title-bar-name" data-tauri-drag-region>
          {previewName}
        </span>
        <div className="title-bar-actions">
          <button className="icon-btn" onClick={handleHide} title="Minimizar para a bandeja">
            –
          </button>
          <button className="icon-btn" onClick={handleQuit} title="Fechar">
            ×
          </button>
        </div>
      </div>

      <div className="pet-area">
        <div
          className="pet-toggle"
          data-no-window-drag
          onClick={() => setShowActions((visible) => !visible)}
        >
          <Pet
            mood={mood}
            skinColor={previewAppearance.skinColor}
            eyeColor={previewAppearance.eyeColor}
          />
          <div className="pet-tooltip">
            <p className="mood-message">{message}</p>
            {sleepTimeRemaining && <p className="sleep-timer">{sleepTimeRemaining}</p>}
          </div>
        </div>

        <button
          className="shop-btn"
          type="button"
          title="Loja"
          data-no-window-drag
          onClick={() => setShowShop((visible) => !visible)}
        >
          <span className="shop-icon" aria-hidden="true" />
        </button>

        {showShop && (
          <div className="shop-popover" data-no-window-drag>
            <span className="shop-title">Loja</span>
            <button
              className="shop-buy-btn"
              onClick={() => runAction(buySleepHour)}
              disabled={state.coins < 1 || state.stats.energy >= 100 || state.isDead}
            >
              Sono +1h
            </button>
            <span className="shop-price">1 moeda</span>
          </div>
        )}

        <button
          className="wallet-btn"
          type="button"
          title="Carteira"
          data-no-window-drag
          onClick={() => setShowWallet((visible) => !visible)}
        >
          <span className="wallet-icon" aria-hidden="true" />
        </button>

        {showWallet && (
          <div className="wallet-popover" data-no-window-drag>
            <span className="wallet-label">Moedas</span>
            <span className="wallet-amount">{Math.floor(state.coins)}</span>
          </div>
        )}

        <button
          className="chest-btn"
          type="button"
          title="Configurações"
          onClick={() => setShowSettings((visible) => !visible)}
        >
          <span className="chest-icon" aria-hidden="true">
            <span className="chest-lid" />
            <span className="chest-body" />
            <span className="chest-lock" />
          </span>
        </button>
      </div>

      {showSettings && (
        <div className="settings-panel" data-no-window-drag>
          <button
            className="settings-btn settings-toggle"
            onClick={() => setShowNewPetForm((visible) => !visible)}
          >
            {showNewPetForm ? "Ocultar novo pet" : "Novo pet"}
          </button>
          {showNewPetForm && (
            <div className="new-pet-form">
              <label className="settings-field">
                <span>Nome</span>
                <input
                  className="settings-input"
                  value={newPetName}
                  maxLength={16}
                  onChange={(event) => setNewPetName(event.target.value)}
                />
              </label>
              <label className="settings-field color-field">
                <span>Pele</span>
                <input
                  className="settings-color"
                  type="color"
                  value={newPetSkinColor}
                  onChange={(event) => setNewPetSkinColor(event.target.value)}
                />
              </label>
              <label className="settings-field color-field">
                <span>Olhos</span>
                <input
                  className="settings-color"
                  type="color"
                  value={newPetEyeColor}
                  onChange={(event) => setNewPetEyeColor(event.target.value)}
                />
              </label>
              <button className="settings-btn" onClick={handleNewPetFromSettings}>
                Criar pet
              </button>
            </div>
          )}
          <button className="settings-btn" onClick={handleHide}>
            Minimizar
          </button>
          <button className="settings-btn danger" onClick={handleQuit}>
            Fechar
          </button>
        </div>
      )}

      {showStats && (
        <div className="stats">
          {STAT_KEYS.map((key) => (
            <StatBar key={key} label={STAT_LABELS[key]} value={state.stats[key]} />
          ))}
        </div>
      )}

      {state.isDead ? (
        <div className="game-over">
          <button className="action-btn primary" onClick={handleNewPet}>
            Começar de novo
          </button>
        </div>
      ) : showActions ? (
        <div className="actions">
          <button className="action-btn" onClick={() => runAction(feed)} disabled={state.isSleeping}>
            Alimentar
          </button>
          <button className="action-btn" onClick={() => runAction(play)} disabled={state.isSleeping}>
            Brincar
          </button>
          <button className="action-btn" onClick={() => runAction(clean)}>
            Limpar
          </button>
          <button className="action-btn" onClick={() => runAction(toggleWork)} disabled={state.isSleeping}>
            {state.isWorking ? "Parar" : "Trabalhar"}
          </button>
          <button className="action-btn" onClick={() => runAction(toggleSleep)}>
            {state.isSleeping ? "Acordar" : "Dormir"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
