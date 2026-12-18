import { useEffect, useRef } from 'react';
import { MdIcon } from './MdIcon.jsx';

export function MdDialog({
  open,
  title,
  subtitle,
  icon,
  headerExtra,
  onClose,
  children,
  actions,
  size = 'md',
}) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onCloseRef.current?.();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="md-dialog-scrim"
      role="dialog"
      aria-modal="true"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose?.();
        }
      }}
    >
      <div className={`md-dialog md-dialog-${size}`}>
        <div className="md-dialog-header">
          <div className="md-dialog-title-group">
            {icon && <span className="md-dialog-icon">{icon}</span>}
            <div>
              <div className="md-dialog-title-row">
                <h3 className="md-dialog-title">{title}</h3>
                {headerExtra}
              </div>
              {subtitle && <p className="md-dialog-subtitle">{subtitle}</p>}
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              className="md-icon-btn"
              onClick={onClose}
              aria-label="Đóng hộp thoại"
            >
              <MdIcon name="close" size={20} />
            </button>
          )}
        </div>

        <div className="md-dialog-body">{children}</div>

        {actions && <div className="md-dialog-actions">{actions}</div>}
      </div>
    </div>
  );
}
