/**
 * Gharpayy.com Automated Sitemap Generator
 * Updates sitemap.xml whenever new PG is added via AI engine
 *
 * Usage: node sitemap-automation.js --pg-id PG123 --action add
 *        node sitemap-automation.js --full-rebuild
 */

const fs = require("fs");
const path = require("path");
const { promisify } = require("util");
const writeFile = promisify(fs.writeFile);
const readFile = promisify(fs.readFile);

class SitemapGenerator {
  constructor(options = {}) {
    this.baseUrl = options.baseUrl || "https://gharpayy.in";
    this.sitemapPath = options.sitemapPath || "./sitemap.xml";
    this.changeFrequencyMap = {
      pg: "daily", // PG listings change frequently
      "pg-near": "weekly", // Location-based pages update less often
      default: "monthly"
    };
    this.priorityMap = {
      pg: 0.9, // Individual PG listings high priority
      "pg-near": 0.7, // Location pages medium priority
      default: 0.5
    };
  }

  /**
   * Generate XML sitemap from PG data
   * @param {Array} pgListings - Array of PG objects from database
   * @returns {Promise<string>} XML sitemap content
   */
  async generateSitemap(pgListings) {
    const urlSet = [];

    // Add static pages
    urlSet.push(
      this.createUrlNode("", "daily", 1.0),
      this.createUrlNode("/pg-near/college", "weekly", 0.8),
      this.createUrlNode("/pg-near/area", "weekly", 0.8),
      this.createUrlNode("/about", "monthly", 0.5),
      this.createUrlNode("/contact", "monthly", 0.5)
    );

    // Add dynamic PG listing pages
    for (const pg of pgListings) {
      urlSet.push(
        this.createUrlNode(
          `/pg/${pg.id}`,
          this.getChangeFrequency(pg),
          this.getPriority(pg),
          pg.updatedAt || pg.createdAt
        )
      );
    }

    // Add programmatic location pages (would come from separate query)
    // For demo, adding some sample location-based pages
    const sampleLocations = [
      { type: "college", name: "iit-bangalore" },
      { type: "college", name: "rvce-bangalore" },
      { type: "area", name: "koramangala" },
      { type: "area", name: "indiranagar" },
      { type: "techpark", name: "manyata-tech-park" }
    ];

    for (const loc of sampleLocations) {
      urlSet.push(
        this.createUrlNode(
          `/pg-near/${loc.type}/${loc.name}`,
          "weekly",
          0.7
        )
      );
    }

    // Generate XML
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  ${urlSet.map(node => this.urlToXml(node)).join("\n  ")}
</urlset>`;

    return xml;
  }

  createUrlNode(loc, changeFreq = "monthly", priority = 0.5, lastMod = null) {
    return {
      loc: `${this.baseUrl}${loc}`,
      lastmod: lastMod ? new Date(lastMod).toISOString().split("T")[0] : new Date().toISOString().split("T")[0],
      changefreq: changeFreq,
      priority: priority.toFixed(1)
    };
  }

  urlToXml(node) {
    return `
    <url>
      <loc>${node.loc}</loc>
      <lastmod>${node.lastmod}</lastmod>
      <changefreq>${node.changefreq}</changefreq>
      <priority>${node.priority}</priority>
    </url>`.trim();
  }

  getChangeFrequency(pg) {
    // More frequent updates for recently added/updated PGs
    const hoursSinceUpdate = (new Date() - new Date(pg.updatedAt || pg.createdAt)) / (1000 * 60 * 60);
    if (hoursSinceUpdate < 24) return "daily";
    if (hoursSinceUpdate < 168) return "weekly"; // 1 week
    return "monthly";
  }

  getPriority(pg) {
    // Higher priority for verified, popular, or recently updated PGs
    let priority = 0.8; // Base priority

    if (pg.verified) priority += 0.1;
    if (pg.averageRating && pg.averageRating >= 4.0) priority += 0.05;
    if (pg.viewCount && pg.viewCount > 1000) priority += 0.05;

    return Math.min(priority, 1.0);
  }

  /**
   * Add a single PG to existing sitemap
   * @param {Object} pgData - PG object to add
   */
  async addPGToSitemap(pgData) {
    try {
      let existingSitemap = await this.readSitemap();

      // Parse existing XML to get URL set
      const urlSetStart = existingSitemap.indexOf("<urlset") + 1;
      const urlSetEnd = existingSitemap.indexOf("</urlset>");
      const urlSetContent = existingSitemap.substring(urlSetStart, urlSetEnd);

      // Create new URL node
      const newUrl = this.createUrlNode(
        `/pg/${pgData.id}`,
        this.getChangeFrequency(pgData),
        this.getPriority(pgData),
        pgData.updatedAt || pgData.createdAt
      );

      const newUrlXml = this.urlToXml(newUrl);

      // Insert before closing urlset tag
      const updatedSitemap = existingSitemap.replace(
        "</urlset>",
        `  ${newUrlXml}\n</urlset>`
      );

      await writeFile(this.sitemapPath, updatedSitemap, "utf8");
      console.log(`Added PG ${pgData.id} to sitemap`);

    } catch (error) {
      console.error("Error adding PG to sitemap:", error);
      // Fallback to full rebuild
      await this.fullRebuild([pgData]);
    }
  }

  /**
   * Remove a PG from sitemap (when PG is deactivated/deleted)
   * @param {string} pgId - ID of PG to remove
   */
  async removePGFromSitemap(pgId) {
    try {
      let existingSitemap = await this.readSitemap();

      // Remove the URL entry for this PG
      const urlPattern = `<loc>${this.baseUrl}/pg/${pgId}</loc>[\\s\\S]*?</url>`;
      const updatedSitemap = existingSitemap.replace(
        new RegExp(`\\s*${urlPattern}\\s*`, "g"),
        ""
      );

      await writeFile(this.sitemapPath, updatedSitemap, "utf8");
      console.log(`Removed PG ${pgId} from sitemap`);

    } catch (error) {
      console.error("Error removing PG from sitemap:", error);
    }
  }

  /**
   * Full sitemap rebuild from all PG data
   * @param {Array} pgListings - Complete array of PG objects
   */
  async fullRebuild(pgListings) {
    try {
      const sitemapXml = await this.generateSitemap(pgListings);
      await writeFile(this.sitemapPath, sitemapXml, "utf8");
      console.log(`Sitemap rebuilt with ${pgListings.length} PGs`);
    } catch (error) {
      console.error("Error rebuilding sitemap:", error);
      throw error;
    }
  }

  /**
   * Read existing sitemap file
   */
  async readSitemap() {
    try {
      return await readFile(this.sitemapPath, "utf8");
    } catch (error) {
      // If sitemap doesn't exist, return basic template
      return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
</urlset>`;
    }
  }

  /**
   * Validate sitemap XML
   */
  async validateSitemap() {
    try {
      const content = await readFile(this.sitemapPath, "utf8");
      // Basic validation - check for required tags
      if (!content.includes("<urlset") || !content.includes("</urlset>")) {
        throw new Error("Invalid sitemap structure");
      }
      if (!content.includes("<loc>")) {
        throw new Error("No URLs found in sitemap");
      }
      console.log("Sitemap validation passed");
      return true;
    } catch (error) {
      console.error("Sitemap validation failed:", error.message);
      return false;
    }
  }
}

