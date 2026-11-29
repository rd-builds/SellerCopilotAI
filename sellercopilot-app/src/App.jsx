import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import * as THREE from 'three';
import {
  Sparkles,
  Copy,
  Check,
  Upload,
  FileSpreadsheet,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  ArrowRight,
  Menu,
  X,
  SlidersHorizontal,
  BarChart3,
  MessageSquare,
  Layers,
  AlertCircle,
  Loader2,
  Send,
  RefreshCw,
  CheckCircle2,
  ChevronRight,
  PenTool,
  Database,
  GitBranch,
} from 'lucide-react';

// Friend's workspace & dashboard integrations
import { AdGeniusWorkspace } from './adgenius/AdGeniusWorkspace';
import { InsightsWorkspace } from './insights/InsightsWorkspace';
import Dashboard from './Dashboard.jsx';

// Multilingual Voice Assistant integration
import { SUPPORTED_LANGUAGES, speakText, SpeechRecognitionSession } from './voice/voiceEngine.js';
import { askVoiceCopilot, isGeminiKeyConfigured } from './voice/voiceCopilotService.js';

// ============================================================================
// 1. MODULAR AI & ANALYTICS SERVICE LAYER (With Backend API Integration)
// ============================================================================
const aiService = {
  /**
   * Modular content generation service.
   * Configured to call a secure backend endpoint (`/api/generate`) when deployed,
   * with an intelligent local synthesis engine for immediate standalone execution.
   */
  async generateMarketingContent({ productName, description, audience, tone, contentType }) {
    const backendUrl = typeof window !== 'undefined' ? window.__SELLERCOPILOT_API_URL__ : null;

    if (backendUrl) {
      const response = await fetch(`${backendUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productName, description, audience, tone, contentType }),
      });
      if (!response.ok) throw new Error('Backend generation service unavailable.');
      return await response.json();
    }

    // Realistic processing delay for UI state fidelity
    await new Promise((resolve) => setTimeout(resolve, 520));

    if (!productName.trim()) {
      throw new Error('Please enter a product name before generating content.');
    }

    const baseName = productName.split('—')[0].trim();
    const slug = baseName.replace(/[^a-zA-Z0-9]/g, '');
    const audienceTag = `#${audience.replace(/[^a-zA-Z0-9]/g, '')}`;
    const cleanDesc =
      description.trim() ||
      'Precision-crafted everyday essential engineered for lasting comfort and clean silhouette.';

    let headline = '';
    let body = '';
    let hashtags = [];

    if (contentType === 'Product Description') {
      headline =
        tone === 'Persuasive & Bold'
          ? `${productName} — Built to Outperform Every Day`
          : tone === 'Editorial'
          ? `Studio Study: ${productName}`
          : `${productName} — Designed for ${audience}`;

      body =
        tone === 'Persuasive & Bold'
          ? `Elevate your daily routine with ${baseName}. ${cleanDesc} Engineered specifically for ${audience.toLowerCase()} who demand sharp aesthetics without sacrificing all-day utility.`
          : tone === 'Editorial'
          ? `A balanced study in proportion, texture, and function. ${productName} brings together ${
              cleanDesc.charAt(0).toLowerCase() + cleanDesc.slice(1)
            } Thoughtfully tailored for ${audience.toLowerCase()}.`
          : `Crafted for ${audience.toLowerCase()} who appreciate understated design and reliable performance. ${cleanDesc}`;

      hashtags = [`#${slug}`, audienceTag, '#ModernEssentials', '#CraftedQuality', '#EverydayGear'];
    } else if (contentType === 'Instagram Caption') {
      headline = `Instagram Feed & Carousel Copy — ${baseName}`;
      body =
        tone === 'Persuasive & Bold'
          ? `Meet the upgrade your daily lineup has been waiting for: ${productName}.\n\n${cleanDesc}\n\nTap the link in bio to shop before this limited run sells through.`
          : `Refined simplicity for ${audience.toLowerCase()}.\n\n${cleanDesc}\n\nExplore ${baseName} via the link in our bio.`;

      hashtags = [`#${slug}`, '#MinimalAesthetic', audienceTag, '#IndependentBrand', '#NewRelease'];
    } else if (contentType === 'Hashtags') {
      headline = `Curated Discovery & Niche Hashtag Cluster — ${baseName}`;
      body = `Three-tier discoverability set balancing direct brand recall, high-intent product search, and ${audience.toLowerCase()} community tags.`;
      hashtags = [
        `#${slug}`,
        audienceTag,
        '#MinimalistDesign',
        '#ModernCommerce',
        '#EverydayEssentials',
        '#CuratedGoods',
        '#DesignObjects',
        '#SmallBrandStudio',
      ];
    } else {
      headline = `Paid Social Campaign Copy — ${baseName}`;
      body = `Primary Headline: Smarter Everyday Performance.\nAd Copy: Built for ${audience.toLowerCase()}. ${cleanDesc} Discover ${productName} today.\nCall to Action: Shop Now`;
      hashtags = ['#TargetedCampaign', `#${slug}`, audienceTag, '#DirectToConsumer'];
    }

    return {
      headline,
      body,
      hashtags,
      meta: `AUDIENCE: ${audience.toUpperCase()} • TONE: ${tone.toUpperCase()}`,
    };
  },

  /**
   * Parses uploaded CSV text into structured SKU analytics.
   */
  parseSalesCsv(csvText) {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length < 2) {
      throw new Error('CSV must include a header row and at least one product row.');
    }

    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
    const nameIdx = headers.findIndex((h) => h.includes('product') || h.includes('name') || h.includes('sku'));
    const unitsIdx = headers.findIndex((h) => h.includes('unit') || h.includes('qty') || h.includes('order') || h.includes('sold'));
    const revIdx = headers.findIndex((h) => h.includes('rev') || h.includes('sales') || h.includes('total') || h.includes('amount'));

    if (nameIdx === -1 || (unitsIdx === -1 && revIdx === -1)) {
      throw new Error('CSV requires columns for Product Name and Units Sold or Revenue.');
    }

    const products = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map((c) => c.trim());
      const name = cols[nameIdx];
      if (!name) continue;
      const units = unitsIdx !== -1 ? parseFloat(cols[unitsIdx].replace(/[^0-9.-]/g, '')) || 0 : 10;
      const revenue =
        revIdx !== -1 ? parseFloat(cols[revIdx].replace(/[^0-9.-]/g, '')) || units * 48 : units * 48;
      products.push({ name, units: Math.round(units), revenue });
    }

    if (!products.length) {
      throw new Error('No valid product records found in CSV.');
    }

    products.sort((a, b) => b.units - a.units);
    const totalRevenue = products.reduce((sum, p) => sum + p.revenue, 0);
    const totalOrders = products.reduce((sum, p) => sum + p.units, 0);
    const best = products[0];
    const lowest = products[products.length - 1];

    return {
      products,
      totalRevenue,
      totalOrders,
      bestSeller: best,
      lowPerformer: lowest,
      recommendation: `Your ${lowest.name.toLowerCase()} (${lowest.units} units sold) are underperforming compared to ${best.name} (${best.units} units). Consider creating a targeted promotional campaign.`,
    };
  },
};

// ============================================================================
// 2. INITIAL ILLUSTRATIVE DEMO DATA
// ============================================================================
const INITIAL_ANALYTICS = {
  datasetName: 'demo_store_q4.csv',
  products: [
    { name: 'Merino Everyday Tee', units: 142, revenue: 6816 },
    { name: 'Structured Canvas Tote', units: 94, revenue: 4230 },
    { name: 'Minimalist Desk Organizer', units: 63, revenue: 2394 },
    { name: 'Cobalt Blue Sneakers', units: 19, revenue: 1380 },
  ],
  totalRevenue: 14820,
  totalOrders: 318,
  bestSeller: { name: 'Merino Everyday Tee', units: 142, revenue: 6816 },
  lowPerformer: { name: 'Cobalt Blue Sneakers', units: 19, revenue: 1380 },
  recommendation:
    'Your blue sneakers are underperforming compared to other products. Consider creating a targeted promotional campaign.',
  series: {
    '7D': [
      { label: 'MON', value: 410 },
      { label: 'TUE', value: 490 },
      { label: 'WED', value: 460 },
      { label: 'THU', value: 580 },
      { label: 'FRI', value: 640 },
      { label: 'SAT', value: 720 },
      { label: 'SUN', value: 690 },
    ],
    '30D': [
      { label: 'WK 01', value: 1840 },
      { label: 'WK 02', value: 2190 },
      { label: 'WK 03', value: 2080 },
      { label: 'WK 04', value: 2640 },
      { label: 'WK 05', value: 2930 },
      { label: 'WK 06', value: 3140 },
    ],
    '90D': [
      { label: 'MONTH 1', value: 11200 },
      { label: 'MONTH 2', value: 13450 },
      { label: 'MONTH 3', value: 14820 },
    ],
  },
};

const SAMPLE_CSV_CONTENT = `Product Name,Units Sold,Revenue
Merino Everyday Tee,164,7872
Structured Canvas Tote,112,5040
Minimalist Desk Organizer,78,2964
Ceramic Pour-Over Dripper,54,2268
Cobalt Blue Sneakers,21,1512`;

const ADGENIUS_PRESETS = [
  {
    label: 'Cobalt Blue Sneakers',
    name: 'AeroKnit Low-Top Sneakers — Cobalt Blue',
    desc: 'Breathable engineered knit upper in deep cobalt blue with lightweight dual-density cushioning, minimalist tonal laces, and ergonomic arch support.',
    audience: 'Urban Commuters',
    tone: 'Clean & Modern',
  },
  {
    label: 'Merino Everyday Tee',
    name: 'Merino Everyday Tee — Obsidian',
    desc: 'Ultra-fine 17.5-micron temperature-regulating merino wool jersey with tailored drape, odor resistance, and reinforced collar stitching.',
    audience: 'Minimalist Everyday Wear',
    tone: 'Editorial',
  },
  {
    label: 'Structured Canvas Tote',
    name: 'Structured Heavyweight Canvas Tote — Raw Ecru',
    desc: '18oz organic cotton duck canvas with water-repellent finish, padded 16-inch laptop sleeve, and solid brass hardware.',
    audience: 'Creative Professionals',
    tone: 'Persuasive & Bold',
  },
];

