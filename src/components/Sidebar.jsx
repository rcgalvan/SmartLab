import AppIcon from "./common/AppIcon";

/**
 * Sidebar Component with consistent Lucide React outline-style icons.
 * Sidebar background: #F5F3ED
 * Active item: #2D5F9F background with pure white text and icon.
 */
export default function Sidebar({ items = [], active, onNav }) {
  if (!items || !items.length) return null;
  return (
    <aside className="sidebar">
      {items.map((group, gIdx) => (
        <div key={group.label || `main-${gIdx}`}>
          {group.label && <div className="sb-title">{group.label}</div>}
          <ul className="sb-nav">
            {(group.items || []).map((item) => {
              const isActive = active === item.key;
              return (
                <li key={item.key}>
                  <span
                    className={"sb-item" + (isActive ? " active" : "")}
                    onClick={() => onNav && onNav(item.key)}
                  >
                    <span className="sb-icon">
                      <AppIcon name={item.icon || item.key} size={18} strokeWidth={1.85} />
                    </span>{" "}
                    {item.label}
                    {item.count > 0 && <span className="sb-count">{item.count}</span>}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </aside>
  );
}
