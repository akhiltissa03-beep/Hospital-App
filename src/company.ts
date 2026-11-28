/**
 * Company details shown in Settings > Company.
 * Fill these in; any empty value is simply hidden from the screen.
 */
export const COMPANY = {
  name: "LifeLine",
  address: "",
  phone: "",
  email: "",
  website: process.env.EXPO_PUBLIC_COMPANY_WEBSITE ?? "", // EXPO_PUBLIC_COMPANY_WEBSITE
};

/** Settings > Chats opens a new email to this address. Leave empty until it is set up. */
export const SUPPORT_EMAIL = "akhil.zade@outlook.com";

/** Support team phone: used for the tap-to-call link, and its readable form for display. */
export const SUPPORT_PHONE = "+918238374657";
export const SUPPORT_PHONE_DISPLAY = "+91 82383 74657";

