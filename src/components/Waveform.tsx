import React from 'react';
import { motion } from 'framer-motion';

interface WaveformProps {
  bars: number[];
  isListening: boolean;
  isNoisy?: boolean;
}

export const Waveform: React.FC<WaveformProps> = ({
  bars,
  isListening,
  isNoisy = false,
}) => {
  const displayBars =
    bars.length > 0 ? bars : Array.from({ length: 20 }, () => 12);

  return (
    <div
      className="flex h-16 w-full items-center justify-center gap-1.5 rounded-2xl bg-slate-900/5 px-4 py-2"
      aria-label="Live audio waveform"
    >
      {displayBars.map((height, idx) => {
        const clamped = isListening ? Math.max(12, Math.min(100, height)) : 12;
        return (
          <motion.div
            key={idx}
            animate={{
              height: `${clamped}%`,
              opacity: isListening ? 1 : 0.35,
            }}
            transition={{ duration: 0.12, ease: 'easeOut' }}
            className={`w-2 rounded-full ${
              isNoisy
                ? 'bg-amber-500'
                : isListening
                ? 'bg-brand-500'
                : 'bg-slate-400'
            }`}
          />
        );
      })}
    </div>
  );
};
