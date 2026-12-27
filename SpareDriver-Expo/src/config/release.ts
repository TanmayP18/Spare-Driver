export const RELEASE_CONFIG = {
  appName: "Spare Driver",
  version: "v2.5.0",
  fileName: "SpareDriver-V2.5-Release.apk",
  fileSize: "61.61 MB",
  sizeMb: 61.61,
  sizeBytes: 64598321,
  minAndroid: "Android 7.0+",
  rolloutCity: "Kolhapur, Maharashtra",
  updatedDate: "December 2026",
  releaseDate: "2026-12-27",

  apkDownloadUrl: "https://github.com/TanmayP18/Spare-Driver/releases/download/v2.5.0/SpareDriver-V2.5-Release.apk",
  sha256: "08ea2a4001f63218f7d4a9be3f70a5d06fe3d852293829dd8eae8022849fd6b5",

  highlights: [
    "₹210 confirmation deposit: ₹200 driver advance + ₹10 platform fee, 0% driver commission",
    "₹10 fee waived on every 5th customer trip and for travel companies after 10 trips in a month",
    "Chat negotiation closes once terms are accepted; the confirmed terms stay pinned in Trip Chat",
    "Live start selfie, dashboard and fuel photo, and a two-sided pre/post-trip car handover",
    "Private emergency contact with one-tap WhatsApp trip sharing, and driver safe-arrival check-in",
    "Outstation unlocks after 5 local trips, a 4.3 rating and 3 reviews, or Admin fast-track",
    "Three customer trust levels, My Garage and one-tap rebooking",
    "Driver Trust Passport and live progress towards better-paid work",
    "Travel Company role with fleet garage, multi-car dispatch, broadcasts and a monthly ledger",
    "Redesigned interface with dark mode, three font styles and English, Marathi and Hindi",
    "No Aadhaar is collected or stored",
  ],

  // Contact & Beta Feedback (use country code without '+' for WhatsApp, e.g. 9198XXXXXXXX)
  feedback: {
    whatsappNumber: "917666397030",
    whatsappPrefillText:
      "Hi Spare Driver Team! I'm testing v2.5.0 in Kolhapur. Here is my feedback/bug report: ",
    email: "pawartt18@gmail.com",
    emailSubject: "Spare Driver v2.5.0 Feedback",
  },

  // Finalized Standardized Rates (INR)
  pricing: {
    localPerDay: 800,
    multiDayPerDay: 900,
    outstationPerDay: 1000,
    standardDutyHours: 8,
    overtimePerHour: 100,
    foodAllowancePerDay: 500,
    outstationIncludedKmPerDay: 0,
    outstationExtraKmRate: 0,
    bookingDeposit: 210,
    depositDriverShare: 200,
    depositPlatformFee: 10,
    freeCancelHoursBeforeTrip: 8,
    nightAllowance: 0, // Explicitly removed
  },
} as const;

export const getWhatsAppFeedbackUrl = () =>
  `https://wa.me/${RELEASE_CONFIG.feedback.whatsappNumber}?text=${encodeURIComponent(
    RELEASE_CONFIG.feedback.whatsappPrefillText
  )}`;

export const getEmailFeedbackUrl = () =>
  `mailto:${RELEASE_CONFIG.feedback.email}?subject=${encodeURIComponent(
    RELEASE_CONFIG.feedback.emailSubject
  )}`;