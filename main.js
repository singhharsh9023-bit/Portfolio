// ─── CONSTANTS ────────────────────────────────────────────────────────────────
const TOTAL_FRAMES = 61;

// ─── DOM ──────────────────────────────────────────────────────────────────────
const canvas        = document.getElementById('heroCanvas');
const ctx           = canvas.getContext('2d');
const loadingScreen = document.getElementById('loading-screen');
const progressBar   = document.getElementById('progress-bar');
const progressText  = document.getElementById('progress-text');
const text1         = document.getElementById('text-1');
const text2         = document.getElementById('text-2');
const text3         = document.getElementById('text-3');
const btnSystem     = document.getElementById('btn-system');
const btnLight      = document.getElementById('btn-light');
const btnDark       = document.getElementById('btn-dark');

// ─── STATE ────────────────────────────────────────────────────────────────────
let frames            = [];
let framesLoaded      = 0;
let ticking           = false;
let currentFrameIndex = 0;
let targetFrameIndex  = 0;
let isAnimating       = false;

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const padRow = (n) => n.toString().padStart(2, '0');
const lerp   = (a, b, t) => a + (b - a) * t;

// ─── THEME ────────────────────────────────────────────────────────────────────
function applyTheme(theme) {
  const html = document.documentElement;
  if (theme === 'system') {
    html.setAttribute('data-theme',
      window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  } else {
    html.setAttribute('data-theme', theme);
  }
  [btnSystem, btnLight, btnDark].forEach(b => b.classList.remove('active'));
  if (theme === 'system') btnSystem.classList.add('active');
  if (theme === 'light')  btnLight.classList.add('active');
  if (theme === 'dark')   btnDark.classList.add('active');
  localStorage.setItem('portfolio-theme', theme);
}

function initTheme() {
  const saved = localStorage.getItem('portfolio-theme') || 'dark';
  applyTheme(saved);
  btnSystem.addEventListener('click', () => applyTheme('system'));
  btnLight.addEventListener('click',  () => applyTheme('light'));
  btnDark.addEventListener('click',   () => applyTheme('dark'));
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (localStorage.getItem('portfolio-theme') === 'system') applyTheme('system');
  });
}

// ─── PRELOAD ──────────────────────────────────────────────────────────────────
function preloadImages() {
  for (let i = 0; i < TOTAL_FRAMES; i++) {
    const img = new Image();
    const src = `./sequence/frame_${padRow(i)}_delay-0.066s.png`;
    img.src = src;
    img.onload  = onImageLoad;
    img.onerror = () => { console.warn(`Missing: ${src}`); onImageLoad(); };
    frames.push(img);
  }
}

function onImageLoad() {
  framesLoaded++;
  const pct = (framesLoaded / TOTAL_FRAMES) * 100;
  progressBar.style.width = `${pct}%`;
  progressText.innerText  = `${Math.floor(pct)}%`;
  if (framesLoaded === TOTAL_FRAMES) {
    setTimeout(() => { loadingScreen.classList.add('hidden'); init(); }, 500);
  }
}

// ─── CANVAS ───────────────────────────────────────────────────────────────────
function resizeCanvas() {
  const wrap = document.querySelector('.sticky-wrap');
  const dpr  = window.devicePixelRatio || 1;
  const rect = wrap.getBoundingClientRect();
  canvas.width  = rect.width  * dpr;
  canvas.height = rect.height * dpr;
  ctx.scale(dpr, dpr);
  canvas.style.width  = `${rect.width}px`;
  canvas.style.height = `${rect.height}px`;
  drawFrame(Math.round(currentFrameIndex));
}

function drawFrame(index) {
  const i   = Math.max(0, Math.min(TOTAL_FRAMES - 1, Math.round(index)));
  const img = frames[i];
  if (!img || !img.complete || img.naturalWidth === 0) return;
  const lw    = canvas.clientWidth;
  const lh    = canvas.clientHeight;
  const scale = Math.max(lw / img.width, lh / img.height);
  const x     = (lw - img.width  * scale) / 2;
  const y     = (lh - img.height * scale) / 2;
  ctx.clearRect(0, 0, lw, lh);
  ctx.drawImage(img, x, y, img.width * scale, img.height * scale);
}

// ─── SMOOTH LERP LOOP ─────────────────────────────────────────────────────────
function smoothLoop() {
  const diff = Math.abs(targetFrameIndex - currentFrameIndex);
  if (diff < 0.08) {
    currentFrameIndex = targetFrameIndex;
    drawFrame(currentFrameIndex);
    isAnimating = false;
    return;
  }
  currentFrameIndex = lerp(currentFrameIndex, targetFrameIndex, 0.11);
  drawFrame(currentFrameIndex);
  requestAnimationFrame(smoothLoop);
}

function startSmooth() {
  if (!isAnimating) { isAnimating = true; requestAnimationFrame(smoothLoop); }
}

// ─── SCROLL ───────────────────────────────────────────────────────────────────
function getScrollProgress() {
  const max = document.body.scrollHeight - window.innerHeight;
  if (max <= 0) return 0;
  return Math.max(0, Math.min(1, window.scrollY / max));
}

function handleScroll() {
  const progress = getScrollProgress();
  targetFrameIndex = progress * (TOTAL_FRAMES - 1);
  startSmooth();
  updateParallaxText(progress);
  ticking = false;
}

// ─── PARALLAX TEXT ────────────────────────────────────────────────────────────
function initOverlayText() { updateParallaxText(getScrollProgress()); }

function updateParallaxText(progress) {
  const p = progress * 100;
  animateTextBlock(text1, p,  0, 22);
  animateTextBlock(text2, p, 28, 52);
  animateTextBlock(text3, p, 58, 82);
}

function animateTextBlock(el, pct, start, end) {
  if (pct >= start && pct <= end) {
    let opacity = 1;
    if (pct < start + 5)   opacity = (pct - start) / 5;
    else if (pct > end - 5) opacity = (end - pct) / 5;
    const localProg = (pct - start) / (end - start);
    const yOffset   = (0.5 - localProg) * 60;
    el.style.opacity = Math.max(0, Math.min(1, opacity)).toFixed(3);
    el.style.transform = el.classList.contains('center')
      ? `translate(-50%, calc(-50% + ${yOffset}px))`
      : `translateY(calc(-50% + ${yOffset}px))`;
  } else {
    el.style.opacity = '0';
  }
}

// ─── SCROLL REVEAL — cards + about images ────────────────────────────────────
function initScrollReveal() {
  const els = document.querySelectorAll('.hidden-card');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        setTimeout(() => {
          entry.target.classList.add('reveal-card');
          entry.target.classList.remove('hidden-card');
        }, i * 110);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
  els.forEach(el => observer.observe(el));
}

// ─── INIT ─────────────────────────────────────────────────────────────────────
function init() {
  resizeCanvas();
  initOverlayText();
  initScrollReveal();
  drawFrame(0);
  window.addEventListener('resize', resizeCanvas, { passive: true });
  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(handleScroll); ticking = true; }
  }, { passive: true });
}

// ─── BOOT ─────────────────────────────────────────────────────────────────────
initTheme();
preloadImages();