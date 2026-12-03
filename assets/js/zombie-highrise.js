/* Zombie Highrise page: the picture you drag between the dark and the lights on, the pause button for the two
   gameplay videos, the floor display that counts up the tower's zones, and the phones that lean toward the pointer. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // The dark and lit picture. The range input over it is what keyboards and screen readers use; a finger or a
  // mouse can also press anywhere on the picture and drag.
  document.querySelectorAll("[data-compare]").forEach(function (fig) {
    var input = fig.querySelector('input[type="range"]');
    var view = fig.querySelector(".zh-compare__view");
    if (!input || !view) return;
    var dragging = false;
    var set = function () {
      fig.style.setProperty("--pos", input.value + "%");
    };
    var fromX = function (x) {
      var r = view.getBoundingClientRect();
      input.value = String(Math.max(0, Math.min(100, Math.round(((x - r.left) / r.width) * 100))));
      set();
    };
    input.addEventListener("input", set);
    view.addEventListener("pointerdown", function (e) {
      dragging = true;
      fromX(e.clientX);
    });
    window.addEventListener("pointermove", function (e) {
      if (dragging) fromX(e.clientX);
    });
    ["pointerup", "pointercancel"].forEach(function (name) {
      window.addEventListener(name, function () {
        dragging = false;
      });
    });
    set();
  });

  // The two videos loop on their own and rest while they're off the screen. The button pauses and plays both,
  // and they never start for people who ask for less motion.
  var videos = Array.prototype.slice.call(document.querySelectorAll("[data-play] video"));
  var button = document.querySelector("[data-play-toggle]");
  if (videos.length && button) {
    var wanted = !reduce;
    var play = function (v) {
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    };
    var label = function () {
      button.textContent = wanted ? "Pause videos" : "Play videos";
    };
    videos.forEach(function (v) {
      if (reduce) {
        v.removeAttribute("autoplay");
        v.pause();
      }
    });
    button.hidden = false;
    button.addEventListener("click", function () {
      wanted = !wanted;
      videos.forEach(function (v) {
        if (wanted) play(v);
        else v.pause();
      });
      label();
    });
    label();
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            if (wanted && e.target.paused) play(e.target);
          } else if (!e.target.paused) {
            e.target.pause();
          }
        });
      });
      videos.forEach(function (v) {
        io.observe(v);
      });
    }
  }

  // The floor display: it shows while the zones pass the middle of the screen and counts up (or down) to the
  // first floor of the zone that's there.
  var meter = document.querySelector("[data-meter]");
  var list = document.querySelector(".zones__list");
  var zones = document.querySelectorAll(".zone[data-floor]");
  if (meter && list && zones.length && "IntersectionObserver" in window) {
    var num = meter.querySelector("[data-meter-num]");
    var shown = 1;
    var target = 1;
    var timer = 0;
    var step = function () {
      if (shown === target) {
        timer = 0;
        return;
      }
      shown += shown < target ? 1 : -1;
      num.textContent = String(shown);
      timer = window.setTimeout(step, 32);
    };
    var go = function (zone) {
      target = parseInt(zone.getAttribute("data-floor"), 10) || 1;
      if (reduce) {
        shown = target;
        num.textContent = String(shown);
      } else if (!timer) {
        step();
      }
    };
    meter.hidden = false;
    var band = { rootMargin: "-45% 0px -45% 0px" };
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        meter.classList.toggle("is-on", e.isIntersecting);
      });
    }, band).observe(list);
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) go(e.target);
      });
    }, band);
    zones.forEach(function (z) {
      seen.observe(z);
    });
  }

  // The phones lean a little toward a mouse pointer.
  if (!reduce && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    document.querySelectorAll(".zh-phones").forEach(function (box) {
      var phones = box.querySelectorAll(".zh-phone");
      box.addEventListener("pointermove", function (e) {
        var r = box.getBoundingClientRect();
        var nx = (e.clientX - r.left) / r.width - 0.5;
        var ny = (e.clientY - r.top) / r.height - 0.5;
        phones.forEach(function (p, i) {
          var k = i ? 1 : 0.6;
          p.style.setProperty("--rx", (-ny * 10 * k).toFixed(2) + "deg");
          p.style.setProperty("--ry", (nx * 14 * k).toFixed(2) + "deg");
        });
      });
      box.addEventListener("pointerleave", function () {
        phones.forEach(function (p) {
          p.style.setProperty("--rx", "0deg");
          p.style.setProperty("--ry", "0deg");
        });
      });
    });
  }
})();
