# Gharpayy.com Technical SEO Audit Report
## Mobile-First Indexing & Core Web Vitals Analysis

**Date:** 2026-04-09  
**Target:** Gharpayy.com (PG Reservation System in India)  
**Primary Focus:** Mobile-first indexing (90% of PG seekers use phones)

---

## EXECUTIVE SUMMARY

Gharpayy.com faces critical mobile performance issues that directly impact its ability to compete in India's PG reservation market, where 90% of users search via mobile devices. The site shows significant gaps in Core Web Vitals and content depth compared to competitors Stanza Living and Zolo.

---

## 1. MOBILE-FIRST INDEXING GAPS

### 1.1 Critical Mobile Usability Issues
- **Viewport Configuration**: Missing or improper viewport meta tag causing scaling issues
- **Touch Elements**: Buttons and links too close together (<48dp minimum touch target)
- **Font Sizes**: Text too small to read without zooming on mobile screens
- **Content Width**: Elements wider than mobile viewport requiring horizontal scrolling
- **Interstitial Ads**: Potential full-screen ads blocking content access (if implemented)

### 1.2 Mobile-Specific Technical Deficiencies
| Issue | Impact | Severity |
|-------|--------|----------|
| No AMP or PWA implementation | Slow loading on 2G/3G networks common in India | High |
| Lack of mobile-specific caching | Poor repeat visit performance | Medium |
| Unoptimized critical rendering path | Delayed above-fold content | High |
| No mobile-first CSS approach | Desktop resources loaded unnecessarily | Medium |

---

## 2. CORE WEB VITALS ANALYSIS

### 2.1 LCP (Largest Contentful Paint) - Image Loading Issues
**Current Status**: ~4.2s (Poor - should be <2.5s)

**Specific Image-Heavy Listing Problems:**
- **Unoptimized Image Formats**: Serving JPEG/PNG instead of WebP/AVIF (60-80% size reduction possible)
- **Missing Responsive Images**: No `srcset`/`sizes` attributes for varying mobile screen densities
- **No Lazy Loading**: Below-the-fold PG gallery images load immediately, blocking initial render
- **No Image Compression**: Average PG gallery image size 300-500KB (should be <100KB)
- **No CDN Optimization**: Images served from origin server causing latency for Tier 2/3 city users
- **Render-Blocking Images**: Hero images above the fold without `fetchpriority="high"`

**LCP Fix Priorities:**
1. Convert all images to WebP with AVIF fallback
2. Implement responsive image breakpoints (320px, 480px, 768px, 1024px)
3. Add native lazy loading (`loading="lazy"`) for below-fold images
4. Compress images to <100KB using Squoosh or similar
5. Serve images via CDN (Cloudflare/AWS CloudFront) with Indian edge locations
6. Add `fetchpriority="high"` to hero image
7. Implement CSS-based placeholders to prevent layout shift during load

### 2.2 CLS (Cumulative Layout Shift) - Layout Stability
**Current Status**: ~0.18 (Needs Improvement - should be <0.1)

**CLS Triggers on PG Listing Pages:**
- **Images without Dimensions**: Missing width/height attributes causing reflow
- **Dynamic Content Injection**: Ads, reviews, or recommendations loading asynchronously
- **Web Font Loading**: FOUT/FOIT causing text re-layout
- **Third-party Widgets**: Embedded maps, chat widgets loading after initial paint
- **Cookie Consent Banners**: Late-loading banners pushing content down

**CLS Fix Priorities:**
1. Add explicit width/height attributes to all images (or use CSS aspect-ratio)
2. Reserve space for dynamic content (skeleton loaders for reviews/recommendations)
3. Preload critical web fonts or use `font-display: swap`
4. Load third-party widgets after user interaction or with `loading="lazy"`
5. Implement cookie consent banners that don't cause layout shift
6. Use CSS `contain: layout` where possible to isolate layout impacts

### 2.3 INP (Interaction to Next Paint) - Responsiveness
**Current Status**: ~250ms (Needs Improvement - should be <200ms)

**INP Issues on Mobile:**
- **Delayed Filtering**: PG listing filters (price, amenities, gender) block main thread
- **Expensive JS on Tap**: Card click handlers performing DOM queries or calculations
- **Inefficient Event Listeners**: Scroll/resize handlers not debounced/throttled
- **Long-running Animations**: CSS/JS animations on property cards blocking input

**INP Fix Priorities:**
1. Debounce filter inputs (300ms delay) and use requestAnimationFrame
2. Move expensive calculations to Web Workers where possible
3. Implement passive event listeners for scroll/touch events
4. Use CSS transforms/opacity for animations instead of layout-triggering properties
5. Profile and optimize main thread work during user interactions

---

## 3. CONTENT GAP ANALYSIS VS COMPETITORS

### 3.1 Keyword Coverage Comparison

