// Données de test : un petit Pokédex, deux dresseurs, une équipe, un sac.
const mon = (numero: string, nom: string, type: string, extra: Record<string, unknown> = {}) => ({
  id: Number(numero),
  numero,
  nom,
  type,
  degats_base: 40,
  pv_base: 40,
  poids: 10,
  super_efficace_1: null,
  super_efficace_2: null,
  super_efficace_3: null,
  super_efficace_4: null,
  distance_deplacement: 4,
  image_miniature: '',
  image_illustree: '',
  nom_talent: 'Statik',
  description_talent: 'Peut paralyser au contact.',
  chances_capture: '45%',
  localisation_1: 'Forêt de Jade',
  localisation_2: 'Route 2',
  localisation_3: null,
  cache: false,
  code: null,
  audio_url: null,
  transport: null,
  transport_value: null,
  attaque_1: 'Éclair',
  attaque_2: 'Charge',
  ...extra,
})

export const POKEMON = [
  mon('001', 'Bulbizarre', 'Plante'),
  mon('004', 'Salamèche', 'Feu'),
  mon('007', 'Carapuce', 'Eau'),
  mon('025', 'Pikachu', 'Électrik', { super_efficace_1: 'Eau', super_efficace_2: 'Vol' }),
  mon('133', 'Évoli', 'Normal'),
  mon('150', 'Mewtwo', 'Psy'),
]

export const PLAYERS = [
  {
    id: 1,
    name: 'Sacha',
    color: '#3B82F6',
    image_url: '',
    is_npc: false,
    full_body_image_url: '',
    age: 12,
    background_story: '',
    level: 3,
    stat_charisme: 10,
    stat_intelligence: 10,
    stat_sagesse: 10,
    stat_dexterite: 10,
    created_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 2,
    name: 'Ondine',
    color: '#06B6D4',
    image_url: '',
    is_npc: false,
    full_body_image_url: '',
    age: 12,
    background_story: '',
    level: 3,
    stat_charisme: 10,
    stat_intelligence: 10,
    stat_sagesse: 10,
    stat_dexterite: 10,
    created_at: '2026-01-01T00:00:00Z',
  },
]

const owned = (id: number, nom: string, numero: string, in_team: boolean) => ({
  id,
  player_id: 1,
  pokemon_nom: nom,
  pokemon_numero: numero,
  nickname: null,
  xp: 120,
  moves: ['Éclair', 'Charge'],
  in_team,
  next_gift_at: null,
  gift_notified: false,
  gift_notified_at: null,
  in_daycare: false,
  daycare_placed_at: null,
  daycare_last_tick_at: null,
  daycare_lifetime_xp: 0,
  daycare_capped: false,
  daycare_capped_notified: false,
  daycare_xp_at_placement: null,
  egg_reveal_seen: true,
  battles_won: 0,
  current_hp: null,
  hp_ref_max: null,
  status: null,
  created_at: '2026-01-01T00:00:00Z',
})

export const PLAYER_POKEMON = [
  owned(1, 'Pikachu', '025', true),
  owned(2, 'Bulbizarre', '001', true),
  owned(3, 'Évoli', '133', false),
]

export const ITEMS = [
  { id: 1, nom: 'Pokédollar', type: 'Unique', rarete: null, achat: 0, vente: 0, description: null, image_url: null },
  { id: 2, nom: 'Potion', type: 'Soin', rarete: 'Commun', achat: 300, vente: 150, description: 'Soigne 20 PV.', image_url: null },
  { id: 3, nom: 'Poké Ball', type: 'Balls', rarete: 'Commun', achat: 200, vente: 100, description: 'Attrape un Pokémon.', image_url: null },
  { id: 4, nom: 'Pierre Foudre', type: 'Évolution', rarete: 'Rare', achat: 2100, vente: 1000, description: 'Fait évoluer certains Pokémon.', image_url: null },
]

export const PLAYER_ITEMS = [
  { id: 1, player_id: 1, item_nom: 'Pokédollar', quantity: 1250, created_at: '2026-01-01T00:00:00Z' },
  { id: 2, player_id: 1, item_nom: 'Potion', quantity: 3, created_at: '2026-01-01T00:00:00Z' },
  { id: 3, player_id: 1, item_nom: 'Poké Ball', quantity: 5, created_at: '2026-01-01T00:00:00Z' },
]

export const DISCOVERED = ['Bulbizarre', 'Salamèche', 'Pikachu', 'Évoli'].map((pokemon_nom, i) => ({ id: i + 1, pokemon_nom }))

export const ADMIN_PARAMETERS = [{ id: 1, max_moves: 4, max_team_size: 3, accueil_image_url: '' }]

export const TABLES: Record<string, unknown[]> = {
  pokemon: POKEMON,
  players: PLAYERS,
  player_pokemon: PLAYER_POKEMON,
  items: ITEMS,
  player_items: PLAYER_ITEMS,
  discovered_pokemon: DISCOVERED,
  admin_parameters: ADMIN_PARAMETERS,
}
