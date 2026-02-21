import { useState, useEffect, useRef } from 'react';
import useGameStore from '../store/gameStore';
import {
  emitAddToken,
  emitUpdateToken,
  emitDeleteToken,
  emitAssignToken,
} from '../hooks/useSocket';
import { v4 as uuidv4 } from 'uuid';

const DEFAULT_FORM = {
  name: '',
  type: 'monster',
  color: '#e74c3c',
  size: 1,
  sprite: '',
  race: '',
  charClass: '',
  level: 1,
  hpCurrent: 10,
  hpMax: 10,
  ac: 10,
  speed: 30,
  str: 10,
  dex: 10,
  con: 10,
  int: 10,
  wis: 10,
  cha: 10,
  savingThrows: '',
  skills: '',
  conditions: '',
  resistances: '',
  immunities: '',
  languages: '',
  features: '',
  equipment: '',
  spells: '',
  dmNotes: '',
  revealedToPlayers: ['name'],
  assignedTo: null,
};

const REVEAL_OPTIONS = [
  { key: 'name', label: 'Name' },
  { key: 'race', label: 'Race' },
  { key: 'class', label: 'Class' },
  { key: 'level', label: 'Level' },
  { key: 'hp', label: 'HP' },
  { key: 'ac', label: 'AC' },
  { key: 'speed', label: 'Speed' },
  { key: 'conditions', label: 'Conditions' },
];

