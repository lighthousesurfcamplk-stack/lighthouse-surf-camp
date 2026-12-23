# What is on the website, and where it is edited

A snapshot from the redesign (December 2026): 213 photo and film slots and
about 1,090 pieces of English text. All of them are edited in `/admin`; no
photo path is written into the page templates, the CSS or the scripts.

## What the old admin could not reach

| Was fixed in the HTML | Now edited in |
|---|---|
| Every heading, paragraph, button, badge and question on all 12 pages | the page's own screen |
| Order of sections, hiding a section, adding one | the page's own screen |
| Top menu, footer columns, copyright line, the two phone buttons | Menu & footer |
| Page titles, Google descriptions and sharing photos | each page, "Search and sharing" |
| Favicon, logo, camp name and address | Settings |
| WhatsApp messages already typed for the guest | Settings |
| Booking form, message form and review form labels | Forms & messages |
| All eight translations | Translations, or the language menu on any page |

The old admin already covered packages, rooms, lessons, treatments, reviews,
contact details and the photographs placed on the pages.

## Every page, section by section

"No description" marks a photo without alt text.

Every photo slot also accepts these optional framing fields. Leave them out and
the photo is centred and cropped to fill, as before.

| Field | Example | Meaning |
|---|---|---|
| `position` | `"50% 15%"` | The point that must stay in view |
| `mobilePosition` | `"72% 0%"` | The same, for screens up to 760px |
| `fit` | `"contain"` | Show the whole photo; `"cover"` is the default |
| `zoom` | `1.2` | 1 to 1.5, around the chosen point |
| `mobileZoom` | `1.35` | The same, for screens up to 760px |

`tools/build/frame.js` turns them into CSS variables for both the built pages
and the admin preview. Social sharing images have no framing.

### Home (`index.html`)

| Section | Text fields | Photos and films | Photo slots |
|---|---|---|---|
| Search and sharing (`seo`) | 6 | 1 | `img/drone-2.jpg` |
| Top banner (`hero`) | 16 | 5 | `img/dji0088.jpg`<br>`img/img1155.jpg`<br>`img/dji0086.jpg`<br>`video/lighthouse-mobile.mp4`<br>`video/lighthouse-mobile-poster.jpg` (no description) |
| Moving line of words (`marquee`) | 1 | 0 |  |
| Photo beside text (`split`) | 9 | 1 | `img/dji0064.jpg` |
| Surf camp packages (`packages`) | 3 | 0 |  |
| Rooms (`rooms`) | 15 | 3 | `img/cabana3-11.jpg`<br>`img/cabana2-3.jpg`<br>`img/dome-3.jpg` |
| Photo beside text (`split-2`) | 8 | 1 | `img/restaurant-14.jpg` |
| Photo beside text (`split-3`) | 7 | 1 | `img/imge0018.jpg` |
| Highlights with icons (`cards`) | 11 | 0 |  |
| Strip of photos (`photoband`) | 8 | 4 | `img/cabana2-3.jpg`<br>`img/drone-3.jpg`<br>`img/restaurant-12.jpg`<br>`img/others-1.jpg` |
| Photo beside text (`split-4`) | 7 | 1 | `img/ea001.jpg` |
| Guest reviews (`quotes`) | 2 | 0 |  |
| Questions and answers (`faq`) | 13 | 0 |  |
| Closing banner (`cta`) | 6 | 1 | `img/restaurant-16.jpg` |

### Stay (`stay.html`)

| Section | Text fields | Photos and films | Photo slots |
|---|---|---|---|
| Search and sharing (`seo`) | 6 | 1 | `img/cabana3-11.jpg` |
| Top banner (`hero`) | 4 | 1 | `img/cabana3-11.jpg` |
| Rooms (`rooms`) | 2 | 0 |  |
| Highlights with icons (`cards`) | 17 | 0 |  |
| Strip of photos (`photoband`) | 8 | 4 | `img/cabana3-10.jpg`<br>`img/cabana2-1.jpg`<br>`img/dome-4.jpg`<br>`img/cabana2-8.jpg` |
| Closing banner (`cta`) | 5 | 1 | `img/restaurant-16.jpg` |

