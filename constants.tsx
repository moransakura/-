import React from 'react';
import { Stats, Character, Scenario, ShopItem, Skill, LocationDef, ItemDef } from './types';

export const INITIAL_STATS: Stats = { 
  health: 100, 
  qi: 50,
  strength: 15, 
  charm: 15, 
  intelligence: 15, 
  luck: 10,
  fame: 0,
  potential: 10,
  money: 100, 
  mood: 100,
  sp: 5 
};

export const PRESET_APPEARANCES = [
  { name: "英飒少侠", desc: "束发高马尾，玄色劲装，剑眉星目，顾盼生辉。" },
  { name: "儒雅名士", desc: "墨色散发随性披肩，月白长衫，面如冠玉，温润如玉。" },
  { name: "狂放浪子", desc: "发丝微乱，竹青色敞怀布衣，嘴角带笑，邪气横生。" },
  { name: "神秘刺客", desc: "黑布蒙面，紧身黑衣，目光冷峻如铁。" },
  { name: "清冷仙子", desc: "白衣胜雪，神情清冷，宛如月宫仙子，不食人间烟火。" },
  { name: "妩媚妖女", desc: "红衣似火，眼波流转，举手投足间尽是风情，摄人心魄。" },
  { name: "英气女侠", desc: "劲装疾服，长发高束，眉宇间英气逼人，不输须眉。" },
  { name: "温婉大家", desc: "罗裙飘飘，温婉贤淑，气质如兰，令人如沐春风。" }
];

export const STARTING_ITEMS: ItemDef[] = [
  { id: 'start_sword', name: "青钢短剑", type: 'weapon', desc: "凡铁铸造，剑身泛着淡淡的青光，虽非神兵，却也足以防身。剑柄缠着粗布，略显陈旧。", statBonus: { strength: 5 }, price: 0, icon: '⚔️', rarity: 'common' },
  { id: 'start_med', name: "金疮药", type: 'consumable', desc: "江湖郎中常备的疗伤药粉，色泽微黄，散发着刺鼻的草药味。外敷可止血生肌。", effect: 'heal:30', price: 0, icon: '💊', rarity: 'common' },
  { id: 'start_map', name: "羊皮残卷", type: 'misc', desc: "一张泛黄的羊皮地图，边缘烧焦，隐约记录着几处未知的地名和路线。", price: 0, icon: '🗺️', rarity: 'common' },
  { id: 'start_wine', name: "桃花酿", type: 'consumable', desc: "取初春桃花花瓣酿制，酒液粉红清澈，入口绵柔，饮之能忘忧。", effect: 'mood:20', price: 0, icon: '🍶', rarity: 'rare' },
  { id: 'start_umbrella', name: "绘梅油纸伞", type: 'accessory', desc: "做工精细的油纸伞，伞面绘有一枝寒梅，雨中撑开，颇具几分文人雅致。", statBonus: { charm: 3 }, price: 0, icon: '☂️', rarity: 'common' }
];

export const WORLD_LOCATIONS: LocationDef[] = [
  { id: 'jiangnan', name: '江南小道', description: '烟雨朦胧的江南古道，商旅往来不绝。', x: 70, y: 75, icon: '🌲' },
  { id: 'linan', name: '临安城', description: '南宋都城，歌舞升平，集天下繁华于一身。', x: 75, y: 65, icon: '🏯' },
  { id: 'wanhua', name: '万花医谷', description: '百花齐放，四季如春，乃是天下医者向往的圣地。', x: 85, y: 80, icon: '🌸' },
  { id: 'duanjian', name: '断剑山庄', description: '曾经的江湖第一庄，如今萧瑟清冷，剑意犹存。', x: 30, y: 40, icon: '⚔️' },
  { id: 'xiaoxiang', name: '潇湘水榭', description: '建立在江心岛上的雅筑，名士风流之所。', x: 55, y: 85, icon: '🛶' },
  { id: 'yinfeng', name: '阴风枯林', description: '常年浓雾弥漫，传说有不干净的东西出没。', x: 20, y: 20, icon: '💀' },
  { id: 'zhujian', name: '铸剑炉', description: '建在火山熔岩之上的巨型工坊，热浪逼人。', x: 45, y: 30, icon: '🔥' },
  { id: 'huashan', name: '华山巅峰', description: '奇险天下第一，乃是比武论剑的绝佳之地。', x: 50, y: 15, icon: '🏔️' },
];

