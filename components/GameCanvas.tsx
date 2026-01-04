
import React, { useRef, useEffect, useState } from 'react';
import { TileType, Player, Item, Position } from '../types';
import { TILE_SIZE, TILE_COLORS } from '../constants';

interface GameCanvasProps {
  map: TileType[][];
  localPlayer: Player;
  remotePlayers: Record<string, Player>;
  itemsOnGround: Item[];
  onMapClick: (x: number, y: number) => void;
  onPickup: (itemId: string) => void;
}

const GameCanvas: React.FC<GameCanvasProps> = ({ 
  map, 
  localPlayer, 
  remotePlayers, 
  itemsOnGround, 
  onMapClick,
  onPickup 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number, y: number, item: Item } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const updateSize = () => {
      if (canvas.parentElement) {
        canvas.width = canvas.parentElement.clientWidth;
        canvas.height = canvas.parentElement.clientHeight;
      }
    };
    window.addEventListener('resize', updateSize);
    updateSize();

    let frameId: number;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const cameraX = localPlayer.pos.x * TILE_SIZE - canvas.width / 2;
      const cameraY = localPlayer.pos.y * TILE_SIZE - canvas.height / 2;

      ctx.save();
      ctx.translate(-cameraX, -cameraY);

      const startX = Math.max(0, Math.floor(cameraX / TILE_SIZE));
      const endX = Math.min(map[0]?.length || 0, Math.ceil((cameraX + canvas.width) / TILE_SIZE));
      const startY = Math.max(0, Math.floor(cameraY / TILE_SIZE));
      const endY = Math.min(map.length, Math.ceil((cameraY + canvas.height) / TILE_SIZE));

      for (let y = startY; y < endY; y++) {
        for (let x = startX; x < endX; x++) {
          ctx.fillStyle = TILE_COLORS[map[y][x]];
          ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
          ctx.strokeStyle = 'rgba(0,0,0,0.03)';
          ctx.strokeRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        }
      }

      itemsOnGround.forEach(item => {
        ctx.font = '24px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.icon, item.pos.x * TILE_SIZE, item.pos.y * TILE_SIZE);
      });

      const drawPlayer = (p: Player) => {
        const px = p.pos.x * TILE_SIZE;
        const py = p.pos.y * TILE_SIZE;
        const size = TILE_SIZE * 0.7;

        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.beginPath();
        ctx.ellipse(px, py + size/2.5, size/2, size/4, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = p.color;
        ctx.fillRect(px - size/2, py - size/2, size, size);
        ctx.fillStyle = 'white';
        ctx.fillRect(px - size/4, py - size/4, 4, 4);
        ctx.fillRect(px + size/8, py - size/4, 4, 4);

        ctx.fillStyle = 'white';
        ctx.font = '10px "Press Start 2P"';
        ctx.textAlign = 'center';
        ctx.fillText(p.name, px, py - size/2 - 12);

        if (p.lastMessage) {
          const text = p.lastMessage;
          ctx.font = '12px Arial';
          const padding = 10;
          const maxBubbleWidth = 200;
          
          const words = text.split(' ');
          const lines = [];
          let currentLine = words[0];

          for (let i = 1; i < words.length; i++) {
            const word = words[i];
            const width = ctx.measureText(currentLine + " " + word).width;
            if (width < maxBubbleWidth) {
              currentLine += " " + word;
            } else {
              lines.push(currentLine);
              currentLine = word;
            }
          }
          lines.push(currentLine);

          const bubbleW = Math.max(40, ...lines.map(l => ctx.measureText(l).width)) + padding * 2;
          const lineHeight = 16;
          const bubbleH = (lines.length * lineHeight) + padding;
          const bx = px - bubbleW / 2;
          const by = py - size - bubbleH - 25;

          ctx.fillStyle = 'white';
          ctx.strokeStyle = '#333';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(bx, by, bubbleW, bubbleH, 8);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#111';
          ctx.textAlign = 'center';
          lines.forEach((line, index) => {
            ctx.fillText(line, px, by + padding + 8 + (index * lineHeight));
          });
        }
      };

      Object.values(remotePlayers).forEach(drawPlayer);
      drawPlayer(localPlayer);

      if (localPlayer.targetPos) {
        ctx.strokeStyle = 'rgba(255,255,255,0.4)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(localPlayer.targetPos.x * TILE_SIZE, localPlayer.targetPos.y * TILE_SIZE, 8, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
      frameId = requestAnimationFrame(render);
    };

    frameId = requestAnimationFrame(render);
    return () => {
        cancelAnimationFrame(frameId);
        window.removeEventListener('resize', updateSize);
    };
  }, [map, localPlayer, remotePlayers, itemsOnGround]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    const cameraX = localPlayer.pos.x * TILE_SIZE - canvas.width / 2;
    const cameraY = localPlayer.pos.y * TILE_SIZE - canvas.height / 2;
    const worldX = (screenX + cameraX) / TILE_SIZE;
    const worldY = (screenY + cameraY) / TILE_SIZE;

    const clickedItem = itemsOnGround.find(item => {
        const dx = worldX - item.pos.x;
        const dy = worldY - item.pos.y;
        return Math.sqrt(dx*dx + dy*dy) < 0.6;
    });

    if (clickedItem) {
        setContextMenu({ x: e.clientX, y: e.clientY, item: clickedItem });
    } else {
        setContextMenu(null);
        onMapClick(worldX, worldY);
    }
  };

  return (
    <div className="w-full h-full relative">
      <canvas 
        ref={canvasRef} 
        onMouseDown={handleCanvasClick}
        className="block bg-[#2a2c2a]"
      />
      {contextMenu && (
        <div 
          className="fixed bg-zinc-800 border-2 border-zinc-700 p-1 rounded shadow-xl z-50 flex flex-col gap-1"
          style={{ top: contextMenu.y, left: contextMenu.x }}
          onMouseLeave={() => setContextMenu(null)}
        >
            <div className="px-2 py-1 text-[8px] text-zinc-400 border-b border-zinc-700 mb-1 uppercase">
                {contextMenu.item.name}
            </div>
            <button 
                onClick={() => { onPickup(contextMenu.item.id); setContextMenu(null); }}
                className="bg-green-700 hover:bg-green-600 text-white px-3 py-1.5 text-[10px] rounded"
            >
                PICK UP
            </button>
        </div>
      )}
    </div>
  );
};

export default GameCanvas;
