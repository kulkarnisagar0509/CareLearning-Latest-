import { useState, useEffect, useCallback } from 'react';
import { pagesAPI } from '../services/api';

const CACHE_KEY = 'careed_global_data';
const CACHE_TIMESTAMP_KEY = 'careed_global_data_ts';
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Helper function to convert object-like strings back to proper strings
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
 * Save processed global data to localStorage cache
 */
const saveToCache = (data) => {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
    localStorage.setItem(CACHE_TIMESTAMP_KEY, Date.now().toString());
  } catch (e) {
    console.warn('[useGlobalData] Failed to cache data:', e.message);
  }
};

/**
 * Load processed global data from localStorage cache
 * Returns null if cache is missing or expired
 */
const loadFromCache = () => {
  try {
    const timestamp = localStorage.getItem(CACHE_TIMESTAMP_KEY);
    if (!timestamp) return null;

    const age = Date.now() - parseInt(timestamp, 10);
    if (age > CACHE_DURATION) {
      localStorage.removeItem(CACHE_KEY);
      localStorage.removeItem(CACHE_TIMESTAMP_KEY);
      return null;
    }

    const cached = localStorage.getItem(CACHE_KEY);
    if (!cached) return null;

    return JSON.parse(cached);
  } catch (e) {
    console.warn('[useGlobalData] Failed to read cache:', e.message);
    return null;
  }
};

/**
 * Custom hook for Global settings (navbar, footer).
 * Dynamic-only: returns API data (or cached API data) or an error. No static
 * fallback — the navbar/footer render a minimal state until the API responds.
 * @returns {Object} - { brandingSection, navbarSection, footerSection, contactSection, loading, error, fromApi, refetch }
 */
