import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Clock, Video, ArrowRight, Award } from 'lucide-react';
import { eventsAPI } from '../services/api';
import AnimatedSection from './AnimatedSection';
import { PartnerLogos, SmartLink } from './events/EventBits';
import { formatEventDate, formatEventTimes, isRegistrationOpen } from '../utils/eventTime';

// Homepage card for the event marked "Feature on homepage" in the admin panel.
// Renders nothing when no event is featured (or the request fails).
const FeaturedEvent = () => {
  const [event, setEvent] = useState(null);

  useEffect(() => {
    let active = true;
    eventsAPI.getFeatured()
      .then((res) => { if (active) setEvent(res.data); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  if (!event) return null;

  const times = formatEventTimes(event);
  const open = isRegistrationOpen(event);
  const eventUrl = `/events/${event.slug}`;

  return (
    <section className="py-12 md:py-16 bg-white" aria-labelledby="featured-event-title">
      <div className="container-custom">
        <AnimatedSection animation="fade-up">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-dark via-primary to-primary-light text-white shadow-xl">
            <div className="absolute -top-20 -right-20 w-80 h-80 bg-secondary/30 rounded-full blur-3xl" />
            <div className="relative grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-8 p-6 sm:p-8 md:p-12 items-center">
              <div className="min-w-0 break-words">
                <div className="flex flex-wrap items-center gap-3 mb-5">
                  <span className="inline-flex items-center gap-2 bg-white/15 border border-white/25 px-3 py-1.5 rounded-full text-xs md:text-sm font-semibold uppercase tracking-wide">
                    <Video size={14} /> {open ? 'Upcoming free online event' : 'Event'}
                  </span>
                </div>
                <h2 id="featured-event-title" className="text-2xl sm:text-3xl md:text-4xl font-bold leading-tight">
                  {event.title}
                </h2>
                {event.summary && <p className="mt-4 text-white/85 md:text-lg max-w-2xl">{event.summary}</p>}

                <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm md:text-base">
                  <span className="inline-flex items-center gap-2"><CalendarDays size={18} className="text-secondary-light" />{formatEventDate(event)}</span>
                  {times.length > 0 && (
                    <span className="inline-flex items-center gap-2">
                      <Clock size={18} className="text-secondary-light" />
                      {times.map((t) => `${t.start} ${t.short}`).join(' · ')}
                    </span>
                  )}
                </div>

                {event.highlight && (
                  <p className="mt-5 inline-flex items-start gap-2 bg-white/10 rounded-xl px-4 py-3 text-sm md:text-base font-medium">
                    <Award size={18} className="text-secondary-light flex-shrink-0 mt-0.5" /> {event.highlight}
                  </p>
                )}

                <div className="mt-7 flex flex-wrap gap-3">
                  {open ? (
                    <Link to={`${eventUrl}#register`} className="inline-flex items-center gap-2 bg-white text-primary hover:bg-gray-100 px-6 py-3 rounded-full font-semibold transition-colors">
                      {event.registerButtonText || 'Register for Free'} <ArrowRight size={18} />
                    </Link>
                  ) : (
                    <SmartLink to={event.closedButtonLink} className="inline-flex items-center gap-2 bg-white text-primary hover:bg-gray-100 px-6 py-3 rounded-full font-semibold transition-colors">
                      {event.closedButtonText || 'Enquire About Our Programs'} <ArrowRight size={18} />
                    </SmartLink>
                  )}
                  <Link to={eventUrl} className="inline-flex items-center gap-2 border border-white/40 hover:bg-white/10 px-6 py-3 rounded-full font-semibold transition-colors">
                    Event details
                  </Link>
                </div>
              </div>

              <div className="hidden lg:block">
                {event.poster?.url ? (
                  <Link to={eventUrl}>
                    <img src={event.poster.url} alt={event.poster.alt || `${event.title} poster`} className="w-full rounded-2xl shadow-2xl rotate-1 hover:rotate-0 transition-transform" />
                  </Link>
                ) : (
                  <div className="rounded-2xl bg-white/10 border border-white/20 p-6 backdrop-blur-sm">
                    <p className="text-xs uppercase tracking-widest text-white/70 mb-4">Presented by</p>
                    <PartnerLogos partners={event.partners} variant="light" size="sm" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </AnimatedSection>
      </div>
    </section>
  );
};

export default FeaturedEvent;