### Surf (`lessons.html`)

| Section | Text fields | Photos and films | Photo slots |
|---|---|---|---|
| Search and sharing (`seo`) | 6 | 1 | `img/surf-1.jpg` |
| Top banner (`hero`) | 4 | 1 | `img/surf-1.jpg` |
| Highlights with icons (`cards`) | 16 | 0 |  |
| Price list (`prices`) | 28 | 0 |  |
| Photo beside text (`split`) | 7 | 1 | `img/surf-4.jpg` |
| Photo cards (`tiles`) | 38 | 9 | `img/spot-main.jpg`<br>`img/spot-baby.jpg`<br>`img/spot-whisky.jpg`<br>`img/spot-pottuvil.jpg`<br>`img/spot-lighthouse.jpg`<br>`img/spot-elephant.jpg`<br>`img/spot-peanut.jpg`<br>`img/spot-okanda.jpg`<br>`img/spot-panama.jpg` |
| Closing banner (`cta`) | 5 | 1 | `img/surf-2.jpg` |

### Board rentals (`rentals.html`)

| Section | Text fields | Photos and films | Photo slots |
|---|---|---|---|
| Search and sharing (`seo`) | 6 | 1 | `img/img1155.jpg` |
| Top banner (`hero`) | 4 | 1 | `img/img1155.jpg` |
| Photo cards (`tiles`) | 18 | 4 | `img/spot-baby.jpg`<br>`img/surf-1.jpg`<br>`img/surf-2.jpg`<br>`img/surf-3.jpg` |
| Price list (`prices`) | 27 | 0 |  |
| Closing banner (`cta`) | 5 | 1 | `img/restaurant-16.jpg` |

### Packages (`packages.html`)

| Section | Text fields | Photos and films | Photo slots |
|---|---|---|---|
| Search and sharing (`seo`) | 6 | 1 | `img/hkrp0048.jpg` |
| Top banner (`hero`) | 4 | 1 | `img/hkrp0048.jpg` |
| Surf camp packages (`packages`) | 2 | 0 |  |
| Highlights with icons (`cards`) | 17 | 0 |  |
| Photo beside text (`split`) | 8 | 1 | `img/cabana2-3.jpg` |
| Closing banner (`cta`) | 5 | 1 | `img/restaurant-16.jpg` |

### Explore (`things-to-do.html`)

| Section | Text fields | Photos and films | Photo slots |
|---|---|---|---|
| Search and sharing (`seo`) | 6 | 1 | `img/dji0086.jpg` |
| Top banner (`hero`) | 4 | 1 | `img/dji0086.jpg` |
| Photo beside text (`split`) | 4 | 1 | `img/ea001.jpg` |
| Photo cards (`tiles`) | 50 | 12 | `img/td-kumana.jpg`<br>`img/td-elephantsunset.jpg`<br>`img/td-lagoon.jpg`<br>`img/td-kudumbigala.jpg`<br>`img/td-lahugala.jpg`<br>`img/td-muhudu.jpg`<br>`img/td-yoga.jpg`<br>`img/td-fishing.jpg`<br>`img/td-shopping.jpg`<br>`img/td-nightlife.jpg`<br>`img/td-culinary.jpg`<br>`img/td-sunrise.jpg` |
| Photo beside text (`split-2`) | 4 | 1 | `img/others-1.jpg` |
| Closing banner (`cta`) | 5 | 1 | `img/restaurant-16.jpg` |

### Wellness (`wellness.html`)

| Section | Text fields | Photos and films | Photo slots |
|---|---|---|---|
| Search and sharing (`seo`) | 6 | 1 | `img/others-1.jpg` |
| Top banner (`hero`) | 4 | 1 | `img/others-1.jpg` |
| Highlights with icons (`cards`) | 11 | 0 |  |
| Photo beside text (`split`) | 8 | 1 | `img/a10.jpg` |
| Highlights with icons (`cards-2`) | 14 | 0 |  |
| Photo beside text (`split-2`) | 8 | 1 | `img/a12.jpg` |
| Photo beside text (`split-3`) | 9 | 1 | `img/a15.jpg` |
| Price list (`prices`) | 27 | 0 |  |
| Closing banner (`cta`) | 5 | 1 | `img/restaurant-14.jpg` |

