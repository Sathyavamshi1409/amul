/* ==========================================================================
   Amour Cool - Interactive Script
   ========================================================================== */

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';

// Register GSAP plugins
gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

// Configuration Constants
const FRAME_COUNT = 211;
const IMAGES = [];
let loadedCount = 0;
const PIN_DISTANCE = 1500; // Scroll depth for hero pin animation

// Canvas DOM & Context
const canvas = document.getElementById('animation-canvas');
const context = canvas.getContext('2d');

// HUD Control & Drawer elements
const animationHud = document.getElementById('animation-hud');
const hudToggleBtn = document.getElementById('hud-toggle-btn');
const hudCloseBtn = document.getElementById('hud-close-btn');
const hudPlayBtn = document.getElementById('btn-play-pause');
const speedControls = document.getElementById('speed-controls');
const selectSpeed = document.getElementById('select-speed');
const frameScrubber = document.getElementById('frame-scrubber');
const currentFrameNum = document.getElementById('current-frame-num');
const btnGyroToggle = document.getElementById('btn-gyro-toggle');

// State Variables
let isAutoPlaying = false;
let autoPlaySpeed = 1;
let autoPlayTween = null;
let depthEnabled = true;

// Parallax tracking variables
let targetParallaxX = 0;
let targetParallaxY = 0;
let currentParallaxX = 0;
let currentParallaxY = 0;

// Helper to format frame image filenames
const getFramePath = (index) => {
  return `/frames/ezgif-frame-${String(index + 1).padStart(3, '0')}.jpg`;
};

// 1. Image Preloader
function preloadImages() {
  const loaderProgressBar = document.getElementById('loader-progress-bar');
  const loaderText = document.getElementById('loader-text');
  const loader = document.getElementById('loader');

  return new Promise((resolve) => {
    for (let i = 1; i <= FRAME_COUNT; i++) {
      const img = new Image();
      img.onload = img.onerror = () => {
        loadedCount++;
        const percent = Math.round((loadedCount / FRAME_COUNT) * 100);
        
        if (loaderProgressBar) {
          loaderProgressBar.style.width = `${percent}%`;
        }
        if (loaderText) {
          loaderText.textContent = `Preloading frames: ${percent}%`;
        }

        if (loadedCount === FRAME_COUNT) {
          setTimeout(() => {
            if (loader) loader.classList.add('fade-out');
            resolve();
          }, 600);
        }
      };
      img.src = getFramePath(i);
      IMAGES.push(img);
    }
  });
}

// 2. Canvas Drawing Function (Cover Aspect Ratio + Center inside Grid Cell)
function drawFrame(index) {
  const img = IMAGES[index];
  if (!img) return;

  const parent = canvas.parentElement;
  if (!parent) return;

  const parentWidth = parent.clientWidth;
  const parentHeight = parent.clientHeight;

  // Set canvas dimension based on parent grid layout cell
  canvas.width = parentWidth;
  canvas.height = parentHeight;

  const imgRatio = img.width / img.height;
  const canvasRatio = parentWidth / parentHeight;

  let drawWidth, drawHeight;
  let offsetX = 0;
  let offsetY = 0;

  if (canvasRatio > imgRatio) {
    // Parent cell is wider (cover: fit width, crop height)
    drawWidth = parentWidth;
    drawHeight = parentWidth / imgRatio;
    offsetY = (parentHeight - drawHeight) / 2;
  } else {
    // Parent cell is taller (cover: fit height, crop width)
    drawHeight = parentHeight;
    drawWidth = parentHeight * imgRatio;
    offsetX = (parentWidth - drawWidth) / 2;
  }

  context.clearRect(0, 0, parentWidth, parentHeight);
  context.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
}

// 3. UI Display Synchronization
function updateFrameDisplay(frameIndex) {
  if (currentFrameNum) {
    currentFrameNum.textContent = frameIndex;
  }
  if (frameScrubber) {
    frameScrubber.value = frameIndex;
  }
  drawFrame(frameIndex);
}

// 4. Scroll-Bound Pinning & Revelations
let scrollTriggerInstance = null;

