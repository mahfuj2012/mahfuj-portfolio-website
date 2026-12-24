/* Default content — the single source of truth.
   In production the Admin Panel saves an updated copy of this object to
   Vercel Blob; the boot script loads it and re-renders. Edit here only for
   the factory defaults / Settings reset. */
(function (root) {
  "use strict";
  var CONTENT = {
    version: 3,
    settings: {
      brandName: "Mahfuj Ahmed",
      logoInitials: "MA",
      logoImage: "",
      favicon: "",
      siteTitle: "Mahfuj Ahmed — Graphic Designer | AI Product Visuals & Social Media Advertising",
      metaDescription: "AI product photography, product videos, e-commerce visuals and social media advertising by Mahfuj Ahmed, graphic designer based in Dhaka, Bangladesh, working worldwide.",
      footerSummary: "AI-driven product visuals and social media advertising for brands and online sellers worldwide.",
      portrait: "assets/img/portrait.jpg",
      /* Admin > Visibility (Hide/Show): false = hidden from public, still editable in Admin */
      visibility: {
        hero: true, stats: true, homeServices: true, featuredWork: true, homeAbout: true,
        toolkit: true, marquee: true, homeTestimonials: true,
        servicesSteps: true, servicesList: true, liveWebsites: true,
        workGrid: true, testimonialsList: true, publicReviews: true, cta: true,
        groups: { "CREATE": true, "PROMOTE": true, "BRAND & BUILD": true }
      }
    },
    theme: { bg: "#F8F7FF", accent1: "#7C3AED", accent2: "#06B6D4", text: "#141126" },
    contact: {
      name: "Mahfuj Ahmed",
      profession: "Graphic Designer — AI Product Visuals & Social Media Advertising",
      email: "mahfuj2012ahmed@gmail.com",
      phone: "+880 1628 267511",
      whatsapp: "8801628267511",
      whatsappGreeting: "Hi Mahfuj, I saw your portfolio and I need product visuals.",
      locationLine: "Based in Dhaka, Bangladesh — working with clients worldwide",
      availability: "Available for freelance projects",
      socials: {
        facebook: "https://www.facebook.com/mahfujvisuals",
        instagram: "https://instagram.com/mahfuj_mahin",
        threads: "https://www.threads.net/@mahfuj_mahin",
        behance: "https://behance.net/mdmahfuj9",
        adobeStock: "https://stock.adobe.com/contributor/212151010/Mahfuj",
        linkedin: "https://www.linkedin.com/in/mahfuj-ahmed-665749223/",
        github: "https://github.com/mahfuj2012"
      },
      pageHeading1: "Let's make your product",
      pageHeading2: "impossible to ignore",
      pageIntro: "Tell me about your product and where you sell it — Amazon, Shopify, Instagram, your own store. Send one clear product photo if you have it, and I will reply with the best service for your goal and a clear quote. No obligation, and your details stay private.",
      formHeading: "Start a Project",
      formSub: "Fill this in and I will get back to you by email or WhatsApp.",
      privacyLine: "Your details and product photo stay private and are used only to reply to this enquiry."
    },
    home: {
      tagline: "Scroll-stopping visuals, designed to sell.",
      taglineAccent: "designed to sell",
      specialities: ["AI Product Photography", "AI Product Videos", "E-commerce Product Visuals", "AI Fashion Photography", "Logo & Brand Identity", "AI-Driven Websites"],
      intro: "I help brands and online sellers turn ordinary product photos into premium, scroll-stopping visuals. Using AI image generation guided by real design craft — typography, composition and colour — I create product advertising, promotional video ads, model shoots, social media creatives, brand visuals and full websites that make people stop, look and buy.",
      floatCard1Value: "11", floatCard1Label: "Core Services",
      floatCard2Value: "AI + Design", floatCard2Label: "Product Visuals & Social Ads",
      statsOn: true,
      stats: [
        { value: "7", label: "Design Categories" },
        { value: "117+", label: "Creative Concepts Studied" },
        { value: "11", label: "Core Services" },
        { value: "100%", label: "Custom-Made Visuals" }
      ],
      servicesEyebrow: "What I Do",
      servicesHeading: "Services built to sell your product",
      servicesHeadingAccent: "sell your product",
      servicesIntro: "From a single product photo to a full campaign — photo, video, social, brand and web, designed as one family.",
      featuredEyebrow: "Selected Work",
      featuredHeading: "Featured work",
      featuredHeadingAccent: "work",
      aboutBadgeValue: "11", aboutBadgeLabel: "Core Services",
      aboutHeading: "Design craft meets AI speed",
      aboutHeadingAccent: "AI speed",
      aboutPara1: "I'm Mahfuj Ahmed, a graphic designer from Dhaka, Bangladesh, working at the meeting point of classic design and AI image generation. My background in graphic design and e-commerce taught me what actually makes a product visual sell — clear hierarchy, honest colour, and typography people can read at a glance.",
      aboutPara2: "Today I build complete visual sets for brands and sellers: product advertising, promotional video ads, AI model and fashion shoots, social media creatives, logos, interfaces and full websites — each design delivered with its Before/After so you can see exactly what changed.",
      aboutBullets: ["Your product stays true to the original", "Before/After comparison with every design", "One photo is enough to start", "Direct communication, honest quotes"],
      toolsHeading: "Tools & Expertise",
      tools: ["AI Image Generation", "Prompt Engineering", "Adobe Photoshop", "Adobe Illustrator", "Figma", "Canva"],
      marquee: ["AI Product Photography", "AI Product Visualization", "E-commerce Visuals", "AI Fashion Photography", "Product Editing & Compositing", "AI Video Ads", "UGC-Style Ads", "Promo Videos", "Reels & Shorts", "Ad Creatives", "AI Model Shoots", "Fashion Visuals", "Social Media Design", "Carousels", "Logo & Brand Identity", "Packaging Mockups", "Image Retouching", "UI/UX Design", "Landing Pages", "Full-Stack Websites", "Admin Panels", "E-commerce Stores"],
      testimonialsOn: true,
      ctaHeading: "Have a product that deserves better visuals?",
      ctaHeadingAccent: "better visuals?",
      ctaText: "Send me your product photo and tell me where you sell — I will reply with the best service and a clear quote."
    },
    about: {
      heading1: "A designer who thinks",
      heading2: "like a seller",
      intro: "I'm Mahfuj Ahmed, a graphic designer from Dhaka, Bangladesh. I create AI-driven product visuals and social media advertising for brands and online sellers — turning ordinary product photos into premium posters, videos and campaigns that make people stop, look and buy.",
      openingLine: "I don't just make products look pretty — I make them look worth buying.",
      paragraphs: [
        "My background is in graphic design and e-commerce, and that combination shapes everything I make. I have seen from the seller's side how a good product gets ignored because its photo looks ordinary — and how the same product starts selling when the visual finally does it justice. That gap is where I work.",
        "Today I use AI image and video generation guided by real design craft — typography, composition, colour and light. The AI gives speed and possibilities a traditional shoot cannot; the design judgement decides what actually looks premium and what will make a customer trust the product. One clear photo from you is enough to start: from it I build advertising posters, product videos, e-commerce listing sets, fashion visuals and full promotional campaigns.",
        "One rule I never break: your product stays true to the original. I change the scene, the light and the story around it — never the product itself into something it is not. That is why every design is delivered with a Before/After comparison, so you can see exactly what changed and approve it with confidence.",
        "I work with brands and online sellers wherever they are, communicate directly and honestly about what is possible, and treat every product — a skincare jar, a fashion item, a food brand — as if it were my own listing competing for attention. If your product deserves better visuals, send me its photo and let's make it impossible to ignore."
      ],
      locationShort: "Dhaka, Bangladesh · Working worldwide",
      ctaHeading: "Have a product that deserves better visuals?",
      ctaHeadingAccent: "better visuals?",
      ctaText: "Send me your product photo and tell me where you sell — I will reply with the best service and a clear quote."
    },
    services: [
      { slug: "ai-product-photography", name: "AI Product Photography", group: "CREATE", filter: "photo", icon: "camera", flagship: true, visual: "beforeafter",
        description: "Premium product advertising posters made from one plain product photo — the product stays true to the original.",
        included: ["Hero advertising posters", "Studio-style & lifestyle scenes", "Seasonal & sale campaign visuals", "Before/After comparison with every design", "Print- and social-ready exports"],
        chips: ["Ad Posters", "Hero Images", "Campaign Visuals"], footerNote: "Before/After included · Pricing on request" },
      { slug: "ai-product-videos", name: "AI Product Videos & Video Ads", group: "CREATE", filter: "video", icon: "video", flagship: true, visual: "video",
        description: "Short product videos made to stop the scroll and sell, in every social size.",
        included: ["Product demo videos", "Before/after reveal videos", "UGC-style & unboxing-style ads", "Reels / TikTok / Shorts / Meta sizes (9:16, 1:1, 16:9)", "Caption-safe framing"],
        chips: ["Demo Videos", "UGC Ads", "Reels & Shorts"], footerNote: "Before/After included · Pricing on request" },
      { slug: "ai-product-visualization", name: "AI Product Visualization", group: "CREATE", filter: "photo", icon: "cube", flagship: false, visual: "",
        description: "Your product placed in a scene that does not exist yet — concept environments and packaging shown in real-life settings before any shoot.",
        included: ["Concept & lifestyle scene renders", "Packaging in-environment mockups", "Colour / variant previews", "Seasonal mood scenes", "High-resolution exports"],
        chips: ["Scene Renders", "Mockups", "Variant Previews"], footerNote: "Pricing on request" },
      { slug: "ecommerce-product-visuals", name: "E-commerce Product Visuals", group: "CREATE", filter: "ecommerce", icon: "cart", flagship: false, visual: "",
        description: "Complete listing image sets, ready to upload and built to convert.",
        included: ["Amazon / Shopify / Daraz listing sets", "White-background main images", "Infographic & feature images", "Size & comparison graphics", "Consistent set styling across the catalogue"],
        chips: ["Listing Sets", "Infographics", "White Background"], footerNote: "Pricing on request" },
      { slug: "ai-fashion-product-photography", name: "AI Fashion Product Photography", group: "CREATE", filter: "photo", icon: "shirt", flagship: false, visual: "",
        description: "Apparel and beauty products presented on AI models, no studio shoot needed.",
        included: ["On-model fashion images", "Flat-lay to on-model conversion", "Beauty & skincare presentation", "Editorial & lookbook visuals", "Before/After comparison included"],
        chips: ["On-Model", "Lookbook", "Editorial"], footerNote: "Pricing on request" },
      { slug: "product-editing-compositing", name: "Product Editing & Compositing", group: "CREATE", filter: "photo", icon: "wand", flagship: false, visual: "",
        description: "Clean, accurate finishing of product images you already have.",
        included: ["Background removal & replacement", "Retouch & colour correction", "Natural shadow & reflection", "Multi-element compositing", "Batch editing for catalogues"],
        chips: ["Retouch", "Backgrounds", "Compositing"], footerNote: "Pricing on request" },
      { slug: "social-media-advertising-creatives", name: "Social Media & Advertising Creatives", group: "PROMOTE", filter: "social", icon: "share", flagship: false, visual: "",
        description: "Scroll-stopping posts and ad graphics built to be saved, shared and clicked.",
        included: ["Instagram carousels & posts", "Meta / Instagram ad creatives", "Stories, banners & thumbnails", "Monthly content sets in one visual family", "Editable source files on request"],
        chips: ["Carousels", "Ad Creatives", "Stories"], footerNote: "Pricing on request" },
      { slug: "promotional-campaign-creatives", name: "Promotional Campaign Creatives", group: "PROMOTE", filter: "social", icon: "megaphone", flagship: false, visual: "",
        description: "A full ad set for one launch or offer, designed as one matching family.",
        included: ["Static + video ad set for Meta / Instagram / TikTok", "Sale, launch & seasonal promo visuals", "Animated posters, loops & story ads", "Matching sizes for every placement", "One campaign, one consistent look"],
        chips: ["Campaign Sets", "Sale Promos", "Animated Ads"], footerNote: "Pricing on request" },
      { slug: "logo-brand-identity", name: "Logo & Brand Identity", group: "BRAND & BUILD", filter: "brand", icon: "pen", flagship: false, visual: "",
        description: "A mark and visual system your brand can grow with.",
        included: ["Logo design & variations", "Colour & typography system", "Brand guideline mini-kit", "Social profile kit (avatar, cover, highlight icons)", "Vector source files"],
        chips: ["Logo", "Brand Kit", "Guidelines"], footerNote: "Pricing on request" },
      { slug: "ui-ux-design", name: "UI/UX Design", group: "BRAND & BUILD", filter: "web", icon: "layout", flagship: false, visual: "", visualImage: "assets/img/service-uiux.webp",
        description: "Clean, modern interfaces that feel premium and are easy to use — every screen designed with AI vibe coding: fast AI-generated concepts, directed, reviewed and polished by me around your customer, from first click to checkout. See my live work below: OrchaFresh, OK Courier, BT Courier and this portfolio — all AI vibe-coded.",
        included: ["Designed with AI vibe coding — fast concepts, human-polished final", "Website & landing page UI", "Mobile app UI screens", "Responsive desktop + mobile design", "Design systems & components", "Clickable prototypes", "Developer-ready handoff"],
        chips: ["AI Vibe Coding", "Web UI", "App UI", "Prototypes"], footerNote: "Packages from $49 · Custom quote available",
        packages: [
          { name: "Landing UI", price: "$49", note: "starting price", features: ["AI vibe-coded design, human-polished", "1 landing page design", "Desktop + mobile layout", "2 revision rounds", "Delivery in 3 days"], popular: false },
          { name: "Business Website UI", price: "$149", note: "starting price", features: ["AI vibe-coded design, human-polished", "Up to 6 page designs", "Desktop + mobile layout", "Colour & type system", "3 revision rounds", "Delivery in 5–7 days"], popular: true },
          { name: "App / Dashboard UI", price: "$249", note: "starting price", features: ["AI vibe-coded design, human-polished", "Up to 12 app screens", "Clickable prototype", "Component design system", "Developer-ready handoff", "Delivery in 7–10 days"], popular: false }
        ] },
      { slug: "ai-full-stack-website", name: "AI-Driven Full-Stack Website Design", group: "BRAND & BUILD", filter: "web", icon: "code", flagship: false, visual: "", visualImage: "assets/img/service-website.webp",
        description: "A complete professional website, designed and built end to end with AI vibe coding — I direct the AI, then review, fix and polish every page myself, so you get agency quality at AI speed. The live OrchaFresh, OK Courier and BT Courier websites below were all built exactly this way. Open them and judge the quality yourself.",
        included: ["Built with AI vibe coding — human-directed, reviewed & polished", "Business, portfolio & e-commerce websites", "Admin panel / CMS — edit everything without code", "Contact form, inbox, reviews & comments", "Fully responsive build", "Deployment & handover (Vercel / GitHub)", "Basic SEO setup"],
        chips: ["AI Vibe Coding", "Websites", "Admin Panel", "E-commerce"], footerNote: "Packages from $199 · Custom quote available",
        packages: [
          { name: "Starter Website", price: "$199", note: "starting price", features: ["AI vibe-coded build, human-polished", "Up to 5 pages", "Mobile-friendly design", "Contact form + WhatsApp button", "Basic SEO setup", "Delivery in 5–7 days"], popular: false },
          { name: "Business Website", price: "$399", note: "starting price", features: ["AI vibe-coded build, human-polished", "Up to 10 pages", "Admin panel — edit without code", "Enquiry inbox + reviews system", "Deployment & handover", "Delivery in 7–12 days"], popular: true },
          { name: "E-commerce / Advanced", price: "$699", note: "starting price", features: ["AI vibe-coded build, human-polished", "Product catalogue / booking flow", "Admin dashboard & order inbox", "Payment-ready checkout setup", "Training + 14 days support", "Delivery in 12–18 days"], popular: false }
        ] }
    ],
    work: [
      { id: "mv-01-eco-natural-serum", title: "Vitamin C Serum Ad — Eco Natural", description: "A plain white-background product photo rebuilt as a premium launch poster: citrus, water, stone and bold \"Glow Starts Here\" typography. Open it to see the full Before → After board — original product on the left, final ad on the right, same size, nothing cropped.", image: "assets/img/work-mv01.webp", beforeImage: "assets/img/work-mv01-before.webp", boardImage: "assets/img/work-mv01-board.webp", video: "", link: "", serviceTag: "AI Product Photography", showTag: true, concept: true, published: true, featured: true },
      { id: "mv-02-noir-elan-perfume", title: "Luxury Perfume Ad — Noir \u00c9lan", description: "An unbranded black-and-gold perfume bottle turned into a luxury night campaign: gold smoke, marble pedestal and \"Own The Night\" serif typography. Open it to see the full Before \u2192 After board — original bottle on the left, final ad on the right, same size, nothing cropped.", image: "assets/img/work-mv02.webp", beforeImage: "assets/img/work-mv02-before.webp", boardImage: "assets/img/work-mv02-board.webp", video: "", link: "", serviceTag: "AI Product Photography", showTag: true, concept: true, published: true, featured: true },
      { id: "mv-03-pulse-x2-smartwatch", title: "Smartwatch Ad — Pulse X2", description: "A plain white-background smartwatch photo rebuilt as a neon fitness campaign: glowing orbit ring, city night backdrop, podium and \"Time To Move\" typography. Open it to see the full Before \u2192 After board — original product on the left, final ad on the right, same size, nothing cropped.", image: "assets/img/work-mv03.webp", beforeImage: "assets/img/work-mv03-before.webp", boardImage: "assets/img/work-mv03-board.webp", video: "", link: "", serviceTag: "Social Media & Advertising Creatives", showTag: true, concept: true, published: true, featured: true },
      { id: "mv-09-accent-armchair", title: "Accent Armchair Ad — Comfort, Designed For Living", description: "A plain white-background armchair photo placed into a warm styled living room: pendant lights, plants, rug and elegant serif-script typography. Open it to see the full Before \u2192 After board — original product on the left, final ad on the right, same size, nothing cropped.", image: "assets/img/work-mv09.webp", beforeImage: "assets/img/work-mv09-before.webp", boardImage: "assets/img/work-mv09-board.webp", video: "", link: "", serviceTag: "AI Product Visualization", showTag: true, concept: true, published: true, featured: false },
      { id: "mv-10-steel-bottle", title: "Steel Bottle Colour Lineup — One Bottle. Every Color.", description: "One plain steel bottle photo turned into a four-colour e-commerce lineup — matte black, sage green, brushed steel and sky blue, with condensation, ice and feature icons. Open it to see the full Before \u2192 After board — original product on the left, final ad on the right, same size, nothing cropped.", image: "assets/img/work-mv10.webp", beforeImage: "assets/img/work-mv10-before.webp", boardImage: "assets/img/work-mv10-board.webp", video: "", link: "", serviceTag: "E-commerce Product Visuals", showTag: true, concept: true, published: true, featured: false },
      { id: "mv-11a-backpack-clean", title: "Travel Backpack Ad — Carry More. Worry Less. (Clean)", description: "A plain studio backpack photo rebuilt as a clean e-commerce poster: sage arch backdrop, stone podium, feature icons and bold typography — the ZORALI logo, straps, buckles and pockets kept exactly as the original. Open it to see the full Before \u2192 After board, same size, nothing cropped.", image: "assets/img/work-mv11a.webp", beforeImage: "assets/img/work-mv11a-before.webp", boardImage: "assets/img/work-mv11a-board.webp", video: "", link: "", serviceTag: "E-commerce Product Visuals", showTag: true, concept: true, published: true, featured: false },
      { id: "mv-11b-backpack-explore", title: "Travel Backpack Ad — Carry More. Worry Less. (Adventure)", description: "The same backpack in a bold outdoor adventure style: mountain backdrop, map and compass props, brush-stroke banners and feature callouts. One product, two completely different ad directions. Open it to see the full Before \u2192 After board, same size, nothing cropped.", image: "assets/img/work-mv11b.webp", beforeImage: "assets/img/work-mv11b-before.webp", boardImage: "assets/img/work-mv11b-board.webp", video: "", link: "", serviceTag: "Social Media & Advertising Creatives", showTag: true, concept: true, published: true, featured: false },
      { id: "site-orchafresh", title: "OrchaFresh Global Trade — Export Website", description: "Live fresh-produce export website, designed & built by me with AI vibe coding (human-directed and polished): product catalogue, quotation flow, documents, gallery and WhatsApp enquiry — desktop and mobile. Tap Visit Live Website and explore it yourself.", image: "assets/img/site-orchafresh.webp", beforeImage: "", video: "", link: "https://orchafreshglobaltrade.vercel.app/", serviceTag: "AI-Driven Full-Stack Website Design", showTag: true, concept: false, published: true, featured: true },
      { id: "site-okcourier", title: "OK Courier & Logistics — Courier Website", description: "Live courier company website with parcel tracking UI, booking, published pricing, branch network, merchant section and an admin panel behind it. Designed & built by me with AI vibe coding — visit it live to see the full experience.", image: "assets/img/site-okcourier.webp", beforeImage: "", video: "", link: "https://okcourier.netlify.app/", serviceTag: "AI-Driven Full-Stack Website Design", showTag: true, concept: false, published: true, featured: true },
      { id: "site-btcourier", title: "BT Courier International — UI/UX Design", description: "International courier website UI, designed with AI vibe coding: bold hero, service cards, worldwide coverage, 60-second quote flow and WhatsApp-first contact. Clean, fast and built to turn visitors into shipment enquiries.", image: "assets/img/site-btcourier.webp", beforeImage: "", video: "", link: "https://btcourierinternationalservice.lovable.app/", serviceTag: "UI/UX Design", showTag: true, concept: false, published: true, featured: false },
      { id: "site-mahfujvisuals", title: "Mahfuj Visuals — Portfolio Website & Admin", description: "This very portfolio: light/dark themes, animated hero, services with packages, work viewer with comments, public reviews with ratings, contact inbox and a full admin panel — designed & built by me with AI vibe coding, no page builder.", image: "assets/img/site-mahfujvisuals.webp", beforeImage: "", video: "", link: "https://mahfujvisuals.vercel.app/", serviceTag: "UI/UX Design", showTag: true, concept: false, published: true, featured: false },
      { id: "work-001", title: "Skincare Product Poster — Concept", description: "A plain product photo rebuilt as a premium advertising poster with water, light and bold typography. Drag the slider in the viewer to compare Before and After.", image: "assets/img/work-nivea.webp", beforeImage: "assets/img/work-nivea-before.png", video: "", serviceTag: "AI Product Photography", showTag: false, concept: true, published: true, featured: true },
      { id: "work-002", title: "Beverage Ad Creative — Concept", description: "A refreshing campaign visual built around colour, splash and one strong headline.", image: "assets/img/concept-beverage.svg", beforeImage: "", video: "", serviceTag: "Social Media & Advertising Creatives", showTag: false, concept: true, published: true, featured: true },
      { id: "work-003", title: "E-commerce Listing Set — Concept", description: "White-background, infographic and lifestyle images designed as one consistent listing family.", image: "assets/img/concept-listing.svg", beforeImage: "", video: "", serviceTag: "E-commerce Product Visuals", showTag: false, concept: true, published: true, featured: true },
      { id: "work-004", title: "Fashion On-Model Visual — Concept", description: "Apparel presented on an AI model with editorial lighting, without a studio shoot.", image: "assets/img/concept-fashion.svg", beforeImage: "", video: "", serviceTag: "AI Fashion Product Photography", showTag: false, concept: true, published: true, featured: true },
      { id: "work-005", title: "Perfume Campaign Poster — Concept", description: "Luxury mood, dramatic light and minimal type for a fragrance launch visual.", image: "assets/img/concept-perfume.svg", beforeImage: "", video: "", serviceTag: "AI Product Photography", showTag: false, concept: true, published: true, featured: false },
      { id: "work-006", title: "Food Product Social Post — Concept", description: "A scroll-stopping social creative with appetite appeal and clear offer space.", image: "assets/img/concept-food.svg", beforeImage: "", video: "", serviceTag: "Social Media & Advertising Creatives", showTag: false, concept: true, published: true, featured: false },
      { id: "work-007", title: "Before / After Product Edit — Concept", description: "Background replacement, retouch and shadow work — open it and drag the slider to compare.", image: "assets/img/concept-edit.svg", beforeImage: "assets/img/work-nivea-before.png", video: "", serviceTag: "Product Editing & Compositing", showTag: false, concept: true, published: true, featured: false },
      { id: "work-008", title: "Sale Campaign Banner Set — Concept", description: "One offer designed across post, story and banner sizes in a single visual family.", image: "assets/img/concept-sale.svg", beforeImage: "", video: "", serviceTag: "Promotional Campaign Creatives", showTag: false, concept: true, published: true, featured: false },
      { id: "work-009", title: "Logo & Brand Board — Concept", description: "A logo, colour palette and typography system presented as one brand board.", image: "assets/img/concept-logo.svg", beforeImage: "", video: "", serviceTag: "Logo & Brand Identity", showTag: false, concept: true, published: true, featured: false }
    ],
    testimonials: []
  };
  root.DEFAULT_CONTENT = CONTENT;
  if (typeof module !== "undefined" && module.exports) module.exports = CONTENT;
})(typeof window !== "undefined" ? window : globalThis);
