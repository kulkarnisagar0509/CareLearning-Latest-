import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  GraduationCap,
} from "lucide-react";
import AnimatedSection from "../components/AnimatedSection";
import ApplyNowModal from "../components/ApplyNowModal";
import LoadingSpinner from "../components/LoadingSpinner";
import ErrorState from "../components/ErrorState";
import useCareEdData, { getIcon } from "../hooks/useCareEdData";

function ProgramDetail() {
  const { programId } = useParams();
  const { programsSection, loading, error, refetch } = useCareEdData();
  // Hooks must be called before any early return, otherwise the hook count
  // changes between renders and React throws (blank/white page).
  const [applyOpen, setApplyOpen] = useState(false);

  // Find the program by id. Tolerant of leading/trailing whitespace and
  // URL-encoding (e.g. an admin-entered id like "psw-Foundation " round-trips
  // through the browser as "psw-Foundation%20"). Decode + trim both sides so
  // such ids still match instead of showing "Program Not Found".
  const program = programsSection?.items?.find(
    (item) => (item.id || '').trim() === decodeURIComponent(programId || '').trim()
  );

  // Loading state
  if (loading) {
    return <LoadingSpinner label="Loading program..." />;
  }

  // API error — surface it instead of falling back to bundled static data.
  if (error) {
    return <ErrorState message={error.message} onRetry={refetch} />;
  }

  // Not found
  if (!program) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-gray-50">
        <div className="text-center max-w-md mx-auto px-4">
          <GraduationCap size={48} className="text-gray-300 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-primary mb-3">
            Program Not Found
          </h1>
          <p className="text-gray-600 mb-8">
            The program you're looking for doesn't exist or may have been moved.
          </p>
          <Link
            to="/care-ed"
            className="inline-flex items-center gap-2 bg-secondary hover:bg-secondary-dark text-white px-6 py-3 rounded-full font-semibold transition-colors"
          >
            <ArrowLeft size={18} />
            Back to Programs
          </Link>
        </div>
      </div>
    );
  }

  const ProgramIcon = getIcon(program.icon || "GraduationCap");

  return (
    <div>
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-primary-dark to-primary text-white overflow-hidden lg:min-h-[40vh] lg:py-20">
        <div className="container-custom relative py-10 lg:py-20">
          <div className="max-w-3xl py-6 lg:py-12">
            <AnimatedSection animation="fade-up">
              <Link
                to="/care-ed"
                className="inline-flex items-center gap-2 text-white/80 hover:text-white text-sm mb-6 transition-colors"
              >
                <ArrowLeft size={16} />
                All Programs
              </Link>
            </AnimatedSection>

            <AnimatedSection animation="fade-up" delay={100}>
              <div className="flex items-start gap-5 mb-6">
                <div className="w-16 h-16 bg-white/15 rounded-2xl flex items-center justify-center flex-shrink-0">
                  <ProgramIcon size={32} className="text-white" />
                </div>
                <h1 className="text-3xl lg:text-5xl font-bold leading-tight">
                  {program.title}
                </h1>
              </div>
            </AnimatedSection>

            <AnimatedSection animation="fade-up" delay={200}>
              <div className="flex flex-wrap items-center gap-3">
                {program.duration && (
                  <span className="inline-block bg-white/15 border border-white/20 text-white px-4 py-1.5 rounded-full text-sm">
                    {program.duration}
                  </span>
                )}
                {program.price && (
                  <span className="inline-block bg-secondary text-white px-4 py-1.5 rounded-full text-sm font-semibold">
                    {program.price}
                  </span>
                )}
              </div>
            </AnimatedSection>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-10 md:py-20 bg-white">
        <div className="container-custom">
          <div className="max-w-4xl mx-auto">
            {/* Overview */}
            <AnimatedSection animation="fade-up">
              <div className="mb-12">
                <h2 className="text-2xl font-bold text-primary mb-6">
                  Program Overview
                </h2>
                <div
                  className="prose prose-lg max-w-none prose-headings:text-primary prose-headings:font-bold prose-h2:text-2xl prose-h3:text-xl prose-p:text-gray-600 prose-li:text-gray-600 prose-ul:list-disc prose-ol:list-decimal"
                  dangerouslySetInnerHTML={{ __html: program.description || '' }}
                />
              </div>
            </AnimatedSection>

            {/* CTA */}
            <AnimatedSection animation="fade-up">
              <div className="mt-14 pt-8 border-t border-gray-100 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => setApplyOpen(true)}
                  className="inline-flex items-center gap-2 bg-secondary hover:bg-secondary-dark text-white px-6 py-3 rounded-full font-semibold transition-colors"
                >
                  Apply Now
                </button>
                <Link
                  to="/care-ed"
                  className="inline-flex items-center gap-2 text-primary hover:text-primary-dark font-semibold transition-colors"
                >
                  <ArrowLeft size={18} />
                  Back to Programs
                </Link>
              </div>
            </AnimatedSection>
          </div>
        </div>
      </section>

      {/* Apply Now modal */}
      <ApplyNowModal
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        program={{ id: program.id, title: program.title }}
      />
    </div>
  );
}

export default ProgramDetail;