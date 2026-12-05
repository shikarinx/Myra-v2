import React, { useEffect, useRef } from 'react';
import { ExternalLink } from 'lucide-react';
import type { ChatMessage } from '../types/myra';

interface ChatFeedProps {
  messages: ChatMessage[];
}

export const ChatFeed: React.FC<ChatFeedProps> = ({ messages }) => {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="h-[190px] w-full flex items-center justify-center text-xs text-[#555555] font-mono">
        No conversation yet — tap the microphone or type a command below
      </div>
    );
  }

  return (
    <div
      className="myra-scroll h-[190px] w-full overflow-y-auto px-1 py-2 space-y-2.5"
      role="log"
      aria-live="polite"
    >
      {messages.map((msg) =>
        msg.isUser ? (
          <div key={msg.id} className="flex justify-end px-1">
            <div className="max-w-[280px] sm:max-w-[380px] bg-[#330000] border border-[#FF1744] text-[#EEEEEE] text-[13px] leading-relaxed px-3.5 py-2.5 rounded-tl-2xl rounded-tr-[4px] rounded-bl-2xl rounded-br-2xl">
              {msg.text}
            </div>
          </div>
        ) : (
          <div key={msg.id} className="flex items-start justify-start gap-2 px-1">
            <span
              className="mt-3 w-2 h-2 rounded-full bg-[#FF1744] shadow-[0_0_8px_#FF1744] shrink-0"
              aria-hidden="true"
            />
            <div className="max-w-[280px] sm:max-w-[380px] bg-[#1A1A1A] border border-[#333333] text-[#EEEEEE] text-[13px] leading-relaxed px-3.5 py-2.5 rounded-tl-[4px] rounded-tr-2xl rounded-bl-2xl rounded-br-2xl space-y-2">
              <p className="m-0">{msg.text}</p>
              {msg.actionUrl && (
                <a
                  href={msg.actionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FF1744] hover:text-[#D500F9] underline underline-offset-2 transition-colors"
                >
                  <span>{msg.actionLabel || 'Open link'}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        )
      )}
      <div ref={bottomRef} />
    </div>
  );
};
