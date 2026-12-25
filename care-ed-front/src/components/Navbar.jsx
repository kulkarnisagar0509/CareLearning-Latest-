import { useState, useRef, useEffect } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Menu, X, Phone, Mail, ChevronRight, ChevronDown, Globe } from 'lucide-react'
import logo from '../assets/images/logo.png'
import useGlobalData from '../hooks/useGlobalData'
import useCareEdData from '../hooks/useCareEdData'
import { useInternationalStudentsNav } from '../hooks/useInternationalStudents'
import { getEffectiveCategories } from '../data/programCategories'

function Navbar() {
  const [isOpen, setIsOpen] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [programsDropdownOpen, setProgramsDropdownOpen] = useState(false)
  const headerRef = useRef(null)

  // Close any open dropdown when the user clicks outside the navbar.
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setProgramsDropdownOpen(false)
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const { navbarSection, brandingSection, contactSection, loading } = useGlobalData()
  const { pages: intlPages, loading: intlLoading } = useInternationalStudentsNav()
  const { programsSection, loading: programsLoading } = useCareEdData()

  // Existing programs (dynamic) grouped by category for the Programs nav dropdown.
  // Every program is bucketed into one of the 5 known categories; anything
  // missing/unknown falls into 'Other' so the navbar always shows 5 columns.
  const programItems = (programsSection?.items || [])
    .filter((it) => it?.id?.trim() && it?.title)
    .map((it) => ({
      name: it.title,
      path: `/care-ed/${encodeURIComponent(it.id.trim())}`,
      category: it.category || 'Other',
    }))

  const programsByCategory = getEffectiveCategories(programsSection?.categories).map((cat) => ({
    ...cat,
    links: programItems.filter((p) => p.category === cat.value),
  }))

  // Safety net: programs whose category isn't a column anymore (e.g. a category
  // was deleted by the admin, or legacy data) fold into an "Other" column so no
  // program ever disappears from the dropdown.
  const _matchedValues = new Set(programsByCategory.map((c) => c.value))
  const _unmatched = programItems.filter((p) => !_matchedValues.has(p.category))
  if (_unmatched.length > 0) {
    const otherIdx = programsByCategory.findIndex((c) => c.value === 'Other')
    if (otherIdx >= 0) {
      programsByCategory[otherIdx] = {
        ...programsByCategory[otherIdx],
        links: [...programsByCategory[otherIdx].links, ..._unmatched],
      }
    } else {
      programsByCategory.push({ value: 'Other', label: 'Other Programs', links: _unmatched })
    }
  }

  const hasPrograms = programItems.length > 0

  // Get contact info from dedicated contact section (single source of truth)
  // Fall back to navbar contactInfo for backward compatibility
  const contact = contactSection?.content || navbarSection?.content?.contactInfo || {}
  const tagline = navbarSection?.content?.tagline || ''

  // Contact info from dedicated section (single source of truth) — API only,
  // no static fallback literals. Empty until the API responds.
  const phone = contact.phone || ''
  const phoneLink = contact.phoneLink || '#'
  const email = contact.email || ''

  // Get logo from branding section with fallback to static import.
  // The static logo image is intentionally kept so the brand mark still shows
  // while the API loads (structural asset, not content).
  const logoUrl = brandingSection?.content?.logo?.url || logo

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'About', path: '/about' },
    { name: 'Programs', path: '/care-ed' },
    { name: 'Careers', path: '/careers' },
    { name: 'Contact', path: '/contact' },
  ]

  // International Students dropdown links - show all pages from API/static fallback
  const intlDropdownLinks = intlLoading ? [] : intlPages.map(page => ({
    name: page.title,
    path: `/international-students/${page.slug}`
  }))

  return (
    <header ref={headerRef} className="sticky top-0 z-50">
      {/* Top Bar */}
      <div className="bg-gradient-to-r from-primary-dark to-primary text-white py-2 hidden md:block">
        <div className="container-custom flex justify-between items-center text-sm">
          <div className="flex items-center gap-6">
            {phone && (
            <a href={phoneLink} className="flex items-center gap-2 hover:text-secondary-light transition-colors">
              <Phone size={14} />
              <span>{phone}</span>
            </a>
            )}
            {email && (
            <a
              href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 hover:text-secondary-light transition-colors"
            >
              <Mail size={14} />
              <span>{email}</span>
            </a>
            )}
          </div>
          {tagline && (
          <div className="flex items-center gap-2">
            <span className="text-secondary-light">●</span>
            <span>{tagline}</span>
          </div>
          )}
        </div>
      </div>

      {/* Main Nav */}
      <nav className="bg-white shadow-lg">
        <div
          className="container-custom relative"
          onMouseLeave={() => setProgramsDropdownOpen(false)}
        >
          <div className="flex justify-between items-center py-1">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-3 group" onMouseEnter={() => setProgramsDropdownOpen(false)}>
              <img src={logoUrl} alt="Care-ed Logo" className="w-14 md:w-20" />
            </Link>

            {/* Desktop Nav */}
            <div className="hidden lg:flex items-center gap-8">
              {navLinks.map((link) => {
                // Programs: render as a hover dropdown listing existing programs
                if (link.name === 'Programs') {
                  return (
                    <div
                      key={link.path}
                      onMouseEnter={() => setProgramsDropdownOpen(true)}
                    >
                      <NavLink
                        to={link.path}
                        onClick={() => setProgramsDropdownOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-1 font-medium transition-all relative py-2 ${isActive
                            ? 'text-secondary'
                            : 'text-gray-700 hover:text-secondary'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {link.name}
                            <ChevronDown size={16} className={`transition-transform ${programsDropdownOpen ? 'rotate-180' : ''}`} />
                            {isActive && (
                              <span className="absolute bottom-0 left-0 w-full h-0.5 bg-secondary rounded-full"></span>
                            )}
                          </>
                        )}
                      </NavLink>
                    </div>
                  )
                }

                return (
                  <NavLink
                    key={link.path}
                    to={link.path}
                    onMouseEnter={() => setProgramsDropdownOpen(false)}
                    className={({ isActive }) =>
                      `font-medium transition-all relative py-2 ${isActive
                        ? 'text-secondary'
                        : 'text-gray-700 hover:text-secondary'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {link.name}
                        {isActive && (
                          <span className="absolute bottom-0 left-0 w-full h-0.5 bg-secondary rounded-full"></span>
                        )}
                      </>
                    )}
                  </NavLink>
                )
              })}

              {/* International Students Dropdown */}
              <div
                className="relative"
                onMouseEnter={() => { setDropdownOpen(true); setProgramsDropdownOpen(false) }}
                onMouseLeave={() => setDropdownOpen(false)}
              >
                <button
                  className={`flex items-center gap-1 font-medium transition-all py-2 ${
                    dropdownOpen ? 'text-secondary' : 'text-gray-700 hover:text-secondary'
                  }`}
                >
                  <Globe size={18} />
                  International Students
                  <ChevronDown size={16} className={`transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {dropdownOpen && (
                  <div className="absolute top-full left-0 mt-0 w-72 bg-white rounded-lg shadow-xl border border-gray-100 py-2 z-50 max-h-[80vh] overflow-y-auto">
                    {/* <Link
                      to="/international-students"
                      className="block px-4 py-2 text-sm font-semibold text-primary hover:bg-secondary/10 transition-colors"
                    >
                      Overview
                    </Link> */}
                    <div className="border-t border-gray-100 my-1"></div>
                    {intlDropdownLinks.map((link) => (
                      <Link
                        key={link.path}
                        to={link.path}
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-secondary/10 hover:text-secondary transition-colors"
                      >
                        {link.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <Link
                to="/apply-now"
                onMouseEnter={() => setProgramsDropdownOpen(false)}
                className="inline-flex items-center gap-2 bg-gradient-to-r from-primary to-primary-dark hover:from-primary-dark hover:to-primary text-white px-6 py-3 rounded-full font-semibold transition-all shadow-lg shadow-primary/30 hover:shadow-xl"
              >
                Apply Now
                <ChevronRight size={18} />
              </Link>
            </div>

            {/* Mobile Menu Button */}
            <button
              className="lg:hidden p-2 text-primary hover:bg-gray-100 rounded-xl transition-colors"
              onClick={() => setIsOpen(!isOpen)}
              aria-label="Toggle menu"
            >
              {isOpen ? <X size={28} /> : <Menu size={28} />}
            </button>
          </div>

          {/* Programs mega-menu — rendered as a child of the nav container so the
              hover region (the row above + this panel) is contiguous and the
              dropdown doesn't close when the cursor travels from the link into it. */}
          {programsDropdownOpen && (
            <div className="hidden lg:block absolute left-0 right-0 top-full mt-0 bg-white shadow-2xl border-t-2 border-primary z-50">
              <div className="container-custom">
                <div className="px-2 py-6">
                  {programsLoading ? (
                    <div className="py-10 text-center text-sm text-gray-400">Loading programs…</div>
                  ) : !hasPrograms ? (
                    <div className="py-10 text-center text-sm text-gray-400">No programs yet</div>
                  ) : (
                    <div
                      className="grid gap-x-8 gap-y-8"
                      style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}
                    >
                      {programsByCategory.map((cat) => {
                        return (
                          <div key={cat.value} className="min-w-0">
                            <h4 className="text-sm font-bold uppercase tracking-wide text-primary mb-3 pb-2 border-b-2 border-secondary/40">
                              {cat.label}
                            </h4>
                            {cat.links.length === 0 ? (
                              <p className="px-1 py-1 text-xs text-gray-300">No programs yet</p>
                            ) : (
                              <ul className="space-y-1 max-h-[70vh] overflow-y-auto pr-1">
                                {cat.links.map((p) => (
                                  <li key={p.path}>
                                    <Link
                                      to={p.path}
                                      onClick={() => setProgramsDropdownOpen(false)}
                                      className="block text-sm text-gray-700 hover:text-secondary hover:translate-x-1 hover:bg-secondary/5 rounded-md px-2 py-1.5 transition-all"
                                    >
                                      {p.name}
                                    </Link>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Mobile Nav */}
          {isOpen && (
            <div className="lg:hidden py-6 border-t">
              <div className="flex flex-col gap-4">
                {navLinks.map((link) => {
                  // On mobile, Programs is a plain link to the all-programs
                  // page (/care-ed) where every program and category is listed.
                  // The expandable dropdown is desktop-only.
                  return (
                    <NavLink
                      key={link.path}
                      to={link.path}
                      onClick={() => setIsOpen(false)}
                      className={({ isActive }) =>
                        `font-medium py-3 px-4 rounded-xl transition-colors ${isActive
                          ? 'bg-secondary/10 text-secondary'
                          : 'text-gray-700 hover:bg-gray-100'
                        }`
                      }
                    >
                      {link.name}
                    </NavLink>
                  )
                })}

                {/* International Students - Mobile */}
                <div className="border-t border-gray-200 pt-4 mt-2">
                  <button
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                    className="flex items-center justify-between w-full font-medium py-3 px-4 rounded-xl text-gray-700 hover:bg-gray-100 transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <Globe size={18} />
                      International Students
                    </span>
                    <ChevronDown size={16} className={`transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {dropdownOpen && (
                    <div className="ml-4 mt-2 flex flex-col gap-1">
                      <Link
                        to="/international-students"
                        onClick={() => {
                          setIsOpen(false)
                          setDropdownOpen(false)
                        }}
                        className="text-sm py-2 px-4 font-medium text-primary hover:text-secondary hover:bg-secondary/5 rounded-lg transition-colors"
                      >
                        Overview
                      </Link>
                      {intlDropdownLinks.map((link) => (
                        <Link
                          key={link.path}
                          to={link.path}
                          onClick={() => {
                            setIsOpen(false)
                            setDropdownOpen(false)
                          }}
                          className="text-sm py-2 px-4 text-gray-600 hover:text-secondary hover:bg-secondary/5 rounded-lg transition-colors"
                        >
                          {link.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <Link
                  to="/apply-now"
                  onClick={() => setIsOpen(false)}
                  className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-primary to-primary-dark text-white px-6 py-4 rounded-full font-semibold transition-all mt-2"
                >
                  Apply Now
                  <ChevronRight size={18} />
                </Link>
              </div>
            </div>
          )}
        </div>
      </nav>
    </header>
  )
}

export default Navbar