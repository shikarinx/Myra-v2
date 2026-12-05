import React from 'react';
import { Phone, PhoneOff } from 'lucide-react';

interface IncomingCallBannerProps {
  callerName: string;
  onAccept: () => void;
  onReject: () => void;
}

export const IncomingCallBanner: React.FC<IncomingCallBannerProps> = ({
  callerName,
  onAccept,
  onReject,
}) => {
  return (
    <div
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,420px)] bg-[#0D151E]/95 backdrop-blur-md border border-teal-400/40 rounded-2xl p-4 shadow-[0_12px_40px_rgba(0,0,0,0.55)]"
      role="alertdialog"
      aria-label="Incoming call announcement"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-mono tracking-[0.15em] text-teal-300 uppercase">
            Incoming Call
          </p>
          <p className="text-base font-semibold text-slate-100 truncate mt-0.5">
            {callerName}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Say &ldquo;uthao&rdquo; / &ldquo;accept&rdquo; or &ldquo;reject&rdquo; / &ldquo;nahi&rdquo;
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onReject}
            className="w-11 h-11 rounded-full bg-rose-500/15 border border-rose-400/50 text-rose-300 hover:bg-rose-500 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Reject call"
          >
            <PhoneOff className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onAccept}
            className="w-11 h-11 rounded-full bg-teal-400/20 border border-teal-300 text-teal-200 hover:bg-teal-400 hover:text-slate-950 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Accept call"
          >
            <Phone className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
