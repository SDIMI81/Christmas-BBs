/* Xmas BBs — hand-drawn SVG artwork (fruit stand-ins, trophies, figures, icons). */
window.XmasArt = (function () {
  'use strict';
  var uri = function (s) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); };
  var NS = 'xmlns="http://www.w3.org/2000/svg"';

  var peach = '<svg ' + NS + ' viewBox="0 0 100 100">' +
    '<defs><radialGradient id="g" cx="34%" cy="38%" r="72%"><stop offset="0" stop-color="#ffe0bd"/><stop offset=".45" stop-color="#ff9f70"/><stop offset="1" stop-color="#d83a5a"/></radialGradient></defs>' +
    '<path d="M50 30 C 30 13, 5 25, 7 52 C 9 79, 33 95, 50 92 C 67 95, 91 79, 93 52 C 95 25, 70 13, 50 30 Z" fill="url(#g)"/>' +
    '<path d="M50 33 C 44 51, 44 72, 50 90" stroke="#b8304a" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".75"/>' +
    '<path d="M50 30 C 52 22, 55 16, 58 11" stroke="#6b4423" stroke-width="4.5" fill="none" stroke-linecap="round"/>' +
    '<path d="M56 17 C 66 3, 87 5, 92 12 C 81 23, 64 25, 56 17 Z" fill="#3fa34d"/>' +
    '<path d="M60 16 C 70 12, 80 11, 88 12" stroke="#2c7a37" stroke-width="1.5" fill="none"/>' +
    '<ellipse cx="29" cy="44" rx="9" ry="6" fill="#fff" opacity=".4" transform="rotate(-25 29 44)"/>' +
    '<ellipse cx="70" cy="44" rx="7" ry="4.5" fill="#fff" opacity=".25" transform="rotate(25 70 44)"/>' +
    '</svg>';

  var melons = '<svg ' + NS + ' viewBox="0 0 120 80">' +
    '<defs><radialGradient id="m" cx="36%" cy="32%" r="72%"><stop offset="0" stop-color="#fbf6c6"/><stop offset=".55" stop-color="#d9d672"/><stop offset="1" stop-color="#8d9c34"/></radialGradient>' +
    '<pattern id="n" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path d="M0 4.5h9M4.5 0v9" stroke="#fffbe0" stroke-width="1.1" opacity=".6"/></pattern></defs>' +
    '<circle cx="33" cy="45" r="30" fill="url(#m)"/><circle cx="33" cy="45" r="30" fill="url(#n)"/>' +
    '<circle cx="87" cy="45" r="30" fill="url(#m)"/><circle cx="87" cy="45" r="30" fill="url(#n)"/>' +
    '<path d="M33 15 c 1 -6 4 -10 9 -11" stroke="#6b4423" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<path d="M87 15 c -1 -6 -4 -10 -9 -11" stroke="#6b4423" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<ellipse cx="22" cy="33" rx="8" ry="5" fill="#fff" opacity=".45" transform="rotate(-30 22 33)"/>' +
    '<ellipse cx="76" cy="33" rx="8" ry="5" fill="#fff" opacity=".45" transform="rotate(-30 76 33)"/>' +
    '</svg>';

  // Jingle bells: the scorecard's own BB symbol
  var bell = function (cx, rot) {
    return '<g transform="rotate(' + rot + ' ' + cx + ' 24)">' +
      '<path d="M' + cx + ' 22 c-15 0 -21 13 -21 27 c0 12 -4 17 -10 23 h62 c-6 -6 -10 -11 -10 -23 c0 -14 -6 -27 -21 -27z" fill="url(#bl)" stroke="#6b4300" stroke-width="2"/>' +
      '<rect x="' + (cx - 32) + '" y="68" width="64" height="7" rx="3.5" fill="#ffd34d" stroke="#6b4300" stroke-width="1.5"/>' +
      '<circle cx="' + cx + '" cy="80" r="6" fill="#8a5a00"/>' +
      '<path d="M' + (cx - 10) + ' 32 c-5 6 -7 16 -7 26" stroke="#fff" stroke-width="3.5" fill="none" opacity=".55" stroke-linecap="round"/></g>';
  };
  var bells = '<svg ' + NS + ' viewBox="0 0 130 92">' +
    '<defs><linearGradient id="bl" x1="0" x2="1"><stop offset="0" stop-color="#9a6500"/><stop offset=".33" stop-color="#ffe98a"/><stop offset=".6" stop-color="#f2b400"/><stop offset="1" stop-color="#7a4c00"/></linearGradient></defs>' +
    bell(40, -16) + bell(90, 16) +
    '<path d="M65 20 C 47 4, 35 16, 63 23 C 95 16, 83 4, 65 20 Z" fill="#d7192f" stroke="#8a0f1f" stroke-width="1.5"/>' +
    '<path d="M62 23 L52 40 M68 23 L78 40" stroke="#d7192f" stroke-width="5" stroke-linecap="round"/>' +
    '<circle cx="65" cy="21" r="5" fill="#b3122e"/>' +
    '</svg>';

  var GOLD = '<linearGradient id="gd" x1="0" x2="1"><stop offset="0" stop-color="#8a5a00"/><stop offset=".28" stop-color="#ffe98f"/><stop offset=".55" stop-color="#f5b700"/><stop offset="1" stop-color="#7a4c00"/></linearGradient>';

  var cup = '<svg ' + NS + ' viewBox="0 0 100 120"><defs>' + GOLD + '</defs>' +
    '<path d="M24 32 c-16 0 -18 22 2 28" stroke="url(#gd)" stroke-width="6" fill="none"/>' +
    '<path d="M76 32 c16 0 18 22 -2 28" stroke="url(#gd)" stroke-width="6" fill="none"/>' +
    '<path d="M20 22 h60 v16 c0 22 -13 36 -30 38 c-17 -2 -30 -16 -30 -38z" fill="url(#gd)" stroke="#6b4300" stroke-width="1.5"/>' +
    '<ellipse cx="50" cy="22" rx="30" ry="5" fill="#ffefb0" stroke="#6b4300" stroke-width="1.5"/>' +
    '<rect x="45" y="75" width="10" height="13" fill="url(#gd)"/>' +
    '<path d="M30 88 h40 l5 13 h-50z" fill="url(#gd)" stroke="#6b4300" stroke-width="1.5"/>' +
    '<rect x="22" y="101" width="56" height="13" rx="2" fill="#3a1a08"/>' +
    '<rect x="34" y="104" width="32" height="7" rx="1" fill="#d9a22a"/>' +
    '<path d="M34 34 c2 14 8 24 14 28" stroke="#fff" stroke-width="3" fill="none" opacity=".45" stroke-linecap="round"/>' +
    '</svg>';

  var crown = '<svg ' + NS + ' viewBox="0 0 120 92"><defs>' + GOLD + '</defs>' +
    '<path d="M12 74 L5 24 L35 48 L60 10 L85 48 L115 24 L108 74 Z" fill="url(#gd)" stroke="#6b4300" stroke-width="3" stroke-linejoin="round"/>' +
    '<rect x="10" y="71" width="100" height="16" rx="3" fill="url(#gd)" stroke="#6b4300" stroke-width="3"/>' +
    '<circle cx="60" cy="10" r="7" fill="#e0245e"/><circle cx="5" cy="24" r="6" fill="#1fa35b"/><circle cx="115" cy="24" r="6" fill="#1fa35b"/>' +
    '<circle cx="60" cy="58" r="8" fill="#e0245e" stroke="#fff" stroke-width="1.5"/><circle cx="35" cy="62" r="5" fill="#2a7de1"/><circle cx="85" cy="62" r="5" fill="#2a7de1"/>' +
    '</svg>';

  var hat = '<svg ' + NS + ' viewBox="0 0 100 72">' +
    '<path d="M14 56 C 18 22, 52 4, 86 20 L 76 56 Z" fill="#d7192f"/>' +
    '<path d="M30 52 C 34 32, 52 18, 74 20" stroke="#ff5a6e" stroke-width="5" fill="none" opacity=".5" stroke-linecap="round"/>' +
    '<circle cx="88" cy="20" r="11" fill="#fff"/>' +
    '<rect x="6" y="50" width="80" height="18" rx="9" fill="#fff"/>' +
    '</svg>';

  var lock = '<svg class="lock" ' + NS + ' viewBox="0 0 80 96"><defs>' + GOLD + '</defs>' +
    '<path d="M20 42 V28 a20 20 0 0 1 40 0 V42" fill="none" stroke="#e8e2d0" stroke-width="9"/>' +
    '<rect x="8" y="40" width="64" height="50" rx="10" fill="url(#gd)" stroke="#6b4300" stroke-width="2"/>' +
    '<circle cx="40" cy="60" r="7" fill="#3a1a08"/><rect x="37" y="62" width="6" height="15" rx="2" fill="#3a1a08"/>' +
    '</svg>';

  var icons = {
    oracle: '<svg ' + NS + ' viewBox="0 0 100 100"><defs><radialGradient id="o" cx="38%" cy="34%" r="70%"><stop offset="0" stop-color="#f4e8ff"/><stop offset=".5" stop-color="#9d6bff"/><stop offset="1" stop-color="#3a1a7a"/></radialGradient>' + GOLD + '</defs>' +
      '<circle cx="50" cy="44" r="34" fill="url(#o)"/><path d="M50 22 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4z" fill="#fff" opacity=".9"/>' +
      '<path d="M24 78 h52 l6 14 h-64z" fill="url(#gd)" stroke="#6b4300" stroke-width="1.5"/></svg>',
    generous: '<svg ' + NS + ' viewBox="0 0 100 100"><defs>' + GOLD + '</defs>' +
      '<rect x="14" y="40" width="72" height="52" rx="4" fill="#d7192f"/><rect x="10" y="30" width="80" height="16" rx="3" fill="#b3122e"/>' +
      '<rect x="44" y="30" width="12" height="62" fill="url(#gd)"/>' +
      '<path d="M50 30 C 30 8, 18 26, 50 30 C 82 26, 70 8, 50 30 Z" fill="none" stroke="url(#gd)" stroke-width="7"/></svg>',
    grinch: '<svg ' + NS + ' viewBox="0 0 100 100"><g stroke="#bfeaff" stroke-width="7" stroke-linecap="round" fill="none">' +
      '<path d="M50 8 V92 M14 29 L86 71 M14 71 L86 29"/>' +
      '<path d="M40 16 L50 26 L60 16 M40 84 L50 74 L60 84 M16 42 L28 36 L22 24 M84 58 L72 64 L78 76 M16 58 L28 64 L22 76 M84 42 L72 36 L78 24"/></g>' +
      '<circle cx="50" cy="50" r="8" fill="#e8f8ff"/></svg>',
    lonewolf: '<svg ' + NS + ' viewBox="0 0 100 100">' +
      '<path d="M62 12 a38 38 0 1 0 26 58 a30 30 0 1 1 -26 -58z" fill="#ffe9a8"/>' +
      '<path d="M22 92 L30 64 L26 52 L34 58 L40 46 L44 60 L56 66 L60 92 Z" fill="#2a1420"/>' +
      '<circle cx="80" cy="24" r="3" fill="#fff"/><circle cx="20" cy="30" r="2" fill="#fff"/></svg>',
    duel: '<svg ' + NS + ' viewBox="0 0 100 100"><defs>' + GOLD + '</defs>' +
      '<path d="M50 8 a42 42 0 0 0 0 84z" fill="#d7192f"/><path d="M50 8 a42 42 0 0 1 0 84z" fill="#1f8a4c"/>' +
      '<circle cx="50" cy="50" r="42" fill="none" stroke="url(#gd)" stroke-width="5"/>' +
      '<path d="M56 14 L36 54 H50 L42 88 L66 44 H52 Z" fill="#ffe14d" stroke="#6b4300" stroke-width="2" stroke-linejoin="round"/></svg>'
  };

  var ui = {
    play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M6 6l8.5 6L6 18zM16 6h2v12h-2z" fill="currentColor"/></svg>',
    prev: '<svg viewBox="0 0 24 24"><path d="M18 6l-8.5 6L18 18zM6 6h2v12H6z" fill="currentColor"/></svg>',
    soundOn: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
    soundOff: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    list: '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
  };

  var fruitURI = { peach: uri(peach), melons: uri(melons), bells: uri(bells) };
  var SIZES = { peach: [1, 1], melons: [1.5, 1], bells: [1.41, 1] };   // width:height
  var cupURI = uri(cup), crownURI = uri(crown), hatURI = uri(hat);

  function trophy(fruit) {
    var top = fruit === 'both'
      ? '<img class="fr crown" src="' + crownURI + '" alt="">'
      : '<img class="fr ' + fruit + '" src="' + fruitURI[fruit] + '" alt="">';
    return '<img class="cup" src="' + cupURI + '" alt="">' + top;
  }

  // A juror in a Santa hat holding the "trophies" up, one in each hand.
  function held(name, cx, bottom, h) {
    var sz = SIZES[name] || [1, 1], w = h * sz[0] / sz[1];
    return '<image href="' + fruitURI[name] + '" x="' + (cx - w / 2) + '" y="' + (bottom - h) + '" width="' + w + '" height="' + h + '"/>';
  }
  function figure(o) {
    var sw = o.sweater || '#c8102e', medal = o.medal || '#f5c542', skin = o.skin || '#f6cfaf';
    var left = o.left || 'bells', right = o.right || 'peach';
    return '<svg class="fig" ' + NS + ' viewBox="0 0 200 260" preserveAspectRatio="xMidYMax meet">' +
      '<g stroke-linecap="round"><path d="M70 160 L34 80" stroke="' + sw + '" stroke-width="22"/>' +
      '<path d="M130 160 L166 80" stroke="' + sw + '" stroke-width="22"/></g>' +
      '<circle cx="34" cy="78" r="12" fill="' + skin + '"/><circle cx="166" cy="78" r="12" fill="' + skin + '"/>' +
      held(left, 34, 76, left === 'peach' ? 62 : 54) + held(right, 166, 76, right === 'peach' ? 62 : 54) +
      '<path d="M54 162 Q100 140 146 162 L158 262 L42 262 Z" fill="' + sw + '"/>' +
      '<path d="M50 228 l12 -9 12 9 12 -9 12 9 12 -9 12 9 12 -9 12 9 12 -9" stroke="#fff" stroke-width="5" fill="none" opacity=".85"/>' +
      '<path d="M88 148 L100 192 L112 148" stroke="#b3122e" stroke-width="7" fill="none"/>' +
      '<circle cx="100" cy="198" r="14" fill="' + medal + '" stroke="#5a3a00" stroke-width="2.5"/>' +
      '<circle cx="100" cy="114" r="36" fill="' + skin + '"/>' +
      '<circle cx="87" cy="114" r="4.5" fill="#2b1a12"/><circle cx="113" cy="114" r="4.5" fill="#2b1a12"/>' +
      '<ellipse cx="78" cy="127" rx="7" ry="4" fill="#f08a8a" opacity=".55"/><ellipse cx="122" cy="127" rx="7" ry="4" fill="#f08a8a" opacity=".55"/>' +
      '<path d="M85 128 Q100 144 115 128" stroke="#7a2a1a" stroke-width="4" fill="#fff" stroke-linecap="round"/>' +
      '<path d="M66 94 C 70 56, 112 36, 152 58 L 138 94 Z" fill="#d7192f"/>' +
      '<circle cx="154" cy="58" r="11" fill="#fff"/>' +
      '<rect x="60" y="84" width="82" height="18" rx="9" fill="#fff"/>' +
      '</svg>';
  }

  return {
    uri: uri, fruitURI: fruitURI, cupURI: cupURI, crownURI: crownURI, hatURI: hatURI,
    lock: lock, icons: icons, ui: ui, trophy: trophy, figure: figure
  };
})();
