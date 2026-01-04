
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import { 
  TileType, 
  Position, 
  Player, 
  Item, 
  SyncMessage 
} from './types';
import { 
  TILE_SIZE, 
  GRID_SIZE, 
  COLLIDABLE_TILES, 
  POSSIBLE_ITEMS, 
  COLORS
} from './constants';
import { multiplayerService } from './services/multiplayerService';

import GameCanvas from './components/GameCanvas';
import Inventory from './components/Inventory';
import ChatInput from './components/ChatInput';

const PLAYER_ID = Math.random().toString(36).substring(7);
const PLAYER_COLOR = COLORS[Math.floor(Math.random() * COLORS.length)];
const CHAT_DURATION = 6000;

const generateInitialMap = (): TileType[][] => {
  const map: TileType[][] = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    const row: TileType[] = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      let type = TileType.GRASS;
      if (Math.random() > 0.92) type = TileType.STONE;
      if (Math.random() > 0.95) type = TileType.WATER;
      if (Math.random() > 0.97) type = TileType.DIRT;
      if (x === 0 || y === 0 || x === GRID_SIZE - 1 || y === GRID_SIZE - 1) type = TileType.STONE;
      row.push(type);
    }
    map.push(row);
  }
  return map;
};

const App: React.FC = () => {
  const [map, setMap] = useState<TileType[][]>([]);
  const [localPlayer, setLocalPlayer] = useState<Player>({
    id: PLAYER_ID,
    name: `Adventurer ${PLAYER_ID.substring(0, 4)}`,
    pos: { x: 5.5, y: 5.5 },
    color: PLAYER_COLOR,
    inventory: []
  });
  const [remotePlayers, setRemotePlayers] = useState<Record<string, Player>>({});
  const [itemsOnGround, setItemsOnGround] = useState<Item[]>([]);
  const [showInventory, setShowInventory] = useState(false);
  const [worldDescription, setWorldDescription] = useState("Exploring the pixel realms...");
  const [isMapLoaded, setIsMapLoaded] = useState(false);

  const localPlayerRef = useRef(localPlayer);
  const itemsRef = useRef(itemsOnGround);
  const mapRef = useRef(map);

  useEffect(() => { localPlayerRef.current = localPlayer; }, [localPlayer]);
  useEffect(() => { itemsRef.current = itemsOnGround; }, [itemsOnGround]);
  useEffect(() => { mapRef.current = map; }, [map]);

  const getAIFlavor = async (itemName: string) => {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Describe this RPG item in exactly 8 words: ${itemName}`,
      });
      if (response.text) setWorldDescription(response.text.trim());
    } catch (e) {
      console.error("AI failed", e);
    }
  };

  const scheduleClear = useCallback((id: string, timestamp: number) => {
    setTimeout(() => {
      if (id === PLAYER_ID) {
        setLocalPlayer(prev => {
          if (prev.messageTimestamp === timestamp) {
            return { ...prev, lastMessage: undefined };
          }
          return prev;
        });
      } else {
        setRemotePlayers(prev => {
          const p = prev[id];
          if (p && p.messageTimestamp === timestamp) {
            return { ...prev, [id]: { ...p, lastMessage: undefined } };
          }
          return prev;
        });
      }
    }, CHAT_DURATION);
  }, []);

  const handleMapClick = useCallback((worldX: number, worldY: number) => {
    if (worldX < 0 || worldY < 0 || worldX >= GRID_SIZE || worldY >= GRID_SIZE) return;
    const tx = Math.floor(worldX);
    const ty = Math.floor(worldY);
    if (mapRef.current[ty] && COLLIDABLE_TILES.includes(mapRef.current[ty][tx])) return;

    setLocalPlayer(prev => ({ ...prev, targetPos: { x: worldX, y: worldY } }));
    multiplayerService.publish('PLAYER_MOVED', PLAYER_ID, { x: worldX, y: worldY });
  }, []);

  const handleChat = (message: string) => {
    const timestamp = Date.now();
    setLocalPlayer(prev => {
      const combined = prev.lastMessage ? `${prev.lastMessage} ${message}` : message;
      return {
        ...prev,
        lastMessage: combined,
        messageTimestamp: timestamp
      };
    });
    multiplayerService.publish('PLAYER_CHAT', PLAYER_ID, message);
    scheduleClear(PLAYER_ID, timestamp);
  };

  const spawnItem = useCallback(() => {
    const randomItemTemplate = POSSIBLE_ITEMS[Math.floor(Math.random() * POSSIBLE_ITEMS.length)];
    let x, y;
    do {
      x = Math.floor(Math.random() * GRID_SIZE);
      y = Math.floor(Math.random() * GRID_SIZE);
    } while (mapRef.current[y] && COLLIDABLE_TILES.includes(mapRef.current[y][x]));

    const newItem: Item = {
      id: Math.random().toString(36).substring(7),
      type: randomItemTemplate.name?.toLowerCase() || 'item',
      name: randomItemTemplate.name || 'Unknown',
      icon: randomItemTemplate.icon || '📦',
      description: randomItemTemplate.description || 'A mystery object.',
      pos: { x: x + 0.5, y: y + 0.5 }
    };

    setItemsOnGround(prev => [...prev, newItem]);
    multiplayerService.publish('ITEM_SPAWNED', PLAYER_ID, newItem);
  }, []);

  const handlePickup = (itemId: string) => {
    const item = itemsRef.current.find(i => i.id === itemId);
    if (!item) return;
    const dist = Math.sqrt(Math.pow(localPlayerRef.current.pos.x - item.pos.x, 2) + Math.pow(localPlayerRef.current.pos.y - item.pos.y, 2));
    if (dist > 2.5) {
      setWorldDescription("Too far away to pick that up!");
      return;
    }
    setLocalPlayer(prev => ({
      ...prev,
      inventory: [...prev.inventory, item]
    }));
    setItemsOnGround(prev => prev.filter(i => i.id !== itemId));
    multiplayerService.publish('ITEM_PICKED_UP', PLAYER_ID, itemId);
    getAIFlavor(item.name);
  };

  const handleDrop = (item: Item) => {
    const droppedItem = { ...item, pos: { ...localPlayerRef.current.pos } };
    setLocalPlayer(prev => ({
      ...prev,
      inventory: prev.inventory.filter(i => i.id !== item.id)
    }));
    setItemsOnGround(prev => [...prev, droppedItem]);
    multiplayerService.publish('ITEM_DROPPED', PLAYER_ID, droppedItem);
    setShowInventory(false);
  };

  const handleGift = (item: Item, targetId: string) => {
    setLocalPlayer(prev => ({
      ...prev,
      inventory: prev.inventory.filter(i => i.id !== item.id)
    }));
    multiplayerService.publish('ITEM_GIFTED', PLAYER_ID, { item, targetId });
    setShowInventory(false);
  };

  useEffect(() => {
    let frameId: number;
    const speed = 0.08;
    const loop = () => {
      setLocalPlayer(prev => {
        if (!prev.targetPos) return prev;
        const dx = prev.targetPos.x - prev.pos.x;
        const dy = prev.targetPos.y - prev.pos.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 0.05) return { ...prev, pos: prev.targetPos, targetPos: undefined };
        const vx = (dx / dist) * speed;
        const vy = (dy / dist) * speed;
        const nextX = prev.pos.x + vx;
        const nextY = prev.pos.y + vy;
        const tx = Math.floor(nextX);
        const ty = Math.floor(nextY);
        if (mapRef.current[ty] && COLLIDABLE_TILES.includes(mapRef.current[ty][tx])) return { ...prev, targetPos: undefined };
        return { ...prev, pos: { x: nextX, y: nextY } };
      });
      if (Math.random() > 0.9) multiplayerService.publish('PLAYER_MOVED', PLAYER_ID, localPlayerRef.current.pos);
      frameId = requestAnimationFrame(loop);
    };
    frameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameId);
  }, []);

  useEffect(() => {
    const unsubscribe = multiplayerService.subscribe((msg: SyncMessage) => {
      if (msg.senderId === PLAYER_ID) return;
      switch (msg.type) {
        case 'PLAYER_JOINED':
        case 'PLAYER_MOVED':
          setRemotePlayers(prev => ({
            ...prev,
            [msg.senderId]: { 
                ...prev[msg.senderId], 
                id: msg.senderId, 
                pos: msg.payload, 
                color: prev[msg.senderId]?.color || COLORS[Math.floor(Math.random() * COLORS.length)],
                name: prev[msg.senderId]?.name || `Adventurer ${msg.senderId.substring(0,4)}`,
                inventory: []
            }
          }));
          break;
        case 'PLAYER_CHAT':
          const timestamp = Date.now();
          setRemotePlayers(prev => {
            const p = prev[msg.senderId];
            if (!p) return prev;
            const combined = p.lastMessage ? `${p.lastMessage} ${msg.payload}` : msg.payload;
            return {
              ...prev,
              [msg.senderId]: { 
                  ...p, 
                  lastMessage: combined,
                  messageTimestamp: timestamp
              }
            };
          });
          scheduleClear(msg.senderId, timestamp);
          break;
        case 'ITEM_SPAWNED':
          setItemsOnGround(prev => [...prev, msg.payload]);
          break;
        case 'ITEM_PICKED_UP':
          setItemsOnGround(prev => prev.filter(i => i.id !== msg.payload));
          break;
        case 'ITEM_DROPPED':
          setItemsOnGround(prev => [...prev, msg.payload]);
          break;
        case 'ITEM_GIFTED':
          if (msg.payload.targetId === PLAYER_ID) {
              setLocalPlayer(prev => ({
                  ...prev,
                  inventory: [...prev.inventory, msg.payload.item]
              }));
              setWorldDescription(`Gifted: ${msg.payload.item.name}!`);
          }
          break;
        case 'REQUEST_STATE':
            if (isMapLoaded) {
              multiplayerService.publish('SYNC_STATE', PLAYER_ID, {
                  map: mapRef.current,
                  items: itemsRef.current,
                  players: { [PLAYER_ID]: localPlayerRef.current }
              });
            }
            break;
        case 'SYNC_STATE':
            if (!isMapLoaded && msg.payload.map) {
              setMap(msg.payload.map);
              setItemsOnGround(msg.payload.items);
              setIsMapLoaded(true);
            }
            if (msg.payload.players) {
                setRemotePlayers(prev => ({ ...prev, ...msg.payload.players }));
            }
            break;
      }
    });
    multiplayerService.publish('REQUEST_STATE', PLAYER_ID, null);
    const timer = setTimeout(() => {
        if (!isMapLoaded) {
          setMap(generateInitialMap());
          setIsMapLoaded(true);
        }
    }, 1500);
    const spawnTimer = setInterval(() => {
        if (isMapLoaded && Math.random() > 0.6) spawnItem();
    }, 10000);
    return () => {
        unsubscribe();
        clearTimeout(timer);
        clearInterval(spawnTimer);
    };
  }, [isMapLoaded, scheduleClear]);

  if (!isMapLoaded) {
    return (
      <div className="flex items-center justify-center h-screen bg-zinc-900 text-yellow-500 text-xl animate-pulse">
        JOINING WORLD...
      </div>
    );
  }

  return (
    <div className="relative w-full h-screen overflow-hidden flex flex-col bg-[#1a1c1a]">
      <div className="z-20 p-4 bg-black/80 border-b border-zinc-800 flex justify-between items-center h-16 shrink-0">
        <div>
          <h1 className="text-lg text-yellow-400">GEMINI WORLD</h1>
          <p className="text-[10px] text-zinc-400 italic">{worldDescription}</p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={() => setShowInventory(!showInventory)}
            className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded border-b-4 border-black text-[10px]"
          >
            BAG ({localPlayer.inventory.length})
          </button>
        </div>
      </div>

      <div className="flex-1 relative cursor-crosshair overflow-hidden">
          <GameCanvas 
            map={map} 
            localPlayer={localPlayer} 
            remotePlayers={remotePlayers} 
            itemsOnGround={itemsOnGround}
            onMapClick={handleMapClick}
            onPickup={handlePickup}
          />
      </div>

      <div className="z-20 p-4 bg-zinc-900 border-t border-zinc-800 shrink-0">
        <ChatInput onSend={handleChat} />
        <p className="text-[8px] text-zinc-500 mt-2 text-center uppercase tracking-widest">
           Click to Move • Click Items to Pick Up
        </p>
      </div>

      {showInventory && (
        <Inventory 
          items={localPlayer.inventory} 
          onDrop={handleDrop} 
          onGift={handleGift} 
          remotePlayers={Object.values(remotePlayers)}
          onClose={() => setShowInventory(false)}
        />
      )}
    </div>
  );
};

export default App;
