
export enum TileType {
  GRASS = 'grass',
  DIRT = 'dirt',
  WATER = 'water',
  STONE = 'stone',
  WOOD = 'wood'
}

export interface Position {
  x: number;
  y: number;
}

export interface Item {
  id: string;
  type: string;
  name: string;
  icon: string;
  description: string;
  pos: Position; // Required now
}

export interface Player {
  id: string;
  name: string;
  pos: Position;
  targetPos?: Position;
  color: string;
  lastMessage?: string;
  messageTimestamp?: number;
  inventory: Item[];
}

export type MessageType = 
  | 'PLAYER_JOINED' 
  | 'PLAYER_MOVED' 
  | 'PLAYER_CHAT' 
  | 'ITEM_SPAWNED' 
  | 'ITEM_PICKED_UP' 
  | 'ITEM_DROPPED'
  | 'ITEM_GIFTED'
  | 'REQUEST_STATE'
  | 'SYNC_STATE';

export interface SyncMessage {
  type: MessageType;
  senderId: string;
  payload: any;
}
