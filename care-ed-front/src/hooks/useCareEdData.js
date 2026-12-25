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
  Activity,
  Phone,
  // Healthcare
  HeartPulse,
  Stethoscope,
  Syringe,
  Pill,
  Brain,
  ShieldPlus,
  Cross,
  // Language
  Languages,
  Globe,
  MessageSquare,
  MessagesSquare,
  Mic,
  // Construction
  HardHat,
  Hammer,
  Wrench,
  Ruler,
  Drill,
  Building2,
  PaintRoller,
  Pickaxe,
  Truck,
  // Education
  School,
  Library,
  PencilRuler,
  NotebookPen,
  ClipboardCheck,
  Lightbulb,
  // Other
  Package,
  Flag,
  Layers,
  Grid,
  Compass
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
  Activity,
  Phone,
  HeartPulse,
  Stethoscope,
  Syringe,
  Pill,
  Brain,
  ShieldPlus,
  Cross,
  Languages,
  Globe,
  MessageSquare,
  MessagesSquare,
  Mic,
  HardHat,
  Hammer,
  Wrench,
  Ruler,
  Drill,
  Building2,
  PaintRoller,
  Pickaxe,
  Truck,
  School,
  Library,
  PencilRuler,
  NotebookPen,
  ClipboardCheck,
  Lightbulb,
  Package,
  Flag,
  Layers,
  Grid,
  Compass
};

// Helper to get icon component
const getIcon = (iconName) => iconMap[iconName] || Award;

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
 * Custom hook for CareEd (Programs) page data.
 * Dynamic-only: returns API data or an error. No static fallback.
 * @returns {Object} - Section data + loading, error, fromApi, refetch
 */
export const useCareEdData = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [fromApi, setFromApi] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      console.log('[useCareEdData] Fetching care-ed page data...');
      const response = await pagesAPI.getPage('care-ed');

      if (response.success && response.data) {
        const sectionsMap = {};
        response.data.sections?.forEach(section => {
          if (section.isActive !== false) {
            // Only add if not already present (keep first occurrence)
            if (!sectionsMap[section.sectionId]) {
              sectionsMap[section.sectionId] = section;
            }
          }
        });

        const apiData = {
          pageId: response.data.pageId,
          title: response.data.title,
          sections: sectionsMap,
          metadata: response.data.metadata
        };

        const processedData = processCareEdPageData(apiData);
        setData(processedData);
        setFromApi(true);
        console.log('[useCareEdData] ✅ Successfully loaded data from API');
      } else {
        throw new Error('Invalid response format');
      }
    } catch (err) {
      console.error('[useCareEdData] ❌ API fetch failed:', err.message);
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
 * Process CareEd page sections from API data only.
 * Missing sections resolve to `null`; pages must null-guard their renders.
 */
const processCareEdPageData = (pageData) => {
  const apiSections = pageData?.sections || {};

  return {
    heroSection: processHeroSection(apiSections.hero),
    introSection: processIntroSection(apiSections.intro),
    programsSection: processProgramsSection(apiSections.programs),
    workshopsSection: processWorkshopsSection(apiSections.workshops),
    accreditationsSection: processAccreditationsSection(apiSections.accreditations),
    instructorsSection: processInstructorsSection(apiSections.instructors),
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

  return {
    sectionId: apiHero.sectionId || 'hero',
    title: ensureString(apiHero.title) || '',
    subtitle: ensureString(apiHero.subtitle) || '',
    description: ensureString(apiHero.description) || '',
    badge: apiHero.badge || null,
    images: getImages(),
    isActive: apiHero.isActive ?? true,
    order: apiHero.order ?? 0,
  };
};

/**
 * Process Intro Section
 */
const processIntroSection = (apiIntro) => {
  if (!apiIntro) return null;

  // Process stats
  const getStats = () => {
    if (apiIntro.stats && Array.isArray(apiIntro.stats) && apiIntro.stats.length > 0) {
      return apiIntro.stats.map((stat) => ({
        number: stat.number ?? 0,
        suffix: stat.suffix ?? '',
        label: stat.label ?? '',
      }));
    }
    return [];
  };

  // Get images array and clean invalid URLs
  const getImages = () => {
    if (apiIntro.images && Array.isArray(apiIntro.images) && apiIntro.images.length > 0) {
      return cleanImages(apiIntro.images);
    }
    return [];
  };

  return {
    sectionId: apiIntro.sectionId || 'intro',
    title: ensureString(apiIntro.title) || '',
    description: ensureString(apiIntro.description) || '',
    content: ensureString(apiIntro.content) || '',
    stats: getStats(),
    images: getImages(),
    isActive: apiIntro.isActive ?? true,
    order: apiIntro.order ?? 0,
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
    categories: Array.isArray(apiPrograms.categories) ? apiPrograms.categories : null,
    // Programs disabled in the admin panel (enabled === false) stay saved in
    // the database but are hidden from the public site.
    items: apiPrograms.items
      .filter((item) => item?.enabled !== false)
      .map((item) => ({
      id: item.id ?? '',
      icon: item.icon || null,
      title: item.title ?? '',
      description: item.description ?? '',
      duration: item.duration ?? '',
      price: item.price ?? '',
      certification: item.certification ?? '',
      category: item.category ?? 'Other',
      features: item.features?.length > 0 ? item.features : [],
      prerequisites: item.prerequisites?.length > 0 ? item.prerequisites : [],
    })),
    isActive: apiPrograms.isActive ?? true,
    order: apiPrograms.order ?? 0,
  };
};

/**
 * Process Workshops Section
 */
const processWorkshopsSection = (apiWorkshops) => {
  if (!apiWorkshops?.items || apiWorkshops.items.length === 0) {
    return null;
  }

  return {
    sectionId: apiWorkshops.sectionId || 'workshops',
    title: ensureString(apiWorkshops.title) || '',
    subtitle: ensureString(apiWorkshops.subtitle) || '',
    items: apiWorkshops.items.map((item) => ({
      id: item.id ?? '',
      title: item.title ?? '',
      description: item.description ?? '',
      duration: item.duration ?? '',
    })),
    isActive: apiWorkshops.isActive ?? true,
    order: apiWorkshops.order ?? 0,
  };
};

/**
 * Process Accreditations Section
 */
const processAccreditationsSection = (apiAccreditations) => {
  if (!apiAccreditations?.items || apiAccreditations.items.length === 0) {
    return null;
  }

  return {
    sectionId: apiAccreditations.sectionId || 'accreditations',
    title: ensureString(apiAccreditations.title) || '',
    subtitle: ensureString(apiAccreditations.subtitle) || '',
    items: apiAccreditations.items.map((item) => ({
      name: item.name ?? '',
      description: item.description ?? '',
    })),
    isActive: apiAccreditations.isActive ?? true,
    order: apiAccreditations.order ?? 0,
  };
};

/**
 * Process Instructors Section
 */
const processInstructorsSection = (apiInstructors) => {
  if (!apiInstructors) return null;

  // Get images array and clean invalid URLs
  const getImages = () => {
    if (apiInstructors.images && Array.isArray(apiInstructors.images) && apiInstructors.images.length > 0) {
      return cleanImages(apiInstructors.images);
    }
    return [];
  };

  return {
    sectionId: apiInstructors.sectionId || 'instructors',
    title: ensureString(apiInstructors.title) || '',
    description: ensureString(apiInstructors.description) || '',
    features: apiInstructors.features?.length > 0 ? apiInstructors.features : [],
    images: getImages(),
    isActive: apiInstructors.isActive ?? true,
    order: apiInstructors.order ?? 0,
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

export { iconMap, getIcon };
export default useCareEdData;