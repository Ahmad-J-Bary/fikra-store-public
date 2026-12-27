const CONTACT_KEY = "fikra-cart-contact-v1";

/** Governorates offered on the cart, stored as the city name the order already uses. */
export const DELIVERY_CITIES = [
  "حلب",
  "حمص",
  "درعا",
  "الشام",
  "حماة",
  "ادلب",
  "طرطوس",
  "اللاذقية",
  "دير الزور",
  "منبج",
  "ريف الشام",
  "الرقة",
  "القامشلي",
  "البوكمال",
  "الحسكة",
  "القنيطرة",
  "تركيا",
  "لبنان",
  "السويداء",
] as const;

/** Keep a saved city that is not on the list so an old address can still be sent. */
export function deliveryCityChoices(current: string): readonly string[] {
  const city = current.trim();
  if (city && !(DELIVERY_CITIES as readonly string[]).includes(city)) {
    return [city, ...DELIVERY_CITIES];
  }
  return DELIVERY_CITIES;
}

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
