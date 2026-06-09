import axios, { AxiosError } from 'axios'

const BASE = 'https://graph.facebook.com/v18.0'
const TOKEN = process.env.INSTAGRAM_ACCESS_TOKEN!
const BUSINESS_ID = process.env.INSTAGRAM_BUSINESS_ID!

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function wrapInstagramError(err: unknown, context: string): Error {
  if (err instanceof AxiosError) {
    const igMsg = (err.response?.data as { error?: { message?: string } })?.error?.message
    return new Error(`Instagram API error [${context}]: ${igMsg ?? err.message}`)
  }
  return err instanceof Error ? err : new Error(String(err))
}

export async function postSingleImage(imageUrl: string, caption: string): Promise<string> {
  let containerId: string
  try {
    const { data: container } = await axios.post(`${BASE}/${BUSINESS_ID}/media`, {
      image_url: imageUrl,
      caption,
      access_token: TOKEN,
    })
    containerId = container.id as string
  } catch (err) {
    throw wrapInstagramError(err, 'create media container')
  }

  await sleep(2000)

  try {
    const { data: published } = await axios.post(`${BASE}/${BUSINESS_ID}/media_publish`, {
      creation_id: containerId,
      access_token: TOKEN,
    })
    return published.id as string
  } catch (err) {
    throw wrapInstagramError(err, 'publish media')
  }
}

export async function postCarousel(imageUrls: string[], caption: string): Promise<string> {
  const childIds: string[] = []

  for (const url of imageUrls) {
    try {
      const { data } = await axios.post(`${BASE}/${BUSINESS_ID}/media`, {
        image_url: url,
        is_carousel_item: true,
        access_token: TOKEN,
      })
      childIds.push(data.id as string)
    } catch (err) {
      throw wrapInstagramError(err, `create carousel child for ${url}`)
    }
  }

  let containerId: string
  try {
    const { data: container } = await axios.post(`${BASE}/${BUSINESS_ID}/media`, {
      media_type: 'CAROUSEL',
      children: childIds.join(','),
      caption,
      access_token: TOKEN,
    })
    containerId = container.id as string
  } catch (err) {
    throw wrapInstagramError(err, 'create carousel container')
  }

  await sleep(2000)

  try {
    const { data: published } = await axios.post(`${BASE}/${BUSINESS_ID}/media_publish`, {
      creation_id: containerId,
      access_token: TOKEN,
    })
    return published.id as string
  } catch (err) {
    throw wrapInstagramError(err, 'publish carousel')
  }
}

export async function getPostInsights(
  postId: string
): Promise<{ reach: number; saved: number }> {
  try {
    const { data } = await axios.get(`${BASE}/${postId}/insights`, {
      params: {
        metric: 'reach,saved',
        access_token: TOKEN,
      },
    })

    const metrics: { name: string; values: { value: number }[] }[] = data.data
    const reach = metrics.find((m) => m.name === 'reach')?.values[0]?.value ?? 0
    const saved = metrics.find((m) => m.name === 'saved')?.values[0]?.value ?? 0

    return { reach, saved }
  } catch (err) {
    throw wrapInstagramError(err, 'fetch post insights')
  }
}
