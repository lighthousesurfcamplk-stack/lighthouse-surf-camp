'use strict';
/* SEO: everything Google reads as data rather than prose. Built from the
   same content as the page, so a price or a question changed in the admin
   can never disagree with the search result. */
module.exports = function (c) {
  const { data, page, pages, url, site, plain, abs } = c;
  const S = data.settings, k = S.contact, cur = S.booking.currency;
  const biz = site + '/#business', out = [];
  const secs = pages[page].sections.filter(s => !s.hidden);
  const org = { '@id': biz };
  const offer = (n, p, d) => ({ '@type': 'Offer', name: n, description: d || undefined, price: String(p), priceCurrency: cur, url: c.urlOf('book') });

  if (page === 'index') {
    out.push({ '@type': 'Resort', '@id': biz, name: S.brand.name, url: site + '/', description: plain(S.brand.description), image: abs(S.brand.shareImage.src),
      telephone: '+' + k.whatsapp, email: k.email, priceRange: '$$', hasMap: k.map || undefined,
      address: { '@type': 'PostalAddress', addressLocality: 'Arugam Bay', addressRegion: 'Eastern Province', addressCountry: 'LK' },
      aggregateRating: S.rating.value && S.rating.count ? { '@type': 'AggregateRating', ratingValue: S.rating.value, reviewCount: String(S.rating.count) } : undefined,
      contactPoint: [k.whatsapp, k.whatsappAlt].filter(Boolean).map((n, i) => ({ '@type': 'ContactPoint', telephone: '+' + n, contactType: i ? 'customer service' : 'reservations' })),
      sameAs: [k.instagram && 'https://instagram.com/' + k.instagram, k.facebook, k.tripadvisor, k.youtube, k.tiktok].filter(Boolean) });
  } else if (page !== 'thank-you') {
    out.push({ '@type': 'BreadcrumbList', itemListElement: [['index', plain(c.ui.general.home)], [page, plain(pages[page].seo.crumb)]].map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x[1], item: c.urlOf(x[0]) })) });
  }

  const listOf = items => ({ '@type': 'ItemList', itemListElement: items.map((x, i) => ({ '@type': 'ListItem', position: i + 1, item: x })) });
  const faqs = secs.filter(s => s.type === 'faq').flatMap(s => s.items);
  if (faqs.length) out.push({ '@type': 'FAQPage', mainEntity: faqs.map(f => ({ '@type': 'Question', name: plain(f.question), acceptedAnswer: { '@type': 'Answer', text: plain(f.answer) } })) });

  if (page === 'stay') out.push(listOf(data.experiences.items.filter(i => i.category === 'stay' && i.active !== false).map(r => ({ '@type': ['HotelRoom', 'Product'], name: plain(r.name), description: plain(r.description || r.meta), image: abs(r.image.src), offers: offer(undefined, r.price) }))));
  if (page === 'packages') out.push(listOf(data.packages.items.filter(i => i.active !== false).map(p => ({ '@type': 'Product', name: plain(p.name), description: plain(p.blurb), image: abs(p.image.src), brand: { '@type': 'Brand', name: S.brand.name }, offers: offer(undefined, p.price) }))));
  if (page === 'things-to-do') { const t = secs.filter(s => s.type === 'tiles').flatMap(s => s.items); if (t.length) out.push(listOf(t.map(x => ({ '@type': 'TouristAttraction', name: plain(x.title), description: plain(x.text), image: abs(x.image.src) })))); }
  if (/^(lessons|rentals|wellness)$/.test(page)) {
    const rows = secs.filter(s => s.type === 'prices').flatMap(s => s.items).map(i => { const it = data.byId[i.product]; const n = i.price ? parseFloat(String(i.price).replace(/[^\d.]/g, '')) : it && it.price; return n ? offer(plain(i.title), n, plain(i.note)) : null; }).filter(Boolean);
    out.push({ '@type': 'Service', name: plain(pages[page].seo.ogTitle || pages[page].seo.title), description: plain(pages[page].seo.description), provider: org, areaServed: 'Arugam Bay, Sri Lanka', hasOfferCatalog: rows.length ? { '@type': 'OfferCatalog', name: plain(pages[page].seo.crumb), itemListElement: rows } : undefined });
  }
  if (page === 'gallery') { const g = secs.find(s => s.type === 'gallery'); if (g) out.push({ '@type': 'ImageGallery', name: plain(pages[page].seo.ogTitle || pages[page].seo.title), url, image: g.photos.slice(0, 24).map(p => ({ '@type': 'ImageObject', contentUrl: abs(p.src), caption: plain(p.alt) })) }); }
  out.forEach(o => { if (/Page|Gallery|Resort|Service/.test(o['@type'])) o.inLanguage = o['@type'] === 'FAQPage' || o['@type'] === 'ImageGallery' ? c.lang.code : undefined; });
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': out }).replace(/</g, '\\u003c');
};
