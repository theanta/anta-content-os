import { ImageResponse } from 'next/og'
import { CarouselSlide } from '@/types'

const SIZE = 1080

export async function renderSlideToBuffer(
  slide: CarouselSlide,
  totalSlides: number
): Promise<ArrayBuffer> {
  const titleSize = slide.title.length > 45 ? 52 : 64

  const response = new ImageResponse(
    (
      <div
        style={{
          width: SIZE,
          height: SIZE,
          background: '#06080C',
          display: 'flex',
          flexDirection: 'column',
          padding: '80px',
          position: 'relative',
        }}
      >
        {/* Accent bar */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '4px',
            background: '#00FFB2',
          }}
        />

        {/* Slide counter */}
        <div style={{ display: 'flex', marginBottom: '56px' }}>
          <span
            style={{
              fontSize: '14px',
              color: '#00FFB2',
              letterSpacing: '0.18em',
              fontFamily: 'monospace',
            }}
          >
            {String(slide.slideNumber).padStart(2, '0')} / {String(totalSlides).padStart(2, '0')}
          </span>
        </div>

        {/* Main content */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              fontSize: titleSize,
              fontWeight: 700,
              color: '#E0EAF5',
              lineHeight: 1.15,
              marginBottom: '36px',
            }}
          >
            {slide.title}
          </div>

          {slide.body ? (
            <div
              style={{
                fontSize: '26px',
                color: '#3E5570',
                lineHeight: 1.65,
                maxWidth: '860px',
              }}
            >
              {slide.body}
            </div>
          ) : null}
        </div>

        {/* Brand footer */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ width: '48px', height: '1px', background: '#182030' }} />
          <span
            style={{
              fontSize: '13px',
              color: '#3E5570',
              letterSpacing: '0.22em',
              fontFamily: 'monospace',
            }}
          >
            @ANTA.BUILD
          </span>
          <div style={{ width: '48px', height: '1px', background: '#182030' }} />
        </div>
      </div>
    ),
    { width: SIZE, height: SIZE }
  )

  return response.arrayBuffer()
}

export async function renderSinglePostToBuffer(
  topic: string,
  caption: string
): Promise<ArrayBuffer> {
  const titleSize = topic.length > 50 ? 52 : 68
  const hook = caption.split('\n')[0] ?? ''

  const response = new ImageResponse(
    (
      <div
        style={{
          width: SIZE,
          height: SIZE,
          background: '#06080C',
          display: 'flex',
          flexDirection: 'column',
          padding: '80px',
          position: 'relative',
        }}
      >
        {/* Accent bar */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '4px',
            background: '#00FFB2',
          }}
        />

        {/* Label */}
        <div style={{ display: 'flex', marginBottom: '56px' }}>
          <span
            style={{
              fontSize: '13px',
              color: '#00FFB2',
              letterSpacing: '0.22em',
              fontFamily: 'monospace',
            }}
          >
            ANTA / AI + AUTOMATION
          </span>
        </div>

        {/* Main content */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              fontSize: titleSize,
              fontWeight: 700,
              color: '#E0EAF5',
              lineHeight: 1.15,
              marginBottom: '36px',
            }}
          >
            {topic}
          </div>

          {hook ? (
            <div
              style={{
                fontSize: '24px',
                color: '#3E5570',
                lineHeight: 1.6,
                maxWidth: '840px',
              }}
            >
              {hook}
            </div>
          ) : null}
        </div>

        {/* Brand footer */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ width: '48px', height: '1px', background: '#182030' }} />
          <span
            style={{
              fontSize: '13px',
              color: '#3E5570',
              letterSpacing: '0.22em',
              fontFamily: 'monospace',
            }}
          >
            @ANTA.BUILD
          </span>
          <div style={{ width: '48px', height: '1px', background: '#182030' }} />
        </div>
      </div>
    ),
    { width: SIZE, height: SIZE }
  )

  return response.arrayBuffer()
}