### Gallery (`gallery.html`)

| Section | Text fields | Photos and films | Photo slots |
|---|---|---|---|
| Search and sharing (`seo`) | 5 | 1 | `img/cyaee0257.jpg` |
| Top banner (`hero`) | 3 | 1 | `img/cyaee0257.jpg` |
| Photo gallery (`gallery`) | 97 | 97 | `img/restaurant-3.jpg`<br>`img/cabana3-11.jpg`<br>`img/cabana2-3.jpg`<br>`img/restaurant-14.jpg`<br>`img/drone-3.jpg`<br>`img/cabana3-4.jpg`<br>`img/restaurant-12.jpg`<br>`img/dome-3.jpg`<br>`img/drone-5.jpg`<br>`img/cabana2-1.jpg`<br>`img/restaurant-7.jpg`<br>`img/cabana1-6.jpg`<br>`img/others-1.jpg`<br>`img/cabana3-10.jpg`<br>`img/restaurant-11.jpg`<br>`img/cabana2-8.jpg`<br>`img/drone-4.jpg`<br>`img/dome-4.jpg`<br>`img/garden-1.jpg`<br>`img/others-3.jpg`<br>`img/restaurant-4.jpg`<br>`img/restaurant-10.jpg`<br>`img/restaurant-6.jpg`<br>`img/restaurant-8.jpg`<br>`img/cabana3-6.jpg`<br>`img/cabana3-7.jpg`<br>`img/cabana1-8.jpg`<br>`img/cabana3-12.jpg`<br>`img/dome-2.jpg`<br>`img/drone-1.jpg`<br>`img/drone-7.jpg`<br>`img/others-4.jpg`<br>`img/surf-3.jpg`<br>`img/surf-2.jpg`<br>`img/surf-4.jpg`<br>`img/surf-1.jpg`<br>`img/surf-point.jpg`<br>`img/restaurant-16.jpg`<br>`img/buffalo-3.jpg`<br>`img/beach-arch.jpg`<br>`img/sunset-doorway.jpg`<br>`img/cabana5-1.jpg`<br>`img/surf-lesson.jpg`<br>`img/buffalo-4.jpg`<br>`img/beach-path.jpg`<br>`img/restaurant-17.jpg`<br>`img/buffalo-5.jpg`<br>`img/cabana5-3.jpg`<br>`img/beach-gate.jpg`<br>`img/cabana5-2.jpg`<br>`img/buffalo-2.jpg`<br>`img/elephant-sculpture.jpg`<br>`img/sign-lighthouse.jpg`<br>`img/drone-9.jpg`<br>`img/beach-path-2.jpg`<br>`img/surf-aerial-1.jpg`<br>`img/team-1.jpg`<br>`img/lodge-1.jpg`<br>`img/surf-lesson-2.jpg`<br>`img/hut-1.jpg`<br>`img/drone-8.jpg`<br>`img/hut-clay-1.jpg`<br>`img/hut-2.jpg`<br>`img/surf-5.jpg`<br>`img/lodge-2.jpg`<br>`img/hut-3.jpg`<br>`img/drone-10.jpg`<br>`img/hut-clay-3.jpg`<br>`img/surf-7.jpg`<br>`img/hut-5.jpg`<br>`img/hut-8.jpg`<br>`img/surf-aerial-3.jpg`<br>`img/hut-9.jpg`<br>`img/drone-11.jpg`<br>`img/hut-10.jpg`<br>`img/hut-11.jpg`<br>`img/surf-8.jpg`<br>`img/hut-12.jpg`<br>`img/drone-13.jpg`<br>`img/hut-14.jpg`<br>`img/surf-lesson-3.jpg`<br>`img/hut-16.jpg`<br>`img/hut-18.jpg`<br>`img/surf-aerial-4.jpg`<br>`img/kitchen-1.jpg`<br>`img/drone-14.jpg`<br>`img/kitchen-2.jpg`<br>`img/pavilion-1.jpg`<br>`img/surf-10.jpg`<br>`img/team-2.jpg`<br>`img/drone-15.jpg`<br>`img/team-4.jpg`<br>`img/surf-lesson-4.jpg`<br>`img/sign-buffalo-rock.jpg`<br>`img/elephant-wild-1.jpg`<br>`img/surf-lesson-5.jpg`<br>`img/drone-16.jpg` |
| Instagram photos (`instagram`) | 9 | 6 | `img/surf-2.jpg`<br>`img/surf-3.jpg`<br>`img/dji0088.jpg`<br>`img/restaurant-14.jpg`<br>`img/dji0086.jpg`<br>`img/others-1.jpg` |
| Moving line of words (`marquee`) | 1 | 0 |  |
| Closing banner (`cta`) | 5 | 1 | `img/restaurant-14.jpg` |

