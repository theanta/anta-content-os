import { supabaseAdmin } from '@/lib/supabase'
import { renderSlideToBuffer, renderSinglePostToBuffer } from '@/lib/slide-renderer'
import { CarouselSlide } from '@/types'

const BUCKET = 'post-images'

async function ensureBucket() {
  const { data: buckets } = await supabaseAdmin.storage.listBuckets()
  if (!buckets?.some((b) => b.name === BUCKET)) {
    await supabaseAdmin.storage.createBucket(BUCKET, { public: true })
  }
}

function publicUrl(path: string): string {
  return supabaseAdmin.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}

export async function renderAndUploadSlides(
  slides: CarouselSlide[],
  postId: string
): Promise<string[]> {
  await ensureBucket()

  return Promise.all(
    slides.map(async (slide) => {
      const buffer = await renderSlideToBuffer(slide, slides.length)
      const path = `posts/${postId}/slide-${slide.slideNumber}.png`
      const { error } = await supabaseAdmin.storage.from(BUCKET).upload(path, buffer, {
        contentType: 'image/png',
        upsert: true,
      })
      if (error) throw new Error(`Upload failed for slide ${slide.slideNumber}: ${error.message}`)
      return publicUrl(path)
    })
  )
}

export async function renderAndUploadSinglePost(
  topic: string,
  caption: string,
  postId: string
): Promise<string> {
  await ensureBucket()

  const buffer = await renderSinglePostToBuffer(topic, caption)
  const path = `posts/${postId}/cover.png`
  const { error } = await supabaseAdmin.storage.from(BUCKET).upload(path, buffer, {
    contentType: 'image/png',
    upsert: true,
  })
  if (error) throw new Error(`Upload failed: ${error.message}`)
  return publicUrl(path)
}
