// Source: public project pages on thewizecompany.com. These are company projects.
export type Project = { name: string; location: string; slug: string; type?: string; tons?: number; images?: string[] };
export const projects: Project[] = [
  { name: 'Cotulla High School', location: 'Cotulla, Texas', type: 'Institutional', tons: 580, slug: 'cotulla-high-school', images: ['/images/projects-cotulla-1.webp', '/images/projects-cotulla-2.webp'] },
  { name: 'Yamaha COB', location: 'Buena Park, California', slug: 'yamaha-cob' },
  { name: 'Embry Riddle', location: 'Prescott, Arizona', slug: 'embry-riddle' },
  { name: 'Hill Country National Bank', location: 'Burnet, Texas', slug: 'hill-country-national-bank' },
];
