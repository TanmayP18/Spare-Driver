export const RELEASE_CONFIG = {
  appName: "Spare Driver",
  version: "v1.0.0 Beta",
  fileSize: "58.76 MB",
  minAndroid: "Android 8.0+",
  rolloutCity: "Kolhapur, Maharashtra",
  updatedDate: "December 2026",

  // Replace with your GitHub Releases direct APK link
  apkDownloadUrl: "https://github.com/TanmayP18/Spare-Driver/releases/download/v1.0.0/SpareDriver-V2-Friends-Beta.apk",
  // Replace with your real SHA-256 checksum (keep blank to hide the checksum box until ready)
  sha256: "5cbef669b499747947358937d850bfd465922fe3ed9b394f0ef872a64dab0937",

  // Contact & Beta Feedback (use country code without '+' for WhatsApp, e.g. 9198XXXXXXXX)
  feedback: {
    whatsappNumber: "917666397030",
    whatsappPrefillText:
      "Hi Spare Driver Team! I'm testing v1.0.0 Beta in Kolhapur. Here is my feedback/bug report: ",
    email: "pawartt18@gmail.com",
    emailSubject: "Spare Driver v1.0.0 Beta Feedback",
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
    bookingDeposit: 200,
    depositDriverShare: 190,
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