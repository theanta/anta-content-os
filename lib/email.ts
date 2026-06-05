import { Resend } from 'resend'
import { Post } from '@/types'
import { format } from 'date-fns'

const resend = new Resend(process.env.RESEND_API_KEY)

export async function sendPostReminder(post: Post): Promise<void> {
  const scheduledTime = post.scheduledAt
    ? format(new Date(post.scheduledAt), 'MMM d, yyyy @ h:mm a')
    : 'Unknown'

  const captionPreview = post.caption?.slice(0, 140) ?? ''

  await resend.emails.send({
    from: 'onboarding@resend.dev',
    to: process.env.REMINDER_EMAIL ?? 'anadithakur99@gmail.com',
    subject: `⚙️ ANTA — Post in 24hrs: ${post.topic}`,
    html: `
      <div style="background:#06080C;color:#E0EAF5;font-family:monospace;padding:32px;max-width:600px;margin:0 auto;border:1px solid #182030;border-radius:8px;">
        <div style="color:#00FFB2;font-size:18px;font-weight:bold;margin-bottom:24px;">⚙ ANTA OS — Upcoming Post</div>

        <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">
          <tr>
            <td style="color:#3E5570;font-size:12px;padding:8px 0;border-bottom:1px solid #182030;">TOPIC</td>
            <td style="color:#E0EAF5;font-size:14px;padding:8px 0;border-bottom:1px solid #182030;">${post.topic}</td>
          </tr>
          <tr>
            <td style="color:#3E5570;font-size:12px;padding:8px 0;border-bottom:1px solid #182030;">TYPE</td>
            <td style="color:#E0EAF5;font-size:14px;padding:8px 0;border-bottom:1px solid #182030;text-transform:uppercase;">${post.postType}</td>
          </tr>
          <tr>
            <td style="color:#3E5570;font-size:12px;padding:8px 0;border-bottom:1px solid #182030;">SCHEDULED</td>
            <td style="color:#00FFB2;font-size:14px;padding:8px 0;border-bottom:1px solid #182030;">${scheduledTime}</td>
          </tr>
        </table>

        <div style="background:#0B1018;border:1px solid #182030;border-radius:4px;padding:16px;">
          <div style="color:#3E5570;font-size:11px;margin-bottom:8px;">CAPTION PREVIEW</div>
          <div style="color:#E0EAF5;font-size:13px;line-height:1.6;">${captionPreview}${post.caption && post.caption.length > 140 ? '...' : ''}</div>
        </div>

        <div style="margin-top:24px;color:#3E5570;font-size:11px;">anta.build · theanta.com</div>
      </div>
    `,
  })
}
