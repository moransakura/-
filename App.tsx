import React, { useState, useEffect, useRef } from 'react';
import { Stats, Character, Scene, HistoryItem, Scenario, ShopItem, Skill, LocationDef, CombatData, Appearance, GameSummary, LegacyData, ItemDef, EquipmentState, Rarity } from './types';
import { 
  INITIAL_STATS, 
  OPENING_SCENARIOS, 
  SHOP_ITEMS, 
  SKILL_TREE as FALLBACK_SKILLS, 
  WORLD_LOCATIONS as FALLBACK_LOCATIONS, 
  PAPER_TEXTURE, 
  PRESET_APPEARANCES,
  STARTING_ITEMS,
  Icon 
} from './constants';
import { callGeminiAPI, describeImageAppearance } from './services/geminiService';

const App: React.FC = () => {
  // Game States
  const [configMode, setConfigMode] = useState(true);
  const [loading, setLoading] = useState(false);
  const [loadingText, setLoadingText] = useState('天机推演中...'); 
  const [error, setError] = useState('');
  
  const [stats, setStats] = useState<Stats>(INITIAL_STATS);
  const [affinities, setAffinities] = useState<Record<string, number>>({});
  const [knownCharacters, setKnownCharacters] = useState<Character[]>([]); 
  
  // Inventory & Equipment
  const [inventory, setInventory] = useState<string[]>([]);
  const [legacyItems, setLegacyItems] = useState<string[]>([]); // New state to track legacy items separately in config mode
  // Registry to store item details for all items encountered
  const [itemRegistry, setItemRegistry] = useState<Record<string, ItemDef>>({}); 
  const [equipment, setEquipment] = useState<EquipmentState>({ weapon: null, armor: null, accessory: null });
  
  // --- DYNAMIC WORLD REGISTRIES ---
  const [skillsRegistry, setSkillsRegistry] = useState<Skill[]>([]);
  const [locationsRegistry, setLocationsRegistry] = useState<LocationDef[]>([]);
  const [turnCount, setTurnCount] = useState(0);

  const [unlockedSkills, setUnlockedSkills] = useState<string[]>([]);
  const [unlockedLocations, setUnlockedLocations] = useState<string[]>([]);
  
  const [location, setLocation] = useState("未知之地");
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [currentScene, setCurrentScene] = useState<Scene | null>(null);
  const [typingText, setTypingText] = useState('');
  const [gameSummary, setGameSummary] = useState<GameSummary | null>(null);
  
  // Customization States
  const [gender, setGender] = useState('男');
  const [race, setRace] = useState('人族');
  const [appearance, setAppearance] = useState<Appearance>(PRESET_APPEARANCES[0].desc);
  const [customStartPrompt, setCustomStartPrompt] = useState('');
  const [statPoints, setStatPoints] = useState(20);
  const [selectedItems, setSelectedItems] = useState<string[]>([]); // Store IDs
  const [customItem, setCustomItem] = useState('');
  const [worldSetting, setWorldSetting] = useState('武侠修仙，南宋繁华与江湖暗流，带有系统流与后宫色彩。');
  const [appearanceImageLoading, setAppearanceImageLoading] = useState(false);
  
  // Legacy / New Game+ States
  const [legacyBonusDesc, setLegacyBonusDesc] = useState<string | null>(null);
  const [legacyInheritancePoints, setLegacyInheritancePoints] = useState(0);
  const [tempLegacyData, setTempLegacyData] = useState<{title: string, score: number} | null>(null);
  const [customLegacyItemName, setCustomLegacyItemName] = useState('');

  // Undo System
  const undoStack = useRef<any[]>([]);

  // Throttling States
  const [turnsSinceLastChar, setTurnsSinceLastChar] = useState(10); 
  const [turnsSinceLastItem, setTurnsSinceLastItem] = useState(0);

  // Combat States
  const [activeCombat, setActiveCombat] = useState<CombatData | null>(null);
  const [combatLog, setCombatLog] = useState<string[]>([]);
  const [combatPhase, setCombatPhase] = useState<'intro' | 'action' | 'result' | null>(null);
  const [showCombatItems, setShowCombatItems] = useState(false);
  const [combatModifiers, setCombatModifiers] = useState({ playerPowerAdd: 0, enemyPowerSub: 0 });
  const [combatLogCollapsed, setCombatLogCollapsed] = useState(true);

  // Interaction States (Letter)
  const [letterTarget, setLetterTarget] = useState<Character | null>(null);
  const [letterContent, setLetterContent] = useState('');

  // UI States
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [modalType, setModalType] = useState<'shop' | 'skills' | 'map' | 'characters' | 'summary' | 'legacy' | 'inventory' | 'letter' | null>(null);
  const [customAction, setCustomAction] = useState('');
  const [choicesExpanded, setChoicesExpanded] = useState(true);
  const [selectedScenarioId, setSelectedScenarioId] = useState('su_wanrou');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const loadInputRef = useRef<HTMLInputElement>(null);
  const legacyInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const initialRegistry: Record<string, ItemDef> = {};
    [...SHOP_ITEMS, ...STARTING_ITEMS].forEach(item => {
      initialRegistry[item.name] = item;
    });
    setItemRegistry(prev => ({ ...prev, ...initialRegistry }));
  }, []);

  useEffect(() => {
    if (currentScene?.scene_description) {
      let i = 0;
      setTypingText('');
      const interval = setInterval(() => {
        setTypingText(prev => prev + currentScene.scene_description.charAt(i));
        i++;
        if (i >= currentScene.scene_description.length) clearInterval(interval);
      }, 10);
      return () => clearInterval(interval);
    }
  }, [currentScene]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [history, typingText]);

  // --- Logic Functions ---

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const saveCheckpoint = () => {
    const snapshot = {
      state: {
         stats, affinities, knownCharacters, inventory, unlockedSkills, 
         unlockedLocations, location, history, 
         currentScene, gender, race, appearance, worldSetting, customStartPrompt,
         selectedScenarioId, activeCombat, combatLog, combatPhase, 
         combatModifiers, showCombatItems,
         turnsSinceLastChar, turnsSinceLastItem,
         skillsRegistry, locationsRegistry, turnCount,
         equipment, itemRegistry
      }
    };
    undoStack.current.push(JSON.parse(JSON.stringify(snapshot)));
    if (undoStack.current.length > 20) undoStack.current.shift(); 
  };

  const handleUndo = () => {
    if (undoStack.current.length === 0) {
        showToast("无路可退，无法撤回。");
        return;
    }
    const prev = undoStack.current.pop();
    if (!prev || !prev.state) {
        showToast("存档损坏，撤回失败。");
        return;
    }
    const s = prev.state;
    setStats(s.stats);
    setAffinities(s.affinities);
    setKnownCharacters(s.knownCharacters || []);
    setInventory(s.inventory || []);
    setUnlockedSkills(s.unlockedSkills || []);
    setUnlockedLocations(s.unlockedLocations || []);
    setLocation(s.location);
    setHistory(s.history || []);
    setCurrentScene(s.currentScene);
    setGender(s.gender);
    setRace(s.race);
    setAppearance(s.appearance);
    setWorldSetting(s.worldSetting);
    setActiveCombat(s.activeCombat);
    setCombatLog(s.combatLog || []);
    setCombatPhase(s.combatPhase);
    setCombatModifiers(s.combatModifiers);
    setTurnsSinceLastChar(s.turnsSinceLastChar);
    setTurnsSinceLastItem(s.turnsSinceLastItem);

    if (s.skillsRegistry) setSkillsRegistry(s.skillsRegistry || []);
    if (s.locationsRegistry) setLocationsRegistry(s.locationsRegistry || []);
    if (s.turnCount !== undefined) setTurnCount(s.turnCount);
    if (s.equipment) setEquipment(s.equipment);
    if (s.itemRegistry) setItemRegistry(s.itemRegistry || {});

    showToast("时光倒流，往事重演...");
  };

  const handleSaveGame = () => {
    const saveData = {
      version: '1.5',
      timestamp: Date.now(),
      state: {
         configMode, stats, affinities, knownCharacters, inventory, unlockedSkills, 
         unlockedLocations, location, history, 
         currentScene, gender, race, appearance, worldSetting, customStartPrompt,
         selectedScenarioId, activeCombat, combatLog, combatPhase, 
         combatModifiers, showCombatItems,
         turnsSinceLastChar, turnsSinceLastItem,
         skillsRegistry, locationsRegistry, turnCount,
         equipment, itemRegistry
      }
    };
    const blob = new Blob([JSON.stringify(saveData)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wuxia_save_${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("存档已下载到本地");
  };

  const handleLoadGame = () => {
    loadInputRef.current?.click();
  };

  const onLoadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.version && data.state) {
          const s = data.state;
          
          if (Array.isArray(s.history)) {
             s.history = s.history.map((h: any) => ({
                 ...h,
                 text: typeof h.text === 'object' ? (h.text.text || JSON.stringify(h.text)) : h.text,
                 choice: typeof h.choice === 'object' ? (h.choice.text || JSON.stringify(h.choice)) : h.choice
             }));
          }

          setConfigMode(s.configMode);
          setStats(s.stats);
          setAffinities(s.affinities);
          setKnownCharacters(s.knownCharacters || []); 
          setInventory(s.inventory || []);
          setUnlockedSkills(s.unlockedSkills || []);
          setUnlockedLocations(s.unlockedLocations || []);
          setLocation(s.location);
          setHistory(s.history || []);
          setCurrentScene(s.currentScene);
          setGender(s.gender || '男');
          setRace(s.race || '人族');
          setAppearance(s.appearance);
          setWorldSetting(s.worldSetting);
          setCustomStartPrompt(s.customStartPrompt || '');
          setSelectedScenarioId(s.selectedScenarioId);
          setActiveCombat(s.activeCombat);
          setCombatLog(s.combatLog || []);
          setCombatPhase(s.combatPhase);
          setCombatModifiers(s.combatModifiers || { playerPowerAdd: 0, enemyPowerSub: 0 });
          setTurnsSinceLastChar(s.turnsSinceLastChar || 10);
          setTurnsSinceLastItem(s.turnsSinceLastItem || 0);
          
          setSkillsRegistry(s.skillsRegistry || FALLBACK_SKILLS);
          setLocationsRegistry(s.locationsRegistry || FALLBACK_LOCATIONS);
          setTurnCount(s.turnCount || 0);

          setEquipment(s.equipment || { weapon: null, armor: null, accessory: null });
          setItemRegistry(s.itemRegistry || {});

          showToast("读取存档成功");
        } else {
          alert("存档文件格式错误");
        }
      } catch (err) {
        alert("读取失败: " + err);
      }
    };
    reader.readAsText(file);
    e.target.value = ''; 
  };

  const initWorld = async () => {
      setLoadingText("正在构建山川地理...");
      const prompt = `
        TASK: Initialize a Wuxia game world based on the setting: "${worldSetting}".
        PLAYER: ${race} ${gender}.
        
        OUTPUT JSON format:
        {
           "locations": [
              { "id": "loc_1", "name": "Name", "description": "Short desc", "x": 50, "y": 50, "icon": "🏯" }
           ],
           "skills": [
              { "id": "s_1", "name": "Skill Name", "desc": "Effect desc", "cost": 1, "category": "martial", "tier": 1, "effect": "Detailed effect", "statBonus": {"strength": 5} }
           ]
        }
        Use emoji for icons. Ensure IDs are unique string keys.
      `;
      
      try {
          const resultStr = await callGeminiAPI(prompt, true);
          const data = JSON.parse(resultStr);
          
          setLocationsRegistry(data.locations || []);
          setSkillsRegistry(data.skills || []);
          
          if (data.locations && data.locations.length > 0) {
              setUnlockedLocations([data.locations[0].id]);
              setLocation(data.locations[0].name);
          } else {
              setLocationsRegistry(FALLBACK_LOCATIONS);
              setUnlockedLocations(['jiangnan']);
          }
          
          if (!data.skills || data.skills.length === 0) {
              setSkillsRegistry(FALLBACK_SKILLS);
          }

      } catch (e) {
          console.error("World Gen Error", e);
          setLocationsRegistry(FALLBACK_LOCATIONS);
          setSkillsRegistry(FALLBACK_SKILLS);
          setUnlockedLocations(['jiangnan']);
          showToast("世界构建受阻，使用备用地图。");
      }
  };

  const evolveSkills = async () => {
      showToast("天道感应，新的机缘出现在世间...");
      
      const prompt = `
        TASK: Generate ONE new advanced skill for the Wuxia RPG.
        CONTEXT: World: "${worldSetting}". Turn: ${turnCount}.
        PLAYER STATS: Strength ${stats.strength}, Int ${stats.intelligence}, Charm ${stats.charm}.
        EXISTING SKILLS COUNT: ${skillsRegistry.length}.
        
        REQUIREMENTS:
        - Make it Tier 3 or higher.
        - The 'desc' should be vivid and poetic.
        - The 'effect' should explain specific gameplay benefits clearly.
        
        OUTPUT JSON:
        { "skill": { "id": "gen_s_${Date.now()}", "name": "...", "desc": "...", "cost": 5, "category": "...", "tier": 3, "effect": "...", "statBonus": {...} } }
      `;

      try {
          const resultStr = await callGeminiAPI(prompt, true);
          const data = JSON.parse(resultStr);
          if (data.skill) {
              setSkillsRegistry(prev => [...prev, data.skill]);
              showToast(`传说中的秘籍【${data.skill.name}】现世了！`);
          }
      } catch (e) {
          console.log("Skill Evo Failed", e);
      }
  };

  const handleEquip = (itemName: string) => {
      const item = itemRegistry[itemName];
      if (!item) return showToast("未知物品，无法装备。");
      
      let slot: keyof EquipmentState | null = null;
      if (item.type === 'weapon') slot = 'weapon';
      else if (item.type === 'armor') slot = 'armor';
      else if (item.type === 'accessory') slot = 'accessory';
      
      if (!slot) return showToast("此物无法穿戴。");

      setEquipment(prev => {
          const currentEquipped = prev[slot!];
          const newInv = inventory.filter(i => i !== itemName);
          if (currentEquipped) {
              setStats(s => {
                  const ns = { ...s };
                  if (currentEquipped.statBonus) {
                      Object.entries(currentEquipped.statBonus).forEach(([k, v]) => {
                          // @ts-ignore
                          ns[k] -= v;
                      });
                  }
                  return ns;
              });
              newInv.push(currentEquipped.name);
          }
          
          setStats(s => {
              const ns = { ...s };
              if (item.statBonus) {
                  Object.entries(item.statBonus).forEach(([k, v]) => {
                      // @ts-ignore
                      ns[k] = (ns[k] || 0) + v;
                  });
              }
              return ns;
          });
          
          setInventory(newInv);
          return { ...prev, [slot!]: item };
      });
      showToast(`已装备：${itemName}`);
  };

  const handleUnequip = (slot: keyof EquipmentState) => {
      const item = equipment[slot];
      if (!item) return;
      
      setEquipment(prev => ({ ...prev, [slot]: null }));
      setInventory(prev => [...prev, item.name]);
      
      setStats(s => {
          const ns = { ...s };
          if (item.statBonus) {
              Object.entries(item.statBonus).forEach(([k, v]) => {
                  // @ts-ignore
                  ns[k] -= v;
              });
          }
          return ns;
      });
      showToast(`已卸下：${item.name}`);
  };

  const handleUseItem = (itemName: string) => {
      const item = itemRegistry[itemName];
      if (!item || item.type !== 'consumable') return showToast("此物无法直接使用。");
      
      if (item.effect) {
         const effects = item.effect.split(',');
         setStats(prev => {
             const next = { ...prev };
             effects.forEach(eff => {
                 const [key, val] = eff.split(':');
                 if (key === 'heal') next.health = Math.min(100, next.health + parseInt(val));
                 else if (key === 'mood') next.mood = Math.min(100, next.mood + parseInt(val));
                 // @ts-ignore
                 else if (next[key] !== undefined) next[key] += parseInt(val);
             });
             return next;
         });
      }
      
      setInventory(prev => {
          const idx = prev.indexOf(itemName);
          const next = [...prev];
          if (idx > -1) next.splice(idx, 1);
          return next;
      });
      showToast(`使用了 ${itemName}`);
  };

  const handleNPCAction = (char: Character, action: 'ask' | 'learn' | 'gift' | 'chat' | 'letter') => {
      if (action === 'letter') {
          setLetterTarget(char);
          setLetterContent('');
          setModalType('letter');
          return;
      }

      setModalType(null);
      let promptPrefix = "";
      if (action === 'ask') promptPrefix = `Player Interaction: I politely ask ${char.name} about recent rumors or secrets.`;
      if (action === 'learn') promptPrefix = `Player Interaction: I request ${char.name} to give me some pointers on martial arts or wisdom.`;
      if (action === 'gift') promptPrefix = `Player Interaction: I give a gift to ${char.name} to improve our relationship.`;
      if (action === 'chat') promptPrefix = `Player Interaction: I chat casually with ${char.name} to deepen our bond.`;
      
      generateNextScene(null, promptPrefix);
  };

  const handleSendLetter = () => {
      if (!letterTarget || !letterContent.trim()) return;
      setModalType(null);
      const promptPrefix = `Player Interaction: I write a letter to ${letterTarget.name}. Content: "${letterContent}".`;
      generateNextScene(null, promptPrefix);
      setLetterContent('');
      setLetterTarget(null);
  };

  const identifyLegacyItems = async (items: string[]) => {
      if (items.length === 0) return {};
      setLoadingText("正在鉴定前世宝物...");
      const prompt = `
        TASK: Identify the following legacy Wuxia items based on their names: ${JSON.stringify(items)}.
        
        OUTPUT JSON OBJECT where keys are the exact item names provided, and values are ItemDef objects.
        
        REQUIREMENTS for each ItemDef:
        - "type": Determine if it's weapon, armor, accessory, or consumable based on name.
        - "rarity": 'rare', 'epic', or 'legendary'.
        - "desc": A rich, Wuxia-style description (appearance, material, lore).
        - "statBonus": Appropriate stats based on type (e.g. Weapon->Strength, Armor->Health).
        - "price": 0.
        - "icon": An appropriate emoji.
      `;
      try {
          const resultStr = await callGeminiAPI(prompt, true);
          return JSON.parse(resultStr);
      } catch (e) {
          console.error("Legacy ID failed", e);
          return {};
      }
  };

  const handleStartGame = async () => {
    if (selectedScenarioId === 'custom' && !customStartPrompt.trim()) {
      setError("请书写你的自定机缘，或者选择一个预设身份。");
      return;
    }
    setError('');
    setLoading(true);
    setLoadingText("正在开辟天地...");
    
    // Identify Legacy Items FIRST before world init
    const legacyIdentified = await identifyLegacyItems(legacyItems);
    
    await initWorld();

    const finalInventory = [...selectedItems, ...legacyItems]; 
    if (customItem.trim()) finalInventory.push(customItem.trim());
    
    const inventoryNames = finalInventory.map(idOrName => {
        // Check standard items
        const startItem = STARTING_ITEMS.find(i => i.name === idOrName); 
        if (startItem) return startItem.name;

        // Check Legacy items (prioritize identified ones)
        if (legacyIdentified[idOrName]) {
             setItemRegistry(prev => ({
                 ...prev,
                 [idOrName]: { ...legacyIdentified[idOrName], id: idOrName, name: idOrName }
             }));
             return idOrName;
        }
        
        // Fallback for custom or unknown items
        if (!itemRegistry[idOrName]) {
            setItemRegistry(prev => ({
                ...prev,
                [idOrName]: { id: idOrName, name: idOrName, type: 'misc', desc: '神秘的随身物品', price: 0, icon: '📦', rarity: 'common' }
            }));
        }
        return idOrName;
    });

    setInventory(inventoryNames);
    setAffinities({});
    setKnownCharacters([]); 

    try {
      setLoadingText("正在推演天机...");
      await generateNextScene(null);
      setConfigMode(false);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const generateNextScene = async (choice: string | null, specialContext?: string) => {
    saveCheckpoint();
    setLoading(true);
    setLoadingText("岁月流转...");
    setError('');

    const newTurn = turnCount + 1;
    setTurnCount(newTurn);

    if (newTurn > 1 && newTurn % 5 === 0) {
        evolveSkills(); 
    }

    try {
      const skillsNames = (unlockedSkills || []).map(id => skillsRegistry.find(s => s.id === id)?.name).filter(Boolean);
      const knownCharNames = knownCharacters.map(c => c.name).join(', ');
      
      let initialInstruction = "";
      if (selectedScenarioId === 'custom') {
        initialInstruction = `【开局机缘】: ${customStartPrompt}`;
      } else {
        initialInstruction = OPENING_SCENARIOS.find(o => o.id === selectedScenarioId)?.prompt || "【开始新的旅程】";
      }

      let instruction = specialContext || (choice ? `Player Action: "${choice}"` : (currentScene ? `Player custom action: "${customAction}"` : initialInstruction));

      const contextInjection = currentScene ? `CURRENT SCENE CONTEXT: Location: ${location}. Description: ${currentScene.scene_description}.` : "START OF GAME.";
      
      const visibleLocations = locationsRegistry.filter(l => unlockedLocations.includes(l.id)).map(l => l.name).join(', ');

      const prompt = `
        WORLD_SETTING: ${worldSetting}
        PLAYER_IDENTITY:
        - Gender: ${gender}, Race: ${race}, Appearance: ${appearance}
        - Stats: ${JSON.stringify(stats)}
        - Inventory: ${inventory.join(', ')}
        - Equipped: Weapon: ${equipment.weapon?.name}, Armor: ${equipment.armor?.name}
        - Unlocked Skills: ${skillsNames.join(', ')}
        - Current Location: ${location}
        
        KNOWLEDGE:
        - Known Locations: ${visibleLocations}
        - Known Characters: ${knownCharNames} (IMPORTANT: If the story involves a named character NOT in this list, you MUST include their details in the 'new_characters' array in the response.)
        
        TURN: ${newTurn}
        CONTEXT: ${contextInjection}
        ACTION: ${instruction}
        
        TASK: Generate next scene JSON.
        - "scene_description": >200 chars, vivid narrative.
        - "choices": 2-4 options.
        - "inventory_updates": { "add": ["Item Name" OR {"name": "Item Name", "type": "weapon/armor/etc", "rarity": "common/rare/epic/legendary", "desc": "Rich Wuxia description (material, origin)", "statBonus": {...}}], "remove": [] }
        - "new_characters": [ { "name": "...", "job": "...", "affinity": 0, "appearance": "...", "personality": "...", "background": "Brief bio...", "stats": { "strength": 10, "intelligence": 10, "charm": 10, "luck": 10, "potential": 10 } } ]
        - "character_thoughts": { "CharacterName": "Thought content..." }
        - "stat_changes": { "money": +/- int, "health": +/- int, ... }
        - "affinity_changes": { "CharacterName": +/- int } (Change affinity based on interactions. Crucial for "Renmai" system.)
        - "sp_reward": int
        
        RETURN JSON Structure matches 'Scene' interface.
      `;

      const result = await callGeminiAPI(prompt, true);
      const parsed: Scene = JSON.parse(result);
      
      if (typeof parsed.scene_description === 'object') {
          // @ts-ignore
          parsed.scene_description = parsed.scene_description.text || parsed.scene_description.description || JSON.stringify(parsed.scene_description);
      }
      
      if (!parsed.choices) parsed.choices = [];
      parsed.choices = parsed.choices.map((c: any) => {
          if (typeof c === 'string') return c;
          return c.text || c.choice_key || JSON.stringify(c);
      });

      if (parsed.new_characters && parsed.new_characters.length > 0) setTurnsSinceLastChar(0);
      else setTurnsSinceLastChar(prev => prev + 1);

      if (parsed.inventory_updates?.add && parsed.inventory_updates.add.length > 0) {
          setTurnsSinceLastItem(0);
          const newItems: string[] = [];
          parsed.inventory_updates.add.forEach(item => {
              if (typeof item === 'string') {
                  newItems.push(item);
                  if (!itemRegistry[item]) {
                      setItemRegistry(p => ({...p, [item]: { id: item, name: item, type: 'misc', desc: '未知物品', price: 0, rarity: 'common' } }));
                  }
              } else {
                  newItems.push(item.name);
                  setItemRegistry(p => ({...p, [item.name]: { ...item, id: item.name, price: item.price || 0, rarity: item.rarity || 'common' } }));
              }
          });
          setInventory(prev => [...prev, ...newItems]);
      } else {
          setTurnsSinceLastItem(prev => prev + 1);
      }
      
      if (parsed.inventory_updates?.remove) {
          setInventory(prev => {
              let next = [...prev];
              parsed.inventory_updates.remove?.forEach(r => { const i = next.indexOf(r); if(i>-1) next.splice(i,1); });
              return next;
          });
      }

      const newMoney = stats.money + (parsed.stat_changes?.money || 0);
      setStats(prev => ({
        ...prev,
        health: Math.min(100, Math.max(0, prev.health + (parsed.stat_changes?.health || 0))),
        qi: Math.min(200, Math.max(0, prev.qi + (parsed.stat_changes?.qi || 0))),
        strength: prev.strength + (parsed.stat_changes?.strength || 0),
        charm: prev.charm + (parsed.stat_changes?.charm || 0),
        intelligence: prev.intelligence + (parsed.stat_changes?.intelligence || 0),
        luck: prev.luck + (parsed.stat_changes?.luck || 0),
        potential: prev.potential + (parsed.stat_changes?.potential || 0),
        money: newMoney,
        fame: prev.fame + (parsed.stat_changes?.fame || 0),
        sp: prev.sp + (parsed.sp_reward || 0)
      }));

      if (parsed.new_characters && parsed.new_characters.length > 0) {
        setKnownCharacters(prev => {
           const next = [...prev];
           parsed.new_characters?.forEach(nc => {
             if (!next.some(existing => existing.name === nc.name)) {
               if (!nc.stats) nc.stats = { strength: 10, intelligence: 10, charm: 10, luck: 10, potential: 10 };
               next.push(nc);
               setAffinities(a => ({...a, [nc.name]: nc.affinity || 0}));
             }
           });
           return next;
        });
      }

      if (parsed.affinity_changes) {
        setAffinities(prev => {
          const next = { ...prev };
          Object.entries(parsed.affinity_changes).forEach(([name, val]) => {
            next[name] = (next[name] || 0) + val;
            setKnownCharacters(chars => {
                // Update affinity in known characters list immediately for UI responsiveness
                return chars.map(c => c.name === name ? { ...c, affinity: (next[name] || 0) } : c)
            });
          });
          return next;
        });
      }

      if (parsed.unlock_locations) {
          setUnlockedLocations(prev => {
              const next = [...prev];
              parsed.unlock_locations?.forEach(lid => {
                  if (!next.includes(lid)) next.push(lid);
              });
              return next;
          });
      }

      if (currentScene) {
        setHistory(prev => [...prev, { 
          text: currentScene.scene_description, 
          choice: choice || customAction || (specialContext?.includes("Combat Result") ? "战斗结果" : null) as any,
          thoughts: currentScene.character_thoughts,
          affinityChanges: currentScene.affinity_changes // Store for history display
        }]);
      }

      setCurrentScene(parsed);
      setLocation(parsed.location);
      setCustomAction('');
      if (parsed.combat_data) {
        setActiveCombat(parsed.combat_data);
        setCombatPhase('intro');
        setCombatLog([`遭遇敌手：${parsed.combat_data.enemy_name}`, parsed.combat_data.flavor_text]);
        setCombatModifiers({ playerPowerAdd: 0, enemyPowerSub: 0 });
        setCombatLogCollapsed(true);
      }
    } catch (err: any) { setError("天机混乱：" + err.message); } finally { setLoading(false); }
  };

  const useItemInCombatAI = async (itemName: string) => {
    saveCheckpoint();
    setLoading(true);
    setShowCombatItems(false);
    try {
      const prompt = `IN COMBAT: Player vs ${activeCombat?.enemy_name}. ITEM USED: ${itemName}. Return JSON { "impact_narrative": "...", "player_power_boost": int, "enemy_power_reduction": int, "is_consumed": bool }`;
      const resultStr = await callGeminiAPI(prompt, true);
      const result = JSON.parse(resultStr);
      setCombatLog(prev => [...prev, result.impact_narrative]);
      setCombatModifiers(prev => ({ playerPowerAdd: prev.playerPowerAdd + result.player_power_boost, enemyPowerSub: prev.enemyPowerSub + result.enemy_power_reduction }));
      if (result.is_consumed) setInventory(prev => { const next = [...prev]; const idx = next.indexOf(itemName); if (idx > -1) next.splice(idx, 1); return next; });
    } catch (e) { alert("道具失效..."); } finally { setLoading(false); }
  };

  const resolveCombat = async (strategy: 'burst' | 'skill' | 'defend') => {
    if (!activeCombat) return;
    saveCheckpoint();
    setLoading(true);
    const skillsNames = (unlockedSkills || []).map(id => skillsRegistry.find(s => s.id === id)?.name).filter(Boolean).join(', ');
    const prompt = `COMBAT: Player vs ${activeCombat.enemy_name}. Action: ${strategy}. Stats: Str ${stats.strength}, Int ${stats.intelligence}. Skills: ${skillsNames}. Return JSON { "combat_log": [], "player_damage_taken": 0, "qi_cost": 0, "is_victory": bool, "is_draw_or_escape": bool }`;
    try {
      const resultStr = await callGeminiAPI(prompt, true);
      const result = JSON.parse(resultStr);
      setCombatLog(prev => [...prev, ...(result.combat_log || ["战斗激烈..."])]);
      setStats(prev => ({ ...prev, health: Math.max(0, prev.health - (result.player_damage_taken || 0)), qi: Math.max(0, prev.qi - (result.qi_cost || 0)) }));
      setCombatPhase('result');
      if (result.is_victory) { setTimeout(() => { setActiveCombat(null); generateNextScene(null, `Combat Result: Victory over ${activeCombat.enemy_name}.`); }, 3000); }
      else if (result.is_draw_or_escape) { setTimeout(() => { setActiveCombat(null); generateNextScene(null, `Combat Result: Escaped ${activeCombat.enemy_name}.`); }, 3000); }
      else { setTimeout(() => { setActiveCombat(null); generateNextScene(null, `Combat Result: Defeated by ${activeCombat.enemy_name}.`); }, 3000); }
    } catch(err) { setCombatLog(prev => [...prev, "天机晦涩..."]); setTimeout(() => setActiveCombat(null), 2000); } finally { setLoading(false); }
  };

  const buyItem = (item: ShopItem) => {
    if (!itemRegistry[item.name]) setItemRegistry(p => ({...p, [item.name]: item}));

    if (item.currency === 'sp') {
        if (stats.sp < item.price) return showToast("修为不足。");
        setStats(prev => ({ ...prev, sp: prev.sp - item.price }));
        if (item.statBonus) {
           setStats(prev => { const next = { ...prev }; Object.entries(item.statBonus || {}).forEach(([key, val]) => { if (typeof next[key] === 'number') next[key as keyof Stats] += val as number; }); return next; });
           showToast(`兑换成功！${item.name}已生效。`); return;
        }
    } else {
        if (stats.money < item.price) return showToast("碎银不足。");
        setStats(prev => ({ ...prev, money: prev.money - item.price }));
    }
    setInventory(prev => [...prev, item.name]); showToast(`购买成功！${item.name}已放入背包。`);
  };

  const learnSkill = (skill: Skill) => {
    if (unlockedSkills.includes(skill.id)) return;
    if (stats.sp < skill.cost) return alert("修为不足");
    setUnlockedSkills(prev => [...prev, skill.id]);
    setStats(prev => {
      const newStats = { ...prev, sp: prev.sp - skill.cost };
      if (skill.statBonus) { Object.entries(skill.statBonus).forEach(([key, val]) => { const k = key as keyof Stats; if (typeof val === 'number') newStats[k] = (newStats[k] || 0) + val; }); }
      return newStats;
    });
    showToast(`习得【${skill.name}】！`);
  };

  const travelTo = (loc: LocationDef) => {
    setModalType(null);
    if (!unlockedLocations.includes(loc.id)) {
        setUnlockedLocations(prev => [...prev, loc.id]);
    }
    generateNextScene(null, `Travel Action: Travel to ${loc.name}.`);
  };

  const handleExportLegacy = () => { if (gameSummary) { const blob = new Blob([JSON.stringify({ version: '1.0', type: 'wuxia_legacy', timestamp: Date.now(), summary: gameSummary, finalStats: stats, history }, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `江湖回忆录_${gameSummary.title}.json`; a.click(); URL.revokeObjectURL(url); showToast("导出成功"); } };
  const handleExportText = () => { if (gameSummary) { const txt = `=== 穿越情缘 ===\n称号: ${gameSummary.title}\n评分: ${gameSummary.score}\n\n${gameSummary.narrative}\n\n评价: ${gameSummary.evaluation}`; const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `江湖传记_${gameSummary.title}.txt`; a.click(); URL.revokeObjectURL(url); showToast("导出成功"); } };
  const handleSummarizeGame = async () => { 
    setLoading(true); 
    setSidebarOpen(false); 
    setTimeout(async () => { 
        try { 
            const prompt = `SUMMARY REQUEST for ${gameSummary?.title || 'Player'}. Stats: ${JSON.stringify(stats)}. History: ${history.length} turns. Return JSON { "title": "...", "score": 80, "narrative": "...", "evaluation": "..." }. IMPORTANT: All content must be in Simplified Chinese (简体中文).`; 
            const res = await callGeminiAPI(prompt, true); 
            setGameSummary(JSON.parse(res)); 
            setModalType('summary'); 
        } catch(e) { console.error(e); } finally { setLoading(false); } 
    }, 100); 
  };
  
  const handleLegacyUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.type === 'wuxia_legacy' && data.summary) {
           setTempLegacyData({ title: data.summary.title, score: data.summary.score });
           const points = Math.floor((data.summary.score || 0) / 10) + 5; 
           setLegacyInheritancePoints(points);
           setLegacyBonusDesc(`继承前世【${data.summary.title}】的遗泽，获得 ${points} 点传承点数。`);
           setModalType('legacy');
        } else {
           showToast("传承印记模糊不清");
        }
      } catch (err) {
        showToast("读取失败: " + err);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const purchaseLegacyStat = () => { if (legacyInheritancePoints > 0) { setLegacyInheritancePoints(p => p - 1); setStatPoints(p => p + 2); } };
  const purchaseLegacyMoney = () => { if (legacyInheritancePoints > 0) { setLegacyInheritancePoints(p => p - 1); setStats(prev => ({...prev, money: prev.money + 100})); } };
  const purchaseLegacyItem = () => { 
    if (legacyInheritancePoints >= 2 && customLegacyItemName) { 
        setLegacyInheritancePoints(p => p - 2); 
        // We just store the name, real identification happens at game start
        setLegacyItems(prev => [...prev, customLegacyItemName]); 
        setCustomLegacyItemName(''); 
        showToast(`兑换成功：${customLegacyItemName}`); 
    } 
  };
  const updateStat = (key: keyof Stats, d: number) => { if(d>0&&statPoints<=0)return; setStats(p=>({...p,[key]:p[key]+d})); setStatPoints(p=>p-d); };
  const toggleItem = (name: string) => { if(selectedItems.includes(name)) setSelectedItems(p=>p.filter(i=>i!==name)); else { if(selectedItems.length>=3)return; setSelectedItems(p=>[...p,name]); } };
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => { const file = e.target.files?.[0]; if(!file) return; const reader = new FileReader(); reader.onload = async (ev) => { try { setAppearanceImageLoading(true); const desc = await describeImageAppearance(ev.target?.result as string); setAppearance(desc); setAppearanceImageLoading(false); } catch(e) { console.error(e); setAppearanceImageLoading(false); } }; reader.readAsDataURL(file); };
  
  const getRarityColor = (rarity?: Rarity) => {
      switch(rarity) {
          case 'rare': return 'text-blue-600 border-blue-200 bg-blue-50';
          case 'epic': return 'text-purple-600 border-purple-200 bg-purple-50';
          case 'legendary': return 'text-amber-600 border-amber-200 bg-amber-50';
          default: return 'text-stone-800 border-stone-200 bg-white';
      }
  };

  const ProgressBar = ({ label, value, max, color, icon }: any) => (
    <div className="space-y-1">
      <div className="flex justify-between text-[10px] font-bold text-stone-600"><span className="flex items-center gap-1"><Icon name={icon} size={10}/> {label}</span><span>{value}/{max}</span></div>
      <div className="w-full bg-stone-300 rounded-full h-1.5 overflow-hidden shadow-inner"><div className={`${color} h-1.5 transition-all duration-700`} style={{ width: `${Math.min(100, (value/max)*100)}%` }}></div></div>
    </div>
  );

  if (configMode) {
     return (
        <div className="min-h-screen flex items-center justify-center p-6 relative bg-[#ece5d8] overflow-y-auto">
            <div className="absolute inset-0 pointer-events-none opacity-5" style={{ backgroundImage: PAPER_TEXTURE }}></div>
            <div className="bg-white/95 p-10 rounded-[3rem] shadow-2xl border-4 border-stone-500 max-w-4xl w-full z-10 text-center my-10 relative animate-fade-in">
                 <h1 className="text-5xl font-bold text-stone-800 mb-2 tracking-[0.3em]">穿越情缘</h1>
                 <p className="text-stone-500 mb-8 italic text-sm">—— 江湖无限流 · 角色定制 ——</p>
                 <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 text-left mb-10">
                     <div>
                        <section className="mb-4">
                            <label className="block text-xs font-bold text-stone-400 mb-2 uppercase tracking-widest pl-2 border-l-4 border-stone-800">1. 身份设定</label>
                            <div className="grid grid-cols-2 gap-4">
                                <div><label className="text-[10px] text-stone-500">性别</label><input type="text" className="w-full p-3 border-2 rounded-xl" placeholder="性别" value={gender} onChange={e=>setGender(e.target.value)} /></div>
                                <div><label className="text-[10px] text-stone-500">种族</label><input type="text" className="w-full p-3 border-2 rounded-xl" placeholder="种族" value={race} onChange={e=>setRace(e.target.value)} /></div>
                            </div>
                        </section>
                        <section className="mb-4">
                             <label className="block text-xs font-bold text-stone-400 mb-2 uppercase tracking-widest pl-2 border-l-4 border-stone-800">2. 容貌与世界</label>
                             <div className="mb-2">
                                <label className="text-[10px] text-stone-500">手动描述容貌</label>
                                <textarea className="w-full p-3 border-2 rounded-xl h-20 mb-2 text-sm" value={appearance} onChange={e=>setAppearance(e.target.value)} />
                             </div>
                             <div>
                                <label className="text-[10px] text-stone-500">世界观设定</label>
                                <textarea className="w-full p-3 border-2 rounded-xl h-20 text-sm" value={worldSetting} onChange={e=>setWorldSetting(e.target.value)} />
                             </div>
                        </section>
                     </div>
                     <div>
                        <section className="bg-stone-50 p-4 rounded-3xl border mb-4">
                             <div className="flex justify-between mb-2"><span className="font-bold">初始属性</span><span>剩余: {statPoints}</span></div>
                             {[{k:'strength',l:'武力'},{k:'intelligence',l:'才智'},{k:'charm',l:'魅力'},{k:'luck',l:'气运'},{k:'potential',l:'根骨'}].map(o=>(
                                 <div key={o.k} className="flex justify-between items-center mb-1">
                                     <span className="text-sm">{o.l}</span>
                                     <div>
                                         <button onClick={()=>updateStat(o.k as any, -1)} className="px-2 border rounded hover:bg-stone-200">-</button>
                                         <span className="mx-2 w-6 inline-block text-center">{(stats as any)[o.k]}</span>
                                         <button onClick={()=>updateStat(o.k as any, 1)} className="px-2 border rounded hover:bg-stone-200">+</button>
                                     </div>
                                 </div>
                             ))}
                        </section>
                        <section>
                            <label className="block text-xs font-bold text-stone-400 mb-2 uppercase tracking-widest pl-2 border-l-4 border-stone-800">3. 开局信物</label>
                            <div className="flex gap-2 flex-wrap mb-2">{STARTING_ITEMS.map(i=><button key={i.name} onClick={()=>toggleItem(i.name)} className={`px-2 py-1 border rounded text-xs ${selectedItems.includes(i.name)?'bg-amber-100 border-amber-400 font-bold':''}`}>{i.name}</button>)}</div>
                            <input type="text" placeholder="自定义一件物品..." className="w-full p-2 border rounded text-xs" value={customItem} onChange={e => setCustomItem(e.target.value)} />
                            {/* Legacy Items Display Area */}
                            {legacyItems.length > 0 && (
                                <div className="mt-3 p-3 bg-amber-50 rounded-xl border border-amber-200">
                                    <label className="text-[10px] text-amber-800 font-bold block mb-1 uppercase">传承之物 (进入游戏后自动鉴定)</label>
                                    <div className="flex gap-2 flex-wrap">
                                        {legacyItems.map((item, idx) => (
                                            <span key={idx} className="text-xs bg-white px-2 py-1 rounded-lg border border-amber-300 flex items-center gap-1 shadow-sm text-amber-900 font-medium">
                                                <span>🏆</span> {item}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </section>
                        <section className="mt-4">
                            <label className="block text-xs font-bold text-stone-400 mb-2 uppercase tracking-widest pl-2 border-l-4 border-stone-800">4. 身世背景</label>
                            <select className="w-full p-3 border-2 rounded-xl mb-2 text-sm" value={selectedScenarioId} onChange={e => setSelectedScenarioId(e.target.value)}>
                              {OPENING_SCENARIOS.map(s => <option key={s.id} value={s.id}>{s.name} - {s.char}</option>)}
                            </select>
                            {selectedScenarioId === 'custom' && (
                              <textarea 
                                className="w-full p-3 border-2 rounded-xl h-24 text-sm" 
                                placeholder="请在此输入你的自定义开局剧情..."
                                value={customStartPrompt}
                                onChange={e => setCustomStartPrompt(e.target.value)}
                              />
                            )}
                        </section>
                     </div>
                 </div>
                 <button onClick={handleStartGame} disabled={loading} className="w-full py-4 bg-stone-800 text-white rounded-2xl font-bold text-xl hover:bg-stone-700 shadow-xl">{loading ? loadingText : "开启江湖路"}</button>
                 {error && <p className="text-red-500 mt-2">{error}</p>}
                 
                 <input type="file" ref={legacyInputRef} className="hidden" accept=".json" onChange={handleLegacyUpload} />
                 <input type="file" ref={loadInputRef} className="hidden" accept=".json" onChange={onLoadFile} />
                 <div className="absolute top-4 right-4 flex gap-2">
                     <button onClick={()=>legacyInputRef.current?.click()} className="text-xs bg-amber-100 p-2 rounded hover:bg-amber-200">前世传承</button>
                     <button onClick={handleLoadGame} className="text-xs bg-stone-100 p-2 rounded hover:bg-stone-200">读取存档</button>
                 </div>
            </div>
            {/* Legacy Modal Inside Config Mode */}
            {modalType === 'legacy' && (
                <div className="fixed inset-0 z-[200] bg-black/80 flex items-center justify-center p-6">
                    <div className="bg-[#f2ece2] rounded-[3rem] w-full max-w-3xl p-10 relative text-center shadow-2xl border-4 border-amber-600">
                        <button onClick={() => setModalType(null)} className="absolute top-8 right-8 p-2 hover:bg-stone-300 rounded-full"><Icon name="X"/></button>
                        <h2 className="text-3xl font-bold mb-4 text-amber-900">传承与遗泽</h2>
                        {legacyBonusDesc && <p className="mb-6 text-stone-600 italic">{legacyBonusDesc}</p>}
                        <div className="text-xl font-bold mb-6 text-amber-700">可用点数: {legacyInheritancePoints}</div>
                        <div className="grid grid-cols-1 gap-4 text-left">
                            <button onClick={purchaseLegacyStat} disabled={legacyInheritancePoints < 1} className="p-4 bg-white rounded-xl border flex justify-between items-center hover:bg-stone-50 disabled:opacity-50"><span>兑换属性 (+2)</span><span className="font-bold">1点</span></button>
                            <button onClick={purchaseLegacyMoney} disabled={legacyInheritancePoints < 1} className="p-4 bg-white rounded-xl border flex justify-between items-center hover:bg-stone-50 disabled:opacity-50"><span>兑换碎银 (+100)</span><span className="font-bold">1点</span></button>
                            <div className="p-4 bg-white rounded-xl border flex flex-col gap-2">
                                <div className="flex justify-between items-center"><span>兑换传家宝</span><span className="font-bold">2点</span></div>
                                <div className="flex gap-2">
                                    <input type="text" placeholder="输入宝物名称..." className="flex-1 p-2 border rounded text-sm" value={customLegacyItemName} onChange={e => setCustomLegacyItemName(e.target.value)} />
                                    <button onClick={purchaseLegacyItem} disabled={legacyInheritancePoints < 2 || !customLegacyItemName} className="px-4 bg-stone-800 text-white rounded text-sm disabled:opacity-50">兑换</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
     );
  }

  return (
    <div className="h-screen w-full flex flex-col md:flex-row overflow-hidden relative bg-[#f4eee4]">
      {toastMessage && <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[200] bg-stone-800 text-white px-6 py-3 rounded-full shadow-2xl flex items-center gap-3 animate-slide-down border-2 border-amber-500"><Icon name="Award" className="text-amber-400"/><span className="font-bold tracking-wide">{toastMessage}</span></div>}
      {loading && <div className="fixed inset-0 z-[300] bg-black/40 backdrop-blur-sm flex items-center justify-center"><div className="bg-stone-800 text-white px-8 py-6 rounded-3xl shadow-2xl flex flex-col items-center gap-4 animate-pulse border border-stone-600"><Icon name="Compass" className="animate-spin text-amber-500" size={32}/><span className="font-bold tracking-widest text-lg">{loadingText}</span></div></div>}
      <input type="file" ref={loadInputRef} className="hidden" accept=".json" onChange={onLoadFile} />

      <aside className={`fixed md:relative z-40 inset-y-0 left-0 w-80 bg-[#dfd6c5] border-r-2 border-stone-400 transform transition-transform duration-500 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'} flex flex-col shadow-2xl`}>
        <div className="p-6 border-b border-stone-400 bg-[#d4c9b3] flex justify-between items-center"><h2 className="text-xl font-bold text-stone-800">侠客档案</h2><button onClick={() => setSidebarOpen(false)} className="md:hidden p-2"><Icon name="X" size={20}/></button></div>
        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
            <section className="space-y-4">
                <h3 className="text-[10px] font-bold text-stone-500 uppercase tracking-widest border-l-2 border-stone-600 pl-2">核心属性</h3>
                <ProgressBar label="气血" value={stats.health} max={100} color="bg-rose-600" icon="Heart" />
                <ProgressBar label="真气" value={stats.qi} max={200} color="bg-cyan-600" icon="Flame" />
                <div className="grid grid-cols-2 gap-2 mt-2">{[{k:'strength',l:'武力'},{k:'intelligence',l:'才智'},{k:'charm',l:'魅力'},{k:'luck',l:'气运'},{k:'potential',l:'根骨'}].map(o=>(<div key={o.k} className="bg-white/40 p-2 rounded-xl flex justify-between"><span className="text-[10px]">{o.l}</span><span className="font-bold">{(stats as any)[o.k]}</span></div>))}</div>
            </section>
            
            <section className="space-y-3 pt-2">
                <h3 className="text-[10px] font-bold text-stone-500 uppercase tracking-widest border-l-2 border-stone-600 pl-2">个人信息</h3>
                <div className="bg-white/40 p-3 rounded-xl space-y-2 text-xs">
                     <div className="flex justify-between border-b border-stone-300 pb-1"><span>性别/种族</span><span className="font-bold text-stone-800">{gender} / {race}</span></div>
                     <div className="flex justify-between border-b border-stone-300 pb-1"><span>碎银</span><span className="font-bold text-amber-700">{stats.money}</span></div>
                     <div className="flex justify-between border-b border-stone-300 pb-1"><span>修为</span><span className="font-bold text-purple-700">{stats.sp}</span></div>
                     <div><span className="block mb-1 text-stone-500">容貌</span><p className="italic text-stone-600 leading-tight">{appearance.length > 20 ? appearance.substring(0, 20) + '...' : appearance}</p></div>
                </div>
            </section>
        </div>
        
        <div className="p-4 border-t border-stone-400 bg-stone-200/50 grid grid-cols-4 gap-2">
          <button onClick={() => setModalType('shop')} className="flex flex-col items-center gap-1 text-[9px] font-bold text-stone-500 hover:text-stone-900"><Icon name="ShoppingBag" size={18}/> 商城</button>
          <button onClick={() => setModalType('skills')} className="flex flex-col items-center gap-1 text-[9px] font-bold text-stone-500 hover:text-stone-900"><Icon name="Star" size={18}/> 功法</button>
          <button onClick={() => setModalType('map')} className="flex flex-col items-center gap-1 text-[9px] font-bold text-stone-500 hover:text-stone-900"><Icon name="Map" size={18}/> 地图</button>
          <button onClick={() => setModalType('inventory')} className="flex flex-col items-center gap-1 text-[9px] font-bold text-stone-500 hover:text-stone-900"><Icon name="Package" size={18}/> 行囊</button>
          <button onClick={() => setModalType('characters')} className="flex flex-col items-center gap-1 text-[9px] font-bold text-stone-500 hover:text-stone-900"><Icon name="Users" size={18}/> 人脉</button>
          <button onClick={handleSummarizeGame} className="col-span-3 flex flex-col items-center gap-1 text-[9px] font-bold text-stone-500 hover:text-amber-700 bg-white/20 rounded"><Icon name="FileText" size={18}/> 总结与存档</button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-full relative overflow-hidden bg-cover bg-center" style={{ backgroundImage: `url('https://images.unsplash.com/photo-1542332213-31f87348057f?q=80&w=2070&auto=format&fit=crop')`, backgroundBlendMode: 'overlay', backgroundColor: '#f4eee4' }}>
        {activeCombat && (
            <div className="absolute inset-0 z-50 bg-stone-900/95 flex flex-col items-center justify-center p-6 text-white font-serif animate-fade-in">
                <h2 className="text-4xl font-bold text-red-500 mb-8">VS {activeCombat.enemy_name}</h2>
                <div className="w-full max-w-xl bg-stone-800 rounded-2xl mb-8 p-4 border border-stone-600">
                    <button onClick={()=>setCombatLogCollapsed(!combatLogCollapsed)} className="w-full flex justify-between items-center text-sm font-bold text-stone-400 mb-2"><span>Combat Log</span><Icon name="ChevronDown" className={combatLogCollapsed?'':'rotate-180'}/></button>
                    <div className={`${combatLogCollapsed?'h-8':'h-48'} overflow-y-auto transition-all custom-scrollbar`}>
                        {combatLog.map((l,i)=><p key={i} className="text-xs text-stone-300 mb-1">{l}</p>)}
                    </div>
                </div>
                {combatPhase === 'action' ? (
                  <div className="grid grid-cols-3 gap-4">
                     <button onClick={()=>resolveCombat('burst')} className="p-4 bg-rose-900 rounded-xl">内劲爆发</button>
                     <button onClick={()=>resolveCombat('skill')} className="p-4 bg-blue-900 rounded-xl">奇招突袭</button>
                     <button onClick={()=>resolveCombat('defend')} className="p-4 bg-stone-700 rounded-xl">沉稳防守</button>
                  </div>
                ) : combatPhase === 'intro' ? <button onClick={()=>setCombatPhase('action')} className="px-12 py-4 bg-white text-black rounded-2xl font-bold">开始战斗</button> : <div className="text-2xl animate-pulse">战斗结束</div>}
            </div>
        )}

        <div ref={scrollRef} className={`flex-1 overflow-y-auto p-6 md:p-12 space-y-10 custom-scrollbar transition-all duration-500 ${choicesExpanded ? 'pb-80' : 'pb-32'}`}>
            {history.map((h, i) => (
                <div key={i} className="animate-fade-in opacity-80">
                  {h.choice && <div className="flex justify-end mb-6"><div className="bg-stone-800 text-stone-100 px-6 py-3 rounded-2xl rounded-tr-none text-sm border-l-4 border-amber-500 shadow-lg">我：{typeof h.choice === 'object' ? (h.choice as any).text || JSON.stringify(h.choice) : h.choice}</div></div>}
                  <div className="bg-white/90 border border-stone-300 p-8 rounded-3xl text-stone-900 leading-relaxed font-serif text-lg shadow-sm">
                    {typeof h.text === 'object' ? (h.text as any).text || JSON.stringify(h.text) : h.text}
                    {h.thoughts && Object.entries(h.thoughts).map(([n, t]) => <div key={n} className="mt-2 text-sm text-stone-500 italic">【{n}】 {t}</div>)}
                    {h.affinityChanges && (
                      <div className="flex flex-wrap gap-2 mt-4 border-t border-dashed border-stone-300 pt-3">
                        {Object.entries(h.affinityChanges).map(([name, val]) => (
                          <span key={name} className={`text-xs font-bold px-2 py-1 rounded-md flex items-center gap-1 ${(val as number) > 0 ? 'bg-rose-100 text-rose-700 border border-rose-200' : 'bg-stone-200 text-stone-600 border border-stone-300'}`}>
                            {(val as number) > 0 ? <Icon name="Heart" size={10} className="text-rose-500" /> : <Icon name="Wind" size={10} />}
                            {name} {(val as number) > 0 ? '+' : ''}{val as number}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
            ))}
            {currentScene && (
                <div className="animate-fade-in">
                  <div className="text-xs font-bold text-stone-600 mb-4 bg-white/60 px-4 py-1.5 rounded-full inline-block border">{location}</div>
                  <div className="bg-white p-10 rounded-[2.5rem] border-2 border-stone-300 shadow-2xl text-stone-900 leading-9 font-serif text-xl">
                    {typingText}
                    {currentScene.character_thoughts && <div className="mt-8 pt-4 border-t border-dashed bg-stone-50/50 p-4 rounded-xl space-y-2">
                        {Object.entries(currentScene.character_thoughts).map(([n,t])=><div key={n} className="text-sm italic text-stone-600 flex gap-2"><span className="font-bold text-stone-800 whitespace-nowrap">【{n}】</span><span>{t}</span></div>)}
                    </div>}
                    {currentScene.affinity_changes && (
                      <div className="flex flex-wrap gap-2 mt-4 pt-3">
                        {Object.entries(currentScene.affinity_changes).map(([name, val]) => (
                          <span key={name} className={`text-xs font-bold px-2 py-1 rounded-md flex items-center gap-1 animate-pop-in ${(val as number) > 0 ? 'bg-rose-100 text-rose-700 border border-rose-200' : 'bg-stone-200 text-stone-600 border border-stone-300'}`}>
                            {(val as number) > 0 ? <Icon name="Heart" size={10} className="text-rose-500" /> : <Icon name="Wind" size={10} />}
                            {name} {(val as number) > 0 ? '+' : ''}{val as number}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
            )}
        </div>

        <div className={`absolute bottom-0 inset-x-0 bg-[#dfd6c5]/95 border-t-2 border-stone-400 z-30 transition-all duration-500 ${choicesExpanded ? 'translate-y-0' : 'translate-y-[calc(100%-88px)]'}`}>
            <button onClick={() => setChoicesExpanded(!choicesExpanded)} className="absolute -top-10 left-1/2 -translate-x-1/2 bg-stone-800 text-white p-2 rounded-t-xl"><Icon name="ChevronUp" className={choicesExpanded ? 'rotate-180' : ''}/></button>
            <div className="p-6 max-w-5xl mx-auto space-y-5">
                <div className={`flex flex-col gap-3 transition-opacity duration-300 ${choicesExpanded ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
                   {currentScene && !currentScene.game_over && !activeCombat && (currentScene.choices || []).map((c,i)=><button key={i} onClick={()=>generateNextScene(c)} className="w-full p-4 bg-white/80 hover:bg-white border-2 border-stone-300 rounded-2xl text-sm font-bold text-left shadow-sm">{c}</button>)}
                </div>
                <div className="flex gap-3 h-12">
                   <button onClick={handleUndo} className="px-4 bg-stone-200 text-stone-600 rounded-2xl border-2 border-stone-300 hover:bg-stone-300"><Icon name="Undo" size={20} /></button>
                   <input type="text" className="flex-1 px-6 bg-white border-2 border-stone-300 rounded-2xl outline-none" placeholder="输入行动..." value={customAction} onChange={e=>setCustomAction(e.target.value)} onKeyDown={e=>e.key==='Enter'&&generateNextScene(null)}/>
                   <button onClick={()=>generateNextScene(null)} className="px-8 bg-stone-800 text-white rounded-2xl font-bold"><Icon name="Send"/> 落笔</button>
                </div>
            </div>
        </div>
      </main>

      {/* --- MODALS --- */}

      {/* INVENTORY MODAL */}
      {modalType === 'inventory' && (
         <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-6 animate-fade-in">
           <div className="bg-[#f2ece2] rounded-[3rem] shadow-2xl border-4 border-stone-500 w-full max-w-4xl p-10 flex flex-col relative h-[85vh]">
              <button onClick={() => setModalType(null)} className="absolute top-8 right-8 p-2 hover:bg-stone-200 rounded-full"><Icon name="X"/></button>
              <h2 className="text-3xl font-bold mb-6 tracking-widest border-b-2 border-stone-300 pb-4 flex items-center gap-3"><Icon name="Package"/> 行囊与装备</h2>
              
              <div className="flex gap-8 h-full overflow-hidden">
                {/* Equipment Column */}
                <div className="w-1/3 flex flex-col gap-4">
                   <h3 className="font-bold text-stone-500 uppercase tracking-widest text-sm">当前穿戴</h3>
                   {(['weapon', 'armor', 'accessory'] as const).map(slot => {
                       const item = equipment[slot];
                       const colorClass = getRarityColor(item?.rarity);
                       return (
                           <div key={slot} className={`p-4 rounded-2xl border-2 flex items-center justify-between ${colorClass} ${!item ? 'border-stone-200 bg-white' : ''}`}>
                               <div className="flex items-center gap-3">
                                   <div className="w-10 h-10 bg-white/50 rounded-lg flex items-center justify-center text-xl">
                                       {slot === 'weapon' ? '⚔️' : slot === 'armor' ? '🛡️' : '💍'}
                                   </div>
                                   <div>
                                       <div className="text-xs opacity-60 uppercase">{slot}</div>
                                       <div className="font-bold">{item ? item.name : "空"}</div>
                                   </div>
                               </div>
                               {item && <button onClick={() => handleUnequip(slot)} className="text-xs opacity-70 hover:opacity-100 p-1 rounded font-bold">卸下</button>}
                           </div>
                       )
                   })}
                   {/* Simplified Stats Summary from Gear */}
                   <div className="mt-4 p-4 bg-stone-100 rounded-2xl text-xs text-stone-600">
                       <h4 className="font-bold mb-2">装备加成</h4>
                       {Object.values(equipment).every(x => !x) ? <p>暂无装备加成</p> : 
                        (['weapon','armor','accessory'] as const).map(slot => {
                            const i = equipment[slot];
                            if(!i || !i.statBonus) return null;
                            return Object.entries(i.statBonus).map(([k,v]) => <div key={k+slot} className="flex justify-between"><span>{k}</span><span>+{v}</span></div>)
                        })
                       }
                   </div>
                </div>

                {/* Inventory Grid */}
                <div className="flex-1 flex flex-col">
                    <h3 className="font-bold text-stone-500 uppercase tracking-widest text-sm mb-4">背包物品 ({inventory.length})</h3>
                    <div className="flex-1 overflow-y-auto custom-scrollbar grid grid-cols-2 gap-4 content-start">
                        {inventory.length === 0 ? <p className="text-stone-400 italic">空空如也...</p> : 
                         inventory.map((itemName, idx) => {
                             const details = itemRegistry[itemName] || { name: itemName, type: 'misc', desc: '未知物品', icon: '📦', rarity: 'common' };
                             const canEquip = ['weapon', 'armor', 'accessory'].includes(details.type);
                             const canUse = details.type === 'consumable';
                             const colorClass = getRarityColor(details.rarity);
                             
                             return (
                                 <div key={idx} className={`p-4 rounded-2xl border-2 transition-all shadow-sm group ${colorClass}`}>
                                     <div className="flex justify-between items-start mb-2">
                                         <div className="flex items-center gap-2">
                                             <span className="text-2xl">{details.icon}</span>
                                             <span className="font-bold">{details.name}</span>
                                         </div>
                                         <span className="text-[10px] bg-white/50 px-2 py-0.5 rounded uppercase font-bold">{details.type}</span>
                                     </div>
                                     <p className="text-xs opacity-70 mb-3 min-h-[2.5em]">{details.desc}</p>
                                     <div className="flex gap-2">
                                         {canEquip && <button onClick={() => handleEquip(itemName)} className="flex-1 bg-stone-800 text-white text-xs py-1.5 rounded-lg hover:bg-stone-700">装备</button>}
                                         {canUse && <button onClick={() => handleUseItem(itemName)} className="flex-1 bg-amber-600 text-white text-xs py-1.5 rounded-lg hover:bg-amber-500">使用</button>}
                                         {!canEquip && !canUse && <span className="flex-1 text-center text-xs opacity-50 py-1.5">不可用</span>}
                                     </div>
                                 </div>
                             )
                         })
                        }
                    </div>
                </div>
              </div>
           </div>
         </div>
      )}

      {/* --- RE-ADDED MODALS FOR CHARACTERS, SHOP, ETC --- */}

      {modalType === 'shop' && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-6 animate-fade-in">
           <div className="bg-[#f2ece2] rounded-[3rem] shadow-2xl border-4 border-stone-500 w-full max-w-2xl p-10 flex flex-col relative">
              <button onClick={() => setModalType(null)} className="absolute top-8 right-8 p-2 hover:bg-stone-200 rounded-full"><Icon name="X"/></button>
              <h2 className="text-3xl font-bold mb-8 tracking-widest border-b-2 border-stone-300 pb-4">江湖黑市</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[400px] overflow-y-auto custom-scrollbar pr-2">
                {SHOP_ITEMS.map(item => {
                  const colorClass = getRarityColor(item.rarity);
                  return (
                  <div key={item.id} className={`p-4 rounded-2xl border-2 flex justify-between items-center group shadow-sm hover:shadow-md ${colorClass}`}>
                    <div className="flex-1">
                      <div className="flex items-center gap-2"><span className="text-xl">{item.icon}</span><span className="font-bold">{item.name}</span></div>
                      <p className="text-[10px] opacity-70">{item.desc}</p>
                      <div className="text-xs font-bold mt-1">{item.price} {item.currency === 'sp' ? '修为' : '碎银'}</div>
                    </div>
                    <button onClick={() => buyItem(item)} className="ml-4 px-4 py-2 bg-stone-800 text-white rounded-xl text-xs">购买</button>
                  </div>
                  )
                })}
              </div>
           </div>
        </div>
      )}

      {modalType === 'map' && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-6 animate-fade-in">
           <div className="bg-[#f2ece2] rounded-[3rem] shadow-2xl border-4 border-stone-500 w-full max-w-4xl p-10 flex flex-col relative h-[85vh]">
              <button onClick={() => setModalType(null)} className="absolute top-8 right-8 p-2 hover:bg-stone-200 rounded-full"><Icon name="X"/></button>
              <h2 className="text-3xl font-bold mb-6 tracking-widest border-b-2 border-stone-300 pb-4 flex items-center gap-3"><Icon name="Map"/> 天下舆图</h2>
              <div className="flex-1 overflow-y-auto custom-scrollbar relative bg-[#e6dfd0] rounded-2xl p-4 border-2 border-stone-300">
                  <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: `radial-gradient(#a8a29e 1px, transparent 1px)`, backgroundSize: '20px 20px' }}></div>
                  {(locationsRegistry || []).length === 0 ? (
                      <div className="flex items-center justify-center h-full text-stone-500 animate-pulse">地图绘制中...</div>
                  ) : (
                      <div className="relative w-full h-[600px]">
                          {(locationsRegistry || []).map(loc => {
                              const isUnlocked = unlockedLocations.includes(loc.id);
                              const isCurrent = location === loc.name;
                              return (
                                <div key={loc.id} className={`absolute flex flex-col items-center gap-2 transform -translate-x-1/2 -translate-y-1/2 transition-all duration-500 cursor-pointer group`} style={{ left: `${loc.x}%`, top: `${loc.y}%` }} onClick={() => isUnlocked && travelTo(loc)}>
                                    <div className={`w-12 h-12 flex items-center justify-center rounded-full text-2xl shadow-lg border-2 z-10 ${isCurrent ? 'bg-amber-600 border-amber-800 text-white scale-110 ring-4 ring-amber-200' : isUnlocked ? 'bg-white border-stone-400 text-stone-800 hover:scale-110 hover:border-amber-500' : 'bg-stone-300 border-stone-400 text-stone-400 grayscale'}`}>{loc.icon || '📍'}</div>
                                    {isUnlocked ? <div className="bg-white/90 px-3 py-1 rounded-lg text-xs font-bold text-stone-800 shadow-md border border-stone-200 whitespace-nowrap group-hover:bg-amber-50">{loc.name}</div> : <div className="bg-stone-200/80 px-2 py-1 rounded text-[10px] text-stone-500 shadow-sm border border-stone-300">???</div>}
                                    {isUnlocked && <div className="absolute bottom-full mb-2 w-48 bg-stone-800 text-white text-[10px] p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20">{loc.description}</div>}
                                </div>
                              );
                          })}
                      </div>
                  )}
              </div>
           </div>
        </div>
      )}

      {modalType === 'skills' && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-6 animate-fade-in">
           <div className="bg-[#f2ece2] rounded-[3rem] shadow-2xl border-4 border-stone-500 w-full max-w-4xl p-10 flex flex-col relative h-[85vh]">
              <button onClick={() => setModalType(null)} className="absolute top-8 right-8 p-2 hover:bg-stone-200 rounded-full"><Icon name="X"/></button>
              <div className="flex items-center gap-4 mb-6 border-b-2 border-stone-300 pb-4">
                  <h2 className="text-3xl font-bold tracking-widest flex items-center gap-3"><Icon name="Star"/> 功法绝学</h2>
                  <span className="text-xs font-bold bg-purple-100 text-purple-800 px-3 py-1 rounded-full">剩余修为: {stats.sp}</span>
              </div>
              <div className="flex-1 overflow-y-auto custom-scrollbar pr-4">
                 {(skillsRegistry || []).length === 0 ? <div className="text-center text-stone-500 mt-20 animate-pulse">正在感悟天地法则...</div> : 
                     ['martial', 'logic', 'charm'].map(cat => {
                        const catSkills = (skillsRegistry || []).filter(s => s.category === cat);
                        if (catSkills.length === 0) return null;
                        return (
                           <div key={cat} className="mb-8">
                              <h3 className="text-sm font-bold text-stone-400 mb-4 uppercase tracking-[0.2em] flex items-center gap-2">
                                  {cat === 'martial' ? <Icon name="Shield" size={14}/> : cat === 'logic' ? <Icon name="BookOpen" size={14}/> : <Icon name="Zap" size={14}/>}
                                  {cat === 'martial' ? '武道' : cat === 'logic' ? '才智' : '奇术'}
                              </h3>
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {catSkills.map(s => {
                                  const isUnlocked = unlockedSkills.includes(s.id);
                                  const canUnlock = !isUnlocked && stats.sp >= s.cost;
                                  return (
                                    <div key={s.id} className={`p-4 rounded-2xl border-2 transition-all flex flex-col justify-between h-full ${isUnlocked ? 'bg-amber-50 border-amber-400 shadow-inner' : 'bg-white border-stone-200 hover:border-stone-400'}`}>
                                      <div>
                                          <div className="flex justify-between items-start mb-2">
                                            <span className={`text-sm font-bold ${isUnlocked ? 'text-amber-900' : 'text-stone-700'}`}>{s.name}</span>
                                          </div>
                                          <p className="text-xs text-stone-500 mb-2">{s.desc}</p>
                                          {s.statBonus && <div className="flex flex-wrap gap-1 mb-2">{Object.entries(s.statBonus).map(([k,v]) => <span key={k} className="text-[10px] bg-stone-100 px-1 rounded text-stone-600">{k === 'strength' ? '武力' : k === 'intelligence' ? '才智' : k === 'charm' ? '魅力' : k}+{v}</span>)}</div>}
                                      </div>
                                      <div className="mt-2">
                                         {isUnlocked ? <div className="w-full py-2 bg-amber-50 text-amber-700 rounded-lg text-xs font-bold text-center border border-amber-200">已习得</div> :
                                            <button onClick={() => learnSkill(s)} disabled={!canUnlock} className="w-full py-2 bg-stone-800 text-white rounded-lg text-xs hover:bg-stone-700 disabled:opacity-50 disabled:cursor-not-allowed">
                                                {canUnlock ? `感悟 (消耗 ${s.cost} 修为)` : `修为不足 (${s.cost})`}
                                            </button>
                                         }
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                           </div>
                        );
                     })
                 }
              </div>
           </div>
        </div>
      )}

      {/* Characters Modal - Updated with Bio/Intro */}
      {modalType === 'characters' && (
        <div className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-6">
          <div className="bg-[#f2ece2] rounded-[3rem] w-full max-w-5xl p-10 relative flex flex-col h-[85vh]">
            <button onClick={()=>setModalType(null)} className="absolute top-8 right-8"><Icon name="X"/></button>
            <h2 className="text-3xl font-bold mb-4 flex items-center gap-3"><Icon name="Users"/> 江湖人脉</h2>
            <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {knownCharacters.length === 0 ? <div className="text-stone-500 italic col-span-2 text-center py-10">暂无结识的江湖侠士，快去闯荡江湖吧！</div> : knownCharacters.map((c,i)=> (
                    <div key={i} className="p-6 border rounded-2xl bg-white shadow-sm flex flex-col gap-3">
                      <div className="flex justify-between items-start">
                        <div>
                            <div className="font-bold text-xl text-stone-900">{c.name}</div>
                            <div className="text-xs text-stone-500 italic mt-1">{c.job}</div>
                        </div>
                        <div className="text-rose-600 font-bold bg-rose-50 px-2 py-1 rounded-lg border border-rose-100 flex items-center gap-1"><Icon name="Heart" size={14}/> {affinities[c.name]||0}</div>
                      </div>
                      
                      {/* Character Bio/Intro Section */}
                      <div className="bg-stone-50/50 rounded-xl p-3 text-xs text-stone-600 border border-stone-200 leading-relaxed">
                          {c.personality && <div className="mb-1"><span className="font-bold text-stone-700">【性格】</span> {c.personality}</div>}
                          {c.background ? <div><span className="font-bold text-stone-700">【生平】</span> {c.background}</div> : <div className="italic text-stone-400">暂无详细生平记录...</div>}
                      </div>

                      {/* Character Stats Display */}
                      <div className="bg-stone-50 rounded-xl p-3 grid grid-cols-5 gap-1 text-center border border-stone-200">
                          <div><div className="text-[9px] text-stone-400 mb-1">武力</div><div className="font-bold text-sm text-stone-700">{c.stats?.strength || '?'}</div></div>
                          <div><div className="text-[9px] text-stone-400 mb-1">才智</div><div className="font-bold text-sm text-stone-700">{c.stats?.intelligence || '?'}</div></div>
                          <div><div className="text-[9px] text-stone-400 mb-1">魅力</div><div className="font-bold text-sm text-stone-700">{c.stats?.charm || '?'}</div></div>
                          <div><div className="text-[9px] text-stone-400 mb-1">气运</div><div className="font-bold text-sm text-stone-700">{c.stats?.luck || '?'}</div></div>
                          <div><div className="text-[9px] text-stone-400 mb-1">根骨</div><div className="font-bold text-sm text-stone-700">{c.stats?.potential || '?'}</div></div>
                      </div>

                      <div className="grid grid-cols-4 gap-2 mt-auto">
                        <button onClick={() => handleNPCAction(c, 'chat')} className="py-2.5 bg-blue-50 hover:bg-blue-100 rounded-lg text-[10px] font-bold text-blue-800 flex flex-col items-center justify-center gap-1 transition-colors"><Icon name="MessageCircle" size={16}/> 闲聊</button>
                        <button onClick={() => handleNPCAction(c, 'learn')} className="py-2.5 bg-purple-50 hover:bg-purple-100 rounded-lg text-[10px] font-bold text-purple-800 flex flex-col items-center justify-center gap-1 transition-colors"><Icon name="BookOpen" size={16}/> 请教</button>
                        <button onClick={() => handleNPCAction(c, 'gift')} className="py-2.5 bg-rose-50 hover:bg-rose-100 rounded-lg text-[10px] font-bold text-rose-800 flex flex-col items-center justify-center gap-1 transition-colors"><Icon name="Smile" size={16}/> 赠礼</button>
                        <button onClick={() => handleNPCAction(c, 'letter')} className="py-2.5 bg-amber-50 hover:bg-amber-100 rounded-lg text-[10px] font-bold text-amber-800 flex flex-col items-center justify-center gap-1 transition-colors"><Icon name="PenTool" size={16}/> 书信</button>
                      </div>
                    </div>
                  ))}
                </div>
            </div>
          </div>
        </div>
      )}

      {modalType === 'letter' && letterTarget && (
        <div className="fixed inset-0 z-[200] bg-black/60 flex items-center justify-center p-6">
           <div className="bg-[#f2ece2] rounded-[2rem] w-full max-w-lg p-8 relative shadow-2xl border-4 border-stone-400">
               <button onClick={() => setModalType('characters')} className="absolute top-4 right-4"><Icon name="X" size={20}/></button>
               <h3 className="text-xl font-bold mb-4 text-stone-800">致 {letterTarget.name} 的书信</h3>
               <textarea 
                  className="w-full h-40 p-4 border-2 border-stone-300 rounded-xl bg-white/50 mb-4 font-serif focus:border-amber-500 outline-none" 
                  placeholder="写下你想说的话..."
                  value={letterContent}
                  onChange={(e) => setLetterContent(e.target.value)}
               />
               <button onClick={handleSendLetter} className="w-full py-3 bg-stone-800 text-white rounded-xl font-bold hover:bg-stone-700 transition-colors">飞鸽传书</button>
           </div>
        </div>
      )}

      {modalType === 'summary' && gameSummary && (
        <div className="fixed inset-0 z-[200] bg-black/80 flex items-center justify-center p-6">
           <div className="bg-stone-900 rounded-[3rem] w-full max-w-3xl p-10 text-white text-center relative">
               <h1 className="text-4xl font-bold text-amber-500 mb-4">{gameSummary.title}</h1>
               <div className="text-6xl font-bold text-white mb-6">{gameSummary.score} <span className="text-xl text-stone-500">分</span></div>
               <p className="mb-8 text-lg leading-relaxed text-stone-300 italic">"{gameSummary.narrative}"</p>
               <div className="bg-stone-800 p-6 rounded-2xl mb-8 text-left">
                   <h3 className="text-amber-500 font-bold mb-2 uppercase tracking-widest text-xs">江湖评价</h3>
                   <p className="text-sm text-stone-400">{gameSummary.evaluation}</p>
               </div>
               <div className="flex gap-4 justify-center">
                   <button onClick={handleExportText} className="px-8 py-3 bg-stone-700 rounded-xl font-bold hover:bg-stone-600">导出传记</button>
                   <button onClick={handleExportLegacy} className="px-8 py-3 bg-amber-600 rounded-xl font-bold hover:bg-amber-500 text-white shadow-lg shadow-amber-900/50">生成传承印记</button>
                   <button onClick={() => setModalType(null)} className="px-8 py-3 border border-stone-600 rounded-xl font-bold hover:bg-stone-800">返回</button>
               </div>
           </div>
        </div>
      )}

    </div>
  );
};

export default App;