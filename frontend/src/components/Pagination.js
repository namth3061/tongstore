import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;
  const pages = [];
  let start = Math.max(1, page - 2);
  let end   = Math.min(totalPages, start + 4);
  if (end - start < 4) start = Math.max(1, end - 4);
  for (let i = start; i <= end; i++) pages.push(i);

  return (
    <div className="flex items-center justify-center gap-1 mt-10">
      <button onClick={()=>onChange(page-1)} disabled={page===1}
        className="w-9 h-9 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-[#00ab56] hover:text-white hover:border-[#00ab56] disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-gray-500 transition-colors">
        <ChevronLeft size={16}/>
      </button>
      {pages.map((p)=>(
        <button key={p} onClick={()=>onChange(p)}
          className={`w-9 h-9 flex items-center justify-center rounded-lg border text-sm font-medium transition-colors ${
            p===page?'bg-[#00ab56] text-white border-[#00ab56]':'border-gray-200 text-gray-600 hover:bg-[#00ab56] hover:text-white hover:border-[#00ab56]'
          }`}>{p}</button>
      ))}
      <button onClick={()=>onChange(page+1)} disabled={page===totalPages}
        className="w-9 h-9 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-[#00ab56] hover:text-white hover:border-[#00ab56] disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-gray-500 transition-colors">
        <ChevronRight size={16}/>
      </button>
    </div>
  );
}
