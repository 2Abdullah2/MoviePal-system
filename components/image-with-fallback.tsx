"use client"

import { useState } from "react"
import Image from "next/image"
import { formatPosterUrl } from "@/lib/image-utils"

interface Movie {
  id?: number | string
  title?: string
  posterPath?: string
}

interface ImageWithFallbackProps {
  movie?: Movie
  fill?: boolean
  sizes?: string
  className?: string
  alt?: string
  src?: string
  fallbackSrc?: string
  width?: number
  height?: number
}

export function ImageWithFallback({
  movie,
  fill = false,
  sizes,
  className,
  alt,
  src,
  fallbackSrc,
  width,
  height,
}: ImageWithFallbackProps) {
  const [error, setError] = useState(false)

  // Get movie details
  const title = movie?.title || "Movie"
  const posterPath = src || movie?.posterPath || ""

  // Generate fallback URL
  const fallback =
    fallbackSrc || `/placeholder.svg?height=${height || 300}&width=${width || 200}&query=${encodeURIComponent(title)}`

  // Use the image utility to format the poster URL
  const imageUrl = error ? fallback : formatPosterUrl(posterPath, title)

  // Common image props
  const imageProps = {
    alt: alt || title,
    className: className || "object-cover",
    onError: () => setError(true),
    sizes: sizes || "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw",
  }

  // Return the appropriate Image component based on whether fill is true or dimensions are provided
  if (fill) {
    return <Image src={imageUrl || "/placeholder.svg"} fill {...imageProps} />
  }

  return <Image src={imageUrl || "/placeholder.svg"} width={width || 200} height={height || 300} {...imageProps} />
}
