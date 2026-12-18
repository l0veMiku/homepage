/* 《摸鱼大师》 / Slack Master — built-in fallback renderer (used when art.js is absent or throws) */
(function (root) {
  'use strict';

  var LOGICAL_W = 720;
  var LOGICAL_H = 1280;

  function rr(c, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.arcTo(x + w, y, x + w, y + h, rad);
    c.arcTo(x + w, y + h, x, y + h, rad);
    c.arcTo(x, y + h, x, y, rad);
    c.arcTo(x, y, x + w, y, rad);
    c.closePath();
  }
  function circle(c, x, y, r, fill) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { c.fillStyle = fill; c.fill(); }
  }

  function drawFallback(c, view) {
    var t = view.t;
    var watch = view.bossState === 'watch';
    var warn = view.bossState === 'warn';
    c.save();
    if (view.shake > 0) {
      c.translate(Math.sin(t * 93) * view.shake * 0.55, Math.cos(t * 71) * view.shake * 0.55);
    }

    // background
    c.fillStyle = '#2b3a4a';
    c.fillRect(-30, -30, LOGICAL_W + 60, LOGICAL_H + 60);
    c.fillStyle = '#314458';
    c.fillRect(-30, -30, LOGICAL_W + 60, 560);
    c.fillStyle = '#22303f';
    c.fillRect(-30, 880, LOGICAL_W + 60, 430);

    // window with blinds
    c.fillStyle = '#1b2733';
    rr(c, 60, 150, 230, 240, 14); c.fill();
    c.fillStyle = '#4d6580';
    rr(c, 74, 164, 202, 212, 8); c.fill();
    c.fillStyle = '#3a5069';
    for (var i = 0; i < 6; i++) c.fillRect(74, 174 + i * 34, 202, 12);

    // wall clock (hands rotate with time)
    circle(c, 620, 250, 56, '#1b2733');
    circle(c, 620, 250, 46, '#f3ead9');
    c.strokeStyle = '#16202b';
    c.lineCap = 'round';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(620, 250);
    c.lineTo(620 + Math.cos(t * 0.7) * 24, 250 + Math.sin(t * 0.7) * 24);
    c.stroke();
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(620, 250);
    c.lineTo(620 + Math.cos(t * 2.6) * 34, 250 + Math.sin(t * 2.6) * 34);
    c.stroke();

    // plant
    c.fillStyle = '#3f7a4c';
    circle(c, 96, 950, 34, '#3f7a4c');
    circle(c, 136, 918, 28, '#4c8f5a');
    circle(c, 66, 918, 26, '#4c8f5a');
    c.fillStyle = '#8a5a3b';
    rr(c, 76, 980, 56, 56, 10); c.fill();

    // boss chair back
    c.fillStyle = '#1b2733';
    rr(c, 244, 300, 232, 300, 60); c.fill();

    // boss body
    c.fillStyle = '#3b6ea5';
    rr(c, 262, 468, 196, 190, 46); c.fill();
    c.fillStyle = '#2f5b8a';
    c.fillRect(262, 590, 196, 24);

    // boss head
    circle(c, 360, 360, 104, '#f2c99f');
    c.fillStyle = '#d9a97c';
    c.beginPath();
    c.arc(360, 286, 90, Math.PI * 1.08, Math.PI * 1.92);
    c.lineTo(360, 300);
    c.closePath();
    c.fill();

    // boss face + state
    c.strokeStyle = '#16202b';
    c.fillStyle = '#16202b';
    c.lineWidth = 7;
    c.lineCap = 'round';
    if (watch && view.caughtFlash > 0.05) {
      // caught: red aura + angry face + red "!"
      var aura = 0.16 + 0.08 * Math.sin(t * 9);
      c.fillStyle = 'rgba(255, 93, 93, ' + aura.toFixed(3) + ')';
      circle(c, 360, 360, 170, c.fillStyle);
      // wide eyes
      circle(c, 322, 366, 24, '#ffffff');
      circle(c, 398, 366, 24, '#ffffff');
      circle(c, 326, 368, 10, '#ff5d5d');
      circle(c, 394, 368, 10, '#ff5d5d');
      // angry brows
      c.strokeStyle = '#16202b';
      c.lineWidth = 9;
      c.beginPath(); c.moveTo(296, 336); c.lineTo(342, 350); c.stroke();
      c.beginPath(); c.moveTo(424, 336); c.lineTo(378, 350); c.stroke();
      // frown
      c.beginPath(); c.arc(360, 430, 24, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
      // "!"
      var bob = Math.sin(t * 12) * 6;
      c.fillStyle = '#ff5d5d';
      c.font = '900 120px ' + '"Trebuchet MS", system-ui, sans-serif';
      c.textAlign = 'center';
      c.fillText('!', 560, 300 + bob);
    } else if (watch) {
      // clean watch: serious stare, neutral eye badge (no red)
      circle(c, 322, 364, 22, '#ffffff');
      circle(c, 398, 364, 22, '#ffffff');
      circle(c, 322, 366, 9, '#16202b');
      circle(c, 398, 366, 9, '#16202b');
      c.strokeStyle = '#16202b';
      c.lineWidth = 8;
      c.beginPath(); c.moveTo(298, 336); c.lineTo(344, 340); c.stroke();
      c.beginPath(); c.moveTo(422, 336); c.lineTo(376, 340); c.stroke();
      c.beginPath(); c.moveTo(338, 424); c.lineTo(382, 424); c.stroke();
      // neutral "eye" badge
      circle(c, 560, 300, 50, '#2b3a4a');
      c.strokeStyle = '#9fd3ff';
      c.lineWidth = 6;
      c.beginPath();
      c.arc(560, 300, 50, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.ellipse(560, 300, 26, 15, 0, 0, Math.PI * 2);
      c.stroke();
      circle(c, 560, 300, 8, '#9fd3ff');
    } else if (warn) {
      // eyes glancing back
      circle(c, 322, 362, 16, '#ffffff');
      circle(c, 398, 362, 16, '#ffffff');
      circle(c, 330, 364, 7, '#16202b');
      circle(c, 406, 364, 7, '#16202b');
      c.strokeStyle = '#16202b';
      c.lineWidth = 7;
      c.beginPath(); c.moveTo(298, 336); c.lineTo(340, 330); c.stroke();
      c.beginPath(); c.moveTo(422, 336); c.lineTo(380, 330); c.stroke();
      circle(c, 360, 420, 12, '#16202b');
      // "?" bobbing, speeds up as warnT grows
      var wob = Math.sin(t * (8 + view.warnT * 14)) * 8;
      c.fillStyle = '#ffcf6b';
      c.font = '900 120px ' + '"Trebuchet MS", system-ui, sans-serif';
      c.textAlign = 'center';
      c.fillText('?', 560, 300 + wob);
      // chair pivot hint
      c.fillStyle = '#ffcf6b';
      c.globalAlpha = 0.25 + view.warnT * 0.45;
      c.beginPath();
      c.arc(360, 360, 124, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * view.warnT);
      c.lineTo(360, 360);
      c.closePath();
      c.fill();
      c.globalAlpha = 1;
    } else {
      // busy: relaxed closed eyes, coffee, notes
      c.beginPath(); c.arc(322, 362, 20, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
      c.beginPath(); c.arc(398, 362, 20, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
      c.beginPath(); c.arc(360, 408, 22, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
      c.fillStyle = '#f3ead9';
      rr(c, 500, 500, 62, 74, 12); c.fill();
      c.fillStyle = '#6b4a2f';
      rr(c, 512, 488, 38, 16, 6); c.fill();
      c.fillStyle = '#ffcf6b';
      c.globalAlpha = 0.7 + 0.3 * Math.sin(t * 3);
      c.font = '900 46px ' + '"Trebuchet MS", system-ui, sans-serif';
      c.textAlign = 'center';
      c.fillText('♪', 520, 250 + Math.sin(t * 2.2) * 8);
      c.fillText('♪', 574, 212 + Math.sin(t * 2.2 + 1.4) * 8);
      c.globalAlpha = 1;
    }

    // desk
    c.fillStyle = '#6b4a2f';
    rr(c, 54, 1054, 612, 46, 16); c.fill();
    c.fillStyle = '#543821';
    c.fillRect(70, 1100, 580, 190);

    // monitor
    c.fillStyle = '#16202b';
    rr(c, 452, 858, 190, 140, 14); c.fill();
    c.fillStyle = '#101820';
    rr(c, 462, 902, 170, 8, 4); c.fill();
    c.fillStyle = view.slacking ? '#ffcf6b' : '#9fd3ff';
    rr(c, 464, 870, 166, 118, 8); c.fill();
    c.fillStyle = view.slacking ? '#c98f22' : '#3b6ea5';
    for (var l = 0; l < 4; l++) {
      c.globalAlpha = 0.75;
      var lw = view.slacking ? (40 + ((l * 37 + Math.floor(t * 3)) % 90)) : (90 + (l % 2) * 46);
      c.fillRect(476, 884 + l * 24, Math.min(lw, 142), 9);
    }
    c.globalAlpha = 1;
    c.fillStyle = '#16202b';
    rr(c, 520, 998, 54, 22, 6); c.fill();
    rr(c, 500, 1020, 94, 14, 6); c.fill();

    // worker chair back
    c.fillStyle = '#1b2733';
    rr(c, 214, 780, 292, 300, 70); c.fill();

    // worker body
    c.fillStyle = '#4f83c4';
    rr(c, 268, 930, 184, 160, 44); c.fill();
    // tie
    c.fillStyle = '#ff5d5d';
    c.beginPath();
    c.moveTo(360, 936); c.lineTo(382, 960); c.lineTo(360, 1014); c.lineTo(338, 960);
    c.closePath();
    c.fill();

    // worker head
    circle(c, 360, 846, 90, '#f2c99f');
    c.fillStyle = '#2a2118';
    c.beginPath();
    c.arc(360, 826, 92, Math.PI * 1.04, Math.PI * 1.96);
    c.quadraticCurveTo(360, 800, 360, 846);
    c.closePath();
    c.fill();

    // worker face
    c.strokeStyle = '#16202b';
    c.lineWidth = 7;
    c.lineCap = 'round';
    if (view.stunned) {
      // dizzy eyes + stars
      c.beginPath(); c.moveTo(306, 846); c.lineTo(330, 870); c.moveTo(330, 846); c.lineTo(306, 870); c.stroke();
      c.beginPath(); c.moveTo(390, 846); c.lineTo(414, 870); c.moveTo(414, 846); c.lineTo(390, 870); c.stroke();
      c.beginPath(); c.arc(360, 894, 14, Math.PI, Math.PI * 2); c.stroke();
      for (var s = 0; s < 3; s++) {
        var ang = t * 4 + s * (Math.PI * 2 / 3);
        c.fillStyle = '#ffcf6b';
        c.font = '900 44px ' + '"Trebuchet MS", system-ui, sans-serif';
        c.textAlign = 'center';
        c.fillText('★', 360 + Math.cos(ang) * 112, 782 + Math.sin(ang) * 30);
      }
    } else if (view.slacking) {
      // relaxed half-closed eyes, smile, phone
      c.beginPath(); c.arc(318, 842, 16, Math.PI * 0.1, Math.PI * 0.9); c.stroke();
      c.beginPath(); c.arc(400, 842, 16, Math.PI * 0.1, Math.PI * 0.9); c.stroke();
      c.beginPath(); c.arc(360, 880, 20, Math.PI * 0.1, Math.PI * 0.9); c.stroke();
      c.fillStyle = '#16202b';
      rr(c, 506, 900, 60, 100, 12); c.fill();
      c.fillStyle = '#ffcf6b';
      rr(c, 514, 910, 44, 74, 6); c.fill();
      // coins popping
      for (var k = 0; k < 3; k++) {
        var ph = (t * 1.7 + k * 0.33) % 1;
        var cxk = 520 + Math.sin(ph * 7 + k) * 16;
        var cyk = 870 - ph * 90;
        c.globalAlpha = 1 - ph;
        circle(c, cxk, cyk, 14, '#ffc94a');
        c.strokeStyle = '#b8791a';
        c.lineWidth = 3;
        c.beginPath();
        c.arc(cxk, cyk, 14, 0, Math.PI * 2);
        c.stroke();
        circle(c, cxk - 4, cyk - 4, 4, 'rgba(255,255,255,0.5)');
      }
      c.globalAlpha = 1;
    } else {
      // working: focused eyes, typing hands + blur
      circle(c, 320, 846, 15, '#ffffff');
      circle(c, 400, 846, 15, '#ffffff');
      circle(c, 324, 848, 7, '#16202b');
      circle(c, 396, 848, 7, '#16202b');
      c.beginPath(); c.moveTo(296, 818); c.lineTo(340, 826); c.stroke();
      c.beginPath(); c.moveTo(424, 818); c.lineTo(380, 826); c.stroke();
      c.beginPath(); c.arc(360, 888, 13, 0, Math.PI); c.stroke();
      // hands
      var wobble = Math.sin(t * 38) * 7;
      c.fillStyle = '#f2c99f';
      circle(c, 302, 1016 + wobble, 20, '#f2c99f');
      circle(c, 418, 1016 - wobble, 20, '#f2c99f');
      // keyboard
      c.fillStyle = '#16202b';
      rr(c, 276, 1040, 168, 18, 6); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.35)';
      c.lineWidth = 4;
      for (var m = 0; m < 3; m++) {
        c.beginPath();
        c.moveTo(292 + m * 10, 1004 - m * 6);
        c.lineTo(286 + m * 10, 986 - m * 6);
        c.stroke();
        c.beginPath();
        c.moveTo(428 - m * 10, 1004 - m * 6);
        c.lineTo(434 - m * 10, 986 - m * 6);
        c.stroke();
      }
    }

    // sweat if just caught
    if (view.caughtFlash > 0.05) {
      c.fillStyle = 'rgba(159, 211, 255, ' + Math.min(1, view.caughtFlash + 0.2).toFixed(3) + ')';
      c.beginPath();
      c.moveTo(438, 806);
      c.quadraticCurveTo(452, 834, 438, 842);
      c.quadraticCurveTo(424, 834, 438, 806);
      c.fill();
    }

    // red vignette only when caught (clean watch stays neutral)
    if (watch && view.caughtFlash > 0.05) {
      c.strokeStyle = 'rgba(255, 60, 60, 0.2)';
      c.lineWidth = 130;
      c.strokeRect(-10, -10, LOGICAL_W + 20, LOGICAL_H + 20);
    }

    // flashes
    if (view.caughtFlash > 0) {
      c.fillStyle = 'rgba(255, 60, 60, ' + (0.34 * view.caughtFlash).toFixed(3) + ')';
      c.fillRect(-30, -30, LOGICAL_W + 60, LOGICAL_H + 60);
    }
    if (view.perfectFlash > 0) {
      c.fillStyle = 'rgba(255, 201, 74, ' + (0.28 * view.perfectFlash).toFixed(3) + ')';
      c.fillRect(-30, -30, LOGICAL_W + 60, LOGICAL_H + 60);
      c.strokeStyle = 'rgba(255, 220, 120, ' + (0.85 * view.perfectFlash).toFixed(3) + ')';
      c.lineWidth = 16;
      c.strokeRect(-8, -8, LOGICAL_W + 16, LOGICAL_H + 16);
      c.fillStyle = '#ffe9a8';
      c.font = '900 84px ' + '"Trebuchet MS", system-ui, sans-serif';
      c.textAlign = 'center';
      c.fillText('PERFECT +5', 360, 700);
    }
    if (view.paused) {
      c.fillStyle = 'rgba(17, 22, 29, 0.2)';
      c.fillRect(-30, -30, LOGICAL_W + 60, LOGICAL_H + 60);
    }

    c.restore();
  }

  var api = {
    version: '0.2.0',
    draw: function (ctx, view) {
      drawFallback(ctx, view);
    }
  };

  root.MoyuFallback = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
