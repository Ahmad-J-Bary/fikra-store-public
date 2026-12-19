const CONTACT_KEY = "fikra-cart-contact-v1";

export interface CartContact {
  name: string;
  phone: string;
  city: string;
  address: string;
  note: string;
}

export const emptyCartContact = (): CartContact => ({
  name: "",
  phone: "",
  city: "",
  address: "",
  note: "",
});

export function loadCartContact(): CartContact {
  if (typeof window === "undefined") return emptyCartContact();
  try {
    const raw = window.sessionStorage.getItem(CONTACT_KEY);
    if (!raw) return emptyCartContact();
    const parsed = JSON.parse(raw) as Partial<CartContact>;
    return {
      name: typeof parsed.name === "string" ? parsed.name : "",
      phone: typeof parsed.phone === "string" ? parsed.phone : "",
      city: typeof parsed.city === "string" ? parsed.city : "",
      address: typeof parsed.address === "string" ? parsed.address : "",
      note: typeof parsed.note === "string" ? parsed.note : "",
    };
  } catch {
    return emptyCartContact();
  }
}

export function saveCartContact(contact: CartContact) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(CONTACT_KEY, JSON.stringify(contact));
  } catch {
    /* storage may be blocked */
  }
}

export function clearCartContact() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(CONTACT_KEY);
  } catch {
    /* storage may be blocked */
  }
}