export const SKILL_TREE: Skill[] = [
  // This is a fallback now, AI generates skills. Kept for typing compatibility if needed.
  { id: 'm1', name: '长拳入门', desc: '江湖最基础的拳法。', cost: 1, category: 'martial', tier: 1, effect: '武力+5', statBonus: { strength: 5 } },
];

export const OPENING_SCENARIOS: Scenario[] = [
  { id: 'su_wanrou', name: '医馆苏醒', char: '苏婉柔', desc: '雷击后在充满药香的医馆醒来，眼前是温柔的医师。', prompt: '【开局】: 玩家作为穿越者，昏迷多日后在江南某医馆醒来。苏婉柔正在床边熬药。任务：描写苏婉柔的惊讶与关切，以及医馆平和的环境。' },
  { id: 'leng_shuanghua', name: '雨夜剑影', char: '冷霜华', desc: '大雨滂沱的竹林，你目睹了一位白衣女剑客身受重伤。', prompt: '【开局】: 雷雨交加的夜晚，玩家穿越到一片竹林，撞见冷霜华击退刺客后力竭倒地. 任务：描写冷霜华警惕的眼神与周围肃杀的气氛。' },
  { id: 'custom', name: '自定机缘', char: '???', desc: '你的江湖，由你定义。输入你想要的任何开局。', prompt: '' }
];

export const SHOP_ITEMS: ShopItem[] = [
  // Money Items
  { id: 'cola', name: '西域气泡水', type: 'consumable', price: 10, currency: 'money', desc: '装在琉璃瓶中的黑色液体，不断冒着气泡，口感刺激，据说是西域贡品。', icon: '🥤', effect: 'mood:50,health:20', rarity: 'common' },
  { id: 'antibiotic', name: '回天胶囊', type: 'consumable', price: 50, currency: 'money', desc: '红白相间的小药丸，虽不知成分，但对治疗感染发热有奇效。', icon: '💊', effect: 'health:100', rarity: 'rare' },
  { id: 'chocolate', name: '浓情黑金糖', type: 'misc', price: 30, currency: 'money', desc: '色泽如墨，入口即化，苦中带甜，犹如相思之味。', icon: '🍫', rarity: 'common' },
  { id: 'armor_basic', name: '黑铁锁子甲', type: 'armor', price: 200, currency: 'money', desc: '由数百个黑铁环扣编织而成，质地坚硬，可抵御寻常刀剑砍劈。', icon: '🛡️', statBonus: { health: 50 }, rarity: 'common' },
  { id: 'weapon_basic', name: '百炼雁翎刀', type: 'weapon', price: 300, currency: 'money', desc: '刀身狭长如雁翎，经过百炼锻打，刃口泛着寒光，挥舞时有破空之声。', icon: '🔪', statBonus: { strength: 20 }, rarity: 'common' },
  { id: 'armor_top', name: '金丝天蚕甲', type: 'armor', price: 1500, currency: 'money', desc: '混合金丝与天蚕丝编织，轻若无物却刀枪不入，水火不侵，乃武林至宝。', icon: '👕', statBonus: { health: 200, potential: 10 }, rarity: 'legendary' },
  { id: 'weapon_top', name: '玄铁重剑(仿)', type: 'weapon', price: 2000, currency: 'money', desc: '通体黝黑，重达六十斤，无锋无刃，大巧不工。虽是仿品，亦能开山裂石。', icon: '🗡️', statBonus: { strength: 100 }, rarity: 'epic' },
  
  // SP Items
  { id: 'sp_health', name: '易筋洗髓丹', type: 'consumable', price: 10, currency: 'sp', desc: '【立即使用】少林密药，服之可伐毛洗髓，脱胎换骨，气血上限+20，根骨+2。', icon: '💊', statBonus: { health: 20, potential: 2 }, rarity: 'epic' },
  { id: 'sp_qi', name: '少林大还丹', type: 'consumable', price: 10, currency: 'sp', desc: '【立即使用】色泽金黄，异香扑鼻，服之可凭空增加一甲子精纯内力。', icon: '🔥', statBonus: { qi: 100 }, rarity: 'epic' },
  { id: 'sp_str', name: '龙象般若丸', type: 'consumable', price: 15, currency: 'sp', desc: '【立即使用】西域密宗圣药，服之可得龙象之力，力拔山兮气盖世。', icon: '💪', statBonus: { strength: 10 }, rarity: 'rare' },
  { id: 'sp_int', name: '菩提清心茶', type: 'consumable', price: 15, currency: 'sp', desc: '【立即使用】产自灵山古寺，饮之如醍醐灌顶，灵台清明，才智+10。', icon: '🍵', statBonus: { intelligence: 10 }, rarity: 'rare' },
  { id: 'sp_charm', name: '天山驻颜粉', type: 'consumable', price: 15, currency: 'sp', desc: '【立即使用】采天山雪莲花蕊制成，敷之容光焕发，青春永驻。', icon: '✨', statBonus: { charm: 10 }, rarity: 'rare' },
  { id: 'sp_luck', name: '紫微天机符', type: 'consumable', price: 30, currency: 'sp', desc: '【立即使用】绘有紫微星斗的符箓，可窥探天机，逆天改命。', icon: '🏮', statBonus: { luck: 5 }, rarity: 'legendary' },
];