function initScrollAnimation() {
  if (scrollTriggerInstance) {
    scrollTriggerInstance.kill();
  }

  // Pin Hero Section and scrub canvas frames
  scrollTriggerInstance = ScrollTrigger.create({
    trigger: '#hero',
    start: 'top top',
    end: `+=${PIN_DISTANCE}`,
    pin: true,
    scrub: 0.8,
    onUpdate: (self) => {
      const frameIndex = Math.floor(self.progress * (FRAME_COUNT - 1));
      updateFrameDisplay(frameIndex);
    }
  });

  // Fade out hero text overlay at 30% of scroll progress
  gsap.fromTo('#hero-text-overlay',
    { opacity: 1, y: 0 },
    {
      opacity: 0,
      y: -40,
      ease: 'power1.out',
      scrollTrigger: {
        trigger: '#hero',
        start: 'top top',
        end: `+=${PIN_DISTANCE * 0.3}`,
        scrub: true
      }
    }
  );

  // Reveal nav links active states based on section
  const sections = ['hero', 'features', 'philosophy', 'signature', 'newsletter'];
  sections.forEach(id => {
    ScrollTrigger.create({
      trigger: `#${id}`,
      start: 'top 40%',
      end: 'bottom 40%',
      onEnter: () => activateNavLink(id),
      onEnterBack: () => activateNavLink(id)
    });
  });

  // Fade-in reveal animations for cards
  const cards = document.querySelectorAll('.feature-card');
  cards.forEach((card) => {
    gsap.fromTo(card, 
      { opacity: 0, y: 40 },
      {
        opacity: 1, 
        y: 0,
        duration: 0.8,
        scrollTrigger: {
          trigger: card,
          start: 'top 90%',
          toggleActions: 'play none none reverse'
        }
      }
    );
  });

  // Fade-in reveal for philosophy image
  gsap.fromTo('.philosophy-image-container', 
    { opacity: 0, x: -40 },
    {
      opacity: 1,
      x: 0,
      duration: 1,
      scrollTrigger: {
        trigger: '.philosophy-section',
        start: 'top 80%'
      }
    }
  );

  // Fade-in reveal for philosophy text
  gsap.fromTo('.philosophy-text-content', 
    { opacity: 0, x: 40 },
    {
      opacity: 1,
      x: 0,
      duration: 1,
      scrollTrigger: {
        trigger: '.philosophy-section',
        start: 'top 80%'
      }
    }
  );
}

function activateNavLink(sectionId) {
  const links = document.querySelectorAll('.nav-link');
  links.forEach(link => {
    link.classList.remove('active');
    if (link.getAttribute('href') === `#${sectionId}`) {
      link.classList.add('active');
    }
  });
}

// 5. HUD Animation Playback Controls

function startAutoPlay() {
  isAutoPlaying = true;
  hudPlayBtn.querySelector('.icon-play').classList.add('hidden');
  hudPlayBtn.querySelector('.icon-pause').classList.remove('hidden');
  hudPlayBtn.classList.add('toggle-active');
  speedControls.classList.remove('hidden');

  const currentScroll = window.scrollY;

  // Reset to top if scrolled past the hero pinned section
  if (currentScroll >= PIN_DISTANCE - 5 || currentScroll < 0) {
    gsap.set(window, { scrollTo: 0 });
  }

  const scrollProgress = window.scrollY / PIN_DISTANCE;
  const remainingProgress = 1 - scrollProgress;

  const baseDuration = 6.5; // Seconds for a full loop
  const duration = (remainingProgress * baseDuration) / autoPlaySpeed;

  autoPlayTween = gsap.to(window, {
    scrollTo: { y: PIN_DISTANCE, autoKill: true },
    duration: duration,
    ease: "none",
    onInterrupt: () => {
      stopAutoPlay();
    },
    onComplete: () => {
      // Return scroll to top and restart loop
      gsap.to(window, {
        scrollTo: 0,
        duration: 1.2,
        ease: "power2.inOut",
        onComplete: () => {
          if (isAutoPlaying) startAutoPlay();
        }
      });
    }
  });
}

function stopAutoPlay() {
  isAutoPlaying = false;
  if (autoPlayTween) {
    autoPlayTween.kill();
    autoPlayTween = null;
  }
  hudPlayBtn.querySelector('.icon-play').classList.remove('hidden');
  hudPlayBtn.querySelector('.icon-pause').classList.add('hidden');
  hudPlayBtn.classList.remove('toggle-active');
  speedControls.classList.add('hidden');
}

