/* Services page: the hero's stack tilts with the pointer, and its layers drift apart with the scroll at their own depth
   ([data-depth]). The drift goes into each layer's `translate` through --dy, so it adds to the layer's own CSS
   instead of replacing it. The ember line beside "How a project runs" draws down with the scroll. Everything is in
   place from the first paint; without GSAP, or with reduced motion, it stays still and the line is simply there. */
(function () {
  "use strict";
  var gsap = window.gsap;
  var ST = window.ScrollTrigger;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!gsap || reduce) return;
  if (ST) gsap.registerPlugin(ST);

  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  function tilt(el, x, y) {
    if (!fine) return;
    gsap.set(el, { transformPerspective: 1600 });
    var rx = gsap.quickTo(el, "rotationX", { duration: 1.2, ease: "power3" });
    var ry = gsap.quickTo(el, "rotationY", { duration: 1.2, ease: "power3" });
    el.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * x);
      rx(-((e.clientY - r.top) / r.height - 0.5) * y);
    });
    el.addEventListener("pointerleave", function () {
      rx(0);
      ry(0);
    });
  }

  // The stack starts closed up, then its layers spread as the hero scrolls away: the top one rises the most.
  var stack = document.querySelector("[data-stack]");
  if (stack) {
    tilt(stack, 10, 8);
    if (ST) {
      var hero = stack.closest("section") || stack;
      stack.querySelectorAll("[data-depth]").forEach(function (el) {
        var depth = parseFloat(el.getAttribute("data-depth")) || 0.5;
        gsap.to(el, {
          "--dy": -90 * depth + "px",
          ease: "none",
          scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 0.6 },
        });
      });
    }
  }

  // The rail's line draws down as the steps come up.
  var timeline = document.querySelector("[data-timeline]");
  var fill = timeline ? timeline.querySelector(".v-flow__fill") : null;
  if (fill && ST) {
    gsap.fromTo(
      fill,
      { scaleY: 0 },
      { scaleY: 1, ease: "none", scrollTrigger: { trigger: timeline, start: "top 80%", end: "bottom 65%", scrub: 0.6 } }
    );
  }
})();
