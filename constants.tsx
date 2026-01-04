
import { TileType, Item } from './types';

export const TILE_SIZE = 48; // Slightly larger for better visibility
export const GRID_SIZE = 80; // 80x80 tiles (large world)
export const WORLD_SIZE = TILE_SIZE * GRID_SIZE;

// Viewport settings (will be dynamic but used for initial calcs)
export const VIEWPORT_PADDING = 100;

export const TILE_COLORS: Record<TileType, string> = {
  [TileType.GRASS]: '#4ade80',
  [TileType.DIRT]: '#92400e',
  [TileType.WATER]: '#3b82f6',
  [TileType.STONE]: '#64748b',
  [TileType.WOOD]: '#78350f'
};

export const COLLIDABLE_TILES: TileType[] = [TileType.WATER, TileType.STONE];

export const POSSIBLE_ITEMS: Partial<Item>[] = [
  { name: 'Apple', icon: '🍎', description: 'A crunchy red apple.' },
  { name: 'Sword', icon: '⚔️', description: 'A sharp rusty blade.' },
  { name: 'Shield', icon: '🛡️', description: 'A sturdy wooden shield.' },
  { name: 'Gem', icon: '💎', description: 'A sparkling blue sapphire.' },
  { name: 'Potion', icon: '🧪', description: 'A bubbling green liquid.' },
  { name: 'Boots', icon: '🥾', description: 'Swift leather boots.' },
  { name: 'Coin', icon: '💰', description: 'A shiny gold doubloon.' },
  { name: 'Key', icon: '🔑', description: 'A mysterious old key.' },
];

export const COLORS = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899'];
