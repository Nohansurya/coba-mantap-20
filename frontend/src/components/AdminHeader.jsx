import { IconRefresh } from "./AdminIcons";

export default function AdminHeader({
  title,
  subtitle,
  icon = null,
  onRefresh,
  isSyncing = false,
  actions = null,
  tabs = null,
  activeTab = null,
  onTabChange = null,
}) {
  return (
    <div className="space-y-4 pb-2">
      {/* 1. Page Title & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-1">
        <div>
          <div className="flex items-center gap-3">
            {icon && (
              <div className="h-10 w-10 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 shadow-xs">
                {icon}
              </div>
            )}
            <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B] dark:text-[#F1F5F9] tracking-tight">
              {title}
            </h1>
          </div>
          {subtitle && (
            <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl font-normal leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center flex-wrap gap-2.5 self-start sm:self-auto">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isSyncing}
              title="Segarkan data terbaru dari server"
              className="inline-flex items-center gap-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition disabled:opacity-50 shadow-xs"
            >
              <IconRefresh
                className={`w-3.5 h-3.5 ${
                  isSyncing ? "animate-spin text-blue-500" : "text-slate-400 dark:text-slate-400"
                }`}
              />
              <span className="hidden sm:inline">
                {isSyncing ? "Menyinkron..." : "Refresh"}
              </span>
            </button>
          )}
          {actions}
        </div>
      </div>

      {/* 2. Sub-tabs Navigation (Pill Switcher) */}
      {tabs && tabs.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200/80 dark:border-white/10 max-w-fit">
          {tabs.map((tab) => {
            const isTabActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange && onTabChange(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all duration-200 ${
                  isTabActive
                    ? "bg-blue-600 text-white shadow-md shadow-blue-500/25"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-slate-700/60"
                }`}
              >
                {tab.icon && (
                  <span className="shrink-0 flex items-center">{tab.icon}</span>
                )}
                <span>{tab.label}</span>
                {tab.badge !== undefined && tab.badge !== null && (
                  <span
                    className={`ml-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      isTabActive
                        ? "bg-white/25 text-white"
                        : "bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 shadow-2xs"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
