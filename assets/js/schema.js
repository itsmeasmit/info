// One description of every piece of content on the site.
// The admin panel builds its forms from this file, and the database
// tables in supabase/schema.sql use the same field names.

export const SERVICE_ICONS = {
  layout: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11"/>',
  pen: '<path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.6 7.6"/><circle cx="11" cy="11" r="2"/>',
  film: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M7 4v16M17 4v16M2 9h5M2 15h5M17 9h5M17 15h5"/>',
  megaphone: '<path d="M3 10v4h4l6 5V5L7 10H3z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19.5 5.5a9 9 0 0 1 0 13"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><path d="M9 9.5h.01M15 9.5h.01"/>',
  printer: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
  camera: '<path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="4"/>',
  code: '<path d="M16 18l6-6-6-6M8 6l-6 6 6 6"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.5-.8 1.5-1.5 0-.4-.2-.8-.4-1.1-.3-.3-.4-.6-.4-1 0-.8.7-1.4 1.5-1.4H16a5 5 0 0 0 5-5c0-4.4-4-8-9-8z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="14.5" cy="7" r="1"/>',
  brand: '<path d="M12 3l2.5 5.5L20 11l-5.5 2.5L12 19l-2.5-5.5L4 11l5.5-2.5z"/>'
};

export const SOCIAL_PLATFORMS = {
  facebook: 'Facebook', instagram: 'Instagram', linkedin: 'LinkedIn', github: 'GitHub',
  x: 'X', tiktok: 'TikTok', youtube: 'YouTube', behance: 'Behance', dribbble: 'Dribbble',
  website: 'Website', other: 'Other'
};

export const COLLECTIONS = {
  projects: {
    label: 'Projects', singular: 'project',
    hint: 'Case studies of your app and web design work. Featured projects get a large layout.',
    titleKey: 'title', subtitle: (i) => [i.role, i.year].filter(Boolean).join(', '), imageKey: 'cover_url',
    fields: [
      { key: 'title', label: 'Project name', type: 'text', required: true },
      { key: 'summary', label: 'One-line summary', type: 'text', help: 'Shown under the project name.' },
      { key: 'description', label: 'Case study', type: 'textarea', rows: 8, help: 'Shown on the project page. Leave an empty line between paragraphs.' },
      { key: 'cover_url', label: 'Cover image', type: 'image', help: 'A screenshot or mockup. Landscape (16:10) looks best.' },
      { key: 'images', label: 'Project page images', type: 'images', help: 'Screens, mockups and details shown on the project page.' },
      { key: 'role', label: 'Your role', type: 'text', placeholder: 'UI/UX design' },
      { key: 'tags', label: 'Tags', type: 'tags', help: 'Separate tags with commas.' },
      { key: 'year', label: 'Year', type: 'text', placeholder: '2025' },
      { key: 'link_url', label: 'Link', type: 'url', placeholder: 'https://www.figma.com/…' },
      { key: 'link_label', label: 'Link text', type: 'text', placeholder: 'View in Figma' },
      { key: 'featured', label: 'Show as a large featured project', type: 'checkbox' }
    ]
  },
  gallery: {
    label: 'Gallery', singular: 'design',
    hint: 'Your graphic design work: banners, posters, social posts. Visitors can filter by category.',
    titleKey: 'title', subtitle: (i) => [i.category, i.client].filter(Boolean).join(', '), imageKey: 'image_url',
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true },
      { key: 'image_url', label: 'Image', type: 'image', required: true },
      { key: 'category', label: 'Category', type: 'text', suggestions: ['Festival greetings', 'Event banners', 'Social media', 'Branding', 'Print'], help: 'Designs with the same category are grouped in the filter.' },
      { key: 'client', label: 'Client', type: 'text' },
      { key: 'year', label: 'Year', type: 'text' }
    ]
  },
  services: {
    label: 'Services', singular: 'service',
    hint: 'What people can hire you for.',
    titleKey: 'title', subtitle: (i) => i.description,
    fields: [
      { key: 'title', label: 'Service', type: 'text', required: true },
      { key: 'description', label: 'Description', type: 'textarea', rows: 3 },
      { key: 'icon', label: 'Icon', type: 'icon' },
      { key: 'link_url', label: 'Link (optional)', type: 'url' },
      { key: 'link_label', label: 'Link text', type: 'text', placeholder: 'Learn more' }
    ]
  },
  skills: {
    label: 'Skills', singular: 'skill',
    hint: 'Tools and skills, grouped by category on the site.',
    titleKey: 'name', subtitle: (i) => i.category,
    fields: [
      { key: 'name', label: 'Skill or tool', type: 'text', required: true },
      { key: 'category', label: 'Category', type: 'text', suggestions: ['Design', 'Video', 'Web', 'Other'] }
    ]
  },
  experience: {
    label: 'Experience', singular: 'job',
    hint: 'Jobs and freelance work. Put the most recent first.',
    titleKey: 'role', subtitle: (i) => [i.company, range(i)].filter(Boolean).join(', '),
    fields: [
      { key: 'role', label: 'Job title', type: 'text', required: true },
      { key: 'company', label: 'Company', type: 'text' },
      { key: 'start', label: 'Start', type: 'text', placeholder: '2022', half: true },
      { key: 'end', label: 'End', type: 'text', placeholder: 'Present', half: true },
      { key: 'location', label: 'Location', type: 'text' },
      { key: 'description', label: 'What you did', type: 'textarea', rows: 5 },
      { key: 'link_url', label: 'Company website', type: 'url' }
    ]
  },
  education: {
    label: 'Education', singular: 'qualification',
    hint: 'Degrees and schools. Put the most recent first.',
    titleKey: 'degree', subtitle: (i) => [i.school, range(i)].filter(Boolean).join(', '),
    fields: [
      { key: 'degree', label: 'Degree or programme', type: 'text', required: true },
      { key: 'school', label: 'School or college', type: 'text' },
      { key: 'location', label: 'Location', type: 'text' },
      { key: 'start', label: 'Start', type: 'text', half: true },
      { key: 'end', label: 'End', type: 'text', half: true },
      { key: 'description', label: 'Notes', type: 'textarea', rows: 3 }
    ]
  },
  events: {
    label: 'Community', singular: 'event',
    hint: 'Hackathons, events you organized, volunteering and talks.',
    titleKey: 'title', subtitle: (i) => [i.role, i.date_text].filter(Boolean).join(', '), imageKey: 'image_url',
    fields: [
      { key: 'title', label: 'Event', type: 'text', required: true },
      { key: 'role', label: 'Your part', type: 'select', options: ['Participated', 'Organized', 'Volunteered', 'Won', 'Spoke', 'Mentored'] },
      { key: 'date_text', label: 'Date', type: 'text', placeholder: '10–11 Dec 2022' },
      { key: 'organizer', label: 'Organized by', type: 'text' },
      { key: 'description', label: 'Description', type: 'textarea', rows: 4 },
      { key: 'image_url', label: 'Photo (optional)', type: 'image' },
      { key: 'link_url', label: 'Link (optional)', type: 'url' }
    ]
  },
  testimonials: {
    label: 'Testimonials', singular: 'testimonial',
    hint: 'Real quotes from clients or teammates. The section is hidden until you add one.',
    titleKey: 'name', subtitle: (i) => [i.role, i.company].filter(Boolean).join(', '), imageKey: 'photo_url',
    fields: [
      { key: 'quote', label: 'What they said', type: 'textarea', rows: 4, required: true },
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'role', label: 'Role', type: 'text', placeholder: 'Founder' },
      { key: 'company', label: 'Company or club', type: 'text' },
      { key: 'photo_url', label: 'Photo (optional)', type: 'image' },
      { key: 'link_url', label: 'Link (optional)', type: 'url' }
    ]
  },
  stats: {
    label: 'Stats', singular: 'stat',
    hint: 'Big numbers that count up on the home page, like years of experience or projects finished.',
    titleKey: 'label', subtitle: (i) => `${i.value || ''}${i.suffix || ''}`,
    fields: [
      { key: 'value', label: 'Number', type: 'text', required: true, placeholder: '50', help: 'Digits only. It counts up from zero.' },
      { key: 'suffix', label: 'After the number', type: 'text', placeholder: '+' },
      { key: 'label', label: 'Label', type: 'text', required: true, placeholder: 'Projects delivered' }
    ]
  },
  socials: {
    label: 'Social links', singular: 'link',
    hint: 'Shown in the contact section.',
    titleKey: 'platform', subtitle: (i) => i.url, display: (i) => SOCIAL_PLATFORMS[i.platform] || i.platform,
    fields: [
      { key: 'platform', label: 'Platform', type: 'select', options: Object.keys(SOCIAL_PLATFORMS), optionLabels: SOCIAL_PLATFORMS, required: true },
      { key: 'url', label: 'Profile link', type: 'url', required: true },
      { key: 'label', label: 'Custom label (optional)', type: 'text', help: 'Leave empty to show the platform name.' }
    ]
  }
};

