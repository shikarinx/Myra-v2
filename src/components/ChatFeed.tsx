import React, { useEffect, useRef } from 'react';
import { ExternalLink } from 'lucide-react';
import type { ChatMessage } from '../types/moshi';

interface ChatFeedProps {
  messages: ChatMessage[];
  fillHeight?: boolean;
}

export const ChatFeed: React.FC<ChatFeedProps> = ({
  messages,
  fillHeight = false,
}) => {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div
        className={`${
          fillHeight ? 'flex-1 min-h-[200px]' : 'h-[190px]'
        } w-full flex items-center justify-center text-xs text-slate-400 text-center px-4`}
      >
        No conversation yet — tap the microphone or type a message below
      </div>
    );
  }

  return (
    <div
      className={`myra-scroll ${
        fillHeight ? 'flex-1 min-h-0' : 'h-[190px]'
      } w-full overflow-y-auto px-1 py-2 space-y-3`}
      role="log"
      aria-live="polite"
    >
      {messages.map((msg) =>
        msg.isUser ? (
          <div key={msg.id} className="flex justify-end px-1">
            <div className="max-w-[290px] sm:max-w-[440px] bg-teal-400/15 border border-teal-400/35 text-slate-100 text-[13px] leading-relaxed px-3.5 py-2.5 rounded-tl-2xl rounded-tr-[4px] rounded-bl-2xl rounded-br-2xl">
              {msg.text}
            </div>
          </div>
        ) : (
          <div key={msg.id} className="flex items-start justify-start gap-2.5 px-1">
            <div className="max-w-[290px] sm:max-w-[440px] bg-[#070D14]/80 border border-white/10 text-slate-100 text-[13px] leading-relaxed px-3.5 py-2.5 rounded-tl-[4px] rounded-tr-2xl rounded-bl-2xl rounded-br-2xl space-y-2">
              <p className="m-0">{msg.text}</p>
              {msg.actionUrl && (
                <a
                  href={msg.actionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-300 hover:text-cyan-200 underline underline-offset-2 transition-colors"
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
