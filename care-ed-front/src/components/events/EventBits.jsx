import { useEffect, useRef, useState } from 'react';
import { CalendarPlus, ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { eventsAPI } from '../../services/api';
import { googleCalendarUrl, outlookCalendarUrl } from '../../utils/eventTime';
import careEdLogo from '../../assets/images/logo.png';

// Renders plain text with blank-line paragraphs and **bold** segments
export const RichParagraphs = ({ text, className = '' }) => {
  if (!text) return null;
  return text.split(/\n\s*\n/).map((para, i) => (
    <p key={i} className={className}>
      {para.split(/(\*\*[^*]+\*\*)/g).map((seg, j) =>
        seg.startsWith('**') && seg.endsWith('**')
          ? <strong key={j} className="font-semibold text-primary">{seg.slice(2, -2)}</strong>
          : <span key={j}>{seg}</span>
      )}
    </p>
  ));
};

// Partner logos; falls back to the site logo for Care-Ed and a wordmark otherwise
export const PartnerLogos = ({ partners = [], variant = 'light', size = 'md' }) => {
  if (!partners.length) return null;
  const h = size === 'sm' ? 'h-8 md:h-9' : 'h-10 md:h-12';
  const text = variant === 'light' ? 'text-white border-white/40' : 'text-primary border-primary/30';

  return (
    <div className="flex flex-wrap items-center gap-3 md:gap-4">
      {partners.map((p, i) => {
        const url = p.logo?.url || (/care-?ed/i.test(p.name) ? careEdLogo : '');
        return (
          <div key={i} className="flex items-center gap-3 md:gap-4">
            {i > 0 && <span className={`text-lg font-light ${variant === 'light' ? 'text-white/60' : 'text-gray-400'}`}>×</span>}
            {url ? (
              <span className={`inline-flex items-center rounded-lg ${variant === 'light' ? 'bg-white px-3 py-1.5' : ''}`}>
                <img src={url} alt={p.logo?.alt || p.name} className={`${h} w-auto object-contain`} />
              </span>
            ) : (
              <span className={`inline-flex items-center ${h} px-3 border rounded-lg font-bold tracking-wide text-sm md:text-base ${text}`}>
                {p.name}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
};

export const AddToCalendar = ({ event, variant = 'outline', align = 'left' }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  const btn = variant === 'light'
    ? 'bg-white/10 hover:bg-white/20 text-white border border-white/30 backdrop-blur-sm'
    : 'bg-white hover:bg-gray-50 text-primary border border-primary/30';

  const items = [
    { label: 'Google Calendar', href: googleCalendarUrl(event), external: true },
    { label: 'Outlook.com / Microsoft 365', href: outlookCalendarUrl(event), external: true },
    { label: 'Apple Calendar / Outlook desktop (.ics)', href: eventsAPI.calendarUrl(event.slug) }
  ];

  return (
    <div className="relative inline-block" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className={`inline-flex items-center gap-2 px-5 py-3 rounded-full font-semibold text-sm md:text-base transition-colors ${btn}`}
      >
        <CalendarPlus size={18} />
        Add to Calendar
        <ChevronDown size={16} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div
          role="menu"
          className={`absolute z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] bg-white rounded-xl shadow-xl border border-gray-100 py-2 ${align === 'right' ? 'right-0' : 'left-0'}`}
        >
          {items.map((item) => (
            <a
              key={item.label}
              role="menuitem"
              href={item.href}
              {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              onClick={() => setOpen(false)}
              className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-primary-muted hover:text-primary"
            >
              {item.label}
            </a>
          ))}
        </div>
      )}
    </div>
  );
};

// Internal paths use the router, full URLs open in a new tab
export const SmartLink = ({ to, className, children }) =>
  /^https?:\/\//i.test(to || '')
    ? <a href={to} className={className} target="_blank" rel="noopener noreferrer">{children}</a>
    : <Link to={to || '/contact'} className={className}>{children}</Link>;
