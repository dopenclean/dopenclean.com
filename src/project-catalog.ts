const logos = import.meta.env.BASE_URL + 'projects/'

export const projectCatalog = [
  { id: 'hyper-eater', name: 'Hyper Eater', logo: logos + 'Hyper_Eater.webp', ink: '#755421', stock: '#faf0d8' },
  { id: 'kds-online-shop', name: 'KDS Online Shop', logo: logos + 'KDS_Online_Shop.png', ink: '#242838', stock: '#f3f5fb' },
  { id: 'xlx-top-up', name: 'XLX Top Up', logo: logos + 'XLX_Top_Up.webp', ink: '#232321', stock: '#fffefa' },
  { id: 'lin-education', name: 'LIN Education', logo: logos + 'LIN_Education.webp', ink: '#296342', stock: '#faf6dd' },
] as const

export type Project = typeof projectCatalog[number]
