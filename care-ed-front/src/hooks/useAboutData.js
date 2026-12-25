import { useState, useEffect, useCallback } from 'react';
import { pagesAPI } from '../services/api';
import { cleanImages } from '../utils/imageUtils';

// Icon mapping for dynamic icons
import {
  Award,
  GraduationCap,
  Heart,
  Users,
  Target,
  CheckCircle,
  BookOpen,
  Briefcase,
  Clock,
  Star,
  MapPin
} from 'lucide-react';

const iconMap = {
  Award,
  GraduationCap,
  Heart,
  Users,
  Target,
  CheckCircle,
  BookOpen,
  Briefcase,
  Clock,
  Star,
  MapPin
};

/**
 * Helper to convert object with numeric keys to string
 * MongoDB Mixed type sometimes stores strings as objects with numeric keys
 */
const ensureString = (value) => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && !Array.isArray(value)) {
    const keys = Object.keys(value);
    if (keys.length > 0 && keys.every(k => !isNaN(parseInt(k)))) {
      return keys.sort((a, b) => parseInt(a) - parseInt(b)).map(k => value[k]).join('');
    }
  }
  return value;
};

/**
 * Custom hook for About page data.
 * Dynamic-only: returns API data or an error. No static fallback.
 * @returns {Object} - Section data + loading, error, fromApi, refetch
 */
