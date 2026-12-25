import { Link } from "react-router-dom";
import {
  CheckCircle,
  Award,
  Users,
  GraduationCap,
  Target,
  Clock,
  MapPin,
  BadgeCheck,
  Heart,
  Activity,
  BookOpen,
  Briefcase,
  Star,
  Phone,
} from "lucide-react";
import aboutus from "../assets/images/about_bg.jpg";
import mission from "../assets/images/student.png";
import why_choose from "../assets/images/teaching.jpg";
import AnimatedSection from "../components/AnimatedSection";
import Counter from "../components/Counter";
import LoadingSpinner from "../components/LoadingSpinner";
import ErrorState from "../components/ErrorState";
import useAboutData from "../hooks/useAboutData";
import useGlobalData from "../hooks/useGlobalData";

// Icon mapping
const iconMap = {
  GraduationCap,
  Target,
  Users,
  Award,
  CheckCircle,
  Clock,
  MapPin,
  BadgeCheck,
  Heart,
  Activity,
  BookOpen,
  Briefcase,
  Star,
  Phone,
};

// Helper to get icon component from string name
const getIcon = (iconName) => iconMap[iconName] || Award;

function About() {
  const {
    heroSection,
    missionSection,
    valuesSection,
    timelineSection,
    leadershipSection,
    locationSection,
    whyChooseSection,
    ctaSection,
    loading,
    error,
    fromApi,
    refetch
  } = useAboutData();

  // Get global contact settings for the Visit Us card
  const { contactSection } = useGlobalData();
  const globalContact = contactSection?.content || {};

  // Loading state — show spinner until the first successful API response.
  if (loading) {
    return <LoadingSpinner label="Loading about page..." />;
  }

  // API error — surface it instead of rendering bundled static content.
  if (error) {
    return <ErrorState message={error.message} onRetry={refetch} />;
  }

  // Map timeline data (API only)
  const timeline = timelineSection?.items?.map((item) => ({
    year: item.year || "",
    title: item.title || "",
    description: item.description || "",
  })) || [];

  // Map leadership data (API only)
  const leadership = leadershipSection?.items?.map((item) => ({
    name: item.name || "",
    role: item.role || "",
    bio: item.bio || "",
    // Handle image as URL string or object with url property
    image: item.image?.url || item.image || null,
  })) || [];

  // Map values data (API only)
  const values = valuesSection?.items?.map((item) => ({
    icon: getIcon(item.icon) || Award,
    title: item.title || "",
    description: item.description || "",
  })) || [];

  // Map location areas (API only)
  const locationAreas = locationSection?.areas || locationSection?.items?.map(item => item.name) || [];

  return (
    <div>
      {/* Hero Section */}
      {heroSection && (
      <section className="relative lg:min-h-screen min-h-[60vh] text-white overflow-hidden">
        {/* Background Image */}
        <div className="absolute inset-0">
          <img
            src={heroSection?.images?.[0]?.url || aboutus}
            alt=""
            className="w-full h-full object-cover"
            loading="eager"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-primary-dark/95 via-primary/85 to-primary/70"></div>
        </div>

        {/* Decorative Elements */}
        <div className="absolute top-20 left-10 w-72 h-72 bg-secondary/15 rounded-full blur-3xl"></div>
        <div className="absolute bottom-10 right-20 w-96 h-96 bg-secondary/10 rounded-full blur-3xl"></div>

        <div className="container-custom relative lg:min-h-screen min-h-[60vh] flex items-center py-24">
          <div className="max-w-3xl">
            <AnimatedSection animation="fade-up">
              <div className="inline-flex items-center gap-2 bg-white/15 text-white px-4 py-2 rounded-full mb-6 backdrop-blur-sm border border-white/20">
                <GraduationCap size={16} />
                <span className="text-sm font-medium">{heroSection?.subtitle || ""}</span>
              </div>
            </AnimatedSection>
            <AnimatedSection animation="fade-up" delay={100}>
              <h1 className="text-4xl lg:text-6xl font-bold mb-6 leading-tight">
               <span className="text-secondary-light">{heroSection?.title || ""}</span>
              </h1>
            </AnimatedSection>
            <AnimatedSection animation="fade-up" delay={200}>
              <p className="text-xl text-gray-200 leading-relaxed mb-8">
                {heroSection?.description || ""}
              </p>
            </AnimatedSection>
            <AnimatedSection animation="fade-up" delay={300}>
              <div className="flex flex-wrap gap-4">
                <Link
                  to={heroSection?.buttons?.[0]?.link || "/contact"}
                  className="inline-flex items-center gap-2 bg-secondary hover:bg-secondary-dark text-white px-6 py-3 rounded-full font-semibold transition-all"
                >
                  {heroSection?.buttons?.[0]?.text || ""}
                  <CheckCircle size={18} />
                </Link>
                <Link
                  to={heroSection?.buttons?.[1]?.link || "/care-ed"}
                  className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-6 py-3 rounded-full font-semibold transition-all border border-white/30 backdrop-blur-sm"
                >
                  {heroSection?.buttons?.[1]?.text || ""}
                </Link>
              </div>
            </AnimatedSection>
          </div>
        </div>
      </section>
      )}

      {/* Mission Section */}
      {missionSection && (
      <section className="py-10 md:py-20 bg-white">
        <div className="container-custom">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <AnimatedSection animation="fade-right">
              <h2 className="text-3xl lg:text-4xl font-bold text-primary mb-6">
                {missionSection?.title || ""}
              </h2>
              <p className="text-gray-600 text-lg leading-relaxed mb-8">
                {missionSection?.description || ""}
              </p>
              <p className="text-gray-600 leading-relaxed mb-8">
                {missionSection?.content?.vision || ""}
              </p>
              <div className="grid grid-cols-2 gap-6">
                {(missionSection?.stats || []).map((stat, index) => (
                  <div key={index} className="bg-gray-50 rounded-xl p-6 flex items-center justify-between">
                    <div>
                      <div className="text-4xl font-bold text-primary mb-2">
                        <Counter end={stat.number} suffix={stat.suffix} />
                      </div>
                      <div className="text-gray-600">{stat.label}</div>
                    </div>
                    <div className="w-14 h-14 bg-secondary/10 rounded-full flex items-center justify-center">
                      {index === 0 ? <Award size={28} className="text-secondary" /> : <BadgeCheck size={28} className="text-secondary" />}
                    </div>
                  </div>
                ))}
              </div>
            </AnimatedSection>
            <AnimatedSection animation="fade-left">
              <img
                src={missionSection?.images?.[0]?.url || mission}
                alt="Healthcare education"
                className="rounded-2xl shadow-xl w-full object-cover h-[400px]"
                loading="lazy"
                onError={(e) => {
                  e.target.style.display = "none";
                }}
              />
            </AnimatedSection>
          </div>
        </div>
      </section>
      )}

      {/* Values Section */}
      {valuesSection && (
      <section className="py-10 md:py-20 bg-gray-50">
        <div className="container-custom">
          <AnimatedSection animation="fade-up">
            <div className="text-center mb-16">
              <h2 className="text-3xl lg:text-4xl font-bold text-primary mb-4">
                {valuesSection?.title || ""}
              </h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                {valuesSection?.subtitle || ""}
              </p>
            </div>
          </AnimatedSection>
          <AnimatedSection animation="fade-up" stagger>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
              {values.map((value, index) => (
                <div
                  key={index}
                  className="bg-white rounded-2xl p-8 shadow-lg text-center"
                >
                  <div className="w-16 h-16 bg-secondary/10 rounded-full flex items-center justify-center mx-auto mb-6">
                    <value.icon size={32} className="text-secondary" />
                  </div>
                  <h3 className="text-xl font-semibold text-primary mb-4">
                    {value.title}
                  </h3>
                  <p className="text-gray-600">{value.description}</p>
                </div>
              ))}
            </div>
          </AnimatedSection>
        </div>
      </section>
      )}

      {/* Timeline Section */}
      {/* <section className="py-10 md:py-20 bg-white">
        <div className="container-custom">
          <AnimatedSection animation="fade-up">
            <div className="text-center mb-16">
              <h2 className="text-3xl lg:text-4xl font-bold text-primary mb-4">
                {timelineSection?.title || "Our Journey"}
              </h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                {timelineSection?.subtitle || "A legacy of healthcare education and professional training."}
              </p>
            </div>
          </AnimatedSection>
          <div className="max-w-4xl mx-auto">
            {timeline.map((item, index) => (
              <AnimatedSection key={index} animation="fade-left" delay={index * 100}>
                <div className="flex gap-8 mb-12 last:mb-0">
                  <div className="flex flex-col items-center">
                    <div className="w-4 h-4 bg-secondary rounded-full"></div>
                    {index < timeline.length - 1 && (
                      <div className="w-0.5 h-full bg-secondary/20 mt-2"></div>
                    )}
                  </div>
                  <div className="bg-gray-50 rounded-2xl p-6 flex-1">
                    <div className="text-2xl font-bold text-secondary mb-1">
                      {item.year}
                    </div>
                    <h3 className="text-xl font-semibold text-primary mb-2">
                      {item.title}
                    </h3>
                    <p className="text-gray-600">{item.description}</p>
                  </div>
                </div>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>   */}
      {timelineSection && (
      <section className="py-10 md:py-20 bg-white">
        <div className="container-custom">
          <AnimatedSection animation="fade-up">
            <div className="text-center mb-10 md:mb-16">
              <h2 className="text-3xl lg:text-4xl font-bold text-primary mb-4">
                {timelineSection?.title || ""}
              </h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                {timelineSection?.subtitle || ""}
              </p>
            </div>
          </AnimatedSection>

          <div className="max-w-4xl mx-auto">
            {timeline.map((item, index) => (
              <AnimatedSection key={index} animation="fade-left" delay={index * 100}>
                <div className="flex gap-4 md:gap-8 mb-8 md:mb-12 last:mb-0  ">

                  {/* Timeline dot + line */}
                  <div className="flex flex-col items-center flex-shrink-0">
                    <div className="w-3 h-3 md:w-4 md:h-4 bg-secondary rounded-full mt-1"></div>
                    {index < timeline.length - 1 && (
                      <div className="w-0.5 flex-1 bg-secondary/20 mt-2 min-h-[2rem]"></div>
                    )}
                  </div>

                  {/* Card */}
                  <div className="bg-gray-50 rounded-2xl p-4 md:p-6 flex-1 mb-2 md:mb-0">
                    <div className="text-xl md:text-2xl font-bold text-secondary mb-1">
                      {item.year}
                    </div>
                    <h3 className="text-lg md:text-xl font-semibold text-primary mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm md:text-base text-gray-600">{item.description}</p>
                  </div>

                </div>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* Leadership Section */}
      {leadershipSection && (
      <section className="py-10 md:py-20 bg-primary-dark">
        <div className="container-custom">
          <AnimatedSection animation="fade-up">
            <div className="text-center mb-16">
              <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">
                {leadershipSection?.title || ""}
              </h2>
              <p className="text-lg text-gray-300 max-w-2xl mx-auto">
                {leadershipSection?.subtitle || ""}
              </p>
            </div>
          </AnimatedSection>
          <AnimatedSection animation="fade-up" stagger>
            <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
              {leadership.map((person, index) => (
                <div
                  key={index}
                  className="bg-white rounded-2xl overflow-hidden shadow-xl"
                >
                  <div className="h-114 overflow-hidden">
                    <img
                      src={person.image}
                      alt={person.name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                      onError={(e) => {
                        e.target.style.display = "none";
                      }}
                    />
                  </div>
                  <div className="p-8">
                    <h3 className="text-xl font-semibold text-primary mb-1">
                      {person.name}
                    </h3>
                    <div className="text-secondary font-medium mb-4">
                      {person.role}
                    </div>
                    <p className="text-gray-600 leading-relaxed">
                      {person.bio}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </AnimatedSection>
        </div>
      </section>
      )}

      {/* Why Choose Us Section */}
      {whyChooseSection && (
      <section className="py-10 md:py-20 bg-white">
        <div className="container-custom">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <AnimatedSection animation="fade-right">
              <img
                src={whyChooseSection?.images?.[0]?.url || why_choose}
                alt="Healthcare training"
                className="rounded-2xl shadow-xl w-full object-cover h-[400px]"
                loading="lazy"
                onError={(e) => {
                  e.target.style.display = "none";
                }}
              />
            </AnimatedSection>
            <AnimatedSection animation="fade-left">
              <h2 className="text-3xl lg:text-4xl font-bold text-primary mb-6">
                {whyChooseSection?.title || ""}
              </h2>
              {whyChooseSection?.subtitle && (
                <p className="text-gray-600 text-lg mb-6">
                  {whyChooseSection.subtitle}
                </p>
              )}
              <ul className="space-y-6">
                {(whyChooseSection?.items || []).map((item, index) => (
                  <li key={index} className="flex items-start gap-4">
                    <CheckCircle
                      className="text-secondary flex-shrink-0 mt-1"
                      size={24}
                    />
                    <span className="text-gray-700 text-lg">{typeof item === 'string' ? item : item.title || item.description}</span>
                  </li>
                ))}
              </ul>
            </AnimatedSection>
          </div>
        </div>
      </section>
      )}

      {/* Service Area Section */}
      {locationSection && (
      <section className="py-10 md:py-20 bg-gray-50">
        <div className="container-custom">
          <AnimatedSection animation="fade-up">
            <div className="bg-primary-dark rounded-2xl p-12 text-white">
              <div className="grid lg:grid-cols-2 gap-12 items-center">
                <div>
                  <h2 className="text-3xl lg:text-4xl font-bold mb-6">
                    {locationSection?.title || ""}
                  </h2>
                  <p className="text-gray-200 mb-8 leading-relaxed">
                    {locationSection?.description || ""}
                  </p>
                  <div className="space-y-4">
                    {(locationAreas || []).map((area, index) => (
                      <div key={index} className="flex items-center gap-3">
                        <CheckCircle
                          size={20}
                          className="text-secondary-light"
                        />
                        <span className="text-lg">{typeof area === 'object' ? area.name : area}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 bg-white/10 rounded-2xl p-4">
                    <div>
                      <div className="flex items-center gap-3 mb-4">
                        <MapPin size={24} className="text-secondary-light" />
                        <h3 className="text-xl font-semibold">{locationSection?.visitLabel || "Visit Us"}</h3>
                      </div>
                      <p className="text-gray-200 mb-2">
                        {globalContact.address?.street || locationSection?.address?.street || ""}
                      </p>
                      <p className="text-gray-200 mb-4">
                        {globalContact.address?.city ? `${globalContact.address.city}, ${globalContact.address.province || ''} ${globalContact.address.postalCode || ''}`.trim() : locationSection?.address?.city || ""}
                      </p>
                      <p className="text-gray-200 mb-1">
                        Phone: <a href={globalContact.phoneLink || "#"} className="hover:text-secondary-light transition-colors">{globalContact.phone || locationSection?.phone || ""}</a>
                      </p>
                      <p className="text-gray-200">
                        Toll-Free: {globalContact.tollFree || locationSection?.tollFree || ""}
                      </p>
                    </div>
                    <div className="bg-white/10 rounded-2xl overflow-hidden aspect-square">
                      <iframe
                        src={locationSection?.mapEmbedUrl || (globalContact.address?.full ? `https://maps.google.com/maps?q=${encodeURIComponent(globalContact.address.full)}&output=embed` : "")}
                        width="100%"
                        height="100%"
                        style={{ border: 0 }}
                        allowFullScreen=""
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        title="Care-ed Location"
                      ></iframe>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </AnimatedSection>
        </div>
      </section>
      )}

      {/* CTA */}
      {ctaSection && (
      <section className="py-16 bg-secondary">
        <div className="container-custom text-center">
          <AnimatedSection animation="fade-up">
            <h2 className="text-3xl font-bold text-white mb-4">
              {ctaSection?.title || ""}
            </h2>
            <p className="text-white/90 mb-6">
              {ctaSection?.description || ""}
            </p>
            <Link
              to={ctaSection?.buttons?.[0]?.link || "/contact"}
              className="inline-flex items-center gap-2 bg-white hover:bg-gray-100 text-secondary px-8 py-4 rounded-full font-semibold transition-colors"
            >
              {ctaSection?.buttons?.[0]?.text || ""}
            </Link>
          </AnimatedSection>
        </div>
      </section>
      )}
    </div>
  );
}

export default About;