// ============================================================================
// 3. THREE.JS + GSAP SCROLLTRIGGER 3D PARTICLE ENGINE COMPONENT
// ============================================================================
function ParticleCanvas() {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let width = window.innerWidth;
    let height = window.innerHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.z = 11.5;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // Master group for spatial position & mouse tilt
    const masterGroup = new THREE.Group();
    scene.add(masterGroup);

    const PARTICLE_COUNT = 2850;
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const colors = new Float32Array(PARTICLE_COUNT * 3);

    // 7 distinct target geometries corresponding to the 7 scroll stages
    const stage1Sphere = new Float32Array(PARTICLE_COUNT * 3); // Hero: Dense Sphere
    const stage2Burst = new Float32Array(PARTICLE_COUNT * 3); // Problem: Expanded Dispersion
    const stage3Matrix = new Float32Array(PARTICLE_COUNT * 3); // AdGenius: Structured Geometric Prism
    const stage4Topology = new Float32Array(PARTICLE_COUNT * 3); // Insights: 3D Data Wave / Bar Matrix
    const stage5Acoustic = new Float32Array(PARTICLE_COUNT * 3); // Voice: Concentric Harmonic Rings
    const stage6Trails = new Float32Array(PARTICLE_COUNT * 3); // How It Works: Horizontal Flow Streams
    const stage7Emblem = new Float32Array(PARTICLE_COUNT * 3); // Final CTA: SellerCopilot Orbital Emblem

    const cObsidian = new THREE.Color('#09090B');
    const cSlate = new THREE.Color('#52525B');
    const cIndigo = new THREE.Color('#4F46E5');
    const cElectric = new THREE.Color('#2563EB');
    const cViolet = new THREE.Color('#7C3AED');

    const goldenRatio = (1 + Math.sqrt(5)) / 2;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const i3 = i * 3;
      const theta = (2 * Math.PI * i) / goldenRatio;
      const phi = Math.acos(1 - (2 * (i + 0.5)) / PARTICLE_COUNT);

      // Unit sphere coordinates
      const ux = Math.cos(theta) * Math.sin(phi);
      const uy = Math.sin(theta) * Math.sin(phi);
      const uz = Math.cos(phi);

      // Stage 1: Hero Sphere (Radius 3.15)
      const r1 = 3.15 + (i % 19 === 0 ? 0.14 : 0);
      stage1Sphere[i3] = ux * r1;
      stage1Sphere[i3 + 1] = uy * r1;
      stage1Sphere[i3 + 2] = uz * r1;

      // Initialize buffer at Stage 1
      positions[i3] = stage1Sphere[i3];
      positions[i3 + 1] = stage1Sphere[i3 + 1];
      positions[i3 + 2] = stage1Sphere[i3 + 2];

      // Stage 2: Expanded Radial Burst & Drift across screen
      const burstScale = 5.8 + (i % 13) * 0.48;
      stage2Burst[i3] = ux * burstScale * 1.45 + Math.sin(i * 0.37) * 1.8;
      stage2Burst[i3 + 1] = uy * burstScale * 1.05 + Math.cos(i * 0.29) * 1.2;
      stage2Burst[i3 + 2] = uz * burstScale * 0.85;

      // Stage 3: AdGenius — Structured Octahedral / Cubic Creative Lattice
      const gridDim = 14;
      const gx = ((i % gridDim) / (gridDim - 1) - 0.5) * 4.4;
      const gy = ((Math.floor(i / gridDim) % gridDim) / (gridDim - 1) - 0.5) * 4.4;
      const gz = ((Math.floor(i / (gridDim * gridDim)) % gridDim) / (gridDim - 1) - 0.5) * 4.4;
      // Blend cubic grid with subtle spherical envelope
      stage3Matrix[i3] = gx * 0.72 + ux * 1.1;
      stage3Matrix[i3 + 1] = gy * 0.72 + uy * 1.1;
      stage3Matrix[i3 + 2] = gz * 0.72 + uz * 1.1;

      // Stage 4: Insights — 3D Multi-layered Data Wave Topology
      const cols = 60;
      const rows = Math.ceil(PARTICLE_COUNT / cols);
      const colIdx = i % cols;
      const rowIdx = Math.floor(i / cols);
      const wx = (colIdx / cols - 0.5) * 9.5;
      const wz = (rowIdx / rows - 0.5) * 5.2;
      const wy =
        Math.sin(wx * 0.85) * 0.95 +
        Math.cos(wz * 1.15) * 0.65 +
        (colIdx % 6 === 0 ? 0.45 : 0) -
        0.4;
      stage4Topology[i3] = wx;
      stage4Topology[i3 + 1] = wy;
      stage4Topology[i3 + 2] = wz;

      // Stage 5: Voice Assistant — Concentric Harmonic Acoustic Ring
      const ringGroup = i % 5;
      const ringRadius = 1.15 + ringGroup * 0.58;
      const ringAngle = (i / PARTICLE_COUNT) * Math.PI * 22;
      const harmonicWave = Math.sin(ringAngle * (3 + ringGroup)) * 0.28;
      stage5Acoustic[i3] = Math.cos(ringAngle) * ringRadius;
      stage5Acoustic[i3 + 1] = Math.sin(ringAngle) * ringRadius * 0.85 + harmonicWave;
      stage5Acoustic[i3 + 2] = Math.sin(ringAngle * 2 + ringGroup) * 0.55;

      // Stage 6: How It Works — 3 Parallel Horizontal Kinetic Data Streams
      const lane = (i % 3) - 1; // -1, 0, 1
      const progressAlong = ((i * 7) % PARTICLE_COUNT) / PARTICLE_COUNT;
      const tx = (progressAlong - 0.5) * 12.5;
      const ty = lane * 1.35 + Math.sin(tx * 0.9 + lane) * 0.25;
      const tz = Math.cos(tx * 0.9 + lane) * 0.45;
      stage6Trails[i3] = tx;
      stage6Trails[i3 + 1] = ty;
      stage6Trails[i3 + 2] = tz;

      // Stage 7: Final CTA — SellerCopilot AI Geometric Emblem (Core + Dual Orbital Rings)
      const emblemPart = i % 4;
      if (emblemPart === 0) {
        // Dense Central Core
        stage7Emblem[i3] = ux * 1.05;
        stage7Emblem[i3 + 1] = uy * 1.05;
        stage7Emblem[i3 + 2] = uz * 1.05;
      } else if (emblemPart === 1) {
        // Tilted Equatorial Orbital Ring
        const a = (i / PARTICLE_COUNT) * Math.PI * 18;
        const rx = Math.cos(a) * 2.55;
        const ry = Math.sin(a) * 0.42;
        const rz = Math.sin(a) * 2.55;
        // Tilt 30 deg
        stage7Emblem[i3] = rx * 0.866 - ry * 0.5;
        stage7Emblem[i3 + 1] = rx * 0.5 + ry * 0.866;
        stage7Emblem[i3 + 2] = rz;
      } else if (emblemPart === 2) {
        // Counter-tilted Meridian Orbital Ring
        const a = (i / PARTICLE_COUNT) * Math.PI * 18;
        const rx = Math.cos(a) * 2.55;
        const ry = Math.sin(a) * 0.42;
        const rz = Math.sin(a) * 2.55;
        stage7Emblem[i3] = rx * 0.866 + ry * 0.5;
        stage7Emblem[i3 + 1] = -rx * 0.5 + ry * 0.866;
        stage7Emblem[i3 + 2] = rz;
      } else {
        // Outer Geodesic Halo
        const a = (i / PARTICLE_COUNT) * Math.PI * 14;
        stage7Emblem[i3] = Math.cos(a) * 1.85;
        stage7Emblem[i3 + 1] = Math.sin(a) * 1.85;
        stage7Emblem[i3 + 2] = Math.sin(a * 3) * 0.25;
      }

      // Assign monochrome + restrained indigo/electric-blue/violet palette
      let chosenColor = cObsidian;
      if (i % 11 === 0) chosenColor = cIndigo;
      else if (i % 17 === 0) chosenColor = cElectric;
      else if (i % 29 === 0) chosenColor = cViolet;
      else if (i % 2 === 0) chosenColor = cSlate;

      colors[i3] = chosenColor.r;
      colors[i3 + 1] = chosenColor.g;
      colors[i3 + 2] = chosenColor.b;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // Crisp circular point sprite texture via canvas
    const spriteCanvas = document.createElement('canvas');
    spriteCanvas.width = 32;
    spriteCanvas.height = 32;
    const sCtx = spriteCanvas.getContext('2d');
    sCtx.beginPath();
    sCtx.arc(16, 16, 13, 0, Math.PI * 2);
    sCtx.fillStyle = '#FFFFFF';
    sCtx.fill();
    const pointTexture = new THREE.CanvasTexture(spriteCanvas);

    const pointsMaterial = new THREE.PointsMaterial({
      size: 0.068,
      map: pointTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      sizeAttenuation: true,
    });

    const particleSystem = new THREE.Points(geometry, pointsMaterial);
    masterGroup.add(particleSystem);

    // Subtle Geodesic Wireframe Mesh inside the Hero & Final Emblem
    const wireGeo = new THREE.IcosahedronGeometry(3.08, 2);
    const wireEdges = new THREE.EdgesGeometry(wireGeo);
    const wireMat = new THREE.LineBasicMaterial({
      color: '#4F46E5',
      transparent: true,
      opacity: 0.12,
    });
    const wireframeMesh = new THREE.LineSegments(wireEdges, wireMat);
    masterGroup.add(wireframeMesh);

    // Outer Orbital Guide Ring
    const ringGeo = new THREE.RingGeometry(3.52, 3.54, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#09090B',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.14,
    });
    const outerRing = new THREE.Mesh(ringGeo, ringMat);
    outerRing.rotation.x = Math.PI * 0.36;
    outerRing.rotation.y = Math.PI * 0.18;
    masterGroup.add(outerRing);

    // Smooth Scroll-Scrubbed Choreography State (Zero external GSAP dependency)
    const animState = {
      scrollProgress: 0,
      targetProgress: 0,
    };

    const handleScroll = () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      animState.targetProgress = Math.max(
        0,
        Math.min(1, window.scrollY / maxScroll)
      );
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });

    // Mouse Parallax Tracking
    const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
    const handleMouseMove = (e) => {
      mouse.targetX = (e.clientX / width - 0.5) * 2;
      mouse.targetY = (e.clientY / height - 0.5) * 2;
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    const handleResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    window.addEventListener('resize', handleResize);

    // Interpolation helper across the 7 stages
    const stages = [
      stage1Sphere,
      stage2Burst,
      stage3Matrix,
      stage4Topology,
      stage5Acoustic,
      stage6Trails,
      stage7Emblem,
    ];

    let baseRotationY = 0;
    let frameId;

    const animate = () => {
      frameId = requestAnimationFrame(animate);

      // Inertial scrub interpolation matching ScrollTrigger scrub: 0.85
      animState.scrollProgress +=
        (animState.targetProgress - animState.scrollProgress) * 0.08;

      const p = animState.scrollProgress; // 0.0 -> 1.0
      const scaled = p * (stages.length - 1); // 0.0 -> 6.0
      const idxA = Math.min(stages.length - 1, Math.floor(scaled));
      const idxB = Math.min(stages.length - 1, idxA + 1);
      const localT = scaled - idxA;
      // Smooth cubic ease between stages
      const easeT = localT * localT * (3 - 2 * localT);

      const bufA = stages[idxA];
      const bufB = stages[idxB];
      const posAttr = geometry.attributes.position;
      const arr = posAttr.array;

      for (let i = 0; i < arr.length; i++) {
        arr[i] = bufA[i] + (bufB[i] - bufA[i]) * easeT;
      }
      posAttr.needsUpdate = true;

      // Progressive rotation velocity increase on scroll
      const midScrollActivity = Math.sin(p * Math.PI); // peaks during middle sections
      const velocity = 0.0024 + midScrollActivity * 0.0075;
      baseRotationY += velocity;

      // Smooth mouse parallax
      mouse.x += (mouse.targetX - mouse.x) * 0.05;
      mouse.y += (mouse.targetY - mouse.y) * 0.05;

      // Spatial X/Y positioning per section so particles frame UI cleanly
      const isDesktop = width >= 1024;
      let targetX = isDesktop ? 3.55 : 0.0;
      let targetY = isDesktop ? 0.15 : -1.35;
      let targetScale = isDesktop ? 1.0 : 0.68;

      if (p < 0.16) {
        // Stage 1: Hero right-aligned sphere partially extending off viewport
        targetX = isDesktop ? 3.65 : 0;
        targetY = isDesktop ? 0.15 : -1.4;
      } else if (p < 0.34) {
        // Stage 2: Problem section dispersion across viewport
        targetX = 0;
        targetY = 0;
      } else if (p < 0.52) {
        // Stage 3: AdGenius subtle right/background prism
        targetX = isDesktop ? 3.8 : 0;
        targetY = 0;
        targetScale = isDesktop ? 0.85 : 0.6;
      } else if (p < 0.68) {
        // Stage 4: Insights 3D Data Wave across lower backdrop
        targetX = 0;
        targetY = -0.35;
        targetScale = isDesktop ? 0.92 : 0.62;
      } else if (p < 0.82) {
        // Stage 5: Voice Assistant harmonic ring on left/center backdrop
        targetX = isDesktop ? -3.4 : 0;
        targetY = 0;
        targetScale = isDesktop ? 0.88 : 0.62;
      } else if (p < 0.91) {
        // Stage 6: How It Works horizontal trails
        targetX = 0;
        targetY = 0.1;
      } else {
        // Stage 7: Final CTA coalesced SellerCopilot AI Emblem on right
        targetX = isDesktop ? 3.1 : 0;
        targetY = isDesktop ? 0.05 : -1.55;
        targetScale = isDesktop ? 0.95 : 0.68;
      }

      masterGroup.position.x += (targetX - masterGroup.position.x) * 0.06;
      masterGroup.position.y += (targetY - masterGroup.position.y) * 0.06;
      masterGroup.scale.setScalar(
        masterGroup.scale.x + (targetScale - masterGroup.scale.x) * 0.06
      );

      particleSystem.rotation.y = baseRotationY + mouse.x * 0.25;
      particleSystem.rotation.x = 0.22 + mouse.y * 0.18;

      // Wireframe & orbital ring visibility at Hero (p ~ 0) and Final CTA (p ~ 1)
      const cohesion = Math.max(0, 1 - p * 5.5) + Math.max(0, (p - 0.86) * 7.1);
      const clampedCohesion = Math.min(1, cohesion);
      wireMat.opacity = clampedCohesion * 0.13;
      ringMat.opacity = clampedCohesion * 0.16;
      wireframeMesh.rotation.y = -baseRotationY * 0.6;
      outerRing.rotation.z = baseRotationY * 0.4;

      // Subtle opacity attenuation during dense UI sections so text legibility remains 100% crisp
      pointsMaterial.opacity = 0.32 + clampedCohesion * 0.56;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      geometry.dispose();
      pointsMaterial.dispose();
      wireGeo.dispose();
      wireEdges.dispose();
      wireMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      pointTexture.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-0"
    />
  );
}

