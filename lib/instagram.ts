import axios from 'axios'

const BASE = 'https://graph.facebook.com/v18.0'
const TOKEN = process.env.INSTAGRAM_ACCESS_TOKEN!
const BUSINESS_ID = process.env.INSTAGRAM_BUSINESS_ID!

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function postSingleImage(imageUrl: string, caption: string): Promise<string> {
  const { data: container } = await axios.post(`${BASE}/${BUSINESS_ID}/media`, {
    image_url: imageUrl,
    caption,
    access_token: TOKEN,
  })

  await sleep(2000)

  const { data: published } = await axios.post(`${BASE}/${BUSINESS_ID}/media_publish`, {
    creation_id: container.id,
    access_token: TOKEN,
  })

  return published.id as string
}

export async function postCarousel(imageUrls: string[], caption: string): Promise<string> {
  const childIds: string[] = []

  for (const url of imageUrls) {
    const { data } = await axios.post(`${BASE}/${BUSINESS_ID}/media`, {
      image_url: url,
      is_carousel_item: true,
      access_token: TOKEN,
    })
    childIds.push(data.id as string)
  }

  const { data: container } = await axios.post(`${BASE}/${BUSINESS_ID}/media`, {
    media_type: 'CAROUSEL',
    children: childIds.join(','),
    caption,
    access_token: TOKEN,
  })

  await sleep(2000)

  const { data: published } = await axios.post(`${BASE}/${BUSINESS_ID}/media_publish`, {
    creation_id: container.id,
    access_token: TOKEN,
  })

  return published.id as string
}

export async function getPostInsights(
  postId: string
): Promise<{ reach: number; saved: number }> {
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
}
