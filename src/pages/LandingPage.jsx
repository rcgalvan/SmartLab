import { useState, useEffect, useRef } from "react";
import { useAuth } from "../hooks/useAuth";
import { useRouter } from "../hooks/useRouter";
import { ROUTES, getHomeRouteForRole } from "../routes/routeConfig";
import STILogo from "../components/common/STILogo";
import "./landingPage.css";

export default function LandingPage() {
  const { user } = useAuth();
  const { navigate } = useRouter();
  const [activeFaq, setActiveFaq] = useState(null);
  const [activeSection, setActiveSection] = useState("home");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const isManualScrollRef = useRef(false);
  const scrollTimeoutRef = useRef(null);

  // Dynamic scroll-spy to activate navigation link matching current viewport section (HemoPatH-style)
  useEffect(() => {
    const sections = ["home", "features", "autonomous", "manuals", "roles", "helpdesk", "faq"];

    let rafId = null;
    let ticking = false;

    const handleScroll = () => {
      if (ticking) return;
      ticking = true;

      rafId = window.requestAnimationFrame(() => {
        const scrollPos = window.scrollY;
        setIsScrolled(scrollPos > 10);

        if (!isManualScrollRef.current) {
          const windowHeight = window.innerHeight;
          const documentHeight = document.documentElement.scrollHeight;

          // 1. If at or near bottom of page, highlight the FAQ section
          if (scrollPos + windowHeight >= documentHeight - 60) {
            setActiveSection("faq");
          } else if (scrollPos < 100) {
            // 2. If at or near top of page, highlight Home
            setActiveSection("home");
          } else {
            // 3. Highlight currently focused section below the 72px sticky header
            const navOffset = 76;
            let currentSection = "home";

            for (const sectionId of sections) {
              const el = document.getElementById(sectionId);
              if (el) {
                const rect = el.getBoundingClientRect();
                if (rect.top <= navOffset + 80 && rect.bottom > navOffset + 20) {
                  currentSection = sectionId;
                  break;
                }
              }
            }
            setActiveSection(currentSection);
          }
        }
        ticking = false;
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    // Defer initial calculation until after initial render to avoid layout thrashing during paint
    const timer = setTimeout(handleScroll, 100);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
      clearTimeout(timer);
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
    };
  }, []);

  const handleNavClick = (sectionId, e) => {
    if (e) e.preventDefault();
    setActiveSection(sectionId);
    setMobileMenuOpen(false);

    // Lock scroll-spy updates while smooth scroll is taking place so active indicator does not flicker or jump
    isManualScrollRef.current = true;
    if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);

    const element = document.getElementById(sectionId);
    if (element) {
      const navOffset = 76;
      const elementPosition = element.getBoundingClientRect().top + window.pageYOffset;
      window.scrollTo({
        top: Math.max(0, elementPosition - navOffset),
        behavior: "smooth"
      });
    }

    // Release lock once smooth scrolling has completed
    scrollTimeoutRef.current = setTimeout(() => {
      isManualScrollRef.current = false;
    }, 850);
  };

  const toggleFaq = (index) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  const handlePortalLogin = () => {
    if (user) {
      navigate(getHomeRouteForRole(user.role));
    } else {
      navigate(ROUTES.LOGIN);
    }
  };

  const handleSignup = () => {
    navigate(ROUTES.SIGNUP);
  };

  const faqs = [
    {
      q: "What is SMARTLAB LMS and who can access it?",
      a: "SMARTLAB is the official laboratory learning management system for STI West Negros University College of Information and Communications Technology (CICT). It serves Super Admins, Department Admins, Instructors, and Students for managing subjects, topics, laboratory procedures, and grading."
    },
    {
      q: "How do I access my laboratory manual as a student?",
      a: "Once enrolled in a subject with your instructor's enrollment key, you can view, interact with, and download student-version lab manuals (.docx and .pdf). Student versions contain all instructions, pre-lab, in-lab, and post-lab activities without the instructor answer keys."
    },
    {
      q: "How does the dual-version lab manual system work for instructors?",
      a: "Instructors generate laboratory manuals containing learning objectives, hands-on procedures, verification rubrics, and answer keys. The system exports two distinct documents: an Instructor Version with complete solutions and teaching notes, and a clean Student Version without answers."
    },
    {
      q: "How do students register an account?",
      a: "Students can click 'Join as Student' or 'Sign Up', provide their full name, email, student ID, and secure password. All credentials are verified and hashed securely via Firebase Authentication."
    },
    {
      q: "What is STI West Negros University's Autonomous Status?",
      a: "STI West Negros University is officially designated as an Autonomous Higher Education Institution by the Commission on Higher Education (CHED), representing the highest standard of academic excellence, research, and modern institutional governance in Western Visayas."
    }
  ];

  return (
    <div className="lp-container">
      {/* 1. TOP NAVIGATION BAR (HemoPatH Minimalist & Clean Sticky Layout) */}
      <header className={`lp-navbar ${isScrolled ? "scrolled" : ""}`}>
        <div className="lp-navbar-inner">
          {/* Far-Left: STI & CICT Logos side-by-side + SMARTLAB branding */}
          <div className="lp-brand" onClick={(e) => handleNavClick("home", e)}>
            <div className="lp-brand-logo-wrap">
              <STILogo size={38} variant="sti" />
              <STILogo size={36} variant="cict" />
            </div>
            <div className="lp-brand-text">
              <div className="lp-brand-title">
                SMARTLAB
                <span className="lp-brand-badge">LMS</span>
              </div>
              <span className="lp-brand-subtitle">STI West Negros University • CICT</span>
            </div>
          </div>

          {/* Desktop Navigation Links in a Single Horizontal Line */}
          <nav className="lp-nav">
            <ul className="lp-nav-links">
              <li>
                <a
                  href="#home"
                  onClick={(e) => handleNavClick("home", e)}
                  className={`lp-nav-link ${activeSection === "home" ? "active" : ""}`}
                >
                  Home
                </a>
              </li>
              <li>
                <a
                  href="#features"
                  onClick={(e) => handleNavClick("features", e)}
                  className={`lp-nav-link ${activeSection === "features" ? "active" : ""}`}
                >
                  Features
                </a>
              </li>
              <li>
                <a
                  href="#autonomous"
                  onClick={(e) => handleNavClick("autonomous", e)}
                  className={`lp-nav-link ${activeSection === "autonomous" ? "active" : ""}`}
                >
                  Autonomous Status
                </a>
              </li>
              <li>
                <a
                  href="#manuals"
                  onClick={(e) => handleNavClick("manuals", e)}
                  className={`lp-nav-link ${activeSection === "manuals" ? "active" : ""}`}
                >
                  Lab Manuals
                </a>
              </li>
              <li>
                <a
                  href="#roles"
                  onClick={(e) => handleNavClick("roles", e)}
                  className={`lp-nav-link ${activeSection === "roles" ? "active" : ""}`}
                >
                  Portals
                </a>
              </li>
              <li>
                <a
                  href="#helpdesk"
                  onClick={(e) => handleNavClick("helpdesk", e)}
                  className={`lp-nav-link ${activeSection === "helpdesk" ? "active" : ""}`}
                >
                  Campus Helpdesk
                </a>
              </li>
              <li>
                <a
                  href="#faq"
                  onClick={(e) => handleNavClick("faq", e)}
                  className={`lp-nav-link ${activeSection === "faq" ? "active" : ""}`}
                >
                  FAQ
                </a>
              </li>
            </ul>
          </nav>

          {/* Far-Right: Action Buttons */}
          <div className="lp-nav-actions">
            {user ? (
              <button onClick={handlePortalLogin} className="lp-btn-user-dash">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
                My Dashboard ({user.role?.replace("_", " ").toUpperCase()}) →
              </button>
            ) : (
              <>
                {/* Outlined Button */}
                <button onClick={handleSignup} className="lp-btn-signup">
                  Join as Student
                </button>
                {/* Blue Pill Button with Lock Icon and Right Arrow */}
                <button onClick={handlePortalLogin} className="lp-btn-login">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  <span>Authorized User Login</span>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </button>
              </>
            )}

            {/* Mobile Hamburger Button */}
            <button
              className="lp-mobile-toggle"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              ) : (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lp-mobile-nav">
            <a href="#home" onClick={(e) => handleNavClick("home", e)} className={`lp-mobile-nav-link ${activeSection === "home" ? "active" : ""}`}>Home</a>
            <a href="#features" onClick={(e) => handleNavClick("features", e)} className={`lp-mobile-nav-link ${activeSection === "features" ? "active" : ""}`}>Features</a>
            <a href="#autonomous" onClick={(e) => handleNavClick("autonomous", e)} className={`lp-mobile-nav-link ${activeSection === "autonomous" ? "active" : ""}`}>Autonomous Status</a>
            <a href="#manuals" onClick={(e) => handleNavClick("manuals", e)} className={`lp-mobile-nav-link ${activeSection === "manuals" ? "active" : ""}`}>Lab Manuals</a>
            <a href="#roles" onClick={(e) => handleNavClick("roles", e)} className={`lp-mobile-nav-link ${activeSection === "roles" ? "active" : ""}`}>Portals</a>
            <a href="#helpdesk" onClick={(e) => handleNavClick("helpdesk", e)} className={`lp-mobile-nav-link ${activeSection === "helpdesk" ? "active" : ""}`}>Campus Helpdesk</a>
            <a href="#faq" onClick={(e) => handleNavClick("faq", e)} className={`lp-mobile-nav-link ${activeSection === "faq" ? "active" : ""}`}>FAQ</a>
            <div className="lp-mobile-nav-actions">
              <button onClick={handleSignup} className="lp-btn-signup" style={{ width: "100%" }}>Join as Student</button>
              <button onClick={handlePortalLogin} className="lp-btn-login" style={{ width: "100%" }}>Authorized User Login →</button>
            </div>
          </div>
        )}
      </header>

      {/* 2. HERO SECTION WITH 3RD PICTURE (CAMPUS PHOTO) AS BACKGROUND */}
      <section id="home" className="lp-hero">
        {/* Background photo of STI WNU Autonomous Campus */}
        <div className="lp-hero-bg" />
        {/* Smooth Gradient Overlay (Ref 2 style) */}
        <div className="lp-hero-overlay" />
        <div className="lp-hero-accent-glow" />

        <div className="lp-hero-content">
          <div className="lp-hero-left">
            {/* Eyebrow Tag */}
            <div className="lp-eyebrow">
              <span className="lp-eyebrow-dot" />
              CHED AUTONOMOUS UNIVERSITY • CICT SMARTLAB
            </div>

            {/* 3D "WELCOME STIers" Badge (Ref 1 Style) */}
            <div className="lp-welcome-badge-wrap">
              <div className="lp-welcome-badge">
                <span className="lp-welcome-badge-text">
                  WELCOME STIers
                </span>
                <span className="lp-slogan-highlight">★ BE MORE. BE STI.</span>
              </div>
            </div>

            {/* Large Bold Headline (Ref 2 Style) */}
            <h1 className="lp-hero-title">
              Transforming Laboratory Education &amp; Academic Management
            </h1>

            {/* Lead Description */}
            <p className="lp-hero-desc">
              Empowering STI West Negros University students, instructors, and administrators with intelligent laboratory manual generation, real-time hands-on procedure verification, and comprehensive syllabus-driven learning.
            </p>

            {/* Dual CTAs (Ref 2 Style) */}
            <div className="lp-hero-ctas">
              <button onClick={handlePortalLogin} className="lp-hero-btn-primary">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                  <polyline points="10 17 15 12 10 7" />
                  <line x1="15" y1="12" x2="3" y2="12" />
                </svg>
                {user ? "Go to Dashboard →" : "Authorized Portal Login →"}
              </button>

              {!user && (
                <button onClick={handleSignup} className="lp-hero-btn-secondary">
                  Student Registration / Enroll
                </button>
              )}
            </div>

            {/* Accreditations & Key Highlights */}
            <div className="lp-hero-tags">
              <div className="lp-tag-item">
                <span className="lp-tag-icon">🏛️</span>
                CHED Autonomous University
              </div>
              <div className="lp-tag-item">
                <span className="lp-tag-icon">💻</span>
                CICT Center of Excellence
              </div>
              <div className="lp-tag-item">
                <span className="lp-tag-icon">📄</span>
                Dual DOCX &amp; PDF Lab Manuals
              </div>
              <div className="lp-tag-item">
                <span className="lp-tag-icon">⚡</span>
                Firebase Real-Time Cloud Sync
              </div>
            </div>
          </div>

          {/* Right Floating Autonomous Showcase Card */}
          <div className="lp-hero-right">
            <div className="lp-campus-card">
              <div className="lp-campus-badge-header">
                <div className="lp-campus-badge-icon">🏛️</div>
                <div>
                  <div className="lp-campus-badge-title">STI West Negros University</div>
                  <div className="lp-campus-badge-sub">Autonomous Status Granted</div>
                </div>
              </div>
              <p className="lp-campus-card-text">
                Recognized by the Commission on Higher Education (CHED) for consistent academic excellence, state-of-the-art computer laboratories, and industry-aligned curricula.
              </p>
              <div className="lp-campus-stats-grid">
                <div className="lp-stat-box">
                  <div className="lp-stat-num">CICT</div>
                  <div className="lp-stat-label">College of IT &amp; CS</div>
                </div>
                <div className="lp-stat-box">
                  <div className="lp-stat-num">4 ROLES</div>
                  <div className="lp-stat-label">Unified Academic Portals</div>
                </div>
                <div className="lp-stat-box">
                  <div className="lp-stat-num">2 FILES</div>
                  <div className="lp-stat-label">Instructor &amp; Student Manuals</div>
                </div>
                <div className="lp-stat-box">
                  <div className="lp-stat-num">100%</div>
                  <div className="lp-stat-label">Firebase Cloud Verified</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. KEY HIGHLIGHTS STRIP */}
      <section className="lp-stats-strip">
        <div className="lp-stats-inner">
          <div className="lp-strip-stat">
            <div className="lp-strip-icon">🎓</div>
            <div>
              <div className="lp-strip-stat-title">CHED Autonomous</div>
              <div className="lp-strip-stat-desc">Highest institutional recognition in Region VI</div>
            </div>
          </div>
          <div className="lp-strip-stat">
            <div className="lp-strip-icon">🧪</div>
            <div>
              <div className="lp-strip-stat-title">Hands-On Labs</div>
              <div className="lp-strip-stat-desc">Pre-lab, in-lab &amp; post-lab structured workflows</div>
            </div>
          </div>
          <div className="lp-strip-stat">
            <div className="lp-strip-icon">📑</div>
            <div>
              <div className="lp-strip-stat-title">Answer Key Control</div>
              <div className="lp-strip-stat-desc">Separate Instructor &amp; Student manual document files</div>
            </div>
          </div>
          <div className="lp-strip-stat">
            <div className="lp-strip-icon">🛡️</div>
            <div>
              <div className="lp-strip-stat-title">Secure Auth</div>
              <div className="lp-strip-stat-desc">Role-based access powered by Firebase Auth &amp; Firestore</div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. ACADEMIC CAPABILITIES (Inspired by Ref 1 preview cards) */}
      <section id="features" className="lp-section">
        <div className="lp-section-header">
          <div className="lp-section-eyebrow">Academic Capabilities</div>
          <h2 className="lp-section-title">Built for Modern Computing Laboratories</h2>
          <p className="lp-section-sub">
            SMARTLAB standardizes computer science and information technology laboratory instruction across all academic semesters.
          </p>
        </div>

        <div className="lp-features-grid">
          {/* Card 1 */}
          <div className="lp-feature-card">
            <div className="lp-feature-icon-wrap">🔬</div>
            <h3 className="lp-feature-title">Structured Lab Manuals</h3>
            <p className="lp-feature-desc">
              Comprehensive laboratory modules organized into Pre-Lab preparation, hands-on In-Lab procedures, and Post-Lab assessment questions with expected outputs.
            </p>
            <ul className="lp-feature-list">
              <li className="lp-feature-list-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12" /></svg>
                Course Outcomes (CO) alignment
              </li>
              <li className="lp-feature-list-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12" /></svg>
                Weekly syllabus integration
              </li>
              <li className="lp-feature-list-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12" /></svg>
                Hands-on verification criteria
              </li>
            </ul>
          </div>

          {/* Card 2 */}
          <div className="lp-feature-card">
            <div className="lp-feature-icon-wrap">📄</div>
            <h3 className="lp-feature-title">Dual-File DOCX/PDF Export</h3>
            <p className="lp-feature-desc">
              Automatic generation of two distinct document files: a complete Instructor Version with Answer Keys and grading rubrics, and a secure Student Version.
            </p>
            <ul className="lp-feature-list">
              <li className="lp-feature-list-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12" /></svg>
                Official STI WNU CICT Letterhead
              </li>
              <li className="lp-feature-list-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12" /></svg>
                Editable Microsoft Word (.docx)
              </li>
              <li className="lp-feature-list-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12" /></svg>
                Print-ready formatted PDF
              </li>
            </ul>
          </div>

          {/* Card 3 */}
          <div className="lp-feature-card">
            <div className="lp-feature-icon-wrap">👥</div>
            <h3 className="lp-feature-title">Subject &amp; Enrollment Hub</h3>
            <p className="lp-feature-desc">
              Instructors manage active subjects with unique enrollment keys. Students browse available subjects, self-enroll, and track their laboratory progress.
            </p>
            <ul className="lp-feature-list">
              <li className="lp-feature-list-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12" /></svg>
                Section &amp; Schedule management
              </li>
              <li className="lp-feature-list-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12" /></svg>
                Enrollment key validation
              </li>
              <li className="lp-feature-list-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12" /></svg>
                Real-time student roster
              </li>
            </ul>
          </div>

          {/* Card 4 */}
          <div className="lp-feature-card">
            <div className="lp-feature-icon-wrap">📊</div>
            <h3 className="lp-feature-title">Rubrics &amp; Gradebook</h3>
            <p className="lp-feature-desc">
              Transparent grading based on automated criteria, task completeness, code accuracy, and analytical reflection questions.
            </p>
            <ul className="lp-feature-list">
              <li className="lp-feature-list-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12" /></svg>
                Point-based task evaluation
              </li>
              <li className="lp-feature-list-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12" /></svg>
                Instructor feedback &amp; remarks
              </li>
              <li className="lp-feature-list-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12" /></svg>
                Direct Firebase sync
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 5. AUTONOMOUS STATUS & CAMPUS SHOWCASE */}
      <section id="autonomous" className="lp-section" style={{ paddingTop: 0 }}>
        <div className="lp-campus-showcase">
          <div className="lp-showcase-image-col">
            <div className="lp-showcase-image-overlay">
              <span className="lp-showcase-image-badge">CHED Milestone</span>
              <div className="lp-showcase-image-caption">
                STI West Negros University is Now Autonomous!
              </div>
            </div>
          </div>
          <div className="lp-showcase-content-col">
            <div className="lp-showcase-badge">
              <span className="lp-eyebrow-dot" />
              Highest CHED Accreditation
            </div>
            <h2 className="lp-showcase-title">Excellence in Higher Education &amp; Technology</h2>
            <p className="lp-showcase-text">
              Granted Autonomous Status by the Commission on Higher Education (CHED), STI West Negros University stands as a premier institution in Bacolod City and Western Visayas. SMARTLAB LMS exemplifies our commitment to state-of-the-art technological pedagogy and academic autonomy.
            </p>

            <div className="lp-showcase-points">
              <div className="lp-point-item">
                <div className="lp-point-icon">✓</div>
                <div>
                  <div className="lp-point-title">Autonomous Curricula</div>
                  <div className="lp-point-sub">Freedom to innovate industry-ready courses</div>
                </div>
              </div>
              <div className="lp-point-item">
                <div className="lp-point-icon">✓</div>
                <div>
                  <div className="lp-point-title">Modern Facilities</div>
                  <div className="lp-point-sub">Air-conditioned high-speed computer labs</div>
                </div>
              </div>
              <div className="lp-point-item">
                <div className="lp-point-icon">✓</div>
                <div>
                  <div className="lp-point-title">Quality Assurance</div>
                  <div className="lp-point-sub">ISO-certified academic workflows</div>
                </div>
              </div>
              <div className="lp-point-item">
                <div className="lp-point-icon">✓</div>
                <div>
                  <div className="lp-point-title">Industry Linkages</div>
                  <div className="lp-point-sub">Partnerships with top IT enterprises</div>
                </div>
              </div>
            </div>

            <div>
              <button onClick={handlePortalLogin} className="lp-btn-login" style={{ padding: "12px 28px" }}>
                Access SmartLab CICT Portal →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 6. SMART LABORATORY LEARNING MATERIALS */}
      <section id="manuals" className="lp-section" style={{ background: "#f1f5f9", borderRadius: 28, margin: "20px auto 80px auto" }}>
        <div className="lp-section-header" style={{ marginBottom: 40 }}>
          <div className="lp-section-eyebrow">SMART LABORATORY LEARNING MATERIALS</div>
          <h2 className="lp-section-title">Comprehensive Laboratory Manuals for Instructors &amp; Students</h2>
          <p className="lp-section-sub">
            SMARTLAB provides structured laboratory manuals designed to support IT Elective 1–4 subjects. Each manual contains relevant laboratory topics, learning objectives, activities, instructions, exercises, and assessment materials tailored to the needs of instructors and students.
          </p>
        </div>

        <div className="lp-manuals-grid">
          {/* Instructor Box */}
          <div style={{ background: "#fff", borderRadius: 18, border: "2px solid #003366", padding: 30, boxShadow: "0 8px 24px rgba(0,51,102,0.06)", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                <span style={{ background: "#003366", color: "#fff", fontSize: "0.75rem", fontWeight: 800, padding: "4px 12px", borderRadius: 999, textTransform: "uppercase", letterSpacing: "0.04em" }}>
                  Instructor Version
                </span>
                <span style={{ color: "#d97706", fontWeight: 700, fontSize: "0.82rem" }}>
                  ★ TEACHING &amp; EVALUATION REFERENCE
                </span>
              </div>
              <h3 style={{ fontSize: "1.25rem", color: "#002b49", marginBottom: 12, fontWeight: 700 }}>
                Instructor Laboratory Manual
              </h3>
              <p style={{ fontSize: "0.9rem", color: "#475569", lineHeight: 1.6, marginBottom: 18 }}>
                A comprehensive teaching reference containing laboratory topics, learning objectives, detailed activity instructions, expected outputs, assessment criteria, answer keys, suggested solutions, and teaching guidelines to help instructors facilitate laboratory learning and evaluate student performance.
              </p>

              <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: 16, marginBottom: 20 }}>
                <div style={{ fontSize: "0.78rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "#003366", marginBottom: 10 }}>
                  Included In This Manual:
                </div>
                <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 8 }}>
                  {[
                    "Complete Laboratory Activities",
                    "Instructor Guidelines & References",
                    "Answer Keys & Suggested Solutions",
                    "Assessment Criteria & Rubrics",
                    "Expected Outputs",
                  ].map((feat, i) => (
                    <li key={i} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.85rem", color: "#334155" }}>
                      <span style={{ color: "#003366", fontWeight: 800, fontSize: "0.9rem" }}>✓</span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, alignItems: "center", paddingTop: 14, borderTop: "1px dashed #cbd5e1" }}>
              <span style={{ background: "#e0f2fe", color: "#0369a1", padding: "5px 12px", borderRadius: 6, fontSize: "0.78rem", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 5 }}>
                <span>📄</span> .DOCX Editable
              </span>
              <span style={{ background: "#fee2e2", color: "#b91c1c", padding: "5px 12px", borderRadius: 6, fontSize: "0.78rem", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 5 }}>
                <span>📑</span> .PDF Export
              </span>
            </div>
          </div>

          {/* Student Box */}
          <div style={{ background: "#fff", borderRadius: 18, border: "2px solid #0066cc", padding: 30, boxShadow: "0 8px 24px rgba(0,102,204,0.06)", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                <span style={{ background: "#0066cc", color: "#fff", fontSize: "0.75rem", fontWeight: 800, padding: "4px 12px", borderRadius: 999, textTransform: "uppercase", letterSpacing: "0.04em" }}>
                  Student Version
                </span>
                <span style={{ color: "#16a34a", fontWeight: 700, fontSize: "0.82rem" }}>
                  ✓ GUIDED LEARNING RESOURCE
                </span>
              </div>
              <h3 style={{ fontSize: "1.25rem", color: "#002b49", marginBottom: 12, fontWeight: 700 }}>
                Student Laboratory Manual
              </h3>
              <p style={{ fontSize: "0.9rem", color: "#475569", lineHeight: 1.6, marginBottom: 18 }}>
                A guided learning resource containing laboratory topics, objectives, activity instructions, step-by-step procedures, exercises, and submission requirements. Designed to help students understand laboratory concepts, accomplish assigned activities, and demonstrate their practical knowledge.
              </p>

              <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: 16, marginBottom: 20 }}>
                <div style={{ fontSize: "0.78rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "#0066cc", marginBottom: 10 }}>
                  Included In This Manual:
                </div>
                <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 8 }}>
                  {[
                    "Laboratory Learning Objectives",
                    "Activity Instructions & Procedures",
                    "Hands-on Exercises",
                    "Required Outputs & Submissions",
                    "Assessment Guidelines",
                  ].map((feat, i) => (
                    <li key={i} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.85rem", color: "#334155" }}>
                      <span style={{ color: "#0066cc", fontWeight: 800, fontSize: "0.9rem" }}>✓</span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, alignItems: "center", paddingTop: 14, borderTop: "1px dashed #cbd5e1" }}>
              <span style={{ background: "#e0f2fe", color: "#0369a1", padding: "5px 12px", borderRadius: 6, fontSize: "0.78rem", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 5 }}>
                <span>📄</span> .DOCX Editable
              </span>
              <span style={{ background: "#fee2e2", color: "#b91c1c", padding: "5px 12px", borderRadius: 6, fontSize: "0.78rem", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 5 }}>
                <span>📑</span> .PDF Export
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 7. FOUR ROLE ECOSYSTEM */}
      <section id="roles" className="lp-section">
        <div className="lp-section-header">
          <div className="lp-section-eyebrow">Academic Hierarchy</div>
          <h2 className="lp-section-title">Four Portals, One Centralized Platform</h2>
          <p className="lp-section-sub">
            SMARTLAB provides customized dashboards and security controls tailored to every educational role.
          </p>
        </div>

        <div className="lp-roles-grid">
          {/* Super Admin */}
          <div className="lp-role-card lp-role-super-admin">
            <div className="lp-role-icon">👑</div>
            <div className="lp-role-title">Super Admin</div>
            <span className="lp-role-tag">Institutional Oversight</span>
            <p className="lp-role-desc">
              Approves faculty accounts, monitors system-wide audit trails, manages role assignments, and ensures institutional security.
            </p>
          </div>

          {/* Admin */}
          <div className="lp-role-card lp-role-admin">
            <div className="lp-role-icon">🏫</div>
            <div className="lp-role-title">Admin</div>
            <span className="lp-role-tag">Department Management</span>
            <p className="lp-role-desc">
              Oversees CICT courses, subject catalogs, syllabus alignment, and department-level academic statistics.
            </p>
          </div>

          {/* Instructor */}
          <div className="lp-role-card lp-role-instructor">
            <div className="lp-role-icon">👨‍🏫</div>
            <div className="lp-role-title">Instructor</div>
            <span className="lp-role-tag">Teaching &amp; Authoring</span>
            <p className="lp-role-desc">
              Authors lab manuals, edits procedures and answer keys, creates subjects with enrollment keys, and evaluates submissions.
            </p>
          </div>

          {/* Student */}
          <div className="lp-role-card lp-role-student">
            <div className="lp-role-icon">🎓</div>
            <div className="lp-role-title">Student</div>
            <span className="lp-role-tag">Hands-On Learning</span>
            <p className="lp-role-desc">
              Enrolls in subjects, accesses student-version lab manuals, executes in-lab tasks, submits answers, and views verified results.
            </p>
          </div>
        </div>
      </section>

      {/* 8. CAMPUS HELPDESK & FAQ (Matching Ref 1 Top Links) */}
      <section id="helpdesk" className="lp-section">
        <div className="lp-section-header">
          <div className="lp-section-eyebrow">Assistance &amp; Support</div>
          <h2 className="lp-section-title">Campus Helpdesk &amp; FAQs</h2>
          <p className="lp-section-sub">
            Need assistance with your SmartLab account, subject enrollment, or lab manuals? Our campus support team is ready to help.
          </p>
        </div>

        <div className="lp-help-container">
          {/* Helpdesk Card */}
          <div className="lp-helpdesk-card">
            <div className="lp-helpdesk-title">
              <span>🎧</span> Campus Helpdesk
            </div>
            <p className="lp-helpdesk-desc">
              The STI West Negros University College of Information and Communications Technology Helpdesk is available Monday to Saturday for students and faculty.
            </p>

            <div className="lp-contact-item">
              <div className="lp-contact-icon">📍</div>
              <div>
                <div className="lp-contact-label">Location</div>
                <div className="lp-contact-val">CICT Dean's Office, 3rd Floor Main Campus, Burgos St., Bacolod City</div>
              </div>
            </div>

            <div className="lp-contact-item">
              <div className="lp-contact-icon">✉️</div>
              <div>
                <div className="lp-contact-label">Official Email</div>
                <div className="lp-contact-val">cict.support@wnu.sti.edu</div>
              </div>
            </div>

            <div className="lp-contact-item">
              <div className="lp-contact-icon">📞</div>
              <div>
                <div className="lp-contact-label">Campus Trunkline</div>
                <div className="lp-contact-val">(034) 434-4561 to 64 local 128</div>
              </div>
            </div>

            <div className="lp-contact-item">
              <div className="lp-contact-icon">🕒</div>
              <div>
                <div className="lp-contact-label">Operating Hours</div>
                <div className="lp-contact-val">Mon – Fri: 8:00 AM – 5:00 PM | Sat: 8:00 AM – 12:00 PM</div>
              </div>
            </div>

            <div style={{ marginTop: 28 }}>
              <button onClick={handlePortalLogin} className="lp-hero-btn-primary" style={{ width: "100%", justifyContent: "center" }}>
                Login to Helpdesk Portal →
              </button>
            </div>
          </div>

          {/* FAQ Accordion */}
          <div id="faq" className="lp-faq-accordion">
            {faqs.map((faq, idx) => (
              <div key={idx} className={`lp-faq-item ${activeFaq === idx ? "open" : ""}`}>
                <div className="lp-faq-q" onClick={() => toggleFaq(idx)}>
                  <span>{faq.q}</span>
                  <div className="lp-faq-q-icon">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9" /></svg>
                  </div>
                </div>
                {activeFaq === idx && (
                  <div className="lp-faq-a">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. INSTITUTIONAL FOOTER */}
      <footer className="lp-footer">
        <div className="lp-footer-inner">
          <div className="lp-footer-top">
            {/* Col 1: Brand */}
            <div>
              <div className="lp-brand" style={{ marginBottom: 16 }}>
                <STILogo size={40} variant="sti" />
                <STILogo size={36} variant="cict" />
                <div className="lp-brand-text">
                  <div className="lp-brand-title" style={{ color: "#fff" }}>SMARTLAB</div>
                  <span className="lp-brand-subtitle" style={{ color: "#94a3b8" }}>STI West Negros University</span>
                </div>
              </div>
              <p style={{ fontSize: "0.85rem", lineHeight: 1.6, color: "#94a3b8" }}>
                A dedicated Academic Laboratory Learning Management System designed for the College of Information and Communications Technology at STI WNU.
              </p>
              <div style={{ marginTop: 14 }}>
                <span className="lp-brand-badge" style={{ background: "#fdb813", color: "#002244" }}>
                  CHED Autonomous Institution
                </span>
              </div>
            </div>

            {/* Col 2: Navigation */}
            <div>
              <div className="lp-footer-col-title">Navigation</div>
              <ul className="lp-footer-links">
                <li className="lp-footer-link-item"><a href="#home" onClick={(e) => handleNavClick("home", e)} className="lp-footer-link">Home</a></li>
                <li className="lp-footer-link-item"><a href="#features" onClick={(e) => handleNavClick("features", e)} className="lp-footer-link">Features</a></li>
                <li className="lp-footer-link-item"><a href="#autonomous" onClick={(e) => handleNavClick("autonomous", e)} className="lp-footer-link">Autonomous Status</a></li>
                <li className="lp-footer-link-item"><a href="#manuals" onClick={(e) => handleNavClick("manuals", e)} className="lp-footer-link">Lab Manuals</a></li>
                <li className="lp-footer-link-item"><a href="#roles" onClick={(e) => handleNavClick("roles", e)} className="lp-footer-link">Portals</a></li>
                <li className="lp-footer-link-item"><a href="#helpdesk" onClick={(e) => handleNavClick("helpdesk", e)} className="lp-footer-link">Campus Helpdesk</a></li>
                <li className="lp-footer-link-item"><a href="#faq" onClick={(e) => handleNavClick("faq", e)} className="lp-footer-link">FAQ</a></li>
              </ul>
            </div>

            {/* Col 3: Academic Portals */}
            <div>
              <div className="lp-footer-col-title">Portals</div>
              <ul className="lp-footer-links">
                <li className="lp-footer-link-item"><a href="/login" onClick={handlePortalLogin} className="lp-footer-link">Super Admin Portal</a></li>
                <li className="lp-footer-link-item"><a href="/login" onClick={handlePortalLogin} className="lp-footer-link">Department Admin</a></li>
                <li className="lp-footer-link-item"><a href="/login" onClick={handlePortalLogin} className="lp-footer-link">Instructor Portal</a></li>
                <li className="lp-footer-link-item"><a href="/login" onClick={handlePortalLogin} className="lp-footer-link">Student Portal</a></li>
                <li className="lp-footer-link-item"><a href="/signup" onClick={handleSignup} className="lp-footer-link">Student Registration</a></li>
              </ul>
            </div>

            {/* Col 4: Campus Location */}
            <div>
              <div className="lp-footer-col-title">Main Campus</div>
              <p style={{ fontSize: "0.85rem", lineHeight: 1.6, color: "#94a3b8", marginBottom: 12 }}>
                Burgos Street, Bacolod City, Negros Occidental 6100, Philippines
              </p>
              <p style={{ fontSize: "0.85rem", color: "#94a3b8" }}>
                <strong>Tel:</strong> (034) 434-4561<br />
                <strong>Website:</strong> <a href="https://wnu.sti.edu" target="_blank" rel="noreferrer" style={{ color: "#fdb813" }}>wnu.sti.edu</a>
              </p>
            </div>
          </div>

          <div className="lp-footer-bottom">
            <div>
              © {new Date().getFullYear()} STI West Negros University. All rights reserved.
            </div>
            <div className="lp-footer-bottom-badge">
              BE MORE. BE STI. • SMARTLAB ACADEMIC PLATFORM
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