// ============================================================================
// 4. REUSABLE BRAND LOGO & NAVIGATION BAR
// ============================================================================
function BrandLogo() {
  return (
    <div className="flex items-center gap-3 select-none">
      <div className="w-8 h-8 rounded-[3px] bg-[#09090B] flex items-center justify-center border border-[#09090B]">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="8.5" stroke="#FFFFFF" strokeWidth="1.3" strokeDasharray="2 2" />
          <ellipse
            cx="12"
            cy="12"
            rx="8.5"
            ry="3.6"
            transform="rotate(-32 12 12)"
            stroke="#818CF8"
            strokeWidth="1.6"
          />
          <circle cx="12" cy="12" r="2.2" fill="#FFFFFF" />
        </svg>
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className="font-display font-semibold text-[16px] tracking-[-0.025em] text-[#09090B]">
          SellerCopilot
        </span>
        <span className="font-mono text-[10.5px] font-medium px-1.5 py-0.5 rounded-[2px] bg-[#F4F4F6] border border-[#E2E3E8] text-[#4F46E5]">
          AI
        </span>
      </div>
    </div>
  );
}

function Navbar({ onOpenAuth, onNavigate, onOpenDashboard }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { label: 'Features', target: 'adgenius-section' },
    { label: 'How it works', target: 'how-it-works-section' },
    { label: 'Voice Assistant', target: 'voice-section' },
    { label: 'About', target: 'problem-section' },
  ];

  const handleLinkClick = (targetId) => {
    setMobileOpen(false);
    onNavigate(targetId);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAFAFB]/85 backdrop-blur-md border-b border-[#E2E3E8]">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 h-16 flex items-center justify-between">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="cursor-pointer text-left"
        >
          <BrandLogo />
        </button>

        {/* Desktop Nav Links */}
        <nav className="hidden md:flex items-center gap-8 text-[13.5px] font-medium text-[#52525B]">
          {navLinks.map((item) => (
            <button
              key={item.target}
              type="button"
              onClick={() => handleLinkClick(item.target)}
              className="hover:text-[#09090B] transition-colors cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Desktop Right Actions */}
        <div className="hidden md:flex items-center gap-4">
          <button
            type="button"
            onClick={onOpenAuth}
            className="text-[13.5px] font-medium text-[#52525B] hover:text-[#09090B] px-2.5 py-1.5 transition cursor-pointer"
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('adgenius-section')}
            className="bg-[#09090B] hover:bg-[#1E1E24] text-white text-[13px] font-medium px-4 py-2 rounded-[3px] border border-[#09090B] transition inline-flex items-center gap-2 cursor-pointer"
          >
            <span>Open AdGenius Studio →</span>
          </button>
        </div>

        {/* Mobile Hamburger Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle navigation menu"
          className="md:hidden p-2 rounded-[3px] border border-[#E2E3E8] bg-white text-[#09090B]"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-b border-[#E2E3E8] px-5 py-5 space-y-3">
          {navLinks.map((item) => (
            <button
              key={item.target}
              type="button"
              onClick={() => handleLinkClick(item.target)}
              className="block w-full text-left py-2 text-[15px] font-medium text-[#09090B] border-b border-[#F4F4F6]"
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenAuth();
              }}
              className="w-full py-2.5 text-[14px] font-medium text-[#09090B] border border-[#E2E3E8] rounded-[3px] bg-[#FAFAFB]"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('adgenius-section')}
              className="w-full py-2.5 text-[14px] font-medium text-white bg-[#09090B] rounded-[3px] flex items-center justify-center gap-2"
            >
              <span>Open AdGenius Studio →</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

// ============================================================================
// 5. SECTION 1: HERO SECTION
// ============================================================================
function HeroSection({ onNavigate }) {
  return (
    <section
      id="hero-section"
      className="relative min-h-[calc(100vh-4rem)] flex flex-col justify-between border-b border-[#E2E3E8] overflow-hidden"
    >
      <div className="max-w-[1360px] w-full mx-auto px-5 sm:px-8 lg:px-12 pt-16 pb-20 lg:pt-24 lg:pb-24 my-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column Content */}
          <div className="lg:col-span-7 xl:col-span-6 relative z-10">
            <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-[3px] bg-white/95 border border-[#E2E3E8] mb-7">
              <span className="w-1.5 h-1.5 rounded-full bg-[#4F46E5]" />
              <span className="font-mono text-[11px] font-medium tracking-[0.08em] uppercase text-[#09090B]">
                THE AI GROWTH PARTNER FOR ONLINE SELLERS
              </span>
            </div>

            <h1 className="font-display font-semibold text-[44px] sm:text-[62px] lg:text-[74px] leading-[1.02] tracking-[-0.035em] text-[#09090B] mb-6">
              Your business.
              <br />
              Smarter with{' '}
              <span className="bg-gradient-to-r from-[#09090B] via-[#4F46E5] to-[#2563EB] bg-clip-text text-transparent">
                AI.
              </span>
            </h1>

            <p className="text-[16px] sm:text-[18px] leading-[1.6] text-[#52525B] max-w-[540px] mb-9">
              Understand your sales, create better marketing and grow your e-commerce business — all
              from one intelligent workspace.
            </p>

            <div className="flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onNavigate('adgenius-section')}
                className="bg-[#09090B] hover:bg-[#1E1E24] text-white text-[14px] font-medium px-6 py-3.5 rounded-[3px] border border-[#09090B] transition inline-flex items-center gap-2.5 cursor-pointer"
              >
                <span>Explore SellerCopilot</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('how-it-works-section')}
                className="bg-white/95 hover:bg-[#F4F4F6] text-[#09090B] text-[14px] font-medium px-6 py-3.5 rounded-[3px] border border-[#E2E3E8] transition inline-flex items-center gap-2 cursor-pointer"
              >
                <span>See how it works</span>
              </button>
            </div>

            <div className="mt-12 pt-5 border-t border-[#E2E3E8]/80 max-w-md flex items-center justify-between font-mono text-[11px] text-[#52525B]">
              <span>WORKSPACE // UNIFIED COMMERCE</span>
              <span className="text-[#4F46E5]">● WEBGL TELEMETRY ACTIVE</span>
            </div>
          </div>

          {/* Right Column Viewport Window for Three.js Particle Globe */}
          <div className="lg:col-span-5 xl:col-span-6 h-[300px] sm:h-[380px] lg:h-[460px] relative pointer-events-none">
            <div className="hidden lg:flex items-center gap-2 absolute right-4 top-4 font-mono text-[10px] text-[#52525B]/80 tracking-widest bg-white/80 px-2.5 py-1 border border-[#E2E3E8] rounded-[2px]">
              <span>SPHERE_NODE // 2,850 PTS</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Horizontal Value Proposition Strip */}
      <div className="w-full bg-white/90 backdrop-blur-sm border-t border-[#E2E3E8] relative z-10">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E2E3E8]">
            <div className="py-4 sm:px-6 first:sm:pl-0 flex items-center justify-between sm:justify-center gap-3">
              <span className="font-mono text-[11px] text-[#4F46E5]">01</span>
              <span className="font-display font-medium text-[14px] tracking-[-0.01em] text-[#09090B]">
                Smarter Insights
              </span>
            </div>
            <div className="py-4 sm:px-6 flex items-center justify-between sm:justify-center gap-3">
              <span className="font-mono text-[11px] text-[#2563EB]">02</span>
              <span className="font-display font-medium text-[14px] tracking-[-0.01em] text-[#09090B]">
                AI-Powered Marketing
              </span>
            </div>
            <div className="py-4 sm:px-6 last:sm:pr-0 flex items-center justify-between sm:justify-center gap-3">
              <span className="font-mono text-[11px] text-[#7C3AED]">03</span>
              <span className="font-display font-medium text-[14px] tracking-[-0.01em] text-[#09090B]">
                Voice-First Assistance
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// 6. SECTION 2: THE PROBLEM
// ============================================================================
function ProblemSection() {
  const problems = [
    {
      id: '01',
      title: 'Marketing takes time',
      description: 'Sellers struggle to create attractive product descriptions and advertisements.',
      icon: PenTool,
      accent: 'group-hover:border-[#4F46E5]/50',
      diagram: (
        <div className="mb-7 h-16 border border-[#E2E3E8] rounded-[3px] bg-[#FAFAFB] px-4 flex items-center gap-3">
          <div className="space-y-1.5 flex-1">
            <div className="h-1.5 w-2/3 bg-[#09090B]/20 rounded-[1px]" />
            <div className="h-1.5 w-full bg-[#09090B]/10 rounded-[1px]" />
            <div className="h-1.5 w-4/5 bg-[#4F46E5]/35 rounded-[1px]" />
          </div>
          <span className="font-mono text-[10px] text-[#52525B] border border-[#E2E3E8] bg-white px-2 py-1 rounded-[2px]">
            MANUAL COPY
          </span>
        </div>
      ),
    },
    {
      id: '02',
      title: 'Sales data is confusing',
      description: 'Sellers struggle to understand which products are performing well.',
      icon: Database,
      accent: 'group-hover:border-[#2563EB]/50',
      diagram: (
        <div className="mb-7 h-16 border border-[#E2E3E8] rounded-[3px] bg-[#FAFAFB] px-4 flex items-end justify-between pb-2.5 pt-3 gap-2">
          <div className="w-full bg-[#09090B]/15 h-4 rounded-[1px]" />
          <div className="w-full bg-[#09090B]/15 h-8 rounded-[1px]" />
          <div className="w-full bg-[#2563EB]/40 h-3 rounded-[1px]" />
          <div className="w-full bg-[#09090B]/15 h-9 rounded-[1px]" />
          <div className="w-full bg-[#09090B]/15 h-5 rounded-[1px]" />
          <span className="font-mono text-[10px] text-[#52525B] pl-2 self-center shrink-0">
            RAW CSV
          </span>
        </div>
      ),
    },
    {
      id: '03',
      title: 'Decisions become guesswork',
      description: 'Sellers lack accessible tools to turn data into useful actions.',
      icon: GitBranch,
      accent: 'group-hover:border-[#7C3AED]/50',
      diagram: (
        <div className="mb-7 h-16 border border-[#E2E3E8] rounded-[3px] bg-[#FAFAFB] px-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full border border-[#09090B]" />
            <span className="w-9 h-[1px] bg-[#E2E3E8]" />
            <span className="w-2 h-2 rounded-full border border-dashed border-[#52525B]" />
            <span className="w-9 h-[1px] bg-[#E2E3E8]" />
            <span className="w-2 h-2 rounded-full border border-dashed border-[#52525B]" />
          </div>
          <span className="font-mono text-[10px] text-[#52525B]">NO SIGNAL</span>
        </div>
      ),
    },
  ];

  return (
    <section
      id="problem-section"
      className="py-24 lg:py-28 border-b border-[#E2E3E8] bg-[#FAFAFB]/88 backdrop-blur-[2px] relative z-10"
    >
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="max-w-3xl mb-14">
          <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#52525B] mb-3">
            THE OPERATIONAL BOTTLENECK
          </div>
          <h2 className="font-display font-semibold text-[30px] sm:text-[42px] leading-[1.12] tracking-[-0.03em] text-[#09090B]">
            Running an online business shouldn't mean doing everything manually.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 border border-[#E2E3E8] bg-white divide-y md:divide-y-0 md:divide-x divide-[#E2E3E8] rounded-[4px]">
          {problems.map((item) => {
            const IconComponent = item.icon;
            return (
              <div
                key={item.id}
                className="p-8 lg:p-10 flex flex-col justify-between group hover:bg-[#F4F4F6]/45 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between mb-8">
                    <div
                      className={`w-10 h-10 rounded-[3px] border border-[#E2E3E8] bg-[#FAFAFB] flex items-center justify-center text-[#09090B] transition-colors ${item.accent}`}
                    >
                      <IconComponent className="w-4 h-4 stroke-[1.5]" />
                    </div>
                    <span className="font-mono text-[11px] text-[#52525B]">ISSUE // {item.id}</span>
                  </div>

                  {item.diagram}

                  <h3 className="font-display font-semibold text-[20px] tracking-[-0.02em] text-[#09090B] mb-2.5">
                    {item.title}
                  </h3>
                  <p className="text-[14.5px] leading-[1.6] text-[#52525B]">{item.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// 7. SECTION 3: ADGENIUS – AI MARKETING STUDIO
// ============================================================================
function AdGeniusStudio({ externalDraft, onNotify, onOpenWorkspace }) {
  const [productName, setProductName] = useState(ADGENIUS_PRESETS[0].name);
  const [description, setDescription] = useState(ADGENIUS_PRESETS[0].desc);
  const [audience, setAudience] = useState(ADGENIUS_PRESETS[0].audience);
  const [tone, setTone] = useState(ADGENIUS_PRESETS[0].tone);
  const [contentType, setContentType] = useState('Product Description');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const [output, setOutput] = useState({
    headline:
      'AeroKnit Low-Top Sneakers — Cobalt Blue — Designed for Urban Commuters',
    body: 'Crafted for urban commuters who appreciate understated design and reliable performance. Breathable engineered knit upper in deep cobalt blue with lightweight dual-density cushioning, minimalist tonal laces, and ergonomic arch support.',
    hashtags: [
      '#AeroKnitLowTopSneakers',
      '#UrbanCommuters',
      '#ModernEssentials',
      '#CraftedQuality',
      '#EverydayGear',
    ],
    meta: 'AUDIENCE: URBAN COMMUTERS • TONE: CLEAN & MODERN',
  });

  // React to cross-module campaign triggers from Smart Insights or Voice Assistant
  useEffect(() => {
    if (!externalDraft) return;
    setProductName(externalDraft.productName);
    setDescription(externalDraft.description);
    setAudience(externalDraft.audience || 'Urban Commuters');
    setTone(externalDraft.tone || 'Persuasive & Bold');
    const nextType = externalDraft.contentType || 'Ad Copy';
    setContentType(nextType);

    runGeneration({
      productName: externalDraft.productName,
      description: externalDraft.description,
      audience: externalDraft.audience || 'Urban Commuters',
      tone: externalDraft.tone || 'Persuasive & Bold',
      contentType: nextType,
    });
  }, [externalDraft]);

  const runGeneration = async (overrideParams = null) => {
    setError('');
    setLoading(true);
    try {
      const payload = overrideParams || {
        productName,
        description,
        audience,
        tone,
        contentType,
      };
      const result = await aiService.generateMarketingContent(payload);
      setOutput(result);
    } catch (err) {
      setError(err.message || 'Unable to generate content.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectType = (type) => {
    setContentType(type);
    runGeneration({ productName, description, audience, tone, contentType: type });
  };

  const applyPreset = (preset) => {
    setProductName(preset.name);
    setDescription(preset.desc);
    setAudience(preset.audience);
    setTone(preset.tone);
    runGeneration({
      productName: preset.name,
      description: preset.desc,
      audience: preset.audience,
      tone: preset.tone,
      contentType,
    });
  };

  const handleCopy = async () => {
    const compiled = `${output.headline}\n\n${output.body}\n\n${output.hashtags.join(' ')}`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(compiled);
      } else {
        const el = document.createElement('textarea');
        el.value = compiled;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopied(true);
      onNotify('Marketing content copied to clipboard');
      setTimeout(() => setCopied(false), 2200);
    } catch {
      onNotify('Copy failed — please select text manually');
    }
  };

  const contentTypes = ['Product Description', 'Instagram Caption', 'Hashtags', 'Ad Copy'];

  return (
    <section
      id="adgenius-section"
      className="py-24 lg:py-28 border-b border-[#E2E3E8] bg-[#FAFAFB]/92 relative z-10"
    >
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <div className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#4F46E5] mb-3">
              01 // ADGENIUS STUDIO
            </div>
            <h2 className="font-display font-semibold text-[30px] sm:text-[42px] leading-[1.1] tracking-[-0.03em] text-[#09090B]">
              From product details to marketing content in seconds.
            </h2>
          </div>

          {/* Quick-Fill SKU Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10.5px] text-[#52525B] mr-1">PRESETS:</span>
            {ADGENIUS_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset)}
                className="font-mono text-[11px] px-2.5 py-1.5 rounded-[3px] bg-white border border-[#E2E3E8] hover:border-[#09090B] text-[#09090B] transition cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Two-Pane SaaS Application Shell */}
        <div className="bg-white border border-[#E2E3E8] rounded-[4px] overflow-hidden">
          <div className="bg-[#F4F4F6] border-b border-[#E2E3E8] px-4 sm:px-6 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#09090B]/20" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#09090B]/20" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#09090B]/20" />
              <span className="ml-2 font-mono text-[11px] text-[#52525B]">
                sellercopilot.ai / studio / adgenius
              </span>
            </div>
            <div className="flex items-center gap-2 font-mono text-[11px] text-[#09090B]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>MODULAR ENGINE READY</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E3E8]">
            {/* Left Input Pane */}
            <div className="lg:col-span-6 p-6 sm:p-8 space-y-5">
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#52525B] mb-1.5">
                  Product Name
                </label>
                <input
                  type="text"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="e.g., AeroKnit Low-Top Sneakers"
                  className="w-full px-3.5 py-2.5 text-[14px] text-[#09090B] bg-[#FAFAFB] border border-[#E2E3E8] rounded-[3px] focus:outline-none focus:border-[#4F46E5]"
                />
              </div>

              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#52525B] mb-1.5">
                  Product Description & Attributes
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe materials, fit, key features..."
                  className="w-full px-3.5 py-2.5 text-[14px] leading-relaxed text-[#09090B] bg-[#FAFAFB] border border-[#E2E3E8] rounded-[3px] focus:outline-none focus:border-[#4F46E5] resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-[#52525B] mb-1.5">
                    Target Audience
                  </label>
                  <select
                    value={audience}
                    onChange={(e) => setAudience(e.target.value)}
                    className="w-full px-3 py-2.5 text-[13.5px] text-[#09090B] bg-[#FAFAFB] border border-[#E2E3E8] rounded-[3px] focus:outline-none focus:border-[#4F46E5]"
                  >
                    <option value="Urban Commuters">Urban Commuters</option>
                    <option value="Minimalist Everyday Wear">Minimalist Everyday Wear</option>
                    <option value="Creative Professionals">Creative Professionals</option>
                    <option value="Active Lifestyle">Active Lifestyle</option>
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-[#52525B] mb-1.5">
                    Content Tone
                  </label>
                  <select
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                    className="w-full px-3 py-2.5 text-[13.5px] text-[#09090B] bg-[#FAFAFB] border border-[#E2E3E8] rounded-[3px] focus:outline-none focus:border-[#4F46E5]"
                  >
                    <option value="Clean & Modern">Clean & Modern</option>
                    <option value="Persuasive & Bold">Persuasive & Bold</option>
                    <option value="Editorial">Editorial</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#52525B] mb-2">
                  Content Type
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {contentTypes.map((type) => {
                    const active = contentType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => handleSelectType(type)}
                        className={`px-3 py-2 text-[12px] font-medium rounded-[3px] border transition cursor-pointer ${
                          active
                            ? 'bg-[#09090B] text-white border-[#09090B]'
                            : 'bg-[#FAFAFB] text-[#52525B] border-[#E2E3E8] hover:text-[#09090B]'
                        }`}
                      >
                        {type}
                      </button>
                    );
                  })}
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-2 text-xs font-mono text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded-[3px]">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="pt-1 space-y-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => runGeneration()}
                  className="w-full bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-60 text-white font-medium text-[14px] py-3 px-5 rounded-[3px] transition flex items-center justify-center gap-2.5 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Synthesizing Copy...</span>
                    </>
                  ) : (
                    <span>✨ Quick Preview</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenWorkspace?.({ productName, productDescription: description, targetAudience: audience })}
                  className="w-full bg-[#09090B] hover:bg-[#1E1E24] text-white font-medium text-[14px] py-3 px-5 rounded-[3px] transition flex items-center justify-center gap-2.5 cursor-pointer"
                >
                  <span>✨ Open Full AdGenius Studio →</span>
                </button>
              </div>
            </div>

            {/* Right Generated Output Preview Card */}
            <div className="lg:col-span-6 p-6 sm:p-8 bg-[#FAFAFB]/70 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#52525B]">
                      GENERATED OUTPUT
                    </span>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded-[2px] bg-[#4F46E5]/10 text-[#4F46E5] border border-[#4F46E5]/20">
                      {contentType}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium px-3 py-1.5 rounded-[3px] bg-white border border-[#E2E3E8] text-[#09090B] hover:border-[#09090B] transition cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Content</span>
                      </>
                    )}
                  </button>
                </div>

                <div
                  className={`bg-white border border-[#E2E3E8] rounded-[4px] p-6 space-y-4 transition-opacity duration-200 ${
                    loading ? 'opacity-45' : 'opacity-100'
                  }`}
                >
                  <div className="border-b border-[#E2E3E8] pb-3.5">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#52525B] mb-1">
                      PRODUCT HEADLINE
                    </div>
                    <h3 className="font-display font-semibold text-[18px] text-[#09090B] tracking-[-0.015em]">
                      {output.headline}
                    </h3>
                  </div>

                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#52525B] mb-1.5">
                      PROMOTIONAL COPY
                    </div>
                    <p className="text-[14px] leading-[1.65] text-[#09090B]/90 whitespace-pre-line">
                      {output.body}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-[#E2E3E8]">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#52525B] mb-2">
                      CURATED TAGS
                    </div>
                    <div className="flex flex-wrap gap-1.5 font-mono text-[11.5px] text-[#4F46E5]">
                      {output.hashtags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 bg-[#F4F4F6] border border-[#E2E3E8] rounded-[2px]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-[#E2E3E8] flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#52525B]">
                <span>{output.meta}</span>
                <span>READY TO PUBLISH</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// 8. SECTION 4: SMART BUSINESS INSIGHTS
// ============================================================================
function InsightsDashboard({ analytics, onUpdateAnalytics, onLaunchCampaign, onNotify, onOpenWorkspace }) {
  const [timeframe, setTimeframe] = useState('30D');
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [csvError, setCsvError] = useState('');
  const fileInputRef = useRef(null);

  const activeSeries = analytics.series[timeframe] || analytics.series['30D'];
  const maxVal = Math.max(...activeSeries.map((d) => d.value), 1);

  // Build SVG polyline coordinates
  const svgPoints = useMemo(() => {
    const startX = 56;
    const endX = 564;
    const topY = 28;
    const bottomY = 156;
    const stepX = activeSeries.length > 1 ? (endX - startX) / (activeSeries.length - 1) : 0;

    return activeSeries.map((pt, i) => {
      const x = startX + i * stepX;
      const y = bottomY - (pt.value / (maxVal * 1.15)) * (bottomY - topY);
      return { ...pt, x, y };
    });
  }, [activeSeries, maxVal]);

  const linePath = svgPoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    svgPoints.length > 0
      ? `${linePath} L ${svgPoints[svgPoints.length - 1].x.toFixed(1)} 156 L ${svgPoints[0].x.toFixed(
          1
        )} 156 Z`
      : '';

  const activePoint = hoveredIdx !== null ? svgPoints[hoveredIdx] : svgPoints[svgPoints.length - 1];

  const handleFileUpload = (file) => {
    if (!file) return;
    setCsvError('');
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = aiService.parseSalesCsv(String(e.target.result || ''));
        onUpdateAnalytics({
          ...analytics,
          datasetName: file.name,
          products: parsed.products,
          totalRevenue: parsed.totalRevenue,
          totalOrders: parsed.totalOrders,
          bestSeller: parsed.bestSeller,
          lowPerformer: parsed.lowPerformer,
          recommendation: parsed.recommendation,
        });
        onNotify(`Ingested ${file.name} (${parsed.products.length} SKUs analyzed)`);
      } catch (err) {
        setCsvError(err.message);
      }
    };
    reader.readAsText(file);
  };

  const handleLoadSampleCsv = () => {
    setCsvError('');
    const parsed = aiService.parseSalesCsv(SAMPLE_CSV_CONTENT);
    onUpdateAnalytics({
      ...analytics,
      datasetName: 'q4_expanded_catalog.csv',
      products: parsed.products,
      totalRevenue: parsed.totalRevenue,
      totalOrders: parsed.totalOrders,
      bestSeller: parsed.bestSeller,
      lowPerformer: parsed.lowPerformer,
      recommendation: parsed.recommendation,
    });
    onNotify('Loaded expanded 5-SKU sample CSV dataset');
  };

  const maxUnits = Math.max(...analytics.products.map((p) => p.units), 1);

  return (
    <section
      id="insights-section"
      className="py-24 lg:py-28 border-b border-[#E2E3E8] bg-[#FAFAFB]/92 relative z-10"
    >
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <div className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#2563EB] mb-3">
              02 // SMART BUSINESS INSIGHTS
            </div>
            <h2 className="font-display font-semibold text-[30px] sm:text-[42px] leading-[1.1] tracking-[-0.03em] text-[#09090B]">
              Know what's happening in your business. Know what to do next.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
            <button
              type="button"
              onClick={onOpenWorkspace}
              className="bg-[#09090B] hover:bg-[#1E1E24] text-white font-medium text-[13px] px-4 py-2 rounded-[3px] transition inline-flex items-center gap-2 cursor-pointer"
            >
              <span>📊 Open Full Analytics Workspace →</span>
            </button>
            <div className="inline-flex items-center gap-2 font-mono text-[11px] text-[#52525B] border border-[#E2E3E8] bg-white px-3 py-1.5 rounded-[3px]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#52525B]" />
              <span>ILLUSTRATIVE DEMO DATA</span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#E2E3E8] rounded-[4px] overflow-hidden">
          {/* Top 4 KPI Cells */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E2E3E8] border-b border-[#E2E3E8]">
            <div className="p-6">
              <div className="font-mono text-[11px] uppercase tracking-wider text-[#52525B] mb-2">
                Total Revenue
              </div>
              <div className="font-display font-semibold text-[28px] tracking-[-0.03em] text-[#09090B]">
                ${analytics.totalRevenue.toLocaleString()}.00
              </div>
              <div className="font-mono text-[11px] text-[#52525B] mt-1">REPORTING WINDOW</div>
            </div>

            <div className="p-6">
              <div className="font-mono text-[11px] uppercase tracking-wider text-[#52525B] mb-2">
                Total Orders
              </div>
              <div className="font-display font-semibold text-[28px] tracking-[-0.03em] text-[#09090B]">
                {analytics.totalOrders.toLocaleString()}
              </div>
              <div className="font-mono text-[11px] text-[#52525B] mt-1">FULFILLED UNITS</div>
            </div>

            <div className="p-6">
              <div className="font-mono text-[11px] uppercase tracking-wider text-[#52525B] mb-2">
                Best-Selling Product
              </div>
              <div className="font-display font-semibold text-[19px] tracking-[-0.02em] text-[#09090B] mt-1">
                {analytics.bestSeller.name}
              </div>
              <div className="font-mono text-[11px] text-emerald-700 mt-1.5">
                {analytics.bestSeller.units} UNITS SOLD
              </div>
            </div>

            <div className="p-6 bg-[#4F46E5]/[0.025]">
              <div className="font-mono text-[11px] uppercase tracking-wider text-[#4F46E5] mb-2">
                Low-Performing Product
              </div>
              <div className="font-display font-semibold text-[19px] tracking-[-0.02em] text-[#09090B] mt-1">
                {analytics.lowPerformer.name}
              </div>
              <div className="font-mono text-[11px] text-[#4F46E5] mt-1.5">
                {analytics.lowPerformer.units} UNITS SOLD • NEEDS FOCUS
              </div>
            </div>
          </div>

          {/* Middle Row: Line Chart + Bar Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E3E8] border-b border-[#E2E3E8]">
            {/* Revenue Over Time Line Chart */}
            <div className="lg:col-span-7 p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <div>
                  <h3 className="font-display font-semibold text-[16px] text-[#09090B]">
                    Revenue Over Time
                  </h3>
                  <p className="text-[12.5px] text-[#52525B]">
                    Hover data nodes to inspect period gross revenue
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {activePoint && (
                    <span className="font-mono text-[11px] px-2.5 py-1 rounded-[3px] bg-[#F4F4F6] border border-[#E2E3E8] text-[#09090B]">
                      {activePoint.label}: ${activePoint.value.toLocaleString()}
                    </span>
                  )}
                  <div className="inline-flex border border-[#E2E3E8] rounded-[3px] overflow-hidden">
                    {['7D', '30D', '90D'].map((tf) => (
                      <button
                        key={tf}
                        type="button"
                        onClick={() => {
                          setTimeframe(tf);
                          setHoveredIdx(null);
                        }}
                        className={`font-mono text-[10.5px] px-2.5 py-1 transition cursor-pointer ${
                          timeframe === tf
                            ? 'bg-[#09090B] text-white'
                            : 'bg-white text-[#52525B] hover:text-[#09090B]'
                        }`}
                      >
                        {tf}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="w-full h-[210px]">
                <svg viewBox="0 0 600 190" className="w-full h-full overflow-visible">
                  <defs>
                    <linearGradient id="reactRevGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.16" />
                      <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {[28, 70, 113, 156].map((yPos, idx) => (
                    <line
                      key={yPos}
                      x1="44"
                      y1={yPos}
                      x2="580"
                      y2={yPos}
                      stroke="#E2E3E8"
                      strokeWidth="1"
                      strokeDasharray={idx === 3 ? undefined : '3 3'}
                    />
                  ))}

                  <path d={areaPath} fill="url(#reactRevGrad)" />
                  <path d={linePath} fill="none" stroke="#4F46E5" strokeWidth="2" />

                  {svgPoints.map((pt, idx) => {
                    const isLast = idx === svgPoints.length - 1;
                    const isHovered = hoveredIdx === idx;
                    return (
                      <g
                        key={pt.label}
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                        className="cursor-pointer"
                      >
                        <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isHovered || isLast ? 4.5 : 3.5}
                          fill={isHovered || isLast ? '#4F46E5' : '#FFFFFF'}
                          stroke={isHovered || isLast ? '#FFFFFF' : '#4F46E5'}
                          strokeWidth="2"
                        />
                        <text
                          x={pt.x}
                          y="178"
                          textAnchor="middle"
                          className="fill-[#52525B] font-mono text-[10px]"
                        >
                          {pt.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            {/* Product Performance Horizontal Bar Chart */}
            <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <h3 className="font-display font-semibold text-[16px] text-[#09090B]">
                  Product Performance
                </h3>
                <p className="text-[12.5px] text-[#52525B] mb-6">
                  Unit velocity across active catalog SKUs
                </p>

                <div className="space-y-4">
                  {analytics.products.map((prod, idx) => {
                    const isLowest = idx === analytics.products.length - 1;
                    const widthPct = Math.max(8, Math.round((prod.units / maxUnits) * 100));
                    return (
                      <div key={prod.name}>
                        <div className="flex justify-between text-[13px] mb-1.5">
                          <span
                            className={`font-medium ${
                              isLowest ? 'text-[#4F46E5]' : 'text-[#09090B]'
                            }`}
                          >
                            {prod.name}
                          </span>
                          <span
                            className={`font-mono text-[12px] ${
                              isLowest ? 'text-[#4F46E5]' : 'text-[#09090B]'
                            }`}
                          >
                            {prod.units} units
                          </span>
                        </div>
                        <div
                          className={`w-full h-2.5 rounded-[2px] overflow-hidden border ${
                            isLowest
                              ? 'bg-[#4F46E5]/10 border-[#4F46E5]/25'
                              : 'bg-[#F4F4F6] border-[#E2E3E8]/70'
                          }`}
                        >
                          <div
                            className={`h-full rounded-[2px] transition-all duration-500 ${
                              isLowest ? 'bg-[#4F46E5]' : 'bg-[#09090B]/80'
                            }`}
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-[#E2E3E8] flex items-center justify-between font-mono text-[11px] text-[#52525B]">
                <span>CATALOG: {analytics.products.length} SKUS</span>
                <span>SOURCE: {analytics.datasetName}</span>
              </div>
            </div>
          </div>

          {/* Bottom Row: CSV Upload Interface + AI Recommendations Panel */}
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E3E8]">
            {/* Sales Data CSV Upload Area */}
            <div className="lg:col-span-5 p-6 sm:p-8 bg-[#FAFAFB]/60">
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#52525B]">
                  SALES DATA CSV UPLOAD
                </span>
                <button
                  type="button"
                  onClick={handleLoadSampleCsv}
                  className="font-mono text-[10.5px] text-[#4F46E5] hover:underline cursor-pointer"
                >
                  Load Sample CSV
                </button>
              </div>

              <div
                role="button"
                tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFileUpload(e.dataTransfer.files?.[0]);
                }}
                className="border border-dashed border-[#52525B]/45 hover:border-[#4F46E5] bg-white rounded-[3px] p-5 text-center cursor-pointer transition group"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  onChange={(e) => handleFileUpload(e.target.files?.[0])}
                  className="hidden"
                />
                <div className="w-9 h-9 mx-auto mb-2.5 rounded-[3px] bg-[#F4F4F6] border border-[#E2E3E8] flex items-center justify-center text-[#09090B] group-hover:text-[#4F46E5] transition">
                  <Upload className="w-4 h-4" />
                </div>
                <div className="text-[13.5px] font-medium text-[#09090B]">
                  Drop sales_data.csv here or click to upload
                </div>
                <div className="font-mono text-[11px] text-[#52525B] mt-1">
                  ACTIVE: {analytics.datasetName} ({analytics.totalOrders} UNITS)
                </div>
              </div>

              {csvError && (
                <div className="mt-2.5 text-[11.5px] font-mono text-red-600 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{csvError}</span>
                </div>
              )}
            </div>

            {/* AI Recommendations Panel */}
            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between bg-white">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-2 h-2 rounded-full bg-[#4F46E5] animate-pulse" />
                  <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#4F46E5]">
                    AI RECOMMENDATIONS PANEL
                  </span>
                </div>
                <p className="text-[15.5px] sm:text-[17px] leading-[1.6] text-[#09090B] font-medium">
                  "{analytics.recommendation}"
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-[#E2E3E8] flex flex-wrap items-center justify-between gap-4">
                <span className="font-mono text-[11px] text-[#52525B]">
                  ACTIONABLE WORKFLOW // ADGENIUS STUDIO
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onLaunchCampaign({
                      productName: analytics.lowPerformer.name,
                      description: `Featured promotional spotlight for ${analytics.lowPerformer.name}. Engineered for everyday comfort with clean modern styling.`,
                      audience: 'Urban Commuters',
                      tone: 'Persuasive & Bold',
                      contentType: 'Ad Copy',
                    })
                  }
                  className="bg-[#09090B] hover:bg-[#4F46E5] text-white text-[13px] font-medium px-4 py-2.5 rounded-[3px] transition inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>Draft Campaign in AdGenius →</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// 9. SECTION 5: VOICE ASSISTANT (Web Speech Recognition + Speech Synthesis)
// ============================================================================
function VoiceAssistantSection({ analytics, onLaunchCampaign, onNotify }) {
  const [voiceStatus, setVoiceStatus] = useState('idle'); // 'idle' | 'listening' | 'speaking'
  const [speechSupported, setSpeechSupported] = useState(false);
  const [audioMuted, setAudioMuted] = useState(false);
  const [textQuery, setTextQuery] = useState('');
  const [selectedLang, setSelectedLang] = useState('auto');
  const [detectedLangCode, setDetectedLangCode] = useState('en-IN');
  const [isProcessing, setIsProcessing] = useState(false);
  const [geminiLive, setGeminiLive] = useState(() => isGeminiKeyConfigured());

  // Strict Brand & Product Onboarding state
  const [brandContext, setBrandContext] = useState({
    isConfigured: false,
    brandName: '',
    brandType: '',
    productName: '',
    productDescription: '',
    audience: '',
  });

  // Welcome prompt asking the seller for brand name, product, and description
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'assistant',
      badge: 'ONBOARDING // WELCOME',
      text: 'Welcome to SellerCopilot! Please tell me your brand name, what product you want to promote, and a short description of the product.',
    },
  ]);

  const waveCanvasRef = useRef(null);
  const speechSessionRef = useRef(null);
  const transcriptContainerRef = useRef(null);
  const cancelSpeechRef = useRef(null);
  const inputRef = useRef(null);

  // Per-session guard against duplicate submissions from onresult + onend
  const hasSubmittedThisTurnRef = useRef(false);

  // Internal helper to scroll the transcript container without viewport jump
  const scrollTranscriptToBottom = useCallback(() => {
    if (transcriptContainerRef.current) {
      transcriptContainerRef.current.scrollTop = transcriptContainerRef.current.scrollHeight;
    }
  }, []);

  // Initialize SpeechRecognitionSession with continuous accumulation & live interim preview
  useEffect(() => {
    const session = new SpeechRecognitionSession({
      selectedLang,
      silenceTimeoutMs: 3500,
      onStart: () => {
        hasSubmittedThisTurnRef.current = false;
        setVoiceStatus('listening');
      },
      onInterimPreview: (previewText) => {
        // Show live partial speech preview inside the existing text input box
        // without triggering chat messages or scroll jumps
        setTextQuery(previewText);
      },
      onResult: (finalText, detectedLang) => {
        if (hasSubmittedThisTurnRef.current) return;
        hasSubmittedThisTurnRef.current = true;

        setVoiceStatus('idle');
        setTextQuery('');
        setDetectedLangCode(detectedLang);
        handleSellerQuery(finalText, detectedLang);
      },
      onError: () => {
        setVoiceStatus('idle');
        onNotify?.('Microphone input completed — feel free to type below');
      },
      onEnd: () => {
        setVoiceStatus((prev) => (prev === 'listening' ? 'idle' : prev));
      },
    });

    speechSessionRef.current = session;
    setSpeechSupported(session.isSupported());

    return () => {
      session.abort();
      if (cancelSpeechRef.current) {
        cancelSpeechRef.current();
      }
    };
  }, []);

  // Sync recognition language when user changes selection
  useEffect(() => {
    if (speechSessionRef.current) {
      speechSessionRef.current.setLanguage(selectedLang);
    }
  }, [selectedLang]);

  // Multi-harmonic animated sound-wave canvas
  useEffect(() => {
    const canvas = waveCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let phase = 0;
    let rafId;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const amp = voiceStatus === 'speaking' ? 28 : voiceStatus === 'listening' ? 19 : 5;
      const speed = voiceStatus === 'speaking' ? 0.095 : voiceStatus === 'listening' ? 0.065 : 0.025;
      phase += speed;

      const harmonics = [
        { color: 'rgba(79, 70, 229, 0.88)', freq: 0.024, offset: 0, mult: 1.0, width: 1.8 },
        { color: 'rgba(37, 99, 235, 0.55)', freq: 0.032, offset: 1.4, mult: 0.7, width: 1.3 },
        { color: 'rgba(124, 58, 237, 0.35)', freq: 0.016, offset: 2.7, mult: 0.5, width: 1.1 },
      ];

      harmonics.forEach((wave) => {
        ctx.beginPath();
        ctx.strokeStyle = wave.color;
        ctx.lineWidth = wave.width;
        for (let x = 0; x <= w; x += 3) {
          const envelope = Math.sin((x / w) * Math.PI);
          const y =
            h / 2 + Math.sin(x * wave.freq + phase + wave.offset) * amp * wave.mult * envelope;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });

      rafId = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [voiceStatus]);

  // Real-time Text-to-Speech speaking wrapper
  const speakReply = useCallback(
    (text, langCode = 'en-IN') => {
      if (cancelSpeechRef.current) {
        cancelSpeechRef.current();
      }

      cancelSpeechRef.current = speakText(text, langCode, {
        audioMuted,
        onStart: () => setVoiceStatus('speaking'),
        onEnd: () => setVoiceStatus('idle'),
        onError: () => setVoiceStatus('idle'),
      });
    },
    [audioMuted]
  );

  // Intelligent query handler with Gemini 2.5 Flash + Brand Context + Voice Reply
  const handleSellerQuery = async (promptText, explicitLang = null) => {
    const cleanPrompt = promptText.trim();
    if (!cleanPrompt) return;

    // Immediately stop any TTS so assistant doesn't talk over user
    if (cancelSpeechRef.current) {
      cancelSpeechRef.current();
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    // Immediately record seller input in message transcript
    const userMsgId = Date.now();
    setMessages((prev) => [
      ...prev,
      { id: userMsgId, sender: 'seller', text: cleanPrompt },
    ]);

    // Local container scroll without jumping page viewport
    setTimeout(scrollTranscriptToBottom, 30);

    setIsProcessing(true);
    setVoiceStatus('idle');

    try {
      const activeLang = explicitLang || (selectedLang === 'auto' ? null : selectedLang);
      const aiResponse = await askVoiceCopilot(
        cleanPrompt,
        brandContext,
        activeLang,
        messages
      );

      // Update brand profile if brand details were shared or refined
      const extracted = aiResponse.extractedBrand || aiResponse.updatedBrandContext;
      if (extracted) {
        setBrandContext((prev) => {
          const bName = extracted.brandName || prev.brandName || 'My Brand';
          const pName = extracted.productName || prev.productName || extracted.products || prev.products || 'Signature Product';
          const pDesc = extracted.productDescription || prev.productDescription || '';
          const bAud = extracted.audience || prev.audience || 'General Customers';
          return {
            isConfigured: true,
            brandName: bName,
            brandType: extracted.brandType || prev.brandType || 'Retail',
            productName: pName,
            productDescription: pDesc,
            audience: bAud,
          };
        });

        if (extracted.brandName && (extracted.productName || extracted.products)) {
          onNotify?.(`Brand & Product Registered: ${extracted.brandName} — ${extracted.productName || extracted.products}`);
        } else if (extracted.brandName) {
          onNotify?.(`Brand Name Registered: ${extracted.brandName}`);
        }
      }

      setDetectedLangCode(aiResponse.detectedLang || 'en-IN');
      if (aiResponse.isGeminiLive) {
        setGeminiLive(true);
      }
      if (aiResponse.apiWarning) {
        onNotify?.(aiResponse.apiWarning);
      }

      const assistantMsg = {
        id: Date.now() + 1,
        sender: 'assistant',
        badge: aiResponse.badge || 'COPILOT // LIVE REASONING',
        text: aiResponse.replyText,
        actionLabel: aiResponse.actionLabel,
        actionPayload: aiResponse.draftPayload,
      };

      setMessages((prev) => [...prev, assistantMsg]);

      // Local container scroll without jumping page viewport
      setTimeout(scrollTranscriptToBottom, 40);

      // Once extracted, immediately pass { brandName, productName, description: productDescription, audience, contentType: 'Instagram Caption' }
      // to onLaunchCampaign so it populates inline AdGenius Studio (#adgenius-section) and smoothly scrolls up without jumping to full-screen
      if (aiResponse.draftPayload && onLaunchCampaign) {
        onLaunchCampaign(aiResponse.draftPayload);
      } else if (extracted?.isConfigured && onLaunchCampaign) {
        onLaunchCampaign({
          brandName: extracted.brandName,
          productName: extracted.productName || extracted.products,
          description: extracted.productDescription,
          audience: extracted.audience || 'Modern Consumers',
          contentType: 'Instagram Caption',
        });
      }

      // Speak aloud in the matching detected language
      speakReply(aiResponse.replyText, aiResponse.detectedLang || 'en-IN');
    } catch (err) {
      console.error('Error handling seller voice query:', err);
      const fallbackText = "I'm ready to learn about your brand. Could you tell me what products you sell and who your target audience is?";
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'assistant',
          badge: 'STORE // ONBOARDING',
          text: fallbackText,
        },
      ]);
      setTimeout(scrollTranscriptToBottom, 40);
      speakReply(fallbackText, 'en-IN');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMicClick = () => {
    // 1. Cancel any ongoing SpeechSynthesis immediately so assistant never talks over user
    if (cancelSpeechRef.current) {
      cancelSpeechRef.current();
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    // 2. If currently speaking, stop speech and reset to idle
    if (voiceStatus === 'speaking') {
      setVoiceStatus('idle');
      return;
    }

    // 3. If currently listening, manually stop and commit accumulated speech once
    if (voiceStatus === 'listening') {
      speechSessionRef.current?.stop();
      setVoiceStatus('idle');
      return;
    }

    // 4. Start browser speech recognition
    hasSubmittedThisTurnRef.current = false;
    setTextQuery('');

    if (speechSupported && speechSessionRef.current) {
      try {
        speechSessionRef.current.start();
        return;
      } catch (err) {
        console.warn('Speech recognition start failed, using simulation:', err);
      }
    }

    // Fallback simulation for unsupported environments
    setVoiceStatus('listening');
    onNotify?.('Listening to seller...');
    setTimeout(() => {
      const demoQueries = brandContext.isConfigured
        ? [
            `Create an Instagram caption for ${brandContext.brandName}.`,
            `How should I price our new launch?`,
            `Give me ad copy for ${brandContext.products || 'our catalog'}.`,
          ]
        : [
            'My brand is Aura Essentials, we sell organic skincare products for women.',
            'Humari dukaan ka naam Royal Silks hai, hum designer sarees bechte hain.',
            'We sell ergonomic office chairs and desk accessories for home offices.',
          ];
      const pick = demoQueries[Math.floor(Math.random() * demoQueries.length)];
      handleSellerQuery(pick);
    }, 850);
  };

  const handleTextSubmit = (e) => {
    e.preventDefault();
    if (!textQuery.trim() || isProcessing) return;
    const query = textQuery;
    setTextQuery('');
    handleSellerQuery(query);
  };

  return (
    <section
      id="voice-section"
      className="py-24 lg:py-28 border-b border-[#E2E3E8] bg-[#FAFAFB]/92 relative z-10"
    >
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="max-w-2xl mb-12">
          <div className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#7C3AED] mb-3">
            03 // VOICE-FIRST ASSISTANT
          </div>
          <h2 className="font-display font-semibold text-[30px] sm:text-[42px] leading-[1.1] tracking-[-0.03em] text-[#09090B]">
            Your business assistant. Just a conversation away.
          </h2>
        </div>

        <div className="bg-white border border-[#E2E3E8] rounded-[4px] overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E3E8]">
            {/* Left Console: Acoustic Waveform & Mic Trigger */}
            <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between bg-[#F4F4F6]/45">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[3px] bg-white border border-[#E2E3E8]">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      voiceStatus === 'listening'
                        ? 'bg-emerald-500 animate-ping'
                        : voiceStatus === 'speaking'
                        ? 'bg-[#4F46E5] animate-pulse'
                        : 'bg-[#4F46E5]'
                    }`}
                  />
                  <span className="font-mono text-[10.5px] text-[#09090B]">
                    {voiceStatus === 'listening'
                      ? 'Listening to seller...'
                      : voiceStatus === 'speaking'
                      ? 'Spoken response active...'
                      : brandContext.isConfigured
                      ? `Brand: ${brandContext.brandName}`
                      : 'Brand Context: Not Set'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {/* Language Selector Pill (Restricted to English & Indian Languages) */}
                  <select
                    value={selectedLang}
                    onChange={(e) => setSelectedLang(e.target.value)}
                    aria-label="Select voice language"
                    className="font-mono text-[10px] bg-white border border-[#E2E3E8] text-[#52525B] hover:text-[#09090B] px-2 py-1 rounded-[3px] focus:outline-none cursor-pointer"
                  >
                    {SUPPORTED_LANGUAGES.map((lang) => (
                      <option key={lang.code} value={lang.code}>
                        {lang.label}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => {
                      if (!audioMuted && cancelSpeechRef.current) cancelSpeechRef.current();
                      setAudioMuted(!audioMuted);
                    }}
                    aria-label={audioMuted ? 'Unmute voice responses' : 'Mute voice responses'}
                    className="p-2 rounded-[3px] bg-white border border-[#E2E3E8] hover:border-[#09090B] text-[#09090B] transition cursor-pointer"
                  >
                    {audioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Sound-Wave Visualization */}
              <div className="my-8 relative h-32 w-full bg-white border border-[#E2E3E8] rounded-[3px] overflow-hidden">
                <canvas ref={waveCanvasRef} className="w-full h-full block" />
                <div className="absolute bottom-2 left-3 font-mono text-[10px] text-[#52525B]">
                  ACOUSTIC WAVEFORM // {voiceStatus.toUpperCase()}
                </div>
                {voiceStatus === 'speaking' && (
                  <div className="absolute top-2 right-3 font-mono text-[10px] text-[#4F46E5] flex items-center gap-1.5">
                    <Volume2 className="w-3 h-3" />
                    <span>SPEAKING ({detectedLangCode})</span>
                  </div>
                )}
              </div>

              {/* Microphone Button */}
              <div className="flex flex-col items-center text-center">
                <button
                  type="button"
                  onClick={handleMicClick}
                  aria-label="Activate voice assistant microphone"
                  className={`w-14 h-14 rounded-full flex items-center justify-center border transition cursor-pointer ${
                    voiceStatus !== 'idle'
                      ? 'bg-[#4F46E5] border-[#4F46E5] text-white ring-4 ring-[#4F46E5]/20'
                      : 'bg-[#09090B] hover:bg-[#4F46E5] border-[#09090B] text-white'
                  }`}
                >
                  {voiceStatus === 'listening' ? (
                    <MicOff className="w-5 h-5" />
                  ) : (
                    <Mic className="w-5 h-5" />
                  )}
                </button>
                <span className="font-mono text-[11px] text-[#52525B] mt-3">
                  {speechSupported
                    ? 'Click microphone to speak in English or any Indian language'
                    : 'Click microphone to simulate brand conversation'}
                </span>
              </div>
            </div>

            {/* Right Conversational Interface */}
            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between bg-white">
              <div>
                <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#E2E3E8]">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#52525B]">
                      CONVERSATIONAL WORKSPACE
                    </span>
                    <span
                      className={`font-mono text-[9.5px] px-1.5 py-0.5 rounded-[2px] border ${
                        brandContext.isConfigured
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {brandContext.isConfigured
                        ? `BRAND: ${brandContext.brandName.toUpperCase()}${brandContext.brandType ? ` • ${brandContext.brandType.toUpperCase()}` : ''}`
                        : 'BRAND CONTEXT: NOT SET'}
                    </span>
                  </div>
                  <span
                    className={`font-mono text-[10px] px-2 py-0.5 rounded-[2px] border ${
                      geminiLive
                        ? 'bg-blue-50 text-[#4F46E5] border-blue-200 font-medium'
                        : 'bg-slate-50 text-[#52525B] border-[#E2E3E8]'
                    }`}
                  >
                    {geminiLive ? '● GEMINI LIVE' : '○ API KEY MISSING'}
                  </span>
                </div>

                <div ref={transcriptContainerRef} className="space-y-4 max-h-[290px] overflow-y-auto pr-1">
                  {messages.map((msg) =>
                    msg.sender === 'seller' ? (
                      <div key={msg.id} className="flex flex-col items-end">
                        <div className="font-mono text-[10px] text-[#52525B] mb-1">
                          SELLER • VOICE INPUT
                        </div>
                        <div className="bg-[#F4F4F6] border border-[#E2E3E8] text-[#09090B] text-[14px] px-4 py-3 rounded-[4px] max-w-md">
                          "{msg.text}"
                        </div>
                      </div>
                    ) : (
                      <div key={msg.id} className="flex flex-col items-start">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono text-[10px] text-[#4F46E5] font-medium">
                            SELLERCOPILOT AI
                          </span>
                          <span className="font-mono text-[9.5px] px-1.5 py-0.5 bg-[#4F46E5]/10 text-[#4F46E5] rounded-[2px] border border-[#4F46E5]/20">
                            {msg.badge}
                          </span>
                        </div>
                        <div className="bg-white border border-[#4F46E5]/30 text-[#09090B] text-[14px] leading-[1.6] px-4 py-3.5 rounded-[4px] max-w-xl">
                          <p>"{msg.text}"</p>
                          {msg.actionLabel && msg.actionPayload && (
                            <button
                              type="button"
                              onClick={() => onLaunchCampaign(msg.actionPayload)}
                              className="mt-3 inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-[#4F46E5] hover:underline cursor-pointer"
                            >
                              <span>{msg.actionLabel}</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  )}
                </div>
              </div>

              {/* Secondary Required Prompt & Direct Input Bar */}
              <div className="mt-6 pt-5 border-t border-[#E2E3E8] space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    if (brandContext.isConfigured) {
                      handleSellerQuery(`Create an Instagram caption for ${brandContext.brandName}.`);
                    } else {
                      inputRef.current?.focus();
                    }
                  }}
                  className="w-full text-left px-4 py-2.5 rounded-[3px] border border-[#E2E3E8] hover:border-[#4F46E5] bg-[#FAFAFB] hover:bg-[#4F46E5]/[0.03] transition flex items-center justify-between gap-3 group cursor-pointer"
                >
                  <span className="text-[13px] font-medium text-[#09090B] group-hover:text-[#4F46E5] transition">
                    {brandContext.isConfigured
                      ? `"Create an Instagram caption for ${brandContext.brandName}."`
                      : '"Tell SellerCopilot your brand name, category, and products..."'}
                  </span>
                  <span className="font-mono text-[10.5px] text-[#52525B] group-hover:text-[#4F46E5] shrink-0">
                    {brandContext.isConfigured ? 'ASK COPILOT →' : 'TYPE BELOW →'}
                  </span>
                </button>

                <form onSubmit={handleTextSubmit} className="flex gap-2">
                  <input
                    ref={inputRef}
                    type="text"
                    value={textQuery}
                    disabled={isProcessing}
                    onChange={(e) => setTextQuery(e.target.value)}
                    placeholder={
                      brandContext.isConfigured
                        ? `Ask about marketing, captions, or sales for ${brandContext.brandName}...`
                        : "Describe your brand (name, products, audience) or ask a question..."
                    }
                    className="flex-1 px-3.5 py-2 text-[13.5px] bg-[#FAFAFB] border border-[#E2E3E8] rounded-[3px] text-[#09090B] focus:outline-none focus:border-[#4F46E5] disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={isProcessing}
                    aria-label="Send query"
                    className="px-4 py-2 bg-[#09090B] hover:bg-[#4F46E5] disabled:opacity-60 text-white rounded-[3px] transition flex items-center justify-center cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function HowItWorksSection() {
  const steps = [
    {
      num: '01 – ANALYSE',
      title: 'Upload sales data and understand product performance.',
      detail: 'Ingest store CSV exports or order logs to immediately surface top sellers and slow-moving SKUs.',
      accent: 'text-[#4F46E5]',
      dot: 'border-[#4F46E5]',
    },
    {
      num: '02 – UNDERSTAND',
      title: 'AI interprets business results and recommends useful actions.',
      detail: 'Receive clear, prioritized merchandising guidance without sifting through complex spreadsheets.',
      accent: 'text-[#2563EB]',
      dot: 'border-[#2563EB]',
    },
    {
      num: '03 – CREATE',
      title: 'Generate targeted marketing content using AdGenius.',
      detail: 'Turn product insights directly into high-converting descriptions, captions, and ad copy.',
      accent: 'text-[#7C3AED]',
      dot: 'bg-[#7C3AED] border-[#7C3AED]',
    },
  ];

  return (
    <section
      id="how-it-works-section"
      className="py-24 lg:py-28 border-b border-[#E2E3E8] bg-[#FAFAFB]/92 relative z-10"
    >
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="max-w-2xl mb-16">
          <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#52525B] mb-3">
            SYSTEM WORKFLOW
          </div>
          <h2 className="font-display font-semibold text-[30px] sm:text-[42px] leading-[1.1] tracking-[-0.03em] text-[#09090B]">
            From data to action. In three simple steps.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-10 relative">
          {steps.map((step, idx) => (
            <div
              key={step.num}
              className="relative bg-white border border-[#E2E3E8] rounded-[4px] p-7 sm:p-8"
            >
              {/* Animated Particle Trail Connector on Desktop */}
              {idx < 2 && (
                <div className="hidden md:block absolute top-11 -right-10 w-10 h-[1px] bg-[#E2E3E8] z-10 overflow-hidden">
                  <span
                    className={`absolute top-[-2px] w-2.5 h-[5px] rounded-full ${
                      idx === 0
                        ? 'bg-[#4F46E5] animate-[pulse_1.8s_infinite]'
                        : 'bg-[#2563EB] animate-[pulse_2.2s_infinite]'
                    }`}
                    style={{ left: '38%' }}
                  />
                </div>
              )}

              <div className="flex items-center justify-between mb-6">
                <span className={`font-mono text-[12px] font-semibold tracking-wider ${step.accent}`}>
                  {step.num}
                </span>
                <span className={`w-2 h-2 rounded-full border ${step.dot}`} />
              </div>

              <h3 className="font-display font-semibold text-[18.5px] leading-[1.35] text-[#09090B] mb-3 tracking-[-0.015em]">
                {step.title}
              </h3>
              <p className="text-[14px] leading-[1.6] text-[#52525B]">{step.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// 11. SECTION 7: FINAL CALL TO ACTION & FOOTER
// ============================================================================
function FinalCtaSection({ onNavigate }) {
  return (
    <section id="final-cta-section" className="relative py-28 lg:py-36 overflow-hidden z-10">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7">
            <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#4F46E5] mb-4">
              UNIFIED INTELLIGENCE FOR INDEPENDENT BRANDS
            </div>
            <h2 className="font-display font-semibold text-[36px] sm:text-[50px] lg:text-[56px] leading-[1.06] tracking-[-0.03em] text-[#09090B] mb-5">
              Make your next business decision smarter.
            </h2>
            <p className="text-[16px] sm:text-[18px] leading-[1.6] text-[#52525B] max-w-xl mb-9">
              Bring your sales insights, marketing and AI assistance together with SellerCopilot.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('adgenius-section')}
              className="bg-[#09090B] hover:bg-[#1E1E24] text-white text-[14px] font-medium px-7 py-3.5 rounded-[3px] border border-[#09090B] transition inline-flex items-center gap-2.5 cursor-pointer"
            >
              <span>Start Exploring</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Right Viewport Anchor where Three.js Particles Converge into AI Emblem */}
          <div className="lg:col-span-5 h-[260px] sm:h-[320px] flex items-end justify-center relative pointer-events-none">
            <div className="font-mono text-[10px] text-[#52525B]/80 tracking-widest bg-white/85 px-2.5 py-1 border border-[#E2E3E8] rounded-[2px]">
              [ COALESCED AI SYMBOL // READY ]
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer({ onNavigate }) {
  return (
    <footer className="relative z-10 bg-white border-t border-[#E2E3E8]">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <BrandLogo />
          <span className="text-[#52525B] text-[13px] hidden md:inline">
            — Your AI-powered growth partner.
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-[13px] text-[#52525B]">
          <button
            type="button"
            onClick={() => onNavigate('adgenius-section')}
            className="hover:text-[#09090B] transition cursor-pointer"
          >
            AdGenius Studio
          </button>
          <button
            type="button"
            onClick={() => onNavigate('insights-section')}
            className="hover:text-[#09090B] transition cursor-pointer"
          >
            Smart Insights
          </button>
          <button
            type="button"
            onClick={() => onNavigate('voice-section')}
            className="hover:text-[#09090B] transition cursor-pointer"
          >
            Voice Assistant
          </button>
          <button
            type="button"
            onClick={() => onNavigate('how-it-works-section')}
            className="hover:text-[#09090B] transition cursor-pointer"
          >
            How it works
          </button>
        </div>

        <div className="font-mono text-[11px] text-[#52525B]">© 2026 SellerCopilot AI</div>
      </div>
    </footer>
  );
}

// ============================================================================
// 12. WORKSPACE AUTH MODAL
// ============================================================================
function AuthModal({ open, onClose, onSuccess }) {
  const [email, setEmail] = useState('founder@merinostudio.shop');
  const [password, setPassword] = useState('••••••••••••');

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onClose();
    onSuccess(`Signed in as ${email}`);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090B]/35 backdrop-blur-[2px] p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-[#E2E3E8] rounded-[4px] w-full max-w-md p-6 sm:p-8 relative"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-5 right-5 text-[#52525B] hover:text-[#09090B] p-1.5 rounded-[3px] border border-transparent hover:border-[#E2E3E8] transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="font-mono text-[11px] uppercase tracking-wider text-[#4F46E5] mb-2">
          WORKSPACE ACCESS
        </div>
        <h3 className="font-display text-xl font-semibold tracking-tight text-[#09090B] mb-1">
          Sign in to SellerCopilot AI
        </h3>
        <p className="text-sm text-[#52525B] mb-6">
          Access your connected storefront insights and AdGenius workspace.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-[#52525B] mb-1.5">
              Merchant Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAFB] border border-[#E2E3E8] rounded-[3px] text-[#09090B] focus:outline-none focus:border-[#4F46E5]"
            />
          </div>
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-[#52525B] mb-1.5">
              Workspace Key
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAFB] border border-[#E2E3E8] rounded-[3px] text-[#09090B] focus:outline-none focus:border-[#4F46E5]"
            />
          </div>
          <button
            type="submit"
            className="w-full bg-[#09090B] hover:bg-[#1E1E24] text-white font-medium text-sm py-2.5 px-4 rounded-[3px] transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Enter Workspace</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// ============================================================================
// 13. LANDING PAGE SHELL (With AdGenius & Insights Workspace Overlays)
// ============================================================================
export function LandingPage({ onOpenDashboard }) {
  const [analytics, setAnalytics] = useState(INITIAL_ANALYTICS);
  const [externalDraft, setExternalDraft] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [adGeniusOpen, setAdGeniusOpen] = useState(false);
  const [adGeniusDraft, setAdGeniusDraft] = useState(null);
  const [insightsWorkspaceOpen, setInsightsWorkspaceOpen] = useState(false);

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? '' : curr));
    }, 3000);
  }, []);

  const navigateToSection = useCallback((sectionId) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleLaunchCampaign = useCallback(
    (draftPayload, openOverlay = false) => {
      if (!draftPayload) return;
      const effectiveName = draftPayload.productName || 'Campaign Draft';
      const effectiveDesc = draftPayload.description || '';
      const effectiveAud = draftPayload.audience || 'Urban Commuters';

      setExternalDraft({
        ...draftPayload,
        productName: effectiveName,
        description: effectiveDesc,
        audience: effectiveAud,
        contentType: draftPayload.contentType || 'Instagram Caption',
        timestamp: Date.now(),
      });
      setAdGeniusDraft({
        productName: effectiveName,
        productDescription: effectiveDesc,
        targetAudience: effectiveAud,
      });

      if (openOverlay) {
        setAdGeniusOpen(true);
        showToast(`Loaded "${effectiveName}" into AdGenius Studio`);
      } else {
        setTimeout(() => {
          document.getElementById('adgenius-section')?.scrollIntoView({ behavior: 'smooth' });
        }, 80);
        showToast(`Loaded "${effectiveName}" into AdGenius Studio ↑`);
      }
    },
    [showToast]
  );

  return (
    <div className="min-h-screen relative selection:bg-[#4F46E5] selection:text-white">
      {/* Full-Viewport Three.js + GSAP ScrollTrigger Particle Engine */}
      <ParticleCanvas />

      {/* AdGenius Full Workspace Overlay */}
      {adGeniusOpen && (
        <AdGeniusWorkspace
          onClose={() => setAdGeniusOpen(false)}
          initialDraft={adGeniusDraft}
        />
      )}

      {/* Insights Full Workspace Overlay */}
      {insightsWorkspaceOpen && (
        <InsightsWorkspace
          onClose={() => setInsightsWorkspaceOpen(false)}
        />
      )}

      {/* Toast Banner */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#09090B] text-white border border-white/15 px-4 py-3 rounded-[3px] flex items-center gap-2.5 text-xs font-mono">
          <CheckCircle2 className="w-4 h-4 text-[#818CF8]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Workspace Sign-In Modal */}
      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={(msg) => showToast(msg)}
      />

      {/* Sticky Header */}
      <Navbar
        onOpenAuth={() => setAuthOpen(true)}
        onNavigate={navigateToSection}
        onOpenDashboard={onOpenDashboard}
      />

      {/* Main Content Sections */}
      <main>
        <HeroSection onNavigate={navigateToSection} />
        <ProblemSection />
        <AdGeniusStudio
          externalDraft={externalDraft}
          onNotify={showToast}
          onOpenWorkspace={(draft) => {
            setAdGeniusDraft(draft);
            setAdGeniusOpen(true);
          }}
        />
        <InsightsDashboard
          analytics={analytics}
          onUpdateAnalytics={setAnalytics}
          onLaunchCampaign={(payload) => handleLaunchCampaign(payload, true)}
          onNotify={showToast}
          onOpenWorkspace={() => setInsightsWorkspaceOpen(true)}
        />
        <VoiceAssistantSection
          analytics={analytics}
          onLaunchCampaign={(draft) => handleLaunchCampaign(draft, false)}
          onNotify={showToast}
        />
        <HowItWorksSection />
        <FinalCtaSection onNavigate={navigateToSection} />
      </main>

      {/* Minimalist Footer */}
      <Footer onNavigate={navigateToSection} />
    </div>
  );
}

// ============================================================================
// 14. TOP-LEVEL APPLICATION ROUTER (Landing Page <-> Dashboard)
// ============================================================================
export default function App() {
  // Navigation state: 'landing' or 'dashboard'
  const [currentPage, setCurrentPage] = useState(() => {
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#dashboard')) {
      return 'dashboard';
    }
    return 'landing';
  });

  // Inject Google Fonts, Geist, and Minimalist Architectural Grid Styles
  useEffect(() => {
    // 1. Google Fonts for Geist, Geist Mono, Inter, and JetBrains Mono
    const geistGoogle = document.createElement('link');
    geistGoogle.rel = 'stylesheet';
    geistGoogle.href =
      'https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&family=Geist+Mono:wght@400;500;600&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap';
    document.head.appendChild(geistGoogle);

    // 2. CDN Fallbacks for Geist Sans and Geist Mono
    const geistCdn = document.createElement('link');
    geistCdn.rel = 'stylesheet';
    geistCdn.href = 'https://cdn.jsdelivr.net/npm/geist@1.3.1/dist/font/geist-sans/style.css';
    document.head.appendChild(geistCdn);

    const geistMonoCdn = document.createElement('link');
    geistMonoCdn.rel = 'stylesheet';
    geistMonoCdn.href = 'https://cdn.jsdelivr.net/npm/geist@1.3.1/dist/font/geist-mono/style.css';
    document.head.appendChild(geistMonoCdn);

    // 3. Inject CSS for Geist typography & crisp rendering
    const style = document.createElement('style');
    style.innerHTML = `
      :root {
        --font-geist: 'Geist', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        --font-geist-mono: 'Geist Mono', 'JetBrains Mono', ui-monospace, monospace;
      }
      body {
        background-color: #FAFAFB;
        color: #09090B;
        font-family: var(--font-geist);
        background-size: 64px 64px;
        background-image:
          linear-gradient(to right, rgba(228, 228, 233, 0.72) 1px, transparent 1px),
          linear-gradient(to bottom, rgba(228, 228, 233, 0.72) 1px, transparent 1px);
        overflow-x: hidden;
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
        text-rendering: optimizeLegibility;
      }
      .font-sans {
        font-family: var(--font-geist);
      }
      .font-display {
        font-family: var(--font-geist), 'Plus Jakarta Sans', sans-serif;
        letter-spacing: -0.025em;
      }
      .font-mono {
        font-family: var(--font-geist-mono);
        font-feature-settings: 'tnum';
      }
      .tabular-nums {
        font-variant-numeric: tabular-nums;
        font-feature-settings: 'tnum';
      }
    `;
    document.head.appendChild(style);
  }, []);

  // Listen to browser navigation / hash change
  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash.startsWith('#dashboard')) {
        setCurrentPage('dashboard');
      } else if (!window.location.hash || window.location.hash === '#') {
        setCurrentPage('landing');
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Intercept clicks on "Start Exploring" or "Explore SellerCopilot" buttons to navigate to dashboard
  useEffect(() => {
    if (currentPage !== 'landing') return;

    const handleGlobalClick = (e) => {
      const button = e.target.closest('button');
      if (!button) return;

      const text = button.textContent?.trim().toLowerCase() || '';
      if (text.includes('start exploring') || text.includes('explore sellercopilot')) {
        e.preventDefault();
        e.stopPropagation();
        setCurrentPage('dashboard');
        window.location.hash = '#dashboard';
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    };

    document.addEventListener('click', handleGlobalClick, true);
    return () => {
      document.removeEventListener('click', handleGlobalClick, true);
    };
  }, [currentPage]);

  const handleNavigateHome = () => {
    setCurrentPage('landing');
    if (window.location.hash.startsWith('#dashboard')) {
      window.location.hash = '';
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (currentPage === 'dashboard') {
    return <Dashboard onNavigateHome={handleNavigateHome} />;
  }

  return (
    <LandingPage
      onOpenDashboard={() => {
        setCurrentPage('dashboard');
        window.location.hash = '#dashboard';
        window.scrollTo({ top: 0, behavior: 'instant' });
      }}
    />
  );
}
