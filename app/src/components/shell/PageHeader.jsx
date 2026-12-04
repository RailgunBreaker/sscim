import Icon from '../../ui/Icon.jsx';

/* The top of every view: what it is, one line on what it shows, and the
   controls that act on the whole view. */
export default function PageHeader({ title, subtitle, icon, actions }) {
  return (
    <div className="page-head">
      <div className="page-title">
        {icon && <span className="page-ico" aria-hidden="true"><Icon name={icon} size={18} /></span>}
        <div style={{ minWidth: 0 }}>
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}
