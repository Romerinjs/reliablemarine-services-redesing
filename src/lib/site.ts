export const business = {
  name: 'Reliable Marine Service',
  phone: '(305) 234-1960',
  tel: '+13052341960',
  email: 'info@reliablemarineservice.com',
  street: '13145 SW 122nd Ave',
  locality: 'Miami, FL 33186',
  hours: 'Monday–Friday, 8:30 AM–5:30 PM',
  instagram: 'https://www.instagram.com/reliable.marine/',
  directions: 'https://www.google.com/maps/search/?api=1&query=Reliable+Marine+Service+13145+SW+122nd+Ave+Miami+FL',
  whatsapp: 'https://wa.me/13052341960',
};

export const navigation = [
  { label: 'Outboards', href: '/suzuki-outboard/' },
  { label: 'Repowers', href: '/repowers/' },
  { label: 'Service', href: '/outboard-repair-miami/' },
  { label: 'Our Shop', href: '/about-us/' },
  { label: 'Journal', href: '/blog/' },
];

export const services = [
  { label: 'Full Repowers', href: '/repowers/', image: '/images/repower.webp', alt: 'Suzuki outboards on two boats heading out at sunset', description: 'A new Suzuki, installed, rigged and proven on the water.', icon: 'repower' },
  { label: 'Repair & Diagnostics', href: '/outboard-repair-miami/', image: '/images/repair.webp', alt: 'Reliable Marine technician inspecting a Suzuki outboard', description: 'Find the fault and get a clear plan to fix it.', icon: 'repair' },
  { label: 'Scheduled Maintenance', href: '/maintenance/', image: '/images/maintenance.webp', alt: 'Technician inspecting an uncovered outboard in the shop', description: 'Factory-trained care for Miami’s saltwater conditions.', icon: 'maintenance' },
  { label: 'Genuine OEM Parts', href: '/parts/', image: '/images/parts.webp', alt: 'Close-up of the cowling on a Suzuki 200 outboard', description: 'Suzuki parts matched to your model and serial number.', icon: 'parts' },
];

export const locations = [
  { label: 'Kendall', href: '/suzuki-outboard-kendall/' },
  { label: 'Homestead', href: '/suzuki-outboard-homestead/' },
  { label: 'Coral Gables', href: '/suzuki-outboard-coral-gables/' },
  { label: 'Key Largo', href: '/suzuki-outboard-key-largo/' },
];

export const postDate = (date: Date, language = 'en') =>
  new Intl.DateTimeFormat(language === 'es' ? 'es-US' : 'en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  }).format(date);
