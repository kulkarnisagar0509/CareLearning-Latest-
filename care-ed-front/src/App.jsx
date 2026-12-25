import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import ScrollToTop from './components/ScrollToTop'
import { AuthProvider } from './context/AuthContext'
import { lazy, Suspense, useEffect } from 'react'
import useGlobalData from './hooks/useGlobalData'

// Public pages
import Home from './pages/Home'
import About from './pages/About'
import Services from './pages/Services'
import ServiceDetail from './pages/ServiceDetail'
import CareEd from './pages/CareEd'
import ProgramDetail from './pages/ProgramDetail'
import Careers from './pages/Careers'
import CareerServiceDetail from './pages/CareerServiceDetail'
import Contact from './pages/Contact'
import ApplyNow from './pages/ApplyNow'
import { PrivacyPolicy, TermsOfService } from './pages/LegalPages'
import InternationalStudents from './pages/InternationalStudents'
import InternationalStudentDetail from './pages/InternationalStudentDetail'
import EventDetail from './pages/EventDetail'

// Admin pages are loaded on demand so public visitors never download them
const AdminLogin = lazy(() => import('./admin/AdminLogin'))
const AdminLayout = lazy(() => import('./admin/AdminLayout'))
const AdminDashboard = lazy(() => import('./admin/AdminDashboard'))
const PageEditor = lazy(() => import('./admin/pages/PageEditor'))
const ContactsPage = lazy(() => import('./admin/pages/ContactsPage'))
const MediaLibrary = lazy(() => import('./admin/pages/MediaLibrary'))
const GlobalSettings = lazy(() => import('./admin/pages/GlobalSettings'))
const LegalPageEditor = lazy(() => import('./admin/pages/LegalPageEditor'))
const InternationalStudentsManager = lazy(() => import('./admin/pages/InternationalStudentsManager'))
const ApplicationsPage = lazy(() => import('./admin/pages/ApplicationsPage'))
const EmailSettings = lazy(() => import('./admin/pages/EmailSettings'))
const EventsList = lazy(() => import('./admin/pages/EventsList'))
const EventEditor = lazy(() => import('./admin/pages/EventEditor'))
const EventRegistrations = lazy(() => import('./admin/pages/EventRegistrations'))

const AdminFallback = () => (
  <div className="flex items-center justify-center min-h-[50vh]">
    <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
)

// Component to update favicon dynamically
const FaviconUpdater = () => {
  const { brandingSection } = useGlobalData()

  useEffect(() => {
    if (brandingSection?.content?.favicon?.url) {
      // Find existing favicon link or create new one
      let link = document.querySelector("link[rel~='icon']")
      if (!link) {
        link = document.createElement('link')
        link.rel = 'icon'
        document.head.appendChild(link)
      }
      link.href = brandingSection.content.favicon.url
    }
  }, [brandingSection?.content?.favicon?.url])

  return null
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <ScrollToTop />
        <FaviconUpdater />
        <Suspense fallback={<AdminFallback />}>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="about" element={<About />} />
            <Route path="services" element={<Services />} />
            <Route path="services/:slug" element={<ServiceDetail />} />
            <Route path="care-ed" element={<CareEd />} />
            <Route path="care-ed/:programId" element={<ProgramDetail />} />
            <Route path="careers" element={<Careers />} />
            <Route path="careers/services/:serviceId" element={<CareerServiceDetail />} />
            <Route path="contact" element={<Contact />} />
            <Route path="apply-now" element={<ApplyNow />} />
            {/* <Route path="international-students" element={<InternationalStudents />} /> */}
            <Route path="international-students/:slug" element={<InternationalStudentDetail />} />
            <Route path="events/:slug" element={<EventDetail />} />
            <Route path="privacy-policy" element={<PrivacyPolicy />} />
            <Route path="terms-of-service" element={<TermsOfService />} />
          </Route>

          {/* Admin login route */}
          <Route path="/admin/login" element={<AdminLogin />} />

          {/* Admin panel routes */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="pages/:pageId" element={<PageEditor />} />
            <Route path="pages/legal/:pageType" element={<LegalPageEditor />} />
            <Route path="international-students" element={<InternationalStudentsManager />} />
            <Route path="settings" element={<GlobalSettings />} />
            <Route path="email-settings" element={<EmailSettings />} />
            <Route path="media" element={<MediaLibrary />} />
            <Route path="contacts" element={<ContactsPage />} />
            <Route path="applications" element={<ApplicationsPage />} />
            <Route path="events" element={<EventsList />} />
            <Route path="events/new" element={<EventEditor />} />
            <Route path="events/:id" element={<EventEditor />} />
            <Route path="events/:id/registrations" element={<EventRegistrations />} />
          </Route>
        </Routes>
        </Suspense>
      </Router>
    </AuthProvider>
  )
}

export default App