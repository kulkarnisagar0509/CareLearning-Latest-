import { useState } from "react";
import { Phone, Mail, MapPin, Clock, Send, CheckCircle, Loader2 } from "lucide-react";
import contact from "../assets/images/contact.jpeg";
import AnimatedSection from "../components/AnimatedSection";
import LoadingSpinner from "../components/LoadingSpinner";
import ErrorState from "../components/ErrorState";
import useContactData from "../hooks/useContactData";
import useGlobalData from "../hooks/useGlobalData";
import { contactAPI } from "../services/api";
import { getGmailLink } from "../utils/email";

function Contact() {
  const [formData, setFormData] = useState({
    firstName: "",
    phone: "",
    email: "",
    message: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const {
    heroSection,
    hoursSection,
    quickContactSection,
    ctaSection,
    loading,
    error: pageError,
    fromApi,
    refetch
  } = useContactData();

  // Global contact settings drive the Address/Phone/Toll-Free/Email and
  // Call/Email/Visit cards (site-wide settings managed in Global Settings).
  const { contactSection } = useGlobalData();
  const globalContact = contactSection?.content || {};

  // Loading state — show spinner until the first successful API response.
  if (loading) {
    return <LoadingSpinner label="Loading contact page..." />;
  }

  // API error — surface it instead of rendering bundled static content.
  if (pageError) {
    return <ErrorState message={pageError.message} onRetry={refetch} />;
  }

  const fullAddress = globalContact.address?.full || "";

  // Info cards (Address, Phone, Toll-Free, Email) — built from Global Settings
  // API data only. No static fallback literals.
  const contactInfo = contactSection ? [
    {
      icon: MapPin,
      title: "Address",
      content: fullAddress,
      link: fullAddress ? `https://maps.google.com/?q=${encodeURIComponent(fullAddress)}` : "#",
    },
    {
      icon: Phone,
      title: "Phone",
      content: globalContact.phone || "",
      link: globalContact.phoneLink || "#",
    },
    {
      icon: Phone,
      title: "Toll-Free",
      content: globalContact.tollFree || "",
      link: globalContact.tollFree ? `tel:+1${globalContact.tollFree.replace(/[^0-9]/g, '')}` : "#",
    },
    {
      icon: Mail,
      title: "Email",
      content: globalContact.email || "",
      link: globalContact.email ? getGmailLink(globalContact.email) : "#",
    }
  ] : [];

  // Quick contact cards (Call Us, Email Us, Visit Us) — built from Global
  // Settings API data only. No static fallback literals.
  const quickContactItems = contactSection ? [
    {
      icon: Phone,
      title: 'Call Us',
      subtitle: 'For immediate assistance',
      value: globalContact.phone || '',
      link: globalContact.phoneLink || '#'
    },
    {
      icon: Mail,
      title: 'Email Us',
      subtitle: 'For general inquiries',
      value: globalContact.email || '',
      link: globalContact.email ? getGmailLink(globalContact.email) : '#'
    },
    {
      icon: MapPin,
      title: 'Visit Us',
      subtitle: 'At our office location',
      value: fullAddress ? 'Get Directions' : '',
      link: fullAddress ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}` : '#'
    }
  ] : [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      console.log("Submitting contact form:", formData);

      const response = await contactAPI.submit({
        name: formData.firstName,
        email: formData.email,
        phone: formData.phone,
        message: formData.message,
      });

      console.log("Contact form response:", response);

      if (response.success) {
        setSubmitted(true);
        setFormData({
          firstName: "",
          phone: "",
          email: "",
          message: "",
        });
      } else {
        setError(response.message || "Failed to submit form. Please try again.");
      }
    } catch (err) {
      console.error("Contact form error:", err);
      setError(err.message || "Failed to submit form. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  return (
    <div>
      {/* Hero Section */}
      {heroSection && (
      <section className="relative bg-gradient-to-br from-primary-dark to-primary text-white overflow-hidden lg:min-h-[50vh] lg:py-24">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-15"
          style={{ backgroundImage: heroSection?.images?.[0]?.url ? `url(${heroSection.images[0].url})` : `url(${contact})` }}
        ></div>

        <div className="container-custom relative py-10 lg:py-32">
          <div className="max-w-3xl items-center py-10 lg:py-24">
            <AnimatedSection animation="fade-up">
              <div className="inline-flex items-center gap-2 bg-white/15 text-white px-4 py-2 rounded-full mb-6">
                <Mail size={16} />
                <span className="text-sm font-medium">
                  {heroSection?.badge?.text || heroSection?.subtitle || ""}
                </span>
              </div>
            </AnimatedSection>

            <AnimatedSection animation="fade-up" delay={100}>
              <h1 className="text-4xl lg:text-6xl font-bold mb-6">
                {heroSection?.title || ""}
              </h1>
            </AnimatedSection>

            <AnimatedSection animation="fade-up" delay={200}>
              <p className="text-xl text-gray-200 leading-relaxed">
                {heroSection?.description || ""}
              </p>
            </AnimatedSection>
          </div>
        </div>
      </section>
      )}

      {/* Contact Info Cards */}
      {contactInfo.length > 0 && (
      <section className="py-16 bg-white">
        <div className="container-custom">
          <AnimatedSection animation="fade-up" stagger>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {contactInfo.map((info, index) => (
                <a
                  key={index}
                  href={info.link}
                  target={info.link.startsWith("http") ? "_blank" : undefined}
                  rel={
                    info.link.startsWith("http")
                      ? "noopener noreferrer"
                      : undefined
                  }
                  className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow text-center group border border-gray-100"
                >
                  <div className="w-14 h-14 bg-secondary/10 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-secondary transition-colors">
                    <info.icon
                      size={24}
                      className="text-secondary group-hover:text-white transition-colors"
                    />
                  </div>
                  <h3 className="font-semibold text-primary mb-1">
                    {info.title}
                  </h3>
                  <p className="text-gray-600 text-sm whitespace-pre-line">
                    {info.content}
                  </p>
                </a>
              ))}
            </div>
          </AnimatedSection>
        </div>
      </section>
      )}

      {/* Main Contact Section */}
      <section className="py-10 md:py-20 bg-gray-50">
        <div className="container-custom">
          <div className="grid lg:grid-cols-2 gap-16">
            {/* Contact Form */}
            <AnimatedSection animation="fade-right">
              <h2 className="text-3xl lg:text-4xl font-bold text-primary mb-6">
                Send Us a Message
              </h2>
              <p className="text-gray-600 mb-8">
                Fill out the form below and we'll get back to you as soon as
                possible.
              </p>

              {submitted ? (
                <div className="bg-secondary-muted rounded-2xl p-8 text-center">
                  <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mx-auto mb-6">
                    <CheckCircle size={32} className="text-white" />
                  </div>
                  <h3 className="text-2xl font-semibold text-primary mb-2">
                    Thank You!
                  </h3>
                  <p className="text-gray-600">
                    Your message has been received. We'll get back to you
                    shortly.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div>
                    <label
                      htmlFor="firstName"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      First Name
                    </label>
                    <input
                      type="text"
                      id="firstName"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-secondary focus:border-secondary transition-colors"
                      placeholder="Your first name"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="phone"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      id="phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-secondary focus:border-secondary transition-colors"
                      placeholder="Your phone number"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="email"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      Email Address
                    </label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-secondary focus:border-secondary transition-colors"
                      placeholder="your@email.com"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="message"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      How can we help?
                    </label>
                    <textarea
                      id="message"
                      name="message"
                      value={formData.message}
                      onChange={handleChange}
                      required
                      rows={5}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-secondary focus:border-secondary transition-colors resize-none"
                      placeholder="Tell us about your inquiry..."
                    />
                  </div>
                  {error && (
                    <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-600">
                      {error}
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-secondary hover:bg-secondary-dark text-white px-8 py-4 rounded-full font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {submitting ? (
                      <>
                        <Loader2 size={20} className="animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Send size={20} />
                        Send Message
                      </>
                    )}
                  </button>
                </form>
              )}
            </AnimatedSection>

            {/* Map and Additional Info */}
            <AnimatedSection animation="fade-left">
              {fullAddress && (
              <div className="bg-gray-200 rounded-2xl overflow-hidden mb-8 h-100">
                <iframe
                  src={`https://maps.google.com/maps?q=${encodeURIComponent(fullAddress)}&output=embed`}
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen=""
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="Care-ed Location"
                ></iframe>
              </div>
              )}

              {/* Hours */}
              {hoursSection && (
              <div className="bg-primary-dark rounded-2xl p-8 text-white mb-8">
                <div className="flex items-center gap-3 mb-6">
                  <Clock size={24} className="text-secondary-light" />
                  <h3 className="text-xl font-semibold">{hoursSection?.title || ""}</h3>
                </div>
                <div className="space-y-3">
                  {(hoursSection?.items || []).map((item, index) => (
                    <div key={index} className="flex justify-between">
                      <span className="text-gray-300">{item.days}</span>
                      <span className="font-medium">{item.hours}</span>
                    </div>
                  ))}
                </div>
              </div>
              )}
            </AnimatedSection>
          </div>
        </div>
      </section>

      {/* Quick Contact Section */}
      {quickContactItems.length > 0 && (
      <section className="py-10 md:py-20 bg-white">
        <div className="container-custom">
          <AnimatedSection animation="fade-up">
            <div className="text-center mb-12">
              <h2 className="text-3xl lg:text-4xl font-bold text-primary mb-4">
                {quickContactSection?.title || "Quick Contact"}
              </h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                {quickContactSection?.description || ""}
              </p>
            </div>
          </AnimatedSection>
          <AnimatedSection animation="fade-up" stagger>
            <div className="grid md:grid-cols-3 gap-8">
              {quickContactItems.map((item, index) => (
                <a
                  key={index}
                  href={item.link}
                  target={item.link.startsWith("http") ? "_blank" : undefined}
                  rel={item.link.startsWith("http") ? "noopener noreferrer" : undefined}
                  className="bg-white rounded-2xl p-8 shadow-lg text-center hover:shadow-xl transition-shadow group border border-gray-100"
                >
                  <div className="w-16 h-16 bg-secondary-muted rounded-full flex items-center justify-center mx-auto mb-6 group-hover:bg-secondary transition-colors">
                    <item.icon
                      size={28}
                      className="text-secondary group-hover:text-white transition-colors"
                    />
                  </div>
                  <h3 className="text-xl font-semibold text-primary mb-2">
                    {item.title}
                  </h3>
                  <p className="text-gray-600 mb-4">{item.subtitle}</p>
                  <p className="text-secondary font-medium">{item.value}</p>
                </a>
              ))}
            </div>
          </AnimatedSection>
        </div>
      </section>
      )}

      {/* CTA Section */}
      {ctaSection && (
      <section className="py-10 md:py-20 bg-secondary">
        <div className="container-custom text-center">
          <AnimatedSection animation="fade-up">
            <h2 className="text-3xl lg:text-4xl font-bold text-white mb-6">
              {ctaSection?.title || ""}
            </h2>
            <p className="text-xl text-white/90 mb-8 max-w-2xl mx-auto">
              {ctaSection?.description || ""}
            </p>
            {ctaSection?.buttons?.[0]?.text && (
              <a
                href={ctaSection.buttons[0].link || globalContact.phoneLink || "#"}
                className="inline-flex items-center gap-2 bg-white hover:bg-gray-100 text-secondary px-8 py-4 rounded-full font-semibold transition-colors"
              >
                <Phone size={20} />
                {ctaSection.buttons[0].text}
              </a>
            )}
            {(!ctaSection?.buttons?.[0]?.text && globalContact.phone) && (
              <a
                href={globalContact.phoneLink || "#"}
                className="inline-flex items-center gap-2 bg-white hover:bg-gray-100 text-secondary px-8 py-4 rounded-full font-semibold transition-colors"
              >
                <Phone size={20} />
                {globalContact.phone}
              </a>
            )}
          </AnimatedSection>
        </div>
      </section>
      )}
    </div>
  );
}

export default Contact;