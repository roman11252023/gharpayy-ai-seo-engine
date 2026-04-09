# Gharpayy.com Next.js SSR Strategy for AI-Generated Content

## Overview
Implement Server-Side Rendering (SSR) in Next.js to ensure Googlebot can properly index dynamic AI-generated PG listing content while maintaining excellent performance for users.

## Core Strategy: Hybrid Rendering Approach

### 1. Dynamic Routes with getServerSideProps
For PG listing pages that require fresh data and AI-generated content:

```javascript
// pages/pg/[id].js
export async function getServerSideProps(context) {
  const { id } = context.params;
  
  // Fetch PG data from database/API
  const pgData = await fetchPGFromDatabase(id);
  
  // Generate AI-enhanced description if not cached
  const enhancedDescription = await generateOrFetchAIDescription(pgData);
  
  // Generate JSON-LD schema
  const jsonLDSchema = await generateJSONLDSchema({
    ...pgData,
    description: enhancedDescription
  });
  
  return {
    props: {
      pgData: {
        ...pgData,
        description: enhancedDescription
      },
      jsonLDSchema
    },
    // Revalidate every hour for fresh AI content
    revalidate: 3600
  };
}
```

### 2. Static Generation with Revalidation for Listing Pages
For programmatic SEO pages (PG near college/area):

```javascript
// pages/pg-near/[type]/[name].js
export async function getStaticProps({ params }) {
  const { type, name } = params;
  
  // Fetch PGs near the specified location
  const pgListings = await fetchPGNearLocation(type, name);
  
  // Generate AI descriptions for each listing
  const enhancedListings = await Promise.all(
    pgListings.map(async (pg) => ({
      ...pg,
      description: await generateOrFetchAIDescription(pg)
    }))
  );
  
  return {
    props: {
      pgListings: enhancedListings,
      location: { type, name }
    },
    // Revalidate every 30 minutes to catch new PGs
    revalidate: 1800
  };
}

export async function getStaticPaths() {
  // Get all college/area names for dynamic routes
  const locations = await fetchAllLocations();
  
  return {
    paths: locations.map(loc => ({
      params: {
        type: loc.type,
        name: loc.name
      }
    })),
    fallback: 'blocking' // Show loading state while generating
  };
}
```

### 3. AI Content Caching Strategy
To prevent excessive API calls and ensure consistency:

```javascript
// lib/ai-cache.js
const AI_CACHE_TTL = 60 * 60; // 1 hour

async function generateOrFetchAIDescription(pgData) {
  const cacheKey = `pg_desc_${pgData.id}_${pgData.locality}_${pgData.city}`;
  
  // Check Redis cache first
  const cached = await redis.get(cacheKey);
  if (cached) {
    return JSON.parse(cached);
  }
  
  // Generate new description via LLM
  const newDescription = await generatePGDescriptionWithLLM(pgData);
  
  // Cache for future requests
  await redis.setex(cacheKey, AI_CACHE_TTL, JSON.stringify(newDescription));
  
  return newDescription;
}
```

## 4. SEO-Focused Next.js Configuration

### next.config.js
```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  
  // Essential for SEO
  headers: async () => {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-XSS-Protection', value: '1; mode=block' }
        ]
      }
    ];
  },
  
  // Optimize images for Core Web Vitals
  images: {
    domains: ['gharpayy.in', 'images.unsplash.com'],
    deviceSizes: [320, 420, 640, 768, 1024, 1200],
    imageSizes: [16, 32, 48, 64, 96],
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 60 * 60 * 24 // 24 hours
  },
  
  // Enable compression
  compress: true,
  
  // Production optimizations
  poweredByHeader: false,
  
  // Webpack optimizations
  webpack: (config) => {
    config.module.rules.push({
      test: /\.svg$/,
      use: ['@svgr/webpack']
    });
    
    return config;
  }
};

module.exports = nextConfig;
```

### 5. Structured Data Implementation
Automatically inject JSON-LD in Head component:

```javascript
// components/SEO.js
import Head from 'next/head';

export default function SEO({ title, description, jsonLDSchema }) {
  return (
    <Head>
      <title>{title}</title>
      <meta name="description" content={description} />
      
      {/* JSON-LD Schema for Rich Results */}
      {jsonLDSchema && (
        <script type="application/ld+json">
          {JSON.stringify(jsonLDSchema)}
        </script>
      )}
      
      {/* Mobile viewport essential for mobile-first indexing */}
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      
      {/* Canonical URL to prevent duplicate content */}
      <link rel="canonical" href={process.env.BASE_URL + window.location.pathname} />
    </Head>
  );
}
```

### 6. Dynamic Robots.txt and Sitemap
Generate based on actual indexed content:

```javascript
// pages/robots.js
export async function getServerSideProps() {
  const sitemapUrl = `${process.env.BASE_URL}/sitemap.xml`;
  
  return {
    props: { sitemapUrl }
  };
}

export default function Robots({ sitemapUrl }) {
  return (
    <>
      User-agent: *
      Allow: /pg/
      Allow: /pg-near/
      Disallow: /admin/
      Disallow: /login/
      
      Sitemap: {sitemapUrl}
    </>
  );
}

export const getSampleRobots = () => `User-agent: *
Allow: /pg/
Allow: /pg-near/
Disallow: /admin/
Disallow: /login/

Sitemap: https://gharpayy.in/sitemap.xml`;
```

## 7. Performance Optimizations for Crawlers

### Prefetching for Googlebot
```javascript
// In layout or _app.js
import { useEffect } from 'react';
import Router from 'next/router';

export default function MyApp({ Component, pageProps }) {
  useEffect(() => {
    // Prefetch likely next pages for better crawling
    if (Router.route === '/') {
      Router.prefetch('/pg-near/college');
      Router.prefetch('/pg-near/area');
    }
  }, [Router.route]);
  
  return <Component {...pageProps} />;
}
```

## 8. Monitoring and Validation

### Googlebot-Specific Logging
```javascript
// middleware.js
export async function middleware(req) {
  const isGooglebot = req.headers.get('user-agent')?.includes('Googlebot');
  
  if (isGooglebot) {
    // Log Googlebot requests separately for analysis
    await logGooglebotRequest({
      url: req.nextUrl.pathname,
      timestamp: new Date().toISOString(),
      userAgent: req.headers.get('user-agent')
    });
  }
  
  return NextResponse.next();
}
```

## Deployment Checklist for SEO

1. [ ] Verify `next build` completes without errors
2. [ ] Check that `getServerSideProps` returns 200 for Googlebot
3. [ ] Validate JSON-LD schema appears in page source (not just client-rendered)
4. [ ] Test with Mobile Friendly Test tool
5. [ ] Confirm sitemap.xml is auto-generated and valid
6. [ ] Ensure robots.txt blocks admin/login but allows PG content
7. [ ] Monitor Core Web Vitals in Google Search Console
8. [ ] Set up alerts for crawling errors or indexing drops