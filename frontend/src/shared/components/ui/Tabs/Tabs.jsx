import PropTypes from 'prop-types';

export function Tabs({ tabs, activeTab, onChange }) {
  return (
    <div
      role="tablist"
      className="flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-800 pb-px"
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`px-3.5 py-2 text-sm font-medium whitespace-nowrap rounded-t-lg border-b-2 transition-colors ${
              isActive
                ? 'border-itsi-700 text-itsi-800 dark:border-itsi-400 dark:text-itsi-300 bg-itsi-50/60 dark:bg-itsi-900/30'
                : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

Tabs.propTypes = {
  tabs: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired,
    }),
  ).isRequired,
  activeTab: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
};
