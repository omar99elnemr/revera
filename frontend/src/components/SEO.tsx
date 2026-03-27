import { useEffect } from 'react'

interface SEOProps {
  title: string
  description?: string
  ogTitle?: string
  ogDescription?: string
  ogImage?: string
  noIndex?: boolean
}

/**
 * SEO component for setting meta tags on public-facing pages.
 * Uses document.head manipulation since React doesn't have built-in head management.
 */
export function SEO({ title, description, ogTitle, ogDescription, ogImage, noIndex }: SEOProps) {
  useEffect(() => {
    // Title
    document.title = title ? `${title} | RESERVA` : 'RESERVA — Restaurant Reservations'

    // Meta description
    setMeta('description', description || 'Book your table at premium restaurants with RESERVA.')

    // Open Graph
    setMeta('og:title', ogTitle || title, 'property')
    setMeta('og:description', ogDescription || description || 'Book your table at premium restaurants with RESERVA.', 'property')
    setMeta('og:type', 'website', 'property')

    if (ogImage) {
      setMeta('og:image', ogImage, 'property')
    }

    // Robots
    if (noIndex) {
      setMeta('robots', 'noindex, nofollow')
    }

    return () => {
      // Cleanup — reset to default title on unmount
      document.title = 'RESERVA'
    }
  }, [title, description, ogTitle, ogDescription, ogImage, noIndex])

  return null
}

function setMeta(name: string, content: string, attr: 'name' | 'property' = 'name') {
  let element = document.querySelector(`meta[${attr}="${name}"]`) as HTMLMetaElement | null
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attr, name)
    document.head.appendChild(element)
  }
  element.content = content
}
