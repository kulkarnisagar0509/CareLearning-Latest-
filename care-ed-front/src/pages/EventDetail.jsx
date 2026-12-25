import { useCallback, useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import {
  CalendarDays, Clock, MapPin, Mail, Phone, CheckCircle2, Award, ArrowRight, Video, Eye
} from 'lucide-react';
import { eventsAPI } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorState from '../components/ErrorState';
import AnimatedSection from '../components/AnimatedSection';
import EventRegistrationForm from '../components/events/EventRegistrationForm';
import { AddToCalendar, PartnerLogos, RichParagraphs, SmartLink } from '../components/events/EventBits';
import { formatEventDate, formatEventTimes, hasEventEnded, isRegistrationOpen } from '../utils/eventTime';

const scrollToForm = () =>
  document.getElementById('register')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

const EventDetail = () => {
  const { slug } = useParams();
  const location = useLocation();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await eventsAPI.getBySlug(slug);
      setEvent(res.data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => { load(); }, [load]);

  // Homepage "Register" links to #register; scroll once the content exists
  useEffect(() => {
    if (event && location.hash === '#register') setTimeout(scrollToForm, 150);
  }, [event, location.hash]);

  useEffect(() => {
    if (!event) return undefined;
    const previous = document.title;
    document.title = `${event.title} | Care-Ed Learning Centre`;
    return () => { document.title = previous; };
  }, [event]);

  if (loading) return <LoadingSpinner label="Loading event..." />;
  if (error) return <ErrorState message={error.message} onRetry={load} />;
  if (!event) return null;

  const times = formatEventTimes(event);
  const ended = hasEventEnded(event);
  const open = isRegistrationOpen(event);
  const isDraft = event.status !== 'published';

  const primaryCta = open ? (
    <button
      type="button"
      onClick={scrollToForm}
      className="inline-flex items-center gap-2 bg-white text-primary hover:bg-gray-100 px-7 py-3.5 rounded-full font-semibold transition-colors shadow-lg"
    >
      {event.registerButtonText || 'Register for Free'}
      <ArrowRight size={18} />
    </button>
  ) : (
    <SmartLink
      to={event.closedButtonLink}
      className="inline-flex items-center gap-2 bg-white text-primary hover:bg-gray-100 px-7 py-3.5 rounded-full font-semibold transition-colors shadow-lg"
    >
      {event.closedButtonText || 'Enquire About Our Programs'}
      <ArrowRight size={18} />
    </SmartLink>
  );

  return (
    <div className="bg-accent">
      {isDraft && (
        <div className="bg-amber-100 text-amber-900 text-sm py-2.5">
          <div className="container-custom flex items-center gap-2">
            <Eye size={16} /> Draft preview — only logged-in admins can see this page. Registration is disabled until it is published.
          </div>
        </div>
      )}

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary-dark via-primary to-primary-light text-white">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-secondary/30 rounded-full blur-3xl" />
        <div className="absolute -bottom-32 -left-16 w-96 h-96 bg-black/20 rounded-full blur-3xl" />
        {/* Vertical padding lives on this wrapper: .container-custom resets padding-top/bottom */}
        <div className="relative pt-12 pb-16 md:pt-16 md:pb-20">
        <div className="container-custom break-words">
          <AnimatedSection animation="fade-up">
            <PartnerLogos partners={event.partners} variant="light" />
            <span className="inline-flex items-center gap-2 mt-8 bg-white/15 border border-white/25 px-3.5 py-1.5 rounded-full text-xs md:text-sm font-medium backdrop-blur-sm">
              <Video size={14} />
              {ended ? 'Past event' : 'Free online information session'}
            </span>
            <h1 className="mt-4 text-3xl sm:text-4xl md:text-5xl font-bold leading-tight max-w-4xl">
              {event.title}
            </h1>
            {event.summary && (
              <p className="mt-5 text-base md:text-lg text-white/85 max-w-3xl leading-relaxed">{event.summary}</p>
            )}
            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3 text-sm md:text-base">
              <span className="inline-flex items-center gap-2"><CalendarDays size={18} className="text-secondary-light" />{formatEventDate(event)}</span>
              {times[0] && (
                <span className="inline-flex items-center gap-2"><Clock size={18} className="text-secondary-light" />{times[0].time} ({times[0].label})</span>
              )}
              <span className="inline-flex items-center gap-2"><MapPin size={18} className="text-secondary-light" />{event.locationLabel}</span>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {primaryCta}
              {!ended && <AddToCalendar event={event} variant="light" />}
            </div>
          </AnimatedSection>
        </div>
        </div>
      </section>

      {/* Body */}
      <section className="py-12 md:py-16">
        <div className="container-custom grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-8 lg:gap-12 items-start">
          <div className="space-y-8 min-w-0 break-words">
            <AnimatedSection animation="fade-up">
              <div className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-gray-100 space-y-4 text-gray-700 leading-relaxed md:text-lg">
                <RichParagraphs text={event.description} />
                {event.audience && (
                  <p className="pl-4 border-l-4 border-secondary text-gray-800 font-medium">{event.audience}</p>
                )}
              </div>
            </AnimatedSection>

            {event.highlight && (
              <AnimatedSection animation="fade-up">
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-secondary-dark to-secondary text-white p-6 md:p-8 flex items-start gap-4 md:gap-5">
                  <div className="w-12 h-12 md:w-14 md:h-14 rounded-xl bg-white/15 flex items-center justify-center flex-shrink-0">
                    <Award size={28} />
                  </div>
                  <p className="min-w-0 [overflow-wrap:anywhere] text-lg md:text-2xl font-bold leading-snug">{event.highlight}</p>
                </div>
              </AnimatedSection>
            )}

            {event.topics?.length > 0 && (
              <AnimatedSection animation="fade-up">
                <div className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-gray-100">
                  <h2 className="text-2xl font-bold text-primary mb-5">{event.topicsHeading || 'Topics'}</h2>
                  <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {event.topics.map((topic, i) => (
                      <li key={i} className="min-w-0 flex items-start gap-3 p-3.5 rounded-xl bg-accent">
                        <CheckCircle2 size={20} className="text-secondary flex-shrink-0 mt-0.5" />
                        <span className="min-w-0 [overflow-wrap:anywhere] text-gray-700">{topic}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </AnimatedSection>
            )}

            {/* Registration */}
            <AnimatedSection animation="fade-up">
              <div id="register" className="scroll-mt-28 bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-gray-100">
                {open ? (
                  <>
                    <h2 className="text-2xl font-bold text-primary">Register for this free session</h2>
                    <p className="text-gray-600 mt-2 mb-6">
                      After registering, you’ll receive a confirmation email with the date, time and Microsoft Teams joining link, plus a reminder before the session.
                    </p>
                    <EventRegistrationForm event={event} />
                  </>
                ) : (
                  <div className="text-center py-6">
                    <h2 className="text-2xl font-bold text-primary">
                      {isDraft ? 'Registration opens when this event is published' : 'Registration for this session is closed'}
                    </h2>
                    <p className="text-gray-600 mt-3 max-w-xl mx-auto">
                      {ended
                        ? 'Thank you to everyone who joined us. Interested in our healthcare, construction or French programs? Our team is happy to help.'
                        : 'Interested in our healthcare, construction or French programs? Our team is happy to help.'}
                    </p>
                    <SmartLink
                      to={event.closedButtonLink}
                      className="mt-6 inline-flex items-center gap-2 bg-primary hover:bg-primary-dark text-white px-7 py-3.5 rounded-full font-semibold transition-colors"
                    >
                      {event.closedButtonText || 'Enquire About Our Programs'}
                      <ArrowRight size={18} />
                    </SmartLink>
                  </div>
                )}
              </div>
            </AnimatedSection>
          </div>

          {/* Sidebar */}
          <aside className="space-y-6 lg:sticky lg:top-28 min-w-0 break-words">
            {event.poster?.url ? (
              <img
                src={event.poster.url}
                alt={event.poster.alt || `${event.title} poster`}
                className="w-full rounded-2xl shadow-md border border-gray-100"
              />
            ) : (
              <div className="aspect-[4/5] rounded-2xl bg-gradient-to-br from-primary via-primary-dark to-secondary-dark text-white p-7 flex flex-col justify-between shadow-md">
                <PartnerLogos partners={event.partners} variant="light" size="sm" />
                <div>
                  <p className="text-xs uppercase tracking-widest text-white/70 mb-3">Free online session</p>
                  <p className="text-2xl font-bold leading-tight">{event.title}</p>
                  <p className="mt-4 text-white/85 text-sm">{formatEventDate(event)}</p>
                </div>
              </div>
            )}

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <h3 className="font-bold text-primary text-lg flex items-center gap-2">
                <CalendarDays size={20} /> {formatEventDate(event)}
              </h3>
              <dl className="mt-4 divide-y divide-gray-100 text-sm">
                {times.map((t) => (
                  <div key={t.timeZone} className="flex justify-between gap-4 py-2.5">
                    <dt className="text-gray-600">{t.label}</dt>
                    <dd className="font-semibold text-gray-900 text-right whitespace-nowrap">{t.time}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-sm text-gray-600 flex items-center gap-2">
                <MapPin size={16} className="text-secondary" /> {event.locationLabel}
              </p>
              {!ended && (
                <div className="mt-5">
                  <AddToCalendar event={event} align="right" />
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <h3 className="font-bold text-primary text-lg mb-4">Questions?</h3>
              <div className="space-y-3 text-sm">
                {event.contactEmail && (
                  <a href={`mailto:${event.contactEmail}`} className="flex items-center gap-3 text-gray-700 hover:text-primary">
                    <span className="w-9 h-9 rounded-lg bg-primary-muted text-primary flex items-center justify-center"><Mail size={16} /></span>
                    {event.contactEmail}
                  </a>
                )}
                {event.contactPhone && (
                  <a href={`tel:${event.contactPhone.replace(/[^0-9+]/g, '')}`} className="flex items-center gap-3 text-gray-700 hover:text-primary">
                    <span className="w-9 h-9 rounded-lg bg-primary-muted text-primary flex items-center justify-center"><Phone size={16} /></span>
                    {event.contactPhone}
                  </a>
                )}
              </div>
            </div>
          </aside>
        </div>
      </section>

      {(event.footerNote || event.disclaimer) && (
        <section className="pb-12 md:pb-16">
          <div className="container-custom">
            <div className="border-t border-gray-200 pt-6 text-sm text-gray-600 space-y-2 max-w-4xl break-words">
              {event.footerNote && <p>{event.footerNote}</p>}
              {event.disclaimer && <p className="italic text-gray-500">{event.disclaimer}</p>}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default EventDetail;
