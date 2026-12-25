import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Phone,
  ChevronRight,
  CheckCircle,
  GraduationCap,
  BookOpen,
  Award,
  Users,
} from "lucide-react";
import train from "../assets/images/train.jpg";
import Professional from "../assets/images/professional.jpg";
import Instructors from "../assets/images/instructors.jpg";
import AnimatedSection from "../components/AnimatedSection";
import Counter from "../components/Counter";
import ApplyNowModal from "../components/ApplyNowModal";
import LoadingSpinner from "../components/LoadingSpinner";
import ErrorState from "../components/ErrorState";
import useCareEdData, { getIcon } from "../hooks/useCareEdData";
import useGlobalData from "../hooks/useGlobalData";
import { getEffectiveCategories } from "../data/programCategories";

// Strip rich-text (HTML) to a plain-text excerpt for the program card preview.
const stripHtml = (html) =>
  (html || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();

const truncate = (text, max = 180) =>
  text.length > max ? text.slice(0, max).trimEnd() + "…" : text;

function CareEd() {
  const {
    heroSection,
    introSection,
    programsSection,
    workshopsSection,
    accreditationsSection,
    instructorsSection,
    ctaSection,
    loading,
    error,
    fromApi,
    refetch
  } = useCareEdData();

  // Get global contact settings for the CTA contact line
  const { contactSection } = useGlobalData();
  const globalContact = contactSection?.content || {};

  // Apply Now modal — holds the program being applied to (or null when closed)
  const [applyProgram, setApplyProgram] = useState(null);

  // Category filter for the programs list ('All' = no filter)
  const [selectedCategory, setSelectedCategory] = useState("All");

  // Loading state — show spinner until the first successful API response.
  if (loading) {
    return <LoadingSpinner label="Loading programs..." />;
  }

  // API error — surface it instead of rendering bundled static content.
  if (error) {
    return <ErrorState message={error.message} onRetry={refetch} />;
  }

  // Map programs data
  const programs = programsSection?.items?.map((item) => ({
    ...item,
    icon: getIcon(item.icon || 'GraduationCap'),
    category: item.category || 'Other',
  })) || [];

  // Programs shown after applying the category filter
  const filteredPrograms =
    selectedCategory === "All"
      ? programs
      : programs.filter((p) => p.category === selectedCategory);

  // Category list driving the filter pills — admin-managed, with a built-in
  // fallback so the page always has categories before the admin sets any.
  const effectiveCategories = getEffectiveCategories(programsSection?.categories);

  // Map workshops data
  const workshops = workshopsSection?.items || [];

  // Map accreditations data
  const accreditations = accreditationsSection?.items || [];

  // Map instructors features
  const instructorFeatures = instructorsSection?.features || [];

  return (
    <div>
      {/* Hero Section */}
      {heroSection && (
      <section className="relative bg-gradient-to-br from-primary-dark to-primary text-white overflow-hidden lg:min-h-[50vh] lg:py-24">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-15"
          style={{ backgroundImage: heroSection?.images?.[0]?.url ? `url(${heroSection.images[0].url})` : `url(${train})` }}
        ></div>

        <div className="container-custom relative py-10 lg:py-32">
          <div className="max-w-3xl items-center py-10 lg:py-24">
            <AnimatedSection animation="fade-up">
              <div className="inline-flex items-center gap-2 bg-white/15 text-white border border-white/20 px-4 py-2 rounded-full mb-6">
                <GraduationCap size={16} />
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

      {/* Introduction Section */}
      {introSection && (
      <section className="py-10 md:py-20 bg-white">
        <div className="container-custom">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <AnimatedSection animation="fade-right">
              <h2 className="text-3xl lg:text-4xl font-bold text-primary mb-6">
                {introSection?.title || ""}
              </h2>
              <p className="text-gray-600 mb-6 leading-relaxed">
                {introSection?.description || ""}
              </p>
              <p className="text-gray-600 mb-8 leading-relaxed">
                {introSection?.content || ""}
              </p>
              <div className="grid grid-cols-2 gap-4">
                {(introSection?.stats || []).map((stat, index) => (
                  <div key={index} className="bg-secondary-muted rounded-xl p-4">
                    <div className="text-3xl font-bold text-primary">
                      <Counter end={stat.number} suffix={stat.suffix} />
                    </div>
                    <div className="text-gray-600">{stat.label}</div>
                  </div>
                ))}
              </div>
            </AnimatedSection>
            <AnimatedSection animation="fade-left">
              <img
                src={introSection?.images?.[0]?.url || Professional}
                alt="Training classroom"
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

      {/* Main Programs Section */}
      {programsSection && (
      <section className="py-10 md:py-20 bg-gray-50">
        <div className="container-custom">
          <AnimatedSection animation="fade-up">
            <div className="text-center mb-16">
              <h2 className="text-3xl lg:text-4xl font-bold text-primary mb-4">
                {programsSection?.title || ""}
              </h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                {programsSection?.subtitle || ""}
              </p>
            </div>
          </AnimatedSection>

          {/* Category filter — always shows every category (synced with the navbar).
              Adding a category to PROGRAM_CATEGORIES makes it appear here too. */}
          <div className="flex flex-wrap justify-center gap-2 mb-10">
            <button
              type="button"
              onClick={() => setSelectedCategory("All")}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
                selectedCategory === "All"
                  ? "bg-primary text-white"
                  : "bg-white text-gray-700 border border-gray-200 hover:border-secondary hover:text-secondary"
              }`}
            >
              All Programs
            </button>
            {effectiveCategories.map((cat) => (
              <button
                key={cat.value}
                type="button"
                onClick={() => setSelectedCategory(cat.value)}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
                  selectedCategory === cat.value
                    ? "bg-primary text-white"
                    : "bg-white text-gray-700 border border-gray-200 hover:border-secondary hover:text-secondary"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <AnimatedSection animation="fade-up" stagger>
            {filteredPrograms.length === 0 ? (
              <p className="text-center text-gray-500 py-10">
                No programs in this category yet.
              </p>
            ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {filteredPrograms.map((program, index) => (
                <div
                  key={program.id || index}
                  className="bg-white rounded-2xl shadow-lg overflow-hidden flex flex-col"
                >
                  <div className="p-6 md:p-8 flex flex-col flex-1">
                    <div className="flex items-start gap-4 mb-4">
                      <div className="w-14 h-14 bg-secondary/10 rounded-2xl flex items-center justify-center flex-shrink-0">
                        <program.icon size={28} className="text-secondary" />
                      </div>
                      <div>
                        <h3 className="text-xl font-semibold text-primary mb-2">
                          {program.title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-2">
                          {program.duration && (
                            <span className="inline-block bg-secondary-muted text-secondary px-3 py-1 rounded-full text-sm">
                              {program.duration}
                            </span>
                          )}
                          {program.price && (
                            <span className="inline-block bg-primary text-white px-3 py-1 rounded-full text-sm font-semibold">
                              {program.price}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <p className="text-gray-600 leading-relaxed mb-6 flex-1">
                      {truncate(stripHtml(program.description))}
                    </p>
                    <div className="flex flex-wrap gap-3 mt-auto pt-4 border-t border-gray-100">
                      {program.id?.trim() && (
                        <Link
                          to={`/care-ed/${encodeURIComponent(program.id.trim())}`}
                          className="inline-flex items-center gap-2 border-2 border-secondary text-secondary hover:bg-secondary hover:text-white px-5 py-2.5 rounded-full font-semibold transition-colors"
                        >
                          Learn More
                          <ChevronRight size={18} />
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => setApplyProgram({ id: program.id, title: program.title })}
                        className="inline-flex items-center gap-2 bg-primary hover:bg-primary-dark text-white px-5 py-2.5 rounded-full font-semibold transition-colors"
                      >
                        Apply Now
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            )}
          </AnimatedSection>
        </div>
      </section>
      )}

      {/* Workshops Section */}
      {workshopsSection && (
      <section className="py-10 md:py-20 bg-white">
        <div className="container-custom">
          <AnimatedSection animation="fade-up">
            <div className="text-center mb-16">
              <h2 className="text-3xl lg:text-4xl font-bold text-primary mb-4">
                {workshopsSection?.title || ""}
              </h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                {workshopsSection?.subtitle || ""}
              </p>
            </div>
          </AnimatedSection>
          <AnimatedSection animation="fade-up" stagger>
            <div className="grid md:grid-cols-3 gap-8">
              {workshops.map((workshop, index) => (
                <div key={workshop.id || index} className="bg-gray-50 rounded-2xl p-8 shadow-lg">
                  <div className="inline-block bg-secondary text-white px-3 py-1 rounded-full text-sm mb-4">
                    {workshop.duration}
                  </div>
                  <h3 className="text-xl font-semibold text-primary mb-4">
                    {workshop.title}
                  </h3>
                  <p className="text-gray-600 leading-relaxed">
                    {workshop.description}
                  </p>
                </div>
              ))}
            </div>
          </AnimatedSection>
        </div>
      </section>
      )}

      {/* Accreditation Section */}
      {accreditationsSection && (
      <section className="py-10 md:py-20 bg-primary-dark">
        <div className="container-custom">
          <AnimatedSection animation="fade-up">
            <div className="text-center mb-12">
              <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">
                {accreditationsSection?.title || ""}
              </h2>
              <p className="text-lg text-gray-300 max-w-2xl mx-auto">
                {accreditationsSection?.subtitle || ""}
              </p>
            </div>
          </AnimatedSection>
          <AnimatedSection animation="fade-up" stagger>
            <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
              {accreditations.map((acc, index) => (
                <div
                  key={index}
                  className="bg-white/10 rounded-2xl p-8 text-center"
                >
                  <Award
                    size={40}
                    className="text-secondary-light mx-auto mb-4"
                  />
                  <h3 className="text-2xl font-bold text-white mb-2">
                    {acc.name}
                  </h3>
                  <p className="text-gray-300">{acc.description}</p>
                </div>
              ))}
            </div>
          </AnimatedSection>
        </div>
      </section>
      )}

      {/* Instructor Section */}
      {instructorsSection && (
      <section className="py-10 md:py-20 bg-white">
        <div className="container-custom">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <AnimatedSection animation="fade-right">
              <img
                src={instructorsSection?.images?.[0]?.url || Instructors}
                alt="Professional instructors"
                className="rounded-2xl shadow-xl w-full object-cover h-[400px]"
                loading="lazy"
                onError={(e) => {
                  e.target.style.display = "none";
                }}
              />
            </AnimatedSection>
            <AnimatedSection animation="fade-left">
              <h2 className="text-3xl lg:text-4xl font-bold text-primary mb-6">
                {instructorsSection?.title || ""}
              </h2>
              <p className="text-gray-600 mb-8 leading-relaxed">
                {instructorsSection?.description || ""}
              </p>
              <ul className="space-y-4">
                {instructorFeatures.map((item, index) => (
                  <li key={index} className="flex items-center gap-3">
                    <CheckCircle className="text-secondary" size={20} />
                    <span className="text-gray-700">{typeof item === 'string' ? item : item.title || item.description}</span>
                  </li>
                ))}
              </ul>
            </AnimatedSection>
          </div>
        </div>
      </section>
      )}

      {/* CTA Section */}
      {ctaSection && (
      <section className="py-10 md:py-20 bg-gray-50">
        <div className="container-custom">
          <AnimatedSection animation="fade-up">
            <div className="bg-secondary rounded-2xl p-12 text-center">
              <h2 className="text-3xl lg:text-4xl font-bold text-white mb-6">
                {ctaSection?.title || ""}
              </h2>
              <p className="text-xl text-white/90 mb-8 max-w-2xl mx-auto">
                {ctaSection?.description || ""}
              </p>
              <div className="flex flex-wrap justify-center gap-4">
                <Link
                  to={ctaSection?.buttons?.[0]?.link || "/contact"}
                  className="inline-flex items-center gap-2 bg-white hover:bg-gray-100 text-secondary px-8 py-4 rounded-full font-semibold transition-colors"
                >
                  {ctaSection?.buttons?.[0]?.text || ""}
                  <ChevronRight size={20} />
                </Link>
                {ctaSection?.buttons?.[1] && (
                  <a
                    href={ctaSection.buttons[1].link}
                    className="inline-flex items-center gap-2 bg-transparent hover:bg-white/10 text-white px-8 py-4 rounded-full font-semibold transition-colors border-2 border-white"
                  >
                    <Phone size={20} />
                    {ctaSection.buttons[1].text}
                  </a>
                )}
              </div>
              {(globalContact.contactPersonName || globalContact.email) && (
                <p className="text-white/80 mt-6">
                  <strong>Contact:</strong> {globalContact.contactPersonName || ''} at{' '}
                  <a
                    href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
                      globalContact.email || ''
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                  >
                    {globalContact.email || ''}
                  </a>
                </p>
              )}
            </div>
          </AnimatedSection>
        </div>
      </section>
      )}

      {/* Apply Now modal */}
      <ApplyNowModal
        open={!!applyProgram}
        onClose={() => setApplyProgram(null)}
        program={applyProgram}
      />
    </div>
  );
}

export default CareEd;