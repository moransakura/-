
export interface Stats {
  health: number;
  qi: number;      // 真气
  strength: number;
  charm: number;
  intelligence: number;
  luck: number;    // 气运
  fame: number;    // 名望
  potential: number; // 根骨
  money: number;
  mood: number;
  sp: number;      // Skill Points
}

export type Appearance = string;

export interface Character {
  name: string;
  gender: string;
  age: string;
  job: string; // 身份/职业
  appearance: string; // 外貌描写
  personality: string; // 性格特征
  background: string; // 背景故事
  relationships?: string; // Connection context
  affinity: number; // 当前好感度
  stats?: Partial<Stats>; 
}

export interface Skill {
  id: string;
  name: string;
  desc: string;
  cost: number;
  category: 'martial' | 'logic' | 'charm';
  reqId?: string;
  effect: string;
  statBonus?: Partial<Stats>; 
  tier: 1 | 2 | 3 | 4 | 5 | 6 | 7;
}

export type ItemType = 'weapon' | 'armor' | 'accessory' | 'consumable' | 'material' | 'misc';

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface ItemDef {
  id: string;
  name: string;
  type: ItemType;
  desc: string;
  effect?: string; // Text description of effect
  statBonus?: Partial<Stats>; // Stats applied when equipped/used
  price: number;
  icon?: string;
  rarity?: Rarity;
}

export interface EquipmentState {
  weapon: ItemDef | null;
  armor: ItemDef | null;
  accessory: ItemDef | null;
}

export interface CombatData {
  enemy_name: string;
  enemy_strength: number;
  difficulty: 'easy' | 'normal' | 'hard' | 'boss';
  flavor_text: string;
}

export interface Scene {
  location: string;
  scene_description: string;
  stat_changes: Partial<Stats>;
  affinity_changes: Record<string, number>;
  new_characters?: Character[]; 
  // Updated: inventory_updates can now contain ItemDef objects for new items
  inventory_updates: {
    add?: (string | ItemDef)[]; 
    remove?: string[];
  };
  character_thoughts?: Record<string, string>;
  choices: string[];
  game_over: boolean;
  sp_reward?: number;
  unlock_locations?: string[];
  combat_data?: CombatData; 
}

export interface HistoryItem {
  text: string;
  choice?: string;
  thoughts?: Record<string, string>;
  affinityChanges?: Record<string, number>;
}

export interface Scenario {
  id: string;
  name: string;
  char: string;
  desc: string;
  prompt: string;
}

export interface ShopItem extends ItemDef {
  currency: 'money' | 'sp'; 
}

export interface LocationDef {
  id: string;
  name: string;
  description: string;
  x: number;
  y: number;
  icon: string;
}

export interface GameSummary {
  title: string;       
  score: number;       
  narrative: string;   
  evaluation: string;  
}

export interface LegacyData {
  version: string;
  type: 'wuxia_legacy';
  timestamp: number;
  summary: GameSummary;
  finalStats: Stats;
  history: HistoryItem[];
}