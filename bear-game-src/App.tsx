
import React, { useState, useEffect, useRef } from 'react';
import { 
  GameState, Player, Bear, TerrainType, HexCoordinate, CardType, Card, Entity, VisualEffect, LootDrop 
} from './types';
import { 
  MAP_DATA, SPAWN_POINT, BEAR_SPAWN_POINT, TREASURE_BEAR_SPAWN, TERRAIN_PROPERTIES 
} from './constants';
import { 
  getHexNeighbors, areHexesEqual, generateDeck, coordToString, 
  getDistance 
} from './utils';
import HexBoard3D from './components/HexBoard3D';
import { CharacterAvatar, BearAvatar } from './components/Avatars';
import { CardRevealOverlay } from './components/CardRevealOverlay';
import { 
  Swords, Shield, Footprints, Skull, Apple, Scroll, Play, RefreshCw, Trophy, AlertTriangle, Heart, Crown, Tent, ScrollText, Volume2, VolumeX, Coins, BookOpen, User, Flame, Sparkles, Layers, ArrowLeft, ExternalLink, Bot
} from 'lucide-react';

// --- Sound Synthesizer (Web Audio API) ---
class SoundSynth {
  ctx: AudioContext | null = null;
  enabled: boolean = false;
  bgmNodes: AudioNode[] = [];
  isBgmPlaying: boolean = false;

  init() {
    if (!this.ctx && typeof window !== 'undefined') {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
        this.init();
        this.resume();
        this.startBgm();
    } else {
        this.stopBgm();
    }
    return this.enabled;
  }

  startBgm() {
    if (!this.enabled || !this.ctx || this.isBgmPlaying) return;
    this.resume();

    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    let lastOut = 0; 
    for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + (0.02 * white)) / 1.02;
        lastOut = data[i];
        data[i] *= 3.5; 
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    
    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.value = 400; 

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.value = 0.03;

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.ctx.destination);
    noise.start();

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 100;
    
    const oscGain = this.ctx.createGain();
    oscGain.gain.value = 0.05;
    
    osc.connect(oscGain);
    oscGain.connect(this.ctx.destination);
    osc.start();

    this.bgmNodes = [noise, noiseFilter, noiseGain, osc, oscGain];
    this.isBgmPlaying = true;
  }

  stopBgm() {
    this.bgmNodes.forEach(node => {
        try { (node as any).stop?.(); } catch(e){}
        node.disconnect();
    });
    this.bgmNodes = [];
    this.isBgmPlaying = false;
  }

  playDice() { if (this.enabled) { this.playNoise(0.2); setTimeout(() => this.playNoise(0.2), 100); setTimeout(() => this.playNoise(0.3), 250); } }
  playStep() { this.playTone(600, 'sine', 0.05, 0.05); }
  playCard() { this.playTone(1200, 'sine', 0.1, 0.05); setTimeout(() => this.playTone(1600, 'sine', 0.2, 0.05), 50); }
  playError() { this.playTone(150, 'sawtooth', 0.3, 0.1); setTimeout(() => this.playTone(120, 'sawtooth', 0.3, 0.1), 150); }
  playSlash() { this.playNoise(0.15); this.playTone(200, 'sawtooth', 0.1, 0.1); }
  playGrowl() { this.playTone(80, 'sawtooth', 0.4, 0.2); setTimeout(() => this.playTone(60, 'square', 0.4, 0.2), 100); }
  playDamage() { this.playTone(100, 'square', 0.1, 0.2); }
  playDeath() { this.playTone(150, 'sawtooth', 0.3, 0.2); setTimeout(() => this.playTone(100, 'sawtooth', 0.4, 0.2), 200); }
  playWin() { const notes = [523.25, 659.25, 783.99, 1046.50]; notes.forEach((f, i) => setTimeout(() => this.playTone(f, 'triangle', 0.4, 0.1), i * 150)); }
  playBell() { const notes = [880, 1174.66, 880, 1174.66, 1318.51]; notes.forEach((f, i) => setTimeout(() => this.playTone(f, 'sine', 0.45, 0.14), i * 240)); }
  playLoot() { this.playTone(1500, 'sine', 0.1, 0.1); setTimeout(() => this.playTone(2000, 'sine', 0.1, 0.1), 100); }
  playHeal() { this.playTone(440, 'sine', 0.3, 0.05); setTimeout(() => this.playTone(554, 'sine', 0.3, 0.05), 150); setTimeout(() => this.playTone(659, 'sine', 0.6, 0.05), 300); }
  playExplosion() { this.playNoise(0.4, 'brown'); this.playTone(100, 'sawtooth', 0.3, 0.3, false); }

  private playTone(freq: number, type: OscillatorType, duration: number, vol: number = 0.1, ramp = true) {
    if (!this.enabled || !this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    if (ramp) {
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    } else {
        gain.gain.setValueAtTime(vol, this.ctx.currentTime + duration - 0.05);
        gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + duration);
    }
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  private playNoise(duration: number, type: 'white' | 'brown' = 'white') {
     if (!this.enabled || !this.ctx) return;
     if (this.ctx.state === 'suspended') this.ctx.resume();

     const bufferSize = this.ctx.sampleRate * duration;
     const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
     const data = buffer.getChannelData(0);
     for (let i = 0; i < bufferSize; i++) {
       data[i] = Math.random() * 2 - 1;
     }
     const noise = this.ctx.createBufferSource();
     noise.buffer = buffer;
     const gain = this.ctx.createGain();
     gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
     gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
     noise.connect(gain);
     gain.connect(this.ctx.destination);
     noise.start();
  }
}

const sfx = new SoundSynth();

const ALL_HERO_TEMPLATES: Omit<Player, 'position'>[] = [
    { id: 'p1', type: 'PLAYER', name: '小紅帽', hp: 2, maxHp: 2, isDead: false, apples: 0, inventory: [], hasTreasureMap: false, hasClaimedTreasure: false, color: '#ef4444' },
    { id: 'p2', type: 'PLAYER', name: '大富豪', hp: 3, maxHp: 3, isDead: false, apples: 0, inventory: [], hasTreasureMap: false, hasClaimedTreasure: false, color: '#3b82f6' },
    { id: 'p3', type: 'PLAYER', name: '大臣', hp: 2, maxHp: 2, isDead: false, apples: 0, inventory: [], hasTreasureMap: false, hasClaimedTreasure: false, color: '#b45309' },
    { id: 'p4', type: 'PLAYER', name: '獵人', hp: 3, maxHp: 3, isDead: false, apples: 0, inventory: [], hasTreasureMap: false, hasClaimedTreasure: false, color: '#15803d' },
    { id: 'p5', type: 'PLAYER', name: '村長', hp: 2, maxHp: 2, isDead: false, apples: 0, inventory: [], hasTreasureMap: false, hasClaimedTreasure: false, color: '#60a5fa' },
];

const getInitialPlayers = (count: number, selectedHeroIds?: string[]): Player[] => {
    const orderedIds = selectedHeroIds && selectedHeroIds.length > 0 ? [...selectedHeroIds] : [];
    ALL_HERO_TEMPLATES.forEach(h => {
        if (!orderedIds.includes(h.id)) orderedIds.push(h.id);
    });
    return orderedIds.slice(0, count).map(id => {
        const tpl = ALL_HERO_TEMPLATES.find(h => h.id === id) || ALL_HERO_TEMPLATES[0];
        return { ...tpl, position: SPAWN_POINT, inventory: [] };
    });
};

const INITIAL_BEARS: Bear[] = [
  { id: 'b1', type: 'BEAR', name: '大壞熊', position: BEAR_SPAWN_POINT, hp: 6, maxHp: 6, isDead: false },
  { id: 'b2', type: 'BEAR', name: '寶藏守護熊', position: TREASURE_BEAR_SPAWN, hp: 4, maxHp: 4, isDead: false },
];

