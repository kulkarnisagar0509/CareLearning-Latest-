import { useState, useEffect, useCallback } from 'react';
import { pagesAPI } from '../services/api';
import { cleanImages } from '../utils/imageUtils';

// Icon mapping for dynamic icons (imported statically for better performance)
import {
  GraduationCap,
  Heart,
  Activity,
  BookOpen,
  Award,
  Briefcase,
  Clock,
  Users,
  Star,
  BadgeCheck,
  Target,
  Phone
} from 'lucide-react';

const iconMap = {
  GraduationCap,
  Heart,
  Activity,
  BookOpen,
  Award,
  Briefcase,
  Clock,
  Users,
  Star,
  BadgeCheck,
  Target,
  Phone,
};

/**
 * Helper to convert object with numeric keys to string
 * MongoDB Mixed type sometimes stores strings as objects with numeric keys
 */
const ensureString = (value) => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && !Array.isArray(value)) {
    // Check if it's an object with numeric keys (like {0: 'W', 1: 'e', ...})
    const keys = Object.keys(value);
    if (keys.length > 0 && keys.every(k => !isNaN(parseInt(k)))) {
      // Convert to string by joining values in order
      return keys.sort((a, b) => parseInt(a) - parseInt(b)).map(k => value[k]).join('');
    }
  }
  return value;
};

/**
 * Custom hook for Home page data.
 * Dynamic-only: returns API data or an error. No static fallback — if the API
 * fails, `error` is set and the page renders an error state.
 * @returns {Object} - { heroSection, statsSection, featuresSection, programsSection, aboutSection, testimonialsSection, ctaSection, loading, error, fromApi, refetch }
 */