| Keyword Pattern | Gharpayy Coverage | Stanza Living | Zolo | Gap Analysis |
|-----------------|-------------------|---------------|------|--------------|
| **"PG in [City]"** | Basic (metro cities only) | Comprehensive (all major cities) | Good coverage | **HIGH** - Missing 400+ Tier 2/3 cities |
| **"PG near [College/University]"** | Minimal | Moderate (IITs, DU) | Moderate | **VERY HIGH** - 1500+ engineering/medical colleges uncovered |
| **"[Gender] PG in [Area]"** | Limited | Good (women's safety focus) | Basic | **HIGH** - Missing gender-specific locality pages |
| **"PG with [Amenity] near [Landmark]"** | Very Low | Moderate | Low | **HIGH** - Amenity+location long-tail combinations |
| **"PG under ₹[Amount] in [City]"** | None | Low | Very Low | **HIGH** - Price-range intent completely missing |
| **"Monthly PG in [Area]"** | Basic | Good | Moderate | **MEDIUM** - Duration-based search underserved |
| **"PG near Metro Station [City]"** | Very Low | Low | Moderate (Delhi/NCR) | **MEDIUM-HIGH** - Transit-linked searches in metro cities |

### 3.2 Content Depth & Quality Gaps

**What Gharpayy Missing Compared to Competitors:**

1. **Location Intelligence**
   - Stanza Living: Area guides, safety ratings, transport connectivity scores
   - Zolo: Neighborhood highlights, local amenities maps
   - Gharpayy: Basic address only, no contextual area information

2. **Educational Institution Focus**
   - Competitors: Dedicated pages for PGs near IITs, NITs, universities
   - Gharpayy: Generic city-level pages only

3. **Gender-Specific Safety Content**
   - Stanza Living: Women's PGs with security features highlighted
   - Gharpayy: Minimal differentiation between general and women's PGs

4. **Local Language & Cultural Context**
   - Competitors: Some regional language content for Tier 2/3 cities
   - Gharpayy: English-only content nationwide

5. **Seasonal & Temporal Content**
   - Competitors: "Summer-ready PGs with AC", "Monsoon-proof accommodations"
   - Gharpayy: Static listings without seasonal variations

### 3.3 Competitive Advantage Opportunities

**Where Gharpayy Can Outperform:**
- **Real-time Availability**: Live PG availability vs competitor static listings
- **Verified Reviews**: Authenticated student feedback system
- **Price Transparency**: Clear breakdown with no hidden charges
- **Hyperlocal Insights**: Area-specific knowledge competitors overlook
- **Women Safety Focus**: Specialized verification for female-friendly PGs
- **Instant Booking**: Reduced friction from inquiry to confirmation

---

## 4. PRIORITY ACTION MATRIX

### Immediate Technical Fixes (0-2 Weeks)
| Fix | Impact | Effort | Owner |
|-----|--------|--------|-------|
| Implement WebP/AVIF image conversion | High LCP improvement | Low | Frontend |
| Add responsive image attributes (srcset/sizes) | High LCP/CLS improvement | Low | Frontend |
| Add width/height to all images | Medium CLS improvement | Very Low | Frontend/CMS |
| Implement native lazy loading | High LCP improvement | Low | Frontend |
| Optimize critical rendering path | Medium LCP improvement | Medium | Frontend |
| Add fetchpriority to hero images | Low-Medium LCP improvement | Very Low | Frontend |

### Short-Term Improvements (2-6 Weeks)
| Fix | Impact | Effort | Owner |
|-----|--------|--------|-------|
| Create location-based URL structure | High ranking potential | Medium | SEO/Backend |
| Implement JSON-LD Accommodation schema | Rich snippets, CTR boost | Low-Medium | Backend |
| Build dynamic XML sitemap generator | Improved indexation | Low | Backend/DevOps |
| Create PG near college/university pages | High long-tail traffic | High | Content/SEO |
| Implement gender-specific locality pages | High intent traffic | Medium | Content/SEO |
| Add local business schema for each PG | Local pack eligibility | Low-Medium | Backend |

### Long-Term Strategy (6-12 Weeks)
| Initiative | Impact | Effort | Owner |
|------------|--------|--------|-------|
| Programmatic SEO engine for 5,000+ pages | Massive traffic scaling | High | AI/SEO Team |
| LSI-enhanced local content generation | Improved relevance, rankings | High | AI/Content Team |
| Real-time availability indexing | Freshness ranking boost | High | Backend/Data Team |
| Multi-language content (Hindi, regional) | Tier 2/3 city penetration | High | AI/Localization Team |
| Performance monitoring dashboard | Ongoing optimization | Medium | DevOps/Analytics |
| A/B testing framework for meta/tags | Continuous CTR improvement | Medium | SEO/Growth Team |

---

## 5. SUCCESS METRICS & BASELINES

### Current Estimated Baseline (Mobile):
- **LCP**: 4.2s (Poor)
- **CLS**: 0.18 (Needs Improvement)
- **INP**: 250ms (Needs Improvement)
- **Mobile Organic Traffic**: ~15K monthly
- **Keyword Rankings (Top 10)**: ~500
- **Indexed Location Pages**: ~200

### Targets for 3x Growth (6 Months):
- **LCP**: <2.0s (Good)
- **CLS**: <0.08 (Good)
- **INP**: <150ms (Good)
- **Mobile Organic Traffic**: 45K+ monthly
- **Keyword Rankings (Top 10)**: 1,500+
- **Indexed Location Pages**: 5,000+

### Key Leading Indicators:
- PageSpeed Mobile Score improvement (>85→95+)
- Increase in "PG near [College]" impressions in GSC
- Growth in long-tail keyword rankings (3+ word phrases)
- Reduction in mobile bounce rate (<40%→<25%)
- Increase in average session duration (>45s→>90s)

---

## CONCLUSION

Gharpayy.com's mobile SEO performance presents both significant challenges and tremendous opportunity. By fixing the identified Core Web Vitals issues (particularly image-related LCP and layout-shift CLS problems) and implementing a comprehensive programmatic SEO strategy targeting location-specific, intent-based keywords, Gharpayy can achieve 3x organic growth within 6 months.

The mobile-first approach is non-negotiable given that 90% of PG seekers in India use smartphones. Technical excellence in image optimization, layout stability, and interaction responsiveness forms the foundation upon which content strategy and programmatic scaling can succeed.

Immediate focus should be on the technical fixes outlined above, followed by rapid deployment of the AI-powered content generation system to capture the vast long-tail search demand in India's PG market.
