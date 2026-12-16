# VYLO — Global Marketplace & Social Commerce

VYLO is a light, minimal international marketplace connecting independent makers, everyday second-hand sellers, property listings, vehicles, and free local giveaways across a structured 21-category taxonomy.

## Features Implemented
- **21-Category International Taxonomy (`src/features/categories/`)**: Covers Fashion & Clothing (including nested `Womenswear → Tops → T-shirts`, `Menswear → Bottoms → Jeans`, `Kidswear → Footwear → Sneakers`), Shoes & Footwear, Bags & Accessories, Electronics, Home & Furniture, Property & Housing, Vehicles & Automotive, Family/Baby/Kids, Beauty & Personal Care, Sports & Outdoors, Garden & Outdoor Living, DIY & Tools, Art/Handmade/Crafts, Collectibles & Antiques, Books/Music/Entertainment, Toys & Games, Pet Supplies, Office & Business Equipment, Food & Drink (paused pending safety review), Free Stuff (`$0`), and Other & Miscellaneous.
- **Category Safety & Policy Controls**: Prohibited goods keyword screening (weapons, explosives, drugs, Rx medicines, tobacco/vapes, counterfeits, live animals) and category-level compliance notices (`food_drink` disabled pending review).
- **Discovery & Intelligent Search**: Search across titles, descriptions, taxonomy breadcrumbs, conditions, cities, and price expressions (`ceramic under $100`, `free furniture`, `apartments for rent kyoto`), plus Condition, City, Price (`Free ($0)`), and Sort filters.
- **Listing Creation, Editing & Multi-Image Upload (`src/features/images/`)**: Cascading searchable category selector, dynamic category-specific attribute fields (international sizing `UK`/`EU`/`US`/`JP`, electronics specs, vehicle mileage/year, property beds/baths/floor area), and up to 10 product photos per listing (JPEG, JPG, PNG, WebP, HEIC/HEIF up to 15 MB) with drag-and-drop, mobile camera capture, client-side WebP resizing/EXIF stripping, reorder & cover photo selection, failed upload retry, swipeable gallery + lightbox, and full listing editing in Seller Studio. Images are currently stored locally in browser IndexedDB (`vylo_local_images_db`) through a separated storage provider abstraction (`imageStorageProvider`) ready for Supabase Storage integration.
- **Recently Viewed & Shopping Bag Preview**: Privacy-controlled Recently Viewed strip (`Clear` / `Pause history`) and a Shopping Bag drawer with dispatch market selector (`US`, `UK`, `EU`, `Japan`) framed honestly as a local reservation preview without live payment processing.

## Development Checklist
- [x] Run unit test suite (`npm test` / `npx vitest run`)
- [x] Verify TypeScript & Vite production build (`npm run build`)
- [x] Run ESLint (`npm run lint`)
- [ ] Connect Supabase Storage (`listing-images/{user_id}/{listing_id}/image-{n}.webp`), backend API, authentication, and payment gateway before production launch