export const PAPER_TEXTURE = `url("data:image/svg+xml,%3Csvg width='100%25' height='100%25' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.6' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.05'/%3E%3C/svg%3E")`;

export const IconPaths = {
  Heart: "M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z",
  Shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  Zap: "M13 2L3 14h9l-1 8 10-12h-9l1-8z",
  BookOpen: "M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z",
  Coins: "M10.13 17.68A2 2 0 0 0 12 20a2 2 0 0 0 1.87-2.32l-1-7.05A2 2 0 0 0 12 10a2 2 0 0 0-1.87 2.32z",
  Send: "M22 2L11 13 M22 2l-7 20-4-9-9-4 20-7z",
  User: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  Activity: "M22 12h-4l-3 9L9 3l-3 9H2",
  RefreshCw: "M23 4v6h-6 M1 20v-6h6 M3.51 9a9 9 0 0 1 14.85-3.36L23 10 M1 14l4.64 4.36A9 9 0 0 0 20.49 15",
  X: "M18 6L6 18 M6 6l12 12",
  PenTool: "M12 19l7-7 3 3-7 7-3-3z M18 13l-1.5-7.5L2 2",
  Image: "M21 19V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2z",
  Undo: "M3 7v6h6 M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3",
  FileText: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z",
  Search: "M21 21l-6-6m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0z",
  ChevronUp: "M18 15l-6-6-6 6",
  ShoppingBag: "M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z",
  Radio: "M4.9 19.1C3.1 17.4 2 15.3 2 13 2 7.5 6.5 3 12 3c5.5 0 10 4.5 10 10 0 2.3-1.1 4.4-2.9 6.1",
  Map: "M1 6l7-3 8 3 7-3v15l-7 3-8-3-7 3V6z M8 3v15 M16 6v15",
  Smile: "M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2z M8 14s1.5 2 4 2 4-2 4-2 M9 9h.01 M15 9h.01",
  Star: "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z",
  Compass: "M12 19l-7-7 3 3-7 7-3-3z M18 13l-1.5-7.5L2 2",
  Wind: "M9 18l6-6-6-6",
  Flame: "M12 2c0 2-1 4-3 6-2 2-3 4-3 6a6 6 0 0 0 12 0c0-2-1-4-3-6-2-2-3-4-3-6z",
  Award: "M12 15l-2 5l9-5l9 5l-2-5l2-5l-9 5l-9-5l2 5z M12 2l3 6l6 1l-5 4l2 6l-6-3l-6 3l2-6l-5-4l6-1z", 
  ChevronDown: "M6 9l6 6 6-6",
  Save: "M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z M17 21v-8H7v8 M7 3v5h8V3",
  Download: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M7 10l5 5 5-5 M12 15V3",
  Users: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M23 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75",
  LogOut: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4 M16 17l5-5-5-5 M21 12H9",
  Package: "M16.5 9.4l-9-5.19M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z",
  MessageCircle: "M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"
};

export const Icon: React.FC<{ name: keyof typeof IconPaths; size?: number; className?: string }> = ({ name, size = 24, className = "" }) => {
  const path = IconPaths[name];
  if (!path) return null;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d={path} />
    </svg>
  );
};