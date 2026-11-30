import React from 'react';
import { motion } from 'framer-motion';
import { PhoneCall, AlertTriangle, Volume2, X } from 'lucide-react';

interface EmergencyCardProps {
  onSpeakEmergency: () => void;
  onDismiss: () => void;
}

export const EmergencyCard: React.FC<EmergencyCardProps> = ({
  onSpeakEmergency,
  onDismiss,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: -12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -12 }}
      role="alert"
      className="rounded-3xl border-4 border-red-600 bg-red-50 p-5 shadow-lg"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-600 text-white">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-red-900">
              Emergency Support — India 112
            </h2>
            <p className="text-sm font-medium text-red-800">
              Sudden slurred speech or emergency keywords detected.
            </p>
          </div>
        </div>
        <button
          onClick={onDismiss}
          aria-label="Dismiss emergency card"
          className="rounded-xl p-2 text-red-700 hover:bg-red-100"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <a
          href="tel:112"
          className="flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-2xl bg-red-600 px-5 py-3 text-lg font-bold text-white shadow hover:bg-red-700"
        >
          <PhoneCall className="h-6 w-6" />
          Call 112 Helpline Now
        </a>
        <button
          onClick={onSpeakEmergency}
          className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border-2 border-red-600 bg-white px-5 py-3 text-base font-bold text-red-800 hover:bg-red-100"
        >
          <Volume2 className="h-5 w-5" />
          Speak Alert Aloud
        </button>
      </div>

      <p className="mt-3 text-xs font-semibold text-red-800">
        Important: SwaraSetu is an assistive communication tool and does not diagnose medical conditions.
      </p>
    </motion.div>
  );
};
