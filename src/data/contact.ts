export type ContactInfo = {
  email: string;
  phones: string[];
  whatsapp: string;
  whatsappUrl: string;
  instagram: string;
  instagramHandle: string;
  address: string;
};

export const defaultContact: ContactInfo = {
  email: 'fourzamedia@gmail.com',
  phones: ['+91 78451 16624', '+91 88838 81200'],
  whatsapp: '979105567',
  whatsappUrl: 'https://wa.me/91979105567',
  instagram: 'https://www.instagram.com/fourzamediaprivatelimited/',
  instagramHandle: '@fourzamediaprivatelimited',
  address: 'Coimbatore – Pollachi Highway, Post, Ottakkalmandapam, Near DJ Academy, Coimbatore, Tamil Nadu 641032.',
};

let cachedContact: ContactInfo | null = null;
let inflightContact: Promise<ContactInfo> | null = null;

export async function fetchContactInfo(): Promise<ContactInfo> {
  if (cachedContact) return cachedContact;
  if (inflightContact) return inflightContact;

  inflightContact = fetch('/api/contact')
    .then((response) => (response.ok ? response.json() : null))
    .then((data) => {
      if (data && typeof data === 'object') {
        const merged: ContactInfo = {
          ...defaultContact,
          email: typeof data.email === 'string' && data.email.trim() ? data.email.trim() : defaultContact.email,
          phones:
            Array.isArray(data.phones) && data.phones.length > 0
              ? data.phones.filter((p: unknown): p is string => typeof p === 'string' && p.trim().length > 0)
              : defaultContact.phones,
        };
        cachedContact = merged;
        return merged;
      }
      cachedContact = defaultContact;
      return defaultContact;
    })
    .catch(() => defaultContact)
    .finally(() => {
      inflightContact = null;
    });

  return inflightContact;
}
