import Link from "next/link"
import Image from "next/image"
import { Card, CardContent } from "@/components/ui/card"

export function FindMoviesSection() {
  return (
    <section className="py-12 bg-gray-50 dark:bg-gray-900">
      <div className="container px-4 md:px-6">
        <div className="flex flex-col items-center justify-center space-y-4 text-center">
          <div className="space-y-2">
            <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">Find Movies Your Way</h2>
            <p className="max-w-[900px] text-gray-500 md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed dark:text-gray-400">
              Discover movies tailored to your preferences with our personalized recommendation methods
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
          <Link href="/mood" className="block">
            <Card className="overflow-hidden h-full transition-all hover:shadow-lg">
              <div className="relative h-48">
                <Image
                  src="/vibrant-mood-spectrum.png"
                  alt="Mood-based recommendations"
                  fill
                  className="object-cover"
                />
              </div>
              <CardContent className="p-6">
                <h3 className="text-xl font-bold mb-2">Mood-Based</h3>
                <p className="text-gray-500 dark:text-gray-400">
                  Find movies that match your current mood and emotional state
                </p>
              </CardContent>
            </Card>
          </Link>
          <Link href="/recommendations" className="block">
            <Card className="overflow-hidden h-full transition-all hover:shadow-lg">
              <div className="relative h-48">
                <Image
                  src="/personalized-movie-night.png"
                  alt="Personalized recommendations"
                  fill
                  className="object-cover"
                />
              </div>
              <CardContent className="p-6">
                <h3 className="text-xl font-bold mb-2">Personalized</h3>
                <p className="text-gray-500 dark:text-gray-400">
                  Get recommendations based on your ratings and viewing history
                </p>
              </CardContent>
            </Card>
          </Link>
          <Link href="/story" className="block">
            <Card className="overflow-hidden h-full transition-all hover:shadow-lg">
              <div className="relative h-48">
                <Image
                  src="/cinematic-story-path.png"
                  alt="Story-based recommendations"
                  fill
                  className="object-cover"
                />
              </div>
              <CardContent className="p-6">
                <h3 className="text-xl font-bold mb-2">Story-Based</h3>
                <p className="text-gray-500 dark:text-gray-400">
                  Embark on a cinematic journey with our story-driven recommendations
                </p>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
    </section>
  )
}