// CLI Interface
async function main() {
  const args = process.argv.slice(2);
  const pgIdIndex = args.indexOf("--pg-id");
  const actionIndex = args.indexOf("--action");
  const fullRebuildIndex = args.indexOf("--full-rebuild");
  const validateIndex = args.indexOf("--validate");

  const generator = new SitemapGenerator();

  if (validateIndex !== -1) {
    await generator.validateSitemap();
    return;
  }

  if (fullRebuildIndex !== -1) {
    // Mock data - in real implementation, fetch from database
    const mockPGData = [
      { id: "PG001", name: "Shri Krishna PG", locality: "Koramangala", city: "Bangalore", verified: true, averageRating: 4.2, viewCount: 1500 },
      { id: "PG002", name: "Ananda PG", locality: "Indiranagar", city: "Bangalore", verified: true, averageRating: 4.5, viewCount: 2200 },
      { id: "PG003", name: "Sai PG", locality: "Whitefield", city: "Bangalore", verified: false, averageRating: 3.8, viewCount: 800 }
    ];
    await generator.fullRebuild(mockPGData);
    return;
  }

  if (pgIdIndex !== -1 && actionIndex !== -1) {
    const pgId = args[pgIdIndex + 1];
    const action = args[actionIndex + 1];

    // Mock PG data for single operations
    const mockPGData = {
      id: pgId,
      name: `Sample PG ${pgId}`,
      locality: "Sample Area",
      city: "Bangalore",
      verified: true,
      averageRating: 4.0,
      viewCount: 500,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (action === "add") {
      await generator.addPGToSitemap(mockPGData);
    } else if (action === "remove") {
      await generator.removePGFromSitemap(pgId);
    } else {
      console.error("Invalid action. Use 'add' or 'remove'");
      process.exit(1);
    }
    return;
  }

  console.error(`
Usage:
  node sitemap-automation.js --pg-id <PG_ID> --action add|remove
  node sitemap-automation.js --full-rebuild
  node sitemap-automation.js --validate

Examples:
  node sitemap-automation.js --pg-id PG123 --action add
  node sitemap-automation.js --full-rebuild
  node sitemap-automation.js --validate
`);
  process.exit(1);
}

main().catch(console.error);