export const SETTINGS_GROUPS = [
  {
    title: 'Hero', fields: [
      { key: 'name', label: 'Your name', type: 'text', required: true },
      { key: 'greeting', label: 'Greeting', type: 'text', help: 'Small line above your name.' },
      { key: 'role', label: 'What you do', type: 'text' },
      { key: 'intro', label: 'Short introduction', type: 'textarea', rows: 3 },
      { key: 'tagline', label: 'Loading screen line', type: 'text', help: 'Shown while the site loads.' },
      { key: 'photo_url', label: 'Photo', type: 'image' },
      { key: 'freelance', label: 'Show that I\'m available for work', type: 'checkbox' },
      { key: 'availability_note', label: 'Availability text', type: 'text', placeholder: 'Available for freelance work' }
    ]
  },
  {
    title: 'About', fields: [
      { key: 'bio', label: 'About you', type: 'textarea', rows: 7, help: 'Leave an empty line between paragraphs.' },
      { key: 'location', label: 'Based in', type: 'text' },
      { key: 'languages', label: 'Languages', type: 'text' },
      { key: 'cv_url', label: 'CV (PDF)', type: 'file', accept: 'application/pdf' }
    ]
  },
  {
    title: 'Contact', fields: [
      { key: 'email', label: 'Email', type: 'email' },
      { key: 'phone', label: 'Phone', type: 'text' },
      { key: 'contact_heading', label: 'Contact heading', type: 'text' },
      { key: 'contact_text', label: 'Contact text', type: 'textarea', rows: 3 }
    ]
  },
  {
    title: 'Search and sharing', fields: [
      { key: 'seo_description', label: 'Description for Google and link previews', type: 'textarea', rows: 2, help: 'About 150 characters.' }
    ]
  }
];

export function range(i) {
  if (i.start && i.end) return `${i.start} – ${i.end}`;
  return i.start || i.end || '';
}

// Every image field, used by "Optimize images".
export const IMAGE_FIELDS = Object.fromEntries(
  Object.entries(COLLECTIONS).map(([k, c]) => [k, c.fields.filter((f) => f.type === 'image').map((f) => f.key)])
);