export const useAboutData = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [fromApi, setFromApi] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      console.log('[useAboutData] Fetching about page data...');
      const response = await pagesAPI.getPage('about');

      if (response.success && response.data) {
        // Transform sections array into object keyed by sectionId
        // IMPORTANT: Keep the FIRST occurrence of each section (in case of duplicates)
        const sectionsMap = {};
        response.data.sections?.forEach(section => {
          if (section.isActive !== false) {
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
          }
        });

        console.log('[useAboutData] API Sections:', sectionsMap);

        const apiData = {
          pageId: response.data.pageId,
          title: response.data.title,
          sections: sectionsMap,
          metadata: response.data.metadata
        };

        const processedData = processAboutPageData(apiData);
        setData(processedData);
        setFromApi(true);
        console.log('[useAboutData] ✅ Successfully loaded data from API');
      } else {
        throw new Error('Invalid response format');
      }
    } catch (err) {
      console.error('[useAboutData] ❌ API fetch failed:', err.message);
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
 * Process About page sections from API data only.
 * Missing sections resolve to `null`; pages must null-guard their renders.
 */
const processAboutPageData = (pageData) => {
  const apiSections = pageData?.sections || {};

  return {
    heroSection: processHeroSection(apiSections.hero),
    missionSection: processMissionSection(apiSections.mission),
    valuesSection: processValuesSection(apiSections.values),
    timelineSection: processTimelineSection(apiSections.timeline),
    leadershipSection: processLeadershipSection(apiSections.leadership),
    locationSection: processLocationSection(apiSections.location),
    whyChooseSection: processWhyChooseSection(apiSections.whyChoose),
    ctaSection: processCtaSection(apiSections.cta),
  };
};

/**
 * Process Hero Section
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

  // Get images array and clean invalid URLs
  const getImages = () => {
    if (apiHero.images && Array.isArray(apiHero.images) && apiHero.images.length > 0) {
      return cleanImages(apiHero.images);
    }
    return [];
  };

  return {
    sectionId: apiHero.sectionId || 'hero',
    title: ensureString(apiHero.title) || '',
    subtitle: ensureString(apiHero.subtitle) || '',
    description: ensureString(apiHero.description) || '',
    images: getImages(),
    buttons: getButtons(),
    isActive: apiHero.isActive ?? true,
    order: apiHero.order ?? 0,
  };
};

/**
 * Process Mission Section
 */
const processMissionSection = (apiMission) => {
  if (!apiMission) return null;

  // Process content - handle both string and object formats
  const getContent = () => {
    if (apiMission.content) {
      // If content is an object with vision
      if (typeof apiMission.content === 'object' && apiMission.content.vision) {
        return apiMission.content;
      }
      // If content is a string, convert to object format
      if (typeof apiMission.content === 'string') {
        return { vision: apiMission.content };
      }
    }
    return { vision: '' };
  };

  // Process stats
  const getStats = () => {
    if (apiMission.stats && Array.isArray(apiMission.stats) && apiMission.stats.length > 0) {
      return apiMission.stats.map((stat) => ({
        number: stat.number ?? 0,
        suffix: stat.suffix ?? '',
        label: stat.label ?? '',
      }));
    }
    return [];
  };

  // Get images array and clean invalid URLs
  const getImages = () => {
    if (apiMission.images && Array.isArray(apiMission.images) && apiMission.images.length > 0) {
      return cleanImages(apiMission.images);
    }
    return [];
  };

  return {
    sectionId: apiMission.sectionId || 'mission',
    title: ensureString(apiMission.title) || '',
    description: ensureString(apiMission.description) || '',
    content: getContent(),
    stats: getStats(),
    images: getImages(),
    isActive: apiMission.isActive ?? true,
    order: apiMission.order ?? 0,
  };
};

/**
 * Process Values Section
 */
const processValuesSection = (apiValues) => {
  if (!apiValues?.items || apiValues.items.length === 0) {
    return null;
  }

  return {
    sectionId: apiValues.sectionId || 'values',
    title: ensureString(apiValues.title) || '',
    subtitle: ensureString(apiValues.subtitle) || '',
    items: apiValues.items.map((item) => ({
      icon: item.icon || null,
      title: item.title ?? '',
      description: item.description ?? '',
    })),
    isActive: apiValues.isActive ?? true,
    order: apiValues.order ?? 0,
  };
};

/**
 * Process Timeline Section
 */
const processTimelineSection = (apiTimeline) => {
  if (!apiTimeline?.items || apiTimeline.items.length === 0) {
    return null;
  }

  return {
    sectionId: apiTimeline.sectionId || 'timeline',
    title: ensureString(apiTimeline.title) || '',
    subtitle: ensureString(apiTimeline.subtitle) || '',
    items: apiTimeline.items.map((item) => ({
      year: item.year ?? '',
      title: item.title ?? '',
      description: item.description ?? '',
    })),
    isActive: apiTimeline.isActive ?? true,
    order: apiTimeline.order ?? 0,
  };
};

/**
 * Process Leadership Section
 */
const processLeadershipSection = (apiLeadership) => {
  if (!apiLeadership?.items || apiLeadership.items.length === 0) {
    return null;
  }

  return {
    sectionId: apiLeadership.sectionId || 'leadership',
    title: ensureString(apiLeadership.title) || '',
    subtitle: ensureString(apiLeadership.subtitle) || '',
    items: apiLeadership.items.map((item) => {
      // Clean image URL if present
      const imageUrl = item.image ? (typeof item.image === 'string' ? item.image : item.image.url) : null;
      const cleanedImage = imageUrl && !imageUrl.startsWith('blob:') ? imageUrl : null;

      return {
        name: item.name ?? '',
        role: item.role ?? '',
        image: cleanedImage,
        bio: item.bio ?? '',
      };
    }),
    isActive: apiLeadership.isActive ?? true,
    order: apiLeadership.order ?? 0,
  };
};

/**
 * Process Location Section
 */
const processLocationSection = (apiLocation) => {
  if (!apiLocation) return null;

  // Process areas - handle both string and object formats, also check items field
  const processAreas = () => {
    // Check areas field first
    if (apiLocation.areas && Array.isArray(apiLocation.areas) && apiLocation.areas.length > 0) {
      return apiLocation.areas.map(area => {
        if (typeof area === 'string') {
          return area;
        }
        return area.name || area;
      });
    }
    // Also check items field (for backward compatibility)
    if (apiLocation.items && Array.isArray(apiLocation.items) && apiLocation.items.length > 0) {
      return apiLocation.items.map(item => {
        if (typeof item === 'string') {
          return item;
        }
        return item.name || item;
      });
    }
    return [];
  };

  // Get images array and clean invalid URLs
  const getImages = () => {
    if (apiLocation.images && Array.isArray(apiLocation.images) && apiLocation.images.length > 0) {
      return cleanImages(apiLocation.images);
    }
    return [];
  };

  return {
    sectionId: apiLocation.sectionId || 'location',
    title: ensureString(apiLocation.title) || '',
    description: ensureString(apiLocation.description) || ensureString(apiLocation.content?.description) || '',
    visitLabel: apiLocation.visitLabel || 'Visit Us',
    mapEmbedUrl: apiLocation.mapEmbedUrl || '',
    address: {
      street: ensureString(apiLocation.address?.street) || '',
      city: ensureString(apiLocation.address?.city) || '',
    },
    phone: ensureString(apiLocation.phone) || '',
    tollFree: ensureString(apiLocation.tollFree) || '',
    areas: processAreas(),
    images: getImages(),
    isActive: apiLocation.isActive ?? true,
    order: apiLocation.order ?? 0,
  };
};

/**
 * Process Why Choose Section
 */
const processWhyChooseSection = (apiWhyChoose) => {
  if (!apiWhyChoose?.items || apiWhyChoose.items.length === 0) {
    return null;
  }

  // Get images array and clean invalid URLs
  const getImages = () => {
    if (apiWhyChoose.images && Array.isArray(apiWhyChoose.images) && apiWhyChoose.images.length > 0) {
      return cleanImages(apiWhyChoose.images);
    }
    return [];
  };

  return {
    sectionId: apiWhyChoose.sectionId || 'whyChoose',
    title: ensureString(apiWhyChoose.title) || '',
    subtitle: ensureString(apiWhyChoose.subtitle) || '',
    items: apiWhyChoose.items.map((item) => {
      // Handle both string and object formats
      if (typeof item === 'string') {
        return { title: item };
      }
      return {
        icon: item.icon || null,
        title: item.title ?? '',
        description: item.description ?? '',
      };
    }),
    images: getImages(),
    isActive: apiWhyChoose.isActive ?? true,
    order: apiWhyChoose.order ?? 0,
  };
};

/**
 * Process CTA Section
 */
const processCtaSection = (apiCta) => {
  if (!apiCta) return null;

  const getButtons = () => {
    if (apiCta.buttons && Array.isArray(apiCta.buttons) && apiCta.buttons.length > 0) {
      // Accept buttons that have text (even if link is empty, default to '#')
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

  // Get contactEmail and contactName from root level or content field
  const getContactEmail = () => {
    return ensureString(apiCta.contactEmail) || ensureString(apiCta.content?.contactEmail) || '';
  };

  const getContactName = () => {
    return ensureString(apiCta.contactName) || ensureString(apiCta.content?.contactName) || '';
  };

  return {
    sectionId: apiCta.sectionId || 'cta',
    title: ensureString(apiCta.title) || '',
    description: ensureString(apiCta.description) || '',
    buttons: getButtons(),
    contactEmail: getContactEmail(),
    contactName: getContactName(),
    isActive: apiCta.isActive ?? true,
    order: apiCta.order ?? 0,
  };
};

export { iconMap };
export default useAboutData;