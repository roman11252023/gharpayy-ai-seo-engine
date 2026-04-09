/**
 * Gharpayy.com AI-Powered JSON-LD Schema Generator
 * Generates Accommodation schema for PG listings using LLM API
 *
 * Usage: node jsonld-schema-generator.js --pg-id PG123 --api-key YOUR_LLM_API_KEY
 */

const { GoogleGenerativeAI } = require("@google/generative-ai");
const fs = require("fs");
const path = require("path");

class PGSchemaGenerator {
  constructor(apiKey) {
    this.genAI = new GoogleGenerativeAI(apiKey);
    this.model = this.genAI.getGenerativeModel({ model: "gemini-pro" });
  }

  /**
   * Generate JSON-LD Accommodation schema for a PG listing
   * @param {Object} pgData - PG listing data from database
   * @returns {Promise<string>} JSON-LD schema string
   */
  async generateAccommodationSchema(pgData) {
    try {
      // Prepare prompt for LLM to generate rich, localized description
      const prompt = `
        Generate a comprehensive, localized description for a PG (Paying Guest) accommodation in India.
        Make it sound like a local resident describing the place. Include:
        - Local landmarks and transport connections nearby
        - Area-specific amenities and eateries
        - Cultural context of the neighborhood
        - Practical living information

        PG Details:
        - Name: ${pgData.name}
        - Area/Locality: ${pgData.locality}
        - City: ${pgData.city}
        - State: ${pgData.state}
        - Property Type: ${pgData.propertyType} (Single/Double/Triple sharing)
        - Gender: ${pgData.gender} (Male/Female/Co-ed)
        - Price Range: ₹${pgData.minPrice} - ₹${pgData.maxPrice} per month
        - Amenities: ${pgData.amenities.join(", ")}
        - Nearby Landmarks: ${pgData.nearbyLandmarks || "Not specified"}
        - Distance to Transport: ${pgData.transportDistance || "Not specified"}

        Generate a 2-3 paragraph description that would appeal to Indian students/professionals.
        Include local phrases and area-specific insights naturally.
        Return ONLY the description, no additional text.
      `;

      const result = await this.model.generateContent(prompt);
      const aiGeneratedDescription = result.response.text().trim();

      // Construct Schema.org Accommodation structured data
      const schema = {
        "@context": "https://schema.org",
        "@type": "Accommodation",
        "name": pgData.name,
        "description": aiGeneratedDescription,
        "address": {
          "@type": "PostalAddress",
          "streetAddress": pgData.address || "",
          "addressLocality": pgData.locality,
          "addressRegion": pgData.state,
          "addressCountry": "IN",
          "postalCode": pgData.pincode || ""
        },
        "geo": {
          "@type": "GeoCoordinates",
          "latitude": pgData.latitude,
          "longitude": pgData.longitude
        },
        "amenityFeature": pgData.amenities.map(amenity => ({
          "@type": "LocationFeatureSpecification",
          "name": amenity,
          "value": "Available"
        })),
        "priceRange": `₹${pgData.minPrice} - ₹${pgData.maxPrice}`,
        "url": `${process.env.BASE_URL || "https://gharpayy.in"}/pg/${pgData.id}`,
        "telephone": pgData.contactPhone || "",
        "email": pgData.contactEmail || "",
        "checkinTime": "12:00:00",
        "checkoutTime": "11:00:00",
        "maximumAttendeeCapacity": pgData.capacity || 1,
        "numberOfRooms": pgData.roomCount || 1,
        "floorSize": {
          "@type": "QuantitativeValue",
          "value": pgData.areaSqFt || 0,
          "unitCode": "FT2"
        },
        "license": pgData.licenseNumber || "",
        "isAccessibleForFree": false,
        "category": pgData.propertyType.toLowerCase(),
        "petsAllowed": pgData.petsAllowed || false,
        "smokingAllowed": pgData.smokingAllowed || false
      };

      // Add images if available
      if (pgData.images && pgData.images.length > 0) {
        schema.image = pgData.images.map(img => ({
          "@type": "ImageObject",
          "url": img.url,
          "caption": img.caption || `Image of ${pgData.name}`,
          "width": img.width || 800,
          "height": img.height || 600
        }));
      }

      // Add reviews if available
      if (pgData.reviews && pgData.reviews.length > 0) {
        schema.review = pgData.reviews.map(review => ({
          "@type": "Review",
          "author": {
            "@type": "Person",
            "name": review.authorName
          },
          "datePublished": review.date,
          "description": review.comment,
          "reviewRating": {
            "@type": "Rating",
            "ratingValue": review.rating,
            "bestRating": 5,
            "worstRating": 1
          }
        }));
      }

      return JSON.stringify(schema, null, 2);
    } catch (error) {
      console.error("Error generating JSON-LD schema:", error);
      // Fallback to basic schema if AI generation fails
      return JSON.stringify(this.getFallbackSchema(pgData), null, 2);
    }
  }

