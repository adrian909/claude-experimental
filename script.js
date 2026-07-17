/* ============================================================
   LUMINA — scroll-told story engine (Anime.js v4)
   The stage is fixed; scrolling scrubs paused timelines like
   a video player. Idle life (bobbing, typing, glow) runs on
   looping animations on top.
   ============================================================ */

(() => {
  "use strict";

  // Windows "Animation effects" off (or macOS "Reduce motion") makes browsers
  // report prefers-reduced-motion — set to true to honor it with a static page.
  const RESPECT_REDUCED_MOTION = false;

  const prefersReduced =
    RESPECT_REDUCED_MOTION &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const isFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const animeNS = /** @type {any} */ (globalThis).anime;
  const hasAnime = !!animeNS && typeof animeNS.animate === "function";
  const { animate, createTimeline, stagger, svg, utils } = hasAnime ? animeNS : {};

  /* ----------------------------------------------------------
     Fallback — no library or reduced motion: static page
     ---------------------------------------------------------- */
  if (prefersReduced || !hasAnime) {
    document.body.classList.add("no-anim");
    const loader = $("#loader");
    if (loader) loader.remove();
    return;
  }

  /* ----------------------------------------------------------
     Text splitting — masked word spans for reveals
     ---------------------------------------------------------- */
  const splitWords = (el) => {
    const words = [];
    const wrap = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(" "));
              return;
            }
            const mask = document.createElement("span");
            mask.style.cssText = "display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:0.1em;margin-bottom:-0.1em;";
            const word = document.createElement("span");
            word.className = "word";
            word.style.cssText = "display:inline-block;transform:translateY(110%);will-change:transform;";
            word.textContent = part;
            mask.appendChild(word);
            frag.appendChild(mask);
            words.push(word);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          wrap(child);
        }
      });
    };
    wrap(el);
    return words;
  };

  /* ----------------------------------------------------------
     STORY STATE
     ---------------------------------------------------------- */
  const CHAPTER_COUNT = 7;
  const DUR = 1000; // scrub timeline unit length per chapter

  const chapterEls = $$(".chapter");
  const chapterTls = [];
  let storyActive = false;
  let maxScroll = 1;
  let smoothP = 0;

  const measure = () => {
    maxScroll = Math.max(
      document.documentElement.scrollHeight - window.innerHeight,
      1
    );
  };

  /* ----------------------------------------------------------
     CHAPTER TIMELINES (autoplay: false — scrubbed via seek)
     ---------------------------------------------------------- */

  // Split display titles / quote into masked words up front
  const c0Words = $$(".c0-title .l").flatMap((l) => splitWords(l));
  const c6Words = $$(".c6-title .l").flatMap((l) => splitWords(l));
  const quoteWords = splitWords($(".quote__text"));

  const scrubTl = () => createTimeline({ autoplay: false, defaults: { ease: "linear" } });

  // 0 · Hello — visible at rest, exits upward as you start scrolling
  const buildC0 = () => {
    const tl = scrubTl();
    tl.add(".c0-kicker", { opacity: [1, 0], translateY: [0, -50], duration: 350 }, 0)
      .add(c0Words, { translateY: ["0%", "-120%"], duration: 380, delay: stagger(28), ease: "inQuad" }, 0)
      .add(".c0-hint", { opacity: [1, 0], duration: 180 }, 0)
      .add(".c0-title", { opacity: [1, 0], duration: 200 }, 500);
    return tl;
  };

  // 1 · Manifesto — giant lines sweep across like passing titles
  const buildC1 = () => {
    const tl = scrubTl();
    tl.add(".c1-a", { translateX: ["75vw", "-75vw"], duration: DUR }, 0)
      .add(".c1-a", { opacity: [0, 1], duration: 120 }, 0)
      .add(".c1-a", { opacity: [1, 0], duration: 120 }, DUR - 120)
      .add(".c1-b", { translateX: ["-85vw", "85vw"], duration: DUR }, 0)
      .add(".c1-b", { opacity: [0, 1], duration: 120 }, 0)
      .add(".c1-b", { opacity: [1, 0], duration: 120 }, DUR - 120)
      .add(".c1-c", { translateX: ["65vw", "-65vw"], duration: DUR }, 0)
      .add(".c1-c", { opacity: [0, 1], duration: 120 }, 0)
      .add(".c1-c", { opacity: [1, 0], duration: 120 }, DUR - 120);
    return tl;
  };

  // Helper: title in at top, out at end
  const addTitle = (tl, sel) => {
    tl.add(sel, { opacity: [0, 1], translateY: [-30, 0], duration: 140, ease: "outQuad" }, 20)
      .add(sel, { opacity: [1, 0], translateY: [0, -30], duration: 140, ease: "inQuad" }, DUR - 160);
  };

  // 2 · Services — chips fly in from the corners, orbit, fly out
  const buildC2 = () => {
    const tl = scrubTl();
    addTitle(tl, ".c2-title");
    const chips = [
      { sel: ".chip--tl", x: -360, y: -140 },
      { sel: ".chip--tr", x: 360, y: -140 },
      { sel: ".chip--bl", x: -360, y: 160 },
      { sel: ".chip--br", x: 360, y: 160 },
    ];
    chips.forEach((c, i) => {
      tl.add(c.sel, {
        translateX: [c.x, 0],
        translateY: [c.y, 0],
        opacity: [0, 1],
        scale: [0.7, 1],
        duration: 240,
        ease: "outQuad",
      }, 60 + i * 55)
        .add(c.sel, { translateY: [0, i % 2 ? 10 : -10], duration: 300, ease: "inOutSine" }, 420)
        .add(c.sel, {
          translateX: [0, c.x * 0.8],
          opacity: [1, 0],
          scale: [1, 0.8],
          duration: 200,
          ease: "inQuad",
        }, DUR - 220 + i * 12);
    });
    return tl;
  };

  // 3 · Work — project cards drive past in three parallax lanes
  const buildC3 = () => {
    const tl = scrubTl();
    addTitle(tl, ".c3-title");
    tl.add(".wcard--lane1", { translateX: ["115vw", "-135vw"], rotate: [4, -3], duration: DUR }, 0)
      .add(".wcard--lane2", { translateX: ["140vw", "-115vw"], rotate: [-3, 4], duration: DUR }, 0)
      .add(".wcard--lane3", { translateX: ["125vw", "-150vw"], rotate: [2, -4], duration: DUR }, 0);
    return tl;
  };

  // 4 · Numbers — corner stats pop in, counters scrub with the scroll
  const buildC4 = () => {
    const tl = scrubTl();
    addTitle(tl, ".c4-title");
    $$(".c4-stat").forEach((stat, i) => {
      const num = $(".stat__num", stat);
      const target = Number(num.dataset.target) || 0;
      const suffix = num.dataset.suffix || "";
      const state = { val: 0 };
      tl.add(stat, {
        opacity: [0, 1],
        scale: [0.6, 1],
        duration: 200,
        ease: "outQuad",
      }, 60 + i * 55)
        .add(state, {
          val: target,
          duration: 420,
          ease: "outExpo",
          modifier: utils.round(0),
          onUpdate: () => {
            num.textContent = state.val.toLocaleString("en-US") + suffix;
          },
        }, 80 + i * 55)
        .add(stat, { opacity: [1, 0], scale: [1, 0.8], duration: 180, ease: "inQuad" }, DUR - 200 + i * 10);
    });
    return tl;
  };

  // 5 · Quote — words rise in one by one, then lift away
  const buildC5 = () => {
    const tl = scrubTl();
    tl.add(quoteWords, {
      translateY: ["110%", "0%"],
      duration: 260,
      delay: stagger(7),
      ease: "outQuad",
    }, 40)
      .add(".c5-by", { opacity: [0, 1], translateY: [16, 0], duration: 160, ease: "outQuad" }, 330)
      .add(quoteWords, {
        translateY: ["0%", "-120%"],
        duration: 220,
        delay: stagger(5),
        ease: "inQuad",
      }, DUR - 280)
      .add(".c5-by", { opacity: [1, 0], duration: 140 }, DUR - 200);
    return tl;
  };

  // 6 · Finale — enters and stays (no exit)
  const buildC6 = () => {
    const tl = scrubTl();
    tl.add(c6Words, { translateY: ["110%", "0%"], duration: 300, delay: stagger(30), ease: "outQuad" }, 80)
      .add(".c6-sub", { opacity: [0, 1], translateY: [24, 0], duration: 220, ease: "outQuad" }, 320)
      .add(".c6-cta", { opacity: [0, 1], scale: [0.8, 1], duration: 240, ease: "outBack" }, 430)
      .add(".c6-foot", { opacity: [0, 1], duration: 200 }, 600);
    return tl;
  };

  /* ----------------------------------------------------------
     SCRUB LOOP — smooth-follow the scrollbar, seek everything
     ---------------------------------------------------------- */
  const playerFill = $("#playerFill");
  const playerTime = $("#playerTime");
  const navDots = $$(".story-nav button");

  const renderStory = () => {
    const total = smoothP * CHAPTER_COUNT;

    chapterTls.forEach((tl, i) => {
      const local = Math.min(Math.max(total - i, 0), 1);
      tl.seek(local * tl.duration);

      const el = chapterEls[i];
      const isFinal = i === CHAPTER_COUNT - 1;
      const visible = isFinal
        ? local > 0.001
        : i === 0
          ? local < 0.999
          : local > 0.001 && local < 0.999;
      el.style.visibility = visible ? "visible" : "hidden";
      if (isFinal) el.classList.toggle("is-active", local > 0.5);
    });


    // player bar + chapter readout + dots
    utils.set(playerFill, { scaleX: smoothP });
    const idx = Math.min(Math.floor(total), CHAPTER_COUNT - 1);
    playerTime.textContent = `0${idx + 1} / 0${CHAPTER_COUNT}`;
    navDots.forEach((d, i) => d.classList.toggle("is-active", i === idx));
  };

  const tick = (now = 0) => {
    const p = Math.min(window.scrollY / maxScroll, 1);
    smoothP += (p - smoothP) * 0.09;
    if (Math.abs(p - smoothP) < 0.0004) smoothP = p;
    if (storyActive) renderStory();
    render3D(now);
    requestAnimationFrame(tick);
  };

  /* ----------------------------------------------------------
     3D DESCENT — a Three.js world; the camera spirals downward
     through it as you scroll (igloo.inc-style). Anime.js keeps
     driving the scrub + parameter loops; Three renders.
     ---------------------------------------------------------- */
  let render3D = () => {};

  const initScene3D = () => {
    const T = /** @type {any} */ (globalThis).THREE;
    if (!T) return;

    const canvas = $("#scene3d");
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const scene = new T.Scene();
    scene.fog = new T.FogExp2(0x07070b, 0.006);
    const camera = new T.PerspectiveCamera(62, 1, 0.1, 800);

    const fit = () => {
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
    };
    fit();
    window.addEventListener("resize", fit);

    // soft round sprite shared by every particle system
    const dot = document.createElement("canvas");
    dot.width = dot.height = 64;
    const dctx = dot.getContext("2d");
    const grad = dctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.35, "rgba(255,255,255,0.6)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    dctx.fillStyle = grad;
    dctx.fillRect(0, 0, 64, 64);
    const dotTex = new T.CanvasTexture(dot);

    const ZONE = 220;
    const DEPTH = ZONE * (CHAPTER_COUNT - 1);

    const pointsCloud = (count, maker, color, size, opacity) => {
      const pos = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) maker(i, pos);
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.BufferAttribute(pos, 3));
      return new T.Points(geo, new T.PointsMaterial({
        size,
        map: dotTex,
        color,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: T.AdditiveBlending,
        sizeAttenuation: true,
      }));
    };

    // ambient data-snow filling the whole shaft
    const snow = pointsCloud(2400, (i, pos) => {
      const a = Math.random() * Math.PI * 2;
      const r = 14 + Math.random() * 150;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = 90 - Math.random() * (DEPTH + 340);
      pos[i * 3 + 2] = Math.sin(a) * r;
    }, 0x9fb4ff, 2.4, 0.75);
    scene.add(snow);

    // double-helix light spine running down the middle
    const spine = new T.Group();
    spine.add(pointsCloud(1700, (i, pos) => {
      const f = i / 1700;
      const y = 70 - f * (DEPTH + 260);
      const a = f * Math.PI * 26 + (i % 2 ? Math.PI : 0);
      const r = 20 + Math.sin(f * 40) * 3;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(a) * r;
    }, 0x41d1ff, 2.8, 0.9));
    scene.add(spine);

    // chapter gates — glowing ring portals the camera falls through
    const zoneColors = [0x7c6cff, 0x41d1ff, 0xff6cab, 0x7c6cff, 0x41d1ff, 0xff6cab];
    const gateRings = [];
    for (let i = 1; i < CHAPTER_COUNT; i++) {
      const gp = new T.Group();
      gp.position.y = -i * ZONE;
      const c = zoneColors[i - 1];
      [[34, 0.55, 0.85], [43, 0.35, 0.5], [52, 0.25, 0.3]].forEach(([r, tube, op], k) => {
        const ring = new T.Mesh(
          new T.TorusGeometry(r, tube, 8, 72),
          new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op, blending: T.AdditiveBlending })
        );
        ring.rotation.x = Math.PI / 2;
        ring.userData = { gi: i, k };
        gateRings.push(ring);
        gp.add(ring);
      });
      scene.add(gp);
    }

    // drifting wireframe shards along the walls
    const shards = [];
    for (let i = 0; i < 90; i++) {
      const shard = new T.Mesh(
        new T.IcosahedronGeometry(2 + Math.random() * 5, 0),
        new T.MeshBasicMaterial({
          color: Math.random() > 0.5 ? 0x7c6cff : 0x41d1ff,
          wireframe: true,
          transparent: true,
          opacity: 0.4,
          blending: T.AdditiveBlending,
        })
      );
      const a = Math.random() * Math.PI * 2;
      const r = 60 + Math.random() * 120;
      shard.position.set(Math.cos(a) * r, 40 - Math.random() * (DEPTH + 220), Math.sin(a) * r);
      shard.userData = { rx: (Math.random() - 0.5) * 0.6, ry: (Math.random() - 0.5) * 0.6 };
      shards.push(shard);
      scene.add(shard);
    }

    // the core waiting at the bottom of the descent
    const core = new T.Group();
    core.position.y = -DEPTH - 85;
    const coreWire = new T.Mesh(
      new T.IcosahedronGeometry(26, 1),
      new T.MeshBasicMaterial({ color: 0x41d1ff, wireframe: true, transparent: true, opacity: 0.9, blending: T.AdditiveBlending })
    );
    const coreFill = new T.Mesh(
      new T.IcosahedronGeometry(17, 1),
      new T.MeshBasicMaterial({ color: 0x7c6cff, transparent: true, opacity: 0.4, blending: T.AdditiveBlending })
    );
    const coreGlow = new T.Sprite(
      new T.SpriteMaterial({ map: dotTex, color: 0x41d1ff, transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false })
    );
    coreGlow.scale.set(160, 160, 1);
    const halo = pointsCloud(160, (i, pos) => {
      const a = (i / 160) * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * 44;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 6;
      pos[i * 3 + 2] = Math.sin(a) * 44;
    }, 0xff6cab, 2.6, 0.9);
    core.add(coreWire, coreFill, coreGlow, halo);
    scene.add(core);

    // anime-driven life parameters
    const params = { pulse: 1 };
    animate(params, { pulse: [0.85, 1.15], duration: 2000, alternate: true, loop: true, ease: "inOutSine" });

    let mx = 0;
    let my = 0;
    if (isFinePointer) {
      window.addEventListener("mousemove", (e) => {
        mx = e.clientX / window.innerWidth - 0.5;
        my = e.clientY / window.innerHeight - 0.5;
      }, { passive: true });
    }

    const look = new T.Vector3();
    let last = 0;

    render3D = (now) => {
      const t = now * 0.001;
      const dt = Math.min(t - last, 0.05);
      last = t;

      // camera: spiral descent + idle orbit + mouse drift
      const camY = -smoothP * DEPTH;
      const ang = smoothP * Math.PI * 5 + t * 0.04;
      const radius = 55 - smoothP * 40;
      camera.position.set(
        Math.cos(ang) * radius + mx * 10,
        camY + 12,
        Math.sin(ang) * radius + my * 6
      );
      look.set(mx * 16, camY - 46, my * 10);
      camera.lookAt(look);

      // constant life, scroll or not
      spine.rotation.y = t * 0.1;
      snow.rotation.y = -t * 0.02;
      gateRings.forEach((ring) => {
        ring.rotation.x = Math.PI / 2 + Math.sin(t * 0.5 + ring.userData.gi + ring.userData.k * 0.7) * 0.13;
      });
      shards.forEach((s) => {
        s.rotation.x += s.userData.rx * dt;
        s.rotation.y += s.userData.ry * dt;
      });
      core.rotation.y = t * 0.3;
      coreWire.scale.setScalar(params.pulse);
      coreGlow.material.opacity = 0.5 + (params.pulse - 0.85) * 1.3;

      renderer.render(scene, camera);
    };
  };

  /* ----------------------------------------------------------
     AMBIENT — particles, orbs, mouse parallax, cursor
     ---------------------------------------------------------- */
  const initParticles = () => {
    const host = $("#particles");
    const count = window.innerWidth < 640 ? 14 : 30;
    for (let i = 0; i < count; i++) {
      const p = document.createElement("span");
      p.className = "particle";
      const size = utils.random(2, 5);
      p.style.width = `${size}px`;
      p.style.height = `${size}px`;
      p.style.left = `${utils.random(0, 100)}%`;
      p.style.top = `${utils.random(10, 100)}%`;
      p.style.boxShadow = `0 0 ${size * 3}px rgba(124,108,255,0.8)`;
      host.appendChild(p);
      animate(p, {
        translateY: [0, -utils.random(80, 220)],
        translateX: [0, utils.random(-60, 60)],
        opacity: [0, utils.random(3, 7) / 10, 0],
        duration: utils.random(5000, 11000),
        delay: utils.random(0, 6000),
        loop: true,
        ease: "linear",
      });
    }
  };

  const initParallax = () => {
    const orbs = $$(".bg__orb");
    orbs.forEach((orb, i) => {
      animate(orb, {
        translateY: [0, i % 2 ? 46 : -46],
        duration: 7000 + i * 1600,
        alternate: true,
        loop: true,
        ease: "inOutSine",
      });
    });

    if (!isFinePointer) return;
    const scene = $("#parallax");
    window.addEventListener("mousemove", (e) => {
      const mx = e.clientX / window.innerWidth - 0.5;
      const my = e.clientY / window.innerHeight - 0.5;
      utils.set(scene, { translateX: mx * -18, translateY: my * -12 });
      orbs.forEach((orb, i) => {
        const depth = [30, -45, 20][i] || 20;
        utils.set(orb, { translateX: mx * depth, marginTop: my * depth });
      });
    }, { passive: true });
  };

  const initCursor = () => {
    if (!isFinePointer) return;
    const glow = $("#cursorGlow");
    const dot = $("#cursorDot");
    let shown = false;
    window.addEventListener("mousemove", (e) => {
      if (!shown) {
        shown = true;
        animate([glow, dot], { opacity: [0, 1], duration: 500, ease: "outQuad" });
      }
      utils.set(dot, { translateX: e.clientX, translateY: e.clientY });
      utils.remove(glow, null, "translateX");
      utils.remove(glow, null, "translateY");
      animate(glow, { translateX: e.clientX, translateY: e.clientY, duration: 900, ease: "outExpo" });
    }, { passive: true });
  };

  /* ----------------------------------------------------------
     UI — magnetic buttons, dots, replay, logo
     ---------------------------------------------------------- */
  const initMagnetic = () => {
    if (!isFinePointer) return;
    $$(".magnetic").forEach((btn) => {
      btn.addEventListener("mousemove", (e) => {
        const r = btn.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        btn.style.setProperty("--mx", `${x}px`);
        btn.style.setProperty("--my", `${y}px`);
        utils.remove(btn);
        animate(btn, {
          translateX: (x - r.width / 2) * 0.22,
          translateY: (y - r.height / 2) * 0.32,
          duration: 350,
          ease: "outQuad",
        });
      });
      btn.addEventListener("mouseleave", () => {
        utils.remove(btn);
        animate(btn, { translateX: 0, translateY: 0, duration: 650, ease: "outElastic(1, 0.5)" });
      });
    });
  };

  const initStoryNav = () => {
    navDots.forEach((dot) => {
      dot.addEventListener("click", () => {
        const i = Number(dot.dataset.goto);
        const target = maxScroll * ((i + 0.55) / CHAPTER_COUNT);
        window.scrollTo({ top: target, behavior: "smooth" });
      });
    });

    const toTop = (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    $("#replay").addEventListener("click", toTop);
    $("#navLogo").addEventListener("click", toTop);
  };

  const initLogo = () => {
    const logo = $("#navLogo svg");
    $("#navLogo").addEventListener("mouseenter", () => {
      utils.remove(logo);
      animate(logo, { rotate: "1turn", duration: 900, ease: "inOutQuart" });
    });
  };

  /* ----------------------------------------------------------
     LOADER → INTRO → STORY
     ---------------------------------------------------------- */
  const runIntro = () => {
    createTimeline({ defaults: { ease: "outQuint" } })
      .add(".c0-kicker", { opacity: [0, 1], translateY: [-20, 0], duration: 700 })
      .add(c0Words, { translateY: ["110%", "0%"], duration: 900, delay: stagger(70) }, "-=400")
      .add(".c0-hint", {
        opacity: [0, 1],
        duration: 600,
        onComplete: () => { storyActive = true; },
      }, "-=450");

    // scroll cue keeps breathing
    animate(".c0-hint svg", {
      translateY: [0, 6],
      duration: 900,
      alternate: true,
      loop: true,
      ease: "inOutQuad",
    });
  };

  const runLoader = () => {
    const loader = $("#loader");
    const tl = createTimeline({ defaults: { ease: "outCubic" } });

    tl.add(svg.createDrawable(".loader__ring"), { draw: ["0 0", "0 1"], duration: 900, ease: "inOutSine" })
      .add(svg.createDrawable(".loader__mark"), { draw: ["0 0", "0 1"], duration: 500, ease: "inOutSine" }, "-=300")
      .add(".loader__word span", { translateY: [18, 0], opacity: [0, 1], duration: 550, delay: stagger(55) }, "-=250")
      .add("#loaderBar", { width: ["0%", "100%"], duration: 700, ease: "inOutQuart" }, "-=400");

    const exit = () => {
      createTimeline({ defaults: { ease: "inOutQuart" } })
        .add(".loader__inner", { translateY: -30, opacity: 0, duration: 500 })
        .add(loader, {
          translateY: "-100%",
          duration: 750,
          onComplete: () => {
            loader.remove();
            runIntro();
          },
        }, "-=200");
    };

    tl.then(exit);
  };

  /* ----------------------------------------------------------
     BOOT
     ---------------------------------------------------------- */
  // A story must start at its beginning
  if (window.scrollY > 0) window.scrollTo(0, 0);
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  // Hide intro elements until the loader hands over
  utils.set([".c0-kicker", ".c0-hint"], { opacity: 0 });

  chapterTls.push(buildC0(), buildC1(), buildC2(), buildC3(), buildC4(), buildC5(), buildC6());

  // Park every later chapter at its hidden start state
  chapterTls.forEach((tl, i) => { if (i > 0) tl.seek(0); });
  chapterEls.forEach((el, i) => { if (i > 0) el.style.visibility = "hidden"; });

  measure();
  window.addEventListener("resize", measure);

  runLoader();
  initScene3D();
  initParticles();
  initParallax();
  initCursor();
  initMagnetic();
  initStoryNav();
  initLogo();
  requestAnimationFrame(tick);
})();
