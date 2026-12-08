import { prisma } from "@/app/lib/prisma";
import Link from "next/link";
import Topbar from "@/app/components/layout/Topbar";
import Navbar from "@/app/components/layout/Navbar";
import Footer from "@/app/components/layout/Footer";
import HeroSection from "@/app/components/home/HeroCarousel";
import WhoIsWhoSection, { ProfileCard, CategoryCard } from "@/app/components/home/WhoisWhoSection";
import BusinessSection, { BizCard } from "@/app/components/home/BusinessSection";
import ProductsSection, { ProductCard } from "@/app/components/home/ProductsSection";
import PrideTVSection, { VideoCard } from "@/app/components/home/PrideTVSection";
import SponsorsSection from "@/app/components/home/SponsorsSection";
import AdSlot from "@/app/components/ads/AdSlot";

export const dynamic = 'force-dynamic'

const PRODUCT_CATEGORY_NAMES: Record<number, string> = {
  1: "Food & Agriculture", 2: "Textiles & Clothing", 3: "Handicrafts",
  4: "Sports Goods", 5: "Leather Goods", 6: "Jewellery & Gems",
  7: "Surgical Instruments", 8: "Ceramics & Pottery", 9: "Rugs & Carpets", 10: "Technology",
};

function resolveImage(image: string | null | undefined): string | null {
  if (!image) return null;
  if (image.startsWith("http")) return image;
  if (image.startsWith("/")) return image;
  if (image.startsWith("uploads/")) return `/${image}`;
  return `/uploads/${image}`;
}

function mapToProfileCard(r: {
  id: number; title: string | null; Profession: string | null;
  City: string | null; Country: string | null; image: string | null;
  shortdesc: string | null; categoryid: number | null;
}): ProfileCard {
  return {
    id: r.id, title: r.title ?? "", Profession: r.Profession,
    City: r.City, Country: r.Country, image: resolveImage(r.image),
    shortdesc: r.shortdesc ?? "", categoryid: r.categoryid ?? null, categoryname: null,
  };
}

function getDayIndex(length: number): number {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((now.getTime() - start.getTime()) / 86400000);
  return dayOfYear % length;
}

