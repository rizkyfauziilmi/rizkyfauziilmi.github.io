import type { MailPlatformId } from "@/lib/mail/platforms"

/** Seeded notification email rendered by the mail app. */
export type MailMessage = {
  id: string
  platformId: MailPlatformId
  subject: string
  preview: string
  greeting: string
  paragraphs: string[]
  bullets?: string[]
  closing: string
  dateLabel: string
  initialRead: boolean
  initialStarred?: boolean
}

/** Preloaded account emails from each supported platform, newest first. */
export const MAIL_MESSAGES: MailMessage[] = [
  {
    id: "github-welcome",
    platformId: "github",
    subject: "Welcome to GitHub, rizkyfauziilmi",
    preview: "Your account is ready. Here is how to start building in public.",
    greeting: "Hi Rizky,",
    paragraphs: [
      "Welcome to GitHub! Your account rizkyfauziilmi is ready. GitHub is where you can host code, collaborate on projects, and share your work with the world.",
      "Start by creating your first repository and adding a README. Your profile is already set up with your avatar and username, so you can begin pushing commits right away.",
    ],
    bullets: [
      "Create a repository for your next project",
      "Personalize your profile README",
      "Explore open source projects and make your first contribution",
    ],
    closing: "— The GitHub Team",
    dateLabel: "Dec 24",
    initialRead: false,
    initialStarred: true,
  },
  {
    id: "linkedin-welcome",
    platformId: "linkedin",
    subject: "Welcome to LinkedIn, Rizky",
    preview: "Complete your profile to connect with your professional network.",
    greeting: "Hi Rizky,",
    paragraphs: [
      "Welcome to LinkedIn! Your profile is the place to share your experience, skills, and the work you are proud of.",
      "Add a profile photo and a short headline so people know what you do. Then start connecting with former teammates, classmates, and people whose work inspires you.",
    ],
    bullets: [
      "Add a profile photo and headline",
      "List your experience, projects, and skills",
      "Follow companies and join conversations in your field",
    ],
    closing: "— The LinkedIn Team",
    dateLabel: "Dec 23",
    initialRead: false,
  },
  {
    id: "instagram-welcome",
    platformId: "instagram",
    subject: "Welcome to Instagram, rizkyfauziilmi",
    preview: "Share photos, stories, and reels with the people who matter.",
    greeting: "Hi rizkyfauziilmi,",
    paragraphs: [
      "Welcome to Instagram! Your account is ready to share moments with friends, family, and communities through photos, stories, and reels.",
      "Follow a few accounts you love and add a profile photo so people can recognize you right away.",
    ],
    bullets: [
      "Add a profile photo and bio",
      "Follow friends and creators you enjoy",
      "Share your first story or post",
    ],
    closing: "— The Instagram Team",
    dateLabel: "Dec 22",
    initialRead: false,
  },
  {
    id: "github-security",
    platformId: "github",
    subject: "Keep your GitHub account secure",
    preview:
      "Review your active sessions and turn on two-factor authentication.",
    greeting: "Hi Rizky,",
    paragraphs: [
      "Your GitHub account security matters. Take a moment to review the devices and applications that can access your account.",
      "Enabling two-factor authentication adds an extra layer of protection the next time you sign in.",
    ],
    bullets: [
      "Turn on two-factor authentication in Settings → Password and authentication",
      "Review active sessions and authorized OAuth apps",
      "Use a unique password and keep recovery codes somewhere safe",
    ],
    closing: "— The GitHub Team",
    dateLabel: "Dec 21",
    initialRead: true,
  },
  {
    id: "linkedin-suggestions",
    platformId: "linkedin",
    subject: "New profile suggestions for you",
    preview: "People and companies you may want to follow this week.",
    greeting: "Hi Rizky,",
    paragraphs: [
      "Your network is growing. Based on your profile and recent activity, we found a few people and companies you may want to connect with.",
      "Visit your network tab to see the full list of suggestions.",
    ],
    closing: "— The LinkedIn Team",
    dateLabel: "Dec 18",
    initialRead: true,
  },
  {
    id: "instagram-profile",
    platformId: "instagram",
    subject: "Make your Instagram profile stand out",
    preview: "Add a bio, profile photo, and links to complete your profile.",
    greeting: "Hi rizkyfauziilmi,",
    paragraphs: [
      "A complete profile helps people know who you are and what to expect from your posts. Take a minute to finish the essentials.",
    ],
    bullets: [
      "Upload a clear profile photo",
      "Write a short bio with a line about yourself",
      "Add links to your portfolio or other profiles",
    ],
    closing: "— The Instagram Team",
    dateLabel: "Dec 17",
    initialRead: true,
  },
]

const MESSAGE_MAP = new Map(
  MAIL_MESSAGES.map((message) => [message.id, message])
)

/** Resolves a seeded message by id. */
export function getMailMessage(id: string | null | undefined) {
  if (!id) return null
  return MESSAGE_MAP.get(id) ?? null
}