### Reviews (`reviews.html`)

| Section | Text fields | Photos and films | Photo slots |
|---|---|---|---|
| Search and sharing (`seo`) | 5 | 1 | `img/photo22.jpg` |
| Top banner (`hero`) | 5 | 1 | `img/photo22.jpg` |
| Guest reviews (`quotes`) | 0 | 0 |  |
| Review scores (`scores`) | 11 | 0 |  |
| Leave-a-review form (`reviewForm`) | 2 | 0 |  |
| Closing banner (`cta`) | 5 | 1 | `img/restaurant-16.jpg` |

### About (`about.html`)

| Section | Text fields | Photos and films | Photo slots |
|---|---|---|---|
| Search and sharing (`seo`) | 5 | 1 | `img/drone-2.jpg` |
| Top banner (`hero`) | 3 | 1 | `img/drone-2.jpg` |
| Photo beside text (`split`) | 4 | 1 | `img/cabana2-8.jpg` |
| Highlights with icons (`cards`) | 13 | 0 |  |
| Photo beside text (`split-2`) | 8 | 1 | `img/others-3.jpg` |
| Closing banner (`cta`) | 5 | 1 | `img/restaurant-16.jpg` |

### Book (`book.html`)

| Section | Text fields | Photos and films | Photo slots |
|---|---|---|---|
| Search and sharing (`seo`) | 4 | 1 | `img/cabana3-11.jpg` (no description) |
| Top banner (`hero`) | 6 | 1 | `img/cabana3-11.jpg` |
| Booking form (`booking`) | 0 | 0 |  |
| Message form (`inquiry`) | 0 | 0 |  |
| Contact details (`contact`) | 0 | 0 |  |

### Thank you (`thank-you.html`)

| Section | Text fields | Photos and films | Photo slots |
|---|---|---|---|
| Search and sharing (`seo`) | 4 | 1 | `img/restaurant-12.jpg` |
| Thank-you message (`thankyou`) | 1 | 1 | `img/restaurant-12.jpg` |

### Shared by every page

| File | Text fields | Photos | Photo slots |
|---|---|---|---|
| `content/settings.json` | 20 | 2 | `img/favicon.svg`<br>`img/drone-2.jpg` |
| `content/navigation.json` | 27 | 0 |  |
| `content/packages.json` | 35 | 3 | `img/hkrp0048.jpg`<br>`img/cabana2-3.jpg`<br>`img/drone-3.jpg` |
| `content/experiences.json` | 98 | 18 | `img/imge0018.jpg`<br>`img/img0094.jpg`<br>`img/imge0015.jpg`<br>`img/img0091.jpg`<br>`img/photo8.jpg`<br>`img/buffalo-1.jpg`<br>`img/dome-3.jpg`<br>`img/surf-1.jpg`<br>`img/surf-4.jpg`<br>`img/surf-2.jpg`<br>`img/surf-3.jpg`<br>`img/photo22.jpg`<br>`img/a10.jpg`<br>`img/a12.jpg`<br>`img/a15.jpg`<br>`img/td-yoga.jpg`<br>`img/others-1.jpg`<br>`img/others-2.jpg` |
| `content/reviews.json` | 27 | 0 |  |
| `content/ui.json` | 158 | 0 |  |