export default function App() {
  const [deck, setDeck] = useState<Card[]>(generateDeck());
  const [gameState, setGameState] = useState<GameState>({
    gameStatus: 'SETUP',
    players: [], 
    bears: JSON.parse(JSON.stringify(INITIAL_BEARS)),
    loot: [],
    brokenBridges: [],
    currentPlayerIndex: 0,
    turnPhase: 'DRAW',
    moveSteps: 0,
    gameLog: ['請選擇玩家人數開始遊戲...'],
    winner: null,
    turnCount: 1,
  });

  const isEmbed = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('embed') === '1';
  const isPreview = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('preview') === '1';
  const [reachableHexes, setReachableHexes] = useState<HexCoordinate[]>([]);
  const [visualEffects, setVisualEffects] = useState<VisualEffect[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(!isEmbed); 
  const [showRules, setShowRules] = useState(false);
  const [lastDrawnCard, setLastDrawnCard] = useState<{ card: Card; bonus: number } | null>(null);
  const [cardReveal, setCardReveal] = useState<{
    playerName: string;
    card: Card;
    isOrchardChoice: boolean;
    orchardBonus: number;
    isBot: boolean;
  } | null>(null);
  const [combatBanner, setCombatBanner] = useState<string | null>(null);
  const [bellVictory, setBellVictory] = useState<{ ringerId: string; ringerName: string; winnerId: string } | null>(null);
  const [autoPlay, setAutoPlay] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const audioInitialized = useRef(false);

  // Setup Mode & Character Selection
  const [setupMode, setSetupMode] = useState<{ total: number; humans: number }>({ total: 3, humans: 1 });
  const [selectedHeroes, setSelectedHeroes] = useState<string[]>(['p1']);

  useEffect(() => {
    if (isEmbed) return;
    const handleInteraction = () => {
        if (!audioInitialized.current) {
            sfx.init();
            sfx.enabled = true; 
            audioInitialized.current = true;
            sfx.startBgm();
        }
        sfx.resume();
    };
    window.addEventListener('click', handleInteraction);
    return () => window.removeEventListener('click', handleInteraction);
  }, [isEmbed]);

  useEffect(() => {
    sfx.enabled = soundEnabled;
    if (soundEnabled && audioInitialized.current) {
        sfx.startBgm();
    } else {
        sfx.stopBgm();
    }
  }, [soundEnabled]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [gameState.gameLog]);

  // Auto-dismiss card reveal overlay (0.85s flip + ~2s pause so players can read clearly)
  useEffect(() => {
    if (!cardReveal) return;
    if (cardReveal.isOrchardChoice && !cardReveal.isBot) return;
    const isTreasure = cardReveal.card.type !== CardType.NUMBER;
    const delay = cardReveal.isBot ? 2200 : isTreasure ? 3200 : 2850;
    const timer = setTimeout(() => setCardReveal(null), delay);
    return () => clearTimeout(timer);
  }, [cardReveal]);

  // Helper: check if player has any combat or bridge action available
  const hasAvailableActions = (player: Player | null | undefined, state: GameState) => {
    if (!player || player.isDead) return false;
    const hasAce = player.inventory.some((c) => c.type === CardType.ACE);
    const hasFace = player.inventory.some((c) => c.type === CardType.FACE);
    if (!hasAce && !hasFace) return false;

    const adjBear = state.bears.some((b) => !b.isDead && getDistance(b.position, player.position) < 2);
    const adjPlayer = state.players.some(
      (p) => !p.isDead && p.id !== player.id && getDistance(p.position, player.position) < 2
    );
    const adjBridge =
      hasFace &&
      getHexNeighbors(player.position).some(
        (n) =>
          MAP_DATA.get(coordToString(n)) === TerrainType.BRIDGE &&
          !state.brokenBridges.some((b) => areHexesEqual(b, n))
      );
    return adjBear || adjPlayer || adjBridge;
  };

  // Auto-end human turn in ACTION phase when no combat/bridge actions are available
  useEffect(() => {
    if (gameState.gameStatus !== 'PLAYING' || gameState.turnPhase !== 'ACTION' || cardReveal || bellVictory || autoPlay) return;
    const activePlayer = gameState.players[gameState.currentPlayerIndex];
    if (!activePlayer || activePlayer.isBot || activePlayer.isDead) return;

    if (!hasAvailableActions(activePlayer, gameState)) {
      const timer = setTimeout(() => {
        endTurn();
      }, 450);
      return () => clearTimeout(timer);
    }
  }, [gameState.turnPhase, gameState.currentPlayerIndex, gameState.gameStatus, gameState.players, gameState.bears, gameState.brokenBridges, cardReveal, bellVictory, autoPlay]);

  // Bot & Auto-Play Logic
  useEffect(() => {
    if (gameState.gameStatus !== 'PLAYING' || bellVictory) return;
    const currentPlayer = gameState.players[gameState.currentPlayerIndex];
    if (!currentPlayer || (!currentPlayer.isBot && !autoPlay) || currentPlayer.isDead) return;

    if (gameState.turnPhase === 'DRAW') {
      const timer = setTimeout(() => {
        drawTurnCard();
      }, 850);
      return () => clearTimeout(timer);
    } else if (gameState.turnPhase === 'ORCHARD_CHOICE') {
      const timer = setTimeout(() => {
        const bearNear = gameState.bears.some(
          (b) => !b.isDead && getDistance(b.position, currentPlayer.position) <= 1
        );
        if (bearNear) {
          chooseOrchardMove();
        } else {
          chooseOrchardFruit();
        }
      }, 1250);
      return () => clearTimeout(timer);
    } else if (gameState.turnPhase === 'MOVE') {
      if (cardReveal) return;
      const timer = setTimeout(() => {
        if (reachableHexes.length > 0) {
          const maxOtherApples = Math.max(
            0,
            ...gameState.players
              .filter((p) => p.id !== currentPlayer.id)
              .map((p) => p.apples)
          );
          const wantsToWin =
            currentPlayer.hasClaimedTreasure ||
            (currentPlayer.apples >= 12 && currentPlayer.apples > maxOtherApples);

          const shelterHex = reachableHexes.find(
            (h) => MAP_DATA.get(coordToString(h)) === TerrainType.SHELTER
          );
          const treasureHex = currentPlayer.hasTreasureMap
            ? reachableHexes.find((h) => MAP_DATA.get(coordToString(h)) === TerrainType.TREASURE)
            : undefined;
          const orchardHexes = reachableHexes.filter(
            (h) => MAP_DATA.get(coordToString(h)) === TerrainType.ORCHARD
          );
          const nonShelterHexes = reachableHexes.filter(
            (h) => MAP_DATA.get(coordToString(h)) !== TerrainType.SHELTER
          );

          const hasAttackCard = currentPlayer.inventory.some(
            (c) => c.type === CardType.ACE || c.type === CardType.FACE
          );
          const mapHolders = hasAttackCard
            ? gameState.players.filter(
                (p) =>
                  !p.isDead &&
                  p.id !== currentPlayer.id &&
                  (p.hasTreasureMap || p.hasClaimedTreasure)
              )
            : [];
          let huntHex: HexCoordinate | undefined;
          if (mapHolders.length > 0 && nonShelterHexes.length > 0) {
            let bestDist = Infinity;
            nonShelterHexes.forEach((h) => {
              mapHolders.forEach((targetP) => {
                const d = getDistance(h, targetP.position);
                if (d < bestDist) {
                  bestDist = d;
                  huntHex = h;
                }
              });
            });
          }

          let chosenMove: HexCoordinate;
          if (wantsToWin && shelterHex) {
            chosenMove = shelterHex;
          } else if (treasureHex) {
            chosenMove = treasureHex;
          } else if (huntHex) {
            chosenMove = huntHex;
          } else if (orchardHexes.length > 0) {
            chosenMove = orchardHexes[Math.floor(Math.random() * orchardHexes.length)];
          } else if (nonShelterHexes.length > 0) {
            chosenMove = nonShelterHexes[Math.floor(Math.random() * nonShelterHexes.length)];
          } else {
            chosenMove = reachableHexes[Math.floor(Math.random() * reachableHexes.length)];
          }
          handleHexClick(chosenMove);
        }
      }, 850);
      return () => clearTimeout(timer);
    } else if (gameState.turnPhase === 'ACTION') {
      if (cardReveal) return;
      const timer = setTimeout(() => {
        const hasAce = currentPlayer.inventory.some((c) => c.type === CardType.ACE);
        const hasFace = currentPlayer.inventory.some((c) => c.type === CardType.FACE);
        const adjMapTarget =
          hasAce || hasFace
            ? gameState.players.find(
                (p) =>
                  !p.isDead &&
                  p.id !== currentPlayer.id &&
                  (p.hasTreasureMap || p.hasClaimedTreasure) &&
                  getDistance(p.position, currentPlayer.position) < 2
              )
            : undefined;

        if (adjMapTarget) {
          attackEntity(adjMapTarget, hasAce ? CardType.ACE : CardType.FACE);
        } else {
          endTurn();
        }
      }, 850);
      return () => clearTimeout(timer);
    }
  }, [gameState.turnPhase, gameState.currentPlayerIndex, reachableHexes, gameState.gameStatus, gameState.players, cardReveal, autoPlay, bellVictory]);


  const startGame = (totalPlayers: number, humanCount: number, heroIds?: string[]) => {
      sfx.playWin(); // Sound feedback
      const players = getInitialPlayers(totalPlayers, heroIds);
      
      // Set Bots
      players.forEach((p, index) => {
          if (index >= humanCount) {
              p.isBot = true;
              p.name += " (電腦)";
          }
      });

      setLastDrawnCard(null);
      setCardReveal(null);
      setBellVictory(null);
      setAutoPlay(humanCount === 0);
      setGameState({
          gameStatus: 'PLAYING',
          players: players,
          bears: JSON.parse(JSON.stringify(INITIAL_BEARS)),
          loot: [],
          brokenBridges: [],
          currentPlayerIndex: 0,
          turnPhase: 'DRAW',
          moveSteps: 0,
          gameLog: [`遊戲開始！共有 ${totalPlayers} 位勇者 (${humanCount} 位玩家) 進入果園。`],
          winner: null,
          turnCount: 1
      });
  };

  const toggleSound = () => {
      const isEnabled = sfx.toggle();
      setSoundEnabled(isEnabled);
  };

  const triggerVisualEffect = (position: HexCoordinate, type: VisualEffect['type']) => {
      const id = Date.now();
      setVisualEffects(prev => [...prev, { id, position, type }]);
      setTimeout(() => {
          setVisualEffects(prev => prev.filter(e => e.id !== id));
      }, 1000);
  };

  const addLog = (msg: string) => {
    setGameState(prev => ({ ...prev, gameLog: [...prev.gameLog, `第 ${prev.turnCount} 頁: ${msg}`] }));
  };

  const resetGame = () => {
    setDeck(generateDeck());
    setGameState({
        gameStatus: 'SETUP',
        players: [],
        bears: JSON.parse(JSON.stringify(INITIAL_BEARS)),
        loot: [],
        brokenBridges: [],
        currentPlayerIndex: 0,
        turnPhase: 'DRAW',
        moveSteps: 0,
        gameLog: ['遊戲重置。請選擇人數。'],
        winner: null,
        turnCount: 1,
    });
    setReachableHexes([]);
    setVisualEffects([]);
    setLastDrawnCard(null);
    setCardReveal(null);
    setBellVictory(null);
    setAutoPlay(false);
  };

  const drawTurnCard = () => {
    const activePlayer = gameState.players[gameState.currentPlayerIndex];
    if (gameState.turnPhase !== 'DRAW' || !activePlayer || activePlayer.isDead) return;

    const card = drawCard();
    sfx.playCard();
    const terrain = MAP_DATA.get(coordToString(activePlayer.position));
    const isOrchard = terrain === TerrainType.ORCHARD;
    const bonus = isOrchard ? (TERRAIN_PROPERTIES[TerrainType.ORCHARD]?.appleBonus || 0) : 0;

    let msg = `${activePlayer.name} 抽了一張牌【${card.rank === 'Joker' ? '鬼牌' : card.rank}】：`;
    const updatedPlayers = [...gameState.players];
    const p = {
      ...updatedPlayers[gameState.currentPlayerIndex],
      inventory: [...updatedPlayers[gameState.currentPlayerIndex].inventory],
    };

    if (card.type === CardType.JOKER) {
      msg += `獲得寶物「藏寶圖」！快前往左側懸崖寶箱尋寶！`;
      p.hasTreasureMap = true;
      p.inventory.push(card);
      updatedPlayers[gameState.currentPlayerIndex] = p;
      sfx.playLoot();
      triggerVisualEffect(p.position, 'GOLD');
      setLastDrawnCard({ card, bonus: -1 });
      setCardReveal({
        playerName: activePlayer.name,
        card,
        isOrchardChoice: false,
        orchardBonus: 0,
        isBot: !!activePlayer.isBot || autoPlay,
      });
      addLog(msg);
      setGameState(prev => ({ ...prev, players: updatedPlayers, moveSteps: 0, turnPhase: 'ACTION' }));
      return;
    }

    if (card.type === CardType.ACE) {
      msg += `獲得武器「魔法劍 (Ace)」！可一刀斬殺敵人或野熊！`;
      p.inventory.push(card);
      updatedPlayers[gameState.currentPlayerIndex] = p;
      sfx.playLoot();
      triggerVisualEffect(p.position, 'GOLD');
      setLastDrawnCard({ card, bonus: -1 });
      setCardReveal({
        playerName: activePlayer.name,
        card,
        isOrchardChoice: false,
        orchardBonus: 0,
        isBot: !!activePlayer.isBot || autoPlay,
      });
      addLog(msg);
      setGameState(prev => ({ ...prev, players: updatedPlayers, moveSteps: 0, turnPhase: 'ACTION' }));
      return;
    }

    if (card.type === CardType.FACE) {
      msg += `獲得鎧甲「騎士護甲 (${card.rank})」！可抵禦一次攻擊，或攻擊/燒橋！`;
      p.inventory.push(card);
      updatedPlayers[gameState.currentPlayerIndex] = p;
      sfx.playLoot();
      triggerVisualEffect(p.position, 'GOLD');
      setLastDrawnCard({ card, bonus: -1 });
      setCardReveal({
        playerName: activePlayer.name,
        card,
        isOrchardChoice: false,
        orchardBonus: 0,
        isBot: !!activePlayer.isBot || autoPlay,
      });
      addLog(msg);
      setGameState(prev => ({ ...prev, players: updatedPlayers, moveSteps: 0, turnPhase: 'ACTION' }));
      return;
    }

    // Number card (2 - 10): represents movement steps, or Orchard choice!
    setLastDrawnCard({ card, bonus: isOrchard ? bonus : -1 });

    if (isOrchard) {
      msg += `身處果園！可選擇「摘果子」或「移動 ${card.value} 步」。`;
      addLog(msg);
      setCardReveal({
        playerName: activePlayer.name,
        card,
        isOrchardChoice: true,
        orchardBonus: bonus,
        isBot: !!activePlayer.isBot || autoPlay,
      });
      setGameState(prev => ({ ...prev, moveSteps: card.value, turnPhase: 'ORCHARD_CHOICE' }));
      return;
    }

    const moves = calculateMovesList(card.value, activePlayer.position);
    setCardReveal({
      playerName: activePlayer.name,
      card,
      isOrchardChoice: false,
      orchardBonus: 0,
      isBot: !!activePlayer.isBot || autoPlay,
    });

    if (moves.length === 0) {
      msg += `可移動 ${card.value} 步，但是被困住了！`;
      addLog(msg);
      setGameState(prev => ({ ...prev, moveSteps: card.value, turnPhase: 'ACTION' }));
    } else {
      msg += `可移動 ${card.value} 步。`;
      addLog(msg);
      setReachableHexes(moves);
      setGameState(prev => ({ ...prev, moveSteps: card.value, turnPhase: 'MOVE' }));
    }
  };

  const chooseOrchardFruit = () => {
    const activePlayer = gameState.players[gameState.currentPlayerIndex];
    if (gameState.turnPhase !== 'ORCHARD_CHOICE' || !activePlayer || !lastDrawnCard) return;

    const bonus = TERRAIN_PROPERTIES[TerrainType.ORCHARD]?.appleBonus || 0;
    const gained = lastDrawnCard.card.value + bonus;
    const updatedPlayers = [...gameState.players];
    updatedPlayers[gameState.currentPlayerIndex] = {
      ...activePlayer,
      apples: activePlayer.apples + gained,
    };

    sfx.playLoot();
    triggerVisualEffect(activePlayer.position, 'GOLD');
    addLog(`${activePlayer.name} 選擇在果園摘果子，採集了 ${lastDrawnCard.card.value}${bonus > 0 ? ` + ${bonus} (果園豐收)` : ''} 顆蘋果！`);
    setCardReveal(null);
    setGameState(prev => ({ ...prev, players: updatedPlayers, moveSteps: 0, turnPhase: 'ACTION' }));
  };

  const chooseOrchardMove = () => {
    const activePlayer = gameState.players[gameState.currentPlayerIndex];
    if (gameState.turnPhase !== 'ORCHARD_CHOICE' || !activePlayer || !lastDrawnCard) return;

    const steps = lastDrawnCard.card.value;
    const moves = calculateMovesList(steps, activePlayer.position);
    setCardReveal(null);

    if (moves.length === 0) {
      addLog(`${activePlayer.name} 選擇移動 ${steps} 步，但周圍無路可走！`);
      setGameState(prev => ({ ...prev, moveSteps: steps, turnPhase: 'ACTION' }));
    } else {
      addLog(`${activePlayer.name} 選擇移動（最多 ${steps} 步）。`);
      setReachableHexes(moves);
      setGameState(prev => ({ ...prev, moveSteps: steps, turnPhase: 'MOVE' }));
    }
  };

  const calculateMovesList = (moves: number, startPos: HexCoordinate) => {
    const queue: { coord: HexCoordinate; rem: number }[] = [{ coord: startPos, rem: moves }];
    const visited = new Set<string>();
    const reachable: HexCoordinate[] = [];

    visited.add(coordToString(startPos));

    while (queue.length > 0) {
      const { coord, rem } = queue.shift()!;
      
      if (!areHexesEqual(coord, startPos)) {
        reachable.push(coord);
      }
      
      if (rem <= 0) continue;

      const neighbors = getHexNeighbors(coord);
      for (const n of neighbors) {
        const nStr = coordToString(n);
        let terrain = MAP_DATA.get(nStr);
        if (!terrain) continue; // Out of bounds

        // Check for Broken Bridge -> converts to River effectively
        const isBroken = gameState.brokenBridges.some(b => areHexesEqual(b, n));
        if (terrain === TerrainType.BRIDGE && isBroken) {
            terrain = TerrainType.RIVER; 
        }

        // Get Terrain Properties
        const props = TERRAIN_PROPERTIES[terrain];
        
        // Impassable check
        if (props.impassable) continue;

        // Move Cost check
        const cost = props.cost;
        if (rem - cost < 0) continue;

        if (!visited.has(nStr)) {
          visited.add(nStr);
          queue.push({ coord: n, rem: rem - cost });
        }
      }
    }
    return reachable;
  };

  const collectLootAtHex = (player: Player, hex: HexCoordinate, currentLoot: LootDrop[]): { updatedPlayer: Player, remainingLoot: LootDrop[], log: string } => {
      const lootOnHex = currentLoot.filter(l => areHexesEqual(l.position, hex));
      let updatedPlayer = { ...player };
      let remainingLoot = currentLoot.filter(l => !areHexesEqual(l.position, hex));
      let logMsg = "";

      if (lootOnHex.length > 0) {
          let collectedApples = 0;
          let collectedCards: Card[] = [];
          let claimedTreasure = false;
          
          lootOnHex.forEach(l => {
              collectedApples += l.apples;
              collectedCards = [...collectedCards, ...l.cards];
              if (l.hasTreasure) claimedTreasure = true;
          });

          // Check if collected items include Joker
          if (collectedCards.some(c => c.type === CardType.JOKER)) {
              updatedPlayer.hasTreasureMap = true;
              logMsg += ` 撿起了破舊的地圖！`;
          }

          if (claimedTreasure) {
              updatedPlayer.hasClaimedTreasure = true;
              logMsg += ` 拾取了掉落的皇家寶藏！`;
              sfx.playWin();
          }

          updatedPlayer.apples += collectedApples;
          updatedPlayer.inventory = [...updatedPlayer.inventory, ...collectedCards];
          
          logMsg += ` 發現了一個背包，裡面有 ${collectedApples} 個蘋果和 ${collectedCards.length} 件物品！`;
          sfx.playLoot();
          triggerVisualEffect(hex, 'GOLD');
      }

      return { updatedPlayer, remainingLoot, log: logMsg };
  };

  const destroyBridge = (bridgeHex: HexCoordinate) => {
    const currentPlayer = gameState.players[gameState.currentPlayerIndex];
    const faceCardIndex = currentPlayer.inventory.findIndex(c => c.type === CardType.FACE);
    
    if (faceCardIndex === -1) {
        addLog('你需要一張人頭牌 (Face) 才能破壞橋樑！');
        return;
    }

    const newInventory = [...currentPlayer.inventory];
    newInventory.splice(faceCardIndex, 1);
    
    const newBrokenBridges = [...gameState.brokenBridges, bridgeHex];
    const newPlayers = [...gameState.players];
    newPlayers[gameState.currentPlayerIndex] = { ...currentPlayer, inventory: newInventory };

    sfx.playExplosion();
    triggerVisualEffect(bridgeHex, 'EXPLOSION');
    addLog(`${currentPlayer.name} 破壞了橋樑！`);

    setGameState(prev => ({
        ...prev,
        players: newPlayers,
        brokenBridges: newBrokenBridges,
        turnPhase: 'ACTION'
    }));
  };

  const handleHexClick = (hex: HexCoordinate) => {
    if (gameState.turnPhase !== 'MOVE') return;

    sfx.playStep();
    const currentPlayer = gameState.players[gameState.currentPlayerIndex];
    
    let playerUpdate = { ...currentPlayer, position: hex };
    const lootResult = collectLootAtHex(playerUpdate, hex, gameState.loot);
    playerUpdate = lootResult.updatedPlayer;
    let lootUpdates = lootResult.remainingLoot;
    
    let logMsg = `${currentPlayer.name} 移動了。` + lootResult.log;

    const terrain = MAP_DATA.get(coordToString(hex));
    let nextPhase: GameState['turnPhase'] = 'ACTION';
    
    // Terrain Interaction Logic
    if (areHexesEqual(hex, BEAR_SPAWN_POINT)) {
      if (playerUpdate.hp < playerUpdate.maxHp) {
        playerUpdate.hp = playerUpdate.maxHp;
        logMsg += ` 在骷髏頭山聖泉恢復了全部體力！`;
        sfx.playHeal();
        triggerVisualEffect(hex, 'HEAL');
      } else {
        logMsg += ` 探索了骷髏頭山（此處可恢復體力）。`;
      }
    }

    if (terrain === TerrainType.ORCHARD) {
      logMsg += ` 進入了豐收果園（下回合抽到數字牌可選擇摘果子或移動）。`;
    } else if (terrain === TerrainType.TREASURE) {
       if (playerUpdate.hasTreasureMap) {
         if (!playerUpdate.hasClaimedTreasure) {
             logMsg += ` 打開了寶箱！奪得了皇家寶藏！快逃往庇護所！`;
             playerUpdate.hasClaimedTreasure = true;
             sfx.playWin();
             triggerVisualEffect(hex, 'GOLD');
         } else {
             logMsg += ` 正在守護寶藏。`;
         }
       } else {
         const anyoneHasMap = gameState.players.some(p => p.hasTreasureMap);
         logMsg += anyoneHasMap
           ? ` 看見了寶箱，但只有持有鬼牌（藏寶圖）的人才能打開！`
           : ` 來到了寶藏崖，但尚未有人抽到鬼牌（藏寶圖），寶藏尚未顯現。`;
         sfx.playError();
       }
    } else if (terrain === TerrainType.SHELTER) {
       logMsg += ` 登上鐘樓並用力搖響大鐘，警告村民「熊來了！」`;
       addLog(logMsg);
       sfx.playBell();
       triggerVisualEffect(hex, 'GOLD');

       const winPlayers = [...gameState.players];
       winPlayers[gameState.currentPlayerIndex] = playerUpdate;
       const treasureHolder = winPlayers.find(p => p.hasClaimedTreasure);
       const computedWinner = treasureHolder || [...winPlayers].sort((a, b) => b.apples - a.apples)[0];

       setReachableHexes([]);
       setBellVictory({
         ringerId: playerUpdate.id,
         ringerName: playerUpdate.name,
         winnerId: computedWinner.id,
       });
       setGameState(prev => ({ ...prev, players: winPlayers, loot: lootUpdates, turnPhase: 'ACTION' }));

       setTimeout(() => sfx.playBell(), 1400);
       setTimeout(() => triggerVisualEffect(hex, 'GOLD'), 900);
       setTimeout(() => triggerVisualEffect(hex, 'GOLD'), 1800);
       setTimeout(() => triggerVisualEffect(hex, 'GOLD'), 2800);
       setTimeout(() => triggerVisualEffect(hex, 'GOLD'), 3800);
       setTimeout(() => {
         setBellVictory(null);
         checkWinCondition(winPlayers);
       }, 5200);
       return;
    } else if (terrain === TerrainType.START) {
       if (playerUpdate.hp < playerUpdate.maxHp) {
           playerUpdate.hp = playerUpdate.maxHp;
           logMsg += ` 在營地休息並恢復了體力。`;
           sfx.playHeal();
           triggerVisualEffect(hex, 'HEAL');
       } else {
           logMsg += ` 正在營地休息。`;
       }
    }

    const newPlayers = [...gameState.players];
    newPlayers[gameState.currentPlayerIndex] = playerUpdate;

    addLog(logMsg);
    setGameState(prev => ({
      ...prev,
      players: newPlayers,
      loot: lootUpdates,
      turnPhase: nextPhase
    }));
    setReachableHexes([]);
  };

  const drawCard = (): Card => {
    const newDeck = [...deck];
    if (newDeck.length === 0) {
      const mapAlreadyExists =
        gameState.players.some(
          (p) =>
            p.hasTreasureMap ||
            p.hasClaimedTreasure ||
            p.inventory.some((c) => c.type === CardType.JOKER)
        ) ||
        gameState.loot.some(
          (l) => l.hasTreasure || l.cards.some((c) => c.type === CardType.JOKER)
        );
      const reshuffled = generateDeck(!mapAlreadyExists);
      const drawn = reshuffled.pop()!;
      setDeck(reshuffled);
      return drawn;
    }
    const card = newDeck.pop()!;
    setDeck(newDeck);
    return card;
  };

  const checkWinCondition = (currentPlayers: Player[]) => {
    const treasureHolder = currentPlayers.find(p => p.hasClaimedTreasure);
    let winner: Player | null = null;
    let winReason = "";

    if (treasureHolder) {
        winner = treasureHolder;
        winReason = "奪得了皇家寶藏，是真正的英雄！";
    } else {
        const sorted = [...currentPlayers].sort((a, b) => b.apples - a.apples);
        winner = sorted[0];
        winReason = `搖響了警鐘！雖然沒有寶藏，但以 ${winner.apples} 個蘋果成為了最富有的人！`;
    }

    if (winner) {
        sfx.playWin();
        setGameState(prev => ({
            ...prev,
            winner: winner,
            gameStatus: 'GAME_OVER',
            gameLog: [...prev.gameLog, `遊戲結束。 ${winner ? winner.name : '沒人'} ${winReason}`]
        }));
    }
  };

  const endTurn = () => {
    setLastDrawnCard(null);
    setCardReveal(null);
    let nextIndex = gameState.currentPlayerIndex + 1;
    // Find next living player (Wrap around logic)
    if (nextIndex >= gameState.players.length) {
        nextIndex = 0;
    }

    // Check if next player is dead, skip if so
    let loopCount = 0;
    while (gameState.players[nextIndex].isDead && loopCount < gameState.players.length) {
        nextIndex++;
        if (nextIndex >= gameState.players.length) nextIndex = 0;
        loopCount++;
    }

    if (gameState.currentPlayerIndex === gameState.players.length - 1 || (gameState.players[gameState.currentPlayerIndex].id === gameState.players[gameState.players.length-1].id)) {
        setGameState(prev => ({ ...prev, turnPhase: 'BEAR_TURN', currentPlayerIndex: -1 }));
        setTimeout(processBearTurn, 1000);
    } else {
         setGameState(prev => ({ 
            ...prev, 
            currentPlayerIndex: nextIndex, 
            turnPhase: 'DRAW',
            moveSteps: 0
        }));
    }
  };

  const getNextBearStep = (
    start: HexCoordinate,
    target: HexCoordinate,
    brokenBridges: HexCoordinate[]
  ): HexCoordinate => {
    if (areHexesEqual(start, target)) return start;
    const startKey = coordToString(start);
    const targetKey = coordToString(target);
    const queue: HexCoordinate[] = [start];
    const parent = new Map<string, string | null>();
    parent.set(startKey, null);

    let found = false;
    while (queue.length > 0) {
      const curr = queue.shift()!;
      const currKey = coordToString(curr);
      if (currKey === targetKey) {
        found = true;
        break;
      }
      for (const n of getHexNeighbors(curr)) {
        const nKey = coordToString(n);
        if (parent.has(nKey)) continue;
        const t = MAP_DATA.get(nKey);
        if (!t) continue;
        const isBroken = brokenBridges.some((b) => areHexesEqual(b, n));
        const props = TERRAIN_PROPERTIES[t];
        if (!props || props.impassable || (t === TerrainType.BRIDGE && isBroken)) continue;
        parent.set(nKey, currKey);
        queue.push(n);
      }
    }

    if (found) {
      let stepKey = targetKey;
      while (parent.get(stepKey) && parent.get(stepKey) !== startKey) {
        stepKey = parent.get(stepKey)!;
      }
      const [sq, sr] = stepKey.split(',').map(Number);
      return { q: sq, r: sr };
    }

    // Fallback: greedy step if completely blocked (e.g. all bridges burned)
    let bestMove = start;
    let bestDist = getDistance(start, target);
    for (const n of getHexNeighbors(start)) {
      const t = MAP_DATA.get(coordToString(n));
      const isBroken = brokenBridges.some((b) => areHexesEqual(b, n));
      const props = t ? TERRAIN_PROPERTIES[t] : null;
      if (t && props && !props.impassable && !(t === TerrainType.BRIDGE && isBroken)) {
        const d = getDistance(n, target);
        if (d < bestDist) {
          bestDist = d;
          bestMove = n;
        }
      }
    }
    return bestMove;
  };

  const processBearTurn = () => {
    addLog("野獸甦醒了...");
    
    setGameState(currentState => {
      const damageLog: string[] = [];
      const orchardHexes: HexCoordinate[] = [];
      MAP_DATA.forEach((t, key) => {
        if (t === TerrainType.ORCHARD) {
          const [q, r] = key.split(',').map(Number);
          orchardHexes.push({ q, r });
        }
      });

      const updatedBears = currentState.bears.map(bear => {
        if (bear.isDead) {
          const left = (bear.respawnTurnsLeft ?? 3) - 1;
          if (left <= 0) {
            damageLog.push(`${bear.name} 經過三回合休養，從骷髏頭山復活了！`);
            return {
              ...bear,
              isDead: false,
              hp: bear.maxHp,
              position: BEAR_SPAWN_POINT,
              respawnTurnsLeft: 0,
            };
          }
          return { ...bear, respawnTurnsLeft: left };
        }
        
        let targetPos: HexCoordinate | null = null;

        if (bear.id === 'b2') { 
          // 寶藏守護熊：看守左側懸崖寶藏，並追擊所有持有藏寶圖／皇家寶藏或靠近寶藏的玩家
          const intruders = currentState.players.filter(
            (p) =>
              !p.isDead &&
              (p.hasTreasureMap ||
                p.hasClaimedTreasure ||
                getDistance(p.position, { q: -4, r: 0 }) <= 3 ||
                getDistance(bear.position, p.position) <= 2)
          );
          if (intruders.length > 0) {
            let minDist = Infinity;
            intruders.forEach((p) => {
              const d = getDistance(bear.position, p.position);
              if (d < minDist) {
                minDist = d;
                targetPos = p.position;
              }
            });
          } else {
            targetPos = { q: -4, r: 0 };
          }
        } else {
          // 大壞熊：遇到近距離玩家或發現藏寶圖／皇家寶藏持有者時主動追擊，否則前往果園覓食
          const mapTargets = currentState.players.filter(
            (p) => !p.isDead && (p.hasTreasureMap || p.hasClaimedTreasure)
          );
          const nearbyPlayers = currentState.players.filter(
            (p) => !p.isDead && getDistance(bear.position, p.position) <= 2
          );
          const chaseList = nearbyPlayers.length > 0 ? nearbyPlayers : mapTargets;
          if (chaseList.length > 0) {
            let minDist = Infinity;
            chaseList.forEach((p) => {
              const d = getDistance(bear.position, p.position);
              if (d < minDist) {
                minDist = d;
                targetPos = p.position;
              }
            });
          } else if (orchardHexes.length > 0) {
            const orchardIdx = Math.floor(currentState.turnCount / 4) % orchardHexes.length;
            targetPos = orchardHexes[orchardIdx];
          }
        }

        if (!targetPos) return bear;

        const nextMove = getNextBearStep(bear.position, targetPos, currentState.brokenBridges);
        return { ...bear, position: nextMove };
      });

      const updatedPlayers = [...currentState.players];
      const newLoot: LootDrop[] = [];

      updatedBears.forEach(bear => {
        if (bear.isDead) return;
        updatedPlayers.forEach((p, idx) => {
          if (p.isDead) return;
          if (areHexesEqual(bear.position, p.position)) {
             
             // Check Terrain Evasion Chance using constants
             const terrain = MAP_DATA.get(coordToString(p.position));
             const terrainProps = terrain ? TERRAIN_PROPERTIES[terrain] : null;
             const evasionChance = terrainProps?.defenseBonus || 0;

             if (Math.random() < evasionChance) {
                 damageLog.push(`${p.name} 利用${terrainProps?.description.split('，')[0] || '地形'}掩護，躲過了 ${bear.name} 的攻擊！`);
                 return; // Avoid damage
             }

             const hasDefense = p.inventory.some(c => c.type === CardType.FACE);
             sfx.playGrowl();
             triggerVisualEffect(p.position, 'CLAW');

             if (hasDefense) {
                damageLog.push(`${p.name} 用盾牌擋住了野獸！`);
                sfx.playSlash(); 
                const cardIdx = p.inventory.findIndex(c => c.type === CardType.FACE);
                updatedPlayers[idx].inventory.splice(cardIdx, 1);
             } else {
                updatedPlayers[idx].hp -= 1;
                sfx.playDamage();
                damageLog.push(`${bear.name} 攻擊了 ${p.name}！`);
                
                if (updatedPlayers[idx].hp <= 0) {
                    updatedPlayers[idx].isDead = true;
                    damageLog.push(`${p.name} 倒下了... 物品掉落。`);
                    sfx.playDeath();
                    
                    if (p.apples > 0 || p.inventory.length > 0 || p.hasClaimedTreasure) {
                        newLoot.push({
                            id: `loot-p-${p.id}-${Date.now()}`,
                            position: p.position,
                            apples: p.apples,
                            cards: [...p.inventory], 
                            hasTreasure: p.hasClaimedTreasure
                        });
                    }

                    updatedPlayers[idx].apples = 0;
                    updatedPlayers[idx].inventory = [];
                    updatedPlayers[idx].hasTreasureMap = false;
                    updatedPlayers[idx].hasClaimedTreasure = false;
                    updatedPlayers[idx].position = SPAWN_POINT; 
                    
                    const deadPlayerId = updatedPlayers[idx].id;
                    setTimeout(() => {
                         setGameState(prev => {
                             const respawned = prev.players.map(pl => {
                                 if (pl.id === deadPlayerId) {
                                     return { 
                                         ...pl, 
                                         isDead: false, 
                                         hp: 2, 
                                         position: SPAWN_POINT,
                                         apples: 0,
                                         inventory: []
                                     };
                                 }
                                 return pl;
                             });
                             return { ...prev, players: respawned, gameLog: [...prev.gameLog, `${p.name} 在營地醒來。`] };
                         });
                    }, 2000); 
                }
             }
          }
        });
      });

      let nextStartIdx = 0;
      let checkCount = 0;
      while (updatedPlayers[nextStartIdx].isDead && checkCount < updatedPlayers.length) {
          nextStartIdx++;
          checkCount++;
      }
      if (checkCount >= updatedPlayers.length) {
          nextStartIdx = 0; 
      }

      setLastDrawnCard(null);
      setCardReveal(null);
      setBellVictory(null);
      return {
        ...currentState,
        bears: updatedBears,
        players: updatedPlayers,
        loot: [...currentState.loot, ...newLoot],
        gameLog: [...currentState.gameLog, ...damageLog],
        turnPhase: 'DRAW',
        moveSteps: 0,
        currentPlayerIndex: nextStartIdx, 
        turnCount: currentState.turnCount + 1
      };
    });
  };
  
  const transferAllLootToKiller = (killer: Player, victim: Player): string => {
      const stolenApples = victim.apples;
      const stolenCards = [...victim.inventory];
      const stoleTreasure = victim.hasClaimedTreasure;
      const stoleMap = victim.hasTreasureMap || stolenCards.some((c) => c.type === CardType.JOKER);

      killer.apples += stolenApples;
      killer.inventory.push(...stolenCards);
      if (stoleMap) killer.hasTreasureMap = true;
      if (stoleTreasure) killer.hasClaimedTreasure = true;

      victim.apples = 0;
      victim.inventory = [];
      victim.hasTreasureMap = false;
      victim.hasClaimedTreasure = false;

      if (stolenApples === 0 && stolenCards.length === 0 && !stoleTreasure && !stoleMap) {
          return '';
      }
      sfx.playLoot();
      triggerVisualEffect(killer.position, 'GOLD');
      const parts: string[] = [];
      if (stolenApples > 0) parts.push(`${stolenApples} 顆蘋果`);
      if (stolenCards.length > 0) parts.push(`${stolenCards.length} 張牌`);
      if (stoleTreasure) parts.push(`皇家寶藏`);
      return ` ${killer.name} 奪走了 ${victim.name} 身上所有物品（${parts.join('、')}）！`;
  };

  const attackEntity = (target: Entity, cardType: CardType) => {
      const currentPlayer = gameState.players[gameState.currentPlayerIndex];
      const cardIndex = currentPlayer.inventory.findIndex(c => c.type === cardType);
      
      if (cardIndex === -1) {
          addLog(`你需要 ${cardType === CardType.ACE ? '劍 (Ace)' : '盾 (Face)'} 才能進行此動作！`);
          return;
      }

      sfx.playSlash();
      triggerVisualEffect(target.position, 'SLASH');
      setCombatBanner(
        cardType === CardType.ACE
          ? `⚔️ ${currentPlayer.name} 揮舞魔法劍斬向 ${target.name}！`
          : `🛡️ ${currentPlayer.name} 發動騎士猛擊攻擊 ${target.name}！`
      );
      setTimeout(() => setCombatBanner(null), 1400);

      let updatedPlayers = JSON.parse(JSON.stringify(gameState.players));
      let updatedBears = JSON.parse(JSON.stringify(gameState.bears));
      let lootUpdates: LootDrop[] = [];
      let msg = "";

      const attackerIndex = updatedPlayers.findIndex((p: Player) => p.id === currentPlayer.id);
      if (attackerIndex !== -1) {
        updatedPlayers[attackerIndex].inventory.splice(cardIndex, 1);
      }
      const attacker = updatedPlayers[attackerIndex];

      if (cardType === CardType.ACE) {
          if (target.type === 'BEAR') {
               sfx.playDeath();
               lootUpdates.push({
                   id: `loot-bear-${target.id}-${Date.now()}`,
                   position: target.position,
                   apples: 3, 
                   cards: []
               });

               updatedBears = updatedBears.map((b: Bear) =>
                 b.id === target.id ? { ...b, isDead: true, hp: 0, respawnTurnsLeft: 3 } : b
               );
               msg = `${currentPlayer.name} 擊敗了 ${target.name} 並掉落了戰利品！${target.name} 將於 3 回合後從骷髏頭山復活。`;

          } else {
               sfx.playDeath();
               const victimIndex = updatedPlayers.findIndex((p: Player) => p.id === target.id);
               
               if (victimIndex !== -1) {
                   const victim = updatedPlayers[victimIndex];
                   msg = `${currentPlayer.name} 擊殺了 ${target.name}！`;
                   msg += transferAllLootToKiller(attacker, victim);

                   victim.isDead = true;
                   victim.hp = 0;
                   victim.position = SPAWN_POINT; 

                   const victimId = victim.id;
                   setTimeout(() => {
                        setGameState(prev => {
                            const respawned = prev.players.map(p => {
                                if (p.id === victimId) {
                                    return {
                                        ...p,
                                        isDead: false,
                                        hp: 2, 
                                        position: SPAWN_POINT,
                                        inventory: [],
                                        apples: 0,
                                        hasTreasureMap: false,
                                        hasClaimedTreasure: false
                                    };
                                }
                                return p;
                            });
                            return { ...prev, players: respawned, gameLog: [...prev.gameLog, `${target.name} 在營地醒來。`]};
                        });
                   }, 2000);
               }
          }
      } else {
          sfx.playDamage();
          if (target.type === 'BEAR') {
                const targetBear = updatedBears.find((b: Bear) => b.id === target.id);
                const nextHp = (targetBear?.hp ?? 1) - 1;
                const killed = nextHp <= 0;
                updatedBears = updatedBears.map((b: Bear) =>
                  b.id === target.id
                    ? { ...b, hp: Math.max(0, nextHp), isDead: killed, respawnTurnsLeft: killed ? 3 : b.respawnTurnsLeft }
                    : b
                );
                if (killed) {
                  sfx.playDeath();
                  lootUpdates.push({
                    id: `loot-bear-${target.id}-${Date.now()}`,
                    position: target.position,
                    apples: 3,
                    cards: [],
                  });
                  msg = `${currentPlayer.name} 擊倒了 ${target.name} 並掉落了戰利品！${target.name} 將於 3 回合後從骷髏頭山復活。`;
                } else {
                  msg = `${currentPlayer.name} 傷害了 ${target.name}。`;
                }
           } else {
                const victimIndex = updatedPlayers.findIndex((p: Player) => p.id === target.id);
                if (victimIndex !== -1) {
                    const victim = updatedPlayers[victimIndex];
                    const defenseCardIdx = victim.inventory.findIndex((c: Card) => c.type === CardType.FACE);
                    if (defenseCardIdx !== -1) {
                        victim.inventory.splice(defenseCardIdx, 1);
                        sfx.playSlash();
                        msg = `${victim.name} 消耗人頭牌，成功抵禦了 ${currentPlayer.name} 的攻擊！`;
                    } else {
                        const newHp = victim.hp - 1;
                        victim.hp = newHp;

                        if (newHp <= 0) {
                            victim.isDead = true;
                            msg = `${currentPlayer.name} 擊殺了 ${target.name}！`;
                            sfx.playDeath();
                            msg += transferAllLootToKiller(attacker, victim);
                            victim.position = SPAWN_POINT;

                            const victimId = victim.id;
                            setTimeout(() => {
                                setGameState(prev => {
                                    const respawned = prev.players.map(pl => {
                                        if (pl.id === victimId) return { ...pl, isDead: false, hp: 2, position: SPAWN_POINT, inventory: [], apples: 0, hasTreasureMap: false, hasClaimedTreasure: false };
                                        return pl;
                                    });
                                    return { ...prev, players: respawned };
                                });
                            }, 2000);
                        } else {
                            msg = `${currentPlayer.name} 攻擊了 ${target.name}！`;
                        }
                    }
                }
           }
      }
      
      let finalLoot = [...gameState.loot, ...lootUpdates];
      const attackerPos = currentPlayer.position;
      
      const lootAtFeet = finalLoot.filter(l => areHexesEqual(l.position, attackerPos));
      
      if (lootAtFeet.length > 0) {
          if (attackerIndex !== -1) {
             const result = collectLootAtHex(updatedPlayers[attackerIndex], attackerPos, finalLoot);
             updatedPlayers[attackerIndex] = result.updatedPlayer;
             finalLoot = result.remainingLoot;
             msg += result.log; 
          }
      }

      addLog(msg);
      const currentPhase = gameState.turnPhase;
      const nextPhase = (currentPhase === 'DRAW' || currentPhase === 'ORCHARD_CHOICE' || currentPhase === 'MOVE') ? currentPhase : 'ACTION';
      
      setGameState(prev => ({ 
          ...prev, 
          bears: updatedBears,
          players: updatedPlayers, 
          loot: finalLoot,
          turnPhase: nextPhase
      })); 
  };

  const currentPlayer = gameState.currentPlayerIndex >= 0 ? gameState.players[gameState.currentPlayerIndex] : null;

  const rulesModal = showRules ? (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="bg-stone-950 text-stone-200 p-7 md:p-8 rounded-2xl max-w-3xl w-full border border-amber-700/60 shadow-[0_0_50px_rgba(0,0,0,0.9)] relative text-left">
              <button onClick={() => setShowRules(false)} className="absolute top-4 right-4 w-8 h-8 rounded-full bg-stone-800 hover:bg-red-900/70 font-bold text-sm flex items-center justify-center">✕</button>
              <h2 className="text-2xl font-bold mb-4 text-center border-b border-amber-800/50 pb-3 text-amber-300">《熊出沒：果園驚魂》遊戲介紹與規則</h2>
              <div className="space-y-4 text-sm md:text-base overflow-y-auto max-h-[68vh] pr-2 text-stone-300 leading-relaxed">
                  <div className="p-3.5 rounded-xl bg-stone-900/80 border border-stone-800">
                      <h3 className="text-amber-300 font-bold mb-1">💡 遊戲發想</h3>
                      <p className="text-xs md:text-sm text-stone-300">
                          靈感來自近年日本秋季頻繁發生的野熊闖入村落與果園攻擊事件，並參考《Dungeons &amp; Dragons》（D&amp;D，龍與地下城）與美式心戰桌遊《Betrayal at House on the Hill》（山中小屋的背叛），打造這款開放式地圖生存桌遊。
                      </p>
                  </div>

                  <div>
                      <h3 className="text-emerald-400 font-bold mb-1">一、遊戲故事：橡光村的危機</h3>
                      <p>深山裡的「橡光村」以蘋果聞名，每到秋季村民便會前往山中果園採果。今年野熊正從巢穴朝果園移動，飢餓且躁動，只要看見人就會追到天涯海角。你必須在被熊或其他採果者殺死前，帶著最多蘋果逃往中央高塔庇護所搖響警鈴，警告村莊「熊出沒！」</p>
                  </div>

                  <div>
                      <h3 className="text-amber-300 font-bold mb-1">二、3D 操作與遊戲物件</h3>
                      <ul className="list-disc pl-5 space-y-1">
                          <li><strong>3D 視角操作：</strong>左鍵拖曳旋轉、滾輪縮放，點擊發光綠色六角格移動；左上按鈕可切換等角／俯視／追蹤角色。</li>
                          <li><strong>撲克牌回合：</strong>每回合開始時抽一張撲克牌！數字牌代表可移動的步數；特殊牌可獲得武器、鎧甲或藏寶圖等寶物。地圖上有 2 隻野熊（大壞熊追擊採果者、寶藏守護熊鎮守左側懸崖寶箱）。</li>
                      </ul>
                  </div>

                  <div>
                      <h3 className="text-sky-400 font-bold mb-1">三、遊戲流程與戰鬥</h3>
                      <ul className="list-disc pl-5 space-y-1">
                          <li><strong>抽牌與移動：</strong>抽到<strong>數字牌 (2–10)</strong> 即代表本回合可移動的步數（茂密森林消耗 2 點行動力，但提供 40% 閃避野熊機率；停留<strong>營地</strong>或抵達<strong>骷髏頭山</strong>皆可恢復全部體力）。</li>
                          <li><strong>果園抉擇：</strong>若在<strong>果園</strong>抽到數字牌，可自由選擇<strong>「摘果子」</strong>（獲得數字 +2 顆蘋果）或<strong>「移動」</strong>（依數字步數移動）。</li>
                          <li><strong>獲得寶物：</strong>抽到 <strong>ACE（武器・魔法劍）</strong> 可一刀斃命野獸或將對手擊回營地；抽到 <strong>人頭牌 J/Q/K（鎧甲・騎士護甲）</strong> 可抵禦一次攻擊、造成 1 點傷害或燒毀相鄰木橋；抽到 <strong>鬼牌（藏寶圖）</strong> 可開啟左側寶箱！</li>
                          <li><strong>死亡重生：</strong>玩家若被其他玩家殺死，身上所有物品（蘋果、裝備與寶藏）皆歸兇手所有；若被野熊擊倒則掉落於原地。玩家於營地重生，野熊死亡後會從森林巢穴重新出發。</li>
                      </ul>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-700/40">
                          <h4 className="text-yellow-400 font-bold mb-1">四、勝利條件</h4>
                          <p className="text-xs md:text-sm">任意玩家抵達<strong>中央高塔庇護所</strong>搖鈴警告村民，遊戲立即結束！清點全場蘋果數，最多蘋果者獲勝（但若場上有人擁有皇家寶藏，則不論對方有多少蘋果皆由寶藏持有者獲勝）。</p>
                      </div>
                      <div className="p-3 rounded-xl bg-purple-950/30 border border-purple-700/40">
                          <h4 className="text-purple-300 font-bold mb-1">五、額外事件（尋寶）</h4>
                          <p className="text-xs md:text-sm">全場僅有一張<strong>鬼牌（藏寶圖）</strong>！抽到後左側懸崖才會顯現寶藏箱，且只有持有鬼牌者可打開；持有藏寶圖或寶藏者將成為所有對手與野熊追擊的目標！</p>
                      </div>
                  </div>
              </div>
          </div>
      </div>
  ) : null;

  if (gameState.gameStatus === 'SETUP') {
      const heroPreview = [
        { id: 'p1', name: '小紅帽', hp: 2, role: '竹籃採集者' },
        { id: 'p2', name: '大富豪', hp: 3, role: '皇冠領主' },
        { id: 'p3', name: '大臣', hp: 2, role: '卷軸謀士' },
        { id: 'p4', name: '獵人', hp: 3, role: '神射手遊俠' },
        { id: 'p5', name: '村長', hp: 2, role: '宮崎駿大師' },
      ];
      const modes = [
        { label: '1人 (VS 2電腦)', total: 3, humans: 1 },
        { label: '2人 (VS 1電腦)', total: 3, humans: 2 },
        { label: '3人同樂', total: 3, humans: 3 },
        { label: '4人混戰', total: 4, humans: 4 },
        { label: '5人大亂鬥', total: 5, humans: 5 },
        { label: '全自動觀戰 (3電腦)', total: 3, humans: 0 },
      ];
      const toggleHeroSelect = (id: string) => {
        if (setupMode.humans <= 1) {
          setSelectedHeroes([id]);
          return;
        }
        setSelectedHeroes((prev) => {
          if (prev.includes(id)) {
            return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
          }
          if (prev.length >= setupMode.humans) {
            return [...prev.slice(1), id];
          }
          return [...prev, id];
        });
      };
      const previewPlayers = getInitialPlayers(5);
      return (
        <div className="min-h-screen bg-[#9ad1c2] flex items-center justify-center font-serif text-[#f5e6c8] p-4 relative overflow-hidden">
            {rulesModal}
      {cardReveal && (
        <CardRevealOverlay
          playerName={cardReveal.playerName}
          card={cardReveal.card}
          isOrchardChoice={cardReveal.isOrchardChoice}
          orchardBonus={cardReveal.orchardBonus}
          isBot={cardReveal.isBot}
          onChooseOrchardFruit={chooseOrchardFruit}
          onChooseOrchardMove={chooseOrchardMove}
          onDismiss={() => setCardReveal(null)}
        />
      )}
            {/* Live Rotating 3D Floating Island Diorama Backdrop */}
            <div className="fixed inset-0 z-0 opacity-90 pointer-events-none flex items-center justify-center">
              <div className="w-full h-full scale-110">
                <HexBoard3D
                  players={previewPlayers}
                  bears={INITIAL_BEARS}
                  reachableHexes={[]}
                  onHexClick={() => {}}
                  currentPlayer={null}
                  visualEffects={[]}
                  loot={[]}
                  brokenBridges={[]}
                  autoRotate
                />
              </div>
            </div>
            {!isPreview && (
              <>
                <div className="fixed inset-0 bg-[radial-gradient(circle_at_center,rgba(15,23,42,0.25)_0%,rgba(9,13,22,0.72)_100%)] z-0 pointer-events-none" />
                <div className="bg-stone-950/85 backdrop-blur-xl p-7 md:p-9 rounded-2xl border border-amber-600/50 shadow-[0_0_80px_rgba(0,0,0,0.85)] max-w-3xl w-full text-center relative z-10">
                 <div className="flex justify-between items-center mb-2">
                   {!isEmbed ? (
                     <a
                       href="../index.html#three"
                       className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-900/90 hover:bg-stone-800 border border-amber-600/40 text-amber-200 text-xs font-bold transition-all"
                     >
                       <ArrowLeft size={14} /> 返回作品集
                     </a>
                   ) : (
                     <a
                       href="index.html?from=portfolio"
                       target="_top"
                       className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-bold transition-all"
                     >
                       <ExternalLink size={14} /> 全螢幕遊玩
                     </a>
                   )}
                   <span className="text-[11px] text-stone-400">3D 生存對戰桌遊</span>
                 </div>
                 <div className="inline-flex p-3.5 rounded-2xl bg-gradient-to-br from-amber-500/20 to-emerald-900/30 border border-amber-500/40 mb-3 shadow-[0_0_25px_rgba(245,158,11,0.2)]">
                    <Crown size={40} className="text-amber-400 drop-shadow-[0_0_12px_rgba(251,191,36,0.7)]" />
                 </div>
                 <h1 className="text-3xl md:text-4xl font-bold mb-1 bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-200 bg-clip-text text-transparent tracking-widest">
                    熊出沒：果園驚魂 3D
                 </h1>
                 <p className="text-stone-300 mb-2 text-xs leading-relaxed max-w-xl mx-auto">
                    深山裡的「橡光村」以蘋果聞名，但飢餓的野熊正從巢穴逼近果園。在被熊或其他採果者殺死前，帶著最多蘋果或皇家寶藏逃往庇護所搖響警鈴！
                 </p>
                 <div className="mb-4">
                   <button
                     onClick={() => setShowRules(true)}
                     className="inline-flex items-center gap-1.5 text-xs text-amber-300 hover:text-amber-200 underline underline-offset-4"
                   >
                     <BookOpen size={13} /> 查看遊戲發想、橡光村故事與完整規則
                   </button>
                 </div>

                 {/* Step 1: Mode Selection */}
                 <div className="mb-5">
                    <div className="text-xs font-bold text-amber-300/90 tracking-widest uppercase mb-2">1. 選擇遊玩人數</div>
                    <div className="flex flex-wrap justify-center gap-2">
                      {modes.map((m) => {
                        const active = setupMode.total === m.total && setupMode.humans === m.humans;
                        return (
                          <button
                            key={m.label}
                            onClick={() => {
                              setSetupMode({ total: m.total, humans: m.humans });
                              setSelectedHeroes((prev) => prev.slice(0, m.humans));
                            }}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                              active
                                ? 'bg-amber-500 text-stone-950 border-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.4)] scale-105'
                                : 'bg-stone-900/80 text-stone-300 border-stone-700 hover:border-amber-600/60'
                            }`}
                          >
                            {m.label}
                          </button>
                        );
                      })}
                    </div>
                 </div>

                 {/* Step 2: Character Selection */}
                 <div className="mb-6">
                    <div className="text-xs font-bold text-amber-300/90 tracking-widest uppercase mb-2">
                      2. 選擇角色 ({setupMode.humans === 0 ? '全自動模式將由電腦接管所有角色' : setupMode.humans === 1 ? '點選你想扮演的英雄' : `依序點選 ${setupMode.humans} 位玩家角色`})
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                      {heroPreview.map((h) => {
                        const playerIdx = selectedHeroes.indexOf(h.id);
                        const isSelected = playerIdx !== -1;
                        return (
                          <button
                            key={h.id}
                            onClick={() => toggleHeroSelect(h.id)}
                            className={`relative flex flex-col items-center p-3 rounded-xl border-2 transition-all ${
                              isSelected
                                ? 'bg-gradient-to-b from-amber-900/70 to-stone-900 border-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.3)] scale-[1.03]'
                                : 'bg-stone-900/70 border-stone-800 hover:border-stone-600 opacity-80 hover:opacity-100'
                            }`}
                          >
                            {isSelected && (
                              <span className="absolute -top-2.5 px-2 py-0.5 rounded-full bg-amber-400 text-stone-950 text-[10px] font-extrabold shadow">
                                {setupMode.humans === 1 ? '已選擇' : `P${playerIdx + 1}`}
                              </span>
                            )}
                            <div className="w-16 h-16 rounded-full bg-stone-800 border-2 border-amber-700/40 p-0.5 mb-2 overflow-hidden shadow-inner">
                              <CharacterAvatar id={h.id} />
                            </div>
                            <span className="text-sm font-bold text-amber-100">{h.name}</span>
                            <span className="text-[10px] text-stone-400 mb-1">{h.role}</span>
                            <div className="flex items-center gap-0.5 text-red-400">
                              {Array(h.hp).fill(0).map((_, i) => (
                                <Heart key={i} size={11} fill="currentColor" />
                              ))}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                 </div>

                 <button
                   onClick={() => startGame(setupMode.total, setupMode.humans, selectedHeroes)}
                   className="w-full sm:w-auto px-12 py-4 rounded-full bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-lg tracking-widest shadow-[0_0_30px_rgba(16,185,129,0.4)] transition-all hover:scale-105 flex items-center justify-center gap-2 mx-auto"
                 >
                    <Play size={20} fill="currentColor" /> 開始冒險
                 </button>
            </div>
              </>
            )}
        </div>
      );
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#172033_0%,_#090d16_55%,_#05070b_100%)] text-[#f3e6c8] font-serif flex flex-col items-center relative selection:bg-amber-900 selection:text-white overflow-x-hidden">

      {rulesModal}
      {cardReveal && (
        <CardRevealOverlay
          playerName={cardReveal.playerName}
          card={cardReveal.card}
          isOrchardChoice={cardReveal.isOrchardChoice}
          orchardBonus={cardReveal.orchardBonus}
          isBot={cardReveal.isBot}
          onChooseOrchardFruit={chooseOrchardFruit}
          onChooseOrchardMove={chooseOrchardMove}
          onDismiss={() => setCardReveal(null)}
        />
      )}

      <header className="w-full max-w-[1440px] flex flex-wrap justify-between items-center py-3.5 px-6 z-10 border-b border-amber-900/40 bg-stone-950/75 backdrop-blur-md shadow-lg">
         <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-br from-amber-500 to-amber-800 border border-amber-300/60 rounded-xl shadow-[0_0_20px_rgba(245,158,11,0.35)]">
                <Crown className="text-white" size={22}/>
            </div>
            <div>
                <h1 className="text-2xl font-bold text-amber-200 tracking-wider">
                  熊出沒：果園驚魂 <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 align-middle ml-1">3D</span>
                </h1>
                <p className="text-xs text-stone-400">
                  {(() => {
                    const dayNum = Math.floor((gameState.turnCount - 1) / 12) + 1;
                    const hourIdx = (gameState.turnCount - 1) % 12;
                    const timeLabel =
                      hourIdx < 3 ? '🌅 清晨' : hourIdx < 6 ? '☀️ 正午' : hourIdx < 9 ? '🌇 黃昏' : '🌙 星空夜晚';
                    return `第 ${dayNum} 天 (${timeLabel}) · 第 ${gameState.turnCount} 回合 · ${currentPlayer ? `輪到 ${currentPlayer.name}` : '野獸行動中'}`;
                  })()}
                </p>
            </div>
        </div>
        
        <div className="flex gap-2.5 items-center">
             {!isEmbed ? (
               <a
                 href="../index.html#three"
                 className="px-3 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 border border-amber-600/40 text-amber-200 text-xs font-bold flex items-center gap-1.5 transition-all"
                 title="返回作品集網站 3D 區"
               >
                 <ArrowLeft size={15} /> 返回作品集
               </a>
             ) : (
               <a
                 href="index.html?from=portfolio"
                 target="_top"
                 className="px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-bold flex items-center gap-1.5 transition-all"
                 title="以全螢幕開啟遊戲"
               >
                 <ExternalLink size={15} /> 全螢幕
               </a>
             )}
             <button
               onClick={() => setAutoPlay((prev) => !prev)}
               className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all ${
                 autoPlay
                   ? 'bg-emerald-600/90 border-emerald-400 text-white shadow-[0_0_15px_rgba(16,185,129,0.4)]'
                   : 'bg-stone-900 hover:bg-stone-800 border-stone-700 text-stone-300'
               }`}
               title="切換全自動 AI 代打"
             >
               <Bot size={15} /> {autoPlay ? '自動遊戲：開' : '自動遊戲'}
             </button>
             <button onClick={() => setShowRules(true)} className="px-3 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-700 text-amber-200 text-xs font-bold flex items-center gap-1.5 transition-all" title="遊戲說明">
                 <BookOpen size={15} /> 說明
             </button>
             <button 
                onClick={toggleSound} 
                className={`p-2 rounded-xl border transition-all ${soundEnabled ? 'bg-emerald-950/80 border-emerald-600/60 text-emerald-300' : 'bg-red-950/80 border-red-800/60 text-red-400'}`}
                title="切換聲音"
             >
                 {soundEnabled ? <Volume2 size={18}/> : <VolumeX size={18}/>}
             </button>
             <button onClick={resetGame} className="p-2 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300 hover:text-white transition-all" title="重新開始">
                 <RefreshCw size={18}/>
             </button>
        </div>
      </header>

      <main className="w-full max-w-[1440px] grid grid-cols-1 lg:grid-cols-12 gap-5 p-4 md:p-5 z-10">
        
        <div className="lg:col-span-3 space-y-4">
          <div className="space-y-2.5">
            {gameState.players.map((p, idx) => {
              const isActive = gameState.currentPlayerIndex === idx;
              return (
                <div key={p.id} className={`relative p-3.5 rounded-xl border transition-all duration-300 backdrop-blur-md ${
                  isActive
                    ? 'border-amber-400/80 bg-gradient-to-br from-amber-950/80 to-stone-900/90 shadow-[0_0_24px_rgba(245,158,11,0.2)] scale-[1.02]'
                    : 'border-stone-800/90 bg-stone-950/70 opacity-85'
                }`}>
                  <div className="flex justify-between items-center mb-2.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-full p-0.5 bg-stone-900 border-2 shrink-0" style={{ borderColor: p.color }}>
                        <CharacterAvatar id={p.id} />
                      </div>
                      <div className="flex flex-col">
                          <span className={`font-bold text-base leading-tight ${isActive ? 'text-amber-200' : 'text-stone-200'}`}>{p.name}</span>
                          <span className="text-[10px] text-stone-400">{isActive ? '● 行動中' : p.isDead ? '已倒下 (重生中)' : '待機中'}</span>
                      </div>
                    </div>
                    {p.isDead && <Skull size={20} className="text-stone-500" />}
                    
                    <div className="flex gap-1.5">
                        {p.hasTreasureMap && !p.hasClaimedTreasure && (
                            <div title="擁有地圖" className="p-1 rounded bg-amber-950/80 border border-amber-500/40">
                                <Scroll size={15} className="text-amber-300 animate-pulse" />
                            </div>
                        )}
                        {p.hasClaimedTreasure && (
                            <div title="擁有皇家寶藏" className="p-1 rounded bg-yellow-950/80 border border-yellow-400/60">
                                <Coins size={15} className="text-yellow-400 animate-bounce" />
                            </div>
                        )}
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 mb-2">
                     <div className="flex items-center justify-between bg-stone-900/80 px-2.5 py-1.5 rounded-lg border border-stone-800">
                        <span className="text-[10px] text-stone-400 font-bold">蘋果</span>
                        <div className="flex items-center gap-1 font-bold text-red-300 text-sm">
                            <Apple size={13} className="fill-red-500/40"/> {p.apples}
                        </div>
                     </div>
                     <div className="flex items-center justify-between bg-stone-900/80 px-2.5 py-1.5 rounded-lg border border-stone-800">
                        <span className="text-[10px] text-stone-400 font-bold">生命</span>
                        <div className="flex items-center gap-0.5 text-red-500">
                           {Array(p.maxHp).fill(0).map((_, i) => (
                               <Heart key={i} size={13} fill={i < p.hp ? "currentColor" : "none"} className={i < p.hp ? "" : "opacity-20"} />
                           ))}
                        </div>
                     </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 min-h-[1.75rem] items-center">
                      {p.inventory.length === 0 && <span className="text-[11px] text-stone-600 italic">背包空空如也</span>}
                      {p.inventory.map((c, i) => (
                          <div key={i} className={`
                              px-2 h-6 rounded border flex items-center justify-center text-[11px] font-bold shadow-sm
                              ${c.type === CardType.ACE ? 'bg-stone-100 text-stone-900 border-amber-400' : 
                                c.type === CardType.FACE ? 'bg-amber-800 text-amber-100 border-amber-500' : 
                                c.type === CardType.JOKER ? 'bg-purple-900 text-purple-100 border-purple-400' :
                                'bg-stone-700 text-stone-200 border-stone-600'}
                          `} title={c.type}>
                              {c.type === CardType.ACE ? `⚔️ 武器 ${c.rank}` : c.type === CardType.FACE ? `🛡️ 鎧甲 ${c.rank}` : c.type === CardType.JOKER ? '🗺️ 藏寶圖' : c.rank}
                          </div>
                      ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-3.5 rounded-xl border border-red-900/60 bg-gradient-to-br from-red-950/60 to-stone-950/90 shadow-inner relative overflow-hidden">
            <h3 className="font-bold text-red-300 mb-2.5 flex items-center gap-2 tracking-widest text-xs border-b border-red-900/40 pb-2">
                <AlertTriangle size={14} className="text-red-400"/> 野獸威脅
            </h3>
            <div className="space-y-2">
                {gameState.bears.map(b => (
                    <div key={b.id} className={`flex justify-between items-center text-xs p-2 rounded-lg bg-black/40 border border-red-900/30 ${b.isDead ? 'opacity-40 grayscale' : ''}`}>
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-stone-900 p-0.5 border border-red-800/60">
                            <BearAvatar isBoss={b.id === 'b2'} />
                          </div>
                          <div className="flex flex-col">
                            <span className="text-red-100 font-bold">{b.name}</span>
                            <span className="text-[10px] text-red-300/75">
                              {b.isDead
                                ? `復活倒數 ${b.respawnTurnsLeft ?? 3} 回合`
                                : b.id === 'b2'
                                ? '看守寶藏'
                                : '果園覓食'}
                            </span>
                          </div>
                        </div>
                        <div className="flex gap-1">
                            {Array(b.maxHp).fill(0).map((_, i) => (
                                <div key={i} className={`w-2 h-2 rounded-full ${i < b.hp ? 'bg-red-500 shadow-[0_0_6px_#ef4444]' : 'bg-red-950'}`}></div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 flex flex-col items-center justify-start relative">
            {gameState.winner ? (
                <div className="fixed z-50 inset-0 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
                    <div className="bg-stone-950 p-8 md:p-10 rounded-2xl border-2 border-amber-400 text-center shadow-[0_0_80px_rgba(251,191,36,0.45)] max-w-md w-full relative overflow-hidden animate-treasure-pop">
                        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full bg-[conic-gradient(from_0deg,transparent_0deg,rgba(251,191,36,0.22)_20deg,transparent_40deg,rgba(251,191,36,0.22)_60deg,transparent_80deg,rgba(251,191,36,0.22)_100deg,transparent_120deg)] animate-spin-slow" />
                        <div className="relative z-10">
                          <span className="inline-block px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-xs font-extrabold tracking-widest mb-4">
                            🔔 警鐘響徹橡光村・熊來了！
                          </span>
                          <div className="relative w-24 h-24 mx-auto mb-3 animate-bounce">
                            <div className="w-24 h-24 rounded-full p-1 bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-700 shadow-[0_0_30px_rgba(251,191,36,0.6)]">
                              <CharacterAvatar id={gameState.winner.id} />
                            </div>
                            <div className="absolute -top-2 -right-2 p-1.5 rounded-full bg-amber-400 text-stone-950 shadow-lg">
                              <Trophy size={18} />
                            </div>
                          </div>
                          <h2 className="text-3xl md:text-4xl font-bold text-amber-200 mb-2">🎉 冒險勝利！</h2>
                          <p className="text-lg text-amber-300 font-bold mb-2">
                            {gameState.winner.name} {gameState.winner.hasClaimedTreasure ? '奪得皇家寶藏，成為傳奇王者！' : '搖響警鐘，成為果園大富豪！'}
                          </p>
                          <p className="text-xs text-stone-300 mb-4">
                            🍎 冠軍採集蘋果：{gameState.winner.apples} 顆 · 全村村民已安全避難！
                          </p>
                          <div className="mb-5 bg-stone-900/90 border border-amber-700/40 rounded-xl p-3 text-left space-y-2 max-h-56 overflow-y-auto">
                            <div className="text-[11px] font-bold text-amber-300/90 tracking-widest uppercase border-b border-stone-800 pb-1.5 flex justify-between">
                              <span>玩家戰績排名</span>
                              <span>蘋果數 / 寶藏</span>
                            </div>
                            {[...gameState.players]
                              .sort((a, b) => {
                                if (a.hasClaimedTreasure !== b.hasClaimedTreasure) {
                                  return a.hasClaimedTreasure ? -1 : 1;
                                }
                                return b.apples - a.apples;
                              })
                              .map((p, idx) => {
                                const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}.`;
                                return (
                                  <div
                                    key={p.id}
                                    className={`flex items-center justify-between px-2.5 py-2 rounded-lg border text-xs ${
                                      idx === 0
                                        ? 'bg-amber-950/60 border-amber-400/60 text-amber-100 font-bold'
                                        : 'bg-stone-950/70 border-stone-800 text-stone-300'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2">
                                      <span className="w-5 text-center font-extrabold">{medal}</span>
                                      <div
                                        className="w-7 h-7 rounded-full overflow-hidden border shrink-0 bg-stone-900"
                                        style={{ borderColor: p.color }}
                                      >
                                        <CharacterAvatar id={p.id} />
                                      </div>
                                      <span>{p.name}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      {p.hasClaimedTreasure && (
                                        <span className="px-1.5 py-0.5 rounded bg-yellow-500/20 border border-yellow-400/60 text-yellow-300 text-[10px] font-bold">
                                          👑 寶藏
                                        </span>
                                      )}
                                      <span className="flex items-center gap-1 font-extrabold text-red-300">
                                        <Apple size={13} className="fill-red-500/50" /> {p.apples} 顆
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                          </div>
                          <button 
                              onClick={resetGame} 
                              className="bg-gradient-to-r from-amber-500 to-amber-700 hover:from-amber-400 hover:to-amber-600 text-white font-bold px-8 py-3.5 rounded-full transition-transform hover:scale-105 flex items-center gap-2 mx-auto tracking-widest shadow-lg"
                          >
                              <RefreshCw size={18}/> 再玩一次
                          </button>
                        </div>
                    </div>
                </div>
            ) : null}

           <div className="w-full relative">
               {bellVictory && (
                 <div className="pointer-events-none absolute inset-x-0 top-12 z-30 flex flex-col items-center gap-2 px-4">
                   <div className="px-5 py-1.5 rounded-full bg-stone-950/90 border border-amber-400/80 text-amber-300 font-extrabold text-xs tracking-[0.2em] shadow-lg uppercase">
                     🔔 警鐘長鳴・橡光村危機解除！
                   </div>
                   <div className="px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 border-2 border-white text-stone-950 font-black text-base md:text-lg tracking-wider shadow-[0_0_40px_rgba(251,191,36,0.95)] animate-bounce text-center">
                     「熊來了！！大家快進庇護所！！」
                     <span className="block text-xs font-bold text-stone-900 mt-0.5">
                       — {bellVictory.ringerName} 正在高塔全力搖鐘
                     </span>
                   </div>
                 </div>
               )}
               {combatBanner && (
                 <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-30 px-5 py-2 rounded-full bg-gradient-to-r from-red-700 via-amber-600 to-red-700 border-2 border-amber-300 text-white font-extrabold text-sm tracking-wider shadow-[0_0_30px_rgba(239,68,68,0.75)] animate-bounce whitespace-nowrap">
                   {combatBanner}
                 </div>
               )}
               <HexBoard3D 
                 players={gameState.players} 
                 bears={gameState.bears}
                 reachableHexes={reachableHexes}
                 onHexClick={handleHexClick}
                 currentPlayer={currentPlayer}
                 visualEffects={visualEffects}
                 loot={gameState.loot}
                 brokenBridges={gameState.brokenBridges}
                 turnCount={gameState.turnCount}
                 bellVictory={bellVictory}
               />
           </div>
        </div>

        <div className="lg:col-span-3 flex flex-col h-[560px] lg:h-[680px] gap-4">
           
           <div className="bg-stone-950/80 backdrop-blur-md rounded-2xl p-5 border border-amber-800/50 shadow-xl flex-none relative">
               <div className="flex items-center justify-between mb-3 pb-2 border-b border-stone-800">
                   <span className="text-xs text-stone-400 uppercase tracking-widest font-bold">目前階段</span>
                   <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                       {gameState.turnPhase === 'DRAW' ? '抽牌階段' : 
                        gameState.turnPhase === 'ORCHARD_CHOICE' ? '果園抉擇' :
                        gameState.turnPhase === 'MOVE' ? '選擇移動' : 
                        gameState.turnPhase === 'ACTION' ? '行動互動' : '野獸狩獵'}
                   </span>
               </div>
               
               <div>
               {currentPlayer && gameState.turnPhase === 'DRAW' && !currentPlayer.isBot && (
                   <button 
                     onClick={drawTurnCard}
                     className="w-full bg-gradient-to-b from-amber-500 via-amber-600 to-amber-700 hover:from-amber-400 hover:to-amber-600 border-b-4 border-amber-950 text-stone-950 font-extrabold py-4 rounded-xl shadow-[0_0_25px_rgba(245,158,11,0.3)] flex flex-col items-center justify-center gap-1 transition-all active:scale-95 group mb-3"
                   >
                       <div className="flex items-center gap-2.5">
                         <Layers size={24} className="group-hover:-translate-y-1 transition-transform duration-300"/> 
                         <span className="tracking-widest text-lg">抽一張牌</span>
                       </div>
                       <span className="text-[11px] font-bold text-stone-900/80">
                         牌庫剩餘 {deck.length} 張 · 數字即步數
                       </span>
                   </button>
               )}

               {currentPlayer && gameState.turnPhase === 'ORCHARD_CHOICE' && !currentPlayer.isBot && lastDrawnCard && (
                   <div className="p-3.5 bg-stone-900/95 rounded-xl border border-emerald-500/50 shadow-inner mb-3 text-center">
                       <div className="text-xs text-emerald-300 font-bold mb-1">🍎 果園數字牌 ({lastDrawnCard.card.value})</div>
                       <p className="text-[11px] text-stone-300 mb-2.5">請選擇摘果子或移動：</p>
                       <div className="grid grid-cols-2 gap-2">
                         <button
                           onClick={chooseOrchardFruit}
                           className="py-2.5 px-2 rounded-lg bg-red-700 hover:bg-red-600 text-white font-bold text-xs flex items-center justify-center gap-1 shadow"
                         >
                           <Apple size={14} /> 摘果子 (+{lastDrawnCard.card.value + Math.max(0, lastDrawnCard.bonus)})
                         </button>
                         <button
                           onClick={chooseOrchardMove}
                           className="py-2.5 px-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs flex items-center justify-center gap-1 shadow"
                         >
                           <Footprints size={14} /> 移動 ({lastDrawnCard.card.value}步)
                         </button>
                       </div>
                   </div>
               )}

               {currentPlayer && gameState.turnPhase === 'MOVE' && (
                   <div className="text-center p-4 bg-stone-900/90 rounded-xl border border-emerald-700/40 shadow-inner flex flex-col items-center mb-3">
                       <span className="text-xs text-stone-400 tracking-widest mb-1">移動步數</span>
                       <div className="text-5xl font-bold text-emerald-400 drop-shadow-[0_0_12px_rgba(52,211,153,0.4)]">{gameState.moveSteps}</div>
                       <span className="text-[11px] text-emerald-300/80 mt-1">請點擊 3D 地圖上發光的綠色格子</span>
                   </div>
               )}

               {currentPlayer && (gameState.turnPhase === 'ACTION' || gameState.turnPhase === 'DRAW' || gameState.turnPhase === 'ORCHARD_CHOICE' || gameState.turnPhase === 'MOVE') && (
                   <div className="space-y-2.5">
                       {/* 尋寶模式狀態列 */}
                       {currentPlayer.hasClaimedTreasure ? (
                           <div className="p-2.5 rounded-xl bg-gradient-to-r from-yellow-950/80 to-amber-900/60 border border-yellow-400/60 text-xs text-yellow-200 flex items-center gap-2 shadow">
                               <Coins size={16} className="text-yellow-400 shrink-0 animate-bounce" />
                               <span><strong>尋寶模式：</strong>已取得皇家寶藏！快逃往中央高塔 (0,0) 搖鈴！</span>
                           </div>
                       ) : currentPlayer.hasTreasureMap ? (
                           <div className="p-2.5 rounded-xl bg-gradient-to-r from-purple-950/80 to-indigo-950/70 border border-purple-400/60 text-xs text-purple-200 flex items-center gap-2 shadow">
                               <Scroll size={16} className="text-purple-300 shrink-0 animate-pulse" />
                               <span><strong>尋寶模式啟動：</strong>已取得藏寶圖！前往左側寶藏崖 (-4,0) 尋寶！</span>
                           </div>
                       ) : null}

                       {lastDrawnCard && (
                           <div className="p-2.5 rounded-xl bg-stone-900/90 border border-amber-500/50 flex items-center justify-between text-xs shadow-inner">
                               <div className="flex items-center gap-2">
                                 <span
                                   className={`px-2 py-1 rounded border font-extrabold ${
                                     lastDrawnCard.card.suit === 'JOKER'
                                       ? 'bg-purple-900 text-amber-200 border-amber-400'
                                       : lastDrawnCard.card.suit === 'HEARTS' || lastDrawnCard.card.suit === 'DIAMONDS'
                                       ? 'bg-[#fdfbf7] text-red-600 border-stone-300'
                                       : 'bg-[#fdfbf7] text-stone-900 border-stone-300'
                                   }`}
                                 >
                                   {lastDrawnCard.card.rank === 'Joker'
                                     ? '🃏 鬼牌'
                                     : `${
                                         lastDrawnCard.card.suit === 'HEARTS'
                                           ? '♥'
                                           : lastDrawnCard.card.suit === 'DIAMONDS'
                                           ? '♦'
                                           : lastDrawnCard.card.suit === 'CLUBS'
                                           ? '♣'
                                           : '♠'
                                       } ${lastDrawnCard.card.rank}`}
                                 </span>
                                 <span className="text-amber-200 font-bold">
                                   {lastDrawnCard.card.type === CardType.JOKER
                                     ? '藏寶圖！可開啟寶箱'
                                     : lastDrawnCard.card.type === CardType.ACE
                                     ? '武器：魔法劍！可一刀斃命'
                                     : lastDrawnCard.card.type === CardType.FACE
                                     ? '鎧甲：騎士護甲！可攻防/燒橋'
                                     : gameState.turnPhase === 'ACTION' && lastDrawnCard.bonus >= 0
                                     ? `果園採果 +${lastDrawnCard.card.value}${lastDrawnCard.bonus > 0 ? ` (+${lastDrawnCard.bonus})` : ''} 顆`
                                     : `移動 ${lastDrawnCard.card.value} 步`}
                                 </span>
                               </div>
                               <span className="text-[10px] text-stone-400">本回合已抽</span>
                           </div>
                       )}

                       <div className="grid grid-cols-1 gap-2">
                           {/* 攻擊模式：野獸目標（持有武器或鎧甲攻擊牌才顯示） */}
                           {(() => {
                               const hasAce = currentPlayer.inventory.some(c => c.type === CardType.ACE);
                               const hasFace = currentPlayer.inventory.some(c => c.type === CardType.FACE);
                               if (!hasAce && !hasFace) return null;
                               return (
                                 <>
                                   {gameState.bears.filter(b => !b.isDead && getDistance(b.position, currentPlayer.position) < 2).map(b => (
                                     <div key={b.id} className="flex flex-col gap-1.5 p-2.5 bg-red-950/50 rounded-xl border border-red-700/50">
                                         <div className="text-xs text-red-300 font-bold text-center flex items-center justify-center gap-1">
                                             <Swords size={13} /> 攻擊模式 · 目標：{b.name} (HP {b.hp}/{b.maxHp})
                                         </div>
                                         {hasAce && (
                                             <button 
                                               onClick={() => attackEntity(b, CardType.ACE)}
                                               className="bg-stone-100 text-stone-900 hover:bg-white text-xs py-2.5 rounded-lg font-bold flex items-center justify-center gap-2 shadow"
                                             >
                                                 <Swords size={14}/> 一刀斬殺 (Ace)
                                             </button>
                                         )}
                                         {hasFace && (
                                             <button 
                                               onClick={() => attackEntity(b, CardType.FACE)}
                                               className="bg-red-800 text-red-100 hover:bg-red-700 text-xs py-2.5 rounded-lg font-bold flex items-center justify-center gap-2 shadow"
                                             >
                                                 <Swords size={14}/> 攻擊造成 1 傷 (Face)
                                             </button>
                                         )}
                                     </div>
                                   ))}

                                   {/* 攻擊模式：對手玩家 */}
                                   {gameState.players.filter(p => !p.isDead && p.id !== currentPlayer.id && getDistance(p.position, currentPlayer.position) < 2).map(p => (
                                     <div key={p.id} className="flex flex-col gap-1.5 p-2.5 bg-amber-950/50 rounded-xl border border-amber-700/50">
                                          <div className="text-xs text-amber-300 font-bold text-center flex items-center justify-center gap-1">
                                              <Swords size={13} /> 攻擊模式 · 對手：{p.name} (HP {p.hp}/{p.maxHp})
                                          </div>
                                          {hasAce && (
                                             <button 
                                               onClick={() => attackEntity(p, CardType.ACE)}
                                               className="bg-stone-100 text-stone-900 hover:bg-white text-xs py-2.5 rounded-lg font-bold flex items-center justify-center gap-2 shadow"
                                             >
                                                 <Swords size={14}/> 一刀驅逐並搶寶 (Ace)
                                             </button>
                                         )}
                                         {hasFace && (
                                             <button 
                                               onClick={() => attackEntity(p, CardType.FACE)}
                                               className="bg-amber-700 text-amber-100 hover:bg-amber-600 text-xs py-2.5 rounded-lg font-bold flex items-center justify-center gap-2 shadow"
                                             >
                                                 <Swords size={14}/> 決鬥造成 1 傷 (Face)
                                             </button>
                                         )}
                                     </div>
                                   ))}
                                 </>
                               );
                           })()}

                           {currentPlayer.inventory.some(c => c.type === CardType.FACE) && getHexNeighbors(currentPlayer.position).some(n => {
                               const t = MAP_DATA.get(coordToString(n));
                               return t === TerrainType.BRIDGE && !gameState.brokenBridges.some(b => areHexesEqual(b, n));
                           }) && (
                               <button 
                                    onClick={() => {
                                        const neighborBridge = getHexNeighbors(currentPlayer.position).find(n => {
                                            const t = MAP_DATA.get(coordToString(n));
                                            return t === TerrainType.BRIDGE && !gameState.brokenBridges.some(b => areHexesEqual(b, n));
                                        });
                                        if (neighborBridge) destroyBridge(neighborBridge);
                                    }}
                                    className="bg-orange-700 text-orange-100 hover:bg-orange-600 text-xs py-2.5 rounded-lg font-bold flex items-center justify-center gap-2 shadow"
                               >
                                   <Flame size={15} /> 燒毀橋樑 (Face)
                               </button>
                           )}

                       </div>
                       
                       {gameState.turnPhase === 'ACTION' && hasAvailableActions(currentPlayer, gameState) && (
                           <button 
                             onClick={endTurn}
                             className="w-full bg-stone-800 hover:bg-stone-700 text-amber-200 font-bold py-3 rounded-xl border border-amber-700/40 flex items-center justify-center gap-2 text-xs tracking-widest transition-colors shadow"
                           >
                               <Play size={14} /> 跳過攻擊並結束回合
                           </button>
                       )}
                   </div>
               )}

               {gameState.turnPhase === 'BEAR_TURN' && (
                   <div className="text-center p-5 bg-red-950/50 border border-red-700/50 rounded-xl flex flex-col items-center gap-2 animate-pulse">
                       <AlertTriangle size={36} className="text-red-400" /> 
                       <span className="text-red-300 font-bold tracking-widest text-sm">野獸狩獵中...</span>
                   </div>
               )}
               </div>
           </div>

           <div className="flex-grow bg-stone-950/80 backdrop-blur-md rounded-2xl border border-stone-800 flex flex-col shadow-xl overflow-hidden">
               <h3 className="bg-stone-900/90 text-amber-200 font-bold px-4 py-2.5 text-xs flex items-center gap-2 tracking-widest border-b border-stone-800">
                   <ScrollText size={14} className="text-amber-400" /> 冒險日誌
               </h3>
               <div ref={scrollRef} className="flex-grow overflow-y-auto p-3.5 space-y-2 scrollbar-hide">
                   {gameState.gameLog.map((log, i) => (
                       <div key={i} className="text-xs text-stone-300 leading-relaxed pl-2.5 border-l-2 border-amber-800/60">
                           {log}
                       </div>
                   ))}
               </div>
           </div>
        </div>

      </main>
    </div>
  );
}
