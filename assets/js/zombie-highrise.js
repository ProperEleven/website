/* Zombie Highrise page: the picture you drag between the dark and the lights on. */
(function () {
  "use strict";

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
})();
