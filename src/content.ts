// All the text on the site lives here. Edit this file to change what it says.

export interface Project {
  title: string
  summary: string
  tech?: string[]
  links?: { label: string; url: string }[]
}

export interface Job {
  period: string
  title: string
  company: string
  points?: string[]
}

export const profile = {
  name: 'Aman Aggarwal',
  headline: 'Software engineer in Pune, working at Cybage since 2021',
  intro: 'I trained in electronics, moved into software through C-DAC, and now work as a front-end engineer.',
  email: 'amanaggarwal044@gmail.com',
  linkedin: 'https://www.linkedin.com/in/aman-aggarwal-452803120/',
  location: 'Pune, Maharashtra, India',
}

// Add your own projects here. The cards line up side by side on their own.
export const projects: Project[] = [
  {
    title: 'Snip It, a Chrome extension',
    summary:
      'I built this screenshot and screen recording tool with Claude and published it. It stitches a scrolling page into one image, records the screen while you switch tabs, and has built-in editors to mark up images and trim or caption video. Captures stay on your computer unless you choose to save them to Google Drive.',
    links: [
      {
        label: 'See it in the Chrome Web Store',
        url: 'https://chromewebstore.google.com/detail/snip-it-scroll-screenshot/ieofdicfgkhhmonpnmbjbbnhfaooaikl',
      },
    ],
  },
  {
    title: 'Zipline business app',
    summary:
      'My own project, for a zipline whose owner is away from the site and where the network is poor. Workers record the day and upload their entries once they are back at their quarters. The app then works out the earnings and emails daily, weekly, monthly and yearly reports. Workers can only add entries, while the owner has full access.',
    tech: ['AppSheet'],
  },
  {
    title: 'Custom web components for a Cybage client',
    summary:
      "I build carousels, side menus, filters, cards, headers and forms for the client's CMS-driven web pages, and write the Python that prepares CMS data for the templates. Each component goes to a staging site first and is then released to production.",
    tech: ['HTML', 'SCSS', 'JavaScript', 'TypeScript', 'Python', 'Jinja'],
  },
]

export const aiNote = {
  title: 'Building with Claude',
  paragraphs: [
    'I built Snip It with Claude, the AI model from Anthropic, and took it all the way to a listing in the Chrome Web Store.',
    'At Cybage I also use AI coding agents in development work. I have learned RAG and LangChain, and agentic projects of my own come next.',
  ],
}

export const jobs: Job[] = [
  {
    period: 'July 2021 to present',
    title: 'Software Engineer',
    company: 'Cybage Software, India',
    points: [
      'Front-end engineering with HTML, CSS, SCSS, JavaScript and TypeScript',
      'Python in the data access (DAO) layer, fetching CMS data and reshaping it before it reaches the templates',
      'Page templates in Jinja, with content managed through CMS portals',
      'Changes tracked in Git and put through code review in Gerrit',
      'AI coding agents used in development work',
      'Limited hands-on exposure to Google Cloud',
    ],
  },
  { period: 'May to October 2018', title: 'US IT Recruiter', company: 'OKAYA INFOCOM, Noida' },
  {
    period: 'July 2016 to January 2017',
    title: 'Product Delivery Executive',
    company: 'Innovar Digital Private Limited, Noida',
  },
]

export const skills: { level: string; items: string[] }[] = [
  { level: 'Front end', items: ['HTML', 'CSS', 'SCSS', 'JavaScript', 'TypeScript'] },
  { level: 'Python and templates', items: ['Python', 'Jinja'] },
  { level: 'Tools', items: ['Git', 'Gerrit', 'CMS portals', 'AI coding agents'] },
  { level: 'AI, learned', items: ['RAG', 'LangChain'] },
  { level: 'AI, familiar with', items: ['Agentic workflows', 'Orchestration', 'MCP'] },
  { level: 'Low-code and automation', items: ['AppSheet', 'Google Apps Script', 'Spreadsheet automation'] },
  { level: 'Working knowledge, outside my Cybage role', items: ['React', 'Angular', 'AngularJS', 'Express.js', 'JWT'] },
  { level: 'Recently learned', items: ['Docker', 'GitHub Actions'] },
  { level: 'Learning now', items: ['AWS deployment'] },
  { level: 'Early exposure', items: ['Android apps', 'Google Cloud'] },
]

export const education = [
  { title: 'C-DAC ACTS, Pune', detail: 'September 2020 to June 2021' },
  {
    title: 'BTech, Electronics and Communications Engineering',
    detail: 'NCCE Technical Campus, 2012 to 2016',
  },
]
