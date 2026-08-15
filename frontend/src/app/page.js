'use client';

import { useRef } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

// Register GSAP ScrollTrigger
gsap.registerPlugin(ScrollTrigger);

export default function Home() {
  const containerRef = useRef(null);
  const streakRef = useRef(null);
  const restoreRef = useRef(null);
  const headerRef = useRef(null);
  const ctaRef = useRef(null);

  // Section references
  const secProblemRef = useRef(null);
  const secSolutionRef = useRef(null);
  const secFriendsRef = useRef(null);
  const secOneClickRef = useRef(null);

  useGSAP(() => {
    // 1. Entrance animations on load
    const tlIntro = gsap.timeline();
    tlIntro
      .fromTo(
        headerRef.current,
        { y: -50, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out' }
      )
      .fromTo(
        streakRef.current,
        { x: -100, opacity: 0 },
        { x: 0, opacity: 1, duration: 1, ease: 'power4.out' },
        '-=0.4'
      )
      .fromTo(
        restoreRef.current,
        { x: 100, opacity: 0 },
        { x: 0, opacity: 1, duration: 1, ease: 'power4.out' },
        '-=0.8'
      )
      .fromTo(
        '.opening-sub',
        { y: 30, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out' },
        '-=0.6'
      )
      .fromTo(
        ctaRef.current,
        { scale: 0.8, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.6, ease: 'back.out(1.7)' },
        '-=0.4'
      );

    // 2. Scroll-driven interactive timeline
    // Pins the main container and animates sections sequentially
    const pinTimeline = gsap.timeline({
      scrollTrigger: {
        trigger: containerRef.current,
        start: 'top top',
        end: '+=450%', // Scroll duration (length of timeline)
        scrub: 1,       // Link to scroll position with smooth catch-up
        pin: true,      // Pin screen while animating
        anticipatePin: 1,
      }
    });

    pinTimeline
      // --- Section 1: Opening Exit & Section 2: Problem Entrance ---
      .to('.sec-opening', { opacity: 0, pointerEvents: 'none', ease: 'power2.inOut' }, 'start')
      .to(streakRef.current, { xPercent: -120, ease: 'power2.inOut' }, 'start')
      .to(restoreRef.current, { xPercent: 120, ease: 'power2.inOut' }, 'start')
      .to('.opening-sub', { opacity: 0, y: -50, ease: 'power2.inOut' }, 'start')
      .to(ctaRef.current, { opacity: 0, scale: 0.5, ease: 'power2.inOut' }, 'start')
      
      // Reveal Problem Section
      .fromTo(secProblemRef.current, { opacity: 0, yPercent: 100, pointerEvents: 'none' }, { opacity: 1, yPercent: 0, pointerEvents: 'auto', ease: 'power2.inOut' }, 'start')
      
      // Word reveal in Problem Section
      .fromTo('.word-1', { opacity: 0, y: 50 }, { opacity: 1, y: 0, ease: 'power1.out' })
      .fromTo('.word-2', { opacity: 0, y: 50 }, { opacity: 1, y: 0, ease: 'power1.out' }, '+=0.1')
      .fromTo('.word-3', { opacity: 0, y: 50 }, { opacity: 1, y: 0, ease: 'power1.out' }, '+=0.1')
      .fromTo('.word-4', { opacity: 0, y: 50 }, { opacity: 1, y: 0, ease: 'power1.out' }, '+=0.1')
      
      // Smaller descriptions reveal
      .fromTo('.desc-item-1', { opacity: 0, x: -30 }, { opacity: 1, x: 0, ease: 'power1.out' }, '+=0.2')
      .fromTo('.desc-item-2', { opacity: 0, x: -30 }, { opacity: 1, x: 0, ease: 'power1.out' }, '+=0.1')
      .fromTo('.desc-item-3', { opacity: 0, x: -30 }, { opacity: 1, x: 0, ease: 'power1.out' }, '+=0.1')
      
      // WHY? text expansions
      .fromTo('.why-text', { scale: 0.5, opacity: 0 }, { scale: 1, opacity: 1, ease: 'back.out(2)' }, '+=0.2')

      // --- Transition to Section 3: Solution ---
      .to(secProblemRef.current, { opacity: 0, scale: 0.8, yPercent: -100, pointerEvents: 'none', ease: 'power2.inOut' }, 'solution-start')
      .fromTo(secSolutionRef.current, { opacity: 0, yPercent: 100, pointerEvents: 'none' }, { opacity: 1, yPercent: 0, pointerEvents: 'auto', ease: 'power2.inOut' }, 'solution-start')

      // Animate SAVE IT ONCE
      .fromTo('.sol-word-1', { opacity: 0, y: 50 }, { opacity: 1, y: 0, ease: 'power1.out' })
      .fromTo('.sol-word-2', { opacity: 0, y: 50 }, { opacity: 1, y: 0, ease: 'power1.out' }, '+=0.1')
      .fromTo('.sol-word-3', { opacity: 0, y: 50 }, { opacity: 1, y: 0, ease: 'power1.out' }, '+=0.1')

      // Checkmarks list
      .fromTo('.check-1', { opacity: 0, x: -50 }, { opacity: 1, x: 0, ease: 'back.out(1.5)' }, '+=0.2')
      .fromTo('.check-2', { opacity: 0, x: -50 }, { opacity: 1, x: 0, ease: 'back.out(1.5)' }, '+=0.1')
      .fromTo('.check-3', { opacity: 0, x: -50 }, { opacity: 1, x: 0, ease: 'back.out(1.5)' }, '+=0.1')
      .fromTo('.we-remember', { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, ease: 'power2.out' }, '+=0.2')

      // --- Transition to Section 4: Friends ---
      .to(secSolutionRef.current, { opacity: 0, xPercent: -100, pointerEvents: 'none', ease: 'power2.inOut' }, 'friends-start')
      .fromTo(secFriendsRef.current, { opacity: 0, xPercent: 100, pointerEvents: 'none' }, { opacity: 1, xPercent: 0, pointerEvents: 'auto', ease: 'power2.inOut' }, 'friends-start')

      // Animate Friends rows flying in from different directions
      .fromTo('.friend-row-1', { xPercent: -150, opacity: 0 }, { xPercent: 0, opacity: 1, ease: 'power2.out' })
      .fromTo('.friend-row-2', { xPercent: 150, opacity: 0 }, { xPercent: 0, opacity: 1, ease: 'power2.out' }, '+=0.15')
      .fromTo('.friend-row-3', { xPercent: -150, opacity: 0 }, { xPercent: 0, opacity: 1, ease: 'power2.out' }, '+=0.15')

      // --- Transition to Section 5: One Click ---
      .to(secFriendsRef.current, { opacity: 0, yPercent: -100, pointerEvents: 'none', ease: 'power2.inOut' }, 'one-click-start')
      .fromTo(secOneClickRef.current, { opacity: 0, yPercent: 100, pointerEvents: 'none' }, { opacity: 1, yPercent: 0, pointerEvents: 'auto', ease: 'power2.inOut' }, 'one-click-start')

      // Zoom typography and enter button
      .fromTo('.one-click-title', { scale: 0.7, opacity: 0 }, { scale: 1, opacity: 1, ease: 'power2.out' })
      .fromTo('.one-click-sub', { opacity: 0, y: 30 }, { opacity: 1, y: 0, ease: 'power2.out' }, '+=0.2')
      .fromTo('.enter-cta', { scale: 0.5, rotation: -10, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, ease: 'back.out(2)' }, '+=0.2');

  }, { scope: containerRef });

  return (
    <main ref={containerRef} className="scroll-container" style={{ backgroundColor: 'var(--color-base)' }}>
      {/* Editorial Floating Navigation */}
      <nav ref={headerRef} className="nav-bar">
        <div className="nav-logo font-display">
          STREAK<br />RESTORE
        </div>
        <div className="nav-links">
          <a href="#problem" className="slide-underline">Why</a>
          <a href="#solution" className="slide-underline">How</a>
          <a href="#friends" className="slide-underline">Friends</a>
        </div>
        <Link href="/app" className="nav-enter-btn btn-primary interactive-hover">
          ENTER APP &rarr;
        </Link>
      </nav>

      {/* Landing Page Content Wrapper */}
      <div className="scroll-wrapper">
        
        {/* SECTION 01 — Opening */}
        <section className="section sec-opening">
          <div className="opening-content">
            <h1 className="opening-logo">
              <span ref={streakRef} className="logo-word-left">STREAK</span>
              <span ref={restoreRef} className="logo-word-right">RESTORE</span>
            </h1>
            <div className="opening-sub">
              <p className="editorial-tagline">SAVE ONCE. RESTORE ANYTIME.</p>
              <p className="editorial-desc">
                Your details are stored locally. Re-trigger Snapchat lost streaks with a single, secure automated form submission.
              </p>
            </div>
            <div ref={ctaRef} className="opening-cta">
              <Link href="/app" className="btn-primary btn-giant interactive-hover">
                ENTER &rarr;
              </Link>
            </div>
          </div>
        </section>

        {/* SECTION 02 — The Problem */}
        <section ref={secProblemRef} className="section sec-problem" id="problem">
          <div className="section-content text-center">
            <h2 className="display-giant">
              <span className="word-1 block-span">YOU</span>
              <span className="word-2 block-span">TYPE IT</span>
              <span className="word-3 block-span">EVERY</span>
              <span className="word-4 block-span">TIME.</span>
            </h2>
            <div className="details-stack">
              <p className="desc-item desc-item-1">Your username.</p>
              <p className="desc-item desc-item-2">Your email.</p>
              <p className="desc-item desc-item-3">Your phone number.</p>
            </div>
            <h3 className="why-text">WHY?</h3>
          </div>
        </section>

        {/* SECTION 03 — The Solution */}
        <section ref={secSolutionRef} className="section sec-solution" id="solution">
          <div className="section-content">
            <h2 className="display-giant text-left">
              <span className="sol-word-1 block-span">SAVE</span>
              <span className="sol-word-2 block-span">IT</span>
              <span className="sol-word-3 block-span">ONCE.</span>
            </h2>
            <div className="solution-checklist">
              <div className="check-item check-1">
                <span className="checkmark">&bull;</span>
                USERNAME <span className="success-check">&nbsp;&#10003;</span>
              </div>
              <div className="check-item check-2">
                <span className="checkmark">&bull;</span>
                EMAIL <span className="success-check">&nbsp;&#10003;</span>
              </div>
              <div className="check-item check-3">
                <span className="checkmark">&bull;</span>
                PHONE <span className="success-check">&nbsp;&#10003;</span>
              </div>
            </div>
            <h3 className="we-remember text-right">WE REMEMBER.</h3>
          </div>
        </section>

        {/* SECTION 04 — Your Friends */}
        <section ref={secFriendsRef} className="section sec-friends" id="friends">
          <div className="section-content flex-col">
            <h2 className="display-title text-center">YOUR FRIENDS.</h2>
            <div className="friends-editorial-list">
              <div className="friend-row friend-row-1">
                <span className="friend-num font-display">01</span>
                <div className="friend-info">
                  <span className="friend-name font-display">AHMED</span>
                  <span className="friend-user">@ahmed123</span>
                </div>
              </div>
              <div className="friend-row friend-row-2">
                <span className="friend-num font-display">02</span>
                <div className="friend-info">
                  <span className="friend-name font-display">ALI</span>
                  <span className="friend-user">@ali456</span>
                </div>
              </div>
              <div className="friend-row friend-row-3">
                <span className="friend-num font-display">03</span>
                <div className="friend-info">
                  <span className="friend-name font-display">HAMZA</span>
                  <span className="friend-user">@hamza789</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 05 — One Click */}
        <section ref={secOneClickRef} className="section sec-one-click">
          <div className="section-content text-center">
            <h2 className="one-click-title display-giant">ONE CLICK.</h2>
            <p className="one-click-sub font-display">CHOOSE FRIEND. RESTORE.</p>
            <div className="enter-cta">
              <Link href="/app" className="btn-primary btn-giant font-display interactive-hover">
                LAUNCH APP &rarr;
              </Link>
            </div>
          </div>
        </section>

      </div>

      <style jsx global>{`
        /* Local layout helper rules specifically for scroll sections */
        .nav-bar {
          position: fixed;
          top: 0;
          left: 0;
          width: 100vw;
          padding: 30px 40px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          z-index: 1000;
        }

        .nav-logo {
          font-size: 1.5rem;
          color: var(--color-text);
          letter-spacing: -0.05em;
          line-height: 0.9;
        }

        .nav-links {
          display: flex;
          gap: 40px;
        }

        .nav-links a {
          color: var(--color-text);
          font-weight: 700;
          text-decoration: none;
          text-transform: uppercase;
          font-size: 1.1rem;
          position: relative;
        }

        .scroll-wrapper {
          position: relative;
          width: 100vw;
          height: 100vh;
        }

        .section {
          position: absolute;
          top: 0;
          left: 0;
          width: 100vw;
          height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 100px 40px;
          overflow: hidden;
        }

        .sec-opening {
          position: relative;
          z-index: 5;
        }

        .sec-problem, .sec-solution, .sec-friends, .sec-one-click {
          opacity: 0;
        }

        .opening-content {
          text-align: center;
          max-width: 1000px;
        }

        .opening-logo {
          font-size: clamp(2.5rem, 6vw, 6rem);
          display: flex;
          flex-direction: column;
          align-items: center;
          line-height: 0.8;
          color: var(--color-text);
          margin-bottom: 20px;
        }

        .logo-word-left {
          transform-origin: left;
        }

        .logo-word-right {
          transform-origin: right;
          color: var(--color-primary);
          -webkit-text-stroke: 4px var(--color-text);
        }

        .opening-sub {
          margin-top: 20px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 15px;
        }

        .editorial-tagline {
          font-family: var(--font-display);
          font-size: 2rem;
          font-weight: 800;
          background-color: var(--color-primary);
          color: var(--color-text);
          padding: 5px 15px;
          border: 3px solid var(--color-text);
          box-shadow: 4px 4px 0 var(--color-text);
        }

        .editorial-desc {
          max-width: 600px;
          font-size: 1.2rem;
          font-weight: 500;
          color: var(--color-muted);
          line-height: 1.4;
        }

        .btn-giant {
          padding: 25px 50px;
          font-size: 2rem;
          border-width: 4px;
          box-shadow: 8px 8px 0 var(--color-text);
        }

        .display-giant {
          font-size: clamp(2.2rem, 5.5vw, 5rem);
          line-height: 0.85;
          letter-spacing: -0.05em;
        }

        .display-title {
          font-size: clamp(2rem, 4.5vw, 3.8rem);
          margin-bottom: 40px;
        }

        .block-span {
          display: block;
        }

        .section-content {
          width: 100%;
          max-width: 1200px;
          display: flex;
          flex-direction: column;
          justify-content: center;
        }

        .text-center {
          align-items: center;
          text-align: center;
        }

        .text-left {
          align-items: flex-start;
          text-align: left;
        }

        .text-right {
          align-items: flex-end;
          text-align: right;
        }

        .details-stack {
          margin-top: 40px;
          display: flex;
          flex-direction: column;
          gap: 15px;
        }

        .desc-item {
          font-size: 2rem;
          font-weight: 700;
          text-transform: uppercase;
          color: var(--color-muted);
        }

        .why-text {
          font-size: clamp(3.2rem, 8vw, 6.5rem);
          color: var(--color-accent);
          margin-top: 30px;
        }

        .solution-checklist {
          margin: 40px 0;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .check-item {
          font-family: var(--font-display);
          font-size: clamp(1.4rem, 3.5vw, 2.5rem);
          font-weight: 800;
          display: flex;
          align-items: center;
          gap: 20px;
        }

        .checkmark {
          color: var(--color-primary);
        }

        .success-check {
          color: #00CC44;
        }

        .we-remember {
          font-size: clamp(2.2rem, 5.5vw, 4.8rem);
          color: var(--color-text);
        }

        .flex-col {
          flex-direction: column;
          align-items: center;
        }

        .friends-editorial-list {
          display: flex;
          flex-direction: column;
          gap: 15px;
          width: 100%;
          max-width: 800px;
        }

        .friend-row {
          display: flex;
          align-items: center;
          padding: 20px 40px;
          background-color: var(--color-primary);
          border: 3px solid var(--color-text);
          box-shadow: 6px 6px 0 var(--color-text);
          gap: 30px;
        }

        .friend-num {
          font-size: 2.5rem;
          color: var(--color-text);
          opacity: 0.5;
        }

        .friend-info {
          display: flex;
          flex-direction: column;
        }

        .friend-name {
          font-size: 2rem;
          line-height: 0.9;
        }

        .friend-user {
          font-size: 1.1rem;
          font-weight: 700;
          opacity: 0.7;
        }

        .one-click-sub {
          font-size: clamp(1.1rem, 2.5vw, 2rem);
          color: var(--color-muted);
          margin: 20px 0 40px;
        }

        .enter-cta {
          margin-top: 20px;
        }

        /* Mobile viewport optimization */
        @media (max-width: 768px) {
          .nav-bar {
            padding: 20px;
          }
          .nav-links {
            display: none; /* Hide navigation links on mobile */
          }
          .opening-logo {
            font-size: 4rem;
          }
          .btn-giant {
            padding: 15px 30px;
            font-size: 1.4rem;
          }
          .display-giant {
            font-size: 3rem;
          }
          .why-text {
            font-size: 4.5rem;
          }
          .friend-row {
            padding: 15px 20px;
            gap: 15px;
          }
          .friend-name {
            font-size: 1.5rem;
          }
        }
      `}</style>
    </main>
  );
}