export const useGlobalData = () => {
  const [data, setData] = useState(() => {
    // Initialize from cache synchronously so logo/navbar don't flash on
    // return visits. The cache only ever holds API data (saved on success),
    // never static content. On a first visit with no cache, data is null and
    // the navbar/footer render a loading state until the API responds.
    const cached = loadFromCache();
    if (cached) {
      console.log('[useGlobalData] ✅ Loaded from cache (instant)');
      return { ...cached, fromCache: true };
    }
    return null;
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [fromApi, setFromApi] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      console.log('[useGlobalData] Fetching global settings...');
      const response = await pagesAPI.getPage('global');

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

        const processedData = processGlobalData(apiData);
        setData({ ...processedData, fromCache: false });
        setFromApi(true);

        // Cache the fresh API data for instant load next time
        saveToCache(processedData);

        console.log('[useGlobalData] ✅ Successfully loaded data from API');
      } else {
        throw new Error('Invalid response format');
      }
    } catch (err) {
      console.error('[useGlobalData] ❌ API fetch failed:', err.message);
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
 * Process global sections from API data only.
 * Missing sections resolve to `null`; Navbar/Footer must null-guard.
 */
const processGlobalData = (pageData) => {
  const apiSections = pageData?.sections || {};

  // Process contact section first so we can derive address for footer
  const contactSection = processContactSection(apiSections.contact);

  return {
    brandingSection: processBrandingSection(apiSections.branding),
    navbarSection: processNavbarSection(apiSections.navbar),
    footerSection: processFooterSection(apiSections.footer, contactSection),
    contactSection,
  };
};

/**
 * Process Branding Section
 */
const processBrandingSection = (apiBranding) => {
  if (!apiBranding) return null;

  return {
    sectionId: ensureString(apiBranding.sectionId) || 'branding',
    title: ensureString(apiBranding.title) || '',
    content: {
      siteName: ensureString(apiBranding.content?.siteName) || '',
      logo: {
        url: ensureString(apiBranding.content?.logo?.url) || '',
        alt: ensureString(apiBranding.content?.logo?.alt) || 'Logo',
        publicId: ensureString(apiBranding.content?.logo?.publicId) || '',
      },
      logoLight: {
        url: ensureString(apiBranding.content?.logoLight?.url) || '',
        alt: ensureString(apiBranding.content?.logoLight?.alt) || 'Logo Light',
        publicId: ensureString(apiBranding.content?.logoLight?.publicId) || '',
      },
      favicon: {
        url: ensureString(apiBranding.content?.favicon?.url) || '',
        publicId: ensureString(apiBranding.content?.favicon?.publicId) || '',
      },
    },
    isActive: apiBranding.isActive ?? true,
    order: apiBranding.order ?? 0,
  };
};

/**
 * Process Navbar Section
 */
const processNavbarSection = (apiNavbar) => {
  if (!apiNavbar) return null;

  return {
    sectionId: ensureString(apiNavbar.sectionId) || 'navbar',
    title: ensureString(apiNavbar.title) || '',
    content: {
      links: apiNavbar.content?.links || [],
      ctaButton: apiNavbar.content?.ctaButton || {},
      contactInfo: {
        phone: ensureString(apiNavbar.content?.contactInfo?.phone) || '',
        email: ensureString(apiNavbar.content?.contactInfo?.email) || '',
      },
      tagline: ensureString(apiNavbar.content?.tagline) || '',
    },
    isActive: apiNavbar.isActive ?? true,
    order: apiNavbar.order ?? 0,
  };
};

/**
 * Process Footer Section - derives address from contactSection (single source of truth)
 */
const processFooterSection = (apiFooter, contactSection) => {
  if (!apiFooter) return null;

  // Derive address from contact section (single source of truth)
  const contactAddress = contactSection?.content?.address?.full || '';

  return {
    sectionId: ensureString(apiFooter.sectionId) || 'footer',
    title: ensureString(apiFooter.title) || '',
    content: {
      companyInfo: {
        name: ensureString(apiFooter.content?.companyInfo?.name) || '',
        description: ensureString(apiFooter.content?.companyInfo?.description) || '',
        address: contactAddress || ensureString(apiFooter.content?.companyInfo?.address) || '',
      },
      quickLinks: apiFooter.content?.quickLinks || [],
      programs: apiFooter.content?.programs || [],
      socialLinks: apiFooter.content?.socialLinks || [],
      contactInfo: {
        phone: ensureString(apiFooter.content?.contactInfo?.phone) || '',
        email: ensureString(apiFooter.content?.contactInfo?.email) || '',
        address: contactAddress || ensureString(apiFooter.content?.contactInfo?.address) || '',
      },
      copyright: ensureString(apiFooter.content?.copyright) || '',
      privacyLink: ensureString(apiFooter.content?.privacyLink) || '/privacy',
      termsLink: ensureString(apiFooter.content?.termsLink) || '/terms',
    },
    isActive: apiFooter.isActive ?? true,
    order: apiFooter.order ?? 0,
  };
};

/**
 * Process Contact Section - Single source of truth for all contact info
 */
const processContactSection = (apiContact) => {
  if (!apiContact) return null;

  return {
    sectionId: ensureString(apiContact.sectionId) || 'contact',
    title: ensureString(apiContact.title) || '',
    content: {
      phone: ensureString(apiContact.content?.phone) || '',
      phoneLink: ensureString(apiContact.content?.phoneLink) || '',
      tollFree: ensureString(apiContact.content?.tollFree) || '',
      email: ensureString(apiContact.content?.email) || '',
      emailSecondary: ensureString(apiContact.content?.emailSecondary) || '',
      contactPersonName: ensureString(apiContact.content?.contactPersonName) || '',
      address: {
        street: ensureString(apiContact.content?.address?.street) || '',
        city: ensureString(apiContact.content?.address?.city) || '',
        province: ensureString(apiContact.content?.address?.province) || '',
        postalCode: ensureString(apiContact.content?.address?.postalCode) || '',
        full: ensureString(apiContact.content?.address?.full) || '',
      },
      serviceAreas: apiContact.content?.serviceAreas || [],
    },
    isActive: apiContact.isActive ?? true,
    order: apiContact.order ?? 0,
  };
};

export default useGlobalData;