
import React, { useState } from 'react';
import { Item, Player } from '../types';

interface InventoryProps {
  items: Item[];
  onDrop: (item: Item) => void;
  onGift: (item: Item, targetId: string) => void;
  remotePlayers: Player[];
  onClose: () => void;
}

const Inventory: React.FC<InventoryProps> = ({ items, onDrop, onGift, remotePlayers, onClose }) => {
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  const [isGifting, setIsGifting] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-zinc-800 border-4 border-zinc-700 p-6 rounded-lg w-full max-w-2xl shadow-2xl">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl text-yellow-400">BAG CONTENTS</h2>
          <button onClick={onClose} className="text-zinc-500 hover:text-white">X</button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-[400px]">
          {/* List */}
          <div className="bg-zinc-900 p-4 rounded border border-zinc-700 overflow-y-auto">
            {items.length === 0 ? (
                <p className="text-zinc-500 text-xs text-center mt-10">Your bag is empty.</p>
            ) : (
                <div className="grid grid-cols-4 gap-2">
                    {items.map((item) => (
                        <button
                            key={item.id}
                            onClick={() => { setSelectedItem(item); setIsGifting(false); }}
                            className={`aspect-square bg-zinc-800 flex items-center justify-center text-3xl rounded border-2 transition-all ${selectedItem?.id === item.id ? 'border-yellow-400 scale-105' : 'border-transparent hover:border-zinc-500'}`}
                        >
                            {item.icon}
                        </button>
                    ))}
                </div>
            )}
          </div>

          {/* Details */}
          <div className="bg-zinc-900/50 p-4 rounded border border-zinc-700 flex flex-col justify-between">
            {selectedItem ? (
                <>
                    <div className="text-center">
                        <div className="text-5xl mb-4">{selectedItem.icon}</div>
                        <h3 className="text-lg text-white mb-2">{selectedItem.name}</h3>
                        <p className="text-[10px] text-zinc-400 leading-relaxed italic">"{selectedItem.description}"</p>
                    </div>

                    <div className="space-y-2 mt-4">
                        {!isGifting ? (
                            <>
                                <button 
                                    onClick={() => onDrop(selectedItem)}
                                    className="w-full py-2 bg-red-900/40 hover:bg-red-900/60 text-red-400 border border-red-800 rounded text-[10px]"
                                >
                                    DROP ITEM
                                </button>
                                <button 
                                    onClick={() => setIsGifting(true)}
                                    className="w-full py-2 bg-blue-900/40 hover:bg-blue-900/60 text-blue-400 border border-blue-800 rounded text-[10px]"
                                >
                                    GIFT TO PLAYER
                                </button>
                            </>
                        ) : (
                            <div className="space-y-2">
                                <p className="text-[8px] text-yellow-500 mb-2">Select a recipient:</p>
                                {remotePlayers.length === 0 ? (
                                    <p className="text-[8px] text-zinc-500">No other players nearby.</p>
                                ) : (
                                    <div className="max-h-32 overflow-y-auto space-y-1">
                                        {remotePlayers.map(p => (
                                            <button 
                                                key={p.id}
                                                onClick={() => onGift(selectedItem, p.id)}
                                                className="w-full text-left p-2 bg-zinc-800 hover:bg-zinc-700 rounded text-[8px] flex items-center gap-2"
                                            >
                                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
                                                {p.name}
                                            </button>
                                        ))}
                                    </div>
                                )}
                                <button 
                                    onClick={() => setIsGifting(false)}
                                    className="w-full py-1 text-[8px] text-zinc-400 underline"
                                >
                                    Cancel
                                </button>
                            </div>
                        )}
                    </div>
                </>
            ) : (
                <div className="flex-1 flex items-center justify-center text-zinc-600 text-[10px]">
                    Select an item to see details
                </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Inventory;