export default async function HomePage() {
  // Single query for all hall of fame data
  const SELECT = {
    id: true, title: true, Profession: true, City: true,
    Country: true, image: true, shortdesc: true, categoryid: true,
  }

  const [
    allFeaturedProfiles,
    allProfiles,
    cats,
    bizFeatured,
    productsFeatured,
    videos,
    news,
    userStories,
    hpSections,
  ] = await Promise.all([
    prisma.hallOfFame.findMany({ where: { feature: 1, status: 1 }, orderBy: { id: 'asc' }, select: SELECT }),
    prisma.hallOfFame.findMany({ where: { status: 1 }, orderBy: { id: 'desc' }, take: 100, select: SELECT }),
    prisma.hallCategory.findMany({ where: { status: 1 } }),
    prisma.business.findMany({ where: { status: 1, feature: 1 }, orderBy: { id: 'asc' }, select: { id: true, company_name: true, shortdesc: true, city: true, country: true, image: true, category_id: true } }),
    prisma.pakProduct.findMany({ where: { status: 1, feature: 1 }, orderBy: { id: 'asc' }, select: { id: true, title: true, City: true, image: true, shortdesc: true, categoryid: true } }),
    prisma.video.findMany({ where: { status: 'active' }, orderBy: { views: 'desc' }, take: 8 }),
    prisma.latestNews.findMany({ where: { status: 1 }, orderBy: { date_time: 'desc' }, take: 3 }),
    prisma.userStory.findMany({ where: { status: 'approved' }, orderBy: { createdAt: 'desc' }, take: 3, select: { id: true, title: true, shortdesc: true, authorName: true, image: true, createdAt: true } }),
    prisma.homepageContent.findMany(),
  ])

  // Homepage content
  const content: Record<string, Record<string, string>> = {}
  for (const s of hpSections) content[s.section] = s.content as Record<string, string>
  function hp(section: string, key: string, fallback: string): string {
    return content[section]?.[key] ?? fallback
  }

  // Profile of the day + featured 6 from single query
  const potdIndex = allFeaturedProfiles.length > 0 ? getDayIndex(allFeaturedProfiles.length) : 0
  const profileOfTheDay = allFeaturedProfiles.length > 0 ? mapToProfileCard(allFeaturedProfiles[potdIndex]) : null
  const featuredProfiles: ProfileCard[] = []
  for (let i = 1; i <= Math.min(6, allFeaturedProfiles.length - 1); i++) {
    const r = allFeaturedProfiles[(potdIndex + i) % allFeaturedProfiles.length]
    if (r) featuredProfiles.push(mapToProfileCard(r))
  }

  // Profiles + categories
  const profiles = allProfiles.map(mapToProfileCard)
  const categories: CategoryCard[] = cats
    .map((c) => ({ categoryid: c.categoryid, categoryname: c.categoryname, count: allProfiles.filter((r) => r.categoryid === c.categoryid).length }))
    .filter((c) => c.count > 0)

  // Businesses
  const bizList = bizFeatured.length > 0 ? bizFeatured : await prisma.business.findMany({ where: { status: 1 }, orderBy: { id: 'desc' }, take: 6, select: { id: true, company_name: true, shortdesc: true, city: true, country: true, image: true, category_id: true } })
  const bizStartIdx = bizList.length > 0 ? (getDayIndex(bizList.length) * 6) % bizList.length : 0
  const bizs: BizCard[] = Array.from({ length: Math.min(6, bizList.length) }, (_, i) => bizList[(bizStartIdx + i) % bizList.length]).map((r) => ({
    id: r.id, company_name: r.company_name, shortdesc: r.shortdesc,
    city: r.city, country: r.country, image: resolveImage(r.image || null),
  }))

  // Products
  const prodList = productsFeatured.length > 0 ? productsFeatured : await prisma.pakProduct.findMany({ where: { status: 1 }, orderBy: { id: 'desc' }, take: 6, select: { id: true, title: true, City: true, image: true, shortdesc: true, categoryid: true } })
  const prodStartIdx = prodList.length > 0 ? (getDayIndex(prodList.length) * 6) % prodList.length : 0
  const products: ProductCard[] = Array.from({ length: Math.min(6, prodList.length) }, (_, i) => prodList[(prodStartIdx + i) % prodList.length]).map((r) => ({
    id: r.id, title: r.title, city: r.City,
    image: r.image && r.image.trim() !== '' ? resolveImage(r.image) : null,
    shortdesc: (r.shortdesc as string) ?? '', categoryid: r.categoryid,
    category: PRODUCT_CATEGORY_NAMES[r.categoryid],
  }))

  // Videos
  const videoCards: VideoCard[] = videos.map((r) => ({
    video_id: Number(r.video_id), title: r.title, thumb_url: r.thumb_url,
    featured: r.featured, views: Number(r.views), video_embed_code: r.video_embed_code, category: r.category,
  }))

  // News
  const newsCards = news.map((r) => ({ id: r.id, title: r.title, shortdesc: r.shortdesc, smallimage: r.smallimage ? resolveImage(r.smallimage) : null, date_time: r.date_time }))

  // Stories
  const storyCards = userStories.map((r) => ({ ...r, image: r.image ? resolveImage(r.image) : null }))

  return (
    <>
      <Topbar />
      <Navbar />
      <main>
        <HeroSection
          heading={hp('hero', 'heading', '')}
          subtext={hp('hero', 'subtext', '')}
          image={hp('hero', 'image', '')}
        />
        <AdSlot slot="home_top" section />
        {profiles.length > 0 && (
          <WhoIsWhoSection
            profiles={profiles}
            categories={categories}
            featuredProfiles={featuredProfiles}
            profileOfTheDay={profileOfTheDay}
          />
        )}
        <AdSlot slot="home_middle" section />
        <ProductsSection products={products} />
        <BusinessSection businesses={bizs} />

        {newsCards.length > 0 && (
          <section className="py-12 bg-mint border-t sm:py-16 lg:py-20 border-sage/60">
            <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
              <div className="flex items-end justify-between gap-4 mb-8">
                <div>
                  <p className="text-[11px] font-bold tracking-[.16em] uppercase text-slate mb-2 font-body">Updates</p>
                  <h2 className="font-display text-2xl sm:text-3xl lg:text-[38px] font-bold text-green leading-tight">Discussion Forum</h2>
                  <div className="w-12 h-[3px] bg-leaf mt-3 rounded" />
                </div>
                <Link href="/discussion-forum" className="text-[13px] font-semibold text-leaf-dark no-underline flex items-center gap-1.5 hover:gap-3 transition-all font-body whitespace-nowrap">View All →</Link>
              </div>
              <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {newsCards.map((item) => (
                  <Link key={item.id} href={`/discussion-forum/${item.id}`} className="no-underline group">
                    <div className="w-full overflow-hidden rounded-lg" style={{ aspectRatio: "600/350" }}>
                      {item.smallimage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.smallimage} alt={item.title} className="object-top w-full h-full transition-transform duration-300 rounded-lg object-cover group-hover:scale-105" />
                      ) : (
                        <div className="flex items-center justify-center w-full h-full bg-green/10">
                          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-green/40">
                            <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" />
                          </svg>
                        </div>
                      )}
                    </div>
                    <div className="mt-3">
                      <p className="text-[10px] font-bold tracking-[.12em] uppercase text-slate font-body mb-1.5">{new Date(item.date_time).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p>
                      <h3 className="mb-1 text-base font-bold leading-snug transition-colors font-display text-green group-hover:text-leaf-dark line-clamp-2">{item.title}</h3>
                      {item.shortdesc && <p className="text-xs leading-relaxed text-ink-muted font-body line-clamp-2">{item.shortdesc}</p>}
                      <p className="text-[11px] font-semibold text-leaf-dark font-body mt-2">Read more →</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {storyCards.length > 0 && (
          <section className="py-12 border-t bg-cream sm:py-16 lg:py-20 border-border">
            <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
              <div className="flex items-end justify-between gap-4 mb-8">
                <div>
                  <p className="text-[11px] font-bold tracking-[.16em] uppercase text-slate mb-2 font-body">Community</p>
                  <h2 className="font-display text-2xl sm:text-3xl lg:text-[38px] font-bold text-green leading-tight">Your Stories</h2>
                  <div className="w-12 h-[3px] bg-leaf mt-3 rounded" />
                </div>
                <Link href="/your-stories" className="text-[13px] font-semibold text-leaf-dark no-underline flex items-center gap-1.5 hover:gap-3 transition-all font-body whitespace-nowrap">View All →</Link>
              </div>
              <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {storyCards.map((story) => (
                  <Link key={story.id} href={`/your-stories/${story.id}`} className="no-underline group">
                    <div className="w-full overflow-hidden rounded-lg" style={{ aspectRatio: "600/350" }}>
                      {story.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={story.image} alt={story.title} className="object-top w-full h-full transition-transform duration-300 rounded-lg object-cover group-hover:scale-105" />
                      ) : (
                        <div className="flex items-center justify-center w-full h-full bg-green/10">
                          <span className="text-4xl font-bold font-display text-green/30">{story.title.charAt(0)}</span>
                        </div>
                      )}
                    </div>
                    <div className="mt-3">
                      <p className="text-[10px] font-bold tracking-[.12em] uppercase text-slate font-body mb-1.5">By {story.authorName} · {new Date(story.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p>
                      <h3 className="mb-1 text-base font-bold leading-snug transition-colors font-display text-green group-hover:text-leaf-dark line-clamp-2">{story.title}</h3>
                      {story.shortdesc && <p className="text-xs leading-relaxed text-ink-muted font-body line-clamp-2">{story.shortdesc}</p>}
                      <p className="text-[11px] font-semibold text-leaf-dark font-body mt-2">Read more →</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        <PrideTVSection videos={videoCards} comingSoon={videoCards.length === 0} />
        <SponsorsSection />
        {/* Our Partners: sponsor logos just above the footer */}
        <AdSlot slot="footer_showcase" section />
      </main>
      <Footer />
      {/* Sponsor banner below the footer */}
      <AdSlot slot="footer_banner" section />
    </>
  )
}