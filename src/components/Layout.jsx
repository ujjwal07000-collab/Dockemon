import { motion } from 'motion/react';
import { FileText, LayoutDashboard, History, Settings, LogOut, User as UserIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

export default function Layout({ children, activeTab, onTabChange, user, onLogout }) {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'documents', label: 'Documents', icon: FileText },
    { id: 'history', label: 'History', icon: History },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="flex min-h-screen bg-[linear-gradient(180deg,#e8e4de_0%,#ddd8d0_48%,#d2ccc4_100%)]">
      {/* Sidebar */}
      <aside className="flex w-64 flex-col border-r border-[#2d2d2d]/12 bg-[#faf8f5] shadow-[10px_0_40px_rgba(45,45,45,0.05)]">
        <div className="p-6">
          <div className="flex items-center gap-2 text-2xl font-bold text-[#2d2d2d]">
            <FileText className="h-8 w-8" />
            <span>DocTrack</span>
          </div>
          <p className="mt-2 text-xs uppercase tracking-[0.24em] text-[#5a5a5a]">Project Submission Portal</p>
        </div>

        <nav className="flex-1 px-4 space-y-2">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl px-4 py-3 transition-colors",
                activeTab === item.id
                  ? "bg-[#2d2d2d] text-[#f5f2ed] font-medium shadow-[0_12px_24px_rgba(45,45,45,0.18)]"
                  : "text-slate-700 hover:bg-[#f5f2ed]"
              )}
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="border-t border-[#2d2d2d]/10 p-4">
          {user ? (
            <div className="flex items-center gap-3 rounded-2xl border border-[#5a5a5a]/10 bg-[#f5f2ed] px-3 py-3">
              <Avatar>
                <AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`} />
                <AvatarFallback>{user.username[0]}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="truncate text-sm font-medium text-[#2d2d2d]">{user.username}</p>
                <p className="truncate text-xs capitalize text-[#5a5a5a]">{user.role}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={onLogout} className="text-slate-500 hover:bg-white hover:text-red-500">
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <Button variant="outline" className="w-full" onClick={() => onTabChange('login')}>
              <UserIcon className="mr-2 h-4 w-4" />
              Sign In
            </Button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-16 items-center justify-between border-b border-[#2d2d2d]/10 bg-[#faf8f5]/80 backdrop-blur px-8">
          <h1 className="text-xl font-semibold capitalize text-[#2d2d2d]">
            {activeTab.replace('-', ' ')}
          </h1>
          <div className="flex items-center gap-4">
            {/* Header actions could go here */}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 md:p-8">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="rounded-[2rem] border border-[#2d2d2d]/10 bg-[#f7f4ef] p-6 shadow-[0_20px_60px_rgba(45,45,45,0.08)] md:p-8"
          >
            {children}
          </motion.div>
        </div>
      </main>
    </div>
  );
}