import { useState } from 'react';
import useGameStore from '../store/gameStore';

function abilityModifier(score) {
  const mod = Math.floor((score - 10) / 2);
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

function HpBar({ current, max }) {
  const pct = max > 0 ? Math.min((current / max) * 100, 100) : 0;

  // Green -> Yellow -> Red based on percentage
  let barColor = '#2ecc71'; // heal-green
  if (pct <= 50) barColor = '#e74c3c'; // hp-red
  else if (pct <= 75) barColor = '#f5a623'; // gold/yellow

  return (
    <div className="w-full">
      <div className="flex justify-between text-sm mb-1">
        <span className="text-parchment">HP</span>
        <span className="text-parchment-light font-semibold">
          {current}/{max}
        </span>
      </div>
      <div className="w-full h-3 bg-dark-bg rounded-full overflow-hidden border border-parchment-dark/30">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${pct}%`, backgroundColor: barColor }}
        />
      </div>
    </div>
  );
}

function TypeBadge({ type }) {
  const colors = {
    player: 'bg-accent-blue/20 text-accent-blue',
    monster: 'bg-hp-red/20 text-hp-red',
    npc: 'bg-gold/20 text-gold',
  };

  return (
    <span
      className={`text-xs font-semibold px-2 py-0.5 rounded uppercase tracking-wide ${
        colors[type] || colors.npc
      }`}
    >
      {type || 'npc'}
    </span>
  );
}

function StatBox({ label, value }) {
  return (
    <div className="flex flex-col items-center bg-dark-bg rounded px-4 py-2 border border-parchment-dark/20">
      <span className="text-parchment-dark text-xs uppercase tracking-wide">{label}</span>
      <span className="text-parchment-light text-lg font-semibold">{value}</span>
    </div>
  );
}

function AbilityScore({ name, score }) {
  return (
    <div className="flex flex-col items-center bg-dark-bg rounded p-2 border border-parchment-dark/20">
      <span className="text-parchment-dark text-xs uppercase tracking-wide font-semibold">
        {name}
      </span>
      <span className="text-parchment-light text-lg font-semibold">{score}</span>
      <span className="text-gold text-sm">({abilityModifier(score)})</span>
    </div>
  );
}

function LabeledRow({ label, value }) {
  if (!value || (Array.isArray(value) && value.length === 0)) return null;
  const display = Array.isArray(value) ? value.join(', ') : value;

  return (
    <div className="py-2 border-b border-parchment-dark/20">
      <span className="text-parchment-dark text-xs uppercase tracking-wide font-semibold">
        {label}:
      </span>
      <span className="text-parchment-light text-sm ml-2">{display}</span>
    </div>
  );
}

function TextSection({ title, content }) {
  if (!content) return null;

  return (
    <div className="py-3 border-b border-parchment-dark/20">
      <h4 className="font-display text-gold-dim text-sm mb-1">{title}</h4>
      <p className="text-parchment text-sm whitespace-pre-wrap">{content}</p>
    </div>
  );
}

function FullStatBlock({ token }) {
  const stats = token.stats || {};
  const abilities = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];

  return (
    <div className="flex flex-col gap-4">
      {/* Header: Name + Type Badge */}
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-gold text-xl">{token.name}</h2>
        <TypeBadge type={token.type} />
      </div>

      {/* Subtitle: Race, Class, Level */}
      {(stats.race || stats.class || stats.level) && (
        <p className="text-parchment text-sm -mt-2">
          {[stats.race, stats.class, stats.level && `Level ${stats.level}`]
            .filter(Boolean)
            .join(' \u00b7 ')}
        </p>
      )}

      {/* HP Bar */}
      {stats.hpCurrent !== undefined && stats.hpMax !== undefined && (
        <HpBar current={stats.hpCurrent} max={stats.hpMax} />
      )}

      {/* AC and Speed */}
      {(stats.ac !== undefined || stats.speed !== undefined) && (
        <div className="flex gap-3">
          {stats.ac !== undefined && <StatBox label="AC" value={stats.ac} />}
          {stats.speed !== undefined && <StatBox label="Speed" value={stats.speed} />}
        </div>
      )}

      {/* Ability Scores */}
      {(stats.str !== undefined || stats.dex !== undefined) && (
        <div className="grid grid-cols-6 gap-2">
          {[['STR','str'], ['DEX','dex'], ['CON','con'], ['INT','int'], ['WIS','wis'], ['CHA','cha']].map(([label, key]) => (
            <AbilityScore key={label} name={label} score={stats[key] ?? 10} />
          ))}
        </div>
      )}

      {/* Detail Rows */}
      <div>
        <LabeledRow label="Saving Throws" value={stats.savingThrows} />
        <LabeledRow label="Skills" value={stats.skills} />
        <LabeledRow label="Conditions" value={stats.conditions} />
        <LabeledRow label="Resistances" value={stats.resistances} />
        <LabeledRow label="Immunities" value={stats.immunities} />
        <LabeledRow label="Languages" value={stats.languages} />
      </div>

      {/* Text Sections */}
      <TextSection title="Features" content={stats.features} />
      <TextSection title="Equipment" content={stats.equipment} />
      <TextSection title="Spells" content={stats.spells} />

      {/* DM Notes (only visible with fullAccess, i.e. DM) */}
      {token.fullAccess && token.dmNotes && (
        <div className="py-3 border border-hp-red/30 rounded px-3 bg-hp-red/5">
          <h4 className="font-display text-hp-red text-sm mb-1">DM Notes</h4>
          <p className="text-parchment text-sm whitespace-pre-wrap">{token.dmNotes}</p>
        </div>
      )}
    </div>
  );
}

function LimitedView({ token }) {
  const stats = token.stats || {};

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-gold text-xl">{token.name || 'Unknown'}</h2>
        {token.type && <TypeBadge type={token.type} />}
      </div>

      {/* Render whatever stats are available */}
      {(stats.race || stats.class || stats.level) && (
        <p className="text-parchment text-sm">
          {[stats.race, stats.class, stats.level && `Level ${stats.level}`]
            .filter(Boolean)
            .join(' \u00b7 ')}
        </p>
      )}

      {stats.hpCurrent !== undefined && stats.hpMax !== undefined && (
        <HpBar current={stats.hpCurrent} max={stats.hpMax} />
      )}

      {(stats.ac !== undefined || stats.speed !== undefined) && (
        <div className="flex gap-3">
          {stats.ac !== undefined && <StatBox label="AC" value={stats.ac} />}
          {stats.speed !== undefined && <StatBox label="Speed" value={stats.speed} />}
        </div>
      )}

      {(stats.str !== undefined || stats.dex !== undefined) && (
        <div className="grid grid-cols-6 gap-2">
          {[['STR','str'], ['DEX','dex'], ['CON','con'], ['INT','int'], ['WIS','wis'], ['CHA','cha']].map(([label, key]) =>
            stats[key] !== undefined ? (
              <AbilityScore key={label} name={label} score={stats[key]} />
            ) : null
          )}
        </div>
      )}

      <LabeledRow label="Conditions" value={stats.conditions} />
      <LabeledRow label="Resistances" value={stats.resistances} />
      <LabeledRow label="Immunities" value={stats.immunities} />
      <LabeledRow label="Languages" value={stats.languages} />

      {/* Limited info notice */}
      <p className="text-parchment-dark text-xs italic text-center pt-2 border-t border-parchment-dark/20">
        Limited information available
      </p>
    </div>
  );
}

function CharacterPanel() {
  const characterPanelToken = useGameStore((state) => state.characterPanelToken);
  const closeCharacterPanel = useGameStore((state) => state.closeCharacterPanel);
  const role = useGameStore((state) => state.role);
  const tokens = useGameStore((state) => state.tokens);
  const openTokenEditor = useGameStore((state) => state.openTokenEditor);

  if (!characterPanelToken) return null;

  function handleEdit() {
    // Find the full token from the store (not the visibility-filtered one)
    const fullToken = tokens.find((t) => t.id === characterPanelToken.id);
    if (fullToken) {
      closeCharacterPanel();
      openTokenEditor(fullToken);
    }
  }

  return (
    <div
      className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4"
      onClick={closeCharacterPanel}
    >
      <div
        className="panel relative max-w-lg w-full max-h-[90vh] overflow-y-auto p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={closeCharacterPanel}
          className="absolute top-3 right-3 text-parchment-dark hover:text-gold transition-colors text-xl leading-none w-8 h-8 flex items-center justify-center rounded hover:bg-dark-bg"
          aria-label="Close character panel"
        >
          &times;
        </button>

        {characterPanelToken.fullAccess ? (
          <FullStatBlock token={characterPanelToken} />
        ) : (
          <LimitedView token={characterPanelToken} />
        )}

        {/* Edit button for DM */}
        {role === 'dm' && (
          <div className="mt-4 pt-4 border-t border-parchment-dark/20">
            <button onClick={handleEdit} className="btn-primary w-full">
              Edit Token
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default CharacterPanel;