function TokenEditor({ socketRef }) {
  const editingToken = useGameStore((state) => state.editingToken);
  const showTokenEditor = useGameStore((state) => state.showTokenEditor);
  const players = useGameStore((state) => state.players);
  const roomCode = useGameStore((state) => state.roomCode);
  const role = useGameStore((state) => state.role);
  const closeTokenEditor = useGameStore((state) => state.closeTokenEditor);

  const [form, setForm] = useState({ ...DEFAULT_FORM });
  const [uploading, setUploading] = useState(false);
  const spriteInputRef = useRef(null);

  const isEditing = editingToken !== null;

  // Populate form when editing an existing token
  useEffect(() => {
    if (editingToken) {
      setForm({
        name: editingToken.name || '',
        type: editingToken.type || 'monster',
        color: editingToken.color || '#e74c3c',
        size: editingToken.size || 1,
        sprite: editingToken.sprite || '',
        race: editingToken.stats?.race || '',
        charClass: editingToken.stats?.class || '',
        level: editingToken.stats?.level || 1,
        hpCurrent: editingToken.stats?.hpCurrent ?? 10,
        hpMax: editingToken.stats?.hpMax ?? 10,
        ac: editingToken.stats?.ac ?? 10,
        speed: editingToken.stats?.speed ?? 30,
        str: editingToken.stats?.str ?? 10,
        dex: editingToken.stats?.dex ?? 10,
        con: editingToken.stats?.con ?? 10,
        int: editingToken.stats?.int ?? 10,
        wis: editingToken.stats?.wis ?? 10,
        cha: editingToken.stats?.cha ?? 10,
        savingThrows: editingToken.stats?.savingThrows || '',
        skills: editingToken.stats?.skills || '',
        conditions: editingToken.stats?.conditions || '',
        resistances: editingToken.stats?.resistances || '',
        immunities: editingToken.stats?.immunities || '',
        languages: editingToken.stats?.languages || '',
        features: editingToken.stats?.features || '',
        equipment: editingToken.stats?.equipment || '',
        spells: editingToken.stats?.spells || '',
        dmNotes: editingToken.dmNotes || '',
        revealedToPlayers: editingToken.revealedToPlayers || ['name'],
        assignedTo: editingToken.ownerId || null,
      });
    } else {
      setForm({ ...DEFAULT_FORM });
    }
  }, [editingToken]);

  if (!showTokenEditor) return null;

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function handleRevealToggle(key) {
    setForm((prev) => {
      const current = prev.revealedToPlayers;
      if (current.includes(key)) {
        return { ...prev, revealedToPlayers: current.filter((k) => k !== key) };
      }
      return { ...prev, revealedToPlayers: [...current, key] };
    });
  }

  async function handleSpriteUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('map', file);
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      if (!res.ok) throw new Error('Upload failed');
      const data = await res.json();
      handleChange('sprite', data.url);
    } catch (err) {
      console.error('Sprite upload error:', err);
    } finally {
      setUploading(false);
      if (spriteInputRef.current) spriteInputRef.current.value = '';
    }
  }

  function handleRemoveSprite() {
    handleChange('sprite', '');
  }

  function buildTokenObject() {
    return {
      name: form.name,
      type: form.type,
      color: form.color,
      size: Number(form.size),
      sprite: form.sprite || null,
      stats: {
        race: form.race,
        class: form.charClass,
        level: Number(form.level),
        hpCurrent: Number(form.hpCurrent),
        hpMax: Number(form.hpMax),
        ac: Number(form.ac),
        speed: Number(form.speed),
        str: Number(form.str),
        dex: Number(form.dex),
        con: Number(form.con),
        int: Number(form.int),
        wis: Number(form.wis),
        cha: Number(form.cha),
        savingThrows: form.savingThrows,
        skills: form.skills,
        conditions: form.conditions,
        resistances: form.resistances,
        immunities: form.immunities,
        languages: form.languages,
        features: form.features,
        equipment: form.equipment,
        spells: form.spells,
      },
      dmNotes: form.dmNotes,
      revealedToPlayers: form.revealedToPlayers,
    };
  }

  function handleSave() {
    if (!socketRef.current || !roomCode) return;

    if (isEditing) {
      // Update existing token
      const changes = buildTokenObject();
      emitUpdateToken(socketRef.current, roomCode, editingToken.id, changes);

      // Handle assignment change
      if (form.assignedTo !== editingToken.ownerId) {
        emitAssignToken(socketRef.current, roomCode, editingToken.id, form.assignedTo);
      }
    } else {
      // Create new token
      const token = {
        id: uuidv4(),
        ...buildTokenObject(),
        position: { x: 5, y: 5 }, // Default starting position
        ownerId: form.assignedTo,
      };
      emitAddToken(socketRef.current, roomCode, token);

      // If assigned to a player, also emit assignment
      if (form.assignedTo) {
        emitAssignToken(socketRef.current, roomCode, token.id, form.assignedTo);
      }
    }

    closeTokenEditor();
  }

  function handleDelete() {
    if (!socketRef.current || !roomCode || !isEditing) return;
    emitDeleteToken(socketRef.current, roomCode, editingToken.id);
    closeTokenEditor();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
      <div className="panel max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto p-6">
        {/* Header */}
        <h2 className="font-display text-gold text-2xl mb-6 text-center">
          {isEditing ? 'Edit Token' : 'Create Token'}
        </h2>

        {/* --- Basic Info Section --- */}
        <section className="mb-6">
          <h3 className="font-display text-gold text-sm mb-3 uppercase tracking-wider">
            Basic Info
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {/* Name */}
            <div className="col-span-2">
              <label className="block text-parchment text-xs font-semibold mb-1">Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="e.g. Goblin Archer"
                className="w-full"
              />
            </div>

            {/* Type */}
            <div>
              <label className="block text-parchment text-xs font-semibold mb-1">Type</label>
              <select
                value={form.type}
                onChange={(e) => handleChange('type', e.target.value)}
                className="w-full"
              >
                <option value="player">Player</option>
                <option value="monster">Monster</option>
                <option value="npc">NPC</option>
              </select>
            </div>

            {/* Color */}
            <div>
              <label className="block text-parchment text-xs font-semibold mb-1">Color</label>
              <input
                type="color"
                value={form.color}
                onChange={(e) => handleChange('color', e.target.value)}
                className="w-full h-9 cursor-pointer"
              />
            </div>

            {/* Size */}
            <div>
              <label className="block text-parchment text-xs font-semibold mb-1">Size</label>
              <select
                value={form.size}
                onChange={(e) => handleChange('size', Number(e.target.value))}
                className="w-full"
              >
                <option value={1}>Medium (1x1)</option>
                <option value={2}>Large (2x2)</option>
                <option value={3}>Huge (3x3)</option>
                <option value={4}>Gargantuan (4x4)</option>
              </select>
            </div>

            {/* Token Image */}
            <div className="col-span-2">
              <label className="block text-parchment text-xs font-semibold mb-2">
                Token Image <span className="text-parchment-dark">(optional)</span>
              </label>
              <div className="flex items-center gap-4">
                {/* Circular preview */}
                <div
                  className="w-16 h-16 rounded-full border-2 border-parchment-dark/30 overflow-hidden flex-shrink-0 flex items-center justify-center"
                  style={{ backgroundColor: form.sprite ? 'transparent' : form.color }}
                >
                  {form.sprite && (
                    <img
                      src={form.sprite}
                      alt="Token"
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <div className="flex flex-col gap-2 flex-1">
                  <input
                    ref={spriteInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleSpriteUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => spriteInputRef.current?.click()}
                    disabled={uploading}
                    className="btn-primary text-sm w-full"
                  >
                    {uploading ? 'Uploading...' : form.sprite ? 'Change Image' : 'Upload Image'}
                  </button>
                  {form.sprite && (
                    <button
                      type="button"
                      onClick={handleRemoveSprite}
                      className="btn-secondary text-sm w-full text-hp-red border-hp-red/40 hover:border-hp-red"
                    >
                      Remove Image
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* --- Stats Section --- */}
        <section className="mb-6">
          <h3 className="font-display text-gold text-sm mb-3 uppercase tracking-wider">
            Stats
          </h3>
          <div className="grid grid-cols-3 gap-3">
            {/* Race */}
            <div>
              <label className="block text-parchment text-xs font-semibold mb-1">Race</label>
              <input
                type="text"
                value={form.race}
                onChange={(e) => handleChange('race', e.target.value)}
                placeholder="e.g. Elf"
                className="w-full"
              />
            </div>

            {/* Class */}
            <div>
              <label className="block text-parchment text-xs font-semibold mb-1">Class</label>
              <input
                type="text"
                value={form.charClass}
                onChange={(e) => handleChange('charClass', e.target.value)}
                placeholder="e.g. Fighter"
                className="w-full"
              />
            </div>

            {/* Level */}
            <div>
              <label className="block text-parchment text-xs font-semibold mb-1">Level</label>
              <input
                type="number"
                value={form.level}
                onChange={(e) => handleChange('level', e.target.value)}
                min={1}
                max={30}
                className="w-full"
              />
            </div>

            {/* HP Current / Max */}
            <div>
              <label className="block text-parchment text-xs font-semibold mb-1">HP Current</label>
              <input
                type="number"
                value={form.hpCurrent}
                onChange={(e) => handleChange('hpCurrent', e.target.value)}
                min={0}
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-parchment text-xs font-semibold mb-1">HP Max</label>
              <input
                type="number"
                value={form.hpMax}
                onChange={(e) => handleChange('hpMax', e.target.value)}
                min={1}
                className="w-full"
              />
            </div>

            {/* AC */}
            <div>
              <label className="block text-parchment text-xs font-semibold mb-1">AC</label>
              <input
                type="number"
                value={form.ac}
                onChange={(e) => handleChange('ac', e.target.value)}
                min={0}
                className="w-full"
              />
            </div>

            {/* Speed */}
            <div>
              <label className="block text-parchment text-xs font-semibold mb-1">Speed</label>
              <input
                type="number"
                value={form.speed}
                onChange={(e) => handleChange('speed', e.target.value)}
                min={0}
                step={5}
                className="w-full"
              />
            </div>
          </div>

          {/* Ability Scores */}
          <h4 className="text-parchment text-xs font-semibold mt-4 mb-2">Ability Scores</h4>
          <div className="grid grid-cols-6 gap-2">
            {['str', 'dex', 'con', 'int', 'wis', 'cha'].map((ability) => (
              <div key={ability} className="text-center">
                <label className="block text-parchment-dark text-xs uppercase mb-1">
                  {ability}
                </label>
                <input
                  type="number"
                  value={form[ability]}
                  onChange={(e) => handleChange(ability, e.target.value)}
                  min={1}
                  max={30}
                  className="w-full text-center"
                />
              </div>
            ))}
          </div>

          {/* Additional stat fields */}
          <div className="grid grid-cols-2 gap-3 mt-4">
            <div>
              <label className="block text-parchment text-xs font-semibold mb-1">
                Saving Throws
              </label>
              <input
                type="text"
                value={form.savingThrows}
                onChange={(e) => handleChange('savingThrows', e.target.value)}
                placeholder="e.g. Dex +5, Wis +3"
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-parchment text-xs font-semibold mb-1">Skills</label>
              <input
                type="text"
                value={form.skills}
                onChange={(e) => handleChange('skills', e.target.value)}
                placeholder="e.g. Stealth +7, Perception +4"
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-parchment text-xs font-semibold mb-1">
                Conditions
              </label>
              <input
                type="text"
                value={form.conditions}
                onChange={(e) => handleChange('conditions', e.target.value)}
                placeholder="e.g. Poisoned, Frightened"
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-parchment text-xs font-semibold mb-1">
                Resistances
              </label>
              <input
                type="text"
                value={form.resistances}
                onChange={(e) => handleChange('resistances', e.target.value)}
                placeholder="e.g. Fire, Cold"
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-parchment text-xs font-semibold mb-1">
                Immunities
              </label>
              <input
                type="text"
                value={form.immunities}
                onChange={(e) => handleChange('immunities', e.target.value)}
                placeholder="e.g. Poison, Charm"
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-parchment text-xs font-semibold mb-1">
                Languages
              </label>
              <input
                type="text"
                value={form.languages}
                onChange={(e) => handleChange('languages', e.target.value)}
                placeholder="e.g. Common, Elvish"
                className="w-full"
              />
            </div>
          </div>

          {/* Textareas */}
          <div className="grid grid-cols-1 gap-3 mt-4">
            <div>
              <label className="block text-parchment text-xs font-semibold mb-1">
                Features & Traits
              </label>
              <textarea
                value={form.features}
                onChange={(e) => handleChange('features', e.target.value)}
                placeholder="Special abilities, racial traits, class features..."
                rows={3}
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-parchment text-xs font-semibold mb-1">
                Equipment
              </label>
              <textarea
                value={form.equipment}
                onChange={(e) => handleChange('equipment', e.target.value)}
                placeholder="Weapons, armor, magic items..."
                rows={2}
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-parchment text-xs font-semibold mb-1">Spells</label>
              <textarea
                value={form.spells}
                onChange={(e) => handleChange('spells', e.target.value)}
                placeholder="Spell list and slots..."
                rows={2}
                className="w-full"
              />
            </div>
          </div>
        </section>

        {/* --- DM Only Section --- */}
        {role === 'dm' && (
          <section className="mb-6">
            <h3 className="font-display text-gold text-sm mb-3 uppercase tracking-wider">
              DM Only
            </h3>

            <div className="mb-4">
              <label className="block text-parchment text-xs font-semibold mb-1">DM Notes</label>
              <textarea
                value={form.dmNotes}
                onChange={(e) => handleChange('dmNotes', e.target.value)}
                placeholder="Secret notes only visible to the DM..."
                rows={3}
                className="w-full"
              />
            </div>

            <div>
              <label className="block text-parchment text-xs font-semibold mb-2">
                Revealed to Players
              </label>
              <div className="flex flex-wrap gap-3">
                {REVEAL_OPTIONS.map((opt) => (
                  <label
                    key={opt.key}
                    className="flex items-center gap-1.5 text-parchment-light text-sm cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={form.revealedToPlayers.includes(opt.key)}
                      onChange={() => handleRevealToggle(opt.key)}
                      className="accent-gold"
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* --- Assignment Section --- */}
        {role === 'dm' && <section className="mb-6">
          <h3 className="font-display text-gold text-sm mb-3 uppercase tracking-wider">
            Assignment
          </h3>
          <div>
            <label className="block text-parchment text-xs font-semibold mb-1">
              Assign to Player
            </label>
            <select
              value={form.assignedTo || ''}
              onChange={(e) => handleChange('assignedTo', e.target.value || null)}
              className="w-full"
            >
              <option value="">Unassigned</option>
              {players.map((player) => (
                <option key={player.id} value={player.id}>
                  {player.name} {player.role === 'dm' ? '(DM)' : ''}
                </option>
              ))}
            </select>
          </div>
        </section>}

        {/* --- Actions --- */}
        <div className="flex items-center justify-between pt-4 border-t border-parchment-dark/30">
          <div>
            {isEditing && (
              <button
                type="button"
                onClick={handleDelete}
                className="btn-secondary text-hp-red hover:border-hp-red hover:text-hp-red"
              >
                Delete Token
              </button>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button type="button" onClick={closeTokenEditor} className="btn-secondary">
              Cancel
            </button>
            <button type="button" onClick={handleSave} className="btn-primary">
              {isEditing ? 'Save Changes' : 'Create Token'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TokenEditor;
