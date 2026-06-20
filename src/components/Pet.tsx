import { Mood } from "../game/types";
import "./Pet.css";

interface PetProps {
  mood: Mood;
  skinColor: string;
  eyeColor: string;
}

// Cor do corpo varia um pouco com o humor, só pra dar feedback visual extra.
const BODY_COLOR: Partial<Record<Mood, string>> = {
  dead: "#9C9C9C",
};

export default function Pet({ mood, skinColor, eyeColor }: PetProps) {
  const bodyColor = BODY_COLOR[mood] ?? skinColor;
  const bodyClass = ["pet-body", mood === "sleeping" ? "pet-breathing" : "pet-bounce", mood === "dead" ? "pet-dead" : ""].join(" ").trim();

  return (
    <div className="pet-stage" aria-label={`Bichinho, humor: ${mood}`}>
      <svg viewBox="0 0 200 200" width="140" height="140">
        {/* sombra */}
        <ellipse cx="100" cy="178" rx="46" ry="8" fill="rgba(0,0,0,0.15)" />

        {/* corpo */}
        <g className={bodyClass} style={{ transformOrigin: "100px 110px" }}>
          <ellipse cx="100" cy="105" rx="58" ry="52" fill={bodyColor} stroke="#3d3d3a" strokeWidth="3" />

          {/* sujeira (estado "dirty") */}
          {mood === "dirty" && (
            <>
              <circle cx="70" cy="120" r="6" fill="#6B4F2A" opacity="0.6" />
              <circle cx="130" cy="100" r="5" fill="#6B4F2A" opacity="0.6" />
              <circle cx="110" cy="140" r="4" fill="#6B4F2A" opacity="0.5" />
            </>
          )}

          <Face mood={mood} eyeColor={eyeColor} />
        </g>

        {/* zzz quando dormindo */}
        {mood === "sleeping" && (
          <text x="148" y="62" className="pet-zzz" fontSize="22" fill="#3d3d3a">
            z
          </text>
        )}

        {/* lápide quando morto */}
        {mood === "dead" && (
          <text x="100" y="105" textAnchor="middle" fontSize="34" fill="#5c5c5a">
            ✕ ✕
          </text>
        )}
      </svg>
    </div>
  );
}

function Face({ mood, eyeColor }: { mood: Mood; eyeColor: string }) {
  if (mood === "dead") return null;

  if (mood === "sleeping") {
    return (
      <>
        <path d="M75 100 q10 8 20 0" stroke={eyeColor} strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M105 100 q10 8 20 0" stroke={eyeColor} strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M90 128 q10 6 20 0" stroke={eyeColor} strokeWidth="3" fill="none" strokeLinecap="round" />
      </>
    );
  }

  const eyeShape = mood === "sad" || mood === "sick" ? "droopy" : "open";
  const mouth = (() => {
    switch (mood) {
      case "happy":
        return "M82 130 q18 18 36 0";
      case "hungry":
        return "M85 132 q15 -10 30 0";
      case "sad":
        return "M85 134 q15 -10 30 0";
      case "sick":
        return "M88 132 q12 4 24 0";
      case "tired":
        return "M88 130 q12 2 24 0";
      case "dirty":
        return "M85 128 q15 6 30 0";
      default:
        return "M88 128 q12 8 24 0";
    }
  })();

  return (
    <>
      {eyeShape === "open" ? (
        <>
          <circle cx="82" cy="95" r="6" fill={eyeColor} />
          <circle cx="118" cy="95" r="6" fill={eyeColor} />
        </>
      ) : (
        <>
          <path d="M76 92 q6 8 12 0" stroke={eyeColor} strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M112 92 q6 8 12 0" stroke={eyeColor} strokeWidth="3" fill="none" strokeLinecap="round" />
        </>
      )}

      {mood === "tired" && (
        <>
          <path d="M73 86 q9 -4 18 0" stroke={eyeColor} strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M109 86 q9 -4 18 0" stroke={eyeColor} strokeWidth="2" fill="none" strokeLinecap="round" />
        </>
      )}

      <path d={mouth} stroke={eyeColor} strokeWidth="3" fill="none" strokeLinecap="round" />

      {mood === "sick" && (
        <ellipse cx="100" cy="115" rx="14" ry="6" fill="#7FBF6F" opacity="0.7" />
      )}
    </>
  );
}
