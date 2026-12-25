import { useParams, Link } from "react-router-dom";
import {
  Briefcase,
  FileText,
  Users,
  Target,
  GraduationCap,
  Rocket,
  ArrowLeft,
  CheckCircle,
  Award,
  Heart,
  Clock,
} from "lucide-react";
import AnimatedSection from "../components/AnimatedSection";
import LoadingSpinner from "../components/LoadingSpinner";
import ErrorState from "../components/ErrorState";
import { usePageData } from "../hooks/usePageData";
import fallbackHero from "../assets/images/joinus.avif";

// Icon mapping for dynamic icon rendering
const iconMap = {
  Briefcase,
  FileText,
  Users,
  Target,
  GraduationCap,
  Rocket,
  Award,
  Heart,
  Clock,
  CheckCircle,
};

// Helper function to map API service item to standardized shape.
// API data only — no static fallback. Missing fields resolve to empty.
const mapServiceItem = (apiItem) => {
  // Extract image URL from various possible field shapes
  const imageUrl = apiItem?.imageUrl ||
    apiItem?.image?.url ||
    apiItem?.cardImage?.url ||
    "";

  return {
    id: apiItem?.id || "",
    title: apiItem?.title || "",
    subtitle: apiItem?.subtitle || "",
    description: apiItem?.description || "",
    icon: apiItem?.icon || "Briefcase",
    imageUrl: imageUrl,
    fullDescription: apiItem?.fullDescription || "",
    highlights: apiItem?.highlights || []
  };
};

function CareerServiceDetail() {
  const { serviceId } = useParams();
  const { data: pageData, loading, error, refetch } = usePageData('careers');

  // Loading state — show spinner until the first successful API response.
  if (loading) {
    return <LoadingSpinner label="Loading service..." />;
  }

  // API error — surface it instead of rendering bundled static content.
  if (error) {
    return <ErrorState message={error.message} onRetry={refetch} />;
  }

  // Get career services section from API only
  const careerServicesSection = pageData?.sections?.careerServices;

  // Find the service item from API data
  const apiServiceItem = careerServicesSection?.items?.find(
    (item) => item?.id === serviceId ||
      item?.title?.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') === serviceId
  );

  // Real not-found guard: only API data is used, so a missing item means the
  // service genuinely doesn't exist (no static fallback to mask it).
  if (!apiServiceItem) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-primary mb-4">Service Not Found</h1>
          <p className="text-gray-600 mb-6">The career service you're looking for doesn't exist.</p>
          <Link
            to="/careers#careerServices"
            className="inline-flex items-center gap-2 bg-secondary hover:bg-secondary-dark text-white px-6 py-3 rounded-full font-medium transition-colors"
          >
            <ArrowLeft size={18} />
            Back to Career Services
          </Link>
        </div>
      </div>
    );
  }

  // Map API response to standardized shape
  const serviceItem = mapServiceItem(apiServiceItem);

  // Get icon component
  const IconComponent = iconMap[serviceItem.icon] || Briefcase;

  // Use service imageUrl if available, otherwise structural placeholder
  const heroImage = serviceItem.imageUrl || fallbackHero;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-primary-dark to-primary text-white overflow-hidden lg:min-h-[50vh] lg:py-24">
        {/* Background overlay */}
        <div className="absolute inset-0 bg-black/30" />

        {/* Background image with overlay */}
        <div
          className="absolute inset-0 bg-cover bg-center opacity-15"
          style={{ backgroundImage: `url(${heroImage})` }}
        />

        <div className="container-custom relative py-10 lg:py-32">
          <div className="max-w-4xl mx-auto py-10 lg:py-24">
            {/* Hero content */}
            <AnimatedSection animation="fade-up" delay={100}>
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 bg-white/15 rounded-full flex items-center justify-center">
                  <IconComponent size={32} className="text-secondary-light" />
                </div>
                <div>
                  <h1 className="text-4xl lg:text-6xl font-bold">
                    {serviceItem.title}
                  </h1>
                  {serviceItem.subtitle && (
                    <p className="text-lg text-secondary-light mt-1">
                      {serviceItem.subtitle}
                    </p>
                  )}
                </div>
              </div>
            </AnimatedSection>
          </div>
        </div>
      </section>

      {/* Detail Content Section */}
      <section className="py-12 lg:py-20">
        <div className="container-custom">
          <div className="max-w-8xl mx-auto">
            <AnimatedSection animation="fade-up">
              <div className="bg-white rounded-2xl shadow-lg p-8 lg:p-12">
                {/* Full description */}
                {(serviceItem.fullDescription || serviceItem.description) && (
                  <div className="mb-8">
                    <h2 className="text-2xl font-bold text-primary mb-4">
                      About This Service
                    </h2>
                    <p className="text-gray-600 leading-relaxed">
                      {serviceItem.fullDescription || serviceItem.description}
                    </p>
                  </div>
                )}

                {/* Highlights */}
                {serviceItem.highlights && serviceItem.highlights.length > 0 && (
                  <div>
                    <h2 className="text-2xl font-bold text-primary mb-4">
                      What's Included
                    </h2>
                    <ul className="space-y-3">
                      {serviceItem.highlights.map((highlight, index) => (
                        <li key={index} className="flex items-start gap-3">
                          <CheckCircle className="text-secondary flex-shrink-0 mt-1" size={20} />
                          <span className="text-gray-700">{highlight}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </AnimatedSection>

            {/* CTA Section */}
            <AnimatedSection animation="fade-up" delay={100}>
              <div className="mt-8 bg-secondary rounded-2xl p-8 text-center">
                <h3 className="text-xl font-bold text-white mb-2">
                  Ready to Get Started?
                </h3>
                <p className="text-white/90 mb-6">
                  Contact our career services team to learn more about how we can help.
                </p>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 bg-white hover:bg-gray-100 text-secondary px-8 py-3 rounded-full font-semibold transition-colors"
                >
                  Contact Us
                  <ArrowLeft size={18} className="rotate-180" />
                </Link>
              </div>
            </AnimatedSection>
          </div>
        </div>
      </section>
    </div>
  );
}

export default CareerServiceDetail;