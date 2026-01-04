
import React, { useState } from 'react';

interface ChatInputProps {
  onSend: (message: string) => void;
}

const ChatInput: React.FC<ChatInputProps> = ({ onSend }) => {
  const [text, setText] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim()) {
      onSend(text.trim());
      setText('');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-4">
      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Type a message to other players..."
        maxLength={50}
        className="flex-1 bg-zinc-800 border-2 border-zinc-700 px-4 py-2 rounded focus:outline-none focus:border-yellow-500 text-xs text-zinc-200"
      />
      <button
        type="submit"
        className="px-6 py-2 bg-yellow-600 hover:bg-yellow-500 text-black rounded border-b-4 border-yellow-800 text-xs"
      >
        SAY IT
      </button>
    </form>
  );
};

export default ChatInput;