export const useHomeData = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [fromApi, setFromApi] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      console.log('[useHomeData] Fetching home page data...');
      const response = await pagesAPI.getPage('home');

      if (response.success && response.data) {
        // Transform sections array into object keyed by sectionId
        // IMPORTANT: Keep the FIRST occurrence of each section (in case of duplicates)
        // Note: We include ALL sections regardless of isActive status, so the frontend
        // can conditionally render based on isActive flag
        const sectionsMap = {};
        response.data.sections?.forEach(section => {
          // Only add if not already present (keep first occurrence)
          if (!sectionsMap[section.sectionId]) {
            sectionsMap[section.sectionId] = section;
          } else {
            // Merge buttons from duplicate if original has empty buttons
            if (section.buttons?.length > 0 && !sectionsMap[section.sectionId].buttons?.length) {
              sectionsMap[section.sectionId].buttons = section.buttons;
            }
            // Merge content from duplicate if original doesn't have it
            if (section.content && !sectionsMap[section.sectionId].content) {
              sectionsMap[section.sectionId].content = section.content;
            }
          }
        });

        console.log('[useHomeData] Sections map:', sectionsMap);
        console.log('[useHomeData] Hero section:', sectionsMap.hero);

        const apiData = {
          pageId: response.data.pageId,
          title: response.data.title,
          sections: sectionsMap,
          metadata: response.data.metadata
        };

        // Process sections (API data only — no static fallback)
        const processedData = processHomeData(apiData);
        setData(processedData);
        setFromApi(true);
        console.log('[useHomeData] ✅ Successfully loaded data from API');
      } else {
        throw new Error('Invalid response format');
      }
    } catch (err) {
      console.error('[useHomeData] ❌ API fetch failed:', err.message);
      setError(err);
      setFromApi(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const refetch = useCallback(() => {
    fetchData();
  }, [fetchData]);

  return {
    ...(data || {}),
    loading,
    error,
    fromApi,
    refetch
  };
};

/**
 * Process home page sections from API data only.
 * Missing sections resolve to `null`; pages must null-guard their renders.
 */
const processHomeData = (pageData) => {
  const apiSections = pageData?.sections || {};

  return {
    heroSection: processHeroSection(apiSections.hero),
    statsSection: processStatsSection(apiSections.stats),
    featuresSection: processFeaturesSection(apiSections.features),
    programsSection: processProgramsSection(apiSections.programs),
    aboutSection: processAboutSection(apiSections.about),
    testimonialsSection: processTestimonialsSection(apiSections.testimonials),
    ctaSection: processCtaSection(apiSections.cta),
    bottomCtaSection: processBottomCtaSection(apiSections.bottomCta),
  };
};

/**
 * Process Hero Section - handles buttons from multiple formats
 */
const processHeroSection = (apiHero) => {
  if (!apiHero) return null;

  // Get buttons from multiple possible formats
  const getButtons = () => {
    // First check if buttons array has data
    if (apiHero.buttons && Array.isArray(apiHero.buttons) && apiHero.buttons.length > 0) {
      // Accept buttons that have text (even if link is empty)
      const validButtons = apiHero.buttons.filter(b => b && b.text);
      if (validButtons.length > 0) {
        // Ensure each button has a link (default to '#' if empty)
        return validButtons.map(b => ({
          text: b.text,
          link: b.link || '#',
          style: b.style || 'primary'
        }));
      }
    }

    // Then check if content has valid button data (legacy format)
    if (apiHero.content) {
      const buttons = [];

      if (apiHero.content.ctaPrimary && apiHero.content.ctaPrimary.text) {
        buttons.push({
          text: apiHero.content.ctaPrimary.text,
          link: apiHero.content.ctaPrimary.link || '#',
          style: apiHero.content.ctaPrimary.style || 'primary'
        });
      }

      if (apiHero.content.ctaSecondary && apiHero.content.ctaSecondary.text) {
        buttons.push({
          text: apiHero.content.ctaSecondary.text,
          link: apiHero.content.ctaSecondary.link || '#',
          style: apiHero.content.ctaSecondary.style || 'secondary'
        });
      }

      if (buttons.length > 0) {
        return buttons;
      }
    }

    return [];
  };

  // Get trust indicators
  const getTrustIndicators = () => {
    if (apiHero.trustIndicators && (apiHero.trustIndicators.avatarCount || apiHero.trustIndicators.text)) {
      return {
        avatarCount: apiHero.trustIndicators.avatarCount || 0,
        text: apiHero.trustIndicators.text || ''
      };
    }
    return null;
  };

  // Get images array and clean invalid URLs
  const getImages = () => {
    if (apiHero.images && Array.isArray(apiHero.images) && apiHero.images.length > 0) {
      return cleanImages(apiHero.images);
    }
    return [];
  };

  const trustIndicators = getTrustIndicators();
  console.log('[useHomeData] Processed trustIndicators:', trustIndicators);

  return {
    sectionId: apiHero.sectionId || 'hero',
    title: ensureString(apiHero.title) || '',
    subtitle: ensureString(apiHero.subtitle) || '',
    description: ensureString(apiHero.description) || '',
    images: getImages(),
    buttons: getButtons(),
    trustIndicators: trustIndicators,
    content: apiHero.content || {},
    isActive: apiHero.isActive ?? true,
    order: apiHero.order ?? 0,
  };
};

/**
 * Process Stats Section
 */
const processStatsSection = (apiStats) => {
  if (!apiStats?.items || apiStats.items.length === 0) {
    return null;
  }

  return {
    sectionId: apiStats.sectionId || 'stats',
    title: ensureString(apiStats.title) || '',
    items: apiStats.items.map((item) => ({
      number: item.number ?? 0,
      suffix: item.suffix ?? '',
      label: item.label ?? '',
      icon: item.icon || null,
    })),
    isActive: apiStats.isActive ?? true,
    order: apiStats.order ?? 0,
  };
};

/**
 * Process Features Section
 */
const processFeaturesSection = (apiFeatures) => {
  if (!apiFeatures?.items || apiFeatures.items.length === 0) {
    return null;
  }

  return {
    sectionId: apiFeatures.sectionId || 'features',
    title: ensureString(apiFeatures.title) || '',
    subtitle: ensureString(apiFeatures.subtitle) || '',
    items: apiFeatures.items.map((item) => ({
      icon: item.icon || null,
      title: item.title ?? '',
      description: item.description ?? '',
      image: item.image || null,
    })),
    isActive: apiFeatures.isActive ?? true,
    order: apiFeatures.order ?? 0,
  };
};

/**
 * Process Programs Section
 */
const processProgramsSection = (apiPrograms) => {
  if (!apiPrograms?.items || apiPrograms.items.length === 0) {
    return null;
  }

  return {
    sectionId: apiPrograms.sectionId || 'programs',
    title: ensureString(apiPrograms.title) || '',
    subtitle: ensureString(apiPrograms.subtitle) || '',
    description: ensureString(apiPrograms.description) || '',
    // Programs disabled in the admin panel (enabled === false) stay saved in
    // the database but are hidden from the public site.
    items: apiPrograms.items
      .filter((item) => item?.enabled !== false)
      .map((item) => ({
        icon: item.icon || null,
        title: item.title ?? '',
        description: item.description ?? '',
        link: item.link ?? '/care-ed',
        image: item.image ?? null,
      })),
    isActive: apiPrograms.isActive ?? true,
    order: apiPrograms.order ?? 0,
  };
};

/**
 * Process About Section
 */
const processAboutSection = (apiAbout) => {
  if (!apiAbout) return null;

  // Get buttons from multiple possible formats
  const getButtons = () => {
    if (apiAbout.buttons && Array.isArray(apiAbout.buttons) && apiAbout.buttons.length > 0) {
      // Accept buttons that have text (even if link is empty)
      const validButtons = apiAbout.buttons.filter(b => b && b.text);
      if (validButtons.length > 0) {
        return validButtons.map(b => ({
          text: b.text,
          link: b.link || '#',
          style: b.style || 'primary'
        }));
      }
    }
    return [];
  };

  // Get badge data
  const getBadge = () => {
    if (apiAbout.badge && (apiAbout.badge.number || apiAbout.badge.label)) {
      return {
        number: apiAbout.badge.number ?? 0,
        suffix: apiAbout.badge.suffix ?? '',
        label: apiAbout.badge.label || ''
      };
    }
    return null;
  };

  // Get images array and clean invalid URLs
  const getImages = () => {
    if (apiAbout.images && Array.isArray(apiAbout.images) && apiAbout.images.length > 0) {
      return cleanImages(apiAbout.images);
    }
    return [];
  };

  return {
    sectionId: apiAbout.sectionId || 'about',
    title: ensureString(apiAbout.title) || '',
    description: ensureString(apiAbout.description) || '',
    content: ensureString(apiAbout.content) || '',
    features: apiAbout.features?.length > 0 ? apiAbout.features : [],
    images: getImages(),
    badge: getBadge(),
    buttons: getButtons(),
    isActive: apiAbout.isActive ?? true,
    order: apiAbout.order ?? 0,
  };
};

/**
 * Process Testimonials Section
 */
const processTestimonialsSection = (apiTestimonials) => {
  if (!apiTestimonials?.items || apiTestimonials.items.length === 0) {
    return null;
  }

  return {
    sectionId: apiTestimonials.sectionId || 'testimonials',
    title: ensureString(apiTestimonials.title) || '',
    description: ensureString(apiTestimonials.description) || '',
    items: apiTestimonials.items.map((item) => ({
      quote: item.quote ?? item.content ?? '',
      author: item.author ?? item.name ?? '',
      role: item.role ?? '',
    })),
    isActive: apiTestimonials.isActive ?? true,
    order: apiTestimonials.order ?? 0,
  };
};

/**
 * Process CTA Section
 */
const processCtaSection = (apiCta) => {
  if (!apiCta) return null;

  // Get buttons from multiple possible formats
  const getButtons = () => {
    if (apiCta.buttons && Array.isArray(apiCta.buttons) && apiCta.buttons.length > 0) {
      // Accept buttons that have text (even if link is empty)
      const validButtons = apiCta.buttons.filter(b => b && b.text);
      if (validButtons.length > 0) {
        return validButtons.map(b => ({
          text: b.text,
          link: b.link || '#',
          style: b.style || 'primary'
        }));
      }
    }
    return [];
  };

  // Get features
  const getFeatures = () => {
    if (apiCta.features && Array.isArray(apiCta.features) && apiCta.features.length > 0) {
      return apiCta.features;
    }
    return [];
  };

  // Get badge data
  const getBadge = () => {
    if (apiCta.badge && (apiCta.badge.number || apiCta.badge.label)) {
      return {
        number: apiCta.badge.number ?? 0,
        suffix: apiCta.badge.suffix ?? '',
        label: apiCta.badge.label || ''
      };
    }
    return null;
  };

  // Get images array and clean invalid URLs
  const getImages = () => {
    if (apiCta.images && Array.isArray(apiCta.images) && apiCta.images.length > 0) {
      return cleanImages(apiCta.images);
    }
    return [];
  };

  return {
    sectionId: apiCta.sectionId || 'cta',
    title: ensureString(apiCta.title) || '',
    subtitle: ensureString(apiCta.subtitle) || '',
    description: ensureString(apiCta.description) || '',
    features: getFeatures(),
    badge: getBadge(),
    images: getImages(),
    buttons: getButtons(),
    isActive: apiCta.isActive ?? true,
    order: apiCta.order ?? 0,
  };
};

/**
 * Process Bottom CTA Section
 */
const processBottomCtaSection = (apiBottomCta) => {
  if (!apiBottomCta) return null;

  // Get buttons from multiple possible formats
  const getButtons = () => {
    if (apiBottomCta.buttons && Array.isArray(apiBottomCta.buttons) && apiBottomCta.buttons.length > 0) {
      // Accept buttons that have text (even if link is empty)
      const validButtons = apiBottomCta.buttons.filter(b => b && b.text);
      if (validButtons.length > 0) {
        return validButtons.map(b => ({
          text: b.text,
          link: b.link || '#',
          style: b.style || 'primary'
        }));
      }
    }
    return [];
  };

  return {
    sectionId: apiBottomCta.sectionId || 'bottomCta',
    title: ensureString(apiBottomCta.title) || '',
    description: ensureString(apiBottomCta.description) || '',
    buttons: getButtons(),
    isActive: apiBottomCta.isActive ?? true,
    order: apiBottomCta.order ?? 0,
  };
};

// Export icon map for use in components
export { iconMap };

export default useHomeData;