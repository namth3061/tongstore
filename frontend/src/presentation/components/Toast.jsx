import { CheckCircle2 } from 'lucide-react';

export default function Toast({ show, message }) {
  return (
    <div
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-3 bg-gray-900 text-white px-6 py-4 rounded-full shadow-2xl transition-all duration-300 transform ${
        show ? 'translate-y-0 opacity-100' : 'translate-y-12 opacity-0 pointer-events-none'
      }`}
    >
      <CheckCircle2 size={20} className="text-emerald-400" />
      <span className="font-medium">{message}</span>
    </div>
  );
}
