import { Navbar } from "@/components/navbar-client"
import { Hero } from "@/components/hero"
import { FeaturedMovies } from "@/components/featured-movies"
import { RecommendationTypes } from "@/components/recommendation-types"
import { Footer } from "@/components/footer"

export default function Home() {
  return (
    <main className="min-h-screen">
      <Navbar />
      <Hero />
      <FeaturedMovies />
      <RecommendationTypes />
      <Footer />
    </main>
  )
}