  /**
   * Fallback schema when AI generation fails
   */
  getFallbackSchema(pgData) {
    return {
      "@context": "https://schema.org",
      "@type": "Accommodation",
      "name": pgData.name,
      "description": `PG accommodation in ${pgData.locality}, ${pgData.city} offering ${pgData.propertyType} sharing for ${pgData.gender}.`,
      "address": {
        "@type": "PostalAddress",
        "addressLocality": pgData.locality,
        "addressRegion": pgData.state,
        "addressCountry": "IN"
      },
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": pgData.latitude,
        "longitude": pgData.longitude
      },
      "priceRange": `₹${pgData.minPrice} - ₹${pgData.maxPrice}`,
      "url": `${process.env.BASE_URL || "https://gharpayy.in"}/pg/${pgData.id}`
    };
  }
}

// CLI Interface
async function main() {
  const args = process.argv.slice(2);
  const pgIdIndex = args.indexOf("--pg-id");
  const apiKeyIndex = args.indexOf("--api-key");

  if (pgIdIndex === -1 || apiKeyIndex === -1) {
    console.error("Usage: node jsonld-schema-generator.js --pg-id <PG_ID> --api-key <LLM_API_KEY>");
    process.exit(1);
  }

  const pgId = args[pgIdIndex + 1];
  const apiKey = args[apiKeyIndex + 1];

  // Mock PG data - in real implementation, fetch from database
  const mockPGData = {
    id: pgId,
    name: "Shri Krishna PG",
    locality: "Koramangala 5th Block",
    city: "Bangalore",
    state: "Karnataka",
    pincode: "560034",
    address: "80 Feet Road, Koramangala",
    latitude: 12.9352,
    longitude: 77.6245,
    propertyType: "Single Sharing",
    gender: "Male",
    minPrice: 8500,
    maxPrice: 12000,
    amenities: ["WiFi", "AC", "Mess", "Housekeeping", "Security", "Parking"],
    nearbyLandmarks: "Forum Mall, Koramangala Club, Sony World Signal",
    transportDistance: "0.5 km to Koramangala Bus Stand",
    capacity: 20,
    roomCount: 10,
    areaSqFt: 3000,
    petsAllowed: false,
    smokingAllowed: false,
    images: [
      {
        url: "https://gharpayy.in/images/pg1-living-room.jpg",
        caption: "Spacious living area",
        width: 1200,
        height: 800
      }
    ],
    reviews: [
      {
        authorName: "Rahul Sharma",
        date: "2026-03-15",
        comment": "Great location near forum mall, AC rooms work well",
        rating: 4
      }
    ]
  };

  const generator = new PGSchemaGenerator(apiKey);
  const schemaJson = await generator.generateAccommodationSchema(mockPGData);

  // Output to file or stdout
  const outputFile = `schema-pg-${pgId}.json`;
  fs.writeFileSync(outputFile, schemaJson);
  console.log(`JSON-LD schema generated and saved to ${outputFile}`);

  // Also print to stdout for debugging
  console.log("\nGenerated Schema:");
  console.log(schemaJson);
}

main().catch(console.error);