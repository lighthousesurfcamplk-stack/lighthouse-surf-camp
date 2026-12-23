/* One drawn icon set, one stroke weight, shared by the site build and the
   admin's icon picker. Emoji were dropped because every phone draws them
   differently, and none of them in the brand's colours. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LHSC_ICONS = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  var P = {
    surf: '<path d="M2 18c3 0 3-2 6-2s3 2 6 2 3-2 6-2"/><path d="M5 13 19 5c-1 5-5 8-9 8z"/><path d="M12 9l1 3"/>',
    board: '<path d="M12 2c4 4 5 9 5 12 0 4-2 7-5 8-3-1-5-4-5-8 0-3 1-8 5-12z"/><path d="M12 2v20"/>',
    wave: '<path d="M2 17c4 0 5-10 12-10 4 0 6 3 6 5-2-2-6-2-6 1 0 2 3 4 8 4"/><path d="M2 21h20"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12h.01"/>',
    lifebuoy: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="m5.6 5.6 3.6 3.6m5.6 5.6 3.6 3.6m0-12.8-3.6 3.6m-5.6 5.6-3.6 3.6"/>',
    sunrise: '<path d="M2 19h20M5 15a7 7 0 0 1 14 0M12 3v2M3.5 8 5 9.200M20.500 8 19 9.200"/>',
    moon: '<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z"/>',
    star: '<path d="m12 3 2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z"/>',
    leaf: '<path d="M4 20C4 10 10 4 20 4c0 10-5 15-12 15"/><path d="M4 20c3-5 6-8 10-10"/>',
    sprout: '<path d="M12 21v-9"/><path d="M12 13C12 8 8 6 4 6c0 5 3 7 8 7zM12 11c0-4 3-7 8-7 0 5-3 7-8 7z"/>',
    grain: '<path d="M12 21V5"/><path d="M12 9c-3 0-4-2-4-4 3 0 4 2 4 4zm0 0c3 0 4-2 4-4-3 0-4 2-4 4zm0 6c-3 0-4-2-4-4 3 0 4 2 4 4zm0 0c3 0 4-2 4-4-3 0-4 2-4 4z"/>',
    palm: '<path d="M12 9c1 4 1 8-1 12"/><path d="M12 9c-3-3-7-2-9 1 3-1 6-1 9-1zm0 0c0-4 4-6 8-4-3 1-5 2-8 4zm0 0c3-1 7 1 8 5-3-3-5-4-8-5zm0 0C11 5 8 3 5 4c3 1 5 3 7 5z"/><path d="M7 21h9"/>',
    lotus: '<path d="M12 5c3 3 3 9 0 13-3-4-3-10 0-13z"/><path d="M12 18c-5 0-8-3-9-7 4 0 6 1 7 3m2 4c5 0 8-3 9-7-4 0-6 1-7 3"/>',
    yoga: '<circle cx="12" cy="5" r="2"/><path d="M12 9v6M5 14l7-4 7 4M4 20c4 0 6-2 8-5 2 3 4 5 8 5"/>',
    drop: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/><path d="M9 15a3 3 0 0 0 3 3"/>',
    steam: '<path d="M4 15h16c0 3-3 5-8 5s-8-2-8-5z"/><path d="M8 11c-1.500-2 1.500-3 0-6m4 6c-1.500-2 1.500-3 0-6m4 6c-1.500-2 1.500-3 0-6"/>',
    sound: '<path d="M5 11h14c0 5-3 8-7 8s-7-3-7-8z"/><path d="M9 21h6M8 7c2-2 6-2 8 0M10 3.500c1-.5 3-.5 4 0"/>',
    cup: '<path d="M5 9h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z"/><path d="M17 10h1.500a2.500 2.500 0 0 1 0 5H17M9 3v3m4-3v3"/>',
    bowl: '<path d="M3 12h18c0 5-4 8-9 8s-9-3-9-8z"/><path d="M7 12c0-4 3-6 6-6 2 0 4 2 4 6M14 6l5-3"/>',
    cutlery: '<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7h-3c0-6 1-10 3-11z"/>',
    bed: '<path d="M3 19V6m0 10h18v3m0-3v-2a4 4 0 0 0-4-4H3"/><circle cx="7" cy="12.500" r="0"/>',
    van: '<path d="M2 16V7h12l4 5h4v4h-2m-4 0H9m-4 0H2"/><circle cx="7" cy="17" r="2"/><circle cx="18" cy="17" r="2"/><path d="M9 7v5h9"/>',
    binoculars: '<circle cx="6.500" cy="16" r="3.500"/><circle cx="17.500" cy="16" r="3.500"/><path d="M10 15h4M3.500 14 6 6h3l1 9m10.500-1L18 6h-3l-1 9"/>',
    people: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-4 2.500-6 6-6s6 2 6 6M15 5.500a3 3 0 0 1 0 5M17 14.500c2.500.7 4 2.500 4 5.500"/>',
    heart: '<path d="M12 20C5 15 3 12 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500C21 12 19 15 12 20z"/>',
    camera: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.500"/>',
    pin: '<path d="M12 21c5-6 7-9 7-12a7 7 0 0 0-14 0c0 3 2 6 7 12z"/><circle cx="12" cy="9" r="2.500"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="1.500"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    chat: '<path d="M4 20l1.500-4.500A8 8 0 1 1 9 19z"/><path d="M9 10h6m-6 3h4"/>',
    /* interface only, not offered in the picker */
    mail: '<path d="M3 6h18v13H3z"/><path d="m3 7 9 7 9-7"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18-3-3-3-15 0-18z"/>',
    check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="m9 5 7 7-7 7"/>', down: '<path d="m6 9 6 6 6-6"/>',
    play: '<path d="M8 5l11 7-11 7z"/>', pause: '<path d="M8 5v14M16 5v14"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', up: '<path d="m6 15 6-6 6 6"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5"/>', grip: '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/>',
    eye: '<path d="M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M4 4l16 16M9 5.500A10 10 0 0 1 12 5c4 0 7 2 10 7a18 18 0 0 1-3 3.700M6 7.500C4.500 8.600 3.200 10 2 12c3 5 6 7 10 7 1.500 0 2.800-.3 4-.8"/>',
    upload: '<path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4"/>', external: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',
    search: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 5 5"/>', home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
    page: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6m-6 4h6"/>', tag: '<path d="M4 4h8l8 8-8 8-8-8z"/><path d="M8.500 8.500h.01"/>',
    gear: '<path d="M4 7h9m4 0h3M4 17h3m4 0h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
    screen: '<path d="M3 5h18v11H3zM9 20h6m-3-4v4"/>',
    /* side rail: channel marks redrawn in the same line weight */
    calendar: '<rect x="4" y="5.500" width="16" height="14.500" rx="2"/><path d="M4 10h16M8.500 3v4m7-4v4M9 14.800l2.200 2.200 4-4"/>',
    share: '<circle cx="6" cy="12" r="2.500"/><circle cx="17.500" cy="5.500" r="2.500"/><circle cx="17.500" cy="18.500" r="2.500"/><path d="m8.200 10.800 7.100-4.100M8.200 13.200l7.100 4.100"/>',
    whatsapp: '<path d="M3.500 20.500l1.300-4.600A8.700 8.700 0 1 1 8.200 19.200z"/><path d="M9.300 7.900c-1 .5-1.400 1.500-1 2.700.8 2.300 2.700 4.200 5 5 1.200.4 2.200 0 2.700-1l-2.200-1.500-1.100.9c-1.100-.5-1.900-1.300-2.400-2.400l.9-1.100z"/>',
    instagram: '<rect x="4" y="4" width="16" height="16" rx="4.500"/><circle cx="12" cy="12" r="3.700"/><path d="M16.500 7.500h.01"/>',
    facebook: '<path d="M10.500 21v-8H8v-3.300h2.500V7.500C10.500 5 12 3.500 14.300 3.500H16.500v3.200h-1.600c-.9 0-1.200.4-1.200 1.200v1.800h2.700l-.4 3.300h-2.300v8z"/>',
    tiktok: '<path d="M13 3.500h2.800c.3 2.300 1.700 3.700 4 3.900v2.900c-1.500 0-2.800-.4-4-1.200v5.600a5.400 5.400 0 1 1-5.400-5.400l.8.1v3a2.500 2.500 0 1 0 1.800 2.300z"/>',
    youtube: '<rect x="2.500" y="6" width="19" height="12.500" rx="3.500"/><path d="M10.300 9.500v5.500l4.700-2.750z"/>',
    tripadvisor: '<circle cx="7.300" cy="13" r="4"/><circle cx="16.700" cy="13" r="4"/><path d="M7.300 13h.01M16.700 13h.01M3 8.500h3.500c3.300-2 7.700-2 11 0H21M10.700 15.200 12 17l1.300-1.800"/>'
  };
  return function (name, cls) {
    return '<svg class="i' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (P[name] || P.star) + '</svg>';
  };
});
