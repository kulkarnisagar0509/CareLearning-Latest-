import { useState, useEffect, useCallback } from 'react';
import { pagesAPI } from '../services/api';
import { cleanImages } from '../utils/imageUtils';
import { processLink } from '../utils/email';

// Icon mapping for dynamic icons
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  MessageCircle
} from 'lucide-react';

const iconMap = {
  MapPin,
  Phone,
  Mail,
  Clock,
  MessageCircle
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
 * Custom hook for Contact page data.
 * Dynamic-only: returns API data or an error. No static fallback.
 * @returns {Object} - Section data + loading, error, fromApi, refetch
 */
export const useContactData = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [fromApi, setFromApi] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      console.log('[useContactData] Fetching contact page data...');
      const response = await pagesAPI.getPage('contact');

      if (response.success && response.data) {
        const sectionsMap = {};
        response.data.sections?.forEach(section => {
          if (section.isActive !== false) {
            sectionsMap[section.sectionId] = section;
          }
        });

        const apiData = {
          pageId: response.data.pageId,
          title: response.data.title,
          sections: sectionsMap,
          metadata: response.data.metadata
        };

        const processedData = processContactPageData(apiData);
        setData(processedData);
        setFromApi(true);
        console.log('[useContactData] ✅ Successfully loaded data from API');
      } else {
        throw new Error('Invalid response format');
      }
    } catch (err) {
      console.error('[useContactData] ❌ API fetch failed:', err.message);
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
 * Process Contact page sections from API data only.
 * Missing sections resolve to `null`; pages must null-guard their renders.
 */
const processContactPageData = (pageData) => {
  const apiSections = pageData?.sections || {};

  return {
    heroSection: processHeroSection(apiSections.hero),
    infoSection: processInfoSection(apiSections.info),
    hoursSection: processHoursSection(apiSections.hours),
    areasSection: processAreasSection(apiSections.areas),
    quickContactSection: processQuickContactSection(apiSections.quickContact),
    ctaSection: processCtaSection(apiSections.cta),
  };
};

/**
 * Process Hero Section
 */
const processHeroSection = (apiHero) => {
  if (!apiHero) return null;

  // Get images array and clean invalid URLs
  const getImages = () => {
    if (apiHero.images && Array.isArray(apiHero.images) && apiHero.images.length > 0) {
      return cleanImages(apiHero.images);
    }
    return [];
  };

  // Get buttons
  const getButtons = () => {
    if (apiHero.buttons && Array.isArray(apiHero.buttons) && apiHero.buttons.length > 0) {
      const validButtons = apiHero.buttons.filter(b => b && b.text);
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
 * Process Info Section (Contact Information)
 */
const processInfoSection = (apiInfo) => {
  if (!apiInfo?.items || apiInfo.items.length === 0) {
    return null;
  }

  return {
    sectionId: apiInfo.sectionId || 'info',
    title: ensureString(apiInfo.title) || '',
    items: apiInfo.items.map((item) => ({
      label: ensureString(item.label) || '',
      value: ensureString(item.value) || '',
      icon: item.icon || null,
      // Convert mailto: links to Gmail links
      link: processLink(item.link, item.value) || '#',
    })),
    isActive: apiInfo.isActive ?? true,
    order: apiInfo.order ?? 0,
  };
};

/**
 * Process Hours Section (Office Hours)
 */
const processHoursSection = (apiHours) => {
  if (!apiHours?.items || apiHours.items.length === 0) {
    return null;
  }

  return {
    sectionId: apiHours.sectionId || 'hours',
    title: ensureString(apiHours.title) || '',
    items: apiHours.items.map((item) => ({
      days: ensureString(item.days) || '',
      hours: ensureString(item.hours) || '',
    })),
    isActive: apiHours.isActive ?? true,
    order: apiHours.order ?? 0,
  };
};

/**
 * Process Areas Section (Service Areas)
 */
const processAreasSection = (apiAreas) => {
  if (!apiAreas?.items || apiAreas.items.length === 0) {
    return null;
  }

  return {
    sectionId: apiAreas.sectionId || 'areas',
    title: ensureString(apiAreas.title) || '',
    description: ensureString(apiAreas.description) || '',
    items: apiAreas.items.map((item) => ({
      name: ensureString(item.name) || '',
    })),
    isActive: apiAreas.isActive ?? true,
    order: apiAreas.order ?? 0,
  };
};

/**
 * Process Quick Contact Section
 */
const processQuickContactSection = (apiQuickContact) => {
  if (!apiQuickContact?.items || apiQuickContact.items.length === 0) {
    return null;
  }

  return {
    sectionId: apiQuickContact.sectionId || 'quickContact',
    title: ensureString(apiQuickContact.title) || '',
    description: ensureString(apiQuickContact.description) || '',
    items: apiQuickContact.items.map((item) => ({
      icon: item.icon || null,
      title: ensureString(item.title) || '',
      subtitle: ensureString(item.subtitle) || '',
      value: ensureString(item.value) || '',
      // Convert mailto: links to Gmail links
      link: processLink(item.link, item.value) || '#',
    })),
    isActive: apiQuickContact.isActive ?? true,
    order: apiQuickContact.order ?? 0,
  };
};

/**
 * Process CTA Section
 */
const processCtaSection = (apiCta) => {
  if (!apiCta) return null;

  const getButtons = () => {
    if (apiCta.buttons && Array.isArray(apiCta.buttons) && apiCta.buttons.length > 0) {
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

  return {
    sectionId: apiCta.sectionId || 'cta',
    title: ensureString(apiCta.title) || '',
    description: ensureString(apiCta.description) || '',
    buttons: getButtons(),
    isActive: apiCta.isActive ?? true,
    order: apiCta.order ?? 0,
  };
};

export { iconMap };
export default useContactData;