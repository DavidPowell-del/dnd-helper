const PUBLIC_FIELDS = ['name'];

// Map reveal keys to actual stat field names
const FIELD_EXPANSIONS = {
  hp: ['hpCurrent', 'hpMax'],
};

export function getVisibleTokenData(token, currentUser) {
  if (currentUser.role === 'dm') {
    return { ...token, fullAccess: true };
  }

  if (token.ownerId === currentUser.id) {
    const { dmNotes, ...playerVisible } = token;
    return { ...playerVisible, fullAccess: true };
  }

  const visible = {};
  const revealedFields = [...PUBLIC_FIELDS, ...(token.revealedToPlayers || [])];

  for (const field of revealedFields) {
    // Check if field maps to multiple stat fields (e.g., 'hp' → 'hpCurrent', 'hpMax')
    const expanded = FIELD_EXPANSIONS[field];
    if (expanded && token.stats) {
      visible.stats = visible.stats || {};
      for (const subField of expanded) {
        if (subField in token.stats) {
          visible.stats[subField] = token.stats[subField];
        }
      }
    }

    if (field in token) visible[field] = token[field];
    if (token.stats && field in token.stats) {
      visible.stats = visible.stats || {};
      visible.stats[field] = token.stats[field];
    }
  }

  visible.id = token.id;
  visible.color = token.color;
  visible.sprite = token.sprite;
  visible.size = token.size;
  visible.position = token.position;
  visible.type = token.type;
  visible.fullAccess = false;

  return visible;
}
