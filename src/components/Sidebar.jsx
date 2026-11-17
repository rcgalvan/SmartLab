export default function Sidebar({ items = [], active, onNav }) {
  if (!items || !items.length) return null;
  return (
    <aside className="sidebar">
      {items.map((group, gIdx) => (
        <div key={group.label || `main-${gIdx}`}>
          {group.label && <div className="sb-title">{group.label}</div>}
          <ul className="sb-nav">
            {(group.items || []).map((item) => (
              <li key={item.key}>
                <span
                  className={"sb-item" + (active === item.key ? " active" : "")}
                  onClick={() => onNav && onNav(item.key)}
                >
                  <span className="sb-icon">{item.icon}</span> {item.label}
                  {item.count > 0 && <span className="sb-count">{item.count}</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </aside>
  );
}