function toggleAutoPlay() {
  if (isAutoPlaying) {
    stopAutoPlay();
  } else {
    startAutoPlay();
  }
}

// 6. 3D Mouse Parallax
function updateParallax() {
  if (depthEnabled) {
    currentParallaxX += (targetParallaxX - currentParallaxX) * 0.08;
    currentParallaxY += (targetParallaxY - currentParallaxY) * 0.08;
    canvas.style.transform = `translate3d(${currentParallaxX}px, ${currentParallaxY}px, 0) scale(1.03)`;
  } else {
    currentParallaxX += (0 - currentParallaxX) * 0.08;
    currentParallaxY += (0 - currentParallaxY) * 0.08;
    canvas.style.transform = `translate3d(${currentParallaxX}px, ${currentParallaxY}px, 0) scale(1)`;
  }
  requestAnimationFrame(updateParallax);
}

// 7. Event Listeners Setup
function registerEventListeners() {
  // HUD Drawer Toggles
  if (hudToggleBtn && animationHud) {
    hudToggleBtn.addEventListener('click', () => {
      animationHud.classList.add('active');
      hudToggleBtn.classList.add('hidden');
    });
  }

  if (hudCloseBtn && animationHud) {
    hudCloseBtn.addEventListener('click', () => {
      animationHud.classList.remove('active');
      hudToggleBtn.classList.remove('hidden');
    });
  }

  // Play/Pause Playback Toggle
  if (hudPlayBtn) {
    hudPlayBtn.addEventListener('click', toggleAutoPlay);
  }

  // Auto-play speed multiplier selection
  if (selectSpeed) {
    selectSpeed.addEventListener('change', (e) => {
      autoPlaySpeed = parseFloat(e.target.value);
      if (isAutoPlaying) {
        stopAutoPlay();
        startAutoPlay();
      }
    });
  }

  // Manual scrubbing input slider
  if (frameScrubber) {
    frameScrubber.addEventListener('input', (e) => {
      stopAutoPlay();
      const frameIndex = parseInt(e.target.value);
      const targetScroll = (frameIndex / (FRAME_COUNT - 1)) * PIN_DISTANCE;
      
      window.scrollTo(0, targetScroll);
      updateFrameDisplay(frameIndex);
    });
  }

  // Gyro parallax toggle
  if (btnGyroToggle) {
    btnGyroToggle.addEventListener('click', () => {
      depthEnabled = !depthEnabled;
      if (depthEnabled) {
        btnGyroToggle.classList.add('toggle-active');
      } else {
        btnGyroToggle.classList.remove('toggle-active');
      }
    });
  }

  // Parallax mouse movements
  window.addEventListener('mousemove', (e) => {
    if (!depthEnabled) return;
    const normX = (e.clientX / window.innerWidth) - 0.5;
    const normY = (e.clientY / window.innerHeight) - 0.5;
    targetParallaxX = normX * 18;
    targetParallaxY = normY * 18;
  });

  // Screen resizing recalculations
  window.addEventListener('resize', () => {
    ScrollTrigger.refresh();
    const progress = Math.min(1, Math.max(0, window.scrollY / PIN_DISTANCE));
    const currentFrame = Math.floor(progress * (FRAME_COUNT - 1));
    updateFrameDisplay(isNaN(currentFrame) ? 0 : currentFrame);
  });

  // Watch manual scroll actions to halt auto-play playback
  window.addEventListener('scroll', () => {
    if (isAutoPlaying && !gsap.isTweening(window)) {
      stopAutoPlay();
    }
  }, { passive: true });
}

// 8. App Initializer Lifecycle
async function init() {
  // 1. Preload 211 images
  await preloadImages();

  // 2. Draw frame zero (which is frame 002.jpg)
  drawFrame(0);

  // 3. Setup scroll pin triggers
  initScrollAnimation();

  // 4. Register drawer, scrubber, play inputs
  registerEventListeners();

  // 5. Start gyro ticks
  updateParallax();
}

// Kickstart
init();
