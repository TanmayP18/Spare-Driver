export const RELEASE_CONFIG = {
  appName: "Spare Driver",
  version: "v2.0.0 Beta",
  fileSize: "61.24 MB",
  minAndroid: "Android 8.0+",
  rolloutCity: "Kolhapur, Maharashtra",
  updatedDate: "December 2026",

  // Replace with your GitHub Releases direct APK link
  apkDownloadUrl: "https://github.com/TanmayP18/Spare-Driver/releases/download/v2.0.0/SpareDriver-V2-Friends-Beta.apk",
  // Replace with your real SHA-256 checksum (keep blank to hide the checksum box until ready)
  sha256: "7ca89969fa5a9c20d73f5467b975fc5e72d2fd1e9ef4b78f57354304bd7fb7df",

  highlights: [
    "Driver-editable daily base rates with Admin minimum floors",
    "Flat Outstation daily rate (no extra-km surcharge) & 30 km OSRM auto-lock",
    "Single-role registration lock (Driver or Customer per mobile number)",
    "Strict IST start/end date gates & mutual trip extension approval",
    "Outstation halt agreement, live shared trip meter & post-trip handover sign-off",
    "Two-way blind reviews (4h minimum trip gate) & anti-fraud reputation scoring",
    "Preferred Drivers list with priority requests & silent avoid filtering",
    "Driver skill, drivetrain & route badges with smart booking match highlights",
    "Guardian Mode (book for family) & Admin-verified Unaccompanied Car Drop with dual-end OTP",
  ],

  // Contact & Beta Feedback (use country code without '+' for WhatsApp, e.g. 9198XXXXXXXX)
  feedback: {
    whatsappNumber: "917666397030",
    whatsappPrefillText:
      "Hi Spare Driver Team! I'm testing v2.0.0 Beta in Kolhapur. Here is my feedback/bug report: ",
    email: "pawartt18@gmail.com",
    emailSubject: "Spare Driver v2.0.0 Beta Feedback",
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