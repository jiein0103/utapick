import { History, ListMusic, Mic, Settings, Shuffle } from 'lucide-react';
import type { TabId } from '../types';

interface BottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
}

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  const items: Array<{
    id: TabId;
    label: string;
    icon: typeof Shuffle;
  }> = [
    { id: 'picker', label: '抽選', icon: Shuffle },
    { id: 'songs', label: '曲一覧', icon: ListMusic },
    { id: 'history', label: '履歴', icon: History },
    { id: 'records', label: '記録', icon: Mic },
    { id: 'settings', label: '設定', icon: Settings },
  ];

  return (
    <nav
      aria-label="メインナビゲーション"
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#2E2E2E] bg-[#181818] safe-bottom print:hidden"
    >
      <div className="mx-auto grid max-w-[540px] grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-white/40 ${
                isActive
                  ? 'text-white'
                  : 'text-[#A7A7A7] hover:text-white active:text-white'
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={isActive ? 2.25 : 1.75} />
              <span>{item.label}</span>
              {isActive && (
                <span className="absolute bottom-0 left-3.5 right-3.5 h-[2px] rounded-full bg-[#1DB954]" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
