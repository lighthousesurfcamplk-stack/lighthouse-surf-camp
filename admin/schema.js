/* Light House Surf Camp: the shape of everything that can be edited
   ---------------------------------------------------------------------
   ONE description, TWO readers.

     /admin/            draws its editing screens from it, so every field
                        listed here has a form control and nothing on the
                        site is reachable only by editing code.
     tools/i18n-build   walks the same description to know which strings
                        are language (and need eight translations) and
                        which are plumbing (links, icons, colours).

   Adding a field: put it here, print it in tools/build/sections.js. The
   admin grows the input by itself.

   Field types
     text  one line        area  several lines      strings  list of lines
     link  page or URL     image {src, alt}         items    repeating group
     (an image may also hold position, mobilePosition, fit, zoom and
     mobileZoom: how it sits in its frame, read by tools/build/frame.js; frame:false = no crop)
     toggle · select · icon · number · product
   `fixed: true` marks text that is the same in every language. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LHSC_SCHEMA = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function f(type, k, label, extra) {
    var o = { type: type, k: k, label: label };
    for (var x in extra || {}) o[x] = extra[x];
    return o;
  }
  var text = f.bind(null, 'text'), area = f.bind(null, 'area'), link = f.bind(null, 'link'),
      image = f.bind(null, 'image'), strings = f.bind(null, 'strings'), items = f.bind(null, 'items'),
      toggle = f.bind(null, 'toggle'), select = f.bind(null, 'select'), icon = f.bind(null, 'icon'),
      number = f.bind(null, 'number'), product = f.bind(null, 'product'), file = f.bind(null, 'file');

  /* The frame each photo is cropped to, as width over height, on computers and
     on phones: the framing panel draws its samples in these shapes. `banner`
     has the menu across its top edge; `natural` is never cropped. */
  var BANNER = { shape: [1.9, 0.62], banner: true };
  function shaped(d, p) { return { shape: [d, p || d] }; }

  var THEMES = [['paper', 'Paper (lightest)'], ['sand', 'Sand'], ['deep', 'Deep ocean'], ['teal', 'Lagoon teal']];
  var ICONS = ['surf', 'board', 'wave', 'target', 'lifebuoy', 'sunrise', 'moon', 'star', 'leaf', 'sprout', 'grain',
    'palm', 'lotus', 'yoga', 'drop', 'steam', 'sound', 'cup', 'bowl', 'cutlery', 'bed', 'van', 'binoculars',
    'people', 'heart', 'camera', 'pin', 'lock', 'chat'];

  var theme = select('theme', 'Background', { options: THEMES });
  var anchor = text('anchor', 'Link name', { fixed: true, advanced: true, help: 'Lets a button jump here, for example #yoga. Leave alone unless you need it.' });
  var title = text('title', 'Heading', { help: 'Wrap words in <em>…</em> to give them the accent colour.' });
  var intro = area('intro', 'Introduction');
  var buttons = items('buttons', 'Buttons', { titleKey: 'label', fields: [
    text('label', 'Button text'),
    link('href', 'Goes to'),
    select('style', 'Look', { options: [['solid', 'Filled'], ['accent', 'Filled, accent'], ['outline', 'Outline']] })
  ] });
  var head = [title, intro];

  var SECTIONS = {
    hero: { label: 'Top banner', single: true, fields: [
      title, area('lead', 'Opening line'),
      area('leadMore', 'More text (hidden on phones)'),
      items('slides', 'Photos', { titleKey: 'alt', flat: true, help: 'One photo stays still; several fade from one to the next.', image: true, shape: BANNER.shape, banner: true }),
      buttons,
      strings('trust', 'Small reassurance lines'),
      items('stats', 'Figures', { titleKey: 'label', fields: [text('value', 'Figure', { fixed: true }), text('label', 'Label')] }),
      file('video', 'Phone video (MP4)', { only: 'index', help: 'Plays silently on phones, behind the heading.' }),
      image('poster', 'Phone video: first frame', { only: 'index', shape: [0, 0.5], banner: true, help: 'Its framing applies to the video as well.' }),
      file('videoDesktop', 'Desktop video (MP4, wide)', { only: 'index', help: 'Leave empty to keep the photo slideshow on computers.' })
    ] },
    marquee: { label: 'Moving line of words', fields: [text('text', 'Words', { help: 'Separate with a dot: Stay · Surf · Dine' })] },
    split: { label: 'Photo beside text', fields: [
      theme, image('image', 'Photo', shaped(0.8, 1)), toggle('flip', 'Photo on the other side'), toggle('wide', 'Landscape photo'),
      title, strings('paragraphs', 'Paragraphs', { long: true }), strings('list', 'Bullet points'), toggle('numbered', 'Number the points (for steps)'),
      buttons, anchor
    ] },
    cards: { label: 'Highlights with icons', fields: [theme].concat(head, [
      items('items', 'Highlights', { titleKey: 'title', fields: [
        icon('icon', 'Icon'), text('title', 'Title'), area('text', 'Text'), strings('list', 'Bullet points'),
        f('group', 'link', 'Link (optional)', { fields: [text('label', 'Link text'), link('href', 'Goes to')] })
      ] }), buttons, anchor]) },
    tiles: { label: 'Photo cards', fields: [theme].concat(head, [
      items('items', 'Cards', { titleKey: 'title', fields: [
        image('image', 'Photo', shaped(0.8)), text('tag', 'Badge'), text('title', 'Title'), area('text', 'Text')
      ] }), buttons, anchor]) },
    rooms: { label: 'Rooms', fields: [theme].concat(head, [
      toggle('detailed', 'Show every room from Rooms & prices', { help: 'On: the full room list, managed under Rooms. Off: the hand-picked cards below.' }),
      items('items', 'Hand-picked cards', { titleKey: 'title', when: '!detailed', fields: [
        image('image', 'Photo', shaped(4 / 3)), text('tag', 'Badge'), text('title', 'Title'), area('text', 'Text')
      ] }), buttons, anchor]) },
    packages: { label: 'Surf camp packages', note: 'Names, prices and inclusions come from Packages.', fields: [theme].concat(head, [
      toggle('detailed', 'Show each package’s description'), area('footnote', 'Note underneath'), anchor]) },
    prices: { label: 'Price list', fields: [theme].concat(head, [
      items('items', 'Prices', { titleKey: 'title', fields: [
        text('title', 'Title'),
        product('product', 'Take the price from', { help: 'Choose a lesson, rental or treatment to always show its current price.' }),
        text('price', 'Or type a price', { fixed: true, help: 'Anything you like: $30+, €25, On request. Leave empty to use the one above.' }),
        text('unit', 'Per'), text('note', 'Small line'), strings('list', 'What is included'),
        toggle('featured', 'Highlight this one'), text('badge', 'Highlight badge'),
        f('group', 'button', 'Button', { fields: [text('label', 'Button text'), link('href', 'Goes to')] })
      ] }), area('footnote', 'Note underneath'), anchor]) },
    photoband: { label: 'Strip of photos', fields: [
      items('items', 'Photos', { titleKey: 'caption', fields: [image('image', 'Photo', shaped(0.75)), text('caption', 'Caption')] })] },
    quotes: { label: 'Guest reviews', note: 'The reviews themselves are under Reviews.', fields: [theme].concat(head, [
      number('limit', 'How many to show', { help: '0 shows all of them. Featured reviews come first.' }), buttons, anchor]) },
    faq: { label: 'Questions and answers', fields: [theme].concat(head, [
      items('items', 'Questions', { titleKey: 'question', fields: [text('question', 'Question'), area('answer', 'Answer')] }), anchor]) },
    cta: { label: 'Closing banner', fields: [
      image('image', 'Background photo', shaped(2.4, 0.7)), title, area('text', 'Text'), buttons, text('fine', 'Small print')] },
    gallery: { label: 'Photo gallery', fields: [theme].concat(head, [
      items('photos', 'Photos', { titleKey: 'alt', flat: true, image: true, grid: true, natural: true }), anchor]) },
    instagram: { label: 'Instagram photos', fields: [theme].concat(head, [
      items('items', 'Posts', { titleKey: 'href', fields: [
        image('image', 'Photo', shaped(1)), link('href', 'Post link'), toggle('video', 'It is a reel')] }), buttons]) },
    scores: { label: 'Review scores', fields: [theme].concat(head, [
      items('items', 'Scores', { titleKey: 'label', fields: [
        text('value', 'Score', { fixed: true }), text('label', 'Where', { fixed: true }), text('note', 'Small line')] })]) },
    reviewForm: { label: 'Leave-a-review form', single: true, note: 'Field labels are under Forms & messages.', fields: [theme].concat(head, [anchor]) },
    booking: { label: 'Booking form', single: true, note: 'Wording is under Forms & messages; prices under Rooms and Packages.', fields: [] },
    inquiry: { label: 'Message form', single: true, note: 'Wording is under Forms & messages.', fields: [] },
    contact: { label: 'Contact details', single: true, note: 'Numbers and addresses are under Settings.', fields: [] },
    thankyou: { label: 'Thank-you message', single: true, note: 'Wording is under Forms & messages.', fields: [image('image', 'Background photo', BANNER)] }
  };

  /* What Google and link previews show. One set per page. */
  var SEO = [
    text('title', 'Title in Google', { max: 60 }),
    area('description', 'Description in Google', { max: 160 }),
    text('ogTitle', 'Title when shared'),
    area('ogDescription', 'Description when shared'),
    image('image', 'Picture when shared', { frame: false, help: 'Leave empty to use the one in Settings.' }),
    area('keywords', 'Keywords', { advanced: true }),
    text('crumb', 'Page name', { help: 'Shown in the small trail at the top of the page and in Google.' }),
    text('footerLine', 'Line in the footer')
  ];

  var ROOM = [
    text('name', 'Name'), number('price', 'Price', { money: true }), text('unit', 'Per'),
    text('priceLabel', 'Show this instead of the price', { help: 'For example: On request, or From $15. The booking form still uses the number above.' }),
    text('meta', 'Short line (booking form)'), text('tag', 'Badge'),
    area('description', 'Description'), strings('features', 'Features'),
    image('image', 'Photo', shaped(4 / 3)), toggle('active', 'Show on the website', { def: true })
  ];
  var ITEM = [
    text('name', 'Name'), number('price', 'Price', { money: true }), text('unit', 'Per'),
    text('meta', 'Short line'), image('image', 'Photo', shaped(1)), toggle('active', 'Show on the website', { def: true })
  ];
  var PACKAGE = [
    text('name', 'Name'), text('tagline', 'Length'), number('price', 'Price', { money: true }), text('unit', 'Per'),
    text('priceLabel', 'Show this instead of the price', { help: 'The booking form still uses the number above.' }),
    area('blurb', 'Description'), strings('includes', 'What is included'), image('image', 'Photo', shaped(1.5)),
    toggle('featured', 'Highlight this one'), text('badge', 'Highlight badge'), text('cta', 'Button text'),
    toggle('active', 'Show on the website', { def: true })
  ];
  var CATEGORY = [text('label', 'Name'), text('note', 'Small line'), text('unitWord', 'Counted in', { help: 'Nights, People, Sessions…' })];
  var REVIEW = [
    text('name', 'Guest', { fixed: true }), text('origin', 'From / stayed for'), number('stars', 'Stars', { min: 1, max: 5 }),
    area('text', 'Review'), toggle('featured', 'Show first')
  ];

  var SETTINGS = {
    brand: { label: 'Brand', fields: [
      text('name', 'Full name', { fixed: true }), text('wordmark', 'Name in the header', { fixed: true }), text('tagline', 'Line under the name', { fixed: true }),
      file('logo', 'Logo image', { image: true, help: 'Optional, and replaces the lighthouse logo in the header and footer. Both are dark, so use a light logo: a transparent SVG or PNG. Remove it to get the moving one back.' }),
      file('favicon', 'Browser tab icon', { image: true }),
      image('shareImage', 'Picture when a link is shared', { frame: false }),
      area('description', 'One-sentence description (Google)') ] },
    /* Read by tools/build/logo.js. A section of its own rather than a group
       inside Brand, so an upload always has somewhere to be saved. */
    emblem: { label: 'Moving logo', note: 'Your logo already moves in the header and footer. The rest is for showing it large in the home page banner, as it is or as a finished 3D file. The preview shows the painted logo in place of the file, which plays on the website.', fields: [
      toggle('animate', 'Let the logo move', { def: true, help: 'The turning light, sun, palm and waves, in the header, footer and banner. Visitors who ask their device for less motion always get a still logo.' }),
      toggle('enabled', 'Show a large moving logo in the home banner', { help: 'With no file below, this is the same moving logo as in the footer. It covers a little of the banner photo.' }),
      file('file', '3D logo file (WebM or MP4)', { video: 'webm mp4', max: 6, help: 'Short, silent and looping. WebM can have a see-through background; an MP4 is shown in a circle. Aim for under 2 MB.' }),
      file('fileApple', 'The same for iPhone and Safari (MOV or MP4)', { video: 'mov mp4', max: 6, help: 'Safari cannot show a see-through WebM. Export a second copy as “HEVC with alpha”. Without it, Safari shows the painted logo.' }),
      text('spline', 'Or a Spline link', { fixed: true, help: 'In Spline: Export, Public URL. It starts with https://my.spline.design/. Used only when there is no file above, and not on phones, where it would be slow.' }) ] },
    contact: { label: 'Contact', fields: [
      text('whatsapp', 'WhatsApp number', { fixed: true, help: 'Digits only, with country code: 94771066677' }), text('whatsappDisplay', 'WhatsApp, as shown', { fixed: true }),
      text('whatsappAlt', 'Second WhatsApp', { fixed: true }), text('whatsappAltDisplay', 'Second WhatsApp, as shown', { fixed: true }),
      text('email', 'Email', { fixed: true }), text('address', 'Address'), link('map', 'Map link'),
      text('instagram', 'Instagram name', { fixed: true }), link('facebook', 'Facebook link'), link('tiktok', 'TikTok link'), link('youtube', 'YouTube link'), link('tripadvisor', 'Tripadvisor link') ] },
    /* The rail has no addresses of its own: it reads Contact above, so a
       number or profile is only ever typed once. */
    sideRail: { label: 'Side buttons', note: 'Book, WhatsApp and social media, floating at the side of every page. They use the WhatsApp number and the social links from Contact above; a social link left empty is not shown.', fields: [
      toggle('enabled', 'Show the side buttons', { help: 'When this is off, phones get the bar with two buttons at the bottom instead.' }) ] },
    messages: { label: 'WhatsApp messages', note: 'Already typed for the guest when they tap a WhatsApp button. Always in English, so your team can read them.', fields: [
      text('availability', 'Availability question', { fixed: true }), text('booking', 'Booking question', { fixed: true }) ] },
    booking: { label: 'Booking', fields: [
      text('currency', 'Currency code', { fixed: true }), text('currencySymbol', 'Currency symbol', { fixed: true }),
      number('depositRate', 'Deposit', { percent: true, help: 'Also updates every mention of the deposit on the site.' }) ] },
    payhere: { label: 'Card payments', note: 'While this is off, the booking page sends requests to WhatsApp and takes no payment. Leave it off until PayHere is set up on the server. Never type the PayHere secret anywhere in this admin.', fields: [
      toggle('enabled', 'Take deposits by card') ] },
    rating: { label: 'Rating', note: 'Also shown as stars in Google. Only use figures you can prove.', fields: [
      text('value', 'Average', { fixed: true }), text('count', 'Number of reviews', { fixed: true }) ] }
  };

  var linkItem = [text('label', 'Text'), link('href', 'Goes to')];
  var NAVIGATION = [
    items('header', 'Menu', { titleKey: 'label', fields: linkItem }),
    f('group', 'headerButton', 'Menu button', { fields: linkItem }),
    text('footerBlurb', 'Footer text', { long: true }),
    items('footerColumns', 'Footer columns', { titleKey: 'title', fields: [text('title', 'Heading'), items('links', 'Links', { titleKey: 'label', fields: linkItem })] }),
    text('footerContactTitle', 'Contact heading'), text('copyright', 'Copyright line', { help: '{year} is always the current year.' }),
    f('group', 'mobilePrimary', 'Side button for booking (and phone bar: main button)', { fields: linkItem }),
    f('group', 'mobileSecondary', 'Phone bar: second button (only when the side buttons are off)', { fields: linkItem })
  ];

  var PAGES = [
    ['index', 'Home'], ['stay', 'Stay'], ['lessons', 'Surf'], ['rentals', 'Board rentals'], ['packages', 'Packages'],
    ['things-to-do', 'Explore'], ['wellness', 'Wellness'], ['gallery', 'Gallery'], ['reviews', 'Reviews'],
    ['about', 'About'], ['book', 'Book'], ['thank-you', 'Thank you']
  ];

  /* Visit every translatable string under a list of fields. */
  function walk(fields, obj, visit, path) {
    if (!obj) return; path = path || [];
    fields.forEach(function (fd) {
      var v = obj[fd.k]; if (v == null || v === '') return; var p = path.concat(fd.k);
      if (fd.type === 'text' || fd.type === 'area') { if (!fd.fixed) visit(v, p, fd); }
      else if (fd.type === 'strings') v.forEach(function (s, i) { if (s) visit(s, p.concat(i), fd); });
      else if (fd.type === 'image') { if (v.alt) visit(v.alt, p.concat('alt'), fd); }
      else if (fd.type === 'group') walk(fd.fields, v, visit, p);
      else if (fd.type === 'items') v.forEach(function (it, i) {
        if (fd.image) { if (it.alt) visit(it.alt, p.concat(i, 'alt'), fd); }
        else walk(fd.fields, it, visit, p.concat(i));
      });
    });
  }

  /* Visit every photo that sits in a frame, with a name for the place. */
  function photos(fields, obj, visit, name) {
    if (!obj) return;
    fields.forEach(function (fd) {
      var v = obj[fd.k]; if (!v || typeof v !== 'object') return;
      if (fd.type === 'image') { if (v.src && fd.frame !== false) visit(v, fd, name || ''); }
      else if (fd.type === 'group') photos(fd.fields, v, visit, name);
      else if (fd.type === 'items') v.forEach(function (it, i) {
        if (fd.image) { if (it.src) visit(it, fd, 'photo ' + (i + 1)); }
        else photos(fd.fields, it, visit, (fd.titleKey !== 'href' && it[fd.titleKey]) || 'number ' + (i + 1));
      });
    });
  }

  return { SECTIONS: SECTIONS, SEO: SEO, ROOM: ROOM, ITEM: ITEM, PACKAGE: PACKAGE, CATEGORY: CATEGORY, REVIEW: REVIEW,
    SETTINGS: SETTINGS, NAVIGATION: NAVIGATION, PAGES: PAGES, THEMES: THEMES, ICONS: ICONS, walk: walk, photos: photos };
});
