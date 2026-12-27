/* =========================================================
   ERS 2027 — Smooth Scroll Animations & Interactions
   GPU-accelerated (transform & opacity only), zero jank.
   ========================================================= */

(() => {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------------------------------------------------
     -1. Cinematic Hero Intro — True FLIP Morph (Replayable)
         The single real "ERS 2027" heading starts large in
         the hero center, sweeps forward, and shrinks smoothly
         straight into its exact resting spot in <h1> — never
         disappearing, never lost, never duplicated.
     --------------------------------------------------------- */
  const heroSection = document.getElementById("home");
  const ersHeroTitle = document.getElementById("ersHeroTitle");
  let introRevealTimer = null;
  let activeTitleAnim = null;
  let hasLeftHero = false;

  const stopHeroIntro = () => {
    clearTimeout(introRevealTimer);
    if (activeTitleAnim) {
      activeTitleAnim.cancel();
      activeTitleAnim = null;
    }
    document.body.classList.remove("intro-playing", "intro-replaying");
    document.body.classList.add("intro-done");
  };

  const playHeroIntro = (isReplay = false) => {
    if (prefersReducedMotion || !ersHeroTitle || !heroSection) return;

    stopHeroIntro();

    // Temporarily measure the exact final resting position of "ERS 2027"
    ersHeroTitle.style.transform = "none";
    const destRect = ersHeroTitle.getBoundingClientRect();
    const heroRect = heroSection.getBoundingClientRect();

    // Target visual center inside the visible hero viewport
    const visibleTop = Math.max(0, heroRect.top);
    const visibleBottom = Math.min(window.innerHeight, heroRect.bottom);
    const centerX = window.innerWidth / 2;
    const centerY = (visibleTop + visibleBottom) / 2;

    const dx = centerX - (destRect.left + destRect.width / 2);
    const dy = centerY - (destRect.top + destRect.height / 2);

    // Responsive heroic center scale that never overflows horizontally
    const maxSafeScale = destRect.width > 0 ? (window.innerWidth * 0.72) / destRect.width : 2.1;
    const peakScale = Math.max(1.35, Math.min(2.35, maxSafeScale));
    const startScale = peakScale * 0.8;

    // Tuck away supporting hero lines/copy while ERS 2027 owns the stage
    document.body.classList.remove("intro-done");
    document.body.classList.add(isReplay ? "intro-replaying" : "intro-playing");

    // Force style commit so staggered reveal transitions restart cleanly
    void ersHeroTitle.offsetWidth;

    if (typeof ersHeroTitle.animate === "function") {
      activeTitleAnim = ersHeroTitle.animate(
        [
          {
            transform: `translate3d(${dx.toFixed(1)}px, ${(dy + 14).toFixed(1)}px, 0) scale(${startScale.toFixed(3)})`,
            opacity: 0.2,
            offset: 0,
            easing: "cubic-bezier(0.25, 0.46, 0.45, 0.94)",
          },
          {
            transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${peakScale.toFixed(3)})`,
            opacity: 1,
            offset: 0.36,
            easing: "cubic-bezier(0.45, 0.05, 0.28, 1)",
          },
          {
            transform: "translate3d(0px, 0px, 0) scale(1)",
            opacity: 1,
            offset: 1,
          },
        ],
        {
          duration: 2250,
          fill: "none",
        }
      );

      activeTitleAnim.onfinish = () => {
        activeTitleAnim = null;
        ersHeroTitle.style.transform = "";
      };
    }

    // Reveal navbar (on load), subtitle, description, CTAs & metrics smoothly as it lands
    introRevealTimer = window.setTimeout(() => {
      document.body.classList.remove("intro-playing", "intro-replaying");
      document.body.classList.add("intro-done");
    }, 1250);
  };

  if (!prefersReducedMotion && ersHeroTitle && heroSection) {
    // Wait for fonts so the bounding box matches the final rendered width exactly
    const startInitial = () => playHeroIntro(false);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(startInitial);
    } else {
      startInitial();
    }

    if ("IntersectionObserver" in window) {
      const heroReplayObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) {
              hasLeftHero = true;
              stopHeroIntro();
            } else if (hasLeftHero && entry.intersectionRatio >= 0.45) {
              hasLeftHero = false;
              playHeroIntro(true);
            }
          });
        },
        { threshold: [0, 0.45] }
      );

      heroReplayObserver.observe(heroSection);
    }
  }

  /* ---------------------------------------------------------
     0. Day / Night Theme Toggle (saved in localStorage)
     --------------------------------------------------------- */
  const themeToggle = document.getElementById("themeToggle");
  const updateThemeButtonAria = () => {
    if (!themeToggle) return;
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    themeToggle.setAttribute(
      "aria-label",
      isLight ? "Switch to night mode" : "Switch to day mode"
    );
  };

  if (themeToggle) {
    updateThemeButtonAria();
    themeToggle.addEventListener("click", () => {
      const isLight = document.documentElement.getAttribute("data-theme") === "light";
      if (isLight) {
        document.documentElement.removeAttribute("data-theme");
        try { localStorage.setItem("ers-theme", "dark"); } catch (e) {}
      } else {
        document.documentElement.setAttribute("data-theme", "light");
        try { localStorage.setItem("ers-theme", "light"); } catch (e) {}
      }
      updateThemeButtonAria();
    });
  }

  /* ---------------------------------------------------------
     1. Sticky Header, Progress Bar, Back-to-Top & Parallax
     --------------------------------------------------------- */
  const header = document.getElementById("siteHeader");
  const progressBar = document.getElementById("scrollProgress");
  const backToTop = document.getElementById("backToTop");
  const parallaxItems = Array.from(document.querySelectorAll("[data-parallax]"));

  let latestScrollY = window.scrollY;
  let smoothScrollY = window.scrollY;
  let rafId = null;

  const updateScrollEffects = () => {
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(100, Math.max(0, (latestScrollY / docHeight) * 100)) : 0;

    if (progressBar) {
      progressBar.style.width = `${progress}%`;
    }

    if (header) {
      header.classList.toggle("scrolled", latestScrollY > 28);
    }

    if (backToTop) {
      backToTop.classList.toggle("visible", latestScrollY > 460);
    }

    if (!prefersReducedMotion) {
      smoothScrollY += (latestScrollY - smoothScrollY) * 0.1;

      parallaxItems.forEach((el) => {
        const speed = parseFloat(el.dataset.parallax || "0.12");
        const rect = el.getBoundingClientRect();
        const viewportCenter = window.innerHeight / 2;
        const elementCenter = rect.top + rect.height / 2;
        const offset = (elementCenter - viewportCenter) * speed * -0.45;
        const clamped = Math.max(-42, Math.min(42, offset));
        el.style.transform = `translate3d(0, ${clamped.toFixed(2)}px, 0)`;
      });
    }

    if (Math.abs(latestScrollY - smoothScrollY) > 0.35 && !prefersReducedMotion) {
      rafId = requestAnimationFrame(updateScrollEffects);
    } else {
      rafId = null;
    }
  };

  window.addEventListener(
    "scroll",
    () => {
      latestScrollY = window.scrollY;
      if (!rafId) {
        rafId = requestAnimationFrame(updateScrollEffects);
      }
    },
    { passive: true }
  );

  // Initial pass
  updateScrollEffects();

  if (backToTop) {
    backToTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ---------------------------------------------------------
     2. Smooth Scroll Reveal via IntersectionObserver
     --------------------------------------------------------- */
  const revealElements = document.querySelectorAll(".reveal-up, .reveal-scale");

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealElements.forEach((el) => el.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -40px 0px",
      }
    );

    revealElements.forEach((el) => revealObserver.observe(el));
  }

  /* ---------------------------------------------------------
     3. Active Navigation Highlighting on Scroll
     --------------------------------------------------------- */
  const sections = document.querySelectorAll("main section[id]");
  const navLinks = document.querySelectorAll(".nav-link");

  if ("IntersectionObserver" in window) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute("id");
            navLinks.forEach((link) => {
              link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
            });
          }
        });
      },
      { rootMargin: "-42% 0px -48% 0px" }
    );

    sections.forEach((sec) => navObserver.observe(sec));
  }

  /* ---------------------------------------------------------
     4. Mobile Navigation Toggle
     --------------------------------------------------------- */
  const menuToggle = document.getElementById("menuToggle");
  const navMenu = document.getElementById("navLinks");

  if (menuToggle && navMenu) {
    menuToggle.addEventListener("click", () => {
      const isOpen = navMenu.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    });

    navMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navMenu.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ---------------------------------------------------------
     5. Research Tracks Interactive Accordion Cards
        - First card expanded by default
        - Hover any card to expand it smoothly
        - Leave strip to collapse back to the default first card
        - Arrows cycle active expanded card left/right
     --------------------------------------------------------- */
  const tracksTrack = document.getElementById("tracksTrack");
  const tracksPrev = document.getElementById("tracksPrev");
  const tracksNext = document.getElementById("tracksNext");
  const trackCards = tracksTrack ? Array.from(tracksTrack.querySelectorAll(".track-card")) : [];

  if (tracksTrack && trackCards.length > 0) {
    let activeIndex = 0;
    let hoverTimer = null;

    // Populate clean vertical slice labels from each card's heading
    trackCards.forEach((card) => {
      const titleEl = card.querySelector(".track-title");
      if (titleEl && !card.dataset.trackLabel) {
        card.dataset.trackLabel = titleEl.textContent.trim();
      }
    });

    const setActiveCard = (index) => {
      activeIndex = (index + trackCards.length) % trackCards.length;
      trackCards.forEach((card, i) => {
        card.classList.toggle("is-active", i === activeIndex);
      });
    };

    // Start with the first card expanded
    setActiveCard(0);

    // Smooth hover transition with gentle intent delay matching Zoom's accordion feel
    trackCards.forEach((card, i) => {
      card.addEventListener("mouseenter", () => {
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => setActiveCard(i), 30);
      });
      card.addEventListener("focusin", () => {
        clearTimeout(hoverTimer);
        setActiveCard(i);
      });
    });

    // Return smoothly to the first look when cursor leaves the strip
    tracksTrack.addEventListener("mouseleave", () => {
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => setActiveCard(0), 120);
    });

    // Prev / Next arrow buttons cycle through the accordion cards
    if (tracksPrev) {
      tracksPrev.addEventListener("click", () => {
        clearTimeout(hoverTimer);
        setActiveCard(activeIndex - 1);
      });
    }
    if (tracksNext) {
      tracksNext.addEventListener("click", () => {
        clearTimeout(hoverTimer);
        setActiveCard(activeIndex + 1);
      });
    }
  }

  /* ---------------------------------------------------------
     6. Research Track Details Modal
     --------------------------------------------------------- */
  const trackData = {
    telecom: {
      title: "Electronics & Telecommunication Engineering",
      desc: "Advancing next-generation connectivity, microelectronics, and embedded signal systems led by SLTC's Department of Electronics & Telecommunication and the VLSI-Lab.",
      topics: [
        "5G/6G Wireless Communications, Antennas & RF Engineering",
        "VLSI Design, FPGA Architectures & Embedded Systems",
        "Optical Fiber Networks & Satellite Communication Systems",
        "Biomedical Signal Processing & Instrumentation",
      ],
    },
    civil: {
      title: "Civil Engineering",
      desc: "Exploring resilient, sustainable, and smart infrastructure designed to address regional urbanization, climate adaptation, and modern construction challenges.",
      topics: [
        "Structural Engineering, Dynamics & Smart Materials",
        "Geotechnical Engineering & Slope Stability",
        "Water Resources, Hydrology & Environmental Sustainability",
        "Transportation Engineering & Smart Urban Mobility",
      ],
    },
    electrical: {
      title: "Electrical & Power Engineering",
      desc: "Driving clean energy transitions, power system reliability, and intelligent grid integration across Sri Lanka and the wider region.",
      topics: [
        "Renewable Energy Integration & Hybrid Microgrids",
        "Smart Grids, Power Quality & High-Voltage Engineering",
        "Energy Storage Systems & Electric Vehicle Infrastructure",
        "Power Electronics & Motor Drive Control",
      ],
    },
    mechatronics: {
      title: "Mechatronics & Robotics",
      desc: "Showcasing autonomous machines, precision control, and intelligent industrial systems backed by the Computational Intelligence and Robotics Research Lab.",
      topics: [
        "Autonomous Mobile Robots & Unmanned Aerial Systems",
        "Industrial Automation, SCADA & Smart Manufacturing",
        "Sensor Fusion, Computer Vision & Control Theory",
        "Bio-inspired Robotics & Human-Machine Interaction",
      ],
    },
    ice: {
      title: "Information & Communication Engineering",
      desc: "Connecting artificial intelligence, resilient cloud architectures, IoT ecosystems, and cybersecurity for real-world engineering impact.",
      topics: [
        "Machine Learning, Deep Learning & Edge AI",
        "Internet of Things (IoT) & Cyber-Physical Systems",
        "Network Security, Cryptography & Resilient Computing",
        "Big Data Analytics & Distributed Cloud Infrastructure",
      ],
    },
  };

  const modal = document.getElementById("trackModal");
  const modalTitle = document.getElementById("modalTitle");
  const modalDesc = document.getElementById("modalDesc");
  const modalTopics = document.getElementById("modalTopics");
  const modalClose = document.getElementById("modalClose");
  const modalCta = document.getElementById("modalCta");

  const closeModal = () => {
    if (!modal) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  };

  document.querySelectorAll("[data-open-track]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-open-track");
      const data = trackData[key];
      if (!data || !modal) return;

      modalTitle.textContent = data.title;
      modalDesc.textContent = data.desc;
      modalTopics.innerHTML = data.topics.map((t) => `<li>${t}</li>`).join("");

      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
    });
  });

  if (modalClose) modalClose.addEventListener("click", closeModal);
  if (modalCta) modalCta.addEventListener("click", closeModal);
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });

  /* ---------------------------------------------------------
     7. Registration / Interest Form Handling
     --------------------------------------------------------- */
  const registerForm = document.getElementById("registerForm");
  const formStatus = document.getElementById("formStatus");

  if (registerForm && formStatus) {
    registerForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const formData = new FormData(registerForm);
      const name = String(formData.get("name") || "").trim();
      const email = String(formData.get("email") || "").trim();

      if (!name || !email || !email.includes("@")) {
        formStatus.style.color = "#a13030";
        formStatus.textContent = "Please enter your name and a valid email address.";
        return;
      }

      formStatus.style.color = "#0a6e6a";
      formStatus.textContent = `Thank you, ${name}. Your interest for ERS 2027 has been recorded.`;
      registerForm.reset();
    });
  }
  /* ---------------------------------------------------------
     8. Footer Newsletter Form Handling
     --------------------------------------------------------- */
  const footerNewsletter = document.getElementById("footerNewsletter");
  const newsletterStatus = document.getElementById("newsletterStatus");

  if (footerNewsletter && newsletterStatus) {
    footerNewsletter.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = footerNewsletter.querySelector('input[name="newsletterEmail"]');
      const email = input ? input.value.trim() : "";

      if (!email || !email.includes("@")) {
        newsletterStatus.style.color = "#f28b82";
        newsletterStatus.textContent = "Please enter a valid email address.";
        return;
      }

      newsletterStatus.style.color = "";
      newsletterStatus.textContent = "Thank you for subscribing to ERS 2027 updates.";
      footerNewsletter.reset();
    });
  }

  /* ---------------------------------------------------------
     9. Timed Cards Opening — True Card-to-Fullscreen Morph
        Matches Giulio Cuscito's "Timed Cards Opening":
        - Clicked / next card physically expands from its exact
          rectangle to fill 100% of the section seamlessly.
        - Remaining cards FLIP-glide smoothly left into place.
        - Outgoing background subtly recedes behind it.
        - Copy slides smoothly out & new slide text rises in.
     --------------------------------------------------------- */
  const gsSection = document.getElementById("timeline");
  const gsBgA = document.getElementById("gsBgA");
  const gsMorphStage = document.getElementById("gsMorphStage");
  const gsKicker = document.getElementById("gsKicker");
  const gsTitle = document.getElementById("gsTitle");
  const gsDesc = document.getElementById("gsDesc");
  const gsContent = gsSection ? gsSection.querySelector(".gs-content") : null;
  const gsCards = document.getElementById("gsCards");
  const gsPrev = document.getElementById("gsPrev");
  const gsNext = document.getElementById("gsNext");
  const gsProgressFill = document.getElementById("gsProgressFill");
  const gsCounter = document.getElementById("gsCounter");
  const gsTopBar = document.getElementById("gsTopBar");

  const showcaseSlides = [
    {
      img: "assets/showcase-01.jpg",
      kicker: "Bay 10 • Colombo 10",
      title: "TRACE Expert<br />City Hub",
      shortTitle: "TRACE Expert City",
      desc: "SLTC's Innovation & Industry Collaboration Hub connecting ERS 2027 researchers with industry partners and global technology leaders.",
    },
    {
      img: "assets/showcase-02.jpg",
      kicker: "Student Life • Padukka",
      title: "Campus Sunset<br />Lawn",
      shortTitle: "Campus Sunset Lawn",
      desc: "A vibrant residential research community where engineering undergraduates, postgraduates, and faculty collaborate every day.",
    },
    {
      img: "assets/showcase-03.jpg",
      kicker: "Faculty Wing • Padukka",
      title: "Main Research<br />Courtyard",
      shortTitle: "Main Courtyard",
      desc: "Open, greenery-framed academic spaces hosting faculty discussions, poster presentations, and interdisciplinary exchange.",
    },
    {
      img: "assets/showcase-04.jpg",
      kicker: "Gathering Space • Padukka",
      title: "Outdoor<br />Amphitheatre",
      shortTitle: "Amphitheatre",
      desc: "Shaded stone-tiered outdoor venue surrounded by lush tropical forest — ideal for keynotes, networking, and symposium sessions.",
    },
    {
      img: "assets/showcase-05.jpg",
      kicker: "Campus Vision • 42+ Acres",
      title: "Green Campus<br />Master Plan",
      shortTitle: "Master Plan Aerial",
      desc: "An ambitious blueprint uniting sustainable architecture, research complexes, and serene ecological surroundings in Padukka.",
    },
    {
      img: "assets/showcase-06.jpg",
      kicker: "Hands-On Labs • Engineering",
      title: "Electronics &amp;<br />Robotics Lab",
      shortTitle: "Engineering Lab",
      desc: "Dedicated research laboratories where students and supervisors prototype embedded systems, RF circuits, and intelligent machines.",
    },
  ];

  if (gsSection && gsCards && gsBgA && gsMorphStage) {
    let gsIndex = 0;
    let isAnimating = false;
    let autoTimer = null;
    let topAnim = null;
    let isHovered = false;
    const AUTO_MS = 6200;
    const MORPH_MS = 1750;

    // Preload all 6 images smoothly for zero-flicker expansion
    showcaseSlides.forEach((s) => {
      const preload = new Image();
      preload.src = s.img;
    });

    const createCardElement = (idx) => {
      const slide = showcaseSlides[idx];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "gs-card";
      btn.dataset.slideIdx = String(idx);
      btn.setAttribute("role", "listitem");
      btn.setAttribute("aria-label", `View ${slide.shortTitle}`);
      btn.innerHTML = `
        <img src="${slide.img}" alt="${slide.shortTitle}" />
        <span class="gs-card-scrim" aria-hidden="true"></span>
        <span class="gs-card-text">
          <span class="gs-card-kicker">${slide.kicker}</span>
          <span class="gs-card-title">${slide.shortTitle}</span>
        </span>
      `;
      btn.addEventListener("click", () => goToSlide(idx));
      return btn;
    };

    const renderInitialCards = () => {
      gsCards.innerHTML = "";
      for (let offset = 1; offset < showcaseSlides.length; offset++) {
        const idx = (gsIndex + offset) % showcaseSlides.length;
        gsCards.appendChild(createCardElement(idx));
      }
    };

    const restartAutoProgress = () => {
      clearTimeout(autoTimer);
      if (topAnim) {
        topAnim.cancel();
        topAnim = null;
      }
      if (gsTopBar) gsTopBar.style.width = "0%";
      if (prefersReducedMotion || isHovered) return;

      if (gsTopBar && typeof gsTopBar.animate === "function") {
        topAnim = gsTopBar.animate(
          [{ width: "0%" }, { width: "100%" }],
          { duration: AUTO_MS, easing: "linear", fill: "forwards" }
        );
      }

      autoTimer = window.setTimeout(() => goToSlide(gsIndex + 1), AUTO_MS);
    };

    const goToSlide = (targetIndex) => {
      const nextIndex = (targetIndex + showcaseSlides.length) % showcaseSlides.length;
      if (nextIndex === gsIndex || isAnimating) return;

      const slide = showcaseSlides[nextIndex];

      // Reduced motion fallback: instant clean swap
      if (prefersReducedMotion || typeof HTMLElement.prototype.animate !== "function") {
        gsIndex = nextIndex;
        gsBgA.style.backgroundImage = `url('${slide.img}')`;
        if (gsKicker) gsKicker.textContent = slide.kicker;
        if (gsTitle) gsTitle.innerHTML = slide.title;
        if (gsDesc) gsDesc.textContent = slide.desc;
        if (gsProgressFill) gsProgressFill.style.width = `${((gsIndex + 1) / showcaseSlides.length) * 100}%`;
        if (gsCounter) gsCounter.textContent = String(gsIndex + 1).padStart(2, "0");
        renderInitialCards();
        return;
      }

      isAnimating = true;
      clearTimeout(autoTimer);
      if (topAnim) {
        topAnim.cancel();
        topAnim = null;
      }

      const sectionRect = gsSection.getBoundingClientRect();

      // 1. Find the source preview card to physically morph into fullscreen
      const sourceCard = gsCards.querySelector(`.gs-card[data-slide-idx="${nextIndex}"]`)
        || gsCards.firstElementChild;
      const sourceRect = sourceCard
        ? sourceCard.getBoundingClientRect()
        : {
            left: sectionRect.left + sectionRect.width * 0.55,
            top: sectionRect.top + sectionRect.height * 0.25,
            width: 220,
            height: 318,
          };

      // Snapshot current card left coordinates for smooth FLIP glide
      const prevRects = new Map();
      gsCards.querySelectorAll(".gs-card").forEach((card) => {
        prevRects.set(card.dataset.slideIdx, card.getBoundingClientRect().left);
      });

      // 2. Spawn the morphing card clone inside gsMorphStage (behind text & cards, above old bg)
      const clone = document.createElement("div");
      clone.className = "gs-morph-clone";
      const startLeft = sourceRect.left - sectionRect.left;
      const startTop = sourceRect.top - sectionRect.top;
      clone.style.left = `${startLeft}px`;
      clone.style.top = `${startTop}px`;
      clone.style.width = `${sourceRect.width}px`;
      clone.style.height = `${sourceRect.height}px`;
      clone.style.borderRadius = "18px";
      clone.innerHTML = `<img src="${slide.img}" alt="" />`;
      gsMorphStage.appendChild(clone);

      // Gently push the outgoing background backward for cinematic depth
      gsBgA.classList.add("is-receding");

      const morphAnim = clone.animate(
        [
          {
            left: `${startLeft}px`,
            top: `${startTop}px`,
            width: `${sourceRect.width}px`,
            height: `${sourceRect.height}px`,
            borderRadius: "18px",
          },
          {
            left: "0px",
            top: "0px",
            width: `${sectionRect.width}px`,
            height: `${sectionRect.height}px`,
            borderRadius: "0px",
          },
        ],
        {
          duration: MORPH_MS,
          easing: "cubic-bezier(0.25, 0.1, 0.25, 1)",
          fill: "forwards",
        }
      );

      // 3. Reorder the card deck immediately & FLIP-glide remaining cards smoothly left
      gsIndex = nextIndex;
      renderInitialCards();

      gsCards.querySelectorAll(".gs-card").forEach((card, i) => {
        const oldLeft = prevRects.get(card.dataset.slideIdx);
        const newLeft = card.getBoundingClientRect().left;

        if (typeof oldLeft === "number") {
          const dx = oldLeft - newLeft;
          if (Math.abs(dx) > 1) {
            card.animate(
              [
                { transform: `translate3d(${dx}px, 0, 0)` },
                { transform: "translate3d(0, 0, 0)" },
              ],
              {
                duration: 1550,
                easing: "cubic-bezier(0.25, 0.1, 0.25, 1)",
              }
            );
          }
        } else {
          // Newly entering card on the right glides smoothly in
          card.animate(
            [
              { opacity: 0, transform: "translate3d(68px, 0, 0) scale(0.92)" },
              { opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" },
            ],
            {
              duration: 1500,
              delay: Math.min(i * 60, 220),
              easing: "cubic-bezier(0.25, 0.1, 0.25, 1)",
              fill: "backwards",
            }
          );
        }
      });

      // 4. Smoothly swap left-side headline & copy synchronized with the morph
      if (gsContent) {
        gsContent.classList.add("is-exiting");
        window.setTimeout(() => {
          if (gsKicker) gsKicker.textContent = slide.kicker;
          if (gsTitle) gsTitle.innerHTML = slide.title;
          if (gsDesc) gsDesc.textContent = slide.desc;

          gsContent.classList.remove("is-exiting");
          gsContent.classList.add("is-entering");
          void gsContent.offsetWidth;
          gsContent.classList.remove("is-entering");
        }, 580);
      }

      if (gsProgressFill) {
        gsProgressFill.style.width = `${((gsIndex + 1) / showcaseSlides.length) * 100}%`;
      }
      if (gsCounter) {
        gsCounter.textContent = String(gsIndex + 1).padStart(2, "0");
      }

      // 5. Commit the finished morph with ZERO blink:
      //    swap bg image cleanly with transition disabled while clone still covers 100%,
      //    wait two animation frames for the GPU to paint, then remove the clone silently.
      morphAnim.onfinish = () => {
        gsBgA.classList.add("no-transition");
        gsBgA.style.backgroundImage = `url('${slide.img}')`;
        gsBgA.classList.remove("is-receding");
        void gsBgA.offsetWidth;

        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            clone.remove();
            gsBgA.classList.remove("no-transition");
            isAnimating = false;
            restartAutoProgress();
          });
        });
      };
    };

    // Initial render
    renderInitialCards();
    if (gsProgressFill) {
      gsProgressFill.style.width = `${(1 / showcaseSlides.length) * 100}%`;
    }
    restartAutoProgress();

    if (gsPrev) gsPrev.addEventListener("click", () => goToSlide(gsIndex - 1));
    if (gsNext) gsNext.addEventListener("click", () => goToSlide(gsIndex + 1));

    // Pause auto-advance while user interacts with the slider
    gsSection.addEventListener("mouseenter", () => {
      isHovered = true;
      clearTimeout(autoTimer);
      if (topAnim) topAnim.pause();
    });
    gsSection.addEventListener("mouseleave", () => {
      isHovered = false;
      if (!isAnimating) restartAutoProgress();
    });
  }

  /* ---------------------------------------------------------
     10. Social Media Icon Gloss Sweep (only on hover/click)
     --------------------------------------------------------- */
  document.querySelectorAll(".social-tile").forEach((tile) => {
    tile.addEventListener("click", () => {
      tile.classList.remove("is-shining");
      void tile.offsetWidth;
      tile.classList.add("is-shining");
      window.setTimeout(() => tile.classList.remove("is-shining"), 760);
    });
  });
})();
