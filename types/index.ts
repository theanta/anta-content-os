export type Platform = 'instagram' | 'linkedin'

export type PostType = 'carousel' | 'reel' | 'single' | 'text_post' | 'article'

export type PostStatus = 'draft' | 'approved' | 'scheduled' | 'posted'

export interface CarouselSlide {
  slideNumber: number
  title: string
  body: string
  imageUrl?: string
}

export interface Post {
  id: string
  topic: string
  caption: string
  hashtags: string[]
  carouselSlides: CarouselSlide[]
  reelScript: string
  postType: PostType
  platform: Platform
  status: PostStatus
  scheduledAt: Date | null
  postedAt: Date | null
  instagramPostId: string | null
  reach: number
  saves: number
  followsGained: number
  createdAt: Date
}

export interface Trend {
  id: string
  title: string
  source: string
  url?: string
  summary?: string
  relevanceScore: number
  fetchedAt: Date
}

export interface ContentSuggestion {
  id: string
  angle: string
  whyTrending: string
  recommendedPostType: PostType
  hookSentence: string
  relevanceScore: number
  platform?: Platform
}

export interface GeneratedContent {
  caption: string
  hashtags: string[]
  carouselSlides: CarouselSlide[]
  reelScript: string
  postType: PostType
  platform: Platform
}
