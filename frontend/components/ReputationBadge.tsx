'use client';

interface ReputationBadgeProps {
  reputation: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export default function ReputationBadge({ reputation, size = 'md', showLabel = true }: ReputationBadgeProps) {
  const getBadgeInfo = (rep: number) => {
    if (rep >= 1000) return { name: 'Gold', color: 'text-[#f59e0b]', bg: 'bg-[rgba(245,158,11,0.1)]', border: 'border-[rgba(245,158,11,0.3)]' };
    if (rep >= 500) return { name: 'Silver', color: 'text-[#7aa3c8]', bg: 'bg-[rgba(122,163,200,0.1)]', border: 'border-[rgba(122,163,200,0.3)]' };
    if (rep >= 100) return { name: 'Bronze', color: 'text-[#cd7f32]', bg: 'bg-[rgba(205,127,50,0.1)]', border: 'border-[rgba(205,127,50,0.3)]' };
    return { name: 'Newbie', color: 'text-[#7aa3c8]', bg: 'bg-[rgba(122,163,200,0.05)]', border: 'border-[rgba(122,163,200,0.2)]' };
  };

  const badge = getBadgeInfo(reputation);

  const sizes = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-sm px-2.5 py-1',
    lg: 'text-base px-3 py-1.5',
  };

  return (
    <div className="flex items-center gap-2">
      <div className={`${sizes[size]} rounded font-mono font-bold ${badge.color} ${badge.bg} border ${badge.border} flex items-center gap-1.5`}>
        <span className={`w-1.5 h-1.5 rounded-full ${badge.color === 'text-[#f59e0b]' ? 'bg-[#f59e0b]' : badge.color === 'text-[#cd7f32]' ? 'bg-[#cd7f32]' : 'bg-[#7aa3c8]'}`} />
        <span>{reputation.toLocaleString()}</span>
        {showLabel && size !== 'sm' && <span className="text-[0.7em] opacity-70">{badge.name}</span>}
      </div>
    </div>
  );
}
