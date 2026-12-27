export type LanguageCode = 'en' | 'mr' | 'hi';

export interface Translations {
  [key: string]: {
    en: string;
    mr: string;
    hi: string;
  };
}

export const translations: Translations = {
  // App Common
  appName: {
    en: 'Spare Driver',
    mr: 'स्पेयर ड्रायव्हर',
    hi: 'स्पेयर ड्राइवर',
  },
  loading: {
    en: 'Loading...',
    mr: 'लोड होत आहे...',
    hi: 'लोड हो रहा है...',
  },
  save: {
    en: 'Save',
    mr: 'जतन करा',
    hi: 'सहेजें',
  },
  saveChanges: {
    en: 'Save Changes',
    mr: 'बदल जतन करा',
    hi: 'बदलाव सहेजें',
  },
  saving: {
    en: 'Saving...',
    mr: 'जतन करत आहे...',
    hi: 'सहेजा जा रहा है...',
  },
  cancel: {
    en: 'Cancel',
    mr: 'रद्द करा',
    hi: 'रद्द करें',
  },
  confirm: {
    en: 'Confirm',
    mr: 'पुष्टी करा',
    hi: 'पुष्टि करें',
  },
  back: {
    en: 'Back',
    mr: 'मागे',
    hi: 'वापस',
  },
  error: {
    en: 'Error',
    mr: 'त्रुटी',
    hi: 'त्रुटि',
  },
  success: {
    en: 'Success',
    mr: 'यशस्वी',
    hi: 'सफल',
  },
  logout: {
    en: 'Logout',
    mr: 'लॉगआउट',
    hi: 'लॉगआउट',
  },
  confirmLogout: {
    en: 'Are you sure you want to logout?',
    mr: 'तुम्हाला नक्की लॉगआउट करायचे आहे का?',
    hi: 'क्या आप वाकई लॉगआउट करना चाहते हैं?',
  },
  edit: {
    en: 'Edit',
    mr: 'संपादित करा',
    hi: 'संपादित करें',
  },
  search: {
    en: 'Search',
    mr: 'शोधा',
    hi: 'खोजें',
  },
  refresh: {
    en: 'Refresh',
    mr: 'रिफ्रेश करा',
    hi: 'रिफ्रेश करें',
  },
  ok: {
    en: 'OK',
    mr: 'ठीक आहे',
    hi: 'ठीक है',
  },
  close: {
    en: 'Close',
    mr: 'बंद करा',
    hi: 'बंद करें',
  },
  submit: {
    en: 'Submit',
    mr: 'सादर करा',
    hi: 'सबमिट करें',
  },

  // Auth & Roles
  signIn: {
    en: 'Sign in to continue',
    mr: 'पुढे जाण्यासाठी साइन इन करा',
    hi: 'जारी रखने के लिए साइन इन करें',
  },
  login: {
    en: 'Login',
    mr: 'लॉगिन करा',
    hi: 'लॉगिन करें',
  },
  signingIn: {
    en: 'Signing in...',
    mr: 'साइन इन होत आहे...',
    hi: 'साइन इन हो रहा है...',
  },
  signUp: {
    en: 'Sign Up',
    mr: 'साइन अप करा',
    hi: 'साइन अप करें',
  },
  email: {
    en: 'Email Address',
    mr: 'ईमेल पत्ता',
    hi: 'ईमेल पता',
  },
  enterEmail: {
    en: 'Enter your email',
    mr: 'तुमचा ईमेल प्रविष्ट करा',
    hi: 'अपना ईमेल दर्ज करें',
  },
  password: {
    en: 'Password',
    mr: 'पासवर्ड',
    hi: 'पासवर्ड',
  },
  enterPassword: {
    en: 'Enter your password',
    mr: 'तुमचा पासवर्ड प्रविष्ट करा',
    hi: 'अपना पासवर्ड दर्ज करें',
  },
  confirmPassword: {
    en: 'Confirm Password',
    mr: 'पासवर्ड पुष्टी करा',
    hi: 'पासवर्ड की पुष्टि करें',
  },
  forgotPassword: {
    en: 'Forgot Password?',
    mr: 'पासवर्ड विसरलात?',
    hi: 'पासवर्ड भूल गए?',
  },
  resetPassword: {
    en: 'Reset Password',
    mr: 'पासवर्ड रीसेट करा',
    hi: 'पासवर्ड रीसेट करें',
  },
  resetPasswordSub: {
    en: "Enter the email associated with your account and we'll send you a link to reset your password.",
    mr: 'तुमच्या खात्याशी संबंधित ईमेल प्रविष्ट करा, आम्ही तुम्हाला पासवर्ड रीसेट करण्यासाठी लिंक पाठवू.',
    hi: 'अपने खाते से जुड़ा ईमेल दर्ज करें, हम पासवर्ड रीसेट करने के लिए एक लिंक भेजेंगे।',
  },
  sendResetLink: {
    en: 'Send Reset Link',
    mr: 'रीसेट लिंक पाठवा',
    hi: 'रीसेट लिंक भेजें',
  },
  backToLogin: {
    en: 'Back to Login',
    mr: 'लॉगिनकडे परत या',
    hi: 'लॉगिन पर वापस जाएं',
  },
  noAccount: {
    en: "Don't have an account? ",
    mr: 'खाते नाही आहे? ',
    hi: 'खाता नहीं है? ',
  },
  alreadyAccount: {
    en: 'Already have an account? ',
    mr: 'आधीच खाते आहे? ',
    hi: 'पहले से खाता है? ',
  },
  joinSpareDriver: {
    en: 'Join Spare Driver',
    mr: 'स्पेयर ड्रायव्हरमध्ये सामील व्हा',
    hi: 'स्पेयर ड्राइवर से जुड़ें',
  },
  howToUseApp: {
    en: 'How would you like to use the app?',
    mr: 'तुम्ही ॲप कसे वापरू इच्छिता?',
    hi: 'आप ऐप का उपयोग कैसे करना चाहते हैं?',
  },
  iNeedDriver: {
    en: 'I need a Driver (Customer)',
    mr: 'मला ड्रायव्हर हवा आहे (ग्राहक)',
    hi: 'मुझे ड्राइवर चाहिए (ग्राहक)',
  },
  iAmDriver: {
    en: 'I am a Driver (Looking for work)',
    mr: 'मी ड्रायव्हर आहे (काम शोधत आहे)',
    hi: 'मैं ड्राइवर हूँ (काम की तलाश है)',
  },
  createCustomerAccount: {
    en: 'Create Customer Account',
    mr: 'ग्राहक खाते तयार करा',
    hi: 'ग्राहक खाता बनाएं',
  },
  createDriverAccount: {
    en: 'Create Driver Account',
    mr: 'ड्रायव्हर खाते तयार करा',
    hi: 'ड्राइवर खाता बनाएं',
  },
  fullName: {
    en: 'Full Name',
    mr: 'पूर्ण नाव',
    hi: 'पूरा नाम',
  },
  mobileNumber: {
    en: 'Mobile Number',
    mr: 'मोबाईल नंबर',
    hi: 'मोबाइल नंबर',
  },
  yearsOfExp: {
    en: 'Years of Experience',
    mr: 'कामाचा अनुभव (वर्षे)',
    hi: 'अनुभव (वर्ष)',
  },
  yearsShort: {
    en: 'Yrs',
    mr: 'वर्षे',
    hi: 'वर्ष',
  },
  day: {
    en: 'Day',
    mr: 'दिवस',
    hi: 'दिन',
  },
  days: {
    en: 'Days',
    mr: 'दिवस',
    hi: 'दिन',
  },
  daysCount: {
    en: 'Days',
    mr: 'दिवस',
    hi: 'दिन',
  },
  basicRatePerDay: {
    en: 'Basic Day Rate (₹)',
    mr: 'मूलभूत दैनिक दर (₹)',
    hi: 'मूल दैनिक दर (₹)',
  },
  fillAllRequired: {
    en: 'Please fill all required fields',
    mr: 'कृपया सर्व आवश्यक माहिती भरा',
    hi: 'कृपया सभी आवश्यक फ़ील्ड भरें',
  },
  passwordMismatch: {
    en: 'Passwords do not match',
    mr: 'पासवर्ड जुळत नाहीत',
    hi: 'पासवर्ड मेल नहीं खाते',
  },
  invalidPhone10: {
    en: 'Mobile number must contain exactly 10 digits.',
    mr: 'मोबाईल नंबर अचूक १० अंकी असावा.',
    hi: 'मोबाइल नंबर में ठीक 10 अंक होने चाहिए।',
  },
  nameAlphaReq: {
    en: 'Name must contain at least one alphabetic character.',
    mr: 'नावामध्ये किमान एक अक्षर असणे आवश्यक आहे.',
    hi: 'नाम में कम से कम एक अक्षर होना चाहिए।',
  },

  // Navigation Tabs & Screen Titles
  navHome: {
    en: 'Home',
    mr: 'मुख्यपृष्ठ',
    hi: 'होम',
  },
  navDashboard: {
    en: 'Dashboard',
    mr: 'डॅशबोर्ड',
    hi: 'डैशबोर्ड',
  },
  navBookings: {
    en: 'Bookings',
    mr: 'बुकिंग्ज',
    hi: 'बुकिंग्स',
  },
  navRequests: {
    en: 'Requests',
    mr: 'विनंत्या',
    hi: 'अनुरोध',
  },
  navAvailability: {
    en: 'Availability',
    mr: 'उपलब्धता',
    hi: 'उपलब्धता',
  },
  navAlerts: {
    en: 'Alerts',
    mr: 'सूचना',
    hi: 'सूचनाएं',
  },
  navProfile: {
    en: 'Profile',
    mr: 'प्रोफाइल',
    hi: 'प्रोफ़ाइल',
  },
  titleTripDetails: {
    en: 'Trip Details',
    mr: 'सहल तपशील',
    hi: 'यात्रा विवरण',
  },
  titleSelectDriver: {
    en: 'Select a Driver',
    mr: 'ड्रायव्हर निवडा',
    hi: 'ड्राइवर चुनें',
  },
  titleDriverProfile: {
    en: 'Driver Profile',
    mr: 'ड्रायव्हर प्रोफाइल',
    hi: 'ड्राइवर प्रोफ़ाइल',
  },
  titleReviewBooking: {
    en: 'Review Booking',
    mr: 'बुकिंग पुनरावलोकन',
    hi: 'बुकिंग समीक्षा',
  },
  titleBookingDetails: {
    en: 'Booking Details',
    mr: 'बुकिंग तपशील',
    hi: 'बुकिंग विवरण',
  },
  titleRequestDetails: {
    en: 'Request Details',
    mr: 'विनंती तपशील',
    hi: 'अनुरोध विवरण',
  },
  titleBookingHistory: {
    en: 'Booking History',
    mr: 'बुकिंग इतिहास',
    hi: 'बुकिंग इतिहास',
  },
  titleEditProfile: {
    en: 'Edit Profile',
    mr: 'प्रोफाइल संपादित करा',
    hi: 'प्रोफ़ाइल संपादित करें',
  },
  titleWriteReview: {
    en: 'Write Review',
    mr: 'पुनरावलोकन लिहा',
    hi: 'समीक्षा लिखें',
  },
  titleReportUser: {
    en: 'Report User',
    mr: 'वापरकर्त्याची तक्रार करा',
    hi: 'उपयोगकर्ता की रिपोर्ट करें',
  },
  titleVerificationHub: {
    en: 'Verification Hub',
    mr: 'सत्यापन केंद्र',
    hi: 'सत्यापन केंद्र',
  },
  titleCustomerReviews: {
    en: 'Customer Reviews',
    mr: 'ग्राहक पुनरावलोकने',
    hi: 'ग्राहक समीक्षाएं',
  },
  titleReputationXP: {
    en: 'Reputation & XP',
    mr: 'प्रतिष्ठा आणि XP',
    hi: 'प्रतिष्ठा और XP',
  },

  // Customer Home
  welcomeGreeting: {
    en: 'Welcome, {name}',
    mr: 'स्वागत आहे, {name}',
    hi: 'स्वागत है, {name}',
  },
  whatDoYouNeed: {
    en: 'What do you need today?',
    mr: 'आज तुम्हाला काय हवे आहे?',
    hi: 'आज आपको क्या चाहिए?',
  },
  bookASpareDriver: {
    en: 'Book a Spare Driver',
    mr: 'स्पेयर ड्रायव्हर बुक करा',
    hi: 'स्पेयर ड्राइवर बुक करें',
  },
  hireVerifiedProfessional: {
    en: 'Hire a verified professional to drive your car.',
    mr: 'तुमची कार चालवण्यासाठी सत्यापित ड्रायव्हर भाड्याने घ्या.',
    hi: 'अपनी कार चलाने के लिए सत्यापित पेशेवर किराए पर लें।',
  },
  findADriver: {
    en: 'Find a Driver',
    mr: 'ड्रायव्हर शोधा',
    hi: 'ड्राइवर खोजें',
  },
  activeBookings: {
    en: 'Active Bookings',
    mr: 'सक्रिय बुकिंग्ज',
    hi: 'सक्रिय बुकिंग्स',
  },
  noActiveBookings: {
    en: 'You have no active bookings right now.',
    mr: 'सध्या तुमच्याकडे कोणतीही सक्रिय बुकिंग नाही.',
    hi: 'वर्तमान में आपकी कोई सक्रिय बुकिंग नहीं है।',
  },
  myDrivers: {
    en: 'My Drivers',
    mr: 'माझे ड्रायव्हर्स',
    hi: 'मेरे ड्राइवर्स',
  },
  noDriversYet: {
    en: 'Drivers you book will appear here.',
    mr: 'तुम्ही बुक केलेले ड्रायव्हर्स येथे दिसतील.',
    hi: 'आपके द्वारा बुक किए गए ड्राइवर यहां दिखेंगे।',
  },
  bookAgain: {
    en: 'Book Again',
    mr: 'पुन्हा बुक करा',
    hi: 'दोबारा बुक करें',
  },
  viewDetailsAndChat: {
    en: 'View Details & Chat',
    mr: 'तपशील आणि चॅट पहा',
    hi: 'विवरण और चैट देखें',
  },
  tripsWithMeCount: {
    en: 'Used {count} time(s)',
    mr: '{count} वेळा वापरले',
    hi: '{count} बार उपयोग किया',
  },
  assignedDriver: {
    en: 'Assigned Driver',
    mr: 'नेमलेला ड्रायव्हर',
    hi: 'नियुक्त ड्राइवर',
  },
  estimatedPrefix: {
    en: 'Est. ',
    mr: 'अंदाजे ',
    hi: 'अनुमानित ',
  },

  // Driver Dashboard
  driverGreeting: {
    en: 'Welcome, {name}',
    mr: 'स्वागत आहे, {name}',
    hi: 'स्वागत है, {name}',
  },
  pendingRequestsSection: {
    en: 'Action Needed: Requests & Negotiations',
    mr: 'कृती आवश्यक: विनंत्या आणि वाटाघाटी',
    hi: 'कार्रवाई आवश्यक: अनुरोध और बातचीत',
  },
  newRequestsBadge: {
    en: '{count} New Request(s)',
    mr: '{count} नवीन विनंती(त्या)',
    hi: '{count} नए अनुरोध',
  },
  negotiationsBadge: {
    en: '{count} In Negotiation',
    mr: '{count} वाटाघाटी चालू',
    hi: '{count} बातचीत जारी',
  },
  noPendingRequests: {
    en: 'No pending requests or negotiations right now.',
    mr: 'सध्या कोणतीही प्रलंबित विनंती किंवा वाटाघाटी नाही.',
    hi: 'फिलहाल कोई लंबित अनुरोध या बातचीत नहीं है।',
  },
  upcomingTripSection: {
    en: 'Next Confirmed Trip',
    mr: 'पुढील निश्चित सहल',
    hi: 'अगली कन्फ़र्म यात्रा',
  },
  noUpcomingTrips: {
    en: 'No upcoming trips confirmed.',
    mr: 'कोणतीही आगामी सहल निश्चित नाही.',
    hi: 'कोई आगामी यात्रा कन्फ़र्म नहीं है।',
  },
  reviewAndRespond: {
    en: 'Review & Respond',
    mr: 'तपासा आणि प्रतिसाद द्या',
    hi: 'समीक्षा करें और जवाब दें',
  },
  openChatAndNegotiate: {
    en: 'Open Chat & Offer',
    mr: 'चॅट उघडा आणि ऑफर द्या',
    hi: 'चैट खोलें और ऑफर दें',
  },
  rating: {
    en: 'Rating',
    mr: 'रेटिंग',
    hi: 'रेटिंग',
  },
  reputation: {
    en: 'Reputation',
    mr: 'प्रतिष्ठा',
    hi: 'प्रतिष्ठा',
  },
  currentXP: {
    en: 'Current XP',
    mr: 'सध्याचा XP',
    hi: 'वर्तमान XP',
  },

  // Booking Lists & History
  tabActiveBookings: {
    en: 'Active Bookings',
    mr: 'सक्रिय बुकिंग्ज',
    hi: 'सक्रिय बुकिंग्स',
  },
  tabBookingHistory: {
    en: 'Past History',
    mr: 'मागील इतिहास',
    hi: 'पिछला इतिहास',
  },
  tabAllRequests: {
    en: 'All Pending',
    mr: 'सर्व प्रलंबित',
    hi: 'सभी लंबित',
  },
  tabNewRequests: {
    en: 'New Requests',
    mr: 'नवीन विनंत्या',
    hi: 'नए अनुरोध',
  },
  tabInNegotiation: {
    en: 'In Negotiation',
    mr: 'वाटाघाटी चालू',
    hi: 'बातचीत जारी',
  },
  tabActiveTrips: {
    en: 'Active Trips',
    mr: 'सक्रिय सहली',
    hi: 'सक्रिय यात्राएं',
  },
  viewBookingHistoryAndTrips: {
    en: 'Booking History & Confirmed Trips',
    mr: 'बुकिंग इतिहास आणि निश्चित सहली',
    hi: 'बुकिंग इतिहास और पुष्ट यात्राएं',
  },
  noBookingsFound: {
    en: 'No bookings found.',
    mr: 'कोणतीही बुकिंग आढळली नाही.',
    hi: 'कोई बुकिंग नहीं मिली।',
  },
  noHistoryYet: {
    en: 'No booking history yet.',
    mr: 'अजून कोणताही इतिहास नाही.',
    hi: 'अभी तक कोई इतिहास नहीं है।',
  },

  // Booking Statuses
  status_requested: {
    en: 'Requested',
    mr: 'विनंती केली',
    hi: 'अनुरोधित',
  },
  status_negotiating: {
    en: 'Price Negotiation',
    mr: 'किंमत वाटाघाटी',
    hi: 'कीमत बातचीत',
  },
  status_accepted: {
    en: 'Confirmed / Accepted',
    mr: 'निश्चित / स्वीकारले',
    hi: 'कन्फ़र्म / स्वीकृत',
  },
  status_in_progress: {
    en: 'Trip In Progress',
    mr: 'सहल सुरू आहे',
    hi: 'यात्रा जारी है',
  },
  status_completed: {
    en: 'Completed',
    mr: 'पूर्ण झाले',
    hi: 'पूर्ण',
  },
  status_cancelled_by_customer: {
    en: 'Cancelled by Customer',
    mr: 'ग्राहकाने रद्द केले',
    hi: 'ग्राहक द्वारा रद्द',
  },
  status_cancelled_by_driver: {
    en: 'Cancelled by Driver',
    mr: 'ड्रायव्हरने रद्द केले',
    hi: 'ड्राइवर द्वारा रद्द',
  },
  status_rejected: {
    en: 'Declined',
    mr: 'नाकारले',
    hi: 'अस्वीकृत',
  },
  status_expired: {
    en: 'Expired',
    mr: 'कालबाह्य',
    hi: 'समाप्त',
  },
  status_overdue: {
    en: 'Overdue',
    mr: 'मुदत उलटली',
    hi: 'समय से अधिक',
  },
  bookingExpiredNotice: {
    en: 'This booking date has passed and the trip never started, so it has expired. No further action is needed.',
    mr: 'या बुकिंगची तारीख उलटून गेली आणि ट्रिप सुरू झाली नाही, त्यामुळे ती कालबाह्य झाली आहे. पुढील कोणतीही कृती आवश्यक नाही.',
    hi: 'इस बुकिंग की तारीख निकल चुकी है और यात्रा शुरू नहीं हुई, इसलिए यह समाप्त हो गई है। आगे कोई कार्रवाई आवश्यक नहीं है।',
  },
  bookingOverdueNotice: {
    en: 'This trip is past its scheduled end date. Please complete it or contact support.',
    mr: 'ही ट्रिप तिच्या नियोजित शेवटच्या तारखेपेक्षा पुढे गेली आहे. कृपया ती पूर्ण करा किंवा सपोर्टशी संपर्क साधा.',
    hi: 'यह यात्रा अपनी निर्धारित अंतिम तिथि से आगे निकल गई है। कृपया इसे पूरा करें या सहायता से संपर्क करें।',
  },

  // Chat & Negotiation
  chatTitle: {
    en: 'Trip Chat & Negotiation',
    mr: 'सहल चॅट आणि वाटाघाटी',
    hi: 'यात्रा चैट और बातचीत',
  },
  typeAMessage: {
    en: 'Type a message...',
    mr: 'संदेश टाइप करा...',
    hi: 'संदेश टाइप करें...',
  },
  send: {
    en: 'Send',
    mr: 'पाठवा',
    hi: 'भेजें',
  },
  sending: {
    en: 'Sending...',
    mr: 'पाठवत आहे...',
    hi: 'भेजा जा रहा है...',
  },
  proposePrice: {
    en: 'Propose Price',
    mr: 'किंमत प्रस्तावित करा',
    hi: 'कीमत प्रस्तावित करें',
  },
  counterOffer: {
    en: 'Counter',
    mr: 'प्रति-ऑफर',
    hi: 'काउंटर',
  },
  acceptOffer: {
    en: 'Accept',
    mr: 'स्वीकारा',
    hi: 'स्वीकारें',
  },
  declineOffer: {
    en: 'Decline',
    mr: 'नकारा',
    hi: 'अस्वीकार',
  },
  agreedPrice: {
    en: 'Agreed Trip Price',
    mr: 'सहमत सहल किंमत',
    hi: 'सहमति मूल्य',
  },
  pendingOffer: {
    en: 'Pending Offer',
    mr: 'प्रलंबित ऑफर',
    hi: 'लंबित ऑफर',
  },
  pendingOfferBy: {
    en: 'Pending Offer (by {name})',
    mr: 'प्रलंबित ऑफर ({name} द्वारे)',
    hi: 'लंबित ऑफर ({name} द्वारा)',
  },
  indicativePrice: {
    en: 'Indicative Estimated Price',
    mr: 'अंदाजे किंमत',
    hi: 'अनुमानित मूल्य',
  },
  proposePriceHeading: {
    en: 'Propose a Price (₹)',
    mr: 'किंमत प्रस्तावित करा (₹)',
    hi: 'कीमत प्रस्तावित करें (₹)',
  },
  enterAmountPlaceholder: {
    en: 'e.g. 2300',
    mr: 'उदा. २३००',
    hi: 'उदा. 2300',
  },
  optionalNotePlaceholder: {
    en: 'Optional note (e.g. halt or pickup time)',
    mr: 'पर्यायी टीप (उदा. मुक्काम किंवा पिकअप वेळ)',
    hi: 'वैकल्पिक नोट (उदा. हॉल्ट या पिकअप समय)',
  },
  submitOffer: {
    en: 'Submit Offer',
    mr: 'ऑफर सादर करा',
    hi: 'ऑफर सबमिट करें',
  },
  noMessagesYet: {
    en: 'No messages yet',
    mr: 'अद्याप कोणतेही संदेश नाहीत',
    hi: 'अभी तक कोई संदेश नहीं',
  },
  chatIntroText: {
    en: 'Coordinate details, ask questions, or propose customized trip pricing.',
    mr: 'तपशीलांचे समन्वय साधा, प्रश्न विचारा किंवा सानुकूल किंमत सुचवा.',
    hi: 'विवरणों का समन्वय करें, प्रश्न पूछें या अनुकूलित मूल्य प्रस्तावित करें।',
  },
  you: {
    en: 'You',
    mr: 'तुम्ही',
    hi: 'आप',
  },

  // Notifications
  notifications: {
    en: 'Notifications',
    mr: 'सूचना',
    hi: 'सूचनाएं',
  },
  markAllAsRead: {
    en: 'Mark all as read',
    mr: 'सर्व वाचल्याचे चिन्हांकित करा',
    hi: 'सभी को पढ़ा हुआ चिह्नित करें',
  },
  noNotifications: {
    en: 'No notifications right now.',
    mr: 'सध्या कोणत्याही सूचना नाहीत.',
    hi: 'फिलहाल कोई सूचना नहीं है।',
  },
  notif_tap_view_booking_chat: {
    en: 'Tap to view booking & chat →',
    mr: 'बुकिंग आणि चॅट पाहण्यासाठी टॅप करा →',
    hi: 'बुकिंग और चैट देखने के लिए टैप करें →',
  },
  notif_tap_review_request: {
    en: 'Tap to review booking request →',
    mr: 'बुकिंग विनंती तपासण्यासाठी टॅप करा →',
    hi: 'बुकिंग अनुरोध की समीक्षा के लिए टैप करें →',
  },
  notif_tap_view_trip_chat: {
    en: 'Tap to view trip & chat →',
    mr: 'सहल आणि चॅट पाहण्यासाठी टॅप करा →',
    hi: 'यात्रा और चैट देखने के लिए टैप करें →',
  },
  notif_new_booking_title: {
    en: 'New Booking Request',
    mr: 'नवीन बुकिंग विनंती',
    hi: 'नया बुकिंग अनुरोध',
  },
  notif_new_booking_body: {
    en: 'You have a new booking request for {date}.',
    mr: 'तुमच्याकडे {date} साठी नवीन बुकिंग विनंती आहे.',
    hi: 'आपके पास {date} के लिए एक नया बुकिंग अनुरोध है।',
  },
  notif_booking_accepted_title: {
    en: 'Booking Accepted',
    mr: 'बुकिंग स्वीकारले',
    hi: 'बुकिंग स्वीकृत',
  },
  notif_booking_accepted_body: {
    en: 'Driver has accepted your booking for {date}.',
    mr: 'ड्रायव्हरने {date} साठी तुमचे बुकिंग स्वीकारले आहे.',
    hi: 'ड्राइवर ने {date} के लिए आपकी बुकिंग स्वीकार कर ली है।',
  },
  notif_booking_rejected_title: {
    en: 'Booking Rejected',
    mr: 'बुकिंग नाकारले',
    hi: 'बुकिंग अस्वीकृत',
  },
  notif_booking_rejected_body: {
    en: 'Driver is unavailable for your request on {date}.',
    mr: 'ड्रायव्हर {date} रोजी तुमच्या विनंतीसाठी अनुपलब्ध आहे.',
    hi: 'ड्राइवर {date} को आपके अनुरोध के लिए उपलब्ध नहीं है।',
  },
  notif_booking_unavailable_title: {
    en: 'Booking Unavailable',
    mr: 'बुकिंग अनुपलब्ध',
    hi: 'बुकिंग अनुपलब्ध',
  },
  notif_booking_unavailable_body: {
    en: 'Driver accepted another trip that overlaps with your requested time on {date}.',
    mr: 'ड्रायव्हरने दुसरी सहल स्वीकारली आहे जी {date} वरील वेळेसह जुळत नाही.',
    hi: 'ड्राइवर ने एक अन्य यात्रा स्वीकार की है जो {date} पर आपके समय से टकराती है।',
  },
  notif_booking_cancelled_title: {
    en: 'Booking Cancelled',
    mr: 'बुकिंग रद्द केले',
    hi: 'बुकिंग रद्द',
  },
  notif_booking_cancelled_by_driver_title: {
    en: 'Booking Cancelled by Driver',
    mr: 'ड्रायव्हरने बुकिंग रद्द केले',
    hi: 'ड्राइवर द्वारा बुकिंग रद्द',
  },
  notif_booking_cancelled_cust_body: {
    en: 'Customer cancelled the booking for {date}.',
    mr: 'ग्राहकाने {date} साठी बुकिंग रद्द केले.',
    hi: 'ग्राहक ने {date} के लिए बुकिंग रद्द कर दी।',
  },
  notif_booking_cancelled_driver_body: {
    en: 'Driver cancelled the booking for {date}.',
    mr: 'ड्रायव्हरने {date} साठी बुकिंग रद्द केले.',
    hi: 'ड्राइवर ने {date} के लिए बुकिंग रद्द कर दी।',
  },
  notif_trip_started_title: {
    en: 'Trip Started',
    mr: 'सहल सुरू झाली',
    hi: 'यात्रा शुरू हुई',
  },
  notif_trip_started_body: {
    en: 'Your trip on {date} has started.',
    mr: '{date} रोजी तुमची सहल सुरू झाली आहे.',
    hi: '{date} को आपकी यात्रा शुरू हो चुकी है।',
  },
  notif_trip_completed_title: {
    en: 'Trip Completed',
    mr: 'सहल पूर्ण झाली',
    hi: 'यात्रा पूर्ण हुई',
  },
  notif_trip_completed_body: {
    en: 'Your trip on {date} has been completed.',
    mr: '{date} रोजी तुमची सहल पूर्ण झाली आहे.',
    hi: '{date} को आपकी यात्रा पूरी हो गई है।',
  },
  notif_booking_update_title: {
    en: 'Booking Update',
    mr: 'बुकिंग अपडेट',
    hi: 'बुकिंग अपडेट',
  },
  notif_booking_update_body: {
    en: 'Your booking on {date} is now {status}.',
    mr: '{date} रोजी तुमचे बुकिंग आता {status} आहे.',
    hi: '{date} को आपकी बुकिंग अब {status} है।',
  },
  notif_chat_message_title: {
    en: 'Message from {senderName}',
    mr: '{senderName} कडून संदेश',
    hi: '{senderName} की ओर से संदेश',
  },
  notif_price_proposal_title: {
    en: 'New Price Proposal',
    mr: 'नवीन दर प्रस्ताव',
    hi: 'नया मूल्य प्रस्ताव',
  },
  notif_price_proposal_body: {
    en: '{proposedByName} proposed ₹{amount} for the trip on {date}.',
    mr: '{proposedByName} यांनी {date} च्या सहलीसाठी ₹{amount} चा प्रस्ताव दिला आहे.',
    hi: '{proposedByName} ने {date} की यात्रा के लिए ₹{amount} का प्रस्ताव दिया है।',
  },
  notif_counteroffer_title: {
    en: 'Counteroffer Received',
    mr: 'प्रति-प्रस्ताव प्राप्त झाला',
    hi: 'जवाबी प्रस्ताव प्राप्त हुआ',
  },
  notif_counteroffer_body: {
    en: '{responderName} countered with ₹{amount} for the trip on {date}.',
    mr: '{responderName} यांनी {date} च्या सहलीसाठी ₹{amount} चा प्रति-प्रस्ताव दिला आहे.',
    hi: '{responderName} ने {date} की यात्रा के लिए ₹{amount} का जवाबी प्रस्ताव दिया है।',
  },
  notif_offer_accepted_title: {
    en: 'Price Agreement Reached',
    mr: 'दर करार निश्चित झाला',
    hi: 'मूल्य पर सहमति बनी',
  },
  notif_offer_accepted_body: {
    en: '{responderName} accepted ₹{amount} for the trip on {date}.',
    mr: '{responderName} यांनी {date} च्या सहलीसाठी ₹{amount} मान्य केले.',
    hi: '{responderName} ने {date} की यात्रा के लिए ₹{amount} स्वीकार कर लिया।',
  },
  notif_offer_rejected_title: {
    en: 'Offer Declined',
    mr: 'प्रस्ताव नाकारला',
    hi: 'प्रस्ताव अस्वीकृत',
  },
  notif_offer_rejected_body: {
    en: '{responderName} declined the price proposal for the trip on {date}.',
    mr: '{responderName} यांनी {date} च्या सहलीचा दर प्रस्ताव नाकारला.',
    hi: '{responderName} ने {date} की यात्रा के लिए मूल्य प्रस्ताव अस्वीकार कर दिया।',
  },
  notif_verification_title: {
    en: 'Verification Update',
    mr: 'पडताळणी अपडेट',
    hi: 'सत्यापन अपडेट',
  },
  notif_verification_body: {
    en: 'Your profile verification status is now {status}.',
    mr: 'तुमची प्रोफाइल पडताळणी स्थिती आता {status} आहे.',
    hi: 'आपके प्रोफ़ाइल सत्यापन की स्थिति अब {status} है।',
  },

  // Trip Requirements Form
  tripRequirementsHeading: {
    en: 'Trip Requirements',
    mr: 'सहल आवश्यकता',
    hi: 'यात्रा आवश्यकताएं',
  },
  pickupLocation: {
    en: 'Pickup Location',
    mr: 'पिकअप ठिकाण',
    hi: 'पिकअप स्थान',
  },
  destinationLocation: {
    en: 'Destination Location',
    mr: 'गंतव्य ठिकाण',
    hi: 'गंतव्य स्थान',
  },
  startDate: {
    en: 'Start Date',
    mr: 'सुरुवात तारीख',
    hi: 'प्रारंभ तिथि',
  },
  endDate: {
    en: 'End Date',
    mr: 'शेवटची तारीख',
    hi: 'समाप्ति तिथि',
  },
  startTime: {
    en: 'Pickup Time',
    mr: 'पिकअप वेळ',
    hi: 'पिकअप समय',
  },
  durationHours: {
    en: 'Duration (Hours)',
    mr: 'कालावधी (तास)',
    hi: 'अवधि (घंटे)',
  },
  transmissionType: {
    en: 'Vehicle Transmission',
    mr: 'वाहन ट्रान्समिशन',
    hi: 'वाहन ट्रांसमिशन',
  },
  manualTransmission: {
    en: 'Manual',
    mr: 'मॅन्युअल',
    hi: 'मैनुअल',
  },
  autoTransmission: {
    en: 'Automatic',
    mr: 'ऑटोमॅटिक',
    hi: 'ऑटोमैटिक',
  },
  tripType: {
    en: 'Trip Type',
    mr: 'सहलीचा प्रकार',
    hi: 'यात्रा का प्रकार',
  },
  localTrip: {
    en: 'Local City Trip',
    mr: 'स्थानिक सहल (जिल्हा/शहर)',
    hi: 'स्थानीय यात्रा (शहर/जिला)',
  },
  outstationTrip: {
    en: 'Outstation Trip',
    mr: 'बाहेरगाव सहल (Outstation)',
    hi: 'आउटस्टेशन यात्रा',
  },
  foodArrangement: {
    en: "Driver's Food Arrangement",
    mr: 'ड्रायव्हरचे जेवण व्यवस्था',
    hi: 'ड्राइवर के भोजन की व्यवस्था',
  },
  foodSelf: {
    en: 'Driver arranges own food',
    mr: 'ड्रायव्हर स्वतःची सोय करेल',
    hi: 'ड्राइवर स्वयं व्यवस्था करेगा',
  },
  foodProvided: {
    en: 'Provided by customer',
    mr: 'ग्राहकाकडून दिले जाईल',
    hi: 'ग्राहक द्वारा प्रदान किया जाएगा',
  },
  foodAllowance: {
    en: 'Daily food allowance',
    mr: 'दैनिक भोजन भत्ता',
    hi: 'दैनिक भोजन भत्ता',
  },
  mandatoryFoodAllowanceTitle: {
    en: 'Mandatory Daily Food Allowance',
    mr: 'अनिवार्य दैनिक भोजन भत्ता',
    hi: 'अनिवार्य दैनिक भोजन भत्ता',
  },
  driverServiceCharge: {
    en: 'Driver Service Charge',
    mr: 'ड्रायव्हर सेवा शुल्क',
    hi: 'ड्राइवर सेवा शुल्क',
  },
  advanceDepositPercentLabel: {
    en: 'Advance Deposit (20%)',
    mr: 'आगाऊ अनामत (२०%)',
    hi: 'अग्रिम जमा (२०%)',
  },
  accommodation: {
    en: "Driver's Night Stay",
    mr: 'ड्रायव्हरची रात्रीची सोय',
    hi: 'ड्राइवर का रात्रि विश्राम',
  },
  notRequired: {
    en: 'Not required (Same day return)',
    mr: 'आवश्यक नाही (त्याच दिवशी परती)',
    hi: 'आवश्यक नहीं (उसी दिन वापसी)',
  },
  accommodationProvided: {
    en: 'Provided by customer',
    mr: 'ग्राहकाकडून दिले जाईल',
    hi: 'ग्राहक द्वारा प्रदान किया जाएगा',
  },

  // Settings & Profile
  language: {
    en: 'Language',
    mr: 'भाषा',
    hi: 'भाषा',
  },
  theme: {
    en: 'Theme',
    mr: 'थीम',
    hi: 'थीम',
  },
  themeLight: {
    en: 'Light',
    mr: 'लाइट',
    hi: 'लाइट',
  },
  themeDark: {
    en: 'Dark',
    mr: 'गडद',
    hi: 'डार्क',
  },
  themeSystem: {
    en: 'System',
    mr: 'सिस्टम',
    hi: 'सिस्टम',
  },
  editProfile: {
    en: 'Edit Profile',
    mr: 'प्रोफाइल संपादित करा',
    hi: 'प्रोफ़ाइल संपादित करें',
  },
  emailReadOnly: {
    en: 'Email (Read Only)',
    mr: 'ईमेल (फक्त वाचन)',
    hi: 'ईमेल (केवल पढ़ने योग्य)',
  },
  profileUpdatedSuccess: {
    en: 'Profile updated successfully.',
    mr: 'प्रोफाइल यशस्वीरित्या अपडेट केली.',
    hi: 'प्रोफ़ाइल सफलतापूर्वक अपडेट की गई।',
  },
  profileUpdateError: {
    en: 'Unable to update profile. Please try again.',
    mr: 'प्रोफाइल अपडेट करणे शक्य नाही. कृपया पुन्हा प्रयत्न करा.',
    hi: 'प्रोफ़ाइल अपडेट करने में असमर्थ। कृपया पुनः प्रयास करें।',
  },
  verificationStatus: {
    en: 'Verification Status',
    mr: 'सत्यापन स्थिती',
    hi: 'सत्यापन स्थिति',
  },
  verified: {
    en: 'VERIFIED',
    mr: 'सत्यापित',
    hi: 'सत्यापित',
  },
  pendingVerification: {
    en: 'PENDING',
    mr: 'प्रलंबित',
    hi: 'लंबित',
  },

  // Rate Card & Driver Custom Terms
  localDayRate: {
    en: 'Local Day Rate ({hours} Hours)',
    mr: 'स्थानिक दैनिक दर ({hours} तास)',
    hi: 'स्थानीय दैनिक दर ({hours} घंटे)',
  },
  outstationDayRate: {
    en: 'Outstation Day Rate',
    mr: 'बाहेरगाव दैनिक दर',
    hi: 'आउटस्टेशन दैनिक दर',
  },
  extraHourRate: {
    en: 'Extra Hour Rate (₹/hr)',
    mr: 'अतिरिक्त तास दर (₹/तास)',
    hi: 'अतिरिक्त घंटा दर (₹/घंटा)',
  },
  driverTermsHeading: {
    en: 'Driver Terms & Conditions',
    mr: 'ड्रायव्हरच्या अटी आणि शर्ती',
    hi: 'ड्राइवर के नियम और शर्तें',
  },
  advanceRequiredLabel: {
    en: 'Advance Booking Deposit (₹)',
    mr: 'आगाऊ अनामत रक्कम (₹)',
    hi: 'अग्रिम बुकिंग जमा राशि (₹)',
  },
  optionalTermsNote: {
    en: 'Terms: Clean vehicle, midnight return rule, and driver code of conduct apply.',
    mr: 'अटी: मध्यरात्री परतीचा नियम आणि ड्रायव्हर आचारसंहिता लागू आहे.',
    hi: 'शर्तें: आधी रात तक वापसी का नियम और ड्राइवर आचार संहिता लागू है।',
  },
  multiDayDailyRateLabel: {
    en: 'Local, 2 or more days',
    mr: 'स्थानिक, 2 किंवा अधिक दिवस',
    hi: 'लोकल, 2 या अधिक दिन',
  },
  rateAppliesToTrip: {
    en: 'Applies to your trip',
    mr: 'तुमच्या प्रवासाला लागू',
    hi: 'आपकी यात्रा पर लागू',
  },
  customTermsLabel: {
    en: 'Driver Custom Terms / Instructions',
    mr: 'ड्रायव्हरच्या वैयक्तिक अटी / सूचना',
    hi: 'ड्राइवर के व्यक्तिगत नियम / निर्देश',
  },

  // Confirmations & Prompts
  confirmAcceptOfferPrompt: {
    en: 'Are you sure you want to accept this offer of ₹{amount}? This will confirm the booking at this price.',
    mr: 'तुम्हाला खरोखर ₹{amount} ची ही ऑफर स्वीकारायची आहे का? यामुळे या किमतीत बुकिंग निश्चित होईल.',
    hi: 'क्या आप वाकई ₹{amount} का यह प्रस्ताव स्वीकार करना चाहते हैं? इससे इस मूल्य पर बुकिंग की पुष्टि होगी।',
  },
  confirmDeclineOfferPrompt: {
    en: 'Are you sure you want to decline this price proposal?',
    mr: 'तुम्हाला खरोखर हा किंमत प्रस्ताव नाकारायचा आहे का?',
    hi: 'क्या आप वाकई इस मूल्य प्रस्ताव को अस्वीकार करना चाहते हैं?',
  },
  driverProfile: {
    en: 'Driver Profile',
    mr: 'ड्रायव्हर प्रोफाइल',
    hi: 'ड्राइवर प्रोफ़ाइल',
  },
  customerProfile: {
    en: 'Customer Profile',
    mr: 'ग्राहक प्रोफाइल',
    hi: 'ग्राहक प्रोफ़ाइल',
  },

  // Trip Requirements & Booking Flow
  whereTo: {
    en: 'Where to?',
    mr: 'कुठे जायचे आहे?',
    hi: 'कहाँ जाना है?',
  },
  tripBookingSubtitle: {
    en: 'Book a professional driver with daily-based pricing.',
    mr: 'दैनिक दरावर व्यावसायिक ड्रायव्हर बुक करा.',
    hi: 'दैनिक दरों पर एक पेशेवर ड्राइवर बुक करें।',
  },
  localWithinCity: {
    en: 'Local (Within City)',
    mr: 'स्थानिक (शहरांतर्गत)',
    hi: 'स्थानीय (शहर के अंदर)',
  },
  outstation: {
    en: 'Outstation',
    mr: 'बाहेरगाव (Outstation)',
    hi: 'आउटस्टेशन (बाहरी)',
  },
  schedule: {
    en: 'Schedule',
    mr: 'वेळापत्रक',
    hi: 'समय सारणी',
  },
  singleDay: {
    en: 'Single Day',
    mr: 'एक दिवस',
    hi: 'एक दिन',
  },
  multiDay: {
    en: 'Multi-Day',
    mr: 'अनेक दिवस',
    hi: 'कई दिन',
  },
  destinationCity: {
    en: 'Destination City (e.g. Pune, Goa, Mumbai, Belagavi)',
    mr: 'गंतव्य शहर (उदा. पुणे, गोवा, मुंबई, बेळगाव)',
    hi: 'गंतव्य शहर (उदा. पुणे, गोवा, मुंबई, बेलगाम)',
  },
  localDestinationArea: {
    en: 'Local Destination / Service Area',
    mr: 'स्थानिक ठिकाण / परिसर',
    hi: 'स्थानीय गंतव्य / सेवा क्षेत्र',
  },
  optionalTripDetails: {
    en: 'Optional trip details',
    mr: 'पर्यायी सहल तपशील',
    hi: 'वैकल्पिक यात्रा विवरण',
  },
  distanceKmOptional: {
    en: 'Estimated Distance (km, optional)',
    mr: 'अंदाजे अंतर (किमी, पर्यायी)',
    hi: 'अनुमानित दूरी (किमी, वैकल्पिक)',
  },
  findAvailableDrivers: {
    en: 'Find Available Drivers',
    mr: 'उपलब्ध ड्रायव्हर्स शोधा',
    hi: 'उपलब्ध ड्राइवर खोजें',
  },
  reviewBooking: {
    en: 'Review Booking',
    mr: 'बुकिंग पुनरावलोकन',
    hi: 'बुकिंग समीक्षा',
  },
  selectedDriver: {
    en: 'Selected Driver',
    mr: 'निवडलेला ड्रायव्हर',
    hi: 'चयनित ड्राइवर',
  },
  tripSummary: {
    en: 'Trip Summary',
    mr: 'सहल सारांश',
    hi: 'यात्रा सारांश',
  },
  estimatedIndicativeAmount: {
    en: 'Estimated Indicative Amount',
    mr: 'अंदाजे किंमत रक्कम',
    hi: 'अनुमानित सांकेतिक राशि',
  },
  sendBookingRequest: {
    en: 'Send Booking Request',
    mr: 'बुकिंग विनंती पाठवा',
    hi: 'बुकिंग अनुरोध भेजें',
  },
  sendingRequest: {
    en: 'Sending Request...',
    mr: 'विनंती पाठवत आहे...',
    hi: 'अनुरोध भेजा जा रहा है...',
  },
  requestSentTitle: {
    en: 'Request Sent!',
    mr: 'विनंती पाठवली!',
    hi: 'अनुरोध भेजा गया!',
  },
  waitingDriverAccept: {
    en: 'Waiting for the driver to accept.',
    mr: 'ड्रायव्हरने स्वीकारण्याची वाट पाहत आहे.',
    hi: 'ड्राइवर द्वारा स्वीकार किए जाने की प्रतीक्षा है।',
  },
  viewBookingDetails: {
    en: 'View Booking Details',
    mr: 'बुकिंग तपशील पहा',
    hi: 'बुकिंग विवरण देखें',
  },
  negotiateDisclaimer: {
    en: 'Indicative estimate only. You and the driver can discuss requirements and agree on the final price directly via in-app booking chat.',
    mr: 'फक्त अंदाजे रक्कम. तुम्ही आणि ड्रायव्हर इन-ॲप चॅटद्वारे गरजांवर चर्चा करून अंतिम किंमत ठरवू शकता.',
    hi: 'केवल अनुमानित राशि। आप और ड्राइवर इन-ऐप चैट के माध्यम से आवश्यकताओं पर चर्चा कर अंतिम मूल्य तय कर सकते हैं।',
  },

  // Available Drivers Filter
  filterAndSort: {
    en: 'Filter / Sort',
    mr: 'फिल्टर / क्रमवारी',
    hi: 'फ़िल्टर / क्रमबद्ध',
  },
  sortBy: {
    en: 'Sort By',
    mr: 'यानुसार क्रमवारी',
    hi: 'क्रमबद्ध करें',
  },
  sortRecommended: {
    en: 'Recommended',
    mr: 'शिफारस केलेले',
    hi: 'अनुशंसित',
  },
  sortRating: {
    en: 'Highest Rating',
    mr: 'सर्वोच्च रेटिंग',
    hi: 'उच्चतम रेटिंग',
  },
  sortExperience: {
    en: 'Most Experience',
    mr: 'सर्वाधिक अनुभव',
    hi: 'सर्वाधिक अनुभव',
  },
  sortRate: {
    en: 'Lowest Daily Rate',
    mr: 'कमी दैनिक दर',
    hi: 'न्यूनतम दैनिक दर',
  },
  ratingAny: {
    en: 'Any Rating',
    mr: 'कोणतेही रेटिंग',
    hi: 'कोई भी रेटिंग',
  },
  minimumRating: {
    en: 'Minimum Rating',
    mr: 'किमान रेटिंग',
    hi: 'न्यूनतम रेटिंग',
  },
  verifiedOnly: {
    en: 'Verified Drivers Only',
    mr: 'केवळ सत्यापित ड्रायव्हर्स',
    hi: 'केवल सत्यापित ड्राइवर',
  },
  apply: {
    en: 'Apply',
    mr: 'लागू करा',
    hi: 'लागू करें',
  },
  reset: {
    en: 'Reset',
    mr: 'रीसेट करा',
    hi: 'रीसेट करें',
  },

  // Driver Lifecycle & Operations
  driverContact: {
    en: 'Driver Contact',
    mr: 'ड्रायव्हर संपर्क',
    hi: 'ड्राइवर संपर्क',
  },
  customerContact: {
    en: 'Customer Contact',
    mr: 'ग्राहक संपर्क',
    hi: 'ग्राहक संपर्क',
  },
  startTrip: {
    en: 'Start Trip (In Progress)',
    mr: 'सहल सुरू करा (प्रगतीपथावर)',
    hi: 'यात्रा शुरू करें (प्रगति पर)',
  },
  completeTrip: {
    en: 'Complete Trip',
    mr: 'सहल पूर्ण करा',
    hi: 'यात्रा पूरी करें',
  },
  cancelTrip: {
    en: 'Cancel Trip',
    mr: 'सहल रद्द करा',
    hi: 'यात्रा रद्द करें',
  },
  writeReview: {
    en: 'Write a Review',
    mr: 'पुनरावलोकन लिहा',
    hi: 'समीक्षा लिखें',
  },
  submitReview: {
    en: 'Submit Review',
    mr: 'पुनरावलोकन सबमिट करा',
    hi: 'समीक्षा सबमिट करें',
  },
  reviewOptional: {
    en: 'Review (Optional)',
    mr: 'पुनरावलोकन (पर्यायी)',
    hi: 'समीक्षा (वैकल्पिक)',
  },
  howWasRide: {
    en: 'How was the ride?',
    mr: 'प्रवास कसा झाला?',
    hi: 'सवारी कैसी रही?',
  },
  selectRatingError: {
    en: 'Please select a rating from 1 to 5 stars.',
    mr: 'कृपया 1 ते 5 स्टार रेटिंग निवडा.',
    hi: 'कृपया 1 से 5 स्टार रेटिंग चुनें.',
  },
  reviewSubmittedSuccess: {
    en: 'Review submitted successfully.',
    mr: 'पुनरावलोकन यशस्वीरित्या सबमिट केले.',
    hi: 'समीक्षा सफलतापूर्वक सबमिट की गई।',
  },
  reviewSubmitError: {
    en: 'Unable to submit review. Please try again.',
    mr: 'पुनरावलोकन सबमिट करणे शक्य नाही. कृपया पुन्हा प्रयत्न करा.',
    hi: 'समीक्षा सबमिट करने में असमर्थ। कृपया पुनः प्रयास करें।',
  },
  reportUser: {
    en: 'Report',
    mr: 'तक्रार नोंदवा',
    hi: 'शिकायत दर्ज करें',
  },
  submitReport: {
    en: 'Submit Report',
    mr: 'तक्रार सबमिट करा',
    hi: 'शिकायत सबमिट करें',
  },
  reportConfidential: {
    en: 'This report is confidential and will not be shared with the driver.',
    mr: 'ही तक्रार गोपनीय आहे आणि ती ड्रायव्हरसोबत शेअर केली जाणार नाही.',
    hi: 'यह शिकायत गोपनीय है और ड्राइवर के साथ साझा नहीं की जाएगी।',
  },
  selectReasonError: {
    en: 'Please select a reason.',
    mr: 'कृपया एक कारण निवडा.',
    hi: 'कृपया एक कारण चुनें.',
  },
  reportSubmittedSuccess: {
    en: 'Your report has been submitted successfully.',
    mr: 'तुमची तक्रार यशस्वीरित्या सबमिट केली आहे.',
    hi: 'आपकी शिकायत सफलतापूर्वक सबमिट की गई है।',
  },
  reportSubmitError: {
    en: 'Unable to submit report. Please try again.',
    mr: 'तक्रार सबमिट करणे शक्य नाही. कृपया पुन्हा प्रयत्न करा.',
    hi: 'शिकायत सबमिट करने में असमर्थ। कृपया पुनः प्रयास करें।',
  },
  descriptionOptional: {
    en: 'Description (Optional)',
    mr: 'वर्णन (पर्यायी)',
    hi: 'विवरण (वैकल्पिक)',
  },
  provideDetails: {
    en: 'Provide additional details...',
    mr: 'अतिरिक्त तपशील द्या...',
    hi: 'अतिरिक्त विवरण प्रदान करें...',
  },
  catMisconduct: {
    en: 'Misconduct',
    mr: 'गैरवर्तन',
    hi: 'दुर्व्यवहार',
  },
  catIncorrectInfo: {
    en: 'Incorrect information',
    mr: 'चुकीची माहिती',
    hi: 'गलत जानकारी',
  },
  catUnprofessional: {
    en: 'Unprofessional behaviour',
    mr: 'अव्यावसायिक वर्तन',
    hi: 'अव्यवसायिक व्यवहार',
  },
  catOther: {
    en: 'Other',
    mr: 'इतर',
    hi: 'अन्य',
  },
  findReplacement: {
    en: 'Find Replacement Driver',
    mr: 'पर्यायी ड्रायव्हर शोधा',
    hi: 'वैकल्पिक ड्राइवर खोजें',
  },
  replacementBanner: {
    en: 'Replacement for cancelled booking (Attempt {attempt} of 2)',
    mr: 'रद्द केलेल्या बुकिंगसाठी पर्यायी ड्रायव्हर (प्रयत्न {attempt} पैकी 2)',
    hi: 'रद्द बुकिंग के लिए वैकल्पिक ड्राइवर (प्रयास {attempt} में से 2)',
  },
  noReplacementDrivers: {
    en: 'No replacement drivers available at this time.',
    mr: 'या वेळी कोणतेही पर्यायी ड्रायव्हर उपलब्ध नाहीत.',
    hi: 'इस समय कोई वैकल्पिक ड्राइवर उपलब्ध नहीं है।',
  },
  mySchedule: {
    en: 'My Schedule',
    mr: 'माझे वेळापत्रक',
    hi: 'मेरी समय सारणी',
  },
  markUnavailable: {
    en: 'Mark Unavailable',
    mr: 'अनुपलब्ध चिन्हांकित करा',
    hi: 'अनुपलब्ध चिह्नित करें',
  },
  setUnavailableSlot: {
    en: 'Set Unavailable Time Slot',
    mr: 'अनुपलब्ध वेळ स्लॉट सेट करा',
    hi: 'अनुपलब्ध समय स्लॉट सेट करें',
  },
  date: {
    en: 'Date',
    mr: 'तारीख',
    hi: 'तारीख',
  },
  slotStartTime: {
    en: 'Start Time',
    mr: 'सुरुवात वेळ',
    hi: 'प्रारंभ समय',
  },
  endTime: {
    en: 'End Time',
    mr: 'शेवटची वेळ',
    hi: 'समाप्ति समय',
  },
  deleteBlock: {
    en: 'Delete Block',
    mr: 'ब्लॉक हटवा',
    hi: 'ब्लॉक हटाएं',
  },
  viewTrip: {
    en: 'View Trip',
    mr: 'सहल पहा',
    hi: 'यात्रा देखें',
  },
  availableByDefaultTitle: {
    en: 'You are Available by Default',
    mr: 'तुम्ही डीफॉल्टनुसार उपलब्ध आहात',
    hi: 'आप डिफ़ॉल्ट रूप से उपलब्ध हैं',
  },
  availableByDefaultDesc: {
    en: 'Your calendar is clear. You will appear in customer searches. Add a block when you need to be away.',
    mr: 'तुमचे कॅलेंडर मोकळे आहे. तुम्ही ग्राहकांच्या शोधात दिसाल. तुम्हाला सुट्टी हवी असल्यास ब्लॉक जोडा.',
    hi: 'आपका कैलेंडर खाली है। आप ग्राहकों की खोज में दिखाई देंगे। जब आपको अनुपलब्ध रहना हो तो एक ब्लॉक जोड़ें।',
  },
  saveBlock: {
    en: 'Save Block',
    mr: 'ब्लॉक जतन करा',
    hi: 'ब्लॉक सहेजें',
  },
  identityVerification: {
    en: 'Identity & Document Verification',
    mr: 'ओळख आणि कागदपत्र पडताळणी',
    hi: 'पहचान एवं दस्तावेज़ सत्यापन',
  },
  submitVerificationRequest: {
    en: 'Submit Verification Request',
    mr: 'पडताळणी विनंती सबमिट करा',
    hi: 'सत्यापन अनुरोध सबमिट करें',
  },
  verificationUnderReview: {
    en: 'Your documents are being reviewed by the admin team. Please wait up to 24 hours.',
    mr: 'तुमच्या कागदपत्रांची ॲडमिन टीमद्वारे तपासणी सुरू आहे. कृपया २४ तासांपर्यंत प्रतीक्षा करा.',
    hi: 'आपके दस्तावेज़ों की व्यवस्थापक टीम द्वारा समीक्षा की जा रही है। कृपया 24 घंटे तक प्रतीक्षा करें।',
  },
  photoRequiredTitle: {
    en: 'Profile Photo Required',
    mr: 'प्रोफाइल फोटो आवश्यक आहे',
    hi: 'प्रोफ़ाइल फ़ोटो आवश्यक है',
  },
  photoRequiredDesc: {
    en: 'A clear driver profile photo selected from your device is strictly mandatory before submitting your verification request. Please upload your photo to proceed.',
    mr: 'पडताळणी विनंती सबमिट करण्यापूर्वी डिव्हाइसवरून स्पष्ट प्रोफाइल फोटो निवडणे अनिवार्य आहे. पुढे जाण्यासाठी कृपया फोटो अपलोड करा.',
    hi: 'सत्यापन अनुरोध सबमिट करने से पहले डिवाइस से स्पष्ट प्रोफ़ाइल फ़ोटो चुनना अनिवार्य है। आगे बढ़ने के लिए कृपया फ़ोटो अपलोड करें।',
  },
  uploadPhotoNow: {
    en: 'Upload Photo Now',
    mr: 'आत्ताच फोटो अपलोड करा',
    hi: 'अभी फ़ोटो अपलोड करें',
  },
  verificationSubmittedDesc: {
    en: 'Your profile photo and verification request have been submitted for admin review.',
    mr: 'तुमचा प्रोफाइल फोटो आणि पडताळणी विनंती ॲडमिन पुनरावलोकनासाठी सबमिट केली गेली आहे.',
    hi: 'आपकी प्रोफ़ाइल फ़ोटो और सत्यापन अनुरोध एडमिन समीक्षा के लिए सबमिट कर दिया गया है।',
  },
  verificationSubmitError: {
    en: 'Could not submit verification request.',
    mr: 'पडताळणी विनंती सबमिट करण्यात अक्षम.',
    hi: 'सत्यापन अनुरोध सबमिट नहीं किया जा सका।',
  },
  // Stage 5 Audit & Polish keys
  cancelBooking: {
    en: 'Cancel Booking',
    mr: 'बुकिंग रद्द करा',
    hi: 'बुकिंग रद्द करें',
  },
  cancelConfirmation: {
    en: 'Are you sure you want to cancel this booking?',
    mr: 'तुम्हाला खात्री आहे की तुम्ही हे बुकिंग रद्द करू इच्छिता?',
    hi: 'क्या आप वाकई यह बुकिंग रद्द करना चाहते हैं?',
  },
  cancelBookingHint: {
    en: 'Need to cancel this booking? You can cancel before the trip begins. Schedule blocks will be released.',
    mr: 'हे बुकिंग रद्द करायचे आहे? सहल सुरू होण्यापूर्वी तुम्ही कधीही रद्द करू शकता. वेळापत्रक मोकळे केले जाईल.',
    hi: 'यह बुकिंग रद्द करनी है? यात्रा शुरू होने से पहले आप किसी भी समय रद्द कर सकते हैं। समय सारणी मुक्त कर दी जाएगी।',
  },
  cancelTripPrompt: {
    en: 'Are you sure you want to cancel this trip?',
    mr: 'तुम्हाला खात्री आहे की तुम्ही ही सहल रद्द करू इच्छिता?',
    hi: 'क्या आप वाकई यह यात्रा रद्द करना चाहते हैं?',
  },
  yesCancel: {
    en: 'Yes, Cancel',
    mr: 'होय, रद्द करा',
    hi: 'हाँ, रद्द करें',
  },
  no: {
    en: 'No',
    mr: 'नाही',
    hi: 'नहीं',
  },
  recommended: {
    en: 'Recommended',
    mr: 'शिफारस केलेले',
    hi: 'अनुशंसित',
  },
  perDay: {
    en: '/day',
    mr: '/दिवस',
    hi: '/दिन',
  },
  yrsExp: {
    en: 'yrs exp',
    mr: 'वर्षे अनुभव',
    hi: 'वर्ष का अनुभव',
  },
  availableStatus: {
    en: 'Available',
    mr: 'उपलब्ध',
    hi: 'उपलब्ध',
  },
  actions: {
    en: 'Actions',
    mr: 'कृती',
    hi: 'कार्रवाइयां',
  },
  tripsCompleted: {
    en: 'Completed',
    mr: 'पूर्ण झाले',
    hi: 'पूर्ण हुआ',
  },
  activeTrips: {
    en: 'Active',
    mr: 'सक्रिय',
    hi: 'सक्रिय',
  },
  reliability: {
    en: 'Reliability',
    mr: 'विश्वसनीयता',
    hi: 'विश्वसनीयता',
  },
  standardRates: {
    en: 'Platform Standard Rates',
    mr: 'प्लॅटफॉर्म मानक दर',
    hi: 'प्लेटफॉर्म मानक दर',
  },
  manageRates: {
    en: 'Manage Standard Rates',
    mr: 'मानक दर व्यवस्थापित करा',
    hi: 'मानक दर प्रबंधित करें',
  },
  uploadProfilePhoto: {
    en: 'Upload Profile Photo',
    mr: 'प्रोफाइल फोटो अपलोड करा',
    hi: 'प्रोफाइल फोटो अपलोड करें',
  },
  changeProfilePhoto: {
    en: 'Change Profile Photo',
    mr: 'प्रोफाइल फोटो बदला',
    hi: 'प्रोफाइल फोटो बदलें',
  },
  photoRequired: {
    en: 'Profile photo is required',
    mr: 'प्रोफाइल फोटो आवश्यक आहे',
    hi: 'प्रोफाइल फोटो आवश्यक है',
  },
  recentReviews: {
    en: 'Recent Reviews',
    mr: 'अलीकडील पुनरावलोकने',
    hi: 'हाल की समीक्षाएं',
  },
  viewAllReviewsAction: {
    en: 'View all',
    mr: 'सर्व पहा',
    hi: 'सभी देखें',
  },
  noReviewsYet: {
    en: 'No reviews yet',
    mr: 'अद्याप कोणतीही पुनरावलोकने नाहीत',
    hi: 'अभी तक कोई समीक्षा नहीं',
  },
  nightAllowance: {
    en: 'Night Allowance',
    mr: 'रात्र भत्ता',
    hi: 'रात का भत्ता',
  },
  advanceDeposit: {
    en: 'Advance Deposit',
    mr: 'अग्रिम अनामत',
    hi: 'अग्रिम जमा',
  },
  cancellationPolicy: {
    en: 'Cancellation Policy',
    mr: 'रद्दीकरण धोरण',
    hi: 'रद्दीकरण नीति',
  },
  confirmedNextTrip: {
    en: 'Confirmed Next Trip',
    mr: 'पुष्टी केलेली पुढील सहल',
    hi: 'पुष्टि की गई अगली यात्रा',
  },
  authRequiredTitle: {
    en: 'Login Required',
    mr: 'लॉगिन आवश्यक',
    hi: 'लॉगिन आवश्यक',
  },
  authRequiredMessage: {
    en: 'Please log in to submit a booking request.',
    mr: 'बुकिंग विनंती सबमिट करण्यासाठी कृपया साइन इन करा.',
    hi: 'बुकिंग अनुरोध सबमिट करने के लिए कृपया साइन इन करें।',
  },
  bookingFailedTitle: {
    en: 'Request Failed',
    mr: 'विनंती अयशस्वी',
    hi: 'अनुरोध विफल',
  },
  bookingFailedMessage: {
    en: 'Unable to submit booking request. Please check your connection and try again.',
    mr: 'बुकिंग विनंती पाठवता आली नाही. कृपया आपले नेटवर्क तपासा आणि पुन्हा प्रयत्न करा.',
    hi: 'बुकिंग अनुरोध भेजा नहीं जा सका। कृपया अपना कनेक्शन जांचें और पुनः प्रयास करें।',
  },
  bookingPermissionDenied: {
    en: 'Permission denied. Please ensure your account is authenticated.',
    mr: 'परवानगी नाकारली. कृपया आपले खाते सत्यापित असल्याची खात्री करा.',
    hi: 'अनुमति अस्वीकृत। कृपया सुनिश्चित करें कि आपका खाता प्रमाणित है।',
  },
  driverNotFound: {
    en: 'Selected driver could not be verified. Please select a driver again.',
    mr: 'निवडलेला ड्रायव्हर पडताळला जाऊ शकला नाही. कृपया पुन्हा ड्रायव्हर निवडा.',
    hi: 'चयनित ड्राइवर सत्यापित नहीं किया जा सका। कृपया पुनः ड्राइवर चुनें।',
  },
  straightLineDistance: {
    en: 'Straight-line distance',
    mr: 'सरळ रेषेतील अंतर (अंदाजे)',
    hi: 'हवाई दूरी (अनुमानित)',
  },
  approxKm: {
    en: '≈ {km} km (approx.)',
    mr: '≈ {km} किमी (अंदाजे)',
    hi: '≈ {km} किमी (अनुमानित)',
  },
  enterAddressManually: {
    en: 'Enter address manually',
    mr: 'पत्ता स्वतः प्रविष्ट करा',
    hi: 'पता मैन्युअल रूप से दर्ज करें',
  },
  searchAddressInstead: {
    en: 'Search address instead',
    mr: 'पत्ता शोधा',
    hi: 'पता खोजें',
  },
  searchAddress: {
    en: 'Search Address',
    mr: 'पत्ता शोधा',
    hi: 'पता खोजें',
  },
  searchAddressPlaceholder: {
    en: 'Landmark, street or area',
    mr: 'खूण, रस्ता किंवा परिसर',
    hi: 'लैंडमार्क, सड़क या इलाका',
  },
  changeLocation: {
    en: 'Change Location',
    mr: 'ठिकाण बदला',
    hi: 'स्थान बदलें',
  },
  locationAreaLabel: {
    en: 'Area / Locality',
    mr: 'परिसर / विभाग',
    hi: 'क्षेत्र / इलाका',
  },
  locationAreaPlaceholder: {
    en: 'e.g. Tarabai Park, Shahupuri, Rajarampuri',
    mr: 'उदा. ताराबाई पार्क, शाहूपुरी, राजारामपुरी',
    hi: 'उदा. ताराबाई पार्क, शाहूपुरी, राजारामपुरी',
  },
  exactAddressLabel: {
    en: 'Exact Address / Landmark',
    mr: 'अचूक पत्ता / लँडमार्क',
    hi: 'सटीक पता / लैंडमार्क',
  },
  exactAddressPlaceholder: {
    en: 'Building, street, flat no., landmark',
    mr: 'इमारत, रस्ता, फ्लॅट क्र., लँडमार्क',
    hi: 'इमारत, सड़क, फ़्लैट नं., लैंडमार्क',
  },
  exactAddressHintShared: {
    en: 'Visible to the driver so they can reach your pickup point.',
    mr: 'ड्रायव्हरला दिसेल जेणेकरून ते तुमच्या पिकअप ठिकाणी पोहोचू शकतील.',
    hi: 'ड्राइवर को दिखाई देगा ताकि वे आपके पिकअप स्थान तक पहुँच सकें।',
  },
  exactAddressHintPrivate: {
    en: 'Shared with the driver only after they accept your request.',
    mr: 'ड्रायव्हरने विनंती स्वीकारल्यानंतरच त्यांच्याशी शेअर केले जाईल.',
    hi: 'ड्राइवर द्वारा अनुरोध स्वीकार करने के बाद ही उनके साथ साझा किया जाएगा।',
  },
  locationNoResults: {
    en: 'No matching places found. Enter the address manually below.',
    mr: 'कोणतीही जुळणारी ठिकाणे सापडली नाहीत. खाली पत्ता स्वतः टाका.',
    hi: 'कोई मेल खाते स्थान नहीं मिले। नीचे मैन्युअल रूप से पता दर्ज करें।',
  },
  locationSearchOffline: {
    en: 'Location search is offline. Enter the address manually below.',
    mr: 'स्थान शोध ऑफलाइन आहे. खाली पत्ता स्वतः टाका.',
    hi: 'स्थान खोज ऑफ़लाइन है। नीचे मैन्युअल रूप से पता दर्ज करें।',
  },
  locationSearchUnavailable: {
    en: 'Location search is unavailable. Enter the address manually below.',
    mr: 'स्थान शोध अनुपलब्ध आहे. खाली पत्ता स्वतः टाका.',
    hi: 'स्थान खोज अनुपलब्ध है। नीचे मैन्युअल रूप से पता दर्ज करें।',
  },
  openInGoogleMaps: {
    en: 'Open in Google Maps',
    mr: 'गुगल मॅप्समध्ये उघडा',
    hi: 'गूगल मैप्स में खोलें',
  },
  duplicateRequestTitle: {
    en: 'Duplicate Request',
    mr: 'दुहेरी विनंती',
    hi: 'डुप्लिकेट अनुरोध',
  },
  duplicateRequestMessage: {
    en: 'You already have an active request or booking with this driver for this time slot.',
    mr: 'तुमची या ड्रायव्हरकडे या वेळेसाठी आधीच एक सक्रिय विनंती किंवा बुकिंग आहे.',
    hi: 'इस समय स्लॉट के लिए आपके पास पहले से ही इस ड्राइवर के साथ एक सक्रिय अनुरोध या बुकिंग है।',
  },
  bookingNotSavedMessage: {
    en: 'The booking request was not saved. Please check your connection and try again.',
    mr: 'बुकिंग विनंती सेव्ह झाली नाही. कृपया तुमचे कनेक्शन तपासा आणि पुन्हा प्रयत्न करा.',
    hi: 'बुकिंग अनुरोध सहेजा नहीं गया। कृपया अपना कनेक्शन जांचें और पुनः प्रयास करें।',
  },
  bookingOutcomeUnknownMessage: {
    en: 'Could not confirm whether the request was saved. Please check My Bookings before retrying.',
    mr: 'विनंती सेव्ह झाली की नाही याची खात्री करता आली नाही. कृपया पुन्हा प्रयत्न करण्यापूर्वी माझे बुकिंग तपासा.',
    hi: 'पुष्टि नहीं हो सकी कि अनुरोध सहेजा गया या नहीं। पुनः प्रयास करने से पहले मेरी बुकिंग जांचें।',
  },
  confirmingRequest: {
    en: 'Confirming request...',
    mr: 'विनंतीची खात्री करत आहे...',
    hi: 'अनुरोध की पुष्टि की जा रही है...',
  },
  bookingDetailsIncomplete: {
    en: 'Some trip details are missing. Please go back and check the driver, date, and pickup location.',
    mr: 'काही प्रवासाचे तपशील अपूर्ण आहेत. कृपया मागे जाऊन ड्रायव्हर, तारीख आणि पिकअप ठिकाण तपासा.',
    hi: 'यात्रा का कुछ विवरण अधूरा है। कृपया वापस जाकर ड्राइवर, तारीख और पिकअप स्थान जाँचें।',
  },
  rateCardChangedTitle: {
    en: 'Rates Updated',
    mr: 'दर अद्ययावत केले',
    hi: 'दरें अपडेट की गईं',
  },
  rateCardChangedMessage: {
    en: 'The standard rates have changed. The price shown has been updated; please review it and send again.',
    mr: 'प्रमाणित दर बदलले आहेत. दाखवलेली किंमत अद्ययावत केली आहे; कृपया ती तपासून पुन्हा पाठवा.',
    hi: 'मानक दरें बदल गई हैं। दिखाई गई कीमत अपडेट कर दी गई है; कृपया उसे देखकर फिर से भेजें।',
  },
  rateCardUnavailableTitle: {
    en: 'Rates Unavailable',
    mr: 'दर अनुपलब्ध',
    hi: 'दरें अनुपलब्ध',
  },
  rateCardUnavailableMessage: {
    en: 'Could not load the current standard rates. Please check your connection and try again.',
    mr: 'सध्याचे प्रमाणित दर लोड करता आले नाहीत. कृपया इंटरनेट कनेक्शन तपासा आणि पुन्हा प्रयत्न करा.',
    hi: 'वर्तमान मानक दरें लोड नहीं हो सकीं। कृपया इंटरनेट कनेक्शन जांचें और फिर से प्रयास करें।',
  },
  scheduleConflictTitle: {
    en: 'Schedule Conflict',
    mr: 'वेळेचा ताळमेळ नाही',
    hi: 'समय का टकराव',
  },
  scheduleConflictMessage: {
    en: 'This driver is no longer available for the selected time. Please choose another driver or time.',
    mr: 'हा ड्रायव्हर निवडलेल्या वेळेसाठी उपलब्ध नाही. कृपया दुसरा ड्रायव्हर किंवा वेळ निवडा.',
    hi: 'यह ड्राइवर चुने गए समय के लिए उपलब्ध नहीं है। कृपया कोई दूसरा ड्राइवर या समय चुनें।',
  },
  governmentIdType: {
    en: 'Alternative Government Photo ID',
    mr: 'पर्यायी सरकारी फोटो ओळखपत्र',
    hi: 'वैकल्पिक सरकारी फोटो पहचान पत्र',
  },
  panCard: {
    en: 'PAN Card',
    mr: 'पॅन कार्ड',
    hi: 'पैन कार्ड',
  },
  voterId: {
    en: 'Voter ID',
    mr: 'मतदार ओळखपत्र',
    hi: 'वोटर आईडी',
  },
  passport: {
    en: 'Passport',
    mr: 'पासपोर्ट',
    hi: 'पासपोर्ट',
  },
  governmentIdNumber: {
    en: 'Government ID Document Number',
    mr: 'सरकारी ओळखपत्र दस्तऐवज क्रमांक',
    hi: 'सरकारी पहचान पत्र दस्तावेज़ नंबर',
  },
  govIdFormatHint: {
    en: 'Accepted documents: PAN card (e.g. ABCDE1234F), Voter ID, or Indian Passport.',
    mr: 'स्वीकार्य कागदपत्रे: पॅन कार्ड (उदा. ABCDE1234F), मतदार ओळखपत्र किंवा भारतीय पासपोर्ट.',
    hi: 'स्वीकार्य दस्तावेज़: पैन कार्ड (उदा. ABCDE1234F), वोटर आईडी, या भारतीय पासपोर्ट।',
  },
  invalidGovId: {
    en: 'Please enter a valid government ID document number.',
    mr: 'कृपया वैध सरकारी ओळखपत्र क्रमांक प्रविष्ट करा.',
    hi: 'कृपया एक मान्य सरकारी पहचान पत्र नंबर दर्ज करें।',
  },
  drivingLicenceNumber: {
    en: 'Driving Licence Number',
    mr: 'वाहन चालविण्याचा परवाना (DL) क्रमांक',
    hi: 'ड्राइविंग लाइसेंस (DL) नंबर',
  },
  dlFormatHint: {
    en: 'Format: State code + RTO + Year + 7 digits (e.g. MH12 20180012345)',
    mr: 'स्वरूप: राज्य कोड + RTO + वर्ष + ७ अंक (उदा. MH12 20180012345)',
    hi: 'प्रारूप: राज्य कोड + RTO + वर्ष + ७ अंक (उदा. MH12 20180012345)',
  },
  invalidDL: {
    en: 'Please enter a valid Indian Driving Licence number (e.g. MH12 20180012345).',
    mr: 'कृपया वैध भारतीय ड्रायव्हिंग लायसन्स क्रमांक प्रविष्ट करा (उदा. MH12 20180012345).',
    hi: 'कृपया एक मान्य भारतीय ड्राइविंग लाइसेंस नंबर दर्ज करें (उदा. MH12 20180012345)।',
  },
  verificationDisclaimer: {
    en: 'Notice: Platform document review is solely for onboarding eligibility and does not constitute statutory identity verification.',
    mr: 'सूचना: प्लॅटफॉर्म दस्तऐवज पुनरावलोकन केवळ ऑनबोर्डिंग पात्रतेसाठी आहे आणि ती वैधानिक ओळख पडताळणी नाही.',
    hi: 'सूचना: प्लेटफॉर्म दस्तावेज़ समीक्षा केवल ऑनबोर्डिंग पात्रता के लिए है और यह वैधानिक पहचान सत्यापन नहीं है।',
  },
  notif_trip_updated_offer_superseded_title: {
    en: 'Trip Updated & Offer Superseded',
    mr: 'सहल बदलली आणि ऑफर रद्द झाली',
    hi: 'यात्रा अपडेट हुई और ऑफ़र निरस्त हुआ',
  },
  notif_trip_updated_offer_superseded_body: {
    en: 'The customer updated trip details for {date}. Any pending offer was superseded. Please review the updated trip and submit a new offer if needed.',
    mr: 'ग्राहकाने {date} साठी सहल तपशील अद्यतनित केले. प्रलंबित ऑफर रद्द झाली. कृपया सहल तपासा आणि नवीन ऑफर पाठवा.',
    hi: 'ग्राहक ने {date} के लिए यात्रा विवरण अपडेट किया। लंबित ऑफ़र निरस्त हो गया। कृपया विवरण देखें और नया ऑफ़र भेजें।',
  },
  driverSuspendedError: {
    en: 'This driver is currently suspended and cannot accept booking requests.',
    mr: 'हा चालक सध्या निलंबित आहे आणि बुकिंग विनंत्या स्वीकारू शकत नाही.',
    hi: 'यह ड्राइवर वर्तमान में निलंबित है और बुकिंग अनुरोध स्वीकार नहीं कर सकता।',
  },
  // Two-Party Trip Confirmation
  driverHasArrivedTitle: {
    en: 'Driver Has Arrived!',
    mr: 'चालक पोहोचला आहे!',
    hi: 'ड्राइवर पहुंच गया है!',
  },
  driverStartPrompt: {
    en: 'Your driver has arrived at the pickup location and requested to start the trip. Are you in the vehicle and ready to go?',
    mr: 'तुमचा चालक पिकअप ठिकाणी पोहोचला आहे आणि सहल सुरू करण्याची विनंती केली आहे. तुम्ही गाडीत आहात आणि जाण्यासाठी तयार आहात का?',
    hi: 'आपका ड्राइवर पिकअप स्थान पर पहुंच गया है और यात्रा शुरू करने का अनुरोध किया है। क्या आप वाहन में हैं और जाने के लिए तैयार हैं?',
  },
  confirmAndStartTrip: {
    en: 'Confirm & Start Trip',
    mr: 'पुष्टी करा आणि सहल सुरू करा',
    hi: 'पुष्टि करें और यात्रा शुरू करें',
  },
  reportSafetyConcernBtn: {
    en: 'I have a safety concern / Not with driver',
    mr: 'मला सुरक्षिततेची चिंता आहे / चालकासोबत नाही',
    hi: 'मुझे सुरक्षा संबंधी चिंता है / ड्राइवर के साथ नहीं',
  },
  safetyConcernTitle: {
    en: 'Customer Reported a Safety Concern',
    mr: 'ग्राहकाने सुरक्षिततेची चिंता नोंदवली',
    hi: 'ग्राहक ने सुरक्षा संबंधी चिंता दर्ज की',
  },
  safetyConcernDesc: {
    en: 'Trip start has been paused for safety review.',
    mr: 'सुरक्षा पुनरावलोकनासाठी सहल सुरू करणे थांबवले आहे.',
    hi: 'सुरक्षा समीक्षा के लिए यात्रा शुरू करना रोक दिया गया है।',
  },
  driverCompletedTitle: {
    en: 'Confirm Safe Arrival & Completion',
    mr: 'सुरक्षित आगमन आणि पूर्णतेची पुष्टी करा',
    hi: 'सुरक्षित आगमन और पूर्णता की पुष्टि करें',
  },
  driverCompletePrompt: {
    en: 'Your driver has reached the destination and requested trip completion. Please confirm that you have safely arrived.',
    mr: 'तुमचा चालक गंतव्यस्थानी पोहोचला आहे आणि सहल पूर्ण करण्याची विनंती केली आहे. कृपया तुम्ही सुरक्षित पोहोचल्याची पुष्टी करा.',
    hi: 'आपका ड्राइवर गंतव्य स्थान पर पहुंच गया है और यात्रा पूरी करने का अनुरोध किया है। कृपया पुष्टि करें कि आप सुरक्षित पहुंच गए हैं।',
  },
  confirmTripCompleted: {
    en: 'Confirm Safe Arrival & Complete Trip',
    mr: 'सुरक्षित आगमन पुष्टी करा आणि सहल पूर्ण करा',
    hi: 'सुरक्षित आगमन पुष्टि करें और यात्रा पूरी करें',
  },
  driverArrivedStart: {
    en: 'Driver Arrived / Request Start',
    mr: 'चालक पोहोचला / सहल सुरू करण्याची विनंती करा',
    hi: 'ड्राइवर पहुंच गया / शुरू करने का अनुरोध करें',
  },
  requestCompleteTrip: {
    en: 'Request Trip Completion',
    mr: 'सहल पूर्ण करण्याची विनंती करा',
    hi: 'यात्रा पूरी करने का अनुरोध करें',
  },
  waitingCustomerConfirmation: {
    en: 'Waiting for Customer Confirmation...',
    mr: 'ग्राहक पुष्टी करण्याची वाट पाहत आहे...',
    hi: 'ग्राहक की पुष्टि की प्रतीक्षा है...',
  },
  waitingCompletionConfirmation: {
    en: 'Waiting for Customer to Confirm Arrival...',
    mr: 'ग्राहक आगमनाची पुष्टी करण्याची वाट पाहत आहे...',
    hi: 'ग्राहक द्वारा आगमन की पुष्टि की प्रतीक्षा है...',
  },
  // Monthly Driver Revenue Report
  monthlyEarningsReport: {
    en: 'Monthly Earnings Report',
    mr: 'मासिक कमाई अहवाल',
    hi: 'मासिक कमाई रिपोर्ट',
  },
  selectMonthYear: {
    en: 'Select Month & Year',
    mr: 'महिना आणि वर्ष निवडा',
    hi: 'महीना और वर्ष चुनें',
  },
  saveOrSharePdf: {
    en: 'Save / Share PDF',
    mr: 'पीडीएफ जतन / शेअर करा',
    hi: 'पीडीएफ सहेजें / शेयर करें',
  },
  printReport: {
    en: 'Print Report',
    mr: 'अहवाल मुद्रित करा',
    hi: 'रिपोर्ट प्रिंट करें',
  },
  totalMonthlyRevenue: {
    en: 'Total Monthly Revenue',
    mr: 'एकूण मासिक महसूल',
    hi: 'कुल मासिक राजस्व',
  },
  completedTrips: {
    en: 'Completed Trips',
    mr: 'पूर्ण झालेल्या सहली',
    hi: 'पूर्ण हुई यात्राएं',
  },
  baseDriverFares: {
    en: 'Base Driver Fares',
    mr: 'मूळ चालक भाडे',
    hi: 'मूल ड्राइवर किराया',
  },
  foodAllowanceReimbursements: {
    en: 'Food Allowance Reimbursements',
    mr: 'अन्न भत्ता परतावा',
    hi: 'भोजन भत्ता प्रतिपूर्ति',
  },
  nightOvertimeAllowances: {
    en: 'Night & Overtime Allowances',
    mr: 'रात्र आणि ओव्हरटाईम भत्ते',
    hi: 'रात और ओवरटाइम भत्ते',
  },
  tollsAndExtras: {
    en: 'Tolls & Extras',
    mr: 'टोल आणि अतिरिक्त खर्च',
    hi: 'टोल और अतिरिक्त शुल्क',
  },
  noCompletedTripsMonth: {
    en: 'No completed bookings found for this month.',
    mr: 'या महिन्यासाठी कोणतीही पूर्ण झालेली बुकिंग आढळली नाही.',
    hi: 'इस महीने के लिए कोई पूर्ण बुकिंग नहीं मिली।',
  },
  tripStartedTitle: {
    en: 'Trip Started',
    mr: 'प्रवास सुरू झाला',
    hi: 'यात्रा शुरू हुई',
  },
  tripStartedMessage: {
    en: 'Have a safe journey! The trip is now in progress.',
    mr: 'तुमचा प्रवास सुरक्षित होवो! प्रवास आता सुरू झाला आहे.',
    hi: 'आपकी यात्रा सुरक्षित रहे! यात्रा अब शुरू हो चुकी है।',
  },
  tripStartRequestedTitle: {
    en: 'Trip Start Requested',
    mr: 'प्रवास सुरू करण्याची विनंती पाठवली',
    hi: 'यात्रा शुरू करने का अनुरोध भेजा गया',
  },
  tripStartRequestedMessage: {
    en: 'You have notified the customer that you arrived. Trip will start once they confirm.',
    mr: 'तुम्ही पोहचल्याचे ग्राहकाला कळवले आहे. ग्राहकाने पुष्टी केल्यावर प्रवास सुरू होईल.',
    hi: 'आपने ग्राहक को सूचित किया है कि आप पहुंच गए हैं। ग्राहक द्वारा पुष्टि करने पर यात्रा शुरू होगी।',
  },
  driverArrivedSentDesc: {
    en: 'You marked that you have arrived. Trip will transition to In Progress once the customer confirms.',
    mr: 'तुम्ही आल्याची नोंद केली आहे. ग्राहकाने पुष्टी केल्यावर प्रवास सुरू होईल.',
    hi: 'आपने आगमन दर्ज किया है। ग्राहक के पुष्टि करने के बाद यात्रा शुरू होगी।',
  },
  reportSafetyConcernTitle: {
    en: 'Report Safety Concern',
    mr: 'सुरक्षा अडचण नोंदवा',
    hi: 'सुरक्षा चिंता दर्ज करें',
  },
  safetyConcernPrompt: {
    en: 'Are you experiencing a safety concern or is the driver not at your location? Trip start will be halted.',
    mr: 'तुम्हाला काही सुरक्षेची अडचण आहे का किंवा चालक तुमच्या ठिकाणी नाही का? प्रवास थांबवला जाईल.',
    hi: 'क्या आपको कोई सुरक्षा चिंता है या चालक आपके स्थान पर नहीं है? यात्रा रोक दी जाएगी।',
  },
  haltStart: {
    en: 'Halt Trip Start',
    mr: 'प्रवास सुरू करणे थांबवा',
    hi: 'यात्रा शुरू करना रोकें',
  },
  safetyConcernReportedTitle: {
    en: 'Trip Start Paused',
    mr: 'प्रवास सुरू करणे थांबवले आहे',
    hi: 'यात्रा प्रारंभ रोक दिया गया है',
  },
  safetyConcernReportedMessage: {
    en: 'Trip start has been paused for safety review. Our support team has been notified.',
    mr: 'सुरक्षेच्या तपासणीसाठी प्रवास थांबवला आहे. आमच्या सपोर्ट टीमला कळवले आहे.',
    hi: 'सुरक्षा समीक्षा के लिए यात्रा रोक दी गई है। हमारी सहायता टीम को सूचित कर दिया गया है।',
  },
  tripCompletedTitle: {
    en: 'Trip Completed',
    mr: 'प्रवास पूर्ण झाला',
    hi: 'यात्रा पूरी हुई',
  },
  tripCompletedThanks: {
    en: 'Thank you for riding with Spare Driver!',
    mr: 'स्पेअर ड्रायव्हरसोबत प्रवास केल्याबद्दल धन्यवाद!',
    hi: 'स्पेयर ड्राइवर के साथ यात्रा करने के लिए धन्यवाद!',
  },
  tripCompletedPrompt: {
    en: 'Thank you for riding with Spare Driver! Please take a moment to rate and review your driver.',
    mr: 'स्पेयर ड्रायव्हरसोबत प्रवास केल्याबद्दल धन्यवाद! कृपया तुमच्या चालकाचे मूल्यांकन करा.',
    hi: 'स्पेयर ड्राइवर के साथ यात्रा करने के लिए धन्यवाद! कृपया अपने चालक का मूल्यांकन करें।',
  },
  completionRequestedTitle: {
    en: 'Trip Completion Requested',
    mr: 'प्रवास पूर्ण करण्याची विनंती पाठवली',
    hi: 'यात्रा पूर्ण करने का अनुरोध भेजा गया',
  },
  completionRequestedMessage: {
    en: 'Completion request sent to customer. The booking will close once customer confirms safe arrival.',
    mr: 'ग्राहकाला प्रवास पूर्ण झाल्याची विनंती पाठवली आहे. ग्राहकाने पुष्टी केल्यावर बुकिंग पूर्ण होईल.',
    hi: 'ग्राहक को यात्रा पूर्ण होने का अनुरोध भेजा गया है। ग्राहक की पुष्टि के बाद बुकिंग समाप्त होगी।',
  },
  completionSentDesc: {
    en: 'Completion request sent. Once customer confirms safe arrival, the trip will be marked Completed.',
    mr: 'पूर्णतेची विनंती पाठवली. ग्राहकाने सुरक्षित आगमनाची पुष्टी केल्यावर प्रवास पूर्ण म्हणून नोंदवला जाईल.',
    hi: 'पूर्णता अनुरोध भेजा गया। ग्राहक द्वारा सुरक्षित आगमन की पुष्टि करने पर यात्रा पूरी चिह्नित होगी।',
  },
  rateAndReview: {
    en: 'Rate & Review',
    mr: 'मूल्यांकन व पुनरावलोकन',
    hi: 'रेट और समीक्षा करें',
  },
  later: {
    en: 'Later',
    mr: 'नंतर',
    hi: 'बाद में',
  },
  bookingNotFound: {
    en: 'Booking not found.',
    mr: 'बुकिंग सापडले नाही.',
    hi: 'बुकिंग नहीं मिली।',
  },
  estimatedReturnTime: {
    en: 'Estimated Return Time',
    mr: 'अंदाजे परतीची वेळ',
    hi: 'अनुमानित वापसी का समय',
  },
  respondToOffer: {
    en: 'Respond to Offer',
    mr: 'ऑफरला उत्तर द्या',
    hi: 'ऑफ़र का उत्तर दें',
  },
  chatAndNegotiate: {
    en: 'Chat & Negotiate',
    mr: 'चॅट करा व किंमत ठरवा',
    hi: 'चैट करें व कीमत तय करें',
  },
  mapViewUnavailable: {
    en: 'Map view unavailable. Please check location permissions or network connection.',
    mr: 'नकाशा उपलब्ध नाही. कृपया स्थान परवानगी किंवा इंटरनेट तपासा.',
    hi: 'मानचित्र उपलब्ध नहीं है। कृपया स्थान अनुमति या नेटवर्क जांचें।',
  },
  noDriversAvailable: {
    en: 'No drivers available in this area right now.',
    mr: 'या भागात सध्या कोणतेही चालक उपलब्ध नाहीत.',
    hi: 'इस क्षेत्र में अभी कोई चालक उपलब्ध नहीं हैं।',
  },
  verification: {
    en: 'Verification',
    mr: 'पडताळणी',
    hi: 'सत्यापन',
  },
  contactRequestSentTitle: {
    en: 'Contact Request Sent',
    mr: 'संपर्क विनंती पाठवली',
    hi: 'संपर्क अनुरोध भेजा गया',
  },
  previousCustomerReferences: {
    en: 'Previous Customer References',
    mr: 'मागील ग्राहकांचे संदर्भ',
    hi: 'पिछले ग्राहकों के संदर्भ',
  },
  newDriverWelcomeTitle: {
    en: 'New Verified Driver',
    mr: 'नवीन पडताळलेला चालक',
    hi: 'नए सत्यापित चालक',
  },
  newDriverWelcomeDesc: {
    en: 'Commercial DL & ID Verified by our admin team. Be the first to review this driver!',
    mr: 'व्यावसायिक परवाना आणि ओळखपत्र आमच्या अ‍ॅडमिन टीमने पडताळले आहे. पहिले पुनरावलोकन तुम्ही द्या!',
    hi: 'कमर्शियल लाइसेंस और पहचान पत्र हमारी एडमिन टीम ने सत्यापित किए हैं। पहली समीक्षा आप दें!',
  },
  customerReviews: {
    en: 'Customer Reviews',
    mr: 'ग्राहक अभिप्राय',
    hi: 'ग्राहक समीक्षाएं',
  },
  verifiedTrip: {
    en: 'Verified Trip',
    mr: 'पडताळलेला प्रवास',
    hi: 'सत्यापित यात्रा',
  },
  total: {
    en: 'Total',
    mr: 'एकूण',
    hi: 'कुल',
  },
  notes: {
    en: 'Notes',
    mr: 'नोंदी',
    hi: 'नोट्स',
  },
  agreeToReferenceTitle: {
    en: 'Agree to be a Reference?',
    mr: 'संदर्भ म्हणून संमती देता का?',
    hi: 'क्या संदर्भ बनने की सहमति है?',
  },
  agreeToReferenceDesc: {
    en: 'Allow future customers to see your rating and review as a verified reference for this driver.',
    mr: 'भविष्यातील ग्राहकांना या चालकासाठी तुमचा पडताळलेला संदर्भ पाहण्याची परवानगी द्या.',
    hi: 'भविष्य के ग्राहकों को इस चालक के लिए आपका सत्यापित संदर्भ देखने की अनुमति दें।',
  },
  consentRequired: {
    en: 'Consent Required',
    mr: 'संमती आवश्यक आहे',
    hi: 'सहमति आवश्यक है',
  },
  cancelled: {
    en: 'Cancelled',
    mr: 'रद्द केले',
    hi: 'रद्द',
  },
  notif_trip_start_req_title: {
    en: 'Driver Arrived / Start Trip',
    mr: 'चालक आले आहेत / प्रवास सुरू करा',
    hi: 'चालक पहुंच गए हैं / यात्रा शुरू करें',
  },
  notif_trip_start_req_body: {
    en: 'Your driver has arrived at the pickup location. Please confirm when you are in the vehicle.',
    mr: 'तुमचे चालक पिकअप ठिकाणी आले आहेत. तुम्ही वाहनात बसल्यावर कृपया पुष्टी करा.',
    hi: 'आपके चालक पिकअप स्थान पर पहुंच गए हैं। कृपया वाहन में बैठने पर पुष्टि करें।',
  },
  notif_safety_concern_title: {
    en: 'Safety Alert: Trip Start Halted',
    mr: 'सुरक्षा सूचना: प्रवास थांबवला आहे',
    hi: 'सुरक्षा अलर्ट: यात्रा रोक दी गई है',
  },
  notif_safety_concern_body: {
    en: 'Customer reported a safety concern for booking on {date}. Trip start is paused.',
    mr: '{date} च्या बुकिंगसाठी ग्राहकाने सुरक्षा अडचण नोंदवली आहे. प्रवास थांबवला आहे.',
    hi: '{date} की बुकिंग के लिए ग्राहक ने सुरक्षा चिंता दर्ज की है। यात्रा रोक दी गई है।',
  },
  notif_trip_complete_req_title: {
    en: 'Confirm Trip Completion',
    mr: 'प्रवास पूर्ण झाल्याची पुष्टी करा',
    hi: 'यात्रा पूरी होने की पुष्टि करें',
  },
  notif_trip_complete_req_body: {
    en: 'Your driver marked the trip on {date} as completed. Please confirm your safe arrival.',
    mr: 'चालकाने {date} चा प्रवास पूर्ण नोंदवला आहे. कृपया सुरक्षित आगमनाची पुष्टी करा.',
    hi: 'चालक ने {date} की यात्रा को पूर्ण चिह्नित किया है। कृपया सुरक्षित आगमन की पुष्टि करें।',
  },
  status_confirm_arrival: {
    en: 'Confirm Arrival',
    mr: 'आगमन पुष्टी करा',
    hi: 'आगमन की पुष्टि करें',
  },
  status_driver_arrived: {
    en: 'Driver Arrived',
    mr: 'चालक पोहचले आहेत',
    hi: 'चालक पहुंच गए हैं',
  },
  status_safety_paused: {
    en: 'Safety Paused',
    mr: 'सुरक्षा तपासणीसाठी थांबवले',
    hi: 'सुरक्षा के लिए रोका गया',
  },
  platformStandardRatesApply: {
    en: 'Minimum Daily Rates',
    mr: 'किमान दैनिक दर',
    hi: 'न्यूनतम दैनिक दरें',
  },
  platformStandardRatesSummary: {
    en: '{local}/day Local • {outstation}/day Outstation • {food}/day Mandatory Food Allowance • Duty {hours} hrs',
    mr: '{local}/दिवस स्थानिक • {outstation}/दिवस बाह्यगाव • {food}/दिवस अनिवार्य जेवण भत्ता • ड्यूटी {hours} तास',
    hi: '{local}/दिन स्थानीय • {outstation}/दिन आउटस्टेशन • {food}/दिन अनिवार्य भोजन भत्ता • ड्यूटी {hours} घंटे',
  },
  allDriversStandardRatesNote: {
    en: 'You set your own daily rates at or above these Admin minimums, and keep 100% of your trip fare (0% commission).',
    mr: 'तुम्ही या अ‍ॅडमिन किमान दरांइतके किंवा त्याहून जास्त दैनिक दर स्वतः ठरवता आणि प्रवास भाड्याचे 100% तुम्हालाच मिळतात (0% कमिशन).',
    hi: 'आप इन एडमिन न्यूनतम दरों के बराबर या उससे अधिक अपनी दैनिक दरें खुद तय करते हैं और यात्रा किराए का 100% आपको मिलता है (0% कमीशन)।',
  },
  zeroFeeVerificationTitle: {
    en: '100% Free Driver Onboarding',
    mr: '१००% मोफत चालक नोंदणी',
    hi: '100% निःशुल्क चालक ऑनबोर्डिंग',
  },
  zeroFeeVerificationBody: {
    en: 'Spare Driver charges ₹0 verification or registration fee. Upload your commercial Driving Licence & Govt Photo ID manually for review.',
    mr: 'स्पेअर ड्रायव्हर कोणतेही पडताळणी किंवा नोंदणी शुल्क घेत नाही. पुनरावलोकनासाठी तुमचा व्यावसायिक ड्रायव्हिंग लायसन्स व सरकारी ओळखपत्र अपलोड करा.',
    hi: 'स्पेयर ड्राइवर कोई सत्यापन या पंजीकरण शुल्क नहीं लेता है। समीक्षा के लिए अपना वाणिज्यिक ड्राइविंग लाइसेंस और सरकारी पहचान पत्र अपलोड करें।',
  },
  dlExpiryDate: {
    en: 'DL Expiry Date',
    mr: 'लायसन्स कालबाह्यता तारीख',
    hi: 'लाइसेंस समाप्ति तिथि',
  },
  dlExpiryPlaceholder: {
    en: 'YYYY-MM-DD (Tap to select)',
    mr: 'YYYY-MM-DD (तारीख निवडा)',
    hi: 'YYYY-MM-DD (तिथि चुनें)',
  },
  dlExpiryInvalid: {
    en: 'Enter a valid DL expiry date (YYYY-MM-DD) that has not expired.',
    mr: 'कृपया वैध आणि कालबाह्य न झालेली लायसन्स तारीख (YYYY-MM-DD) निवडा.',
    hi: 'कृपया मान्य और समाप्त न हुई लाइसेंस तिथि (YYYY-MM-DD) दर्ज करें।',
  },
  dlExpiredError: {
    en: 'Your Driving Licence appears to be expired. Please renew it before applying.',
    mr: 'तुमचा ड्रायव्हिंग लायसन्स कालबाह्य झाला आहे. कृपया नूतनीकरण करून अर्ज करा.',
    hi: 'आपका ड्राइविंग लाइसेंस समाप्त हो चुका है। कृपया नवीनीकरण के बाद आवेदन करें।',
  },
  dlExpiringSoonNotice: {
    en: 'Note: Your licence expires within 30 days. Please keep renewal ready.',
    mr: 'टीप: तुमचा लायसन्स ३० दिवसांत कालबाह्य होत आहे. कृपया नूतनीकरण तयार ठेवा.',
    hi: 'नोट: आपका लाइसेंस 30 दिनों में समाप्त हो रहा है। कृपया नवीनीकरण तैयार रखें।',
  },
  dlVehicleClassesLabel: {
    en: 'Licence Vehicle Classes',
    mr: 'परवाना वाहन श्रेणी',
    hi: 'लाइसेंस वाहन श्रेणियां',
  },
  dlVehicleClassesHint: {
    en: 'Select at least one vehicle class endorsed on your licence.',
    mr: 'तुमच्या लायसन्सवरील किमान एक वाहन श्रेणी निवडा.',
    hi: 'अपने लाइसेंस पर अंकित कम से कम एक वाहन श्रेणी चुनें।',
  },
  dlVehicleClassesRequired: {
    en: 'Please select at least one licence vehicle class.',
    mr: 'कृपया किमान एक परवाना वाहन श्रेणी निवडा.',
    hi: 'कृपया कम से कम एक लाइसेंस वाहन श्रेणी चुनें।',
  },
  govIdFormatHintPan: {
    en: '10-character PAN format: 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F).',
    mr: '१०-अक्षरी पॅन कार्ड स्वरूप: ५ अक्षरे, ४ अंक, १ अक्षर (उदा. ABCDE1234F).',
    hi: '10-अक्षर पैन प्रारूप: 5 अक्षर, 4 अंक, 1 अक्षर (उदा. ABCDE1234F)।',
  },
  govIdFormatHintVoter: {
    en: '10-character Voter ID (EPIC) format: 3 letters + 7 digits (e.g. ABC1234567).',
    mr: '१०-अक्षरी मतदार ओळखपत्र (EPIC) स्वरूप: ३ अक्षरे + ७ अंक (उदा. ABC1234567).',
    hi: '10-अक्षर वोटर आईडी (EPIC) प्रारूप: 3 अक्षर + 7 अंक (उदा. ABC1234567)।',
  },
  govIdFormatHintPassport: {
    en: '8-character Indian Passport format: 1 letter + 7 digits (e.g. J1234567).',
    mr: '८-अक्षरी भारतीय पासपोर्ट स्वरूप: १ अक्षर + ७ अंक (उदा. J1234567).',
    hi: '8-अक्षर भारतीय पासपोर्ट प्रारूप: 1 अक्षर + 7 अंक (उदा. J1234567)।',
  },
  aadhaarNotAllowedError: {
    en: 'Aadhaar numbers are strictly excluded. Please use PAN, Voter ID, or Passport.',
    mr: 'आधार क्रमांक वापरण्यास सक्त मनाई आहे. कृपया पॅन, मतदार ओळखपत्र किंवा पासपोर्ट वापरा.',
    hi: 'आधार नंबर का उपयोग सख्त वर्जित है। कृपया पैन, वोटर आईडी या पासपोर्ट का उपयोग करें।',
  },
  imageTooLargeForUpload: {
    en: 'Selected image exceeds the 250 KB upload limit. Please crop or pick a smaller photo.',
    mr: 'निवडलेला फोटो २५० KB मर्यादेपेक्षा मोठा आहे. कृपया क्रॉप करा किंवा लहान फोटो निवडा.',
    hi: 'चुनी गई छवि 250 KB की सीमा से बड़ी है। कृपया क्रॉप करें या छोटी फ़ोटो चुनें।',
  },
  continueWithGoogle: {
    en: 'Continue with Google',
    mr: 'Google सह पुढे जा',
    hi: 'Google के साथ जारी रखें',
  },
  orDivider: {
    en: 'OR',
    mr: 'किंवा',
    hi: 'या',
  },
  googleSignInCancelled: {
    en: 'Google sign-in was cancelled.',
    mr: 'Google साइन-इन रद्द केले गेले.',
    hi: 'Google साइन-इन रद्द किया गया।',
  },
  googleSignInInProgress: {
    en: 'Google sign-in is already in progress. Please wait.',
    mr: 'Google साइन-इन आधीच सुरू आहे. कृपया प्रतीक्षा करा.',
    hi: 'Google साइन-इन पहले से चल रहा है। कृपया प्रतीक्षा करें।',
  },
  googlePlayServicesUnavailable: {
    en: 'Google Play Services are unavailable or outdated on this device.',
    mr: 'या डिव्हाइसवर Google Play सेवा उपलब्ध नाहीत किंवा कालबाह्य आहेत.',
    hi: 'इस डिवाइस पर Google Play सेवाएं उपलब्ध नहीं हैं या पुरानी हैं।',
  },
  googleDeveloperError: {
    en: 'Google Sign-In configuration mismatch. Please contact support.',
    mr: 'Google साइन-इन कॉन्फिगरेशन त्रुटी आढळली. कृपया समर्थनाशी संपर्क साधा.',
    hi: 'Google साइन-इन कॉन्फ़िगरेशन त्रुटि। कृपया सहायता से संपर्क करें।',
  },
  googleSignInFailed: {
    en: 'Unable to sign in with Google. Please try again.',
    mr: 'Google द्वारे साइन-इन करता आले नाही. कृपया पुन्हा प्रयत्न करा.',
    hi: 'Google से साइन-इन नहीं हो सका। कृपया पुनः प्रयास करें।',
  },
  completeGoogleProfileTitle: {
    en: 'Complete Your Profile',
    mr: 'तुमचे प्रोफाइल पूर्ण करा',
    hi: 'अपनी प्रोफ़ाइल पूरी करें',
  },
  completeGoogleProfileDesc: {
    en: 'Signed in with Google. Confirm your mobile number to finish setting up your account.',
    mr: 'Google सह साइन-इन झाले आहे. खाते तयार करण्यासाठी मोबाइल नंबर तपासा.',
    hi: 'Google से साइन-इन हो गया है। खाता पूरा करने के लिए अपना मोबाइल नंबर दर्ज करें।',
  },
  finishSetup: {
    en: 'Complete Setup',
    mr: 'नोंदणी पूर्ण करा',
    hi: 'सेटअप पूरा करें',
  },
  googleChooseRoleHint: {
    en: 'Google account connected. Choose how you want to use Spare Driver:',
    mr: 'Google खाते जोडले आहे. स्पेअर ड्रायव्हर कसे वापरायचे ते निवडा:',
    hi: 'Google खाता जुड़ा हुआ है। चुनें कि आप स्पेयर ड्राइवर का उपयोग कैसे करना चाहते हैं:',
  },
  incompleteProfileChooseRoleHint: {
    en: 'Your profile setup is incomplete. Choose your role to finish:',
    mr: 'तुमच्या खात्याचे प्रोफाइल अपूर्ण आहे. पूर्ण करण्यासाठी तुमची भूमिका निवडा:',
    hi: 'आपकी प्रोफ़ाइल सेटअप अधूरी है। पूरा करने के लिए अपनी भूमिका चुनें:',
  },
  completeAccountProfileTitle: {
    en: 'Finish Account Setup',
    mr: 'खाते सेटअप पूर्ण करा',
    hi: 'खाता सेटअप पूरा करें',
  },
  completeAccountProfileDesc: {
    en: 'Your login succeeded, but your profile details were missing. Confirm your name and mobile number below.',
    mr: 'तुमचे लॉगिन यशस्वी झाले, पण प्रोफाइल माहिती अपूर्ण होती. खाली तुमचे नाव व मोबाइल नंबर नोंदवा.',
    hi: 'आपका लॉगिन सफल रहा, लेकिन प्रोफ़ाइल जानकारी अधूरी थी। नीचे अपना नाम और मोबाइल नंबर दर्ज करें।',
  },
  profileLoadErrorTitle: {
    en: 'Unable to Load Account Profile',
    mr: 'खाते प्रोफाइल लोड करता आले नाही',
    hi: 'खाता प्रोफ़ाइल लोड नहीं हो सकी',
  },
  profileLoadErrorDesc: {
    en: 'You are signed in, but your profile could not be read from the server. Check your connection or Firestore permissions and retry.',
    mr: 'तुम्ही साइन-इन आहात, पण सर्व्हरवरून तुमचे प्रोफाइल वाचता आले नाही. इंटरनेट किंवा परवानग्या तपासून पुन्हा प्रयत्न करा.',
    hi: 'आप साइन-इन हैं, लेकिन सर्वर से आपकी प्रोफ़ाइल पढ़ी नहीं जा सकी। अपना कनेक्शन या अनुमतियां जांचकर पुनः प्रयास करें।',
  },
  retry: {
    en: 'Retry',
    mr: 'पुन्हा प्रयत्न करा',
    hi: 'पुनः प्रयास करें',
  },
  signOut: {
    en: 'Sign Out',
    mr: 'साइन आउट करा',
    hi: 'साइन आउट करें',
  },
  authErrorInvalidEmail: {
    en: 'Please enter a valid email address.',
    mr: 'कृपया वैध ईमेल पत्ता प्रविष्ट करा.',
    hi: 'कृपया एक मान्य ईमेल पता दर्ज करें।',
  },
  authErrorInvalidCredentials: {
    en: 'Invalid email or password.',
    mr: 'ईमेल किंवा पासवर्ड चुकीचा आहे.',
    hi: 'अमान्य ईमेल या पासवर्ड।',
  },
  authErrorUserDisabled: {
    en: 'This account has been disabled. Contact support.',
    mr: 'हे खाते निष्क्रिय केले गेले आहे. समर्थनाशी संपर्क साधा.',
    hi: 'यह खाता अक्षम कर दिया गया है। सहायता से संपर्क करें।',
  },
  authErrorEmailInUse: {
    en: 'This email is already registered. Please log in instead.',
    mr: 'हा ईमेल आधीच नोंदणीकृत आहे. कृपया लॉगिन करा.',
    hi: 'यह ईमेल पहले से पंजीकृत है। कृपया लॉगिन करें।',
  },
  authErrorPhoneAlreadyRegistered: {
    en: 'This mobile number is already registered as a {role}. Each mobile number can only hold one role.',
    mr: 'हा मोबाईल नंबर आधीच {role} म्हणून नोंदणीकृत आहे. एका मोबाईल नंबरवर फक्त एकच भूमिका ठेवता येते.',
    hi: 'यह मोबाइल नंबर पहले से {role} के रूप में पंजीकृत है। एक मोबाइल नंबर से केवल एक ही भूमिका हो सकती है।',
  },
  authErrorWeakPassword: {
    en: 'Password must be at least 6 characters long.',
    mr: 'पासवर्ड किमान ६ अक्षरांचा असावा.',
    hi: 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।',
  },
  authErrorTooManyRequests: {
    en: 'Too many attempts. Please wait a moment and try again.',
    mr: 'अनेक प्रयत्न झाले आहेत. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा.',
    hi: 'बहुत अधिक प्रयास किए गए हैं। कृपया थोड़ी देर बाद पुनः प्रयास करें।',
  },
  authErrorNetwork: {
    en: 'Unable to connect. Please check your internet connection.',
    mr: 'इंटरनेट कनेक्शन नाही. कृपया नेटवर्क तपासा.',
    hi: 'कनेक्ट नहीं हो पा रहा है। कृपया अपना इंटरनेट कनेक्शन जांचें।',
  },
  authErrorProfilePermissionDenied: {
    en: 'Database permission denied while saving profile. Please check Firestore rules.',
    mr: 'प्रोफाइल जतन करताना डेटाबेस परवानगी नाकारली गेली.',
    hi: 'प्रोफ़ाइल सहेजते समय डेटाबेस अनुमति अस्वीकार की गई।',
  },
  authErrorGeneric: {
    en: 'Authentication failed. Please try again.',
    mr: 'प्रमाणीकरण अयशस्वी झाले. कृपया पुन्हा प्रयत्न करा.',
    hi: 'प्रमाणीकरण विफल रहा। कृपया पुनः प्रयास करें।',
  },
  dateAtTime: {
    en: '{date} at {time}',
    mr: '{date} रोजी {time}',
    hi: '{date} को {time}',
  },
  durationHoursShort: {
    en: '{hours}h',
    mr: '{hours} तास',
    hi: '{hours} घंटे',
  },
  hrsUnit: {
    en: 'hrs',
    mr: 'तास',
    hi: 'घंटे',
  },
  pickupPrefix: {
    en: 'Pickup',
    mr: 'पिकअप',
    hi: 'पिकअप',
  },
  asDirected: {
    en: 'As directed',
    mr: 'दिलेल्या सूचनेनुसार',
    hi: 'निर्देशानुसार',
  },
  mandatoryTag: {
    en: '(Mandatory)',
    mr: '(अनिवार्य)',
    hi: '(अनिवार्य)',
  },
  daysBracket: {
    en: '({count} days)',
    mr: '({count} दिवस)',
    hi: '({count} दिन)',
  },
  driverLabel: {
    en: 'Driver',
    mr: 'चालक',
    hi: 'चालक',
  },
  customerLabel: {
    en: 'Customer',
    mr: 'ग्राहक',
    hi: 'ग्राहक',
  },
  processingLabel: {
    en: 'Processing...',
    mr: 'प्रक्रिया सुरू आहे...',
    hi: 'प्रक्रिया जारी है...',
  },
  uploadingLabel: {
    en: 'Uploading...',
    mr: 'अपलोड होत आहे...',
    hi: 'अपलोड हो रहा है...',
  },
  notAuthenticatedError: {
    en: 'Not authenticated',
    mr: 'प्रमाणीकरण उपलब्ध नाही',
    hi: 'प्रमाणीकरण उपलब्ध नहीं है',
  },
  permissionRequiredTitle: {
    en: 'Permission Required',
    mr: 'परवानगी आवश्यक आहे',
    hi: 'अनुमति आवश्यक है',
  },
  validationErrorTitle: {
    en: 'Validation Error',
    mr: 'पडताळणी त्रुटी',
    hi: 'सत्यापन त्रुटि',
  },
  uploadFailedTitle: {
    en: 'Upload Failed',
    mr: 'अपलोड अयशस्वी',
    hi: 'अपलोड विफल',
  },
  couldNotPickImage: {
    en: 'Could not pick image.',
    mr: 'फोटो निवडता आला नाही.',
    hi: 'छवि चुनी नहीं जा सकी।',
  },
  invalidPhotoFormat: {
    en: 'Invalid photo format.',
    mr: 'फोटो स्वरूप अयोग्य आहे.',
    hi: 'अमान्य फोटो प्रारूप।',
  },
  cameraPermissionRequired: {
    en: 'Camera permission is required.',
    mr: 'कॅमेरा परवानगी आवश्यक आहे.',
    hi: 'कैमरा अनुमति आवश्यक है।',
  },
  galleryAccessRequired: {
    en: 'Gallery access is required.',
    mr: 'गॅलरी परवानगी आवश्यक आहे.',
    hi: 'गैलरी अनुमति आवश्यक है।',
  },
  exampleNamePlaceholder: {
    en: 'e.g. Rohan Patil',
    mr: 'उदा. रोहन पाटील',
    hi: 'उदा. रोहन पाटिल',
  },
  exampleEmailPlaceholder: {
    en: 'e.g. rohan@example.com',
    mr: 'उदा. rohan@example.com',
    hi: 'उदा. rohan@example.com',
  },
  exampleYearsPlaceholder: {
    en: 'e.g. 5',
    mr: 'उदा. 5',
    hi: 'उदा. 5',
  },
  exampleDistancePlaceholder: {
    en: 'e.g. 250',
    mr: 'उदा. 250',
    hi: 'उदा. 250',
  },
  notesPlaceholder: {
    en: 'e.g. Car model, luggage space',
    mr: 'उदा. कारचे मॉडेल, सामानाची जागा',
    hi: 'उदा. कार मॉडल, सामान की जगह',
  },
  writeReviewFallbackQuote: {
    en: 'Great experience with this driver!',
    mr: 'या चालकासोबतचा अनुभव उत्तम होता!',
    hi: 'इस चालक के साथ बहुत अच्छा अनुभव रहा!',
  },
  titleFindReplacement: {
    en: 'Find Replacement',
    mr: 'पर्यायी चालक शोधा',
    hi: 'वैकल्पिक चालक खोजें',
  },
  adminTabDashboard: {
    en: 'Dashboard',
    mr: 'डॅशबोर्ड',
    hi: 'डैशबोर्ड',
  },
  adminTabVerify: {
    en: 'Verify',
    mr: 'पडताळणी',
    hi: 'सत्यापन',
  },
  adminTabReports: {
    en: 'Reports',
    mr: 'तक्रारी',
    hi: 'रिपोर्ट्स',
  },
  adminTabUsers: {
    en: 'Users',
    mr: 'वापरकर्ते',
    hi: 'उपयोगकर्ता',
  },
  adminTabStats: {
    en: 'Stats',
    mr: 'आकडेवारी',
    hi: 'आंकड़े',
  },
  titleVerificationQueue: {
    en: 'Verification Queue',
    mr: 'पडताळणी रांग',
    hi: 'सत्यापन कतार',
  },
  titleReviewDriver: {
    en: 'Review Driver',
    mr: 'चालक पडताळणी',
    hi: 'चालक समीक्षा',
  },
  titleAdminReports: {
    en: 'Reports',
    mr: 'तक्रार यादी',
    hi: 'रिपोर्ट्स',
  },
  titleReportDetails: {
    en: 'Report Details',
    mr: 'तक्रार तपशील',
    hi: 'रिपोर्ट विवरण',
  },
  titleUserManagement: {
    en: 'User Management',
    mr: 'वापरकर्ता व्यवस्थापन',
    hi: 'उपयोगकर्ता प्रबंधन',
  },
  titleUserDetails: {
    en: 'User Details',
    mr: 'वापरकर्ता तपशील',
    hi: 'उपयोगकर्ता विवरण',
  },
  titleStandardRates: {
    en: 'Standard Rates',
    mr: 'मानक दरपत्रक',
    hi: 'मानक दरें',
  },
  failedSendMessage: {
    en: 'Failed to send message.',
    mr: 'संदेश पाठवता आला नाही.',
    hi: 'संदेश भेजा नहीं जा सका।',
  },
  invalidPositiveAmount: {
    en: 'Please enter a valid positive amount.',
    mr: 'कृपया वैध सकारात्मक रक्कम प्रविष्ट करा.',
    hi: 'कृपया मान्य सकारात्मक राशि दर्ज करें।',
  },
  failedSubmitProposal: {
    en: 'Failed to submit proposal.',
    mr: 'प्रस्ताव पाठवता आला नाही.',
    hi: 'प्रस्ताव सबमिट नहीं हो सका।',
  },
  failedUpdateOffer: {
    en: 'Failed to update offer.',
    mr: 'प्रस्ताव अद्यतनित करता आला नाही.',
    hi: 'प्रस्ताव अपडेट नहीं हो सका।',
  },
  replacementBadge: {
    en: 'Replacement',
    mr: 'पर्यायी',
    hi: 'वैकल्पिक',
  },
  driverPendingLabel: {
    en: 'Driver pending...',
    mr: 'चालक प्रतीक्षेत...',
    hi: 'चालक प्रतीक्षारत...',
  },
  approxStraightLineDist: {
    en: '~{km} km (straight-line)',
    mr: '~{km} किमी (सरळ रेषा अंतर)',
    hi: '~{km} किमी (सीधी दूरी)',
  },
  locationPermissionNotGranted: {
    en: 'Location permission was not granted. Please search or enter manually.',
    mr: 'लोकेशन परवानगी मिळाली नाही. कृपया शोधा किंवा स्वतः पत्ता भरा.',
    hi: 'लोकेशन अनुमति नहीं मिली। कृपया खोजें या मैन्युअल रूप से दर्ज करें।',
  },
  couldNotRetrieveLocation: {
    en: 'Could not retrieve device location. Enter address manually.',
    mr: 'डिव्हाइस लोकेशन मिळवता आले नाही. कृपया पत्ता स्वतः प्रविष्ट करा.',
    hi: 'डिवाइस लोकेशन प्राप्त नहीं हो सकी। पता मैन्युअल रूप से दर्ज करें।',
  },
  gpsCoordinatesActive: {
    en: 'GPS coordinates active',
    mr: 'GPS निर्देशांक सक्रिय',
    hi: 'GPS निर्देशांक सक्रिय',
  },
  manualEntryLabel: {
    en: 'Manual entry',
    mr: 'स्वतः प्रविष्ट',
    hi: 'मैन्युअल प्रविष्टि',
  },
  determiningGpsLocation: {
    en: 'Determining GPS location...',
    mr: 'GPS लोकेशन शोधत आहे...',
    hi: 'GPS लोकेशन प्राप्त की जा रही है...',
  },
  useCurrentLocation: {
    en: 'Use Current Location',
    mr: 'सध्याचे लोकेशन वापरा',
    hi: 'वर्तमान लोकेशन उपयोग करें',
  },
  mapPickupMissingCoords: {
    en: 'The entered pickup location has no GPS coordinates. Choose an address from search to see the 10 km discovery radius map.',
    mr: 'प्रविष्ट केलेल्या पिकअप पत्त्याचे GPS निर्देशांक नाहीत. १० किमी नकाशा पाहण्यासाठी शोधातून पत्ता निवडा.',
    hi: 'दर्ज पिकअप स्थान में GPS निर्देशांक नहीं हैं। 10 किमी मानचित्र देखने के लिए खोज से पता चुनें।',
  },
  mapSelectPickupPrompt: {
    en: 'Select a pickup location to view nearby drivers on the 10 km discovery map.',
    mr: '१० किमी नकाशावर जवळचे चालक पाहण्यासाठी पिकअप ठिकाण निवडा.',
    hi: '10 किमी मानचित्र पर नजदीकी चालक देखने के लिए पिकअप स्थान चुनें।',
  },
  mapDiscoveryRadiusActive: {
    en: '10 km discovery radius active',
    mr: '१० किमी शोध परिघ सक्रिय',
    hi: '10 किमी खोज दायरा सक्रिय',
  },
  mapTapViewProfile: {
    en: 'Tap to view profile →',
    mr: 'प्रोफाइल पाहण्यासाठी टॅप करा →',
    hi: 'प्रोफ़ाइल देखने के लिए टैप करें →',
  },
  mapRadiusBadgeCount: {
    en: '10 km straight-line radius • {count} available',
    mr: '१० किमी सरळ रेषा परिघ • {count} उपलब्ध',
    hi: '10 किमी सीधी दूरी दायरा • {count} उपलब्ध',
  },
  reviewsCountLabel: {
    en: '{count} reviews',
    mr: '{count} पुनरावलोकने',
    hi: '{count} समीक्षाएं',
  },
  yrsExpShort: {
    en: '{years} yrs exp',
    mr: '{years} वर्षे अनुभव',
    hi: '{years} वर्ष अनुभव',
  },
  passwordResetSent: {
    en: 'Password reset email sent! Check your inbox.',
    mr: 'पासवर्ड रीसेट ईमेल पाठवला आहे! कृपया तुमचा इनबॉक्स तपासा.',
    hi: 'पासवर्ड रीसेट ईमेल भेजा गया! अपना इनबॉक्स जांचें।',
  },
  failedSendResetEmail: {
    en: 'Failed to send reset email.',
    mr: 'रीसेट ईमेल पाठवता आला नाही.',
    hi: 'रीसेट ईमेल भेजा नहीं जा सका।',
  },
  driverArrivedBannerHome: {
    en: 'Driver has arrived! Tap to confirm and start trip.',
    mr: 'चालक पोहचले आहेत! प्रवास सुरू करण्यासाठी पुष्टी करा.',
    hi: 'चालक पहुंच गए हैं! यात्रा शुरू करने के लिए पुष्टि करें।',
  },
  completionReqBannerHome: {
    en: 'Driver requested completion! Tap to confirm arrival.',
    mr: 'चालकाने प्रवास पूर्ण विनंती पाठवली आहे! आगमन पुष्टी करा.',
    hi: 'चालक ने यात्रा समाप्ति का अनुरोध भेजा है! आगमन की पुष्टि करें।',
  },
  bookingStatistics: {
    en: 'Booking Statistics',
    mr: 'बुकिंग आकडेवारी',
    hi: 'बुकिंग आंकड़े',
  },
  totalLabel: {
    en: 'Total',
    mr: 'एकूण',
    hi: 'कुल',
  },
  completedLabel: {
    en: 'Completed',
    mr: 'पूर्ण',
    hi: 'पूर्ण',
  },
  cancelledLabel: {
    en: 'Cancelled',
    mr: 'रद्द',
    hi: 'रद्द',
  },
  reliabilitySummary: {
    en: 'Reliability Summary',
    mr: 'विश्वासार्हता सारांश',
    hi: 'विश्वसनीयता सारांश',
  },
  reliabilityGoodStanding: {
    en: 'Excellent cancellation ratio. Account is in good standing.',
    mr: 'उत्कृष्ट रद्दीकरण प्रमाण. तुमचे खाते उत्तम स्थितीत आहे.',
    hi: 'उत्कृष्ट रद्दीकरण अनुपात। आपका खाता अच्छी स्थिति में है।',
  },
  pleaseLoginReference: {
    en: 'Please log in to request contact with a reference.',
    mr: 'संदर्भ संपर्क विनंती पाठवण्यासाठी कृपया लॉगिन करा.',
    hi: 'संदर्भ संपर्क अनुरोध भेजने के लिए कृपया लॉगिन करें।',
  },
  prospectiveCustomer: {
    en: 'Prospective Customer',
    mr: 'इच्छुक ग्राहक',
    hi: 'संभावित ग्राहक',
  },
  referenceContactSentMsg: {
    en: 'A secure in-app contact request has been sent to {name}. When accepted, you will be notified in-app. Phone numbers are kept completely private.',
    mr: '{name} यांना सुरक्षित इन-अ‍ॅप संपर्क विनंती पाठवली आहे. स्वीकारल्यावर तुम्हाला अ‍ॅपमध्ये सूचना मिळेल. फोन नंबर पूर्णपणे गोपनीय ठेवले जातात.',
    hi: '{name} को सुरक्षित इन-ऐप संपर्क अनुरोध भेजा गया है। स्वीकार किए जाने पर आपको ऐप में सूचित किया जाएगा। फोन नंबर पूरी तरह निजी रखे जाते हैं।',
  },
  failedContactRequest: {
    en: 'Failed to send contact request.',
    mr: 'संपर्क विनंती पाठवता आली नाही.',
    hi: 'संपर्क अनुरोध भेजा नहीं जा सका।',
  },
  reviewsCountBadge: {
    en: '{count} Reviews',
    mr: '{count} पुनरावलोकने',
    hi: '{count} समीक्षाएं',
  },
  yearsShortVal: {
    en: '{years} Yrs',
    mr: '{years} वर्षे',
    hi: '{years} वर्ष',
  },
  rateCardAndTerms: {
    en: 'Rate Card & Terms',
    mr: 'दरपत्रक आणि अटी',
    hi: 'दर कार्ड और शर्तें',
  },
  aboutSection: {
    en: 'About',
    mr: 'माहिती',
    hi: 'परिचय',
  },
  defaultDriverBio: {
    en: 'Professional driver on Spare Driver platform.',
    mr: 'स्पेअर ड्रायव्हर प्लॅटफॉर्मवरील व्यावसायिक चालक.',
    hi: 'स्पेयर ड्राइवर प्लेटफ़ॉर्म पर पेशेवर चालक।',
  },
  maxTwoRefs: {
    en: 'Max 2',
    mr: 'कमाल २',
    hi: 'अधिकतम 2',
  },
  tripCompletedMonthLabel: {
    en: 'Trip completed: {month}',
    mr: 'प्रवास पूर्ण: {month}',
    hi: 'यात्रा पूर्ण: {month}',
  },
  requestSentCheck: {
    en: 'Request Sent',
    mr: 'विनंती पाठवली',
    hi: 'अनुरोध भेजा गया',
  },
  requestInAppContact: {
    en: 'Request In-App Contact',
    mr: 'इन-अ‍ॅप संपर्क विनंती करा',
    hi: 'इन-ऐप संपर्क अनुरोध करें',
  },
  bookThisDriver: {
    en: 'Book This Driver',
    mr: 'या चालकाला बुक करा',
    hi: 'इस चालक को बुक करें',
  },
  extraHourMutuallyAgreed: {
    en: '(only when mutually agreed)',
    mr: '(फक्त परस्पर संमतीने)',
    hi: '(केवल आपसी सहमति से)',
  },
  selectedOnMapLabel: {
    en: 'Selected on Map:',
    mr: 'नकाशावर निवडलेले:',
    hi: 'मानचित्र पर चयनित:',
  },
  noDriversWithin10Km: {
    en: 'No drivers found within 10 km',
    mr: '१० किमी परिघात कोणताही चालक उपलब्ध नाही',
    hi: '10 किमी के भीतर कोई चालक नहीं मिला',
  },
  noDriversWithin10KmDesc: {
    en: 'No free drivers within 10 km of {area} at this time. Try another time or pickup area.',
    mr: 'या वेळी {area} पासून १० किमीच्या आत कोणताही चालक उपलब्ध नाही. दुसरी वेळ किंवा पिकअप भाग वापरून पहा.',
    hi: 'इस समय {area} के 10 किमी के अंदर कोई चालक उपलब्ध नहीं है। दूसरा समय या पिकअप क्षेत्र आज़माएं।',
  },
  yourPickupFallback: {
    en: 'your pickup',
    mr: 'तुमचे पिकअप ठिकाण',
    hi: 'आपका पिकअप स्थान',
  },
  tryAdjustingDateTime: {
    en: 'Try adjusting your trip date or time.',
    mr: 'कृपया प्रवासाची तारीख किंवा वेळ बदलून पहा.',
    hi: 'कृपया अपनी यात्रा की तिथि या समय बदलकर देखें।',
  },
  sortNearestDistance: {
    en: 'Nearest (~km straight-line)',
    mr: 'सर्वात जवळचा (~किमी अंतर)',
    hi: 'सबसे नज़दीकी (~किमी दूरी)',
  },
  fullDayLabel: {
    en: 'Full Day',
    mr: 'पूर्ण दिवस',
    hi: 'पूरा दिन',
  },
  localCityLabel: {
    en: 'Local City',
    mr: 'स्थानिक शहर',
    hi: 'स्थानीय शहर',
  },
  bookingDatePastError: {
    en: 'Booking date cannot be in the past',
    mr: 'बुकिंगची तारीख मागील असू शकत नाही',
    hi: 'बुकिंग की तिथि बीती हुई नहीं हो सकती',
  },
  endDateBeforeStartError: {
    en: 'End date cannot be earlier than start date',
    mr: 'शेवटची तारीख सुरुवातीच्या तारखेपूर्वीची असू शकत नाही',
    hi: 'समाप्ति तिथि प्रारंभ तिथि से पहले नहीं हो सकती',
  },
  driverServiceChargeLabel: {
    en: 'Driver Service',
    mr: 'चालक सेवा शुल्क',
    hi: 'चालक सेवा शुल्क',
  },
  failedProcessBooking: {
    en: 'Failed to process booking details.',
    mr: 'बुकिंग तपशील प्रक्रिया करता आले नाहीत.',
    hi: 'बुकिंग विवरण संसाधित नहीं हो सका।',
  },
  unableLoadBookingNetwork: {
    en: 'Unable to load booking details. Please check your network connection.',
    mr: 'बुकिंग तपशील लोड करता आले नाहीत. कृपया नेटवर्क तपासा.',
    hi: 'बुकिंग विवरण लोड नहीं हो सका। कृपया अपना नेटवर्क जांचें।',
  },
  failedCancelBooking: {
    en: 'Failed to cancel booking.',
    mr: 'बुकिंग रद्द करता आली नाही.',
    hi: 'बुकिंग रद्द नहीं हो सकी।',
  },
  failedConfirmTripStart: {
    en: 'Failed to confirm trip start.',
    mr: 'प्रवास सुरू पुष्टी करता आली नाही.',
    hi: 'यात्रा प्रारंभ की पुष्टि नहीं हो सकी।',
  },
  failedReportSafetyConcern: {
    en: 'Failed to report safety concern.',
    mr: 'सुरक्षा तक्रार नोंदवता आली नाही.',
    hi: 'सुरक्षा चिंता दर्ज नहीं हो सकी।',
  },
  failedConfirmTripCompletion: {
    en: 'Failed to confirm trip completion.',
    mr: 'प्रवास पूर्ण पुष्टी करता आली नाही.',
    hi: 'यात्रा समाप्ति की पुष्टि नहीं हो सकी।',
  },
  safetyConcernDefaultDetails: {
    en: 'Customer reported driver not present or safety issue at pickup location.',
    mr: 'ग्राहकाने पिकअप ठिकाणी चालक उपस्थित नसल्याची किंवा सुरक्षेची समस्या नोंदवली.',
    hi: 'ग्राहक ने पिकअप स्थान पर चालक न होने या सुरक्षा समस्या की सूचना दी।',
  },
  driverAssignedLabel: {
    en: 'Driver Assigned',
    mr: 'चालक नेमलेला',
    hi: 'चालक नियुक्त',
  },
  agreedPriceSummaryDesc: {
    en: 'Final mutually agreed trip price settled directly with driver.',
    mr: 'चालकासोबत परस्पर संमतीने ठरलेली अंतिम प्रवास रक्कम.',
    hi: 'चालक के साथ आपसी सहमति से तय अंतिम यात्रा शुल्क।',
  },
  indicativePriceSummaryDesc: {
    en: 'Initial estimate based on daily rates. You and the driver can negotiate.',
    mr: 'दैनिक दरांवर आधारित प्रारंभिक अंदाज. तुम्ही आणि चालक चर्चा करू शकता.',
    hi: 'दैनिक दरों पर आधारित प्रारंभिक अनुमान। आप और चालक बातचीत कर सकते हैं।',
  },
  monthlyReportCardSub: {
    en: 'Itemized driver earnings, {food}/day food, tolls & PDF export',
    mr: 'चालक कमाई, {food}/दिवस जेवण भत्ता, टोल आणि PDF अहवाल',
    hi: 'चालक आय, {food}/दिन भोजन, टोल और PDF निर्यात',
  },
  viewTripActionsBtn: {
    en: 'View Trip Actions',
    mr: 'प्रवास नियंत्रण पहा',
    hi: 'यात्रा नियंत्रण देखें',
  },
  completeTripBtn: {
    en: 'Complete Trip',
    mr: 'प्रवास पूर्ण करा',
    hi: 'यात्रा पूरी करें',
  },
  failedUpdateBookingStatus: {
    en: 'Failed to update booking status.',
    mr: 'बुकिंग स्थिती अद्यतनित करता आली नाही.',
    hi: 'बुकिंग स्थिति अपडेट नहीं हो सकी।',
  },
  failedRequestTripStart: {
    en: 'Failed to request trip start.',
    mr: 'प्रवास सुरू करण्याची विनंती पाठवता आली नाही.',
    hi: 'यात्रा प्रारंभ अनुरोध नहीं भेजा जा सका।',
  },
  confirmCompletePrompt: {
    en: 'Have you arrived at the destination and dropped off the customer?',
    mr: 'तुम्ही गंतव्यस्थानी पोहोचून ग्राहकाला सुरक्षित सोडले आहे का?',
    hi: 'क्या आप गंतव्य पर पहुंचकर ग्राहक को उतार चुके हैं?',
  },
  requestCompletionBtn: {
    en: 'Request Completion',
    mr: 'पूर्ण झाल्याची विनंती करा',
    hi: 'समाप्ति अनुरोध भेजें',
  },
  failedRequestTripCompletion: {
    en: 'Failed to request trip completion.',
    mr: 'प्रवास पूर्ण विनंती पाठवता आली नाही.',
    hi: 'यात्रा समाप्ति अनुरोध नहीं भेजा जा सका।',
  },
  safetyPauseDefaultDesc: {
    en: 'Trip start has been paused for safety review.',
    mr: 'सुरक्षा तपासणीसाठी प्रवास सुरू करणे तात्पुरते थांबवले आहे.',
    hi: 'सुरक्षा समीक्षा के लिए यात्रा प्रारंभ रोक दिया गया है।',
  },
  tripCompleteInfo: {
    en: 'This trip is complete.',
    mr: 'हा प्रवास पूर्ण झाला आहे.',
    hi: 'यह यात्रा पूरी हो गई है।',
  },
  tripCancelledInfo: {
    en: 'This trip was cancelled.',
    mr: 'हा प्रवास रद्द करण्यात आला आहे.',
    hi: 'यह यात्रा रद्द कर दी गई थी।',
  },
  bookingNoLongerAwaiting: {
    en: 'Booking is no longer awaiting action.',
    mr: 'बुकिंगवर आता कारवाईची आवश्यकता नाही.',
    hi: 'बुकिंग अब कार्रवाई की प्रतीक्षा में नहीं है।',
  },
  tripAcceptedStandardMsg: {
    en: 'Request accepted! Booking is reserved while the customer completes the confirmation deposit.',
    mr: 'विनंती स्वीकारली! ग्राहक निश्चिती ठेव भरेपर्यंत बुकिंग आरक्षित आहे.',
    hi: 'अनुरोध स्वीकृत! ग्राहक द्वारा पुष्टिकरण जमा पूरा करने तक बुकिंग आरक्षित है।',
  },
  openTripActionsBtn: {
    en: 'Open Trip Actions',
    mr: 'प्रवास नियंत्रणे उघडा',
    hi: 'यात्रा नियंत्रण खोलें',
  },
  bookingRequestUpdatedMsg: {
    en: 'Booking request {status}.',
    mr: 'बुकिंग विनंती स्थिती: {status}.',
    hi: 'बुकिंग अनुरोध स्थिति: {status}।',
  },
  navigateToPickupBtn: {
    en: 'Navigate to Pickup (Google Maps Turn-by-Turn)',
    mr: 'पिकअपकडे नेव्हिगेट करा (Google Maps)',
    hi: 'पिकअप पर नेविगेट करें (Google Maps)',
  },
  pickupPrivacyNotice: {
    en: 'Exact pickup address & turn-by-turn navigation will unlock once you accept this trip request.',
    mr: 'तुम्ही ही प्रवास विनंती स्वीकारल्यावर अचूक पिकअप पत्ता आणि नेव्हिगेशन अनलॉक होईल.',
    hi: 'यह यात्रा अनुरोध स्वीकार करने के बाद सटीक पिकअप पता और नेविगेशन अनलॉक होगा।',
  },
  tripConfirmedAcceptedTitle: {
    en: 'Trip Confirmed & Accepted',
    mr: 'प्रवास निश्चित व स्वीकारला',
    hi: 'यात्रा पक्की व स्वीकृत',
  },
  tripInProgressTitle: {
    en: 'Trip In Progress',
    mr: 'प्रवास सुरू आहे',
    hi: 'यात्रा प्रगति पर है',
  },
  arrivalRequestPendingNote: {
    en: '⏳ Arrival request sent. Waiting for customer confirmation.',
    mr: '⏳ आगमनाची विनंती पाठवली आहे. ग्राहकाच्या पुष्टीची प्रतीक्षा आहे.',
    hi: '⏳ आगमन अनुरोध भेजा गया। ग्राहक की पुष्टि की प्रतीक्षा है।',
  },
  exactPickupUnlockedNote: {
    en: 'Exact pickup details unlocked. Open trip controls to notify arrival and start trip.',
    mr: 'अचूक पिकअप तपशील उपलब्ध आहेत. आगमन कळवण्यासाठी प्रवास नियंत्रणे उघडा.',
    hi: 'सटीक पिकअप विवरण अनलॉक हो गया है। आगमन सूचित करने के लिए यात्रा नियंत्रण खोलें।',
  },
  tripInProgressOpenControlsNote: {
    en: 'Trip is currently in progress. Open trip controls to complete trip.',
    mr: 'प्रवास सध्या सुरू आहे. पूर्ण करण्यासाठी प्रवास नियंत्रणे उघडा.',
    hi: 'यात्रा अभी जारी है। यात्रा पूरी करने के लिए नियंत्रण खोलें।',
  },
  openFullTripControlsBtn: {
    en: 'Open Full Trip Controls & Actions',
    mr: 'संपूर्ण प्रवास नियंत्रणे उघडा',
    hi: 'पूर्ण यात्रा नियंत्रण खोलें',
  },
  serviceRegionLabel: {
    en: 'Maharashtra Service Region',
    mr: 'महाराष्ट्र सेवा क्षेत्र',
    hi: 'महाराष्ट्र सेवा क्षेत्र',
  },
  couldNotOpenPrintPreview: {
    en: 'Could not open print preview.',
    mr: 'प्रिंट प्रीव्ह्यू उघडता आला नाही.',
    hi: 'प्रिंट पूर्वावलोकन नहीं खोला जा सका।',
  },
  failedPrintReport: {
    en: 'Failed to print report.',
    mr: 'अहवाल प्रिंट करता आला नाही.',
    hi: 'रिपोर्ट प्रिंट नहीं हो सकी।',
  },
  failedGeneratePdf: {
    en: 'Failed to generate PDF.',
    mr: 'PDF तयार करता आली नाही.',
    hi: 'PDF जनरेट नहीं हो सकी।',
  },
  loadingMonthlyReport: {
    en: 'Loading monthly report...',
    mr: 'मासिक अहवाल लोड होत आहे...',
    hi: 'मासिक रिपोर्ट लोड हो रही है...',
  },
  previousMonthLabel: {
    en: 'Previous Month',
    mr: 'मागील महिना',
    hi: 'पिछला महीना',
  },
  nextMonthLabel: {
    en: 'Next Month',
    mr: 'पुढील महिना',
    hi: 'अगला महीना',
  },
  month_1: { en: 'January', mr: 'जानेवारी', hi: 'जनवरी' },
  month_2: { en: 'February', mr: 'फेब्रुवारी', hi: 'फ़रवरी' },
  month_3: { en: 'March', mr: 'मार्च', hi: 'मार्च' },
  month_4: { en: 'April', mr: 'एप्रिल', hi: 'अप्रैल' },
  month_5: { en: 'May', mr: 'मे', hi: 'मई' },
  month_6: { en: 'June', mr: 'जून', hi: 'जून' },
  month_7: { en: 'July', mr: 'जुलै', hi: 'जुलाई' },
  month_8: { en: 'August', mr: 'ऑगस्ट', hi: 'अगस्त' },
  month_9: { en: 'September', mr: 'सप्टेंबर', hi: 'सितंबर' },
  month_10: { en: 'October', mr: 'ऑक्टोबर', hi: 'अक्तूबर' },
  month_11: { en: 'November', mr: 'नोव्हेंबर', hi: 'नवंबर' },
  month_12: { en: 'December', mr: 'डिसेंबर', hi: 'दिसंबर' },
  totalGrossRevenueLabel: {
    en: 'TOTAL GROSS REVENUE',
    mr: 'एकूण स्थूल महसूल',
    hi: 'कुल सकल राजस्व',
  },
  earningsPlusReimbursements: {
    en: 'Earnings + Reimbursements',
    mr: 'कमाई + परतावा',
    hi: 'आय + प्रतिपूर्ति',
  },
  completedTripsUpper: {
    en: 'COMPLETED TRIPS',
    mr: 'पूर्ण झालेले प्रवास',
    hi: 'पूर्ण यात्राएं',
  },
  twoPartyConfirmed: {
    en: 'Two-party confirmed',
    mr: 'दोन्ही बाजूंनी पुष्टीकृत',
    hi: 'दो-पक्षीय पुष्टि',
  },
  driverServiceEarningsUpper: {
    en: 'DRIVER SERVICE EARNINGS',
    mr: 'चालक सेवा कमाई',
    hi: 'चालक सेवा आय',
  },
  baseDutyAndOvertime: {
    en: 'Base duty & overtime',
    mr: 'मूळ ड्यूटी आणि ओव्हरटाइम',
    hi: 'मूल ड्यूटी और ओवरटाइम',
  },
  customerReimbursementsUpper: {
    en: 'CUSTOMER REIMBURSEMENTS',
    mr: 'ग्राहक परतावा',
    hi: 'ग्राहक प्रतिपूर्ति',
  },
  tollsAndParkingLabel: {
    en: 'Tolls & Parking:',
    mr: 'टोल व पार्किंग:',
    hi: 'टोल व पार्किंग:',
  },
  printSavePdfBtn: {
    en: 'Print / Save PDF',
    mr: 'प्रिंट / PDF जतन करा',
    hi: 'प्रिंट / PDF सहेजें',
  },
  sharePdfBtn: {
    en: 'Share PDF',
    mr: 'PDF शेअर करा',
    hi: 'PDF साझा करें',
  },
  completedBookingsCount: {
    en: 'Completed Bookings ({count})',
    mr: 'पूर्ण झालेली बुकिंग ({count})',
    hi: 'पूर्ण बुकिंग ({count})',
  },
  noCompletedTripsInMonth: {
    en: 'No Completed Trips in {month} {year}',
    mr: '{month} {year} मध्ये कोणताही पूर्ण प्रवास नाही',
    hi: '{month} {year} में कोई पूर्ण यात्रा नहीं',
  },
  noCompletedTripsMonthDesc1: {
    en: 'Trips completed and confirmed by customers during this month will automatically appear here with full line-item separation.',
    mr: 'या महिन्यात ग्राहकांनी पुष्टी केलेले पूर्ण प्रवास येथे संपूर्ण तपशिलासह आपोआप दिसतील.',
    hi: 'इस महीने ग्राहकों द्वारा पुष्ट की गई पूर्ण यात्राएं यहां विस्तृत विवरण के साथ स्वतः दिखाई देंगी।',
  },
  noCompletedTripsMonthDesc2: {
    en: 'You can still generate or share an official statement of zero activity.',
    mr: 'तुम्ही तरीही शून्य व्यवहाराचे अधिकृत विवरण तयार किंवा शेअर करू शकता.',
    hi: 'आप फिर भी शून्य गतिविधि का आधिकारिक विवरण जनरेट या साझा कर सकते हैं।',
  },
  settledCheck: {
    en: 'Settled',
    mr: 'जमा',
    hi: 'निपटान',
  },
  baseFareLabel: {
    en: 'Base Fare',
    mr: 'मूळ भाडे',
    hi: 'मूल किराया',
  },
  tollsExtrasShort: {
    en: 'Tolls / Extras',
    mr: 'टोल / इतर',
    hi: 'टोल / अतिरिक्त',
  },
  daySingular: {
    en: 'Day',
    mr: 'दिवस',
    hi: 'दिन',
  },
  daysPlural: {
    en: 'Days',
    mr: 'दिवस',
    hi: 'दिन',
  },
  operatingBasePrefix: {
    en: 'Operating Base:',
    mr: 'कार्यक्षेत्र केंद्र:',
    hi: 'कार्य क्षेत्र केंद्र:',
  },
  gpsActiveParen: {
    en: '(GPS active)',
    mr: '(GPS सक्रिय)',
    hi: '(GPS सक्रिय)',
  },
  verifiedReviewSingular: {
    en: 'verified review',
    mr: 'सत्यापित पुनरावलोकन',
    hi: 'सत्यापित समीक्षा',
  },
  verifiedReviewPlural: {
    en: 'verified reviews',
    mr: 'सत्यापित पुनरावलोकने',
    hi: 'सत्यापित समीक्षाएं',
  },
  recentFeedback: {
    en: 'Recent Feedback',
    mr: 'अलीकडील अभिप्राय',
    hi: 'हाल की प्रतिक्रिया',
  },
  noReviewsEmptyDesc: {
    en: 'Completed trips reviewed by customers will appear here with authentic ratings and comments.',
    mr: 'ग्राहकांनी पुनरावलोकन केलेले पूर्ण प्रवास येथे रेटिंग आणि अभिप्रायासह दिसतील.',
    hi: 'ग्राहकों द्वारा समीक्षित पूर्ण यात्राएं यहां रेटिंग और टिप्पणियों के साथ दिखाई देंगी।',
  },
  verifiedCustomerLabel: {
    en: 'Verified Customer',
    mr: 'सत्यापित ग्राहक',
    hi: 'सत्यापित ग्राहक',
  },
  starRatingWithoutComment: {
    en: 'Customer provided a star rating without additional comments.',
    mr: 'ग्राहकाने अतिरिक्त टिप्पणीशिवाय स्टार रेटिंग दिली.',
    hi: 'ग्राहक ने बिना अतिरिक्त टिप्पणी के स्टार रेटिंग दी।',
  },
  recentLabel: {
    en: 'Recent',
    mr: 'अलीकडील',
    hi: 'हाल ही में',
  },
  profilePhotoUpdatedMsg: {
    en: 'Profile photo updated successfully!',
    mr: 'प्रोफाइल फोटो यशस्वीरीत्या अद्यतनित झाला!',
    hi: 'प्रोफ़ाइल फ़ोटो सफलतापूर्वक अपडेट हो गई!',
  },
  couldNotUploadPhoto: {
    en: 'Could not upload photo.',
    mr: 'फोटो अपलोड करता आला नाही.',
    hi: 'फ़ोटो अपलोड नहीं हो सकी।',
  },
  profilePhotoTitle: {
    en: 'Profile Photo',
    mr: 'प्रोफाइल फोटो',
    hi: 'प्रोफ़ाइल फ़ोटो',
  },
  profilePhotoSourcePrompt: {
    en: 'Select a photo from your device or take a new one with camera.',
    mr: 'तुमच्या डिव्हाइसमधून फोटो निवडा किंवा कॅमेऱ्याने नवीन फोटो काढा.',
    hi: 'अपने डिवाइस से फ़ोटो चुनें या कैमरे से नई फ़ोटो लें।',
  },
  takePhotoBtn: {
    en: 'Take Photo',
    mr: 'फोटो काढा',
    hi: 'फ़ोटो लें',
  },
  chooseFromDeviceBtn: {
    en: 'Choose from Device',
    mr: 'डिव्हाइसमधून निवडा',
    hi: 'डिवाइस से चुनें',
  },
  nameCannotBeEmpty: {
    en: 'Name cannot be empty.',
    mr: 'नाव रिकामे असू शकत नाही.',
    hi: 'नाम खाली नहीं हो सकता।',
  },
  nameAlphaCharacterError: {
    en: 'Name must contain at least one alphabetic character.',
    mr: 'नावामध्ये किमान एक अक्षर असणे आवश्यक आहे.',
    hi: 'नाम में कम से कम एक अक्षर होना आवश्यक है।',
  },
  profileUpdatedMsg: {
    en: 'Profile updated successfully.',
    mr: 'प्रोफाइल यशस्वीरीत्या अद्यतनित झाले.',
    hi: 'प्रोफ़ाइल सफलतापूर्वक अपडेट हो गई।',
  },
  operatingBaseLocationLabel: {
    en: 'Operating Base Location (for 10 km customer discovery)',
    mr: 'कार्यक्षेत्र केंद्र ठिकाण (१० किमी ग्राहक शोधासाठी)',
    hi: 'कार्य क्षेत्र स्थान (10 किमी ग्राहक खोज के लिए)',
  },
  aboutBioLabel: {
    en: 'About / Bio',
    mr: 'परिचय / अनुभव',
    hi: 'परिचय / बायो',
  },
  aboutBioPlaceholder: {
    en: 'Tell customers about your driving experience and reliability...',
    mr: 'ग्राहकांना तुमच्या ड्रायव्हिंग अनुभव आणि विश्वासार्हतेबद्दल सांगा...',
    hi: 'ग्राहकों को अपने ड्राइविंग अनुभव और विश्वसनीयता के बारे में बताएं...',
  },
  standardPlatformPricing: {
    en: 'Standard Platform Pricing',
    mr: 'मानक प्लॅटफॉर्म दर',
    hi: 'मानक प्लेटफ़ॉर्म मूल्य',
  },
  allDriversCentralRatesNote: {
    en: 'These are the Admin minimum rates. You can set your own daily rates at or above them.',
    mr: 'हे अ‍ॅडमिनचे किमान दर आहेत. तुम्ही त्याइतके किंवा त्याहून जास्त स्वतःचे दैनिक दर ठरवू शकता.',
    hi: 'ये एडमिन की न्यूनतम दरें हैं। आप इनके बराबर या इनसे अधिक अपनी दैनिक दरें तय कर सकते हैं।',
  },
  platformRateCardVersion: {
    en: 'Platform Rate Card v{version}',
    mr: 'प्लॅटफॉर्म दरपत्रक आवृत्ती {version}',
    hi: 'प्लेटफ़ॉर्म दर कार्ड v{version}',
  },
  centralizedBadge: {
    en: 'CENTRALIZED',
    mr: 'केंद्रीयकृत',
    hi: 'केंद्रीकृत',
  },
  multiDayRateLabel: {
    en: 'Local rate, 2+ days:',
    mr: 'स्थानिक दर, 2+ दिवस:',
    hi: 'लोकल दर, 2+ दिन:',
  },
  standardDutyHoursLabel: {
    en: 'Standard Duty Hours:',
    mr: 'मानक ड्यूटी तास:',
    hi: 'मानक ड्यूटी घंटे:',
  },
  overtimeExtensionLabel: {
    en: 'Overtime Extension:',
    mr: 'ओव्हरटाइम वाढीव दर:',
    hi: 'ओवरटाइम विस्तार:',
  },
  hrsPerDay: {
    en: 'hrs/day',
    mr: 'तास/दिवस',
    hi: 'घंटे/दिन',
  },
  perHr: {
    en: '/ hr',
    mr: '/ तास',
    hi: '/ घंटा',
  },
  negotiateCustomPerBookingNote: {
    en: 'You and your customers can still propose and negotiate custom prices per booking via the in-trip chat.',
    mr: 'तुम्ही आणि ग्राहक अजूनही इन-ट्रिप चॅटद्वारे प्रति बुकिंग स्वतंत्र दर सुचवून चर्चा करू शकता.',
    hi: 'आप और आपके ग्राहक अभी भी इन-ट्रिप चैट के माध्यम से प्रति बुकिंग कस्टम कीमत तय कर सकते हैं।',
  },
  personalWorkReason: {
    en: 'Personal work',
    mr: 'वैयक्तिक काम',
    hi: 'व्यक्तिगत कार्य',
  },
  bookedTripBadge: {
    en: 'Booked Trip',
    mr: 'बुक केलेला प्रवास',
    hi: 'बुक की गई यात्रा',
  },
  unavailableBlockBadge: {
    en: 'Unavailable Block',
    mr: 'अनुपलब्ध वेळ',
    hi: 'अनुपलब्ध समय',
  },
  notePrefix: {
    en: 'Note:',
    mr: 'टीप:',
    hi: 'नोट:',
  },
  reputationLevelHeader: {
    en: 'Level {level}',
    mr: 'स्तर {level}',
    hi: 'स्तर {level}',
  },
  seniorDriverTitle: {
    en: 'Senior Driver',
    mr: 'वरिष्ठ चालक',
    hi: 'वरिष्ठ चालक',
  },
  reputationScoreLabel: {
    en: 'Reputation Score',
    mr: 'प्रतिष्ठा गुण',
    hi: 'प्रतिष्ठा स्कोर',
  },
  reputationStandingGood: {
    en: 'Excellent standing. You are receiving priority requests.',
    mr: 'उत्कृष्ट स्थिती. तुम्हाला प्राधान्याने विनंत्या मिळत आहेत.',
    hi: 'उत्कृष्ट स्थिति। आपको प्राथमिकता वाले अनुरोध मिल रहे हैं।',
  },
  experiencePointsLabel: {
    en: 'Experience Points (XP)',
    mr: 'अनुभव गुण (XP)',
    hi: 'अनुभव अंक (XP)',
  },
  xpLevelTargetDesc: {
    en: '{xpNeeded} XP to Level {nextLevel}. Complete trips without cancellations to earn more XP.',
    mr: 'स्तर {nextLevel} साठी {xpNeeded} XP आवश्यक. अधिक XP मिळवण्यासाठी रद्दीकरणाशिवाय प्रवास पूर्ण करा.',
    hi: 'स्तर {nextLevel} के लिए {xpNeeded} XP शेष। अधिक XP अर्जित करने के लिए बिना रद्द किए यात्राएं पूरी करें।',
  },
  howReputationWorks: {
    en: 'How Reputation Works',
    mr: 'प्रतिष्ठा गुण कसे मोजले जातात',
    hi: 'प्रतिष्ठा कैसे काम करती है',
  },
  repRuleFiveStar: {
    en: '• +5 points for 5-star reviews',
    mr: '• ५-स्टार पुनरावलोकनांसाठी +५ गुण',
    hi: '• 5-स्टार समीक्षाओं के लिए +5 अंक',
  },
  repRuleDriverCancel: {
    en: '• -10 points for driver cancellations',
    mr: '• चालकाने रद्द केल्यास -१० गुण',
    hi: '• चालक द्वारा रद्द करने पर -10 अंक',
  },
  repRuleNoShow: {
    en: '• -20 points for no-shows',
    mr: '• अनुपस्थित राहिल्यास -२० गुण',
    hi: '• अनुपस्थित रहने पर -20 अंक',
  },
  repRuleCustCancel: {
    en: '• No penalty for customer cancellations',
    mr: '• ग्राहकाने रद्द केल्यास कोणतीही कपात नाही',
    hi: '• ग्राहक द्वारा रद्द करने पर कोई दंड नहीं',
  },
  uploadTargetTitle: {
    en: 'Upload {label}',
    mr: '{label} अपलोड करा',
    hi: '{label} अपलोड करें',
  },
  uploadSourcePrompt: {
    en: 'Select an image from your device gallery or capture a new photo with camera.',
    mr: 'डिव्हाइस गॅलरीतून फोटो निवडा किंवा कॅमेऱ्याने नवीन फोटो काढा.',
    hi: 'डिवाइस गैलरी से छवि चुनें या कैमरे से नई फ़ोटो लें।',
  },
  chooseFromGalleryBtn: {
    en: 'Choose from Gallery',
    mr: 'गॅलरीतून निवडा',
    hi: 'गैलरी से चुनें',
  },
  couldNotOpenPhotoPicker: {
    en: 'Could not open the camera or gallery. Close the app fully, open it again and retry.',
    mr: 'कॅमेरा किंवा गॅलरी उघडता आली नाही. अ‍ॅप पूर्णपणे बंद करून पुन्हा उघडा आणि पुन्हा प्रयत्न करा.',
    hi: 'कैमरा या गैलरी नहीं खुल सकी। ऐप पूरी तरह बंद करके फिर से खोलें और दोबारा कोशिश करें।',
  },
  driverPortraitUploaded: {
    en: 'Driver portrait uploaded successfully!',
    mr: 'चालक पोर्ट्रेट यशस्वीरीत्या अपलोड झाला!',
    hi: 'चालक पोर्ट्रेट सफलतापूर्वक अपलोड हो गया!',
  },
  dlDocUploaded: {
    en: 'Driving Licence document uploaded successfully!',
    mr: 'ड्रायव्हिंग लायसन्स दस्तऐवज यशस्वीरीत्या अपलोड झाला!',
    hi: 'ड्राइविंग लाइसेंस दस्तावेज़ सफलतापूर्वक अपलोड हो गया!',
  },
  govIdDocUploaded: {
    en: 'Government ID document uploaded successfully!',
    mr: 'सरकारी ओळखपत्र दस्तऐवज यशस्वीरीत्या अपलोड झाला!',
    hi: 'सरकारी पहचान पत्र दस्तावेज़ सफलतापूर्वक अपलोड हो गया!',
  },
  failedUploadDocument: {
    en: 'Failed to upload document.',
    mr: 'दस्तऐवज अपलोड करता आला नाही.',
    hi: 'दस्तावेज़ अपलोड नहीं हो सका।',
  },
  portraitPhotoStrictReq: {
    en: 'Driver portrait photo is strictly required.',
    mr: 'चालकाचा स्पष्ट चेहऱ्याचा फोटो अपलोड करणे अनिवार्य आहे.',
    hi: 'चालक की पोर्ट्रेट फ़ोटो अनिवार्य रूप से आवश्यक है।',
  },
  uploadDlPhotoReq: {
    en: 'Please upload a photo of your commercial driving licence.',
    mr: 'कृपया तुमच्या व्यावसायिक ड्रायव्हिंग लायसन्सचा फोटो अपलोड करा.',
    hi: 'कृपया अपने वाणिज्यिक ड्राइविंग लाइसेंस की फ़ोटो अपलोड करें।',
  },
  uploadGovIdPhotoReq: {
    en: 'Please upload a photo of your government photo ID.',
    mr: 'कृपया तुमच्या सरकारी ओळखपत्राचा फोटो अपलोड करा.',
    hi: 'कृपया अपने सरकारी पहचान पत्र की फ़ोटो अपलोड करें।',
  },
  missingVerificationReqsTitle: {
    en: 'Missing Verification Requirements',
    mr: 'पडताळणी आवश्यकता अपूर्ण',
    hi: 'सत्यापन आवश्यकताएं अधूरी',
  },
  missingVerificationReqsMsg: {
    en: 'Please complete all required fields and upload the mandatory documents before submitting.',
    mr: 'कृपया सबमिट करण्यापूर्वी सर्व आवश्यक माहिती भरा आणि अनिवार्य कागदपत्रे अपलोड करा.',
    hi: 'कृपया सबमिट करने से पहले सभी आवश्यक फ़ील्ड भरें और अनिवार्य दस्तावेज़ अपलोड करें।',
  },
  verifiedActiveDesc: {
    en: 'Your profile is fully verified and active. You are eligible to receive customer booking requests.',
    mr: 'तुमचे प्रोफाइल पूर्णपणे पडताळलेले व सक्रिय आहे. तुम्ही ग्राहकांच्या बुकिंग विनंत्या स्वीकारण्यास पात्र आहात.',
    hi: 'आपकी प्रोफ़ाइल पूरी तरह सत्यापित और सक्रिय है। आप ग्राहक बुकिंग अनुरोध प्राप्त करने के पात्र हैं।',
  },
  rejectedResubmitDesc: {
    en: 'Your previous verification was rejected. Please review the reason below, update your details or documents, and resubmit.',
    mr: 'तुमची मागील पडताळणी नाकारली गेली होती. खालील कारण तपासून कागदपत्रे अद्यतनित करून पुन्हा पाठवा.',
    hi: 'आपका पिछला सत्यापन अस्वीकार किया गया था। नीचे कारण देखकर विवरण या दस्तावेज़ अपडेट करें और पुनः सबमिट करें।',
  },
  verificationNotStartedDesc: {
    en: 'Verification not started. You must upload a mandatory portrait photo, commercial driving licence, and government ID.',
    mr: 'पडताळणी सुरू झालेली नाही. कृपया पोर्ट्रेट फोटो, व्यावसायिक ड्रायव्हिंग लायसन्स आणि सरकारी ओळखपत्र अपलोड करा.',
    hi: 'सत्यापन शुरू नहीं हुआ है। कृपया पोर्ट्रेट फ़ोटो, वाणिज्यिक ड्राइविंग लाइसेंस और सरकारी पहचान पत्र अपलोड करें।',
  },
  adminRejectionNotice: {
    en: 'Admin Rejection Notice',
    mr: 'प्रशासक नकार सूचना',
    hi: 'व्यवस्थापक अस्वीकृति सूचना',
  },
  reasonPrefix: {
    en: 'Reason: {reason}',
    mr: 'कारण: {reason}',
    hi: 'कारण: {reason}',
  },
  rejectedReplaceHint: {
    en: 'Please replace the required photo or document below and submit again for review.',
    mr: 'कृपया खाली आवश्यक फोटो किंवा दस्तऐवज बदलून पुन्हा पुनरावलोकनासाठी पाठवा.',
    hi: 'कृपया नीचे आवश्यक फ़ोटो या दस्तावेज़ बदलें और पुनः समीक्षा के लिए सबमिट करें।',
  },
  digiLockerConsentPrompt: {
    en: 'Please check the consent checkbox to proceed with DigiLocker verification.',
    mr: 'DigiLocker पडताळणीसाठी पुढे जाण्यापूर्वी संमती चौकट निवडा.',
    hi: 'DigiLocker सत्यापन जारी रखने के लिए कृपया सहमति चेकबॉक्स चुनें।',
  },
  digiLockerGatewayReadyTitle: {
    en: 'DigiLocker Gateway Ready',
    mr: 'DigiLocker गेटवे तयार',
    hi: 'DigiLocker गेटवे तैयार',
  },
  digiLockerGatewayReadyMsg: {
    en: 'The DigiLocker integration scaffolding is initialized. Setu / DigiLocker credentials are awaiting provisioning in this deployment environment. You can proceed with standard document upload below for immediate verification.',
    mr: 'DigiLocker एकत्रीकरण तयार आहे. या वातावरणात API की प्रतीक्षेत आहेत. तुम्ही त्वरित पडताळणीसाठी खाली मॅन्युअल दस्तऐवज अपलोड वापरू शकता.',
    hi: 'DigiLocker एकीकरण प्रारंभ हो चुका है। इस परिवेश में API क्रेडेंशियल की प्रतीक्षा है। आप तत्काल सत्यापन के लिए नीचे मानक दस्तावेज़ अपलोड जारी रख सकते हैं।',
  },
  digiLockerSessionCreatedTitle: {
    en: 'DigiLocker Session Created',
    mr: 'DigiLocker सत्र तयार झाले',
    hi: 'DigiLocker सत्र बनाया गया',
  },
  digiLockerSessionCreatedMsg: {
    en: 'Please complete verification in your DigiLocker window. Valid for 15 minutes.',
    mr: 'कृपया DigiLocker विंडोमध्ये पडताळणी पूर्ण करा. १५ मिनिटांसाठी वैध.',
    hi: 'कृपया अपनी DigiLocker विंडो में सत्यापन पूरा करें। 15 मिनट के लिए मान्य।',
  },
  failedInitiateDigiLocker: {
    en: 'Failed to initiate DigiLocker session.',
    mr: 'DigiLocker सत्र सुरू करता आले नाही.',
    hi: 'DigiLocker सत्र प्रारंभ नहीं हो सका।',
  },
  digiLockerCancelledMsg: {
    en: 'DigiLocker verification session was cancelled.',
    mr: 'DigiLocker पडताळणी सत्र रद्द केले गेले.',
    hi: 'DigiLocker सत्यापन सत्र रद्द कर दिया गया।',
  },
  failedCancelSession: {
    en: 'Failed to cancel session.',
    mr: 'सत्र रद्द करता आले नाही.',
    hi: 'सत्र रद्द नहीं हो सका।',
  },
  fastTrackDigiLocker: {
    en: 'Fast-Track with DigiLocker',
    mr: 'DigiLocker द्वारे जलद पडताळणी',
    hi: 'DigiLocker के साथ त्वरित सत्यापन',
  },
  govtAuthorizedSetu: {
    en: 'Govt. of India Authorized Gateway (Setu)',
    mr: 'भारत सरकार मान्यताप्राप्त गेटवे (Setu)',
    hi: 'भारत सरकार द्वारा अधिकृत गेटवे (Setu)',
  },
  digiLockerDesc: {
    en: 'Instantly verify your commercial driving licence and government photo ID via DigiLocker.',
    mr: 'DigiLocker द्वारे तुमचा व्यावसायिक ड्रायव्हिंग लायसन्स आणि सरकारी ओळखपत्र त्वरित पडताळा.',
    hi: 'DigiLocker के माध्यम से अपना वाणिज्यिक ड्राइविंग लाइसेंस और सरकारी पहचान पत्र तुरंत सत्यापित करें।',
  },
  digiLockerPrivacyGuarantee: {
    en: 'Privacy Guarantee: No Aadhaar data is collected. Only Driving Licence and PAN are verified.',
    mr: 'गोपनीयता हमी: कोणताही आधार डेटा घेतला जात नाही. फक्त ड्रायव्हिंग लायसन्स व पॅन पडताळले जातात.',
    hi: 'गोपनीयता गारंटी: कोई आधार डेटा एकत्र नहीं किया जाता। केवल ड्राइविंग लाइसेंस और पैन सत्यापित किए जाते हैं।',
  },
  integrationScaffoldingActive: {
    en: 'Integration Scaffolding Active',
    mr: 'एकीकरण सज्ज आहे',
    hi: 'एकीकरण ढांचा सक्रिय',
  },
  integrationScaffoldingDesc: {
    en: 'DigiLocker gateway is ready for API credential injection. Manual upload below is active and can be used immediately.',
    mr: 'DigiLocker गेटवे API कीसाठी तयार आहे. खालील मॅन्युअल अपलोड त्वरित वापरता येईल.',
    hi: 'DigiLocker गेटवे API क्रेडेंशियल के लिए तैयार है। नीचे मैन्युअल अपलोड सक्रिय है और तुरंत उपयोग किया जा सकता है।',
  },
  resetSessionBtn: {
    en: 'Reset Session',
    mr: 'सत्र रीसेट करा',
    hi: 'सत्र रीसेट करें',
  },
  digiLockerExpiredDesc: {
    en: 'Session expired. You can retry DigiLocker or upload documents manually.',
    mr: 'सत्र कालबाह्य झाले. तुम्ही पुन्हा प्रयत्न करू शकता किंवा स्वतः कागदपत्रे अपलोड करू शकता.',
    hi: 'सत्र समाप्त हो गया। आप DigiLocker पुनः आज़मा सकते हैं या मैन्युअल रूप से दस्तावेज़ अपलोड कर सकते हैं।',
  },
  retryDigiLockerBtn: {
    en: 'Retry DigiLocker Verification',
    mr: 'DigiLocker पडताळणी पुन्हा करा',
    hi: 'DigiLocker सत्यापन पुनः करें',
  },
  verifyWithDigiLockerBtn: {
    en: 'Verify with DigiLocker',
    mr: 'DigiLocker सह पडताळणी करा',
    hi: 'DigiLocker से सत्यापित करें',
  },
  sectionPortraitTitle: {
    en: '1. Driver Portrait Photo',
    mr: '१. चालक पोर्ट्रेट फोटो',
    hi: '1. चालक पोर्ट्रेट फ़ोटो',
  },
  mandatoryStar: {
    en: '* (Mandatory)',
    mr: '* (अनिवार्य)',
    hi: '* (अनिवार्य)',
  },
  uploadingPortrait: {
    en: 'Uploading portrait...',
    mr: 'फोटो अपलोड होत आहे...',
    hi: 'पोर्ट्रेट अपलोड हो रहा है...',
  },
  noPortraitUploaded: {
    en: 'No Portrait Uploaded',
    mr: 'पोर्ट्रेट अपलोड केलेला नाही',
    hi: 'कोई पोर्ट्रेट अपलोड नहीं',
  },
  clearFrontPortraitMax5: {
    en: 'Clear Front Portrait (Max 5MB)',
    mr: 'स्पष्ट चेहऱ्याचा फोटो (कमाल 5MB)',
    hi: 'स्पष्ट सामने की फ़ोटो (अधिकतम 5MB)',
  },
  replacePortraitBtn: {
    en: 'Replace Portrait Photo',
    mr: 'पोर्ट्रेट फोटो बदला',
    hi: 'पोर्ट्रेट फ़ोटो बदलें',
  },
  uploadPortraitBtn: {
    en: 'Upload Portrait Photo *',
    mr: 'पोर्ट्रेट फोटो अपलोड करा *',
    hi: 'पोर्ट्रेट फ़ोटो अपलोड करें *',
  },
  driverPortraitLabel: {
    en: 'Driver Portrait',
    mr: 'चालक पोर्ट्रेट',
    hi: 'चालक पोर्ट्रेट',
  },
  portraitRequirementNote: {
    en: '• Clear front-facing portrait of the driver without sunglasses or masks.\n• Shown to customers on booking profiles and driver cards.',
    mr: '• चष्मा किंवा मास्कशिवाय चालकाचा स्पष्ट चेहऱ्याचा फोटो.\n• बुकिंग प्रोफाइल आणि चालक कार्डवर ग्राहकांना दाखवला जातो.',
    hi: '• धूप के चश्मे या मास्क के बिना चालक की स्पष्ट सामने की फ़ोटो।\n• बुकिंग प्रोफ़ाइल और चालक कार्ड पर ग्राहकों को दिखाई जाती है।',
  },
  sectionCommercialDlTitle: {
    en: '2. Commercial Driving Licence',
    mr: '२. व्यावसायिक ड्रायव्हिंग लायसन्स',
    hi: '2. वाणिज्यिक ड्राइविंग लाइसेंस',
  },
  dlFrontPhotoLabel: {
    en: 'Licence Document Photo * (Front View)',
    mr: 'लायसन्स दस्तऐवज फोटो * (पुढील बाजू)',
    hi: 'लाइसेंस दस्तावेज़ फ़ोटो * (सामने का दृश्य)',
  },
  noDocumentPhoto: {
    en: 'No Document Photo',
    mr: 'दस्तऐवज फोटो नाही',
    hi: 'दस्तावेज़ फ़ोटो नहीं',
  },
  replaceDlPhotoBtn: {
    en: 'Replace DL Photo',
    mr: 'DL फोटो बदला',
    hi: 'DL फ़ोटो बदलें',
  },
  uploadDlPhotoBtn: {
    en: 'Upload DL Photo *',
    mr: 'DL फोटो अपलोड करा *',
    hi: 'DL फ़ोटो अपलोड करें *',
  },
  dlPhotoLabel: {
    en: 'Driving Licence Photo',
    mr: 'ड्रायव्हिंग लायसन्स फोटो',
    hi: 'ड्राइविंग लाइसेंस फ़ोटो',
  },
  sectionGovIdTitle: {
    en: '3. Alternative Government Photo ID',
    mr: '३. पर्यायी सरकारी ओळखपत्र',
    hi: '3. वैकल्पिक सरकारी फोटो पहचान पत्र',
  },
  panCardPhotoLabel: {
    en: 'PAN Card Photo *',
    mr: 'पॅन कार्ड फोटो *',
    hi: 'पैन कार्ड फ़ोटो *',
  },
  voterIdPhotoLabel: {
    en: 'Voter ID Photo *',
    mr: 'मतदार ओळखपत्र फोटो *',
    hi: 'वोटर आईडी फ़ोटो *',
  },
  passportPhotoLabel: {
    en: 'Passport Photo *',
    mr: 'पासपोर्ट फोटो *',
    hi: 'पासपोर्ट फ़ोटो *',
  },
  govIdPhotoLabel: {
    en: 'Government ID Photo',
    mr: 'सरकारी ओळखपत्र फोटो',
    hi: 'सरकारी पहचान पत्र फ़ोटो',
  },
  replaceIdPhotoBtn: {
    en: 'Replace ID Photo',
    mr: 'ओळखपत्र फोटो बदला',
    hi: 'पहचान पत्र फ़ोटो बदलें',
  },
  uploadIdPhotoBtn: {
    en: 'Upload ID Photo *',
    mr: 'ओळखपत्र फोटो अपलोड करा *',
    hi: 'पहचान पत्र फ़ोटो अपलोड करें *',
  },
  aadhaarExcludedNote: {
    en: 'Note: Aadhaar cards are strictly excluded from document collection.',
    mr: 'टीप: दस्तऐवज संकलनातून आधार कार्ड पूर्णपणे वगळलेले आहे.',
    hi: 'नोट: दस्तावेज़ संग्रहण से आधार कार्ड सख्त वर्जित है।',
  },
  resubmitVerificationBtn: {
    en: 'Resubmit Verification Request',
    mr: 'पडताळणी विनंती पुन्हा पाठवा',
    hi: 'सत्यापन अनुरोध पुनः सबमिट करें',
  },
  digiLockerConsentTitle: {
    en: 'DigiLocker Consent',
    mr: 'DigiLocker संमती',
    hi: 'DigiLocker सहमति',
  },
  digiLockerConsentSub: {
    en: 'Spare Driver partners with Government-authorized DigiLocker gateway (Setu) for instant, paperless driver identity verification.',
    mr: 'जलद आणि कागदविरहित चालक पडताळणीसाठी Spare Driver भारत सरकार मान्यताप्राप्त DigiLocker (Setu) वापरते.',
    hi: 'त्वरित और पेपरलेस चालक पहचान सत्यापन के लिए Spare Driver सरकारी DigiLocker (Setu) के साथ साझेदारी करता है।',
  },
  documentsRequestedLabel: {
    en: 'Documents Requested:',
    mr: 'मागवलेली कागदपत्रे:',
    hi: 'अनुरोधित दस्तावेज़:',
  },
  docReqDl: {
    en: '• Commercial Driving Licence (DL)',
    mr: '• व्यावसायिक ड्रायव्हिंग लायसन्स (DL)',
    hi: '• वाणिज्यिक ड्राइविंग लाइसेंस (DL)',
  },
  docReqPan: {
    en: '• Government Photo ID (Permanent Account Number - PAN)',
    mr: '• सरकारी ओळखपत्र (पॅन कार्ड - PAN)',
    hi: '• सरकारी फोटो पहचान पत्र (पैन - PAN)',
  },
  noAadhaarStrictPrivacy: {
    en: 'Strict Data Privacy: No Aadhaar data is collected or stored.',
    mr: 'कठोर डेटा गोपनीयता: कोणताही आधार डेटा घेतला किंवा साठवला जात नाही.',
    hi: 'सख्त डेटा गोपनीयता: कोई आधार डेटा एकत्र या संग्रहीत नहीं किया जाता।',
  },
  digiLockerConsentNotice: {
    en: 'Data is transferred via 256-bit encrypted channels directly from DigiLocker. An authorized admin will review verified records before activation.',
    mr: 'डेटा थेट DigiLocker मधून २५६-बिट एन्क्रिप्शनद्वारे पाठवला जातो. सक्रियतेपूर्वी अधिकृत प्रशासक त्याची तपासणी करतात.',
    hi: 'डेटा सीधे DigiLocker से 256-बिट एन्क्रिप्टेड चैनल के माध्यम से स्थानांतरित होता है। सक्रियण से पहले अधिकृत व्यवस्थापक समीक्षा करते हैं।',
  },
  digiLockerConsentCheckboxLabel: {
    en: 'I consent to fetch and verify my Driving Licence and Government ID via DigiLocker for Spare Driver onboarding.',
    mr: 'Spare Driver ऑनबोर्डिंगसाठी माझा ड्रायव्हिंग लायसन्स व सरकारी ओळखपत्र DigiLocker द्वारे पडताळण्यास माझी संमती आहे.',
    hi: 'मैं Spare Driver ऑनबोर्डिंग के लिए DigiLocker के माध्यम से अपना ड्राइविंग लाइसेंस और सरकारी पहचान पत्र सत्यापित करने की सहमति देता हूँ।',
  },
  proceedDigiLockerBtn: {
    en: 'Proceed with DigiLocker',
    mr: 'DigiLocker सह पुढे जा',
    hi: 'DigiLocker के साथ आगे बढ़ें',
  },
  adminDashboard: {
    en: 'Admin Dashboard',
    mr: 'प्रशासक डॅशबोर्ड',
    hi: 'एडमिन डैशबोर्ड',
  },
  overviewHeading: {
    en: 'Overview',
    mr: 'सारांश',
    hi: 'अवलोकन',
  },
  totalUsersLabel: {
    en: 'Total Users',
    mr: 'एकूण वापरकर्ते',
    hi: 'कुल उपयोगकर्ता',
  },
  activeTripsLabel: {
    en: 'Active Trips',
    mr: 'सक्रिय प्रवास',
    hi: 'सक्रिय यात्राएं',
  },
  pendingVerificationsLabel: {
    en: 'Pending Verifications',
    mr: 'प्रलंबित पडताळणी',
    hi: 'लंबित सत्यापन',
  },
  openReportsLabel: {
    en: 'Open Reports',
    mr: 'प्रलंबित तक्रारी',
    hi: 'खुली रिपोर्ट्स',
  },
  centralPlatformRates: {
    en: 'Central Platform Rates',
    mr: 'केंद्रीय प्लॅटफॉर्म दर',
    hi: 'केंद्रीय प्लेटफ़ॉर्म दरें',
  },
  standardRateCardVersion: {
    en: 'Standard Rate Card v{version}',
    mr: 'मानक दरपत्रक v{version}',
    hi: 'मानक दर कार्ड v{version}',
  },
  editRatesLink: {
    en: 'Edit Rates',
    mr: 'दर बदला',
    hi: 'दरें संपादित करें',
  },
  localShort: {
    en: 'Local:',
    mr: 'स्थानिक:',
    hi: 'स्थानीय:',
  },
  outstationShort: {
    en: 'Outstation:',
    mr: 'बाह्यगाव:',
    hi: 'आउटस्टेशन:',
  },
  rateSubSummary: {
    en: 'Duty: {hours} hrs • Overtime: {extra}/hr • Food: {food}/day',
    mr: 'ड्यूटी: {hours} तास • ओव्हरटाइम: {extra}/तास • जेवण: {food}/दिवस',
    hi: 'ड्यूटी: {hours} घंटे • ओवरटाइम: {extra}/घंटा • भोजन: {food}/दिन',
  },
  quickActions: {
    en: 'Quick Actions',
    mr: 'त्वरित कृती',
    hi: 'त्वरित कार्य',
  },
  manageStandardRates: {
    en: 'Manage Standard Rates',
    mr: 'मानक दर व्यवस्थापित करा',
    hi: 'मानक दरें प्रबंधित करें',
  },
  reviewVerifications: {
    en: 'Review Verifications',
    mr: 'पडताळणी तपासा',
    hi: 'सत्यापन समीक्षा करें',
  },
  reviewReports: {
    en: 'Review Reports',
    mr: 'तक्रारी तपासा',
    hi: 'रिपोर्ट्स की समीक्षा करें',
  },
  manageUsers: {
    en: 'Manage Users',
    mr: 'वापरकर्ते व्यवस्थापित करा',
    hi: 'उपयोगकर्ता प्रबंधित करें',
  },
  errLocalRatePositive: {
    en: 'Local daily rate must be a positive number.',
    mr: 'स्थानिक दैनिक दर सकारात्मक संख्या असणे आवश्यक आहे.',
    hi: 'स्थानीय दैनिक दर एक सकारात्मक संख्या होनी चाहिए।',
  },
  errOutstationRatePositive: {
    en: 'Outstation daily rate must be a positive number.',
    mr: 'बाह्यगाव दैनिक दर सकारात्मक संख्या असणे आवश्यक आहे.',
    hi: 'आउटस्टेशन दैनिक दर एक सकारात्मक संख्या होनी चाहिए।',
  },
  errDutyHoursRange: {
    en: 'Standard duty hours must be between 1 and 24.',
    mr: 'मानक ड्यूटी तास १ ते २४ दरम्यान असावेत.',
    hi: 'मानक ड्यूटी घंटे 1 से 24 के बीच होने चाहिए।',
  },
  errExtraHourNegative: {
    en: 'Extra hour rate cannot be negative.',
    mr: 'अतिरिक्त तास दर नकारात्मक असू शकत नाही.',
    hi: 'अतिरिक्त घंटे की दर नकारात्मक नहीं हो सकती।',
  },
  errNightAllowanceNegative: {
    en: 'Night allowance cannot be negative.',
    mr: 'रात्र भत्ता नकारात्मक असू शकत नाही.',
    hi: 'रात्रि भत्ता नकारात्मक नहीं हो सकता।',
  },
  errFoodAllowanceMin: {
    en: 'Mandatory daily food allowance must be at least {min}/day.',
    mr: 'अनिवार्य दैनिक जेवण भत्ता किमान {min}/दिवस असणे आवश्यक आहे.',
    hi: 'अनिवार्य दैनिक भोजन भत्ता कम से कम {min}/दिन होना चाहिए।',
  },
  errAdvancePercentRange: {
    en: 'Advance deposit percentage must be between 0% and 100%.',
    mr: 'आगाऊ ठेव टक्केवारी ०% ते १००% दरम्यान असावी.',
    hi: 'अग्रिम जमा प्रतिशत 0% से 100% के बीच होना चाहिए।',
  },
  errCancelWindowNegative: {
    en: 'Cancellation window cannot be negative.',
    mr: 'रद्दीकरण कालावधी नकारात्मक असू शकत नाही.',
    hi: 'रद्दीकरण अवधि नकारात्मक नहीं हो सकती।',
  },
  rateScheduleUpdatedMsg: {
    en: 'Standard Rate Schedule updated successfully to Version {version}! All future bookings will use this rate schedule.',
    mr: 'मानक दरपत्रक आवृत्ती {version} वर यशस्वीरीत्या अद्यतनित केले गेले! पुढील सर्व बुकिंगसाठी हे दर लागू राहतील.',
    hi: 'मानक दर अनुसूची संस्करण {version} में सफलतापूर्वक अपडेट की गई! भविष्य की सभी बुकिंग में यही दर लागू होगी।',
  },
  failedUpdateRateCard: {
    en: 'Failed to update standard rate card.',
    mr: 'मानक दरपत्रक अद्यतनित करता आले नाही.',
    hi: 'मानक दर कार्ड अपडेट नहीं हो सका।',
  },
  platformStandardRateCardVersion: {
    en: 'Platform Standard Rate Card v{version}',
    mr: 'प्लॅटफॉर्म मानक दरपत्रक v{version}',
    hi: 'प्लेटफ़ॉर्म मानक दर कार्ड v{version}',
  },
  activeBadge: {
    en: 'ACTIVE',
    mr: 'सक्रिय',
    hi: 'सक्रिय',
  },
  lastUpdatedLabel: {
    en: 'Last Updated: {date}',
    mr: 'शेवटचे अद्यतन: {date}',
    hi: 'अंतिम अपडेट: {date}',
  },
  adminRateBannerNotice: {
    en: 'These settings define platform minimum daily rate floors and standardized add-ons. Drivers can set their own daily rates at or above these minimums (max {max}/day).',
    mr: 'या सेटिंग्ज प्लॅटफॉर्मचे किमान दैनिक दर आणि मानक भत्ते ठरवतात. चालक या किमान दरांपेक्षा जास्त किंवा समान स्वतःचे दर ठरवू शकतात (कमाल {max}/दिवस).',
    hi: 'ये सेटिंग्स प्लेटफ़ॉर्म की न्यूनतम दैनिक दरें और मानक भत्ते तय करती हैं। ड्राइवर इन न्यूनतम दरों या इससे अधिक पर अपनी दरें सेट कर सकते हैं (अधिकतम {max}/दिन)।',
  },
  adminRateSec1: {
    en: '1. Core Daily Rates (₹)',
    mr: '१. मुख्य दैनिक दर (₹)',
    hi: '1. मुख्य दैनिक दरें (₹)',
  },
  localDailyRateField: {
    en: 'Local Daily Rate (₹ / day)',
    mr: 'स्थानिक दैनिक दर (₹ / दिवस)',
    hi: 'स्थानीय दैनिक दर (₹ / दिन)',
  },
  outstationDailyRateField: {
    en: 'Outstation Daily Rate (₹ / day)',
    mr: 'बाह्यगाव दैनिक दर (₹ / दिवस)',
    hi: 'आउटस्टेशन दैनिक दर (₹ / दिन)',
  },
  multiDayDailyRateField: {
    en: 'Multi-day Daily Rate (₹ / day, Optional Discount)',
    mr: 'बहु-दिवसीय दैनिक दर (₹ / दिवस, ऐच्छिक सवलत)',
    hi: 'बहु-दिवसीय दैनिक दर (₹ / दिन, वैकल्पिक छूट)',
  },
  adminRateSec2: {
    en: '2. Duty Hours & Overtime',
    mr: '२. ड्यूटी तास व ओव्हरटाइम',
    hi: '2. ड्यूटी घंटे और ओवरटाइम',
  },
  standardDutyHoursField: {
    en: 'Standard Duty Hours (Hours per day)',
    mr: 'मानक ड्यूटी तास (तास प्रति दिवस)',
    hi: 'मानक ड्यूटी घंटे (प्रति दिन घंटे)',
  },
  extraHourRateField: {
    en: 'Extra Hour Rate (₹ / extra hour)',
    mr: 'अतिरिक्त तास दर (₹ / अतिरिक्त तास)',
    hi: 'अतिरिक्त घंटा दर (₹ / अतिरिक्त घंटा)',
  },
  adminRateSec3: {
    en: '3. Allowances & Policies',
    mr: '३. भत्ते आणि धोरणे',
    hi: '3. भत्ते और नीतियां',
  },
  mandatoryFoodField: {
    en: 'Mandatory Daily Food Allowance (₹ / day)',
    mr: 'अनिवार्य दैनिक जेवण भत्ता (₹ / दिवस)',
    hi: 'अनिवार्य दैनिक भोजन भत्ता (₹ / दिन)',
  },
  nightDrivingAllowanceField: {
    en: 'Night Driving Allowance (₹)',
    mr: 'रात्री वाहनचालन भत्ता (₹)',
    hi: 'रात्रि ड्राइविंग भत्ता (₹)',
  },
  advanceDepositPctField: {
    en: 'Advance Deposit Percentage (%)',
    mr: 'आगाऊ ठेव टक्केवारी (%)',
    hi: 'अग्रिम जमा प्रतिशत (%)',
  },
  freeCancelWindowField: {
    en: 'Free Cancellation Window (Hours before start)',
    mr: 'मोफत रद्दीकरण कालावधी (सुरुवातीपूर्वी तास)',
    hi: 'निःशुल्क रद्दीकरण अवधि (शुरू होने से पहले घंटे)',
  },
  platformTermsField: {
    en: 'Platform Terms & Conditions Note',
    mr: 'प्लॅटफॉर्म अटी व शर्ती नोंद',
    hi: 'प्लेटफ़ॉर्म नियम एवं शर्तें नोट',
  },
  platformTermsPlaceholder: {
    en: 'Platform terms, fuel responsibility, tolls, etc.',
    mr: 'प्लॅटफॉर्म अटी, इंधन जबाबदारी, टोल इ.',
    hi: 'प्लेटफ़ॉर्म शर्तें, ईंधन जिम्मेदारी, टोल आदि।',
  },
  publishEnforceRatesBtn: {
    en: 'Publish & Enforce Rates',
    mr: 'दर प्रकाशित व लागू करा',
    hi: 'दरें प्रकाशित और लागू करें',
  },
  platformAnalytics: {
    en: 'Platform Analytics',
    mr: 'प्लॅटफॉर्म विश्लेषण',
    hi: 'प्लेटफ़ॉर्म विश्लेषण',
  },
  userDistribution: {
    en: 'User Distribution',
    mr: 'वापरकर्ता वितरण',
    hi: 'उपयोगकर्ता वितरण',
  },
  totalRegisteredUsers: {
    en: 'Total Registered Users',
    mr: 'एकूण नोंदणीकृत वापरकर्ते',
    hi: 'कुल पंजीकृत उपयोगकर्ता',
  },
  customersCountLegend: {
    en: 'Customers ({count})',
    mr: 'ग्राहक ({count})',
    hi: 'ग्राहक ({count})',
  },
  driversCountLegend: {
    en: 'Drivers ({count})',
    mr: 'चालक ({count})',
    hi: 'चालक ({count})',
  },
  tripBookingMetrics: {
    en: 'Trip & Booking Metrics',
    mr: 'प्रवास व बुकिंग आकडेवारी',
    hi: 'यात्रा एवं बुकिंग आंकड़े',
  },
  activeTripsMetricsLabel: {
    en: 'Active Bookings',
    mr: 'सक्रिय बुकिंग्ज',
    hi: 'सक्रिय बुकिंग्स',
  },
  completedTripsMetricsLabel: {
    en: 'Successfully Completed Trips',
    mr: 'यशस्वीरीत्या पूर्ण प्रवास',
    hi: 'सफलतापूर्वक पूर्ण यात्राएं',
  },
  platformModerationLabel: {
    en: 'Platform Moderation & Verification',
    mr: 'प्लॅटफॉर्म नियंत्रण व पडताळणी',
    hi: 'प्लेटफ़ॉर्म मॉडरेशन एवं सत्यापन',
  },
  pendingDriverVerifications: {
    en: 'Pending Driver Verifications',
    mr: 'प्रलंबित चालक पडताळणी',
    hi: 'लंबित चालक सत्यापन',
  },
  openIncidentReports: {
    en: 'Open Incident Reports',
    mr: 'प्रलंबित तक्रारी',
    hi: 'खुली घटना रिपोर्ट्स',
  },
  reportStatusChangedMsg: {
    en: 'Report status changed to {status}.',
    mr: 'तक्रार स्थिती {status} अशी अद्यतनित केली.',
    hi: 'रिपोर्ट स्थिति {status} में बदली गई।',
  },
  failedUpdateReportStatus: {
    en: 'Failed to update report status.',
    mr: 'तक्रार स्थिती अद्यतनित करता आली नाही.',
    hi: 'रिपोर्ट स्थिति अपडेट नहीं हो सकी।',
  },
  reportOverview: {
    en: 'Report Overview',
    mr: 'तक्रार सारांश',
    hi: 'रिपोर्ट अवलोकन',
  },
  reportIdLabel: {
    en: 'Report ID:',
    mr: 'तक्रार आयडी:',
    hi: 'रिपोर्ट आईडी:',
  },
  dateFiledLabel: {
    en: 'Date Filed:',
    mr: 'नोंदणी तारीख:',
    hi: 'दर्ज तिथि:',
  },
  categoryLabel: {
    en: 'Category:',
    mr: 'प्रकार:',
    hi: 'श्रेणी:',
  },
  involvedUsers: {
    en: 'Involved Users',
    mr: 'संबंधित वापरकर्ते',
    hi: 'संबंधित उपयोगकर्ता',
  },
  reporterLabel: {
    en: 'Reporter:',
    mr: 'तक्रारदार:',
    hi: 'रिपोर्टर:',
  },
  reportedUserLabel: {
    en: 'Reported User:',
    mr: 'संबंधित वापरकर्ता:',
    hi: 'रिपोर्ट किए गए उपयोगकर्ता:',
  },
  incidentDetails: {
    en: 'Incident Details',
    mr: 'घटनेचा तपशील',
    hi: 'घटना विवरण',
  },
  noWrittenDescription: {
    en: 'No detailed written description provided by the reporter.',
    mr: 'तक्रारदाराने सविस्तर लेखी वर्णन दिलेले नाही.',
    hi: 'रिपोर्टर द्वारा कोई विस्तृत लिखित विवरण नहीं दिया गया।',
  },
  administrativeActions: {
    en: 'Administrative Actions',
    mr: 'प्रशासकीय कारवाई',
    hi: 'प्रशासनिक कार्रवाई',
  },
  markUnderReviewBtn: {
    en: 'Mark Under Review',
    mr: 'पुनरावलोकनाधीन चिन्हांकित करा',
    hi: 'समीक्षाधीन चिह्नित करें',
  },
  resolveIncidentBtn: {
    en: 'Resolve Incident',
    mr: 'तक्रार निकाली काढा',
    hi: 'घटना का समाधान करें',
  },
  dismissReportBtn: {
    en: 'Dismiss Report',
    mr: 'तक्रार फेटाळा',
    hi: 'रिपोर्ट खारिज करें',
  },
  noReportsFound: {
    en: 'No Reports Found',
    mr: 'कोणतीही तक्रार आढळली नाही',
    hi: 'कोई रिपोर्ट नहीं मिली',
  },
  noReportsSubmittedDesc: {
    en: 'There are no customer or driver incident reports submitted at this time.',
    mr: 'सध्या ग्राहक किंवा चालकांकडून कोणतीही तक्रार नोंदवलेली नाही.',
    hi: 'इस समय ग्राहकों या चालकों द्वारा कोई घटना रिपोर्ट सबमिट नहीं की गई है।',
  },
  suspendAccountTitle: {
    en: 'Suspend Account',
    mr: 'खाते निलंबित करा',
    hi: 'खाता निलंबित करें',
  },
  reactivateAccountTitle: {
    en: 'Reactivate Account',
    mr: 'खाते पुन्हा सक्रिय करा',
    hi: 'खाता पुनः सक्रिय करें',
  },
  confirmUserStatusMsg: {
    en: 'Are you sure you want to change user account status to {status}?',
    mr: 'तुम्हाला वापरकर्ता खात्याची स्थिती {status} करायची आहे का?',
    hi: 'क्या आप वाकई उपयोगकर्ता खाते की स्थिति {status} में बदलना चाहते हैं?',
  },
  userStatusChangedMsg: {
    en: 'User status changed to {status}.',
    mr: 'वापरकर्ता स्थिती {status} झाली आहे.',
    hi: 'उपयोगकर्ता स्थिति {status} हो गई है।',
  },
  failedUpdateUserStatus: {
    en: 'Failed to update user status.',
    mr: 'वापरकर्ता स्थिती अद्यतनित करता आली नाही.',
    hi: 'उपयोगकर्ता स्थिति अपडेट नहीं हो सकी।',
  },
  accountStatusLabel: {
    en: 'Account Status:',
    mr: 'खाते स्थिती:',
    hi: 'खाता स्थिति:',
  },
  verificationStatusPrefix: {
    en: 'Verification Status:',
    mr: 'पडताळणी स्थिती:',
    hi: 'सत्यापन स्थिति:',
  },
  ratingPrefix: {
    en: 'Rating:',
    mr: 'रेटिंग:',
    hi: 'रेटिंग:',
  },
  platformActivityTitle: {
    en: 'Platform Activity',
    mr: 'प्लॅटफॉर्म क्रियाकलाप',
    hi: 'प्लेटफ़ॉर्म गतिविधि',
  },
  completedTripsPrefix: {
    en: 'Completed Trips:',
    mr: 'पूर्ण प्रवास:',
    hi: 'पूर्ण यात्राएं:',
  },
  administrativeControlsTitle: {
    en: 'Administrative Controls',
    mr: 'प्रशासकीय नियंत्रणे',
    hi: 'प्रशासनिक नियंत्रण',
  },
  suspendUserAccountBtn: {
    en: 'Suspend User Account',
    mr: 'वापरकर्ता खाते निलंबित करा',
    hi: 'उपयोगकर्ता खाता निलंबित करें',
  },
  reactivateUserAccountBtn: {
    en: 'Reactivate User Account',
    mr: 'वापरकर्ता खाते पुन्हा सक्रिय करा',
    hi: 'उपयोगकर्ता खाता पुनः सक्रिय करें',
  },
  statusPrefix: {
    en: 'Status:',
    mr: 'स्थिती:',
    hi: 'स्थिति:',
  },
  verificationPrefix: {
    en: 'Verification:',
    mr: 'पडताळणी:',
    hi: 'सत्यापन:',
  },
  verificationStatusUpdatedMsg: {
    en: 'Driver verification status updated to {status}.',
    mr: 'चालक पडताळणी स्थिती {status} वर अद्यतनित केली.',
    hi: 'चालक सत्यापन स्थिति {status} में अपडेट की गई।',
  },
  failedUpdateVerification: {
    en: 'Failed to update verification status.',
    mr: 'पडताळणी स्थिती अद्यतनित करता आली नाही.',
    hi: 'सत्यापन स्थिति अपडेट नहीं हो सकी।',
  },
  missingProfilePhotoTitle: {
    en: 'Missing Profile Photo',
    mr: 'प्रोफाइल फोटो उपलब्ध नाही',
    hi: 'प्रोफ़ाइल फ़ोटो गायब है',
  },
  missingProfilePhotoMsg: {
    en: 'A verified front-facing portrait photo is required before approving driver verification.',
    mr: 'चालक पडताळणी मंजूर करण्यापूर्वी स्पष्ट चेहऱ्याचा पोर्ट्रेट फोटो आवश्यक आहे.',
    hi: 'चालक सत्यापन स्वीकृत करने से पहले स्पष्ट सामने की पोर्ट्रेट फ़ोटो आवश्यक है।',
  },
  approveDriverVerificationTitle: {
    en: 'Approve Driver Verification',
    mr: 'चालक पडताळणी मंजूर करा',
    hi: 'चालक सत्यापन स्वीकृत करें',
  },
  approveDriverVerificationMsg: {
    en: 'Are you sure you want to approve {name}? This will grant them commercial booking privileges.',
    mr: 'तुम्हाला {name} यांना मंजूर करायचे आहे का? यामुळे त्यांना व्यावसायिक बुकिंगची परवानगी मिळेल.',
    hi: 'क्या आप वाकई {name} को स्वीकृत करना चाहते हैं? इससे उन्हें वाणिज्यिक बुकिंग की अनुमति मिलेगी।',
  },
  approveActionBtn: {
    en: 'Approve',
    mr: 'मंजूर करा',
    hi: 'स्वीकृत करें',
  },
  reasonRequiredTitle: {
    en: 'Reason Required',
    mr: 'कारण आवश्यक',
    hi: 'कारण आवश्यक',
  },
  reasonRequiredMsg: {
    en: 'Please select or enter a rejection reason of at least 5 characters.',
    mr: 'कृपया किमान ५ अक्षरांचे नकार कारण निवडा किंवा प्रविष्ट करा.',
    hi: 'कृपया कम से कम 5 अक्षरों का अस्वीकृति कारण चुनें या दर्ज करें।',
  },
  presetRejectBlurryPhoto: {
    en: 'Profile photo is blurry or not a clear front-facing portrait.',
    mr: 'प्रोफाइल फोटो अस्पष्ट आहे किंवा स्पष्ट चेहऱ्याचा पोर्ट्रेट नाही.',
    hi: 'प्रोफ़ाइल फ़ोटो धुंधली है या स्पष्ट सामने का पोर्ट्रेट नहीं है।',
  },
  presetRejectBadDl: {
    en: 'Driving licence document photo is unreadable or expired.',
    mr: 'ड्रायव्हिंग लायसन्स फोटो अस्पष्ट आहे किंवा कालबाह्य आहे.',
    hi: 'ड्राइविंग लाइसेंस फ़ोटो अस्पष्ट है या समाप्त हो चुका है।',
  },
  presetRejectBadGovId: {
    en: 'Government photo ID image is cropped, blurry, or missing.',
    mr: 'सरकारी ओळखपत्र फोटो कापलेला, अस्पष्ट किंवा गहाळ आहे.',
    hi: 'सरकारी पहचान पत्र छवि कटी हुई, धुंधली या गायब है।',
  },
  presetRejectMismatch: {
    en: 'Document numbers do not match Parivahan or government records.',
    mr: 'दस्तऐवज क्रमांक परिवहन किंवा सरकारी नोंदींशी जुळत नाहीत.',
    hi: 'दस्तावेज़ नंबर परिवहन या सरकारी रिकॉर्ड से मेल नहीं खाते।',
  },
  adminDriverExpSummary: {
    en: '{years} Years Commercial Experience • UID: {uid}',
    mr: '{years} वर्षे व्यावसायिक अनुभव • UID: {uid}',
    hi: '{years} वर्ष वाणिज्यिक अनुभव • UID: {uid}',
  },
  clearPortraitAvailable: {
    en: 'Clear Portrait Photo Available',
    mr: 'स्पष्ट पोर्ट्रेट फोटो उपलब्ध',
    hi: 'स्पष्ट पोर्ट्रेट फ़ोटो उपलब्ध',
  },
  noProfilePhotoUploaded: {
    en: 'No profile photo uploaded by driver.',
    mr: 'चालकाने प्रोफाइल फोटो अपलोड केलेला नाही.',
    hi: 'चालक द्वारा कोई प्रोफ़ाइल फ़ोटो अपलोड नहीं की गई।',
  },
  portraitMandatoryForVerif: {
    en: 'A clear portrait is strictly mandatory for verification.',
    mr: 'पडताळणीसाठी स्पष्ट पोर्ट्रेट फोटो अनिवार्य आहे.',
    hi: 'सत्यापन के लिए स्पष्ट पोर्ट्रेट फ़ोटो अनिवार्य है।',
  },
  licenceNumberPrefix: {
    en: 'Licence Number:',
    mr: 'लायसन्स क्रमांक:',
    hi: 'लाइसेंस नंबर:',
  },
  notEntered: {
    en: 'Not Entered',
    mr: 'प्रविष्ट नाही',
    hi: 'दर्ज नहीं',
  },
  dlExpiryPrefix: {
    en: 'DL Expiry Date:',
    mr: 'लायसन्स कालबाह्यता तारीख:',
    hi: 'लाइसेंस समाप्ति तिथि:',
  },
  notProvided: {
    en: 'Not Provided',
    mr: 'प्रदान केलेले नाही',
    hi: 'प्रदान नहीं किया गया',
  },
  expiredBadge: {
    en: 'EXPIRED',
    mr: 'कालबाह्य',
    hi: 'समाप्त',
  },
  expiringInDaysBadge: {
    en: 'EXPIRING IN {days}D',
    mr: '{days} दिवसांत कालबाह्य',
    hi: '{days} दिन में समाप्त',
  },
  vehicleClassesPrefix: {
    en: 'Vehicle Classes:',
    mr: 'वाहन श्रेणी:',
    hi: 'वाहन श्रेणियां:',
  },
  notSpecified: {
    en: 'Not Specified',
    mr: 'नमूद केलेले नाही',
    hi: 'निर्दिष्ट नहीं',
  },
  docPhotoFrontLabel: {
    en: 'Document Photo (Front View):',
    mr: 'दस्तऐवज फोटो (पुढील बाजू):',
    hi: 'दस्तावेज़ फ़ोटो (सामने का दृश्य):',
  },
  docImageUploaded: {
    en: 'Document Image Uploaded ({type})',
    mr: 'दस्तऐवज फोटो अपलोड झाला ({type})',
    hi: 'दस्तावेज़ छवि अपलोड हुई ({type})',
  },
  dlPhotoMissingWarning: {
    en: 'Driving Licence document photo not yet uploaded.',
    mr: 'ड्रायव्हिंग लायसन्स दस्तऐवज फोटो अद्याप अपलोड झालेला नाही.',
    hi: 'ड्राइविंग लाइसेंस दस्तावेज़ फ़ोटो अभी तक अपलोड नहीं हुई।',
  },
  govtPhotoIdHeader: {
    en: '3. Govt Photo ID ({type})',
    mr: '३. सरकारी ओळखपत्र ({type})',
    hi: '3. सरकारी पहचान पत्र ({type})',
  },
  noneSelected: {
    en: 'None Selected',
    mr: 'कोणतेही निवडलेले नाही',
    hi: 'कोई चयनित नहीं',
  },
  documentNumberPrefix: {
    en: 'Document Number:',
    mr: 'दस्तऐवज क्रमांक:',
    hi: 'दस्तावेज़ संख्या:',
  },
  govIdPhotoMissingWarning: {
    en: 'Government ID document photo not yet uploaded.',
    mr: 'सरकारी ओळखपत्र फोटो अद्याप अपलोड झालेला नाही.',
    hi: 'सरकारी पहचान पत्र फ़ोटो अभी तक अपलोड नहीं हुई।',
  },
  adminAuditDisclaimer: {
    en: 'Platform onboarding check only. Aadhaar collection is strictly forbidden.',
    mr: 'केवळ प्लॅटफॉर्म ऑनबोर्डिंग तपासणी. आधार संकलनास सक्त मनाई आहे.',
    hi: 'केवल प्लेटफ़ॉर्म ऑनबोर्डिंग जांच। आधार संग्रह सख्त वर्जित है।',
  },
  digiLockerAuditHeader: {
    en: '4. DigiLocker Gateway Audit',
    mr: '४. DigiLocker गेटवे तपासणी',
    hi: '4. DigiLocker गेटवे ऑडिट',
  },
  notInitiated: {
    en: 'Not Initiated',
    mr: 'सुरू केलेले नाही',
    hi: 'प्रारंभ नहीं हुआ',
  },
  gatewayStatusPrefix: {
    en: 'Gateway Status: {status}',
    mr: 'गेटवे स्थिती: {status}',
    hi: 'गेटवे स्थिति: {status}',
  },
  manualDocUploadUsed: {
    en: 'Driver used standard manual document upload',
    mr: 'चालकाने मानक मॅन्युअल दस्तऐवज अपलोड वापरला आहे',
    hi: 'चालक ने मानक मैन्युअल दस्तावेज़ अपलोड का उपयोग किया',
  },
  humanReviewPolicyTitle: {
    en: 'Human Review Policy',
    mr: 'मानवी पुनरावलोकन धोरण',
    hi: 'मानव समीक्षा नीति',
  },
  humanReviewPolicyDesc: {
    en: 'Even with automated DigiLocker verification, final commercial driving privileges require human admin sign-off. Ensure portrait photo and DL match.',
    mr: 'स्वयंचलित DigiLocker पडताळणीनंतरही अंतिम मंजुरीसाठी प्रशासकांची तपासणी आवश्यक आहे. पोर्ट्रेट व DL जुळत असल्याची खात्री करा.',
    hi: 'स्वचालित DigiLocker सत्यापन के बाद भी अंतिम व्यावसायिक स्वीकृति के लिए व्यवस्थापक की समीक्षा आवश्यक है। सुनिश्चित करें कि पोर्ट्रेट और DL मेल खाते हों।',
  },
  rejectDriverBtn: {
    en: 'Reject Driver',
    mr: 'चालक नाकारा',
    hi: 'चालक अस्वीकार करें',
  },
  approveDriverBtn: {
    en: 'Approve Driver',
    mr: 'चालक मंजूर करा',
    hi: 'चालक स्वीकृत करें',
  },
  rejectDriverModalTitle: {
    en: 'Reject Driver Verification',
    mr: 'चालक पडताळणी नाकारा',
    hi: 'चालक सत्यापन अस्वीकार करें',
  },
  rejectDriverModalSub: {
    en: 'Select a reason or enter custom feedback (min 5 characters) to explain what the driver must fix:',
    mr: 'चालकाने काय सुधारावे हे स्पष्ट करण्यासाठी कारण निवडा किंवा स्वतः लिहा (किमान ५ अक्षरे):',
    hi: 'चालक को क्या ठीक करना है यह समझाने के लिए कारण चुनें या लिखें (न्यूनतम 5 अक्षर):',
  },
  rejectFeedbackPlaceholder: {
    en: 'Or type specific rejection feedback...',
    mr: 'किंवा विशिष्ट नकार अभिप्राय लिहा...',
    hi: 'या विशिष्ट अस्वीकृति प्रतिक्रिया टाइप करें...',
  },
  confirmRejectionBtn: {
    en: 'Confirm Rejection',
    mr: 'नकार निश्चित करा',
    hi: 'अस्वीकृति की पुष्टि करें',
  },
  commercialDriverApp: {
    en: 'Commercial Driver Application',
    mr: 'व्यावसायिक चालक अर्ज',
    hi: 'वाणिज्यिक चालक आवेदन',
  },
  submittedPrefix: {
    en: 'Submitted: {date}',
    mr: 'सादर केले: {date}',
    hi: 'सबमिट किया गया: {date}',
  },
  queueClearTitle: {
    en: 'Queue Clear',
    mr: 'रांग रिकामी आहे',
    hi: 'कतार खाली है',
  },
  queueClearDesc: {
    en: 'No driver verification requests currently pending admin review.',
    mr: 'सध्या प्रशासकीय पुनरावलोकनासाठी कोणतीही चालक पडताळणी विनंती प्रलंबित नाही.',
    hi: 'फिलहाल व्यवस्थापक समीक्षा के लिए कोई चालक सत्यापन अनुरोध लंबित नहीं है।',
  },
  // Phase 3: Multi-Destination Intermediate Stops & Stage-Aware Navigation
  intermediateStopsSection: {
    en: 'Intermediate Stops (Optional)',
    mr: 'मध्यवर्ती थांबे (ऐच्छिक)',
    hi: 'मध्यवर्ती पड़ाव (वैकल्पिक)',
  },
  intermediateStopsHint: {
    en: 'Add up to 5 stops between pickup and final destination.',
    mr: 'पिकअप आणि अंतिम गंतव्यस्थानादरम्यान कमाल ५ थांबे जोडा.',
    hi: 'पिकअप और अंतिम गंतव्य के बीच अधिकतम 5 पड़ाव जोड़ें।',
  },
  addStopBtn: {
    en: '+ Add Stop',
    mr: '+ थांबा जोडा',
    hi: '+ पड़ाव जोड़ें',
  },
  maxStopsReachedHint: {
    en: 'Maximum 5 intermediate stops allowed ({count}/5).',
    mr: 'कमाल ५ मध्यवर्ती थांबे अनुमत आहेत ({count}/5).',
    hi: 'अधिकतम 5 मध्यवर्ती पड़ाव की अनुमति है ({count}/5)।',
  },
  intermediateStopLabel: {
    en: 'Stop {index}',
    mr: 'थांबा {index}',
    hi: 'पड़ाव {index}',
  },
  moveStopUp: {
    en: '↑ Up',
    mr: '↑ वर',
    hi: '↑ ऊपर',
  },
  moveStopDown: {
    en: '↓ Down',
    mr: '↓ खाली',
    hi: '↓ नीचे',
  },
  removeStop: {
    en: 'Remove',
    mr: 'काढा',
    hi: 'हटाएं',
  },
  enterStopOrRemove: {
    en: 'Enter an area for this stop or remove it.',
    mr: 'या थांब्यासाठी परिसर प्रविष्ट करा किंवा तो काढा.',
    hi: 'इस पड़ाव के लिए क्षेत्र दर्ज करें या इसे हटाएं।',
  },
  approxMultiStopRouteNote: {
    en: 'Informational straight-line total across stops (not road distance)',
    mr: 'थांब्यांसह अंदाजे सरळ रेषेतील एकूण अंतर (रस्त्याचे अंतर नव्हे)',
    hi: 'पड़ावों सहित अनुमानित सीधी-रेखा कुल दूरी (सड़क दूरी नहीं)',
  },
  routePreviewTitle: {
    en: 'Trip Route Preview',
    mr: 'सहल मार्ग पूर्वावलोकन',
    hi: 'यात्रा मार्ग पूर्वावलोकन',
  },
  navigateToPickupCta: {
    en: 'Navigate to Pickup',
    mr: 'पिकअपकडे नेव्हिगेट करा',
    hi: 'पिकअप के लिए नेविगेट करें',
  },
  previewFullRouteBtn: {
    en: 'Preview Full Route in Maps',
    mr: 'मॅप्समध्ये पूर्ण मार्ग पहा',
    hi: 'मैप्स में पूरा मार्ग देखें',
  },
  navigateFullRouteCta: {
    en: 'Navigate Full Route',
    mr: 'पूर्ण मार्गावर नेव्हिगेट करा',
    hi: 'पूरे मार्ग पर नेविगेट करें',
  },
  goToLegBtn: {
    en: 'Go',
    mr: 'जा',
    hi: 'जाएं',
  },
  couldNotOpenMaps: {
    en: 'Could not open Google Maps. Please ensure a Maps app or browser is available.',
    mr: 'गुगल मॅप्स उघडता आले नाही. कृपया मॅप्स अ‍ॅप किंवा ब्राउझर उपलब्ध असल्याची खात्री करा.',
    hi: 'गूगल मैप्स नहीं खुल सका। कृपया सुनिश्चित करें कि मैप्स ऐप या ब्राउज़र उपलब्ध है।',
  },
  stageNavAcceptedHint: {
    en: 'Start turn-by-turn navigation to the customer pickup point or preview the full route.',
    mr: 'ग्राहकाच्या पिकअप बिंदूकडे नेव्हिगेशन सुरू करा किंवा पूर्ण मार्ग पहा.',
    hi: 'ग्राहक के पिकअप बिंदु के लिए नेविगेशन शुरू करें या पूरा मार्ग देखें।',
  },
  stageNavInProgressHint: {
    en: 'Trip is live. Launch the multi-stop route in Google Maps or tap Go beside any stop below.',
    mr: 'प्रवास सुरू आहे. गुगल मॅप्समध्ये बहु-थांबा मार्ग उघडा किंवा खालील कोणत्याही थांब्याजवळील "जा" दाबा.',
    hi: 'यात्रा लाइव है। गूगल मैप्स में मल्टी-स्टॉप मार्ग खोलें या नीचे किसी भी पड़ाव के पास "जाएं" टैप करें।',
  },
  pickupPinShort: {
    en: 'P',
    mr: 'P',
    hi: 'P',
  },
  destinationPinShort: {
    en: 'D',
    mr: 'D',
    hi: 'D',
  },
  stopPinTitle: {
    en: 'Stop {index}',
    mr: 'थांबा {index}',
    hi: 'पड़ाव {index}',
  },
  intermediateStopsCountLabel: {
    en: '{count} intermediate stop(s)',
    mr: '{count} मध्यवर्ती थांबा/थांबे',
    hi: '{count} मध्यवर्ती पड़ाव',
  },
  // Phase 4A Hybrid Pricing, Food Opt-Out & Wage-Only Negotiation
  tripDirectionLabel: {
    en: 'Trip Direction',
    mr: 'प्रवास दिशा',
    hi: 'यात्रा दिशा',
  },
  roundTripOption: {
    en: 'Round Trip (Return)',
    mr: 'राउंड ट्रिप (येणे-जाणे)',
    hi: 'राउंड ट्रिप (आना-जाना)',
  },
  oneWayOption: {
    en: 'One Way (Drop)',
    mr: 'एकेरी प्रवास (वन-वे)',
    hi: 'एकतरफा (वन-वे)',
  },
  vehicleTypeLabel: {
    en: 'Vehicle Class',
    mr: 'वाहन प्रकार',
    hi: 'वाहन श्रेणी',
  },
  vehicleHatchback: {
    en: 'Hatchback',
    mr: 'हॅचबॅक',
    hi: 'हैचबैक',
  },
  vehicleSedan: {
    en: 'Sedan',
    mr: 'सेडान',
    hi: 'सेडान',
  },
  vehicleSuvMuv: {
    en: 'SUV / MUV (+15%)',
    mr: 'एसयूव्ही / एमयूव्ही (+१५%)',
    hi: 'एसयूवी / एमयूवी (+15%)',
  },
  vehicleLuxury: {
    en: 'Luxury (+30%)',
    mr: 'लक्झरी (+३०%)',
    hi: 'लक्ज़री (+30%)',
  },
  transmissionLabel: {
    en: 'Transmission',
    mr: 'गिअरबॉक्स (ट्रान्समिशन)',
    hi: 'ट्रांसमिशन',
  },
  foodArrangementPolicy: {
    en: 'Driver Food Arrangement',
    mr: 'ड्रायव्हरची भोजन व्यवस्था',
    hi: 'ड्राइवर के भोजन की व्यवस्था',
  },
  foodAllowanceChoice: {
    en: 'Pay Food Allowance (₹{rate}/day)',
    mr: 'भोजन भत्ता द्या (₹{rate}/दिवस)',
    hi: 'भोजन भत्ता दें (₹{rate}/दिन)',
  },
  foodProvidedChoice: {
    en: 'Meals Provided by Customer (₹0)',
    mr: 'ग्राहकाकडून जेवण दिले जाईल (₹0)',
    hi: 'ग्राहक द्वारा भोजन प्रदान (₹0)',
  },
  foodProvidedNote: {
    en: 'You will arrange meals for the driver during duty; ₹0 food allowance is added.',
    mr: 'कर्तव्यादरम्यान ड्रायव्हरच्या जेवणाची सोय तुम्ही कराल; ₹0 भोजन भत्ता जोडला जाईल.',
    hi: 'ड्यूटी के दौरान आप ड्राइवर के भोजन की व्यवस्था करेंगे; ₹0 भोजन भत्ता जोड़ा जाएगा।',
  },
  foodAllowanceNote: {
    en: '₹{rate}/day added for driver meals during the trip.',
    mr: 'प्रवासादरम्यान ड्रायव्हरच्या जेवणासाठी ₹{rate}/दिवस भत्ता जोडला जाईल.',
    hi: 'यात्रा के दौरान ड्राइवर के भोजन के लिए ₹{rate}/दिन भत्ता जोड़ा जाएगा।',
  },
  foodIncludedZero: {
    en: 'Provided by Customer (₹0)',
    mr: 'ग्राहकाकडून जेवण (₹0)',
    hi: 'ग्राहक द्वारा भोजन (₹0)',
  },
  fareBreakdownTitle: {
    en: 'Fare Breakdown',
    mr: 'भाडे तपशील',
    hi: 'किराया विवरण',
  },
  baseDriverWageLabel: {
    en: 'Base Driver Wage',
    mr: 'मूळ ड्रायव्हर वेतन',
    hi: 'मूल ड्राइवर वेतन',
  },
  overtimeChargeLabel: {
    en: 'Overtime ({hours} hrs × ₹{rate}/hr)',
    mr: 'ओव्हरटाईम ({hours} तास × ₹{rate}/तास)',
    hi: 'ओवरटाइम ({hours} घंटे × ₹{rate}/घंटा)',
  },
  overtimeSimpleLabel: {
    en: 'Overtime Allowance',
    mr: 'ओव्हरटाईम भत्ता',
    hi: 'ओवरटाइम भत्ता',
  },
  nightAllowanceLabel: {
    en: 'Night Allowance ({count} night(s))',
    mr: 'रात्र भत्ता ({count} रात्र/रात्री)',
    hi: 'रात्रि भत्ता ({count} रात)',
  },
  nightAllowanceSimpleLabel: {
    en: 'Night Allowance',
    mr: 'रात्र भत्ता',
    hi: 'रात्रि भत्ता',
  },
  returnTransitFeeLabel: {
    en: 'One-Way Return Transit',
    mr: 'वन-वे परतीचा प्रवास भत्ता',
    hi: 'एकतरफा वापसी ट्रांजिट शुल्क',
  },
  distanceFatigueLabel: {
    en: 'Long-Drive Adjustment (Legacy)',
    mr: 'लांब पल्ला समायोजन (मागील)',
    hi: 'लंबी दूरी समायोजन (पूर्व)',
  },
  vehicleMultiplierApplied: {
    en: 'Includes {mult}× vehicle class wage adjustment',
    mr: '{mult}× वाहन प्रकार वेतन समायोजन समाविष्ट',
    hi: '{mult}× वाहन श्रेणी वेतन समायोजन शामिल',
  },
  totalPayableEstimate: {
    en: 'Total Estimated Payable',
    mr: 'एकूण अंदाजित रक्कम',
    hi: 'कुल अनुमानित देय राशि',
  },
  totalAgreedPayable: {
    en: 'Final Agreed Total',
    mr: 'अंतिम निश्चित रक्कम',
    hi: 'अंतिम तय कुल राशि',
  },
  agreedDriverWageLabel: {
    en: 'Agreed Driver Wage',
    mr: 'निश्चित ड्रायव्हर वेतन',
    hi: 'तय ड्राइवर वेतन',
  },
  fixedAllowancesTotalLabel: {
    en: 'Locked Allowances & Extras',
    mr: 'निश्चित भत्ते व अतिरिक्त शुल्क',
    hi: 'तय भत्ते और अतिरिक्त शुल्क',
  },
  proposeDriverWageHeading: {
    en: 'Propose Driver Wage Only (₹)',
    mr: 'फक्त ड्रायव्हर वेतन प्रस्तावित करा (₹)',
    hi: 'केवल ड्राइवर वेतन प्रस्तावित करें (₹)',
  },
  wageOnlyNegotiationNote: {
    en: 'Offers apply to the driver wage only. Food, night, overtime, return transit & fatigue allowances stay fixed.',
    mr: 'प्रस्ताव फक्त ड्रायव्हर वेतनासाठी लागू आहेत. भोजन, रात्र, ओव्हरटाईम, वन-वे व लांब पल्ला भत्ते स्थिर राहतात.',
    hi: 'प्रस्ताव केवल ड्राइवर वेतन पर लागू होते हैं। भोजन, रात्रि, ओवरटाइम, वन-वे और लंबी दूरी भत्ते स्थिर रहते हैं।',
  },
  proposedWageLabel: {
    en: 'Proposed Wage',
    mr: 'प्रस्तावित वेतन',
    hi: 'प्रस्तावित वेतन',
  },
  estimatedTotalWithAllowances: {
    en: 'Total w/ Allowances: {total}',
    mr: 'भत्त्यांसह एकूण: {total}',
    hi: 'भत्तों सहित कुल: {total}',
  },
  pendingWageOffer: {
    en: 'Pending Wage Offer',
    mr: 'प्रलंबित वेतन प्रस्ताव',
    hi: 'लंबित वेतन प्रस्ताव',
  },
  enterWagePlaceholder: {
    en: 'Enter driver wage (₹)',
    mr: 'ड्रायव्हर वेतन टाका (₹)',
    hi: 'ड्राइवर वेतन दर्ज करें (₹)',
  },
  adminRateSec4: {
    en: '4. Hybrid Pricing Multipliers & Surcharges',
    mr: '४. हायब्रीड दर गुणक व अधिभार',
    hi: '4. हाइब्रिड दर गुणक और अधिभार',
  },
  outstationOneWayReturnField: {
    en: 'Outstation One-Way Return Allowance (₹)',
    mr: 'बाहेरगावी वन-वे परतीचा भत्ता (₹)',
    hi: 'आउटस्टेशन वन-वे वापसी भत्ता (₹)',
  },
  outstationIncludedKmField: {
    en: 'Outstation Included km / Day',
    mr: 'बाहेरगावी समाविष्ट किमी / दिवस',
    hi: 'आउटस्टेशन शामिल किमी / दिन',
  },
  outstationExtraKmRateField: {
    en: 'Outstation Fatigue Extra Rate (₹/km)',
    mr: 'बाहेरगावी लांब पल्ला अतिरिक्त दर (₹/किमी)',
    hi: 'आउटस्टेशन अतिरिक्त किमी दर (₹/किमी)',
  },
  suvMultiplierField: {
    en: 'SUV / MUV Wage Multiplier (e.g. 1.15)',
    mr: 'एसयूव्ही / एमयूव्ही वेतन गुणक (उदा. 1.15)',
    hi: 'एसयूवी / एमयूवी वेतन गुणक (उदा. 1.15)',
  },
  luxuryMultiplierField: {
    en: 'Luxury Wage Multiplier (e.g. 1.30)',
    mr: 'लक्झरी वेतन गुणक (उदा. 1.30)',
    hi: 'लक्ज़री वेतन गुणक (उदा. 1.30)',
  },
  errNonNegativeNumber: {
    en: 'All numeric allowances and thresholds must be valid non-negative numbers.',
    mr: 'सर्व भत्ते व मर्यादा वैध शून्य किंवा धन संख्या असाव्यात.',
    hi: 'सभी भत्ते और सीमाएं वैध गैर-ऋणात्मक संख्याएं होनी चाहिए।',
  },
  errMultiplierMinOne: {
    en: 'Vehicle class multipliers must be 1.0 or higher.',
    mr: 'वाहन प्रकाराचे गुणक किमान 1.0 किंवा अधिक असावेत.',
    hi: 'वाहन श्रेणी गुणक 1.0 या उससे अधिक होने चाहिए।',
  },
  dutyHoursLabel: {
    en: 'Duty Duration (Hours)',
    mr: 'कामाचे तास',
    hi: 'ड्यूटी अवधि (घंटे)',
  },
  hoursShort: {
    en: '{hours} hrs',
    mr: '{hours} तास',
    hi: '{hours} घंटे',
  },
  // Phase 4B: Completion Extra-Charges Modal, Earnings Math, Split Mid-Trip Cancel & Replacement Cap
  foodAndTollsSummary: {
    en: 'Customer food allowances & tolls',
    mr: 'ग्राहक भोजन भत्ता व टोल खर्च',
    hi: 'ग्राहक भोजन भत्ता व टोल खर्च',
  },
  completionModalTitle: {
    en: 'Trip Completion & Extra Charges',
    mr: 'प्रवास समाप्ती व अतिरिक्त शुल्क',
    hi: 'यात्रा समाप्ति और अतिरिक्त शुल्क',
  },
  odometerReadingLabel: {
    en: 'Odometer Reading (km) — Optional',
    mr: 'ओडोमीटर वाचन (किमी) — ऐच्छिक',
    hi: 'ओडोमीटर रीडिंग (किमी) — वैकल्पिक',
  },
  odometerPlaceholder: {
    en: 'e.g. 45230',
    mr: 'उदा. ४५२३०',
    hi: 'उदा. 45230',
  },
  tollsExtrasLabel: {
    en: 'Tolls / Parking / Extra Charges (₹) — Optional',
    mr: 'टोल / पार्किंग / अतिरिक्त शुल्क (₹) — ऐच्छिक',
    hi: 'टोल / पार्किंग / अतिरिक्त शुल्क (₹) — वैकल्पिक',
  },
  tollsExtrasPlaceholder: {
    en: '0',
    mr: '0',
    hi: '0',
  },
  completionNoteLabel: {
    en: 'Completion Note — Optional (max 200 chars)',
    mr: 'समाप्ती टीप — ऐच्छिक (कमाल २०० अक्षरे)',
    hi: 'समाप्ति नोट — वैकल्पिक (अधिकतम 200 अक्षर)',
  },
  completionNotePlaceholder: {
    en: 'e.g. Pune-Mumbai expressway toll & parking',
    mr: 'उदा. एक्सप्रेसवे टोल व पार्किंग तपशील',
    hi: 'उदा. एक्सप्रेसवे टोल व पार्किंग विवरण',
  },
  submitCompletionRequestBtn: {
    en: 'Submit & Request Confirmation',
    mr: 'सबमिट करा व पुष्टी विनंती पाठवा',
    hi: 'सबमिट करें और पुष्टि अनुरोध भेजें',
  },
  invalidOdometerError: {
    en: 'Please enter a valid non-negative whole number for odometer reading.',
    mr: 'ओडोमीटर वाचनासाठी कृपया वैध पूर्णांक संख्या टाका.',
    hi: 'कृपया ओडोमीटर रीडिंग के लिए एक मान्य पूर्णांक संख्या दर्ज करें।',
  },
  invalidTollsError: {
    en: 'Tolls and extra charges must be a valid non-negative amount.',
    mr: 'टोल आणि अतिरिक्त शुल्क वैध शून्य किंवा धन रक्कम असावी.',
    hi: 'टोल और अतिरिक्त शुल्क एक मान्य गैर-ऋणात्मक राशि होनी चाहिए।',
  },
  reportedOdometerLabel: {
    en: 'Reported Odometer',
    mr: 'नोंदवलेले ओडोमीटर',
    hi: 'दर्ज ओडोमीटर',
  },
  reportedTollsExtrasLabel: {
    en: 'Tolls / Parking / Extras',
    mr: 'टोल / पार्किंग / अतिरिक्त',
    hi: 'टोल / पार्किंग / अतिरिक्त',
  },
  completionNoteDisplayLabel: {
    en: 'Driver Note',
    mr: 'ड्रायव्हर टीप',
    hi: 'ड्राइवर नोट',
  },
  finalPayableSummaryTitle: {
    en: 'Final Payable Summary',
    mr: 'अंतिम देय रक्कम तपशील',
    hi: 'अंतिम देय राशि विवरण',
  },
  agreedBookingTotalLabel: {
    en: 'Agreed Booking Total',
    mr: 'निश्चित बुकिंग रक्कम',
    hi: 'तय बुकिंग राशि',
  },
  finalPayableTotalLabel: {
    en: 'Final Payable Total',
    mr: 'एकूण अंतिम देय रक्कम',
    hi: 'कुल अंतिम देय राशि',
  },
  cancelEndTripEarlyBtn: {
    en: 'Cancel / End Trip Early',
    mr: 'प्रवास लवकर रद्द / समाप्त करा',
    hi: 'यात्रा समय से पहले रद्द / समाप्त करें',
  },
  midTripCancelTitle: {
    en: 'End Active Trip Early',
    mr: 'सुरू असलेला प्रवास लवकर समाप्त करा',
    hi: 'सक्रिय यात्रा समय से पहले समाप्त करें',
  },
  midTripCancelSubtitle: {
    en: 'Choose whether this is a mutual plan change or an urgent safety concern.',
    mr: 'हा परस्पर संमतीने केलेला बदल आहे की तातडीची सुरक्षा तक्रार आहे ते निवडा.',
    hi: 'चुनें कि यह आपसी योजना परिवर्तन है या तत्काल सुरक्षा चिंता।',
  },
  routineEarlyEndOption: {
    en: 'Routine Early End (Mutual)',
    mr: 'सामान्य लवकर समाप्ती (परस्पर)',
    hi: 'सामान्य समयपूर्व समाप्ति (आपसी)',
  },
  routineEarlyEndDesc: {
    en: 'Sends request to driver for confirmation before ending the trip.',
    mr: 'प्रवास समाप्त करण्यापूर्वी ड्रायव्हरच्या पुष्टीसाठी विनंती पाठवते.',
    hi: 'यात्रा समाप्त करने से पहले पुष्टि के लिए ड्राइवर को अनुरोध भेजता है।',
  },
  safetyEscalationOption: {
    en: 'Rude Behavior / Safety Concern',
    mr: 'गैरवर्तन / सुरक्षा तक्रार',
    hi: 'असभ्य व्यवहार / सुरक्षा चिंता',
  },
  safetyEscalationDesc: {
    en: 'Halts trip immediately without driver confirmation and freezes penalty pending Admin review.',
    mr: 'ड्रायव्हरच्या पुष्टीशिवाय प्रवास त्वरित थांबवते आणि प्रशासकीय तपासणीपर्यंत दंड गोठवते.',
    hi: 'ड्राइवर की पुष्टि के बिना तुरंत यात्रा रोकता है और एडमिन समीक्षा तक जुर्माना फ्रीज़ करता है।',
  },
  earlyEndReasonLabel: {
    en: 'Reason for Ending Early (min 5 chars) *',
    mr: 'लवकर प्रवास थांबवण्याचे कारण (किमान ५ अक्षरे) *',
    hi: 'जल्दी समाप्त करने का कारण (न्यूनतम 5 अक्षर) *',
  },
  earlyEndReasonPlaceholder: {
    en: 'e.g. Plans changed at destination, safe handover completed',
    mr: 'उदा. नियोजनात बदल झाला, सुरक्षितपणे प्रवास थांबवला',
    hi: 'उदा. योजना बदल गई, सुरक्षित हैंडओवर पूरा हुआ',
  },
  escalationDetailsLabel: {
    en: 'Incident Details for Trust & Safety (min 10 chars) *',
    mr: 'सुरक्षा पथकासाठी घटनेचा तपशील (किमान १० अक्षरे) *',
    hi: 'ट्रस्ट एवं सुरक्षा के लिए घटना विवरण (न्यूनतम 10 अक्षर) *',
  },
  escalationDetailsPlaceholder: {
    en: 'Describe rude behavior or safety issue for private Admin review',
    mr: 'गैरवर्तन किंवा सुरक्षा समस्येचे वर्णन करा (फक्त अ‍ॅडमिन तपासणीसाठी)',
    hi: 'निजी एडमिन समीक्षा के लिए असभ्य व्यवहार या सुरक्षा समस्या का वर्णन करें',
  },
  submitEarlyEndRequestBtn: {
    en: 'Send Early End Request to Driver',
    mr: 'ड्रायव्हरला लवकर समाप्ती विनंती पाठवा',
    hi: 'ड्राइवर को समयपूर्व समाप्ति अनुरोध भेजें',
  },
  escalateCancelNowBtn: {
    en: 'Halt Trip Now & Escalate',
    mr: 'प्रवास त्वरित थांबवा व तक्रार नोंदवा',
    hi: 'यात्रा अभी रोकें और शिकायत दर्ज करें',
  },
  midTripReasonMin5Error: {
    en: 'Please enter at least 5 characters explaining the early trip end.',
    mr: 'लवकर प्रवास थांबवण्याचे कारण किमान ५ अक्षरांत लिहा.',
    hi: 'कृपया समयपूर्व समाप्ति के लिए कम से कम 5 अक्षर दर्ज करें।',
  },
  midTripEscalationMin10Error: {
    en: 'Please provide at least 10 characters of incident details for safety escalation.',
    mr: 'सुरक्षा तक्रारीसाठी कृपया किमान १० अक्षरांत घटनेचा तपशील द्या.',
    hi: 'कृपया सुरक्षा शिकायत के लिए कम से कम 10 अक्षरों का घटना विवरण दें।',
  },
  earlyEndRequestedBannerTitle: {
    en: 'Early Trip End Requested',
    mr: 'लवकर प्रवास समाप्तीची विनंती',
    hi: 'समयपूर्व यात्रा समाप्ति अनुरोध',
  },
  earlyEndRequestedCustomerDesc: {
    en: 'Waiting for driver confirmation to close this trip cleanly.',
    mr: 'हा प्रवास बंद करण्यासाठी ड्रायव्हरच्या पुष्टीची प्रतीक्षा आहे.',
    hi: 'इस यात्रा को बंद करने के लिए ड्राइवर की पुष्टि की प्रतीक्षा है।',
  },
  earlyEndRequestedDriverDesc: {
    en: 'The customer requested to end this active trip early. Confirm below once vehicle handover is complete.',
    mr: 'ग्राहकाने सुरू असलेला प्रवास लवकर समाप्त करण्याची विनंती केली आहे. वाहन सोपवल्यावर खाली पुष्टी करा.',
    hi: 'ग्राहक ने इस सक्रिय यात्रा को समय से पहले समाप्त करने का अनुरोध किया है। वाहन सौंपने के बाद नीचे पुष्टि करें।',
  },
  confirmEarlyTripEndBtn: {
    en: 'Confirm Early Trip End',
    mr: 'लवकर प्रवास समाप्तीस पुष्टी द्या',
    hi: 'समयपूर्व यात्रा समाप्ति की पुष्टि करें',
  },
  earlyEndConfirmedSuccess: {
    en: 'Early trip termination confirmed.',
    mr: 'लवकर प्रवास समाप्तीची पुष्टी झाली आहे.',
    hi: 'समयपूर्व यात्रा समाप्ति की पुष्टि हो गई है।',
  },
  safetyEscalationCancelledDesc: {
    en: 'Trip halted immediately for safety escalation. Private incident report submitted to Admin.',
    mr: 'सुरक्षा तक्रारीमुळे प्रवास त्वरित थांबवला गेला. अ‍ॅडमिनकडे खाजगी अहवाल पाठवला आहे.',
    hi: 'सुरक्षा शिकायत के कारण यात्रा तुरंत रोक दी गई। एडमिन को निजी रिपोर्ट भेज दी गई है।',
  },
  penaltyFrozenNotice: {
    en: 'Your cancellation penalty has been frozen while Trust & Safety Admin reviews your escalated report.',
    mr: 'तुमच्या सुरक्षा तक्रारीची अ‍ॅडमिन तपासणी होईपर्यंत तुमचा रद्दीकरण दंड गोठवला आहे.',
    hi: 'आपकी सुरक्षा शिकायत की एडमिन समीक्षा होने तक आपका रद्दीकरण जुर्माना फ्रीज़ कर दिया गया है।',
  },
  notif_mid_trip_cancel_req_title: {
    en: 'Early Trip End Requested',
    mr: 'प्रवास लवकर समाप्त करण्याची विनंती',
    hi: 'यात्रा जल्दी समाप्त करने का अनुरोध',
  },
  notif_mid_trip_cancel_req_body: {
    en: 'Customer requested to end the active trip early. Please review and confirm.',
    mr: 'ग्राहकाने सुरू असलेला प्रवास लवकर थांबवण्याची विनंती केली आहे. कृपया तपासा व पुष्टी करा.',
    hi: 'ग्राहक ने सक्रिय यात्रा समय से पहले समाप्त करने का अनुरोध किया है। कृपया समीक्षा करें और पुष्टि करें।',
  },
  notif_mid_trip_cancel_conf_title: {
    en: 'Early Trip End Confirmed',
    mr: 'प्रवास लवकर समाप्ती पुष्टी',
    hi: 'समयपूर्व यात्रा समाप्ति की पुष्टि',
  },
  notif_mid_trip_cancel_conf_body: {
    en: 'Your driver has confirmed the early trip termination.',
    mr: 'तुमच्या ड्रायव्हरने लवकर प्रवास समाप्तीस पुष्टी दिली आहे.',
    hi: 'आपके ड्राइवर ने समयपूर्व यात्रा समाप्ति की पुष्टि कर दी है।',
  },
  replacementLimitReachedTitle: {
    en: 'Replacement Limit Reached (Max 2)',
    mr: 'पर्यायी ड्रायव्हर मर्यादा पूर्ण (कमाल २)',
    hi: 'रिप्लेसमेंट ड्राइवर सीमा समाप्त (अधिकतम 2)',
  },
  replacementLimitReachedMessage: {
    en: 'Automated replacement is capped at 2 attempts per booking. Please start a fresh booking search.',
    mr: 'प्रत्येक बुकिंगसाठी स्वयंचलित पर्यायी ड्रायव्हर मर्यादा कमाल २ प्रयत्नांपुरती आहे. कृपया नवीन बुकिंग शोध सुरू करा.',
    hi: 'प्रति बुकिंग स्वचालित रिप्लेसमेंट अधिकतम 2 प्रयासों तक सीमित है। कृपया एक नई बुकिंग खोज शुरू करें।',
  },
  startFreshSearchBtn: {
    en: 'Start Fresh Booking Search',
    mr: 'नवीन बुकिंग शोध सुरू करा',
    hi: 'नई बुकिंग खोज शुरू करें',
  },
  // Phase 5: Explainable AI Driver Recommendation & Gemini AI Review Summarization
  maxBudgetFilterLabel: {
    en: 'Preferred Daily Wage Budget (₹)',
    mr: 'पसंतीचे दैनिक वेतन बजेट (₹)',
    hi: 'पसंदीदा दैनिक वेतन बजट (₹)',
  },
  maxBudgetHelperText: {
    en: 'Prioritizes drivers within your budget in Recommended sort',
    mr: 'शिफारस केलेल्या यादीत तुमच्या बजेटमधील चालकांना प्राधान्य देते',
    hi: 'अनुशंसित क्रम में आपके बजट वाले ड्राइवरों को प्राथमिकता देता है',
  },
  maxBudgetPlaceholder: {
    en: 'e.g. {rate} (Optional)',
    mr: 'उदा. {rate} (ऐच्छिक)',
    hi: 'उदा. {rate} (वैकल्पिक)',
  },
  reasonVerifiedDriver: {
    en: 'Verified',
    mr: 'सत्यापित',
    hi: 'सत्यापित',
  },
  reasonDistanceAway: {
    en: '{km} km away',
    mr: '{km} किमी दूर',
    hi: '{km} किमी दूर',
  },
  reasonRatingSummary: {
    en: '{rating}/5 ({count} reviews)',
    mr: '{rating}/5 ({count} पुनरावलोकने)',
    hi: '{rating}/5 ({count} समीक्षाएं)',
  },
  reasonNewDriver: {
    en: 'New Driver',
    mr: 'नवीन ड्रायव्हर',
    hi: 'नए ड्राइवर',
  },
  reasonExpYears: {
    en: '{years} yrs exp',
    mr: '{years} वर्षे अनुभव',
    hi: '{years} वर्ष अनुभव',
  },
  reasonCompletionRate: {
    en: '{pct}% completion',
    mr: '{pct}% पूर्णता',
    hi: '{pct}% पूर्णता',
  },
  reasonWithinBudget: {
    en: 'Within Budget',
    mr: 'बजेटमध्ये',
    hi: 'बजट के भीतर',
  },
  aiReviewSummaryTitle: {
    en: 'AI Review Summary',
    mr: 'AI पुनरावलोकन सारांश',
    hi: 'AI समीक्षा सारांश',
  },
  verifiedReviewHighlightsTitle: {
    en: 'Verified Review Highlights',
    mr: 'सत्यापित पुनरावलोकन ठळक मुद्दे',
    hi: 'सत्यापित समीक्षा मुख्य बातें',
  },
  basedOnVerifiedTrips: {
    en: 'Based on {count} verified trips',
    mr: '{count} सत्यापित प्रवासांवर आधारित',
    hi: '{count} सत्यापित यात्राओं पर आधारित',
  },
  loadingReviewSummary: {
    en: 'Generating review summary...',
    mr: 'पुनरावलोकन सारांश तयार करत आहे...',
    hi: 'समीक्षा सारांश तैयार हो रहा है...',
  },
  summaryUnlocksAfterReviews: {
    en: 'Summary unlocks after {min} verified reviews',
    mr: '{min} सत्यापित पुनरावलोकनांनंतर सारांश उपलब्ध होईल',
    hi: '{min} सत्यापित समीक्षाओं के बाद सारांश अनलॉक होगा',
  },
  status_awaiting_payment: {
    en: 'Awaiting Deposit Payment',
    mr: 'अ‍ॅडव्हान्स ठेवीची प्रतीक्षा',
    hi: 'पुष्टिकरण जमा की प्रतीक्षा',
  },
  errFreeCancelHoursMin1: {
    en: 'Free cancellation window must be at least 1 hour.',
    mr: 'मोफत रद्दीकरण कालावधी किमान 1 तास असणे आवश्यक आहे.',
    hi: 'मुफ़्त रद्दीकरण अवधि कम से कम 1 घंटा होनी चाहिए।',
  },
  adminRateSec5: {
    en: '5. Confirmation Deposit & Escrow Policy',
    mr: '५. निश्चिती ठेव व एस्क्रो धोरण',
    hi: '5. पुष्टिकरण जमा और एस्क्रो नीति',
  },
  freeCancellationHoursField: {
    en: 'Free Cancellation Window (Hours Before Start)',
    mr: 'मोफत रद्दीकरण कालावधी (सुरुवातीपूर्वी तास)',
    hi: 'मुफ़्त रद्दीकरण विंडो (यात्रा से पहले घंटे)',
  },
  sameDayGraceMinutesField: {
    en: 'Same-Day Booking Grace Window (Minutes)',
    mr: 'त्याच दिवशी बुकिंग सवलत वेळ (मिनिटे)',
    hi: 'उसी दिन बुकिंग छूट अवधि (मिनट)',
  },
  paymentWindowMinutesField: {
    en: 'Deposit Payment Timeout (Minutes)',
    mr: 'ठेव भरण्याची वेळमर्यादा (मिनिटे)',
    hi: 'जमा भुगतान समयसीमा (मिनट)',
  },
  razorpayTestModeBadge: {
    en: 'RAZORPAY TEST MODE (DEMO ONLY)',
    mr: 'रेझरपे टेस्ट मोड (फक्त डेमो)',
    hi: 'रेज़रपे टेस्ट मोड (केवल डेमो)',
  },
  razorpayLiveKeyRejectedTitle: {
    en: 'Live Key Blocked',
    mr: 'लाइव्ह की ब्लॉक केली आहे',
    hi: 'लाइव कुंजी अवरुद्ध',
  },
  razorpayLiveKeyRejectedMsg: {
    en: 'Production Razorpay keys (rzp_live_) are disabled in this test-mode build. Configure an rzp_test_ key.',
    mr: 'या टेस्ट-मोड बिल्डमध्ये प्रोडक्शन रेझरपे की (rzp_live_) वापरण्यास परवानगी नाही.',
    hi: 'इस टेस्ट-मोड बिल्ड में लाइव रेज़रपे कुंजी (rzp_live_) अक्षम है। कृपया rzp_test_ कुंजी उपयोग करें।',
  },
  razorpayTestKeyMissingTitle: {
    en: 'Test Key Not Configured',
    mr: 'टेस्ट की सेट केलेली नाही',
    hi: 'टेस्ट कुंजी कॉन्फ़िगर नहीं है',
  },
  razorpayTestKeyMissingMsg: {
    en: 'EXPO_PUBLIC_RAZORPAY_TEST_KEY_ID is not configured cleanly with an rzp_test_ key.',
    mr: 'EXPO_PUBLIC_RAZORPAY_TEST_KEY_ID मध्ये वैध rzp_test_ की सेट केलेली नाही.',
    hi: 'EXPO_PUBLIC_RAZORPAY_TEST_KEY_ID में मान्य rzp_test_ कुंजी सेट नहीं है।',
  },
  razorpayOfflineTitle: {
    en: 'Unable to Load Checkout',
    mr: 'चेकआउट लोड होऊ शकले नाही',
    hi: 'चेकआउट लोड नहीं हो सका',
  },
  razorpayLoadFailedMsg: {
    en: 'Could not load Razorpay Test Checkout. Please verify your internet connection and retry.',
    mr: 'रेझरपे टेस्ट चेकआउट लोड करता आले नाही. कृपया इंटरनेट तपासा आणि पुन्हा प्रयत्न करा.',
    hi: 'रेज़रपे टेस्ट चेकआउट लोड नहीं हो सका। कृपया इंटरनेट जांचें और पुनः प्रयास करें।',
  },
  openingRazorpayCheckout: {
    en: 'Opening Razorpay Test Mode Checkout...',
    mr: 'रेझरपे टेस्ट मोड चेकआउट उघडत आहे...',
    hi: 'रेज़रपे टेस्ट मोड चेकआउट खुल रहा है...',
  },
  razorpayTestModeTip: {
    en: 'Test Mode Tip: Use UPI success@razorpay or a Razorpay Test Card to simulate payment.',
    mr: 'टेस्ट मोड टीप: पेमेंट तपासण्यासाठी UPI success@razorpay किंवा रेझरपे टेस्ट कार्ड वापरा.',
    hi: 'टेस्ट मोड टिप: भुगतान जांचने के लिए UPI success@razorpay या रेज़रपे टेस्ट कार्ड का उपयोग करें।',
  },
  closeBtn: {
    en: 'Close',
    mr: 'बंद करा',
    hi: 'बंद करें',
  },
  awaitingDepositTitle: {
    en: 'Pay Confirmation Deposit to Confirm',
    mr: 'बुकिंग निश्चित करण्यासाठी ठेव भरा',
    hi: 'बुकिंग पक्की करने के लिए जमा राशि दें',
  },
  paymentWindowMinsLeft: {
    en: '{mins}m left',
    mr: '{mins} मि. शिल्लक',
    hi: '{mins} मिनट शेष',
  },
  awaitingDepositSubtitle: {
    en: 'Your driver has accepted! Complete the ₹{deposit} confirmation deposit to lock your booking and unlock exact pickup sharing.',
    mr: 'तुमच्या चालकाने विनंती स्वीकारली आहे! बुकिंग पक्के करण्यासाठी कृपया ₹{deposit} निश्चिती ठेव भरा.',
    hi: 'ड्राइवर ने बुकिंग स्वीकार कर ली है! बुकिंग लॉक करने के लिए ₹{deposit} पुष्टिकरण जमा पूरा करें।',
  },
  remainingDirectPayLabel: {
    en: 'Balance Direct to Driver (Cash / Driver UPI)',
    mr: 'उर्वरित थेट चालकाला द्या (रोख / चालकाचे UPI)',
    hi: 'शेष राशि सीधे ड्राइवर को (नकद / ड्राइवर UPI)',
  },
  depositPolicyDisclosure: {
    en: 'I understand: If I cancel at least {hours}h before trip start, or within {graceMins} mins of same-day payment before driver arrival, ₹{driverShare} is refunded and the ₹{fee} platform convenience fee is non-refundable. If I cancel later, I forfeit ₹{deposit} (₹{driverShare} driver compensation + ₹{fee} platform fee). If the driver cancels, the full ₹{deposit} is refunded or carried over to a 1-tap replacement.',
    mr: 'मला मान्य आहे: प्रवासाच्या किमान {hours} तास आधी किंवा त्याच दिवशी पेमेंटनंतर {graceMins} मिनिटांत (चालक येण्यापूर्वी) मी रद्द केल्यास ₹{driverShare} परत मिळतील आणि ₹{fee} प्लॅटफॉर्म सुविधा शुल्क परत मिळणार नाही. त्यानंतर रद्द केल्यास ₹{deposit} जप्त होतील (₹{driverShare} चालक भरपाई + ₹{fee} प्लॅटफॉर्म शुल्क). चालकाने रद्द केल्यास संपूर्ण ₹{deposit} परत मिळतील किंवा एका टॅपमध्ये पर्यायी चालकाच्या बुकिंगसाठी वापरता येतील.',
    hi: 'मैं समझता/समझती हूँ: यात्रा से कम से कम {hours} घंटे पहले या उसी दिन भुगतान के {graceMins} मिनट के भीतर (ड्राइवर के पहुंचने से पहले) मेरे रद्द करने पर ₹{driverShare} वापस मिलेंगे और ₹{fee} प्लेटफ़ॉर्म सुविधा शुल्क वापस नहीं होगा। इसके बाद रद्द करने पर ₹{deposit} ज़ब्त होंगे (₹{driverShare} ड्राइवर मुआवज़ा + ₹{fee} प्लेटफ़ॉर्म शुल्क)। ड्राइवर द्वारा रद्द करने पर पूरे ₹{deposit} वापस मिलेंगे या एक टैप में दूसरे ड्राइवर की बुकिंग में इस्तेमाल हो सकेंगे।',
  },
  payDepositTestModeBtn: {
    en: 'Pay ₹{amount} Confirmation Deposit (Test Mode)',
    mr: '₹{amount} निश्चिती ठेव भरा (टेस्ट मोड)',
    hi: '₹{amount} पुष्टिकरण जमा दें (टेस्ट मोड)',
  },
  confirmWithCreditBtn: {
    en: 'Confirm Booking Using ₹{amount} Deposit Credit',
    mr: '₹{amount} ठेव क्रेडिट वापरून बुकिंग निश्चित करा',
    hi: '₹{amount} जमा क्रेडिट से बुकिंग पक्की करें',
  },
  depositConfirmedTitle: {
    en: 'Confirmation deposit verified! Booking is now confirmed.',
    mr: 'निश्चिती ठेव यशस्वीरित्या पूर्ण झाली! बुकिंग आता निश्चित झाले आहे.',
    hi: 'पुष्टिकरण जमा सत्यापित! आपकी बुकिंग अब पक्की हो गई है।',
  },
  cancelRefundPreviewFull: {
    en: 'Cancelling now qualifies for a full ₹{amount} confirmation deposit refund (Test Mode). Proceed with cancellation?',
    mr: 'आता रद्द केल्यास तुमची संपूर्ण ₹{amount} निश्चिती ठेव परत मिळेल (टेस्ट मोड). पुढे जायचे का?',
    hi: 'अभी रद्द करने पर आपकी पूरी ₹{amount} जमा राशि रिफंड हो जाएगी (टेस्ट मोड)। क्या रद्द करना चाहते हैं?',
  },
  cancelRefundPreviewForfeit: {
    en: 'Cancelling within {hours} hours of trip start forfeits your ₹{deposit} deposit (₹{driverShare} compensated to driver + ₹{fee} platform fee). Cancel anyway?',
    mr: 'प्रवासाच्या {hours} तासांच्या आत रद्द केल्यास ₹{deposit} ठेव जप्त होईल (₹{driverShare} चालकाला + ₹{fee} प्लॅटफॉर्म शुल्क). तरीही रद्द करायचे का?',
    hi: 'यात्रा से {hours} घंटे के भीतर रद्द करने पर ₹{deposit} जमा ज़ब्त हो जाएगी (₹{driverShare} ड्राइवर को + ₹{fee} प्लैटफ़ॉर्म शुल्क)। फिर भी रद्द करें?',
  },
  escrowSummaryTitle: {
    en: 'Confirmation Deposit Escrow',
    mr: 'निश्चिती ठेव एस्क्रो स्थिती',
    hi: 'पुष्टिकरण जमा एस्क्रो स्थिति',
  },
  escrowStatusLabel: {
    en: 'Escrow Status',
    mr: 'एस्क्रो स्थिती',
    hi: 'एस्क्रो स्थिति',
  },
  escrowRefundAmountLine: {
    en: 'Refund Approved: ₹{amount}',
    mr: 'मंजूर परतावा: ₹{amount}',
    hi: 'स्वीकृत रिफंड: ₹{amount}',
  },
  escrowCarryoverEligibleNote: {
    en: 'Your ₹{amount} deposit credit is ready for 1-tap replacement booking.',
    mr: 'तुमचे ₹{amount} ठेव क्रेडिट नवीन चालक बुक करण्यासाठी उपलब्ध आहे.',
    hi: 'आपका ₹{amount} जमा क्रेडिट 1-टैप रिप्लेसमेंट बुकिंग के लिए तैयार है।',
  },
  replacementCreditBannerTitle: {
    en: '₹{amount} Deposit Credit Applied Automatically',
    mr: '₹{amount} ठेव क्रेडिट आपोआप लागू झाले आहे',
    hi: '₹{amount} जमा क्रेडिट स्वतः लागू हो गया है',
  },
  replacementCreditBannerBody: {
    en: 'Because your previous driver cancelled, confirm a replacement driver in 1 tap without paying the deposit again.',
    mr: 'मागील चालकाने रद्द केल्यामुळे पुन्हा ठेव न भरता १-टॅप मध्ये नवीन चालक निश्चित करा.',
    hi: 'पिछले ड्राइवर के रद्द करने के कारण बिना दोबारा भुगतान किए 1-टैप में नया ड्राइवर पक्का करें।',
  },
  driverAwaitingDepositTitle: {
    en: 'Accepted — Awaiting Customer Deposit',
    mr: 'स्वीकारले — ग्राहकाच्या ठेवीची प्रतीक्षा',
    hi: 'स्वीकृत — ग्राहक की जमा राशि की प्रतीक्षा',
  },
  driverAwaitingDepositDesc: {
    en: 'Booking is reserved in negotiation lock while customer pays the ₹{amount} confirmation deposit. Exact pickup address and contact unlock once confirmed.',
    mr: 'ग्राहक ₹{amount} निश्चिती ठेव भरेपर्यंत प्रतीक्षा करा. पैसे भरल्यानंतर पिकअप पत्ता आणि संपर्क दिसेल.',
    hi: 'ग्राहक द्वारा ₹{amount} जमा भुगतान करने तक प्रतीक्षा करें। पुष्टि होते ही पिकअप पता और संपर्क दिखेंगे।',
  },
  driverPaymentSplitTitle: {
    en: 'Payment Collection & Platform Settlement',
    mr: 'पेमेंट संकलन व प्लॅटफॉर्म सेटलमेंट',
    hi: 'भुगतान संग्रह और प्लैटफ़ॉर्म निपटान',
  },
  driverCollectDirectLabel: {
    en: 'Collect Directly from Customer (Cash / Your UPI)',
    mr: 'ग्राहकाकडून थेट घ्या (रोख / तुमचे UPI)',
    hi: 'ग्राहक से सीधे लें (नकद / आपका UPI)',
  },
  driverPlatformSettlementLabel: {
    en: 'Advance Secured (customer paid ₹{deposit}, including ₹{fee} platform fee)',
    mr: 'सुरक्षित आगाऊ रक्कम (ग्राहकाने ₹{fee} प्लॅटफॉर्म शुल्कासह ₹{deposit} भरले)',
    hi: 'सुरक्षित अग्रिम (ग्राहक ने ₹{fee} प्लेटफ़ॉर्म शुल्क सहित ₹{deposit} चुकाए)',
  },
  disputeRefundCustomerConfirm: {
    en: 'Refund full ₹{amount} confirmation deposit to the customer? This resolves the escrow dispute.',
    mr: 'ग्राहकाला संपूर्ण ₹{amount} निश्चिती ठेव परत करायची का?',
    hi: 'क्या ग्राहक को पूरी ₹{amount} जमा राशि रिफंड करनी है?',
  },
  disputeReleaseDriverConfirm: {
    en: 'Release ₹{amount} settlement to the driver (retaining platform fee)? This resolves the escrow dispute.',
    mr: 'चालकाला ₹{amount} सेटलमेंट द्यायचे का?',
    hi: 'क्या ड्राइवर को ₹{amount} निपटान राशि जारी करनी है?',
  },
  escrowDisputeTitle: {
    en: 'Escrow Safety Dispute Resolution',
    mr: 'एस्क्रो सुरक्षा वाद निवारण',
    hi: 'एस्क्रो सुरक्षा विवाद समाधान',
  },
  escrowDisputeResolvedToast: {
    en: 'Disputed escrow resolved successfully.',
    mr: 'वादातील एस्क्रो यशस्वीरित्या निकाली काढले.',
    hi: 'विवादित एस्क्रो सफलतापूर्वक हल हो गया।',
  },
  escrowDisputeDesc: {
    en: 'This mid-trip safety escalation froze ₹{deposit} confirmation deposit under dispute (Driver share: ₹{driverShare}). Select a final resolution:',
    mr: 'या सुरक्षा तक्रारीमुळे ₹{deposit} ठेव गोठवली आहे (चालक हिस्सा: ₹{driverShare}). अंतिम निर्णय निवडा:',
    hi: 'सुरक्षा शिकायत के कारण ₹{deposit} जमा राशि विवाद में रोकी गई है (ड्राइवर हिस्सा: ₹{driverShare})। अंतिम निर्णय चुनें:',
  },
  refundDepositCustomerBtn: {
    en: 'Refund ₹{amount} to Customer',
    mr: 'ग्राहकाला ₹{amount} परत करा',
    hi: 'ग्राहक को ₹{amount} रिफंड करें',
  },
  releaseDepositDriverBtn: {
    en: 'Release ₹{amount} to Driver',
    mr: 'चालकाला ₹{amount} द्या',
    hi: 'ड्राइवर को ₹{amount} जारी करें',
  },
  escrowDisputeResolvedTitle: {
    en: 'Escrow Dispute Settled',
    mr: 'एस्क्रो वाद निकाली निघाला',
    hi: 'एस्क्रो विवाद सुलझाया गया',
  },
  escrowDisputeOutcomeCustomer: {
    en: 'Outcome: Full deposit refunded to customer.',
    mr: 'निर्णय: ग्राहकाला पूर्ण ठेव परत केली.',
    hi: 'निर्णय: ग्राहक को पूरी जमा राशि रिफंड की गई।',
  },
  escrowDisputeOutcomeDriver: {
    en: 'Outcome: Net settlement released to driver.',
    mr: 'निर्णय: चालकाला सेटलमेंट रक्कम दिली.',
    hi: 'निर्णय: ड्राइवर को शुद्ध निपटान राशि जारी की गई।',
  },
  directCashUpiShort: {
    en: 'Direct Cash/UPI',
    mr: 'थेट रोख/UPI',
    hi: 'सीधे नकद/UPI',
  },
  platformSettlementsShort: {
    en: 'Platform Settlements',
    mr: 'प्लॅटफॉर्म सेटलमेंट',
    hi: 'प्लैटफ़ॉर्म निपटान',
  },
  platformFeesShort: {
    en: 'Platform Fees',
    mr: 'प्लॅटफॉर्म शुल्क',
    hi: 'प्लैटफ़ॉर्म शुल्क',
  },
  lateCancelCompBadge: {
    en: 'Late Cancel Comp.',
    mr: 'उशीर रद्द भरपाई',
    hi: 'देर से रद्द मुआवजा',
  },
  tryDigiSandboxDemoBtn: {
    en: 'Try DigiLocker OAuth2 Sandbox Demo',
    mr: 'DigiLocker OAuth2 सँडबॉक्स डेमो वापरा',
    hi: 'DigiLocker OAuth2 सैंडबॉक्स डेमो आज़माएं',
  },
  digiSandboxPermanentBadge: {
    en: 'SANDBOX DEMO — Manual Admin Review Still Required',
    mr: 'सँडबॉक्स डेमो — मॅन्युअल अ‍ॅडमिन तपासणी आवश्यक आहे',
    hi: 'सैंडबॉक्स डेमो — मैन्युअल एडमिन समीक्षा अभी भी आवश्यक है',
  },
  digiSandboxModalTitle: {
    en: 'DigiLocker OAuth2 Sandbox Demo',
    mr: 'DigiLocker OAuth2 सँडबॉक्स डेमो',
    hi: 'DigiLocker OAuth2 सैंडबॉक्स डेमो',
  },
  digiSandboxStepCounter: {
    en: 'Step {step} of 3',
    mr: 'पायरी {step} पैकी 3',
    hi: 'चरण {step} / 3',
  },
  digiSandboxStep1Desc: {
    en: 'Preview the DigiLocker OAuth2 PKCE authorization request scoped strictly to your Driving Licence (no Aadhaar collected).',
    mr: 'फक्त ड्रायव्हिंग लायसन्ससाठी DigiLocker OAuth2 PKCE विनंती पहा (आधार घेतले जात नाही).',
    hi: 'केवल ड्राइविंग लाइसेंस के लिए DigiLocker OAuth2 PKCE अनुरोध देखें (आधार शामिल नहीं है)।',
  },
  digiSandboxContinueStep2Btn: {
    en: 'Continue to Consent →',
    mr: 'संमतीकडे जा →',
    hi: 'सहमति पर जाएं →',
  },
  digiSandboxStep2Desc: {
    en: 'Grant explicit consent to fetch a synthetic Driving Licence sample from the DigiLocker Sandbox API for verification testing.',
    mr: 'चाचणीसाठी DigiLocker सँडबॉक्समधून नमुना लायसन्स डेटा मिळवण्यासाठी संमती द्या.',
    hi: 'परीक्षण के लिए DigiLocker सैंडबॉक्स से सैंपल ड्राइविंग लाइसेंस डेटा लाने हेतु सहमति दें।',
  },
  digiSandboxConsentCheckbox: {
    en: 'I consent to fetch my Driving Licence metadata via DigiLocker Sandbox (No Aadhaar accessed; manual Admin review still required).',
    mr: 'मी DigiLocker सँडबॉक्सद्वारे माझे ड्रायव्हिंग लायसन्स तपशील मिळवण्यास संमती देतो (आधार नाही; अ‍ॅडमिन तपासणी आवश्यक राहील).',
    hi: 'मैं DigiLocker सैंडबॉक्स के माध्यम से अपने ड्राइविंग लाइसेंस का विवरण प्राप्त करने की सहमति देता/देती हूँ (आधार नहीं; एडमिन समीक्षा अनिवार्य रहेगी)।',
  },
  digiSandboxFetchDlBtn: {
    en: 'Authorize & Fetch Sandbox DL',
    mr: 'संमती द्या आणि सँडबॉक्स DL आणा',
    hi: 'अनुमति दें और सैंडबॉक्स DL लाएं',
  },
  digiSandboxStep3Success: {
    en: 'Sandbox DL fetched! You can auto-fill this sample expiry and vehicle class into your verification form.',
    mr: 'सँडबॉक्स DL प्राप्त झाले! तुम्ही हे तपशील फॉर्ममध्ये आपोआप भरू शकता.',
    hi: 'सैंडबॉक्स DL प्राप्त हो गया! आप यह सैंपल विवरण फ़ॉर्म में स्वतः भर सकते हैं।',
  },
  digiSandboxSampleDlLabel: {
    en: 'Masked Sample DL',
    mr: 'नमुना DL क्रमांक',
    hi: 'मास्क सैंपल DL',
  },
  dlExpiryDateLabel: {
    en: 'DL Expiry Date',
    mr: 'लायसन्स मुदत समाप्ती',
    hi: 'DL समाप्ति तिथि',
  },
  digiSandboxAutoFillBtn: {
    en: 'Auto-Fill Sandbox Sample into Form',
    mr: 'सँडबॉक्स नमुना फॉर्ममध्ये भरा',
    hi: 'सैंडबॉक्स सैंपल फ़ॉर्म में भरें',
  },
  digiSandboxAutoFillAppliedMsg: {
    en: 'Sandbox sample DL expiry & vehicle classes filled. Upload required photos and submit for Manual Admin Review.',
    mr: 'सँडबॉक्स नमुना लायसन्स मुदत व वर्ग भरले आहेत. कृपया फोटो अपलोड करून अ‍ॅडमिन तपासणीसाठी पाठवा.',
    hi: 'सैंडबॉक्स सैंपल DL समाप्ति और वाहन श्रेणियां भर दी गई हैं। कृपया फ़ोटो अपलोड करके एडमिन समीक्षा के लिए भेजें।',
  },
  digiSandboxFailedMsg: {
    en: 'Could not run DigiLocker Sandbox demo. Please try again.',
    mr: 'DigiLocker सँडबॉक्स डेमो चालवता आला नाही. कृपया पुन्हा प्रयत्न करा.',
    hi: 'DigiLocker सैंडबॉक्स डेमो चलाया नहीं जा सका। कृपया पुनः प्रयास करें।',
  },
  notif_booking_confirmed_paid_title: {
    en: 'Booking Confirmed (Deposit Paid)',
    mr: 'बुकिंग निश्चित झाली (ठेव भरली)',
    hi: 'बुकिंग पक्की हुई (जमा भुगतान पूर्ण)',
  },
  notif_booking_confirmed_paid_body: {
    en: 'Customer completed the confirmation deposit for {date}. Pickup details are now unlocked.',
    mr: 'ग्राहकाने {date} साठी निश्चिती ठेव भरली आहे. पिकअप तपशील आता उघडले आहेत.',
    hi: 'ग्राहक ने {date} के लिए पुष्टिकरण जमा पूरा कर दिया है। पिकअप विवरण अब उपलब्ध हैं।',
  },

  // Design system (Task 1): shared components
  ds_chooseLanguageTitle: {
    en: 'Choose your language',
    mr: 'तुमची भाषा निवडा',
    hi: 'अपनी भाषा चुनें',
  },
  ds_chooseLanguageSubtitle: {
    en: 'The app switches right away. You can change this any time.',
    mr: 'ॲप लगेच बदलते. तुम्ही हे कधीही बदलू शकता.',
    hi: 'ऐप तुरंत बदल जाता है। आप इसे कभी भी बदल सकते हैं।',
  },
  ds_changeLanguageA11y: {
    en: 'Change language, current: {language}',
    mr: 'भाषा बदला, सध्याची: {language}',
    hi: 'भाषा बदलें, वर्तमान: {language}',
  },
  ds_themeOptionA11y: {
    en: '{mode} theme',
    mr: '{mode} थीम',
    hi: '{mode} थीम',
  },
  ds_closeSheetA11y: {
    en: 'Close',
    mr: 'बंद करा',
    hi: 'बंद करें',
  },
  ds_selectedA11y: {
    en: 'Selected',
    mr: 'निवडलेले',
    hi: 'चयनित',
  },
  // Language endonyms: each language is always shown in its own script,
  // whatever the current UI language, so all three values are identical.
  ds_langNameEn: {
    en: 'English',
    mr: 'English',
    hi: 'English',
  },
  ds_langGreetingEn: {
    en: 'Hello',
    mr: 'Hello',
    hi: 'Hello',
  },
  ds_langNameMr: {
    en: 'मराठी',
    mr: 'मराठी',
    hi: 'मराठी',
  },
  ds_langGreetingMr: {
    en: 'नमस्कार',
    mr: 'नमस्कार',
    hi: 'नमस्कार',
  },
  ds_langNameHi: {
    en: 'हिंदी',
    mr: 'हिंदी',
    hi: 'हिंदी',
  },
  ds_langGreetingHi: {
    en: 'नमस्ते',
    mr: 'नमस्ते',
    hi: 'नमस्ते',
  },
  authV2_showPassword: {
    en: 'Show password',
    mr: 'पासवर्ड दाखवा',
    hi: 'पासवर्ड दिखाएं',
  },
  authV2_hidePassword: {
    en: 'Hide password',
    mr: 'पासवर्ड लपवा',
    hi: 'पासवर्ड छिपाएं',
  },
  authV2_checkInbox: {
    en: 'Check your inbox',
    mr: 'तुमचा इनबॉक्स तपासा',
    hi: 'अपना इनबॉक्स देखें',
  },
  authV2_zeroOnboardingFee: {
    en: 'Zero onboarding fee',
    mr: 'नोंदणी शुल्क नाही',
    hi: 'कोई पंजीकरण शुल्क नहीं',
  },
  authV2_customerBenefit1: {
    en: 'Book verified drivers for your own car',
    mr: 'तुमच्या स्वतःच्या गाडीसाठी सत्यापित ड्रायव्हर बुक करा',
    hi: 'अपनी कार के लिए सत्यापित ड्राइवर बुक करें',
  },
  authV2_customerBenefit2: {
    en: 'Transparent standard rates',
    mr: 'पारदर्शक मानक दर',
    hi: 'पारदर्शी मानक दरें',
  },
  authV2_customerBenefit3: {
    en: 'Hourly, daily or outstation trips',
    mr: 'तासाभराच्या, दिवसभराच्या किंवा बाहेरगावच्या सफरी',
    hi: 'घंटे, दिन या आउटस्टेशन यात्राएं',
  },
  authV2_driverBenefit1: {
    en: 'Choose the trips you want',
    mr: 'तुम्हाला हव्या त्या सफरी निवडा',
    hi: 'अपनी पसंद की यात्राएं चुनें',
  },
  authV2_driverBenefit2: {
    en: 'Set your own availability',
    mr: 'तुमची उपलब्धता स्वतः ठरवा',
    hi: 'अपनी उपलब्धता खुद तय करें',
  },
  authV2_driverBenefit3: {
    en: 'Track your earnings every month',
    mr: 'दर महिन्याची कमाई पाहा',
    hi: 'हर महीने की कमाई देखें',
  },
  home3_greeting: {
    en: 'Hello, {name}',
    mr: 'नमस्कार, {name}',
    hi: 'नमस्ते, {name}',
  },
  home3_trustVerified: {
    en: 'Verified Drivers',
    mr: 'सत्यापित ड्रायव्हर',
    hi: 'सत्यापित ड्राइवर',
  },
  home3_trustRates: {
    en: 'Transparent Rates',
    mr: 'पारदर्शक दर',
    hi: 'पारदर्शी दरें',
  },
  home3_trustMultiStop: {
    en: 'Multi-Stop Ready',
    mr: 'अनेक थांबे उपलब्ध',
    hi: 'कई स्टॉप उपलब्ध',
  },
  trip3_startSoonWarning: {
    en: 'Start time is less than 30 minutes away. Drivers may not reach you in time.',
    mr: 'सुरू होण्याची वेळ ३० मिनिटांपेक्षा कमी आहे. ड्रायव्हर वेळेवर पोहोचू शकणार नाहीत.',
    hi: 'शुरू होने का समय 30 मिनट से कम है। ड्राइवर समय पर नहीं पहुँच सकते।',
  },
  trip3_routeTitle: {
    en: 'Route',
    mr: 'मार्ग',
    hi: 'मार्ग',
  },
  loc3_clearSearchA11y: {
    en: 'Clear search',
    mr: 'शोध साफ करा',
    hi: 'खोज साफ़ करें',
  },
  drv4_kmValue: {
    en: '{km} km',
    mr: '{km} किमी',
    hi: '{km} किमी',
  },
  drv4_notAvailableShort: {
    en: 'N/A',
    mr: 'उपलब्ध नाही',
    hi: 'उपलब्ध नहीं',
  },
  drv4_distance: {
    en: 'Distance',
    mr: 'अंतर',
    hi: 'दूरी',
  },
  drv4_yearsValue: {
    en: '{years} yrs',
    mr: '{years} वर्षे',
    hi: '{years} वर्ष',
  },
  drv4_experience: {
    en: 'Experience',
    mr: 'अनुभव',
    hi: 'अनुभव',
  },
  drv4_fareEstimateNote: {
    en: 'Estimated fare. Final price is agreed before the trip.',
    mr: 'अंदाजे भाडे. अंतिम किंमत प्रवासापूर्वी ठरवली जाते.',
    hi: 'अनुमानित किराया। अंतिम कीमत यात्रा से पहले तय होती है।',
  },
  drv4_viewProfile: {
    en: 'View Profile',
    mr: 'प्रोफाइल पाहा',
    hi: 'प्रोफ़ाइल देखें',
  },
  drv4_selectDriver: {
    en: 'Select Driver',
    mr: 'ड्रायव्हर निवडा',
    hi: 'ड्राइवर चुनें',
  },
  drv4_stopsCount: {
    en: '{count} stops',
    mr: '{count} थांबे',
    hi: '{count} स्टॉप',
  },
  drv4_radiusInfo: {
    en: 'Showing drivers near {area}',
    mr: '{area} जवळचे ड्रायव्हर दाखवत आहे',
    hi: '{area} के पास के ड्राइवर दिखा रहे हैं',
  },
  drv4_gpsNeededInfo: {
    en: 'Turn on location to see the nearest drivers first.',
    mr: 'जवळचे ड्रायव्हर आधी पाहण्यासाठी लोकेशन सुरू करा.',
    hi: 'नज़दीकी ड्राइवर पहले देखने के लिए लोकेशन चालू करें।',
  },
  drv4_listCount: {
    en: 'List ({count})',
    mr: 'यादी ({count})',
    hi: 'सूची ({count})',
  },
  drv4_mapLabel: {
    en: 'Map',
    mr: 'नकाशा',
    hi: 'नक्शा',
  },
  drv4_filters: {
    en: 'Filters',
    mr: 'फिल्टर',
    hi: 'फ़िल्टर',
  },
  drv4_closeOverlay: {
    en: 'Close',
    mr: 'बंद करा',
    hi: 'बंद करें',
  },
  drv4_rating4Plus: {
    en: '4.0+',
    mr: '४.०+',
    hi: '4.0+',
  },
  drv4_rating45Plus: {
    en: '4.5+',
    mr: '४.५+',
    hi: '4.5+',
  },
  drv4_minExperience: {
    en: 'Minimum experience',
    mr: 'किमान अनुभव',
    hi: 'न्यूनतम अनुभव',
  },
  drv4_expAny: {
    en: 'Any',
    mr: 'कोणताही',
    hi: 'कोई भी',
  },
  drv4_exp3Plus: {
    en: '3+ yrs',
    mr: '३+ वर्षे',
    hi: '3+ वर्ष',
  },
  drv4_exp5Plus: {
    en: '5+ yrs',
    mr: '५+ वर्षे',
    hi: '5+ वर्ष',
  },
  drv4_avgRating: {
    en: 'Avg Rating',
    mr: 'सरासरी रेटिंग',
    hi: 'औसत रेटिंग',
  },
  drv4_zeroAadhaar: {
    en: 'Zero Aadhaar data stored',
    mr: 'आधार माहिती साठवली जात नाही',
    hi: 'कोई आधार डेटा संग्रहीत नहीं',
  },
  drv4_dlVerified: {
    en: 'Driving licence verified',
    mr: 'वाहन परवाना सत्यापित',
    hi: 'ड्राइविंग लाइसेंस सत्यापित',
  },
  drv4_dlPending: {
    en: 'Licence verification pending',
    mr: 'परवाना सत्यापन प्रलंबित',
    hi: 'लाइसेंस सत्यापन लंबित',
  },
  drv4_beFirstReview: {
    en: 'No reviews yet. Book this driver and be the first to review.',
    mr: 'अद्याप पुनरावलोकने नाहीत. या ड्रायव्हरला बुक करा आणि पहिले पुनरावलोकन द्या.',
    hi: 'अभी कोई समीक्षा नहीं। इस ड्राइवर को बुक करें और पहली समीक्षा दें।',
  },
  drv4_estimate: {
    en: 'Estimate',
    mr: 'अंदाज',
    hi: 'अनुमान',
  },
  bk5_legendDrop: {
    en: 'Drop',
    mr: 'उतरण्याचे ठिकाण',
    hi: 'ड्रॉप',
  },
  bk5_escrowSecured: {
    en: 'Secured escrow payment',
    mr: 'सुरक्षित एस्क्रो पेमेंट',
    hi: 'सुरक्षित एस्क्रो भुगतान',
  },
  bk5_testModePill: {
    en: 'Test mode',
    mr: 'चाचणी मोड',
    hi: 'टेस्ट मोड',
  },
  bk5_cancelPaymentTitle: {
    en: 'Cancel payment?',
    mr: 'पेमेंट रद्द करायचे?',
    hi: 'भुगतान रद्द करें?',
  },
  bk5_cancelPaymentMsg: {
    en: 'Your booking stays on hold until the escrow is paid.',
    mr: 'एस्क्रो भरेपर्यंत तुमचे बुकिंग प्रलंबित राहील.',
    hi: 'एस्क्रो भुगतान होने तक आपकी बुकिंग रुकी रहेगी।',
  },
  bk5_keepPaying: {
    en: 'Continue payment',
    mr: 'पेमेंट सुरू ठेवा',
    hi: 'भुगतान जारी रखें',
  },
  bk5_routeTitle: {
    en: 'Route',
    mr: 'मार्ग',
    hi: 'रूट',
  },
  bk5_escrowWhen: {
    en: '{amount} escrow due once the driver accepts',
    mr: 'ड्रायव्हरने स्वीकारल्यानंतर {amount} एस्क्रो भरावे लागेल',
    hi: 'ड्राइवर के स्वीकार करने पर {amount} एस्क्रो देय है',
  },
  bk5_policyBody: {
    en: 'Cancel 8 or more hours before the trip, or within 15 minutes of paying for a same-day booking, and {advance} is refunded. The {fee} platform fee is non-refundable. If the driver cancels, you get the full {total} back.',
    mr: 'प्रवासाच्या 8 किंवा अधिक तास आधी, किंवा त्याच दिवशीच्या बुकिंगचे पेमेंट केल्यापासून 15 मिनिटांत रद्द केल्यास {advance} परत मिळतात. {fee} प्लॅटफॉर्म शुल्क परत मिळत नाही. चालकाने रद्द केल्यास संपूर्ण {total} परत मिळतात.',
    hi: 'यात्रा से 8 या अधिक घंटे पहले, या उसी दिन की बुकिंग के भुगतान के 15 मिनट के भीतर रद्द करने पर {advance} वापस मिलते हैं। {fee} प्लेटफ़ॉर्म शुल्क वापस नहीं होता। ड्राइवर के रद्द करने पर पूरे {total} वापस मिलते हैं।',
  },
  bk5_stepDriverReviews: {
    en: 'Driver reviews your request',
    mr: 'ड्रायव्हर तुमची विनंती तपासतो',
    hi: 'ड्राइवर आपका अनुरोध देखता है',
  },
  bk5_stepDriverReviewsBody: {
    en: 'They can accept or propose a different wage.',
    mr: 'ते स्वीकारू शकतात किंवा वेगळे वेतन सुचवू शकतात.',
    hi: 'वे स्वीकार कर सकते हैं या अलग वेतन प्रस्तावित कर सकते हैं।',
  },
  bk5_stepPayEscrow: {
    en: 'Pay the {amount} escrow',
    mr: '{amount} एस्क्रो भरा',
    hi: '{amount} एस्क्रो का भुगतान करें',
  },
  bk5_stepPayEscrowBody: {
    en: 'This confirms your booking once the driver accepts.',
    mr: 'ड्रायव्हरने स्वीकारल्यानंतर यामुळे तुमचे बुकिंग निश्चित होते.',
    hi: 'ड्राइवर के स्वीकार करने पर इससे आपकी बुकिंग पक्की होती है।',
  },
  bk5_stepAddressUnlocks: {
    en: 'Exact address is shared',
    mr: 'अचूक पत्ता शेअर केला जातो',
    hi: 'सटीक पता साझा किया जाता है',
  },
  bk5_stepAddressUnlocksBody: {
    en: 'The driver sees your exact pickup only after the booking is confirmed.',
    mr: 'बुकिंग निश्चित झाल्यानंतरच ड्रायव्हरला अचूक पिकअप दिसतो.',
    hi: 'बुकिंग पक्की होने के बाद ही ड्राइवर को सटीक पिकअप दिखता है।',
  },
  bk5_nextSteps: {
    en: 'What happens next',
    mr: 'पुढे काय होईल',
    hi: 'आगे क्या होगा',
  },
  bk5_backToHome: {
    en: 'Back to home',
    mr: 'मुख्यपृष्ठावर परत',
    hi: 'होम पर वापस',
  },
  bk5_tileChat: {
    en: 'Chat',
    mr: 'चॅट',
    hi: 'चैट',
  },
  bk5_tileCall: {
    en: 'Call',
    mr: 'कॉल',
    hi: 'कॉल',
  },
  bk5_tileMaps: {
    en: 'Maps',
    mr: 'नकाशा',
    hi: 'मैप',
  },
  bk5_tileSafety: {
    en: 'Safety',
    mr: 'सुरक्षा',
    hi: 'सुरक्षा',
  },
  c5b_bookingsEmptyHint: {
    en: 'Your trips will appear here once you book a driver.',
    mr: 'ड्रायव्हर बुक केल्यानंतर तुमच्या ट्रिप्स येथे दिसतील.',
    hi: 'ड्राइवर बुक करने के बाद आपकी यात्राएँ यहाँ दिखेंगी।',
  },
  c5b_replacementSubtitle: {
    en: 'Choose another available driver for your trip.',
    mr: 'तुमच्या ट्रिपसाठी दुसरा उपलब्ध ड्रायव्हर निवडा.',
    hi: 'अपनी यात्रा के लिए दूसरा उपलब्ध ड्राइवर चुनें।',
  },
  c5b_tapToRate: {
    en: 'Tap a star to rate',
    mr: 'रेटिंग देण्यासाठी तारा टॅप करा',
    hi: 'रेटिंग देने के लिए स्टार पर टैप करें',
  },
  c5b_ratingPoor: {
    en: 'Poor',
    mr: 'वाईट',
    hi: 'खराब',
  },
  c5b_ratingFair: {
    en: 'Fair',
    mr: 'ठीक',
    hi: 'ठीक-ठाक',
  },
  c5b_ratingGood: {
    en: 'Good',
    mr: 'चांगले',
    hi: 'अच्छा',
  },
  c5b_ratingGreat: {
    en: 'Great',
    mr: 'खूप छान',
    hi: 'बहुत बढ़िया',
  },
  c5b_ratingExcellent: {
    en: 'Excellent',
    mr: 'उत्कृष्ट',
    hi: 'उत्कृष्ट',
  },
  c5b_emptyNotificationsHint: {
    en: 'Booking updates and alerts will show up here.',
    mr: 'बुकिंग अपडेट्स आणि सूचना येथे दिसतील.',
    hi: 'बुकिंग अपडेट और अलर्ट यहाँ दिखाई देंगे।',
  },
  c5b_reportReassurance: {
    en: 'Reports are confidential and reviewed by our safety team.',
    mr: 'तक्रारी गोपनीय असतात आणि आमची सुरक्षा टीम त्यांचे पुनरावलोकन करते.',
    hi: 'रिपोर्ट गोपनीय रहती हैं और हमारी सुरक्षा टीम उनकी समीक्षा करती है।',
  },
  c5b_appearanceLanguage: {
    en: 'Appearance & Language',
    mr: 'स्वरूप आणि भाषा',
    hi: 'रूप और भाषा',
  },
  c5b_account: {
    en: 'Account',
    mr: 'खाते',
    hi: 'खाता',
  },
  d6b_sandboxPill: {
    en: 'Sandbox mode',
    mr: 'सँडबॉक्स मोड',
    hi: 'सैंडबॉक्स मोड',
  },
  d6b_oauthUrlLabel: {
    en: 'OAuth2 authorize URL (sandbox)',
    mr: 'OAuth2 अधिकृत URL (सँडबॉक्स)',
    hi: 'OAuth2 अधिकृत URL (सैंडबॉक्स)',
  },
  d6b_scopesLabel: {
    en: 'Scopes',
    mr: 'परवानग्या',
    hi: 'अनुमतियाँ',
  },
  d6b_pkceNoAadhaar: {
    en: 'PKCE secured • No Aadhaar collected',
    mr: 'PKCE सुरक्षित • आधार गोळा केला जात नाही',
    hi: 'PKCE सुरक्षित • आधार एकत्र नहीं किया जाता',
  },
  d6b_statusPendingAdmin: {
    en: 'Status: verified, pending admin review',
    mr: 'स्थिती: सत्यापित, प्रशासक पुनरावलोकन प्रलंबित',
    hi: 'स्थिति: सत्यापित, एडमिन समीक्षा लंबित',
  },
  d6b_zeroAadhaarPill: {
    en: 'Zero Aadhaar storage',
    mr: 'आधार साठवला जात नाही',
    hi: 'आधार संग्रहीत नहीं',
  },
  d6b_fastTrackTitle: {
    en: 'DigiLocker fast-track',
    mr: 'डिजीलॉकर जलद पडताळणी',
    hi: 'डिजीलॉकर फास्ट-ट्रैक',
  },
  d6b_fastTrackDesc: {
    en: 'Fetch your driving licence securely from DigiLocker in under a minute.',
    mr: 'एका मिनिटात डिजीलॉकरमधून तुमचा वाहन परवाना सुरक्षितपणे मिळवा.',
    hi: 'एक मिनट में डिजीलॉकर से अपना ड्राइविंग लाइसेंस सुरक्षित रूप से प्राप्त करें।',
  },
  d6b_benefitInstant: {
    en: 'Instant licence fetch',
    mr: 'त्वरित परवाना प्राप्ती',
    hi: 'तुरंत लाइसेंस प्राप्ति',
  },
  d6b_benefitSecure: {
    en: 'Government-issued documents',
    mr: 'सरकारी कागदपत्रे',
    hi: 'सरकारी दस्तावेज़',
  },
  d6b_benefitFree: {
    en: 'Free for every driver',
    mr: 'प्रत्येक चालकासाठी मोफत',
    hi: 'हर ड्राइवर के लिए मुफ़्त',
  },
  d6b_verifyWithDigiLocker: {
    en: 'Verify with DigiLocker',
    mr: 'डिजीलॉकरने पडताळणी करा',
    hi: 'डिजीलॉकर से सत्यापित करें',
  },
  d6b_manualUploadTitle: {
    en: 'Manual document upload',
    mr: 'कागदपत्रे स्वतः अपलोड करा',
    hi: 'दस्तावेज़ मैन्युअल रूप से अपलोड करें',
  },
  d6b_uploaded: {
    en: 'Uploaded',
    mr: 'अपलोड झाले',
    hi: 'अपलोड हुआ',
  },
  d6b_notUploaded: {
    en: 'Not uploaded',
    mr: 'अपलोड केलेले नाही',
    hi: 'अपलोड नहीं हुआ',
  },
  d6b_cameraBtn: {
    en: 'Camera',
    mr: 'कॅमेरा',
    hi: 'कैमरा',
  },
  d6b_galleryBtn: {
    en: 'Gallery',
    mr: 'गॅलरी',
    hi: 'गैलरी',
  },
  d6b_ratingOutOf: {
    en: 'out of 5',
    mr: '५ पैकी',
    hi: '५ में से',
  },
  d6b_xpValue: {
    en: '{xp} XP',
    mr: '{xp} XP',
    hi: '{xp} XP',
  },
  d6b_scoreOutOf: {
    en: '{score} / 100',
    mr: '{score} / 100',
    hi: '{score} / 100',
  },
  d6b_milestonesTitle: {
    en: 'Milestones',
    mr: 'टप्पे',
    hi: 'उपलब्धियाँ',
  },
  d6b_milestoneFirstTrip: {
    en: 'First trip completed',
    mr: 'पहिली सफर पूर्ण',
    hi: 'पहली यात्रा पूरी',
  },
  d6b_milestoneTenTrips: {
    en: '10 trips completed',
    mr: '१० सफरी पूर्ण',
    hi: '10 यात्राएँ पूरी',
  },
  d6b_milestoneTopRated: {
    en: 'Top-rated driver',
    mr: 'सर्वोच्च रेटिंग असलेला चालक',
    hi: 'टॉप-रेटेड ड्राइवर',
  },
  d6b_milestoneLevelFive: {
    en: 'Reach level 5',
    mr: 'स्तर ५ गाठा',
    hi: 'स्तर 5 तक पहुँचें',
  },
  d6b_unlocked: {
    en: 'Unlocked',
    mr: 'मिळवले',
    hi: 'अनलॉक',
  },
  d6b_locked: {
    en: 'Locked',
    mr: 'बंद',
    hi: 'लॉक',
  },
  d6b_availabilityStatusTitle: {
    en: 'Your availability',
    mr: 'तुमची उपलब्धता',
    hi: 'आपकी उपलब्धता',
  },
  d6b_blockedSlotsCount: {
    en: '{count} scheduled blocks',
    mr: '{count} नियोजित वेळा',
    hi: '{count} निर्धारित समय-खंड',
  },
  d6b_upcomingBlocks: {
    en: 'Upcoming blocks',
    mr: 'आगामी वेळा',
    hi: 'आगामी समय-खंड',
  },
  d6b_filterAll: {
    en: 'All',
    mr: 'सर्व',
    hi: 'सभी',
  },
  d6b_filterBooked: {
    en: 'Booked',
    mr: 'बुक केलेले',
    hi: 'बुक किए गए',
  },
  d6b_filterUnavailable: {
    en: 'Unavailable',
    mr: 'अनुपलब्ध',
    hi: 'अनुपलब्ध',
  },
  d6b_statusOpen: {
    en: 'Open for bookings',
    mr: 'बुकिंगसाठी उपलब्ध',
    hi: 'बुकिंग के लिए उपलब्ध',
  },
  d6b_driverTools: {
    en: 'Driver tools',
    mr: 'चालक साधने',
    hi: 'ड्राइवर टूल्स',
  },
  d6b_personalDetails: {
    en: 'Personal details',
    mr: 'वैयक्तिक तपशील',
    hi: 'व्यक्तिगत विवरण',
  },
  d6b_workArea: {
    en: 'Work area',
    mr: 'कामाचे क्षेत्र',
    hi: 'कार्य क्षेत्र',
  },
  d6b_statusRejected: {
    en: 'Rejected',
    mr: 'नाकारले',
    hi: 'अस्वीकृत',
  },
  d6b_statusNotStarted: {
    en: 'Not started',
    mr: 'सुरू झाले नाही',
    hi: 'शुरू नहीं हुआ',
  },
  a7_systemLive: {
    en: 'Live',
    mr: 'सक्रिय',
    hi: 'सक्रिय',
  },
  a7_filterPhotoReady: {
    en: 'Photo ready',
    mr: 'फोटो तयार',
    hi: 'फ़ोटो तैयार',
  },
  a7_filterPhotoMissing: {
    en: 'Photo missing',
    mr: 'फोटो नाही',
    hi: 'फ़ोटो नहीं',
  },
  a7_userIdLabel: {
    en: 'User ID',
    mr: 'वापरकर्ता आयडी',
    hi: 'यूज़र आईडी',
  },
  a7_statusOpen: {
    en: 'Open',
    mr: 'उघडे',
    hi: 'खुला',
  },
  a7_statusUnderReview: {
    en: 'Under review',
    mr: 'पुनरावलोकनाधीन',
    hi: 'समीक्षा में',
  },
  a7_statusResolved: {
    en: 'Resolved',
    mr: 'निकाली',
    hi: 'हल किया गया',
  },
  a7_statusDismissed: {
    en: 'Dismissed',
    mr: 'फेटाळले',
    hi: 'ख़ारिज',
  },
  a7_severityHigh: {
    en: 'High',
    mr: 'उच्च',
    hi: 'उच्च',
  },
  a7_severityMedium: {
    en: 'Medium',
    mr: 'मध्यम',
    hi: 'मध्यम',
  },
  a7_severityLow: {
    en: 'Low',
    mr: 'कमी',
    hi: 'कम',
  },
  a7_active: {
    en: 'Active',
    mr: 'सक्रिय',
    hi: 'सक्रिय',
  },
  a7_suspended: {
    en: 'Suspended',
    mr: 'निलंबित',
    hi: 'निलंबित',
  },
  estTotalLocal: {
    en: 'Est. total • Local',
    mr: 'अंदाजे एकूण • स्थानिक',
    hi: 'अनुमानित कुल • लोकल',
  },
  estTotalOutstation: {
    en: 'Est. total • Outstation',
    mr: 'अंदाजे एकूण • आउटस्टेशन',
    hi: 'अनुमानित कुल • आउटस्टेशन',
  },
  estTotalDays: {
    en: 'Est. total • {count} days',
    mr: 'अंदाजे एकूण • {count} दिवस',
    hi: 'अनुमानित कुल • {count} दिन',
  },
  loc4_chooseOnMap: {
    en: 'Choose on Map',
    mr: 'नकाशावर निवडा',
    hi: 'मैप पर चुनें',
  },
  loc4_choosePickupOnMap: {
    en: 'Choose Pickup on Map',
    mr: 'पिकअप नकाशावर निवडा',
    hi: 'पिकअप मैप पर चुनें',
  },
  loc4_chooseStopOnMap: {
    en: 'Choose Stop on Map',
    mr: 'थांबा नकाशावर निवडा',
    hi: 'स्टॉप मैप पर चुनें',
  },
  loc4_chooseDestinationOnMap: {
    en: 'Choose Destination on Map',
    mr: 'गंतव्य नकाशावर निवडा',
    hi: 'गंतव्य मैप पर चुनें',
  },
  loc4_moveMapHint: {
    en: 'Move the map to place the pin',
    mr: 'पिन ठेवण्यासाठी नकाशा हलवा',
    hi: 'पिन रखने के लिए मैप खिसकाएँ',
  },
  loc4_confirmLocation: {
    en: 'Confirm Location',
    mr: 'स्थान निश्चित करा',
    hi: 'स्थान की पुष्टि करें',
  },
  loc4_resolvingAddress: {
    en: 'Finding address…',
    mr: 'पत्ता शोधत आहे…',
    hi: 'पता खोजा जा रहा है…',
  },
  loc4_pinnedLocation: {
    en: 'Pinned location',
    mr: 'निवडलेले स्थान',
    hi: 'चुना गया स्थान',
  },
  loc4_pinnedCoords: {
    en: 'Pinned location ({coords})',
    mr: 'निवडलेले स्थान ({coords})',
    hi: 'चुना गया स्थान ({coords})',
  },
  loc4_closeMapA11y: {
    en: 'Close map',
    mr: 'नकाशा बंद करा',
    hi: 'मैप बंद करें',
  },
  loc4_recenterA11y: {
    en: 'Go to my current location',
    mr: 'माझ्या सध्याच्या स्थानावर जा',
    hi: 'मेरे वर्तमान स्थान पर जाएँ',
  },
  safety_trustedContactsTitle: {
    en: 'Trusted Safety Contacts',
    mr: 'विश्वासू सुरक्षा संपर्क',
    hi: 'भरोसेमंद सुरक्षा संपर्क',
  },
  safety_trustedContactsSubtitle: {
    en: 'Add up to {max} people you trust. You can send them your live trip in one tap — they are only contacted when you choose to share.',
    mr: 'तुमच्या विश्वासातील जास्तीत जास्त {max} व्यक्ती जोडा. एका टॅपमध्ये तुम्ही त्यांना तुमची लाइव्ह ट्रिप पाठवू शकता — तुम्ही शेअर केल्यावरच त्यांच्याशी संपर्क होतो.',
    hi: 'अपने भरोसे के अधिकतम {max} लोग जोड़ें। एक टैप में आप उन्हें अपनी लाइव ट्रिप भेज सकते हैं — उनसे संपर्क तभी होता है जब आप शेयर करते हैं।',
  },
  safety_noContacts: {
    en: 'No trusted contacts yet. Add someone who should know where you are during a trip.',
    mr: 'अद्याप कोणतेही विश्वासू संपर्क नाहीत. ट्रिपदरम्यान तुम्ही कुठे आहात हे ज्यांना माहीत असावे अशा व्यक्तीला जोडा.',
    hi: 'अभी कोई भरोसेमंद संपर्क नहीं है। किसी ऐसे व्यक्ति को जोड़ें जिसे यात्रा के दौरान पता होना चाहिए कि आप कहाँ हैं।',
  },
  safety_addContactHeading: {
    en: 'Add a contact',
    mr: 'संपर्क जोडा',
    hi: 'संपर्क जोड़ें',
  },
  safety_nameLabel: {
    en: 'Name',
    mr: 'नाव',
    hi: 'नाम',
  },
  safety_namePlaceholder: {
    en: 'e.g. Priya Sharma',
    mr: 'उदा. प्रिया शर्मा',
    hi: 'जैसे प्रिया शर्मा',
  },
  safety_relationLabel: {
    en: 'Relation',
    mr: 'नाते',
    hi: 'रिश्ता',
  },
  safety_relation_spouse: {
    en: 'Spouse',
    mr: 'जोडीदार',
    hi: 'जीवनसाथी',
  },
  safety_relation_parent: {
    en: 'Parent',
    mr: 'पालक',
    hi: 'माता-पिता',
  },
  safety_relation_sibling: {
    en: 'Sibling',
    mr: 'भावंड',
    hi: 'भाई-बहन',
  },
  safety_relation_friend: {
    en: 'Friend',
    mr: 'मित्र',
    hi: 'दोस्त',
  },
  safety_relation_other: {
    en: 'Other',
    mr: 'इतर',
    hi: 'अन्य',
  },
  safety_phoneLabel: {
    en: 'Mobile number',
    mr: 'मोबाइल नंबर',
    hi: 'मोबाइल नंबर',
  },
  safety_phonePlaceholder: {
    en: '10-digit mobile number',
    mr: '10 अंकी मोबाइल नंबर',
    hi: '10 अंकों का मोबाइल नंबर',
  },
  safety_phoneInvalid: {
    en: 'Enter a valid 10-digit Indian mobile number.',
    mr: 'वैध 10 अंकी भारतीय मोबाइल नंबर टाका.',
    hi: 'मान्य 10 अंकों का भारतीय मोबाइल नंबर दर्ज करें।',
  },
  safety_nameRequired: {
    en: 'Please enter a name.',
    mr: 'कृपया नाव टाका.',
    hi: 'कृपया नाम दर्ज करें।',
  },
  safety_duplicateContact: {
    en: 'This number is already a trusted contact.',
    mr: 'हा नंबर आधीच विश्वासू संपर्क आहे.',
    hi: 'यह नंबर पहले से भरोसेमंद संपर्क है।',
  },
  safety_limitReached: {
    en: 'You have added the maximum of {max} trusted contacts. Remove one to add another.',
    mr: 'तुम्ही जास्तीत जास्त {max} विश्वासू संपर्क जोडले आहेत. नवीन जोडण्यासाठी एक काढा.',
    hi: 'आपने अधिकतम {max} भरोसेमंद संपर्क जोड़ लिए हैं। नया जोड़ने के लिए एक हटाएँ।',
  },
  safety_saveContact: {
    en: 'Save Contact',
    mr: 'संपर्क जतन करा',
    hi: 'संपर्क सहेजें',
  },
  safety_removeContactA11y: {
    en: 'Remove {name}',
    mr: '{name} काढा',
    hi: '{name} हटाएँ',
  },
  safety_savedLocally: {
    en: 'Saved on this device. It will sync to your account when you are back online.',
    mr: 'या डिव्हाइसवर जतन केले. ऑनलाइन आल्यावर तुमच्या खात्याशी सिंक होईल.',
    hi: 'इस डिवाइस पर सहेजा गया। ऑनलाइन होने पर आपके खाते से सिंक हो जाएगा।',
  },
  safety_shareLiveTrip: {
    en: 'Share Live Trip',
    mr: 'लाइव्ह ट्रिप शेअर करा',
    hi: 'लाइव ट्रिप शेयर करें',
  },
  safety_shareSubtitle: {
    en: 'Let someone you trust see your trip details and current location.',
    mr: 'तुमच्या विश्वासातील व्यक्तीला ट्रिपचे तपशील आणि सध्याचे स्थान कळू द्या.',
    hi: 'अपने किसी भरोसेमंद व्यक्ति को ट्रिप की जानकारी और वर्तमान स्थान बताएँ।',
  },
  safety_locating: {
    en: 'Getting your location…',
    mr: 'तुमचे स्थान मिळवत आहे…',
    hi: 'आपका स्थान प्राप्त किया जा रहा है…',
  },
  safety_gpsAttached: {
    en: 'Live GPS pin attached',
    mr: 'लाइव्ह GPS पिन जोडला',
    hi: 'लाइव GPS पिन जोड़ा गया',
  },
  safety_routeAttached: {
    en: 'Route details attached',
    mr: 'मार्गाचे तपशील जोडले',
    hi: 'रूट की जानकारी जोड़ी गई',
  },
  safety_messagePreview: {
    en: 'Message preview',
    mr: 'संदेशाचे पूर्वावलोकन',
    hi: 'संदेश पूर्वावलोकन',
  },
  safety_emptyShareHint: {
    en: 'Add a trusted contact to share your trip with one tap.',
    mr: 'एका टॅपमध्ये ट्रिप शेअर करण्यासाठी विश्वासू संपर्क जोडा.',
    hi: 'एक टैप में ट्रिप शेयर करने के लिए भरोसेमंद संपर्क जोड़ें।',
  },
  safety_addTrustedContact: {
    en: 'Add Trusted Contact',
    mr: 'विश्वासू संपर्क जोडा',
    hi: 'भरोसेमंद संपर्क जोड़ें',
  },
  safety_manageContacts: {
    en: 'Manage trusted contacts',
    mr: 'विश्वासू संपर्क व्यवस्थापित करा',
    hi: 'भरोसेमंद संपर्क प्रबंधित करें',
  },
  safety_whatsapp: {
    en: 'WhatsApp',
    mr: 'WhatsApp',
    hi: 'WhatsApp',
  },
  safety_sms: {
    en: 'SMS',
    mr: 'SMS',
    hi: 'SMS',
  },
  safety_whatsappA11y: {
    en: 'Share trip with {name} on WhatsApp',
    mr: '{name} यांना WhatsApp वर ट्रिप शेअर करा',
    hi: '{name} को WhatsApp पर ट्रिप शेयर करें',
  },
  safety_smsA11y: {
    en: 'Send trip to {name} by SMS',
    mr: '{name} यांना SMS ने ट्रिप पाठवा',
    hi: '{name} को SMS से ट्रिप भेजें',
  },
  safety_shareOtherApp: {
    en: 'Share via Other App',
    mr: 'इतर ॲपद्वारे शेअर करा',
    hi: 'अन्य ऐप से शेयर करें',
  },
  safety_roleDriver: {
    en: 'Driver',
    mr: 'ड्रायव्हर',
    hi: 'ड्राइवर',
  },
  safety_roleCustomer: {
    en: 'Customer',
    mr: 'ग्राहक',
    hi: 'ग्राहक',
  },
  safety_someone: {
    en: 'A Spare Driver user',
    mr: 'एक Spare Driver वापरकर्ता',
    hi: 'एक Spare Driver उपयोगकर्ता',
  },
  safety_msgHeader: {
    en: 'Spare Driver - Live Trip Share',
    mr: 'Spare Driver - लाइव्ह ट्रिप शेअर',
    hi: 'Spare Driver - लाइव ट्रिप शेयर',
  },
  safety_msgSender: {
    en: '{role} {name} is sharing their trip with you.',
    mr: '{role} {name} तुमच्यासोबत त्यांची ट्रिप शेअर करत आहेत.',
    hi: '{role} {name} आपके साथ अपनी ट्रिप शेयर कर रहे हैं।',
  },
  safety_msgCustomerIs: {
    en: 'Customer: {name}',
    mr: 'ग्राहक: {name}',
    hi: 'ग्राहक: {name}',
  },
  safety_msgDriverIs: {
    en: 'Driver: {name}',
    mr: 'ड्रायव्हर: {name}',
    hi: 'ड्राइवर: {name}',
  },
  safety_msgAsDirected: {
    en: 'As directed',
    mr: 'सांगितल्याप्रमाणे',
    hi: 'बताए अनुसार',
  },
  safety_msgRoute: {
    en: 'Route: {pickup} -> {destination}',
    mr: 'मार्ग: {pickup} -> {destination}',
    hi: 'रूट: {pickup} -> {destination}',
  },
  safety_msgWhen: {
    en: 'Date: {when}',
    mr: 'दिनांक: {when}',
    hi: 'दिनांक: {when}',
  },
  safety_msgStatus: {
    en: 'Status: {status}',
    mr: 'स्थिती: {status}',
    hi: 'स्थिति: {status}',
  },
  safety_msgLiveLocation: {
    en: 'Current location: {url}',
    mr: 'सध्याचे स्थान: {url}',
    hi: 'वर्तमान स्थान: {url}',
  },
  safety_msgNoGps: {
    en: 'Live GPS unavailable - route details shared above.',
    mr: 'लाइव्ह GPS उपलब्ध नाही - मार्गाचे तपशील वर दिले आहेत.',
    hi: 'लाइव GPS उपलब्ध नहीं - रूट की जानकारी ऊपर दी गई है।',
  },
  safety_msgFooter: {
    en: 'Shared via Spare Driver for your safety.',
    mr: 'तुमच्या सुरक्षिततेसाठी Spare Driver द्वारे शेअर केले.',
    hi: 'आपकी सुरक्षा के लिए Spare Driver से शेयर किया गया।',
  },
  sos_tile: {
    en: 'SOS',
    mr: 'SOS',
    hi: 'SOS',
  },
  sos_tileA11y: {
    en: 'Open emergency SOS',
    mr: 'आपत्कालीन SOS उघडा',
    hi: 'आपातकालीन SOS खोलें',
  },
  sos_title: {
    en: 'Emergency SOS',
    mr: 'आपत्कालीन SOS',
    hi: 'आपातकालीन SOS',
  },
  sos_subtitle: {
    en: 'Use only in a real emergency',
    mr: 'फक्त खऱ्या आपत्कालीन परिस्थितीत वापरा',
    hi: 'केवल वास्तविक आपात स्थिति में उपयोग करें',
  },
  sos_explain: {
    en: 'Sliding will alert the Spare Driver safety team with your location, then let you call 112 and message your trusted contacts.',
    mr: 'स्लाइड केल्यावर Spare Driver सुरक्षा टीमला तुमच्या स्थानासह सूचना जाईल, त्यानंतर तुम्ही 112 वर कॉल करू शकता आणि विश्वासू संपर्कांना संदेश पाठवू शकता.',
    hi: 'स्लाइड करने पर Spare Driver सुरक्षा टीम को आपकी लोकेशन के साथ अलर्ट जाएगा, फिर आप 112 पर कॉल कर सकते हैं और भरोसेमंद संपर्कों को संदेश भेज सकते हैं।',
  },
  sos_gpsReady: {
    en: 'Live GPS Ready',
    mr: 'लाइव्ह GPS तयार',
    hi: 'लाइव GPS तैयार',
  },
  sos_usingRoute: {
    en: 'Using Trip Route',
    mr: 'ट्रिप मार्ग वापरत आहे',
    hi: 'ट्रिप रूट का उपयोग',
  },
  sos_slideToTrigger: {
    en: 'Slide right to trigger SOS',
    mr: 'SOS सुरू करण्यासाठी उजवीकडे स्लाइड करा',
    hi: 'SOS चालू करने के लिए दाईं ओर स्लाइड करें',
  },
  sos_activated: {
    en: 'SOS activated',
    mr: 'SOS सुरू झाले',
    hi: 'SOS चालू हो गया',
  },
  sos_slideA11yHint: {
    en: 'Double tap and hold, or use the activate action, to trigger SOS',
    mr: 'SOS सुरू करण्यासाठी activate क्रिया वापरा',
    hi: 'SOS चालू करने के लिए activate क्रिया का उपयोग करें',
  },
  sos_call112: {
    en: 'Call 112 (Emergency)',
    mr: '112 वर कॉल करा (आपत्कालीन)',
    hi: '112 पर कॉल करें (आपातकालीन)',
  },
  sos_adminSending: {
    en: 'Alerting Admin...',
    mr: 'अ‍ॅडमिनला सूचना देत आहे...',
    hi: 'एडमिन को अलर्ट भेज रहे हैं...',
  },
  sos_adminSent: {
    en: 'Admin SOS Alert Sent',
    mr: 'अ‍ॅडमिनला SOS सूचना पाठवली',
    hi: 'एडमिन को SOS अलर्ट भेजा गया',
  },
  sos_adminOffline: {
    en: 'Admin alert not sent (offline). Call 112 or alert contacts now.',
    mr: 'अ‍ॅडमिन सूचना पाठवली नाही (ऑफलाइन). आता 112 वर कॉल करा किंवा संपर्कांना कळवा.',
    hi: 'एडमिन अलर्ट नहीं भेजा गया (ऑफलाइन)। अभी 112 पर कॉल करें या संपर्कों को बताएं।',
  },
  sos_alertContacts: {
    en: 'Alert trusted contacts',
    mr: 'विश्वासू संपर्कांना कळवा',
    hi: 'भरोसेमंद संपर्कों को अलर्ट करें',
  },
  sos_shareAlert: {
    en: 'Share SOS alert',
    mr: 'SOS सूचना शेअर करा',
    hi: 'SOS अलर्ट शेयर करें',
  },
  sos_noContactsHint: {
    en: 'No trusted contacts saved. Share the SOS alert with anyone nearby.',
    mr: 'कोणतेही विश्वासू संपर्क जतन नाहीत. जवळच्या कोणालाही SOS सूचना शेअर करा.',
    hi: 'कोई भरोसेमंद संपर्क सहेजा नहीं है। पास के किसी को भी SOS अलर्ट शेयर करें।',
  },
  sos_whatsappA11y: {
    en: 'Send SOS to {name} on WhatsApp',
    mr: '{name} यांना WhatsApp वर SOS पाठवा',
    hi: '{name} को WhatsApp पर SOS भेजें',
  },
  sos_smsA11y: {
    en: 'Send SOS to {name} by SMS',
    mr: '{name} यांना SMS ने SOS पाठवा',
    hi: '{name} को SMS से SOS भेजें',
  },
  sos_adminPill: {
    en: 'SOS EMERGENCY',
    mr: 'SOS आपत्कालीन',
    hi: 'SOS आपातकाल',
  },
  sos_msgHeader: {
    en: 'SPARE DRIVER SOS - EMERGENCY ALERT',
    mr: 'SPARE DRIVER SOS - आपत्कालीन सूचना',
    hi: 'SPARE DRIVER SOS - आपातकालीन अलर्ट',
  },
  sos_msgFrom: {
    en: '{role} {name} needs urgent help.',
    mr: '{role} {name} यांना तातडीची मदत हवी आहे.',
    hi: '{role} {name} को तुरंत मदद चाहिए।',
  },
  sos_msgWith: {
    en: 'With: {name}',
    mr: 'सोबत: {name}',
    hi: 'साथ में: {name}',
  },
  sos_msgWithPhone: {
    en: 'With: {name} ({phone})',
    mr: 'सोबत: {name} ({phone})',
    hi: 'साथ में: {name} ({phone})',
  },
  sos_msgBooking: {
    en: 'Booking ID: {id}',
    mr: 'बुकिंग ID: {id}',
    hi: 'बुकिंग ID: {id}',
  },
  sos_msgRoute: {
    en: 'Route: {pickup} -> {destination}',
    mr: 'मार्ग: {pickup} -> {destination}',
    hi: 'रूट: {pickup} -> {destination}',
  },
  sos_msgLocation: {
    en: 'Live location: {url}',
    mr: 'लाइव्ह स्थान: {url}',
    hi: 'लाइव लोकेशन: {url}',
  },
  sos_msgNoGps: {
    en: 'Live GPS unavailable - use the trip route above.',
    mr: 'लाइव्ह GPS उपलब्ध नाही - वरील ट्रिप मार्ग वापरा.',
    hi: 'लाइव GPS उपलब्ध नहीं - ऊपर दिया ट्रिप रूट देखें।',
  },
  sos_msgTime: {
    en: 'Time: {time}',
    mr: 'वेळ: {time}',
    hi: 'समय: {time}',
  },
  sos_msgCall112: {
    en: 'Please call me now or dial 112 if you cannot reach me.',
    mr: 'कृपया मला आत्ता कॉल करा, संपर्क न झाल्यास 112 डायल करा.',
    hi: 'कृपया मुझे अभी कॉल करें, संपर्क न हो तो 112 डायल करें।',
  },
  handover_otpTitle: {
    en: 'Trip start PIN',
    mr: 'ट्रिप सुरू करण्याचा PIN',
    hi: 'ट्रिप शुरू करने का PIN',
  },
  handover_otpGuidance: {
    en: 'Share this 4-digit PIN with your driver in person after verifying their identity before handing over your keys.',
    mr: 'चालकाची ओळख पडताळल्यानंतर आणि चाव्या देण्यापूर्वी हा 4-अंकी PIN त्यांना प्रत्यक्ष सांगा.',
    hi: 'ड्राइवर की पहचान जाँचने के बाद और चाबियाँ सौंपने से पहले यह 4-अंकीय PIN उन्हें खुद बताएं।',
  },
  handover_otpNeverShare: {
    en: 'Never share this PIN over a call or message.',
    mr: 'हा PIN कधीही कॉल किंवा मेसेजवर शेअर करू नका.',
    hi: 'यह PIN कभी भी कॉल या मैसेज पर साझा न करें।',
  },
  handover_enterTitle: {
    en: 'Enter Customer Start OTP',
    mr: 'ग्राहकाचा स्टार्ट OTP टाका',
    hi: 'ग्राहक का स्टार्ट OTP दर्ज करें',
  },
  handover_enterSubtitle: {
    en: 'Ask the customer for their 4-digit handover PIN before starting the trip',
    mr: 'ट्रिप सुरू करण्यापूर्वी ग्राहकाकडून त्यांचा 4-अंकी हँडओव्हर PIN विचारा',
    hi: 'ट्रिप शुरू करने से पहले ग्राहक से उनका 4-अंकीय हैंडओवर PIN पूछें',
  },
  handover_verifyStart: {
    en: 'Verify & Start Trip',
    mr: 'पडताळा आणि ट्रिप सुरू करा',
    hi: 'सत्यापित करें और ट्रिप शुरू करें',
  },
  handover_wrongPin: {
    en: 'Incorrect PIN. Please check with the customer and try again.',
    mr: 'चुकीचा PIN. कृपया ग्राहकाकडे तपासा आणि पुन्हा प्रयत्न करा.',
    hi: 'गलत PIN. कृपया ग्राहक से पुष्टि करें और फिर से प्रयास करें।',
  },
  handover_pinA11y: {
    en: '4-digit start PIN',
    mr: '4-अंकी स्टार्ट PIN',
    hi: '4-अंकीय स्टार्ट PIN',
  },
  checkIn_lateNightTitle: {
    en: 'Late-night trip check-in',
    mr: 'रात्री उशिराच्या ट्रिपची खात्री',
    hi: 'देर रात की ट्रिप चेक-इन',
  },
  checkIn_lateNightBody: {
    en: 'It is late. Let us know you are safe, or get help right away.',
    mr: 'उशीर झाला आहे. तुम्ही सुरक्षित आहात हे कळवा किंवा लगेच मदत घ्या.',
    hi: 'देर हो चुकी है। बताएं कि आप सुरक्षित हैं, या तुरंत मदद लें।',
  },
  checkIn_overtimeTitle: {
    en: 'Trip running past its expected end',
    mr: 'ट्रिप अपेक्षित वेळेपेक्षा जास्त चालू आहे',
    hi: 'ट्रिप अपेक्षित समय से अधिक चल रही है',
  },
  checkIn_overtimeBody: {
    en: 'This trip is over an hour past its expected end. Is everything okay?',
    mr: 'ही ट्रिप अपेक्षित वेळेपेक्षा एक तासाहून अधिक चालू आहे. सर्व ठीक आहे ना?',
    hi: 'यह ट्रिप अपेक्षित समय से एक घंटे से अधिक चल रही है। क्या सब ठीक है?',
  },
  checkIn_imSafe: {
    en: "I'm Safe / All Good",
    mr: 'मी सुरक्षित आहे / सर्व ठीक',
    hi: 'मैं सुरक्षित हूँ / सब ठीक है',
  },
  checkIn_needHelp: {
    en: 'Need Help',
    mr: 'मदत हवी',
    hi: 'मदद चाहिए',
  },
  checkIn_checkedInAt: {
    en: 'Checked in at {time}',
    mr: '{time} वाजता खात्री केली',
    hi: '{time} बजे चेक-इन किया',
  },
  carHandover_title: {
    en: 'Pre-Trip Car Inspection',
    mr: 'ट्रिपपूर्व गाडी तपासणी',
    hi: 'ट्रिप से पहले गाड़ी की जांच',
  },
  carHandover_subtitle: {
    en: 'Timestamped photos protect both the car owner and the driver.',
    mr: 'वेळ नोंदवलेले फोटो गाडी मालक आणि ड्रायव्हर दोघांचेही संरक्षण करतात.',
    hi: 'समय-अंकित फ़ोटो गाड़ी मालिक और ड्राइवर दोनों की सुरक्षा करती हैं।',
  },
  carHandover_pickTitle: {
    en: 'Add photo',
    mr: 'फोटो जोडा',
    hi: 'फ़ोटो जोड़ें',
  },
  carHandover_slotFront: {
    en: 'Front',
    mr: 'पुढील बाजू',
    hi: 'आगे',
  },
  carHandover_slotBack: {
    en: 'Back',
    mr: 'मागील बाजू',
    hi: 'पीछे',
  },
  carHandover_slotLeft: {
    en: 'Left Side',
    mr: 'डावी बाजू',
    hi: 'बायां हिस्सा',
  },
  carHandover_slotRight: {
    en: 'Right Side',
    mr: 'उजवी बाजू',
    hi: 'दायां हिस्सा',
  },
  carHandover_slotOdometer: {
    en: 'Odometer & Fuel',
    mr: 'ओडोमीटर आणि इंधन',
    hi: 'ओडोमीटर और ईंधन',
  },
  carHandover_addPhotoA11y: {
    en: 'Add or retake {label} photo',
    mr: '{label} फोटो जोडा किंवा पुन्हा घ्या',
    hi: '{label} फ़ोटो जोड़ें या दोबारा लें',
  },
  carHandover_retake: {
    en: 'Retake',
    mr: 'पुन्हा घ्या',
    hi: 'दोबारा लें',
  },
  carHandover_odometerLabel: {
    en: 'Start Odometer (km)',
    mr: 'सुरुवातीचे ओडोमीटर (किमी)',
    hi: 'शुरुआती ओडोमीटर (किमी)',
  },
  carHandover_odometerPlaceholder: {
    en: 'e.g. 45210',
    mr: 'उदा. 45210',
    hi: 'उदा. 45210',
  },
  carHandover_lockSave: {
    en: 'Lock & Save Handover',
    mr: 'हस्तांतरण लॉक करा आणि जतन करा',
    hi: 'हैंडओवर लॉक करें और सेव करें',
  },
  carHandover_lockedAt: {
    en: 'Locked at {time}',
    mr: '{time} वाजता लॉक केले',
    hi: '{time} बजे लॉक किया',
  },
  carHandover_saveFailed: {
    en: 'Could not save handover photos. Please try again.',
    mr: 'हस्तांतरण फोटो जतन करता आले नाहीत. कृपया पुन्हा प्रयत्न करा.',
    hi: 'हैंडओवर फ़ोटो सेव नहीं हो सकीं। कृपया फिर से प्रयास करें।',
  },
  carHandover_rowLabel: {
    en: 'Car Handover Photos',
    mr: 'गाडी हस्तांतरण फोटो',
    hi: 'गाड़ी हैंडओवर फ़ोटो',
  },
  carHandover_photoCount: {
    en: '{count}/5 photos',
    mr: '{count}/5 फोटो',
    hi: '{count}/5 फ़ोटो',
  },
  carHandover_lockedPill: {
    en: 'Locked',
    mr: 'लॉक केले',
    hi: 'लॉक है',
  },
  contactPrivacy_hidden: {
    en: 'Direct phone hidden 24h after trip for privacy',
    mr: 'गोपनीयतेसाठी ट्रिपनंतर 24 तासांनी थेट फोन नंबर लपवला जातो',
    hi: 'गोपनीयता के लिए ट्रिप के 24 घंटे बाद सीधा फ़ोन नंबर छिपा दिया जाता है',
  },
  contactPrivacy_expiresIn: {
    en: 'Direct contact available for {hours}h more',
    mr: 'थेट संपर्क आणखी {hours} तास उपलब्ध',
    hi: 'सीधा संपर्क {hours} घंटे और उपलब्ध',
  },
  completionProof_title: {
    en: 'Trip proof (optional)',
    mr: 'ट्रिपचा पुरावा (ऐच्छिक)',
    hi: 'ट्रिप का प्रमाण (वैकल्पिक)',
  },
  completionProof_receipt: {
    en: 'Toll / Parking Receipt',
    mr: 'टोल / पार्किंग पावती',
    hi: 'टोल / पार्किंग रसीद',
  },
  completionProof_endOdometer: {
    en: 'End Odometer Photo',
    mr: 'शेवटच्या ओडोमीटरचा फोटो',
    hi: 'अंतिम ओडोमीटर फ़ोटो',
  },
  completionProof_remove: {
    en: 'Remove {label} photo',
    mr: '{label} फोटो काढा',
    hi: '{label} फ़ोटो हटाएं',
  },
  completionProof_attached: {
    en: 'Proof attached',
    mr: 'पुरावा जोडला',
    hi: 'प्रमाण संलग्न',
  },
  // Live GPS tracking stream
  safety_msgTrackLive: {
    en: 'Track live in real time: {url}',
    mr: 'रिअल टाइममध्ये लाइव्ह ट्रॅक करा: {url}',
    hi: 'रियल टाइम में लाइव ट्रैक करें: {url}',
  },
  liveTrack_cardTitle: {
    en: 'Live GPS tracking',
    mr: 'लाइव्ह GPS ट्रॅकिंग',
    hi: 'लाइव GPS ट्रैकिंग',
  },
  liveTrack_cardBody: {
    en: 'Share a live moving map link your family can open in any browser — no app needed',
    mr: 'तुमचे कुटुंब कोणत्याही ब्राउझरमध्ये उघडू शकेल अशी लाइव्ह नकाशा लिंक शेअर करा — अ‍ॅपची गरज नाही',
    hi: 'लाइव चलते नक्शे का लिंक शेयर करें जिसे आपका परिवार किसी भी ब्राउज़र में खोल सके — ऐप की ज़रूरत नहीं',
  },
  liveTrack_start: {
    en: 'Start Live Tracking',
    mr: 'लाइव्ह ट्रॅकिंग सुरू करा',
    hi: 'लाइव ट्रैकिंग शुरू करें',
  },
  liveTrack_stop: {
    en: 'Stop Sharing',
    mr: 'शेअरिंग थांबवा',
    hi: 'शेयरिंग बंद करें',
  },
  liveTrack_livePill: {
    en: 'LIVE · Streaming location',
    mr: 'लाइव्ह · स्थान पाठवले जात आहे',
    hi: 'लाइव · लोकेशन भेजी जा रही है',
  },
  liveTrack_lastUpdated: {
    en: 'Last updated {time}',
    mr: 'शेवटचे अपडेट {time}',
    hi: 'अंतिम अपडेट {time}',
  },
  liveTrack_justNow: {
    en: 'just now',
    mr: 'आत्ताच',
    hi: 'अभी-अभी',
  },
  liveTrack_secondsAgo: {
    en: '{count}s ago',
    mr: '{count} सेकंदांपूर्वी',
    hi: '{count} सेकंड पहले',
  },
  liveTrack_minutesAgo: {
    en: '{count} min ago',
    mr: '{count} मिनिटांपूर्वी',
    hi: '{count} मिनट पहले',
  },
  liveTrack_waitingFix: {
    en: 'Waiting for first GPS update…',
    mr: 'पहिल्या GPS अपडेटची प्रतीक्षा…',
    hi: 'पहले GPS अपडेट की प्रतीक्षा…',
  },
  liveTrack_permissionDenied: {
    en: 'Location permission is needed for live tracking.',
    mr: 'लाइव्ह ट्रॅकिंगसाठी स्थान परवानगी आवश्यक आहे.',
    hi: 'लाइव ट्रैकिंग के लिए लोकेशन अनुमति ज़रूरी है।',
  },
  liveTrack_startFailed: {
    en: 'Could not start live tracking. Please try again.',
    mr: 'लाइव्ह ट्रॅकिंग सुरू करता आले नाही. कृपया पुन्हा प्रयत्न करा.',
    hi: 'लाइव ट्रैकिंग शुरू नहीं हो सकी। कृपया फिर से प्रयास करें।',
  },
  liveTrack_bannerTitle: {
    en: 'Live location sharing is ON',
    mr: 'लाइव्ह स्थान शेअरिंग चालू आहे',
    hi: 'लाइव लोकेशन शेयरिंग चालू है',
  },
  liveTrack_bannerSubtitle: {
    en: 'Family can track this trip in real time',
    mr: 'कुटुंब ही ट्रिप रिअल टाइममध्ये ट्रॅक करू शकते',
    hi: 'परिवार इस ट्रिप को रियल टाइम में ट्रैक कर सकता है',
  },
  liveTrack_shareAgainA11y: {
    en: 'Share live tracking link again',
    mr: 'लाइव्ह ट्रॅकिंग लिंक पुन्हा शेअर करा',
    hi: 'लाइव ट्रैकिंग लिंक फिर से शेयर करें',
  },
  reminder_customer_dayBefore_title: {
    en: 'Trip Tomorrow',
    mr: 'उद्या ट्रिप आहे',
    hi: 'कल ट्रिप है',
  },
  reminder_customer_dayBefore_body: {
    en: 'Your trip with {name} starts tomorrow at {time} ({route}).',
    mr: '{name} सोबतची तुमची ट्रिप उद्या {time} वाजता सुरू होईल ({route}).',
    hi: '{name} के साथ आपकी ट्रिप कल {time} बजे शुरू होगी ({route})।',
  },
  reminder_customer_dayOf_title: {
    en: 'Trip Today',
    mr: 'आज ट्रिप आहे',
    hi: 'आज ट्रिप है',
  },
  reminder_customer_dayOf_body: {
    en: 'Reminder: Your trip with {name} starts at {time} ({route}).',
    mr: 'आठवण: {name} सोबतची तुमची ट्रिप {time} वाजता सुरू होईल ({route}).',
    hi: 'याद दिलाना: {name} के साथ आपकी ट्रिप {time} बजे शुरू होगी ({route})।',
  },
  reminder_driver_dayBefore_title: {
    en: 'Upcoming Trip Tomorrow',
    mr: 'उद्याची आगामी ट्रिप',
    hi: 'कल की आगामी ट्रिप',
  },
  reminder_driver_dayBefore_body: {
    en: 'You have a confirmed trip for {name} tomorrow at {time} ({route}).',
    mr: 'उद्या {time} वाजता {name} साठी तुमची निश्चित ट्रिप आहे ({route}).',
    hi: 'कल {time} बजे {name} के लिए आपकी पक्की ट्रिप है ({route})।',
  },
  reminder_driver_dayOf_title: {
    en: 'Trip Starting Today',
    mr: 'आज ट्रिप सुरू होत आहे',
    hi: 'आज ट्रिप शुरू हो रही है',
  },
  reminder_driver_dayOf_body: {
    en: 'Reminder: Pickup for {name} is at {time} ({route}).',
    mr: 'आठवण: {name} यांचे पिकअप {time} वाजता आहे ({route}).',
    hi: 'याद दिलाना: {name} का पिकअप {time} बजे है ({route})।',
  },
  reminder_driverFallback: {
    en: 'your driver',
    mr: 'तुमचा ड्रायव्हर',
    hi: 'आपका ड्राइवर',
  },
  reminder_customerFallback: {
    en: 'your customer',
    mr: 'तुमचा ग्राहक',
    hi: 'आपका ग्राहक',
  },
  reminder_timeFallback: {
    en: 'the scheduled time',
    mr: 'ठरलेल्या वेळी',
    hi: 'निर्धारित समय',
  },
  reminder_routeFallback: {
    en: 'see trip details',
    mr: 'ट्रिप तपशील पहा',
    hi: 'ट्रिप विवरण देखें',
  },
  notifPerm_title: {
    en: 'Trip Alerts & Reminders',
    mr: 'ट्रिप सूचना आणि आठवणी',
    hi: 'ट्रिप अलर्ट और रिमाइंडर',
  },
  notifPerm_enabled: {
    en: 'Enabled',
    mr: 'सुरू आहे',
    hi: 'चालू है',
  },
  notifPerm_enable: {
    en: 'Enable Alerts',
    mr: 'सूचना सुरू करा',
    hi: 'अलर्ट चालू करें',
  },
  offlineBanner_message: {
    en: 'No internet connection — some actions may not load',
    mr: 'इंटरनेट कनेक्शन नाही — काही गोष्टी लोड होऊ शकणार नाहीत',
    hi: 'इंटरनेट कनेक्शन नहीं है — कुछ चीज़ें लोड नहीं हो सकतीं',
  },
  roadDistanceLabel: {
    en: 'Road Distance',
    mr: 'रस्त्याचे अंतर',
    hi: 'सड़क दूरी',
  },
  roadDistanceValue: {
    en: 'Road Distance: {km} km',
    mr: 'रस्त्याचे अंतर: {km} किमी',
    hi: 'सड़क दूरी: {km} किमी',
  },
  calculatingRoadDistance: {
    en: 'Calculating road distance...',
    mr: 'रस्त्याचे अंतर मोजत आहे...',
    hi: 'सड़क दूरी की गणना हो रही है...',
  },
  autoOutstationBanner: {
    en: 'Automatically set to Outstation because the destination is over 30 km away',
    mr: 'गंतव्य ३० किमीपेक्षा जास्त दूर असल्याने आपोआप आउटस्टेशन निवडले आहे',
    hi: 'गंतव्य 30 किमी से अधिक दूर होने के कारण अपने आप आउटस्टेशन चुना गया है',
  },
  selectYourCar: {
    en: 'Select Your Car',
    mr: 'तुमची कार निवडा',
    hi: 'अपनी कार चुनें',
  },
  searchCarModel: {
    en: 'Search car model',
    mr: 'कार मॉडेल शोधा',
    hi: 'कार मॉडल खोजें',
  },
  noCarModelMatch: {
    en: 'No matching car. Choose Other Car to type it in.',
    mr: 'जुळणारी कार नाही. टाइप करण्यासाठी इतर कार निवडा.',
    hi: 'कोई मेल खाती कार नहीं। टाइप करने के लिए अन्य कार चुनें।',
  },
  otherCar: {
    en: 'Other Car',
    mr: 'इतर कार',
    hi: 'अन्य कार',
  },
  enterYourCarModel: {
    en: 'Enter your car model',
    mr: 'तुमच्या कारचे मॉडेल टाका',
    hi: 'अपनी कार का मॉडल दर्ज करें',
  },
  carSizeLabel: {
    en: 'Car size',
    mr: 'कारचा आकार',
    hi: 'कार का आकार',
  },
  carSize_small: {
    en: 'Small Car',
    mr: 'लहान कार',
    hi: 'छोटी कार',
  },
  carSize_sedan: {
    en: 'Sedan',
    mr: 'सेडान',
    hi: 'सेडान',
  },
  carSize_suv: {
    en: 'SUV',
    mr: 'एसयूव्ही',
    hi: 'एसयूवी',
  },
  carSize_7seater: {
    en: '7-Seater',
    mr: '७-सीटर',
    hi: '7-सीटर',
  },
  carSize_luxury: {
    en: 'Luxury',
    mr: 'लक्झरी',
    hi: 'लग्ज़री',
  },
  tierRising: {
    en: 'Rising',
    mr: 'उदयोन्मुख',
    hi: 'उभरते',
  },
  tierTrusted: {
    en: 'Trusted',
    mr: 'विश्वासू',
    hi: 'भरोसेमंद',
  },
  tierPro: {
    en: 'Pro Driver',
    mr: 'प्रो ड्रायव्हर',
    hi: 'प्रो ड्राइवर',
  },
  tierElite: {
    en: 'Elite Partner',
    mr: 'एलिट पार्टनर',
    hi: 'एलीट पार्टनर',
  },
  perkRisingListed: {
    en: 'Listed in customer search',
    mr: 'ग्राहक शोधात सूचीबद्ध',
    hi: 'ग्राहक खोज में सूचीबद्ध',
  },
  perkTrustedBadge: {
    en: 'Trusted badge on your profile',
    mr: 'तुमच्या प्रोफाइलवर विश्वासू बॅज',
    hi: 'आपकी प्रोफ़ाइल पर भरोसेमंद बैज',
  },
  perkProAiEligible: {
    en: 'Eligible for AI Recommended',
    mr: 'AI शिफारसीसाठी पात्र',
    hi: 'AI अनुशंसा के लिए पात्र',
  },
  perkElitePriority: {
    en: 'Priority placement in search',
    mr: 'शोधात प्राधान्य स्थान',
    hi: 'खोज में प्राथमिकता स्थान',
  },
  reputationGoalTrips: {
    en: 'Complete {count} more trips to reach {tier}',
    mr: '{tier} गाठण्यासाठी आणखी {count} ट्रिप पूर्ण करा',
    hi: '{tier} तक पहुँचने के लिए {count} और ट्रिप पूरी करें',
  },
  reputationGoalVerify: {
    en: 'Complete verification to reach {tier}',
    mr: '{tier} गाठण्यासाठी पडताळणी पूर्ण करा',
    hi: '{tier} तक पहुँचने के लिए सत्यापन पूरा करें',
  },
  reputationGoalRating: {
    en: 'Keep earning 5-star reviews to reach {tier}',
    mr: '{tier} गाठण्यासाठी 5-स्टार रिव्ह्यू मिळवत राहा',
    hi: '{tier} तक पहुँचने के लिए 5-स्टार रिव्यू पाते रहें',
  },
  reputationGoalElite: {
    en: 'You are at the top tier. Keep it up',
    mr: 'तुम्ही सर्वोच्च स्तरावर आहात. असेच चालू ठेवा',
    hi: 'आप सर्वोच्च स्तर पर हैं. ऐसे ही बनाए रखें',
  },
  reputationPerformanceTitle: {
    en: 'Reputation & Performance',
    mr: 'प्रतिष्ठा आणि कामगिरी',
    hi: 'प्रतिष्ठा और प्रदर्शन',
  },
  reputationProgressTo: {
    en: 'Progress to {tier}',
    mr: '{tier} कडे प्रगती',
    hi: '{tier} की ओर प्रगति',
  },
  aiReasonNew: {
    en: 'New verified driver',
    mr: 'नवीन पडताळलेला ड्रायव्हर',
    hi: 'नए सत्यापित ड्राइवर',
  },
  aiReasonTopRated: {
    en: 'Top rated across {trips} trips',
    mr: '{trips} ट्रिपमध्ये सर्वोच्च रेटिंग',
    hi: '{trips} ट्रिप में टॉप रेटेड',
  },
  aiReasonTripsRating: {
    en: '{trips} trips · {rating} rating',
    mr: '{trips} ट्रिप · {rating} रेटिंग',
    hi: '{trips} ट्रिप · {rating} रेटिंग',
  },
  aiReasonTrips: {
    en: '{trips} completed trips',
    mr: '{trips} पूर्ण ट्रिप',
    hi: '{trips} पूरी ट्रिप',
  },
  aiRecommended: {
    en: 'AI Recommended',
    mr: 'AI शिफारस',
    hi: 'AI अनुशंसित',
  },
  sortAiRecommended: {
    en: 'AI Recommended',
    mr: 'AI शिफारस',
    hi: 'AI अनुशंसित',
  },
  upiPayoutTitle: {
    en: 'UPI payout',
    mr: 'UPI पेआउट',
    hi: 'UPI भुगतान',
  },
  upiPayoutSection: {
    en: 'PAYOUTS',
    mr: 'पेआउट',
    hi: 'भुगतान',
  },
  upiLockedMessage: {
    en: 'Complete driver verification to add your UPI ID for trip payouts',
    mr: 'ट्रिप पेआउटसाठी UPI ID जोडण्यासाठी ड्रायव्हर पडताळणी पूर्ण करा',
    hi: 'ट्रिप भुगतान के लिए UPI ID जोड़ने हेतु ड्राइवर सत्यापन पूरा करें',
  },
  upiVerifyCta: {
    en: 'Complete verification',
    mr: 'पडताळणी पूर्ण करा',
    hi: 'सत्यापन पूरा करें',
  },
  upiAddCta: {
    en: 'Add UPI ID',
    mr: 'UPI ID जोडा',
    hi: 'UPI ID जोड़ें',
  },
  upiPayoutReady: {
    en: 'Verified · Payout Ready',
    mr: 'पडताळलेले · पेआउटसाठी तयार',
    hi: 'सत्यापित · भुगतान के लिए तैयार',
  },
  upiLabel: {
    en: 'UPI ID for payouts',
    mr: 'पेआउटसाठी UPI ID',
    hi: 'भुगतान के लिए UPI ID',
  },
  upiPlaceholder: {
    en: 'e.g. name@okaxis',
    mr: 'उदा. name@okaxis',
    hi: 'उदा. name@okaxis',
  },
  upiInvalid: {
    en: 'Enter a valid UPI ID, like name@okaxis',
    mr: 'वैध UPI ID टाका, जसे name@okaxis',
    hi: 'मान्य UPI ID डालें, जैसे name@okaxis',
  },
  upiSavedTitle: {
    en: 'UPI ID saved',
    mr: 'UPI ID जतन केला',
    hi: 'UPI ID सहेजा गया',
  },
  upiSavedMessage: {
    en: 'Trip payouts will be sent to this UPI ID',
    mr: 'ट्रिप पेआउट या UPI ID वर पाठवले जातील',
    hi: 'ट्रिप भुगतान इस UPI ID पर भेजे जाएंगे',
  },
  legalTermsTitle: {
    en: 'Terms & Intermediary Disclaimer',
    mr: 'अटी व मध्यस्थ अस्वीकरण',
    hi: 'नियम और मध्यस्थ अस्वीकरण',
  },
  legalTermsSubtitle: {
    en: 'Please read before booking or accepting a trip',
    mr: 'बुकिंग करण्यापूर्वी किंवा ट्रिप स्वीकारण्यापूर्वी कृपया वाचा',
    hi: 'बुकिंग करने या ट्रिप स्वीकार करने से पहले कृपया पढ़ें',
  },
  legalTermsVersionLabel: {
    en: 'Version {version}',
    mr: 'आवृत्ती {version}',
    hi: 'संस्करण {version}',
  },
  legalTermsIntro: {
    en: 'Spare Driver is a technology platform that connects vehicle owners with independent drivers. By using the app you agree to the terms below.',
    mr: 'Spare Driver हे वाहन मालक आणि स्वतंत्र ड्रायव्हर यांना जोडणारे तंत्रज्ञान प्लॅटफॉर्म आहे. ॲप वापरून तुम्ही खालील अटींना संमती देता.',
    hi: 'Spare Driver एक तकनीकी प्लेटफ़ॉर्म है जो वाहन मालिकों को स्वतंत्र ड्राइवरों से जोड़ता है। ऐप का उपयोग करके आप नीचे दिए गए नियमों से सहमत होते हैं।',
  },
  legalTermsFootNote: {
    en: 'Your consent is recorded with the terms version and time for every booking request and acceptance.',
    mr: 'प्रत्येक बुकिंग विनंती आणि स्वीकृतीसाठी तुमची संमती अटींच्या आवृत्ती व वेळेसह नोंदवली जाते.',
    hi: 'हर बुकिंग अनुरोध और स्वीकृति के लिए आपकी सहमति नियमों के संस्करण और समय के साथ दर्ज की जाती है।',
  },
  legalTermsAgreeCta: {
    en: 'I have read and agree',
    mr: 'मी वाचले आणि मला मान्य आहे',
    hi: 'मैंने पढ़ लिया है और सहमत हूं',
  },
  legalClause1Title: {
    en: '1. Neutral intermediary',
    mr: '१. तटस्थ मध्यस्थ',
    hi: '1. तटस्थ मध्यस्थ',
  },
  legalClause1Body: {
    en: 'Spare Driver acts only as a neutral intermediary under Section 79 of the Information Technology Act, 2000. We do not employ drivers, own vehicles or control how a trip is carried out.',
    mr: 'Spare Driver माहिती तंत्रज्ञान कायदा, 2000 च्या कलम 79 अंतर्गत केवळ तटस्थ मध्यस्थ म्हणून काम करते. आम्ही ड्रायव्हरना नोकरीवर ठेवत नाही, वाहनांचे मालक नाही आणि ट्रिप कशी पार पडते यावर नियंत्रण ठेवत नाही.',
    hi: 'Spare Driver सूचना प्रौद्योगिकी अधिनियम, 2000 की धारा 79 के तहत केवल एक तटस्थ मध्यस्थ के रूप में कार्य करता है। हम ड्राइवरों को नियुक्त नहीं करते, वाहनों के मालिक नहीं हैं और ट्रिप कैसे पूरी होती है इस पर नियंत्रण नहीं रखते।',
  },
  legalClause2Title: {
    en: '2. No liability for incidents',
    mr: '२. घटनांसाठी कोणतीही जबाबदारी नाही',
    hi: '2. घटनाओं के लिए कोई दायित्व नहीं',
  },
  legalClause2Body: {
    en: 'Spare Driver is not liable for accidents, injury, death, vehicle damage, theft, loss of belongings, traffic violations or any other loss arising during or from a trip.',
    mr: 'ट्रिप दरम्यान किंवा ट्रिपमुळे होणारे अपघात, दुखापत, मृत्यू, वाहनाचे नुकसान, चोरी, सामानाचे नुकसान, वाहतूक नियमभंग किंवा इतर कोणत्याही नुकसानीसाठी Spare Driver जबाबदार नाही.',
    hi: 'ट्रिप के दौरान या उससे होने वाली दुर्घटना, चोट, मृत्यु, वाहन क्षति, चोरी, सामान की हानि, यातायात उल्लंघन या किसी अन्य नुकसान के लिए Spare Driver उत्तरदायी नहीं है।',
  },
  legalClause3Title: {
    en: '3. Customer responsibilities',
    mr: '३. ग्राहकाच्या जबाबदाऱ्या',
    hi: '3. ग्राहक की जिम्मेदारियां',
  },
  legalClause3Body: {
    en: 'The customer must provide a roadworthy vehicle with a valid RC, insurance and PUC certificate, pay for fuel, tolls and parking, and inspect the vehicle with the driver before and after the trip.',
    mr: 'ग्राहकाने वैध RC, विमा आणि PUC प्रमाणपत्रासह रस्त्यावर चालण्यायोग्य वाहन द्यावे, इंधन, टोल व पार्किंगचा खर्च भरावा आणि ट्रिपपूर्वी व नंतर ड्रायव्हरसोबत वाहनाची तपासणी करावी.',
    hi: 'ग्राहक को वैध RC, बीमा और PUC प्रमाणपत्र के साथ सड़क-योग्य वाहन देना होगा, ईंधन, टोल और पार्किंग का भुगतान करना होगा और ट्रिप से पहले व बाद में ड्राइवर के साथ वाहन की जांच करनी होगी।',
  },
  legalClause4Title: {
    en: '4. Driver responsibilities',
    mr: '४. ड्रायव्हरच्या जबाबदाऱ्या',
    hi: '4. ड्राइवर की जिम्मेदारियां',
  },
  legalClause4Body: {
    en: 'The driver is an independent contractor, not an employee of Spare Driver. The driver must hold a valid driving licence, follow the Motor Vehicles Act, drive sober, and is personally liable for any challans or fines incurred.',
    mr: 'ड्रायव्हर हा स्वतंत्र कंत्राटदार आहे, Spare Driver चा कर्मचारी नाही. ड्रायव्हरकडे वैध वाहन परवाना असावा, त्याने मोटार वाहन कायद्याचे पालन करावे, नशेत गाडी चालवू नये आणि कोणत्याही चलन किंवा दंडासाठी तो वैयक्तिकरित्या जबाबदार आहे.',
    hi: 'ड्राइवर एक स्वतंत्र ठेकेदार है, Spare Driver का कर्मचारी नहीं। ड्राइवर के पास वैध ड्राइविंग लाइसेंस होना चाहिए, उसे मोटर वाहन अधिनियम का पालन करना होगा, नशे में गाड़ी नहीं चलानी होगी और किसी भी चालान या जुर्माने के लिए वह व्यक्तिगत रूप से उत्तरदायी है।',
  },
  legalClause5Title: {
    en: '5. Direct relationship and pricing',
    mr: '५. थेट संबंध आणि दर',
    hi: '5. सीधा संबंध और मूल्य निर्धारण',
  },
  legalClause5Body: {
    en: 'The trip agreement is directly between the customer and the driver. Fares shown in the app are estimates to help both sides agree; any extra charges are settled between them.',
    mr: 'ट्रिपचा करार थेट ग्राहक आणि ड्रायव्हर यांच्यात असतो. ॲपमध्ये दाखवलेले भाडे दोघांना सहमतीसाठी मदत करणारे अंदाज आहेत; कोणतेही अतिरिक्त शुल्क त्यांच्यातच ठरवले जाते.',
    hi: 'ट्रिप का समझौता सीधे ग्राहक और ड्राइवर के बीच होता है। ऐप में दिखाया गया किराया दोनों पक्षों की सहमति में मदद के लिए अनुमान है; कोई भी अतिरिक्त शुल्क आपस में तय होता है।',
  },
  legalClause6Title: {
    en: '6. Safety tools are aids only',
    mr: '६. सुरक्षा साधने केवळ मदतीसाठी',
    hi: '6. सुरक्षा उपकरण केवल सहायता हैं',
  },
  legalClause6Body: {
    en: 'Ratings, verification badges, live location, SOS and trip-sharing features are aids. They do not guarantee the conduct of any user or the outcome of any trip.',
    mr: 'रेटिंग, पडताळणी बॅज, थेट लोकेशन, SOS आणि ट्रिप शेअरिंग ही केवळ मदतीची साधने आहेत. ती कोणत्याही वापरकर्त्याच्या वर्तनाची किंवा ट्रिपच्या परिणामाची हमी देत नाहीत.',
    hi: 'रेटिंग, सत्यापन बैज, लाइव लोकेशन, SOS और ट्रिप-शेयरिंग सुविधाएं केवल सहायता हैं। ये किसी उपयोगकर्ता के आचरण या किसी ट्रिप के परिणाम की गारंटी नहीं देतीं।',
  },
  legalClause7Title: {
    en: '7. Indemnity and jurisdiction',
    mr: '७. नुकसानभरपाई आणि अधिकारक्षेत्र',
    hi: '7. क्षतिपूर्ति और क्षेत्राधिकार',
  },
  legalClause7Body: {
    en: 'You agree to indemnify Spare Driver against any claim arising from your use of the platform or your trip. Any dispute is subject to the exclusive jurisdiction of the courts in Kolhapur, Maharashtra.',
    mr: 'प्लॅटफॉर्मच्या वापरामुळे किंवा तुमच्या ट्रिपमुळे उद्भवणाऱ्या कोणत्याही दाव्यापासून Spare Driver ला नुकसानभरपाई देण्यास तुम्ही सहमत आहात. कोणताही वाद कोल्हापूर, महाराष्ट्र येथील न्यायालयांच्या विशेष अधिकारक्षेत्राच्या अधीन आहे.',
    hi: 'आप प्लेटफ़ॉर्म के उपयोग या अपनी ट्रिप से उत्पन्न किसी भी दावे के विरुद्ध Spare Driver की क्षतिपूर्ति करने के लिए सहमत हैं। कोई भी विवाद कोल्हापुर, महाराष्ट्र के न्यायालयों के विशेष क्षेत्राधिकार के अधीन है।',
  },
  termsConsentTitle: {
    en: 'I Agree to Terms & Intermediary Disclaimer',
    mr: 'मला अटी व मध्यस्थ अस्वीकरण मान्य आहे',
    hi: 'मैं नियमों और मध्यस्थ अस्वीकरण से सहमत हूं',
  },
  termsConsentLabel: {
    en: 'Spare Driver is only an intermediary and is not liable for accidents, damage or losses during the trip.',
    mr: 'Spare Driver केवळ मध्यस्थ आहे आणि ट्रिप दरम्यान झालेल्या अपघात, नुकसान किंवा तोट्यासाठी जबाबदार नाही.',
    hi: 'Spare Driver केवल एक मध्यस्थ है और ट्रिप के दौरान दुर्घटना, क्षति या नुकसान के लिए उत्तरदायी नहीं है।',
  },
  termsConsentReadFull: {
    en: 'Read full terms',
    mr: 'संपूर्ण अटी वाचा',
    hi: 'पूरे नियम पढ़ें',
  },
  termsConsentRequiredTitle: {
    en: 'Please accept the terms',
    mr: 'कृपया अटी स्वीकारा',
    hi: 'कृपया नियम स्वीकार करें',
  },
  termsConsentRequiredBody: {
    en: 'Tick \"I Agree to Terms & Intermediary Disclaimer\" to continue.',
    mr: 'पुढे जाण्यासाठी \"मला अटी व मध्यस्थ अस्वीकरण मान्य आहे\" वर टिक करा.',
    hi: 'आगे बढ़ने के लिए \"मैं नियमों और मध्यस्थ अस्वीकरण से सहमत हूं\" पर टिक करें।',
  },
  profileTermsRowTitle: {
    en: 'Terms & Intermediary Disclaimer',
    mr: 'अटी व मध्यस्थ अस्वीकरण',
    hi: 'नियम और मध्यस्थ अस्वीकरण',
  },
  profileTermsRowSub: {
    en: 'Liability, responsibilities and jurisdiction',
    mr: 'जबाबदारी, कर्तव्ये आणि अधिकारक्षेत्र',
    hi: 'दायित्व, जिम्मेदारियां और क्षेत्राधिकार',
  },
  forgotErrorMissingEmail: {
    en: 'Enter the email you registered with',
    mr: 'तुम्ही नोंदणी केलेला ईमेल टाका',
    hi: 'वह ईमेल डालें जिससे आपने पंजीकरण किया था',
  },
  forgotErrorInvalidEmail: {
    en: 'Enter a valid email address, like name@example.com',
    mr: 'वैध ईमेल पत्ता टाका, जसे name@example.com',
    hi: 'मान्य ईमेल पता डालें, जैसे name@example.com',
  },
  forgotErrorTooManyRequests: {
    en: 'Too many attempts. Please wait a few minutes and try again.',
    mr: 'खूप प्रयत्न झाले. कृपया काही मिनिटे थांबून पुन्हा प्रयत्न करा.',
    hi: 'बहुत अधिक प्रयास। कृपया कुछ मिनट रुककर फिर से प्रयास करें।',
  },
  forgotErrorNetwork: {
    en: 'No internet connection. Check your network and try again.',
    mr: 'इंटरनेट कनेक्शन नाही. नेटवर्क तपासा आणि पुन्हा प्रयत्न करा.',
    hi: 'इंटरनेट कनेक्शन नहीं है। नेटवर्क जांचें और फिर से प्रयास करें।',
  },
  forgotErrorGeneric: {
    en: 'We could not send the reset link right now. Please try again.',
    mr: 'आत्ता रीसेट लिंक पाठवता आली नाही. कृपया पुन्हा प्रयत्न करा.',
    hi: 'अभी रीसेट लिंक नहीं भेजा जा सका। कृपया फिर से प्रयास करें।',
  },
  forgotSuccessBody: {
    en: 'If an account exists for {email}, a password reset link has been sent to it.',
    mr: '{email} साठी खाते असल्यास, त्यावर पासवर्ड रीसेट लिंक पाठवली आहे.',
    hi: 'यदि {email} के लिए खाता मौजूद है, तो उस पर पासवर्ड रीसेट लिंक भेज दिया गया है।',
  },
  forgotSpamReminder: {
    en: 'Not in your inbox? Check the Spam or Promotions folder.',
    mr: 'इनबॉक्समध्ये नाही? Spam किंवा Promotions फोल्डर तपासा.',
    hi: 'इनबॉक्स में नहीं है? Spam या Promotions फ़ोल्डर जांचें।',
  },
  forgotResendIn: {
    en: 'Resend in {seconds}s',
    mr: '{seconds} सेकंदांत पुन्हा पाठवा',
    hi: '{seconds} सेकंड में फिर भेजें',
  },
  forgotResendLink: {
    en: 'Resend link',
    mr: 'लिंक पुन्हा पाठवा',
    hi: 'लिंक फिर भेजें',
  },
  otpNotificationTitle: {
    en: 'Spare Driver Verification Code',
    mr: 'Spare Driver पडताळणी कोड',
    hi: 'Spare Driver सत्यापन कोड',
  },
  otpNotificationBody: {
    en: 'Your 6-digit verification code is {code}. Valid for 5 minutes.',
    mr: 'तुमचा 6-अंकी पडताळणी कोड {code} आहे. 5 मिनिटांसाठी वैध.',
    hi: 'आपका 6-अंकीय सत्यापन कोड {code} है। 5 मिनट के लिए मान्य।',
  },
  otpSectionTitle: {
    en: 'Verify your mobile number',
    mr: 'तुमचा मोबाइल नंबर पडताळा',
    hi: 'अपना मोबाइल नंबर सत्यापित करें',
  },
  otpSectionSub: {
    en: 'We will send a 6-digit code to confirm this number belongs to you.',
    mr: 'हा नंबर तुमचाच आहे याची खात्री करण्यासाठी आम्ही 6-अंकी कोड पाठवू.',
    hi: 'यह नंबर आपका है, इसकी पुष्टि के लिए हम 6-अंकीय कोड भेजेंगे।',
  },
  otpSendCta: {
    en: 'Send OTP',
    mr: 'OTP पाठवा',
    hi: 'OTP भेजें',
  },
  otpResendCta: {
    en: 'Resend OTP',
    mr: 'OTP पुन्हा पाठवा',
    hi: 'OTP फिर भेजें',
  },
  otpResendIn: {
    en: 'Resend in {seconds}s',
    mr: '{seconds} सेकंदांत पुन्हा पाठवा',
    hi: '{seconds} सेकंड में फिर भेजें',
  },
  otpCodeLabel: {
    en: '6-digit code',
    mr: '6-अंकी कोड',
    hi: '6-अंकीय कोड',
  },
  otpCodePlaceholder: {
    en: 'Enter code',
    mr: 'कोड टाका',
    hi: 'कोड डालें',
  },
  otpVerifyCta: {
    en: 'Verify',
    mr: 'पडताळा',
    hi: 'सत्यापित करें',
  },
  otpVerifiedPill: {
    en: 'Mobile number verified',
    mr: 'मोबाइल नंबर पडताळला',
    hi: 'मोबाइल नंबर सत्यापित',
  },
  otpHintNotification: {
    en: 'Code sent. Check your notification bar for the Spare Driver verification code.',
    mr: 'कोड पाठवला. Spare Driver पडताळणी कोडसाठी तुमचा नोटिफिकेशन बार तपासा.',
    hi: 'कोड भेजा गया। Spare Driver सत्यापन कोड के लिए अपना नोटिफ़िकेशन बार देखें।',
  },
  otpFallbackNotice: {
    en: 'Notifications are turned off, so your code is shown here: {code}',
    mr: 'नोटिफिकेशन बंद आहेत, म्हणून तुमचा कोड येथे दाखवला आहे: {code}',
    hi: 'नोटिफ़िकेशन बंद हैं, इसलिए आपका कोड यहां दिखाया गया है: {code}',
  },
  otpErrorInvalidPhone: {
    en: 'Enter a valid 10-digit Indian mobile number',
    mr: 'वैध 10-अंकी भारतीय मोबाइल नंबर टाका',
    hi: 'मान्य 10-अंकीय भारतीय मोबाइल नंबर डालें',
  },
  otpErrorCooldown: {
    en: 'Please wait {seconds}s before requesting a new code',
    mr: 'नवीन कोड मागण्यापूर्वी कृपया {seconds} सेकंद थांबा',
    hi: 'नया कोड मांगने से पहले कृपया {seconds} सेकंड रुकें',
  },
  otpErrorNoSession: {
    en: 'Request a code first',
    mr: 'आधी कोड मागवा',
    hi: 'पहले कोड मंगवाएं',
  },
  otpErrorExpired: {
    en: 'This code has expired. Request a new one.',
    mr: 'हा कोड कालबाह्य झाला आहे. नवीन कोड मागवा.',
    hi: 'यह कोड समाप्त हो गया है। नया कोड मंगवाएं।',
  },
  otpErrorInvalidCode: {
    en: 'Enter the 6-digit code',
    mr: '6-अंकी कोड टाका',
    hi: '6-अंकीय कोड डालें',
  },
  otpErrorWrongCode: {
    en: 'Incorrect code. {attempts} attempts left.',
    mr: 'चुकीचा कोड. {attempts} प्रयत्न शिल्लक.',
    hi: 'गलत कोड। {attempts} प्रयास शेष।',
  },
  otpErrorLocked: {
    en: 'Too many wrong attempts. Request a new code.',
    mr: 'खूप चुकीचे प्रयत्न. नवीन कोड मागवा.',
    hi: 'बहुत अधिक गलत प्रयास। नया कोड मंगवाएं।',
  },
  otpVerifyPhoneFirst: {
    en: 'Verify your mobile number with the OTP before creating your account',
    mr: 'खाते तयार करण्यापूर्वी OTP ने तुमचा मोबाइल नंबर पडताळा',
    hi: 'खाता बनाने से पहले OTP से अपना मोबाइल नंबर सत्यापित करें',
  },
  ratingNewLabel: {
    en: 'New',
    mr: 'नवीन',
    hi: 'नया',
  },
  reputationStandingBuilding: {
    en: 'You are building your reputation. Complete trips on time to move up.',
    mr: 'तुम्ही तुमची प्रतिष्ठा तयार करत आहात. पुढे जाण्यासाठी वेळेवर ट्रिप पूर्ण करा.',
    hi: 'आप अपनी प्रतिष्ठा बना रहे हैं। आगे बढ़ने के लिए समय पर ट्रिप पूरी करें।',
  },
  reputationStandingSolid: {
    en: 'Good standing. Customers can trust your record.',
    mr: 'चांगली स्थिती. ग्राहक तुमच्या रेकॉर्डवर विश्वास ठेवू शकतात.',
    hi: 'अच्छी स्थिति। ग्राहक आपके रिकॉर्ड पर भरोसा कर सकते हैं।',
  },
  repBreakdownTitle: {
    en: 'Score breakdown',
    mr: 'गुणांचे तपशील',
    hi: 'स्कोर का विवरण',
  },
  repBreakdownTrips: {
    en: 'Completed trips',
    mr: 'पूर्ण झालेल्या ट्रिप',
    hi: 'पूरी हुई ट्रिप',
  },
  repBreakdownRating: {
    en: 'Customer rating',
    mr: 'ग्राहक रेटिंग',
    hi: 'ग्राहक रेटिंग',
  },
  repBreakdownRecent: {
    en: 'Activity in last 30 days',
    mr: 'मागील ३० दिवसांतील सक्रियता',
    hi: 'पिछले 30 दिनों की गतिविधि',
  },
  repBreakdownReliability: {
    en: 'Reliability',
    mr: 'विश्वासार्हता',
    hi: 'विश्वसनीयता',
  },
  repBreakdownVerified: {
    en: 'Verified documents',
    mr: 'पडताळलेली कागदपत्रे',
    hi: 'सत्यापित दस्तावेज़',
  },
  repMilestoneElite: {
    en: 'Reach Elite tier',
    mr: 'एलिट स्तर गाठा',
    hi: 'एलीट स्तर तक पहुंचें',
  },
  // V2 Sprint 1 — Admin Minimum Rate Floors & Driver-Editable Rate Card
  adminMinRateFloorsTitle: {
    en: '1. Minimum Rate Floors (₹ / day)',
    mr: '१. किमान दैनिक दर मर्यादा (₹ / दिवस)',
    hi: '1. न्यूनतम दैनिक दर सीमाएँ (₹ / दिन)',
  },
  adminMinRateFloorsSub: {
    en: 'Drivers can set daily rates at or above these minimums, up to ₹{max}/day. Allowed floor range: ₹{min}–₹{max}.',
    mr: 'चालक या किमान दरांपासून ₹{max}/दिवस पर्यंत स्वतःचे दर ठेवू शकतात. अनुमत मर्यादा: ₹{min}–₹{max}.',
    hi: 'ड्राइवर इन न्यूनतम दरों से लेकर ₹{max}/दिन तक अपनी दरें सेट कर सकते हैं। मान्य सीमा: ₹{min}–₹{max}।',
  },
  adminLocalMinField: {
    en: 'Local Min (₹ / day)',
    mr: 'स्थानिक किमान दर (₹ / दिवस)',
    hi: 'स्थानीय न्यूनतम (₹ / दिन)',
  },
  adminMultiDayMinField: {
    en: 'Local 2+ Days Min (₹ / day)',
    mr: 'स्थानिक 2+ दिवस किमान दर (₹ / दिवस)',
    hi: 'लोकल 2+ दिन न्यूनतम (₹ / दिन)',
  },
  adminOutstationMinField: {
    en: 'Outstation Min (₹ / day)',
    mr: 'बाहेरगाव किमान दर (₹ / दिवस)',
    hi: 'आउटस्टेशन न्यूनतम (₹ / दिन)',
  },
  errAdminMinFloorRange: {
    en: 'Each minimum rate floor must be a whole number between ₹{min} and ₹{max}.',
    mr: 'प्रत्येक किमान दर ₹{min} ते ₹{max} मधील पूर्णांक असणे आवश्यक आहे.',
    hi: 'प्रत्येक न्यूनतम दर ₹{min} और ₹{max} के बीच पूर्ण संख्या होनी चाहिए।',
  },
  driverRateCardTitle: {
    en: 'My Daily Rate Card',
    mr: 'माझे दैनिक दरपत्रक',
    hi: 'मेरा दैनिक दर कार्ड',
  },
  driverRateCardSub: {
    en: 'Set your 3 base daily rates. Existing bookings keep their locked rate snapshot.',
    mr: 'तुमचे ३ मुख्य दैनिक दर सेट करा. आधीच्या बुकिंगचे दर बदलणार नाहीत.',
    hi: 'अपनी 3 मुख्य दैनिक दरें सेट करें। मौजूदा बुकिंग की दरें लॉक रहेंगी।',
  },
  driverRateLocalLabel: {
    en: 'Local (8-hr duty)',
    mr: 'स्थानिक (८ तास ड्यूटी)',
    hi: 'स्थानीय (8 घंटे ड्यूटी)',
  },
  driverRateMultiDayLabel: {
    en: 'Local, 2+ days (per day)',
    mr: 'स्थानिक, 2+ दिवस (प्रति दिवस)',
    hi: 'लोकल, 2+ दिन (प्रति दिन)',
  },
  driverRateOutstationLabel: {
    en: 'Outstation (per day)',
    mr: 'बाहेरगाव (प्रति दिवस)',
    hi: 'आउटस्टेशन (प्रति दिन)',
  },
  driverRateBoundsHelper: {
    en: 'Min ₹{min} · Max ₹{max}',
    mr: 'किमान ₹{min} · कमाल ₹{max}',
    hi: 'न्यूनतम ₹{min} · अधिकतम ₹{max}',
  },
  driverRateFloorLiftedNotice: {
    en: 'Platform minimum floors were updated. One or more of your rates were automatically adjusted to the new minimum.',
    mr: 'प्लॅटफॉर्मचे किमान दर वाढवले गेले आहेत. तुमचे एक किंवा अधिक दर नवीन किमान दरावर समायोजित केले गेले आहेत.',
    hi: 'प्लेटफ़ॉर्म की न्यूनतम दरें अपडेट हुई हैं। आपकी एक या अधिक दरें नई न्यूनतम सीमा पर समायोजित की गई हैं।',
  },
  driverRateFixedSectionLabel: {
    en: 'Standardized platform charges (fixed)',
    mr: 'मानक प्लॅटफॉर्म शुल्क (स्थिर)',
    hi: 'मानक प्लेटफ़ॉर्म शुल्क (स्थिर)',
  },
  driverRateFixedOvertime: {
    en: 'Overtime: ₹{rate}/hr',
    mr: 'ओव्हरटाइम: ₹{rate}/तास',
    hi: 'ओवरटाइम: ₹{rate}/घंटा',
  },
  driverRateFixedFood: {
    en: 'Food: ₹{rate}/day or ₹0 if provided',
    mr: 'भोजन: ₹{rate}/दिवस किंवा दिले असल्यास ₹0',
    hi: 'भोजन: ₹{rate}/दिन या देने पर ₹0',
  },
  driverRateFixedNight: {
    en: 'Night: ₹{rate}',
    mr: 'रात्र भत्ता: ₹{rate}',
    hi: 'रात्रि शुल्क: ₹{rate}',
  },
  driverRateErrInvalid: {
    en: 'Enter a valid whole number.',
    mr: 'वैध पूर्णांक प्रविष्ट करा.',
    hi: 'मान्य पूर्ण संख्या दर्ज करें।',
  },
  driverRateErrBelowMin: {
    en: 'Must be at least ₹{min}.',
    mr: 'किमान ₹{min} असणे आवश्यक आहे.',
    hi: 'कम से कम ₹{min} होना चाहिए।',
  },
  driverRateErrAboveMax: {
    en: 'Cannot exceed ₹{max}/day.',
    mr: '₹{max}/दिवस पेक्षा जास्त असू शकत नाही.',
    hi: '₹{max}/दिन से अधिक नहीं हो सकता।',
  },
  driverRateFixErrors: {
    en: 'Please fix the highlighted rate errors before saving.',
    mr: 'जतन करण्यापूर्वी कृपया दर्शवलेल्या दर त्रुटी सुधारा.',
    hi: 'सहेजने से पहले कृपया दिखाई गई दर त्रुटियों को सुधारें।',
  },
  driverRateSavedMsg: {
    en: 'Your daily rate card has been updated. New bookings will use these rates.',
    mr: 'तुमचे दैनिक दरपत्रक अद्यतनित झाले आहे. नवीन बुकिंगसाठी हे दर लागू होतील.',
    hi: 'आपका दैनिक दर कार्ड अपडेट हो गया है। नई बुकिंग में ये दरें लागू होंगी।',
  },
  driverRateSaveFailed: {
    en: 'Could not save your rate card. Please try again.',
    mr: 'दरपत्रक जतन करता आले नाही. कृपया पुन्हा प्रयत्न करा.',
    hi: 'दर कार्ड सहेजा नहीं जा सका। कृपया पुनः प्रयास करें।',
  },
  driverRateSaveBtn: {
    en: 'Save My Rate Card',
    mr: 'माझे दरपत्रक जतन करा',
    hi: 'मेरा दर कार्ड सहेजें',
  },
  // V2 Sprint 2 — Strict IST Trip Start/End Date Gates & Mutual Trip Extension
  gateStartLockedTitle: {
    en: 'Start Date Not Active',
    mr: 'प्रवासाची तारीख अद्याप सुरू झाली नाही',
    hi: 'यात्रा की तारीख अभी सक्रिय नहीं है',
  },
  gateStartOnlyOnDate: {
    en: 'Trip can only start on {date} (IST).',
    mr: 'प्रवास फक्त {date} रोजी सुरू करता येईल (IST).',
    hi: 'यात्रा केवल {date} को शुरू हो सकती है (IST)।',
  },
  gateEndLockedTitle: {
    en: 'End Date Not Reached',
    mr: 'समाप्तीची तारीख अद्याप आली नाही',
    hi: 'समाप्ति की तारीख अभी नहीं आई है',
  },
  gateEndMultiDayOnOrAfter: {
    en: 'Multi-day trip can only end on or after {date} (IST).',
    mr: 'बहु-दिवसीय प्रवास फक्त {date} रोजी किंवा त्यानंतर संपवता येईल (IST).',
    hi: 'बहु-दिवसीय यात्रा केवल {date} को या उसके बाद समाप्त हो सकती है (IST)।',
  },
  gateEndNotBeforeStart: {
    en: 'Trip cannot end before its start date ({date}).',
    mr: 'प्रवास सुरू होण्याच्या तारखेपूर्वी ({date}) संपवता येणार नाही.',
    hi: 'यात्रा अपनी शुरुआत की तारीख ({date}) से पहले समाप्त नहीं हो सकती।',
  },
  extModalTitle: {
    en: 'Extend Trip',
    mr: 'प्रवास वाढवा',
    hi: 'यात्रा बढ़ाएँ',
  },
  extModalSubtitle: {
    en: 'Current end date: {date}. Choose a later end date; your driver must approve it.',
    mr: 'सध्याची समाप्ती तारीख: {date}. पुढील तारीख निवडा; चालकाची मंजुरी आवश्यक आहे.',
    hi: 'वर्तमान समाप्ति तिथि: {date}। बाद की तारीख चुनें; ड्राइवर की मंजूरी आवश्यक है।',
  },
  extSelectNewEndDate: {
    en: 'New End Date',
    mr: 'नवीन समाप्ती तारीख',
    hi: 'नई समाप्ति तिथि',
  },
  extQuickAddDays: {
    en: '+{count}d',
    mr: '+{count} दि.',
    hi: '+{count} दिन',
  },
  extPickDate: {
    en: 'Pick Date',
    mr: 'तारीख निवडा',
    hi: 'तारीख चुनें',
  },
  extOptionalBonusLabel: {
    en: 'Optional Extra Amount Increase (₹)',
    mr: 'ऐच्छिक अतिरिक्त रक्कम वाढ (₹)',
    hi: 'वैकल्पिक अतिरिक्त राशि वृद्धि (₹)',
  },
  extOptionalBonusHelper: {
    en: 'Optional agreed increase on top of your locked daily rate.',
    mr: 'लॉक केलेल्या दैनिक दराव्यतिरिक्त ऐच्छिक वाढ.',
    hi: 'लॉक की गई दैनिक दर के ऊपर वैकल्पिक वृद्धि।',
  },
  extNoteLabel: {
    en: 'Note for Driver (Optional)',
    mr: 'चालकासाठी नोंद (ऐच्छिक)',
    hi: 'ड्राइवर के लिए नोट (वैकल्पिक)',
  },
  extNotePlaceholder: {
    en: 'e.g. Adding one more day for sightseeing',
    mr: 'उदा. फिरण्यासाठी एक दिवस वाढवत आहोत',
    hi: 'उदा. घूमने के लिए एक और दिन जोड़ रहे हैं',
  },
  extBreakdownTitle: {
    en: 'Extension Fare Breakdown',
    mr: 'वाढीव भाडे तपशील',
    hi: 'विस्तार किराया विवरण',
  },
  extExtraDaysLabel: {
    en: '{count} extra day(s) × {rate}',
    mr: '{count} अतिरिक्त दिवस × {rate}',
    hi: '{count} अतिरिक्त दिन × {rate}',
  },
  extFoodAddedLabel: {
    en: 'Food allowance ({count} × {rate})',
    mr: 'भोजन भत्ता ({count} × {rate})',
    hi: 'भोजन भत्ता ({count} × {rate})',
  },
  extBonusAddedLabel: {
    en: 'Extra amount increase',
    mr: 'अतिरिक्त रक्कम वाढ',
    hi: 'अतिरिक्त राशि वृद्धि',
  },
  extCurrentTotalLabel: {
    en: 'Current Total',
    mr: 'सध्याचे एकूण',
    hi: 'वर्तमान कुल',
  },
  extNewTotalLabel: {
    en: 'Updated Total',
    mr: 'नवीन एकूण',
    hi: 'अपडेटेड कुल',
  },
  extDepositPaidLabel: {
    en: 'Deposit paid ({advance} adv. + {fee} fee)',
    mr: 'भरलेली ठेव ({advance} अग्रीम + {fee} शुल्क)',
    hi: 'जमा राशि ({advance} अग्रिम + {fee} शुल्क)',
  },
  extNewBalanceLabel: {
    en: 'Updated Balance to Driver',
    mr: 'चालकाला देय नवीन उर्वरित रक्कम',
    hi: 'ड्राइवर को देय अपडेटेड शेष राशि',
  },
  extSendRequestBtn: {
    en: 'Send Extension Request',
    mr: 'वाढीची विनंती पाठवा',
    hi: 'विस्तार अनुरोध भेजें',
  },
  extRequestSentSuccess: {
    en: 'Extension request sent! Your trip updates once the driver approves.',
    mr: 'वाढीची विनंती पाठवली! चालकाने मंजूर करताच प्रवास अद्यतनित होईल.',
    hi: 'विस्तार अनुरोध भेजा गया! ड्राइवर की मंजूरी पर यात्रा अपडेट होगी।',
  },
  extCardTitle: {
    en: 'Need More Time?',
    mr: 'अधिक वेळ हवा आहे का?',
    hi: 'क्या और समय चाहिए?',
  },
  extCardSub: {
    en: 'Currently ends on {date}. Request an extension with driver approval.',
    mr: 'सध्याची समाप्ती तारीख {date}. चालकाच्या मंजुरीने प्रवास वाढवा.',
    hi: 'वर्तमान समाप्ति तिथि {date}। ड्राइवर की मंजूरी से यात्रा बढ़ाएँ।',
  },
  extOpenBtn: {
    en: 'Extend Trip',
    mr: 'प्रवास वाढवा',
    hi: 'यात्रा बढ़ाएँ',
  },
  extPendingCustomerTitle: {
    en: 'Extension Pending Driver Approval',
    mr: 'वाढीची विनंती चालक मंजुरीसाठी प्रलंबित',
    hi: 'विस्तार ड्राइवर की मंजूरी के लिए लंबित',
  },
  extPendingCustomerDesc: {
    en: 'Requested until {date} (+{days} day(s), +{amount}). Dates update after approval.',
    mr: '{date} पर्यंत विनंती (+{days} दिवस, +{amount}). मंजुरीनंतर तारखा बदलतील.',
    hi: '{date} तक अनुरोध (+{days} दिन, +{amount})। मंजूरी के बाद तारीखें अपडेट होंगी।',
  },
  extWithdrawTitle: {
    en: 'Withdraw Extension Request',
    mr: 'वाढीची विनंती मागे घ्या',
    hi: 'विस्तार अनुरोध वापस लें',
  },
  extWithdrawConfirm: {
    en: 'Cancel this pending trip extension request?',
    mr: 'ही प्रलंबित प्रवास वाढ विनंती रद्द करायची का?',
    hi: 'क्या यह लंबित विस्तार अनुरोध रद्द करें?',
  },
  extWithdrawBtn: {
    en: 'Withdraw Request',
    mr: 'विनंती मागे घ्या',
    hi: 'अनुरोध वापस लें',
  },
  extDriverCardTitle: {
    en: 'Trip Extension Request',
    mr: 'प्रवास वाढ विनंती',
    hi: 'यात्रा विस्तार अनुरोध',
  },
  extDriverDateChange: {
    en: 'End date: {from} → {to} (+{days} day(s))',
    mr: 'समाप्ती तारीख: {from} → {to} (+{days} दिवस)',
    hi: 'समाप्ति तिथि: {from} → {to} (+{days} दिन)',
  },
  extDriverAmountLine: {
    en: 'Extra: +{extra}  ·  New Total: {total}',
    mr: 'अतिरिक्त: +{extra}  ·  नवीन एकूण: {total}',
    hi: 'अतिरिक्त: +{extra}  ·  नया कुल: {total}',
  },
  extDriverConflictTitle: {
    en: 'Schedule Conflict',
    mr: 'वेळापत्रक अडचण',
    hi: 'शेड्यूल टकराव',
  },
  extDriverConflictErr: {
    en: 'You already have another booking on those dates.',
    mr: 'त्या तारखांना तुमचे आधीच दुसरे बुकिंग आहे.',
    hi: 'उन तारीखों पर आपकी पहले से कोई अन्य बुकिंग है।',
  },
  extApproveBtn: {
    en: 'Approve Extension',
    mr: 'वाढ मंजूर करा',
    hi: 'विस्तार मंजूर करें',
  },
  extDeclineBtn: {
    en: 'Decline',
    mr: 'नकारा',
    hi: 'अस्वीकार',
  },
  extApprovedSuccess: {
    en: 'Extension approved! Trip dates, fare, and calendar block are updated.',
    mr: 'वाढ मंजूर झाली! तारखा, भाडे आणि कॅलेंडर अद्यतनित झाले.',
    hi: 'विस्तार मंजूर! तारीखें, किराया और कैलेंडर ब्लॉक अपडेट हो गए।',
  },
  extDeclinedSuccess: {
    en: 'Extension request declined. Original trip dates remain unchanged.',
    mr: 'वाढीची विनंती नाकारली. मूळ तारखा कायम राहतील.',
    hi: 'विस्तार अनुरोध अस्वीकार किया गया। मूल तारीखें अपरिवर्तित रहेंगी।',
  },
  extHistoryTitle: {
    en: 'Extension History',
    mr: 'वाढ इतिहास',
    hi: 'विस्तार इतिहास',
  },
  extHistoryRow: {
    en: '{from} → {to} (+{days}d)',
    mr: '{from} → {to} (+{days} दि.)',
    hi: '{from} → {to} (+{days} दिन)',
  },
  extErrBonusMax: {
    en: 'Extra amount increase cannot exceed {max}.',
    mr: 'अतिरिक्त रक्कम वाढ {max} पेक्षा जास्त असू शकत नाही.',
    hi: 'अतिरिक्त राशि वृद्धि {max} से अधिक नहीं हो सकती।',
  },
  extErrBonusInvalid: {
    en: 'Enter a valid whole number for extra increase.',
    mr: 'अतिरिक्त वाढीसाठी वैध पूर्णांक प्रविष्ट करा.',
    hi: 'अतिरिक्त वृद्धि के लिए मान्य पूर्ण संख्या दर्ज करें।',
  },
  extErrDateNotLater: {
    en: 'New end date must be after the current end date.',
    mr: 'नवीन समाप्ती तारीख सध्याच्या तारखेनंतरची असावी.',
    hi: 'नई समाप्ति तिथि वर्तमान तिथि के बाद होनी चाहिए।',
  },
  extErrTooManyDays: {
    en: 'Extensions cannot add more than 30 days at once.',
    mr: 'एका वेळी ३० दिवसांपेक्षा जास्त वाढ करता येत नाही.',
    hi: 'एक बार में 30 दिनों से अधिक का विस्तार नहीं किया जा सकता।',
  },
  extErrGeneric: {
    en: 'Could not update trip extension. Please try again.',
    mr: 'प्रवास वाढ अद्यतनित करता आली नाही. कृपया पुन्हा प्रयत्न करा.',
    hi: 'यात्रा विस्तार अपडेट नहीं हो सका। कृपया पुनः प्रयास करें।',
  },
  notif_ext_requested_title: {
    en: 'Trip Extension Requested',
    mr: 'प्रवास वाढीची विनंती',
    hi: 'यात्रा विस्तार का अनुरोध',
  },
  notif_ext_requested_body: {
    en: 'Customer requested to extend your trip to {date}.',
    mr: 'ग्राहकाने प्रवास {date} पर्यंत वाढवण्याची विनंती केली आहे.',
    hi: 'ग्राहक ने आपकी यात्रा {date} तक बढ़ाने का अनुरोध किया है।',
  },
  notif_ext_approved_title: {
    en: 'Trip Extension Approved',
    mr: 'प्रवास वाढ मंजूर झाली',
    hi: 'यात्रा विस्तार मंजूर',
  },
  notif_ext_approved_body: {
    en: 'Your trip is now extended through {date}.',
    mr: 'तुमचा प्रवास आता {date} पर्यंत वाढला आहे.',
    hi: 'आपकी यात्रा अब {date} तक बढ़ा दी गई है।',
  },
  notif_ext_declined_title: {
    en: 'Trip Extension Declined',
    mr: 'प्रवास वाढ नाकारली',
    hi: 'यात्रा विस्तार अस्वीकार',
  },
  notif_ext_declined_body: {
    en: 'Driver declined your extension request to {date}.',
    mr: 'चालकाने {date} पर्यंतची वाढ विनंती नाकारली आहे.',
    hi: 'ड्राइवर ने {date} तक का विस्तार अनुरोध अस्वीकार कर दिया है।',
  },
  extBreakdownRow: {
    en: 'Approved trip extension',
    mr: 'मंजूर प्रवास वाढ',
    hi: 'स्वीकृत यात्रा विस्तार',
  },
  extBreakdownRowDays: {
    en: 'Approved extension (+{count} day(s))',
    mr: 'मंजूर प्रवास वाढ (+{count} दिवस)',
    hi: 'स्वीकृत यात्रा विस्तार (+{count} दिन)',
  },
  extCancelsCompletionTitle: {
    en: 'Pending Completion Will Be Cancelled',
    mr: 'प्रलंबित समाप्ती विनंती रद्द होईल',
    hi: 'लंबित समाप्ति अनुरोध रद्द होगा',
  },
  extCancelsCompletionBanner: {
    en: 'Approving this extension will cancel the pending trip-completion request and keep the trip active until {date}.',
    mr: 'ही वाढ मंजूर केल्यास प्रलंबित प्रवास-समाप्ती विनंती रद्द होईल आणि प्रवास {date} पर्यंत सुरू राहील.',
    hi: 'यह विस्तार मंजूर करने से लंबित यात्रा-समाप्ति अनुरोध रद्द हो जाएगा और यात्रा {date} तक सक्रिय रहेगी।',
  },
  extBlockRequestCompletionDriver: {
    en: 'Approve or decline the pending trip extension request before ending this trip.',
    mr: 'प्रवास संपवण्यापूर्वी प्रलंबित प्रवास वाढ विनंती मंजूर किंवा नाकारा.',
    hi: 'इस यात्रा को समाप्त करने से पहले लंबित विस्तार अनुरोध को मंजूर या अस्वीकार करें।',
  },
  haltCardTitle: {
    en: 'Outstation & Halt Agreement',
    mr: 'बाहेरगाव आणि मुक्काम करार',
    hi: 'आउटस्टेशन और ठहराव समझौता',
  },
  haltCardSubtitleEdit: {
    en: 'Confirm upfront before requesting; locked once driver accepts.',
    mr: 'विनंती करण्यापूर्वी आगाऊ निश्चित करा; चालकाने स्वीकारल्यावर लॉक होईल.',
    hi: 'अनुरोध से पहले स्पष्ट तय करें; चालक की स्वीकृति के बाद लॉक होगा।',
  },
  haltCardSubtitleReadonly: {
    en: 'Agreed upfront trip terms for meals, stay, and return.',
    mr: 'जेवण, मुक्काम आणि परतीच्या प्रवासाच्या पूर्व-निश्चित अटी.',
    hi: 'भोजन, ठहराव और वापसी की पूर्व-निर्धारित शर्तें।',
  },
  haltLockedBadge: {
    en: 'Locked',
    mr: 'लॉक केले',
    hi: 'लॉक किया गया',
  },
  haltUpfrontBadge: {
    en: 'Upfront Terms',
    mr: 'पूर्व-निश्चित अटी',
    hi: 'पूर्व शर्तें',
  },
  haltMealsLabel: {
    en: 'Driver Meals',
    mr: 'चालकाचे जेवण',
    hi: 'चालक का भोजन',
  },
  haltMealsCustomer: {
    en: 'Customer provides (₹0)',
    mr: 'ग्राहक देणार (₹0)',
    hi: 'ग्राहक देगा (₹0)',
  },
  haltMealsAllowance: {
    en: '{rate}/day allowance',
    mr: '{rate}/दिवस भत्ता',
    hi: '{rate}/दिन भत्ता',
  },
  haltStayLabel: {
    en: 'Overnight Stay',
    mr: 'रात्रीचा मुक्काम',
    hi: 'रात का ठहराव',
  },
  haltStayCustomer: {
    en: 'Customer arranges',
    mr: 'ग्राहक व्यवस्था करेल',
    hi: 'ग्राहक व्यवस्था करेगा',
  },
  haltStayDriver: {
    en: 'Driver arranges',
    mr: 'चालक व्यवस्था करेल',
    hi: 'चालक व्यवस्था करेगा',
  },
  haltStayNotePlaceholder: {
    en: 'Optional halt note (e.g. lodge/rest room details)',
    mr: 'पर्यायी मुक्काम टीप (उदा. राहण्याची व्यवस्था)',
    hi: 'वैकल्पिक ठहराव नोट (जैसे लॉज/आराम कक्ष)',
  },
  haltReturnLabel: {
    en: 'Return Type',
    mr: 'परतीचा प्रकार',
    hi: 'वापसी प्रकार',
  },
  haltReturnRound: {
    en: 'Round-Trip',
    mr: 'जाण्या-येण्याचा (राउंड-ट्रिप)',
    hi: 'राउंड-ट्रिप (आना-जाना)',
  },
  haltReturnOneWay: {
    en: 'One-Way Drop',
    mr: 'एकतर्फी ड्रॉप',
    hi: 'वन-वे ड्रॉप',
  },
  haltReturnNotePlaceholder: {
    en: 'Required: return travel note (e.g. bus/train fare ₹400 settled separately)',
    mr: 'आवश्यक: परतीच्या प्रवासाची टीप (उदा. बस/रेल्वे भाडे ₹400 वेगळे)',
    hi: 'आवश्यक: वापसी यात्रा नोट (जैसे बस/ट्रेन किराया ₹400 अलग से)',
  },
  haltErrOvernightRequired: {
    en: 'Please select who arranges the driver overnight stay.',
    mr: 'कृपया चालकाच्या रात्रीच्या मुक्कामाची व्यवस्था कोण करेल ते निवडा.',
    hi: 'कृपया चुनें कि चालक के रात के ठहराव की व्यवस्था कौन करेगा।',
  },
  haltErrReturnNoteRequired: {
    en: 'Please enter a short return travel note for a One-Way Drop trip.',
    mr: 'कृपया एकतर्फी ड्रॉप प्रवासासाठी परतीच्या प्रवासाची थोडक्यात टीप लिहा.',
    hi: 'कृपया वन-वे ड्रॉप यात्रा के लिए वापसी यात्रा का संक्षिप्त नोट दर्ज करें।',
  },
  meterTitleLive: {
    en: 'Live Shared Trip Meter',
    mr: 'लाइव्ह सामायिक प्रवास मीटर',
    hi: 'लाइव साझा यात्रा मीटर',
  },
  meterTitleFinal: {
    en: 'Final Settlement Receipt',
    mr: 'अंतिम सेटलमेंट पावती',
    hi: 'अंतिम निपटान रसीद',
  },
  meterStartedAt: {
    en: 'Started: {time}',
    mr: 'सुरू वेळ: {time}',
    hi: 'शुरू समय: {time}',
  },
  meterStartTimePending: {
    en: 'Start timestamp syncing…',
    mr: 'सुरू वेळ सिंक होत आहे…',
    hi: 'प्रारंभ समय सिंक हो रहा है…',
  },
  meterBadgeLive: {
    en: 'LIVE',
    mr: 'लाइव्ह',
    hi: 'लाइव',
  },
  meterBadgeLocked: {
    en: 'LOCKED',
    mr: 'लॉक',
    hi: 'लॉक',
  },
  meterElapsedDutyLabel: {
    en: 'Elapsed Duty Time',
    mr: 'झालेला ड्युटी वेळ',
    hi: 'बीता ड्यूटी समय',
  },
  meterDutyLimitLabel: {
    en: 'Included Limit (+ grace)',
    mr: 'समाविष्ट मर्यादा (+ सवलत)',
    hi: 'शामिल सीमा (+ ग्रेस)',
  },
  meterBaseTripLabel: {
    en: 'Agreed Base Driver Fare',
    mr: 'ठरलेले मूळ चालक भाडे',
    hi: 'निर्धारित मूल चालक किराया',
  },
  meterBaseAndExtLabel: {
    en: 'Base Fare + Extensions (+{days}d)',
    mr: 'मूळ भाडे + वाढीव दिवस (+{days} दि.)',
    hi: 'मूल किराया + विस्तार (+{days} दिन)',
  },
  meterFoodProvidedLabel: {
    en: 'Driver Meals (Provided by customer)',
    mr: 'चालकाचे जेवण (ग्राहक देणार)',
    hi: 'चालक का भोजन (ग्राहक द्वारा)',
  },
  meterFoodAllowanceLabel: {
    en: 'Food Allowance ({days} day(s))',
    mr: 'जेवण भत्ता ({days} दिवस)',
    hi: 'भोजन भत्ता ({days} दिन)',
  },
  meterOvertimeGraceLabel: {
    en: 'Overtime (15 min grace active)',
    mr: 'ओव्हरटाइम (15 मि. सवलत)',
    hi: 'ओवरटाइम (15 मि. ग्रेस लागू)',
  },
  meterOvertimeChargedLabel: {
    en: 'Overtime ({hours} hr × {rate}/hr)',
    mr: 'ओव्हरटाइम ({hours} तास × {rate}/तास)',
    hi: 'ओवरटाइम ({hours} घंटे × {rate}/घंटा)',
  },
  meterNightLabel: {
    en: 'Night Charges',
    mr: 'रात्रीचे शुल्क',
    hi: 'रात्रि शुल्क',
  },
  meterExtraKmLabel: {
    en: 'Extra Distance Charge',
    mr: 'अतिरिक्त अंतर शुल्क',
    hi: 'अतिरिक्त दूरी शुल्क',
  },
  meterExtraKmWithDistLabel: {
    en: 'Extra Distance Charge ({km} km driven)',
    mr: 'अतिरिक्त अंतर शुल्क ({km} किमी प्रवास)',
    hi: 'अतिरिक्त दूरी शुल्क ({km} किमी चले)',
  },
  meterAdvancePaidLabel: {
    en: 'Less Driver Settlement Advance',
    mr: 'वजा चालक सेटलमेंट आगाऊ',
    hi: 'घटाएं ड्राइवर सेटलमेंट अग्रिम',
  },
  meterBalanceCollectDriver: {
    en: 'Collect Direct from Customer',
    mr: 'ग्राहकाकडून थेट घ्यायची रक्कम',
    hi: 'ग्राहक से सीधे लेने योग्य',
  },
  meterBalancePayCustomer: {
    en: 'Balance Payable Direct to Driver',
    mr: 'चालकाला थेट द्यायची बाकी रक्कम',
    hi: 'चालक को सीधे देय शेष',
  },
  meterGrossTotalHint: {
    en: 'Indicative gross total: {amount}',
    mr: 'अंदाजित एकूण रक्कम: {amount}',
    hi: 'सांकेतिक कुल राशि: {amount}',
  },
  meterIntermediaryDisclaimer: {
    en: 'Indicative settlement summary (IT Act Sec 79 intermediary); final payment settles directly between customer and driver.',
    mr: 'अंदाजित सेटलमेंट सारांश (IT कायदा कलम 79 मध्यस्थ); अंतिम रक्कम ग्राहक व चालक यांच्यात थेट सेटल होते.',
    hi: 'सांकेतिक निपटान सारांश (IT अधिनियम धारा 79 मध्यस्थ); अंतिम भुगतान ग्राहक और चालक के बीच सीधे होता है।',
  },
  handoverModalTitle: {
    en: 'Post-Trip Car Handover',
    mr: 'प्रवासानंतर कार हँडओव्हर',
    hi: 'यात्रा उपरांत कार हैंडओवर',
  },
  handoverModalSubtitle: {
    en: 'Record the ending odometer reading and 1 odometer photo before requesting trip completion.',
    mr: 'प्रवास समाप्तीची विनंती करण्यापूर्वी शेवटचे ओडोमीटर वाचन व 1 फोटो नोंदवा.',
    hi: 'यात्रा समाप्ति का अनुरोध करने से पहले अंतिम ओडोमीटर रीडिंग और 1 फोटो दर्ज करें।',
  },
  handoverLockedStartLabel: {
    en: 'Locked Start Odometer: {km} km',
    mr: 'लॉक केलेले सुरुवातीचे ओडोमीटर: {km} किमी',
    hi: 'लॉक किया गया प्रारंभिक ओडोमीटर: {km} किमी',
  },
  handoverEndOdoLabel: {
    en: 'Ending Odometer (km) *',
    mr: 'शेवटचे ओडोमीटर (किमी) *',
    hi: 'अंतिम ओडोमीटर (किमी) *',
  },
  handoverEndOdoPlaceholder: {
    en: 'e.g. 42180',
    mr: 'उदा. 42180',
    hi: 'जैसे 42180',
  },
  handoverDistancePreview: {
    en: 'Distance driven: {km} km (₹0 extra km charge)',
    mr: 'एकूण प्रवास अंतर: {km} किमी (₹0 अतिरिक्त किमी शुल्क)',
    hi: 'कुल चली दूरी: {km} किमी (₹0 अतिरिक्त किमी शुल्क)',
  },
  handoverOdoPhotoLabel: {
    en: 'Ending Odometer Photo *',
    mr: 'शेवटच्या ओडोमीटरचा फोटो *',
    hi: 'अंतिम ओडोमीटर फोटो *',
  },
  handoverTapToCaptureOdo: {
    en: 'Tap to take or choose odometer photo',
    mr: 'ओडोमीटर फोटो घेण्यासाठी किंवा निवडण्यासाठी टॅप करा',
    hi: 'ओडोमीटर फोटो लेने या चुनने के लिए टैप करें',
  },
  handoverPhotoRetake: {
    en: 'Tap to retake',
    mr: 'पुन्हा घेण्यासाठी टॅप करा',
    hi: 'दोबारा लेने के लिए टैप करें',
  },
  handoverExteriorOptionalLabel: {
    en: 'Exterior Photos (Optional, up to {max})',
    mr: 'बाहेरील फोटो (पर्यायी, कमाल {max})',
    hi: 'बाहरी फोटो (वैकल्पिक, अधिकतम {max})',
  },
  handoverExteriorCarDropReceiverLabel: {
    en: 'Exterior Photos (Required: at least 2 arrival exterior photos, up to {max})',
    mr: 'बाहेरील फोटो (आवश्यक: आगमनाचे किमान 2 बाहेरील फोटो, कमाल {max})',
    hi: 'बाहरी फोटो (आवश्यक: आगमन की कम से कम 2 बाहरी फोटो, अधिकतम {max})',
  },
  handoverExteriorCarDropParkLabel: {
    en: 'Exterior Photos (Required: at least 1 arrival exterior photo, up to {max})',
    mr: 'बाहेरील फोटो (आवश्यक: आगमनाचा किमान 1 बाहेरील फोटो, कमाल {max})',
    hi: 'बाहरी फोटो (आवश्यक: आगमन की कम से कम 1 बाहरी फोटो, अधिकतम {max})',
  },
  handoverAddPhoto: {
    en: 'Add',
    mr: 'जोडा',
    hi: 'जोड़ें',
  },
  handoverRemovePhoto: {
    en: 'Remove photo',
    mr: 'फोटो काढा',
    hi: 'फोटो हटाएं',
  },
  handoverDriverNoteLabel: {
    en: 'Handover Note (Optional)',
    mr: 'हँडओव्हर टीप (पर्यायी)',
    hi: 'हैंडओवर नोट (वैकल्पिक)',
  },
  handoverDriverNotePlaceholder: {
    en: 'e.g. Car parked safely at gate; keys handed over',
    mr: 'उदा. कार सुरक्षित पार्क केली; चाव्या सुपूर्द केल्या',
    hi: 'जैसे कार सुरक्षित पार्क की गई; चाबी सौंप दी गई',
  },
  handoverSubmitCompletionBtn: {
    en: 'Submit Handover & Request Completion',
    mr: 'हँडओव्हर सबमिट करा आणि समाप्तीची विनंती करा',
    hi: 'हैंडओवर सबमिट करें और समाप्ति का अनुरोध करें',
  },
  handoverErrOdoRequired: {
    en: 'Please enter the ending odometer reading.',
    mr: 'कृपया शेवटचे ओडोमीटर वाचन टाका.',
    hi: 'कृपया अंतिम ओडोमीटर रीडिंग दर्ज करें।',
  },
  handoverErrOdoInvalid: {
    en: 'Enter a valid whole-number odometer reading.',
    mr: 'कृपया वैध पूर्ण संख्या ओडोमीटर वाचन टाका.',
    hi: 'कृपया मान्य पूर्ण संख्या ओडोमीटर रीडिंग दर्ज करें।',
  },
  handoverErrOdoLessThanStart: {
    en: 'Ending odometer cannot be less than starting odometer ({start} km).',
    mr: 'शेवटचे ओडोमीटर सुरुवातीच्या ओडोमीटरपेक्षा ({start} किमी) कमी असू शकत नाही.',
    hi: 'अंतिम ओडोमीटर प्रारंभिक ओडोमीटर ({start} किमी) से कम नहीं हो सकता।',
  },
  handoverErrPhotoRequired: {
    en: 'Please add 1 ending odometer photo before submitting.',
    mr: 'सबमिट करण्यापूर्वी कृपया 1 शेवटच्या ओडोमीटरचा फोटो जोडा.',
    hi: 'सबमिट करने से पहले कृपया 1 अंतिम ओडोमीटर फोटो जोड़ें।',
  },
  handoverPhotoRequiredTitle: {
    en: 'Odometer Photo Required',
    mr: 'ओडोमीटर फोटो आवश्यक',
    hi: 'ओडोमीटर फोटो आवश्यक',
  },
  handoverPhotoTooLargeTitle: {
    en: 'Photo Too Large',
    mr: 'फोटो खूप मोठा आहे',
    hi: 'फोटो बहुत बड़ा है',
  },
  handoverPhotoTooLargeBody: {
    en: 'This photo is {kb} KB. Please take a closer photo or choose a smaller image under 140 KB.',
    mr: 'हा फोटो {kb} KB चा आहे. कृपया 140 KB पेक्षा लहान फोटो निवडा.',
    hi: 'यह फोटो {kb} KB का है। कृपया 140 KB से छोटा फोटो चुनें।',
  },
  handoverSignOffTitle: {
    en: 'Post-Trip Car Handover',
    mr: 'प्रवासानंतर कार हँडओव्हर',
    hi: 'यात्रा उपरांत कार हैंडओवर',
  },
  handoverZeroKmChargeNote: {
    en: 'Odometer is informational only — ₹0 extra km charge.',
    mr: 'ओडोमीटर फक्त माहितीसाठी — ₹0 अतिरिक्त किमी शुल्क.',
    hi: 'ओडोमीटर केवल जानकारी हेतु — ₹0 अतिरिक्त किमी शुल्क।',
  },
  handoverStartKmLabel: {
    en: 'Start',
    mr: 'सुरुवात',
    hi: 'प्रारंभ',
  },
  handoverEndKmLabel: {
    en: 'End',
    mr: 'शेवट',
    hi: 'अंत',
  },
  handoverDrivenLabel: {
    en: 'Driven',
    mr: 'प्रवास',
    hi: 'दूरी',
  },
  handoverStatusConfirmedOk: {
    en: 'Car Returned OK — Confirmed by Customer',
    mr: 'कार व्यवस्थित परत मिळाली — ग्राहकाने पुष्टी केली',
    hi: 'कार सुरक्षित वापस मिली — ग्राहक द्वारा पुष्ट',
  },
  handoverStatusAutoClosed: {
    en: 'Handover Auto-Closed — No issue reported within 2 hours',
    mr: 'हँडओव्हर आपोआप बंद — 2 तासांत कोणतीही तक्रार नाही',
    hi: 'हैंडओवर स्वतः बंद — 2 घंटे में कोई शिकायत नहीं',
  },
  handoverStatusIssueReported: {
    en: 'Issue Reported at Handover',
    mr: 'हँडओव्हरदरम्यान तक्रार नोंदवली',
    hi: 'हैंडओवर पर समस्या रिपोर्ट की गई',
  },
  handoverStatusPendingTimer: {
    en: 'Awaiting sign-off · Auto-closes in {mins} min',
    mr: 'पुष्टीची प्रतीक्षा · {mins} मि. मध्ये आपोआप बंद होईल',
    hi: 'पुष्टि की प्रतीक्षा · {mins} मि. में स्वतः बंद होगा',
  },
  handoverDriverNoteReadonly: {
    en: 'Driver note',
    mr: 'चालकाची टीप',
    hi: 'चालक का नोट',
  },
  handoverIssueLoggedTitle: {
    en: 'Reported Handover Issue (Proof Saved)',
    mr: 'नोंदवलेली हँडओव्हर तक्रार (पुरावा जतन)',
    hi: 'दर्ज हैंडओवर समस्या (प्रमाण सुरक्षित)',
  },
  handoverConfirmOkBtn: {
    en: 'Car Returned OK & Confirm',
    mr: 'कार व्यवस्थित मिळाली आणि पुष्टी करा',
    hi: 'कार सही मिली और पुष्टि करें',
  },
  handoverReportIssueBtn: {
    en: 'Report an Issue',
    mr: 'समस्या नोंदवा',
    hi: 'समस्या रिपोर्ट करें',
  },
  handoverIssueNoteLabel: {
    en: 'Describe the issue *',
    mr: 'समस्येचे वर्णन करा *',
    hi: 'समस्या का विवरण दें *',
  },
  handoverIssueNotePlaceholder: {
    en: 'e.g. Minor scratch on left bumper noted at return',
    mr: 'उदा. परत करताना डाव्या बंपरवर ओरखडा आढळला',
    hi: 'जैसे वापसी पर बाएँ बम्पर पर खरोंच दिखी',
  },
  handoverAddIssuePhoto: {
    en: 'Attach Issue Photo (Optional)',
    mr: 'समस्येचा फोटो जोडा (पर्यायी)',
    hi: 'समस्या का फोटो संलग्न करें (वैकल्पिक)',
  },
  handoverIssuePhotoAdded: {
    en: 'Issue photo attached (tap to replace)',
    mr: 'फोटो जोडला (बदलण्यासाठी टॅप करा)',
    hi: 'फोटो संलग्न (बदलने के लिए टैप करें)',
  },
  handoverSubmitIssueBtn: {
    en: 'Submit Issue & Close Trip',
    mr: 'समस्या नोंदवा व प्रवास पूर्ण करा',
    hi: 'समस्या भेजें और यात्रा बंद करें',
  },
  handoverIssueRequiredTitle: {
    en: 'Issue Description Required',
    mr: 'समस्येचे वर्णन आवश्यक',
    hi: 'समस्या का विवरण आवश्यक',
  },
  handoverIssueRequiredBody: {
    en: 'Please enter at least 5 characters describing the issue before submitting.',
    mr: 'कृपया सबमिट करण्यापूर्वी समस्येचे किमान 5 अक्षरांचे वर्णन लिहा.',
    hi: 'कृपया सबमिट करने से पहले समस्या का कम से कम 5 अक्षरों में विवरण लिखें।',
  },
  custTag_paid_on_time: {
    en: 'Paid on time',
    mr: 'वेळेवर पैसे दिले',
    hi: 'समय पर भुगतान किया',
  },
  custTag_respectful: {
    en: 'Respectful',
    mr: 'आदरणीय वर्तन',
    hi: 'सम्मानजनक व्यवहार',
  },
  custTag_good_car_condition: {
    en: 'Good car condition',
    mr: 'गाडीची स्थिती उत्तम',
    hi: 'कार की स्थिति अच्छी',
  },
  custTag_clear_schedule: {
    en: 'Clear schedule',
    mr: 'स्पष्ट वेळापत्रक',
    hi: 'स्पष्ट समय-सारणी',
  },
  custTag_payment_dispute: {
    en: 'Payment dispute',
    mr: 'पेमेंट वाद',
    hi: 'भुगतान विवाद',
  },
  custTag_rude_behavior: {
    en: 'Rude behavior',
    mr: 'उद्धट वर्तन',
    hi: 'अशिष्ट व्यवहार',
  },
  custTag_excessive_unpaid_wait: {
    en: 'Excessive unpaid wait',
    mr: 'जास्त विनावेतन प्रतीक्षा',
    hi: 'अधिक बिना भुगतान प्रतीक्षा',
  },
  custTag_unsafe_car: {
    en: 'Unsafe car condition',
    mr: 'असुरक्षित गाडीची स्थिती',
    hi: 'असुरक्षित कार स्थिति',
  },
  rateCustModalTitle: {
    en: 'Rate Your Customer',
    mr: 'ग्राहकाला रेटिंग द्या',
    hi: 'ग्राहक को रेट करें',
  },
  rateCustModalSubtitle: {
    en: 'Share informational feedback for {name}. Revealed mutually after both review or 48 hours.',
    mr: '{name} साठी माहितीपर अभिप्राय द्या. दोन्ही बाजूंनी रेटिंग दिल्यानंतर किंवा 48 तासांनी दिसेल.',
    hi: '{name} के लिए जानकारीपूर्ण फीडबैक दें। दोनों द्वारा रेटिंग या 48 घंटे बाद दिखेगा।',
  },
  rateCustPositiveLabel: {
    en: 'Positive Highlights (Optional)',
    mr: 'सकारात्मक मुद्दे (पर्यायी)',
    hi: 'सकारात्मक बातें (वैकल्पिक)',
  },
  rateCustCautionLabel: {
    en: 'Caution Flags (Shown only if 2+ drivers report)',
    mr: 'सावधानता मुद्दे (2+ चालकांनी नोंदवल्यासच दिसतील)',
    hi: 'सावधानी संकेत (2+ चालकों की रिपोर्ट पर ही दिखेंगे)',
  },
  rateCustAvoidToggleTitle: {
    en: "Don't show me future requests from this customer",
    mr: 'या ग्राहकाच्या पुढील विनंत्या मला दाखवू नका',
    hi: 'इस ग्राहक के भविष्य के अनुरोध मुझे न दिखाएँ',
  },
  rateCustAvoidToggleDesc: {
    en: 'Silent preference — no notification or blocked message is ever shown to the customer.',
    mr: 'गुपचूप पसंती — ग्राहकाला कोणतीही सूचना किंवा ब्लॉक संदेश दाखवला जाणार नाही.',
    hi: 'गोपनीय प्राथमिकता — ग्राहक को कोई सूचना या ब्लॉक संदेश नहीं दिखेगा।',
  },
  rateCustPrivateNoteLabel: {
    en: 'Private Note for Admin Only (Optional)',
    mr: 'फक्त अ‍ॅडमिनसाठी खाजगी टीप (पर्यायी)',
    hi: 'केवल एडमिन के लिए निजी नोट (वैकल्पिक)',
  },
  rateCustPrivateNotePlaceholder: {
    en: 'Never shown to the customer or other drivers',
    mr: 'ग्राहकाला किंवा इतर चालकांना कधीही दाखवले जात नाही',
    hi: 'ग्राहक या अन्य चालकों को कभी नहीं दिखाया जाता',
  },
  rateCustInformationalDisclaimer: {
    en: 'User-submitted informational feedback — not a platform guarantee or automated penalty.',
    mr: 'वापरकर्त्याने दिलेला माहितीपर अभिप्राय — ही प्लॅटफॉर्मची हमी किंवा स्वयंचलित दंड नाही.',
    hi: 'उपयोगकर्ता द्वारा दिया गया जानकारीपूर्ण फीडबैक — यह प्लेटफॉर्म की गारंटी या स्वचालित दंड नहीं है।',
  },
  rateCustSubmitBtn: {
    en: 'Submit Rating',
    mr: 'रेटिंग सबमिट करा',
    hi: 'रेटिंग सबमिट करें',
  },
  rateCustSubmittedMsg: {
    en: 'Thank you! Your feedback has been saved.',
    mr: 'धन्यवाद! तुमचा अभिप्राय जतन झाला आहे.',
    hi: 'धन्यवाद! आपका फीडबैक सहेज लिया गया है।',
  },
  rateCustSubmitFailed: {
    en: 'Could not submit customer rating. Please try again.',
    mr: 'ग्राहक रेटिंग सबमिट करता आली नाही. कृपया पुन्हा प्रयत्न करा.',
    hi: 'ग्राहक रेटिंग सबमिट नहीं हो सकी। कृपया पुनः प्रयास करें।',
  },
  rateCustomerBtn: {
    en: 'Rate Customer',
    mr: 'ग्राहकाला रेटिंग द्या',
    hi: 'ग्राहक को रेट करें',
  },
  blindRevealPendingBanner: {
    en: 'Feedback submitted · Mutual reveal once both review or after 48 hours.',
    mr: 'अभिप्राय सबमिट झाला · दोन्ही बाजूंनी दिल्यानंतर किंवा 48 तासांनी दिसेल.',
    hi: 'फीडबैक सबमिट हुआ · दोनों द्वारा देने या 48 घंटे बाद दिखेगा।',
  },
  newCustomerLabel: {
    en: 'New Customer',
    mr: 'नवीन ग्राहक',
    hi: 'नया ग्राहक',
  },
  newLabel: {
    en: 'New',
    mr: 'नवीन',
    hi: 'नया',
  },
  custTripsCountShort: {
    en: '{count} trips',
    mr: '{count} प्रवास',
    hi: '{count} यात्राएँ',
  },
  custOwnRatingTrips: {
    en: '{count} rated trip(s)',
    mr: '{count} रेट केलेल्या सहली',
    hi: '{count} रेट की गई यात्राएँ',
  },
  prefDriverSaveLabel: {
    en: 'Save Trusted',
    mr: 'विश्वासू म्हणून जतन करा',
    hi: 'विश्वसनीय में सहेजें',
  },
  prefDriverSavedLabel: {
    en: 'Saved Trusted',
    mr: 'विश्वासू यादीत जतन',
    hi: 'विश्वसनीय सूची में सहेजा',
  },
  prefDriverSaveA11y: {
    en: 'Save as preferred driver',
    mr: 'पसंतीचा चालक म्हणून जतन करा',
    hi: 'पसंदीदा चालक के रूप में सहेजें',
  },
  prefDriverSavedA11y: {
    en: 'Remove from preferred drivers',
    mr: 'पसंतीच्या चालकांच्या यादीतून काढा',
    hi: 'पसंदीदा चालकों की सूची से हटाएँ',
  },
  prefDriverSaveFailed: {
    en: 'Could not update your trusted drivers list.',
    mr: 'विश्वासू चालकांची यादी अद्यतनित करता आली नाही.',
    hi: 'विश्वसनीय चालकों की सूची अपडेट नहीं हो सकी।',
  },
  prefBookAgainPrompt: {
    en: 'Happy with this trip? Save this driver to book again easily.',
    mr: 'प्रवास आवडला का? पुन्हा सहज बुक करण्यासाठी हा चालक जतन करा.',
    hi: 'यात्रा पसंद आई? दोबारा आसानी से बुक करने के लिए इस चालक को सहेजें।',
  },
  prefStripTitle: {
    en: 'My Trusted Drivers',
    mr: 'माझे विश्वासू चालक',
    hi: 'मेरे विश्वसनीय चालक',
  },
  prefStatusAvailable: {
    en: 'Available',
    mr: 'उपलब्ध',
    hi: 'उपलब्ध',
  },
  prefStatusBusy: {
    en: 'Busy / Unavailable',
    mr: 'व्यस्त / अनुपलब्ध',
    hi: 'व्यस्त / अनुपलब्ध',
  },
  prefPriorityCta: {
    en: 'Priority Request →',
    mr: 'प्राधान्य विनंती →',
    hi: 'प्राथमिकता अनुरोध →',
  },
  prefPriorityWaitingTitle: {
    en: 'Priority Trusted-Driver Request ({mins} min window)',
    mr: 'प्राधान्य विश्वासू-चालक विनंती ({mins} मि. वेळ)',
    hi: 'प्राथमिकता विश्वसनीय-चालक अनुरोध ({mins} मि. समय)',
  },
  prefPriorityWaitingBody: {
    en: 'Your saved driver gets priority to respond. You can switch to other available drivers anytime with all details kept.',
    mr: 'तुमच्या जतन केलेल्या चालकाला प्रथम प्राधान्य दिले आहे. सर्व तपशील ठेवून कधीही इतर उपलब्ध चालकांकडे स्विच करा.',
    hi: 'आपके सहेजे गए चालक को प्राथमिकता दी गई है। पूरा विवरण सुरक्षित रखकर कभी भी अन्य उपलब्ध चालकों पर स्विच करें।',
  },
  prefPriorityExpiredTitle: {
    en: 'Preferred Driver Unavailable',
    mr: 'पसंतीचा चालक उपलब्ध नाही',
    hi: 'पसंदीदा चालक उपलब्ध नहीं है',
  },
  prefPriorityExpiredBody: {
    en: 'Switch in one tap to other available drivers without re-entering your trip details.',
    mr: 'प्रवास तपशील पुन्हा न भरता एका टॅपवर इतर उपलब्ध चालकांकडे स्विच करा.',
    hi: 'यात्रा विवरण दोबारा भरे बिना एक टैप में अन्य उपलब्ध चालकों पर स्विच करें।',
  },
  prefSwitchDriversBtn: {
    en: 'Switch to Other Available Drivers',
    mr: 'इतर उपलब्ध चालकांकडे स्विच करा',
    hi: 'अन्य उपलब्ध चालकों पर स्विच करें',
  },
  skillBadge_manual: {
    en: 'Manual',
    mr: 'मॅन्युअल',
    hi: 'मैनुअल',
  },
  skillBadge_automatic: {
    en: 'Automatic (AMT/CVT/DCT)',
    mr: 'ऑटोमॅटिक (AMT/CVT/DCT)',
    hi: 'ऑटोमैटिक (AMT/CVT/DCT)',
  },
  skillBadge_large_suv: {
    en: 'Large SUV / 7-Seater',
    mr: 'मोठी SUV / 7-सीटर',
    hi: 'बड़ी SUV / 7-सीटर',
  },
  skillBadge_ev: {
    en: 'EV-Experienced',
    mr: 'EV अनुभव',
    hi: 'EV अनुभवी',
  },
  skillBadge_highway_expressway: {
    en: 'Highway & Expressway (Pune/Mumbai)',
    mr: 'हायवे आणि एक्सप्रेसवे (पुणे/मुंबई)',
    hi: 'हाईवे व एक्सप्रेसवे (पुणे/मुंबई)',
  },
  skillBadge_ghat_specialist: {
    en: 'Ghat Specialist (Amba/Gaganbawda/Radhanagari)',
    mr: 'घाट तज्ञ (आंबा/गगनबावडा/राधानगरी)',
    hi: 'घाट विशेषज्ञ (अंबा/गगनबावड़ा/राधानगरी)',
  },
  skillBadge_city_traffic: {
    en: 'City Traffic',
    mr: 'शहरी वाहतूक',
    hi: 'शहरी ट्रैफ़िक',
  },
  skillBadge_non_smoker: {
    en: 'Non-Smoker / No Tobacco',
    mr: 'धूम्रपानमुक्त / तंबाखूमुक्त',
    hi: 'धूम्रपान-मुक्त / तंबाकू-मुक्त',
  },
  skillEditorTitle: {
    en: 'Driving Skills, Routes & Etiquette',
    mr: 'ड्रायव्हिंग कौशल्ये, मार्ग आणि शिष्टाचार',
    hi: 'ड्राइविंग कौशल, मार्ग और शिष्टाचार',
  },
  skillEditorSubtitle: {
    en: 'Select the car types and routes you handle confidently.',
    mr: 'तुम्ही सहज चालवू शकता असे कार प्रकार व मार्ग निवडा.',
    hi: 'वे कार प्रकार और मार्ग चुनें जिन्हें आप आत्मविश्वास से चलाते हैं।',
  },
  skillCatDrivetrain: {
    en: 'Vehicle & Drivetrain',
    mr: 'वाहन आणि ट्रान्समिशन',
    hi: 'वाहन और ड्राइवट्रेन',
  },
  skillCatRoutes: {
    en: 'Regional Routes',
    mr: 'प्रादेशिक मार्ग',
    hi: 'क्षेत्रीय मार्ग',
  },
  skillNonSmokerSelfSub: {
    en: 'Self-declared; auto-paused if 2+ distinct customers flag smoking/tobacco.',
    mr: 'स्वयंघोषित; 2+ ग्राहकांनी तक्रार केल्यास आपोआप स्थगित होईल.',
    hi: 'स्व-घोषित; 2+ ग्राहकों की शिकायत पर स्वतः निलंबित हो जाएगा।',
  },
  skillNonSmokerSuspendedNotice: {
    en: 'Your Non-Smoker badge is temporarily paused pending Admin review following customer feedback.',
    mr: 'ग्राहक अभिप्रायानंतर तुमचा धूम्रपानमुक्त बॅज अ‍ॅडमिन तपासणीपर्यंत तात्पुरता थांबवला आहे.',
    hi: 'ग्राहक फीडबैक के बाद आपका धूम्रपान-मुक्त बैज एडमिन समीक्षा तक अस्थायी रूप से रोका गया है।',
  },
  skillSaveBtn: {
    en: 'Save Driving Skills',
    mr: 'ड्रायव्हिंग कौशल्ये जतन करा',
    hi: 'ड्राइविंग कौशल सहेजें',
  },
  skillSavedSuccess: {
    en: 'Your driving skills and route badges have been updated.',
    mr: 'तुमची ड्रायव्हिंग कौशल्ये आणि मार्ग बॅजेस अपडेट झाले.',
    hi: 'आपके ड्राइविंग कौशल और मार्ग बैज अपडेट हो गए।',
  },
  skillSaveFailed: {
    en: 'Could not update skill badges.',
    mr: 'कौशल्य बॅजेस अपडेट करता आले नाहीत.',
    hi: 'कौशल बैज अपडेट नहीं हो सके।',
  },
  skillMismatchWarning: {
    en: "Heads-up: This driver hasn't listed {tags} experience yet. You can still book or confirm via chat.",
    mr: 'सूचना: या चालकाने अद्याप {tags} अनुभव नोंदवलेला नाही. तुम्ही चॅटवर खात्री करून बुक करू शकता.',
    hi: 'सूचना: इस चालक ने अभी {tags} अनुभव नहीं जोड़ा है। आप चैट पर पुष्टि करके भी बुक कर सकते हैं।',
  },
  adminSkillsEndorseTitle: {
    en: 'Skill Badges & Endorsements',
    mr: 'कौशल्य बॅजेस आणि प्रमाणन',
    hi: 'कौशल बैज और अनुमोदन',
  },
  adminSkillsEndorseSub: {
    en: 'Tap any badge below to toggle Admin endorsement.',
    mr: 'अ‍ॅडमिन प्रमाणन बदलण्यासाठी कोणत्याही बॅजवर टॅप करा.',
    hi: 'एडमिन अनुमोदन टॉगल करने के लिए किसी भी बैज पर टैप करें।',
  },
  adminSmokingFlagsWarn: {
    en: '{count} distinct customer(s) flagged smoking/tobacco. Non-Smoker badge is paused.',
    mr: '{count} वेगवेगळ्या ग्राहकांनी धूम्रपान/तंबाखूची नोंद केली आहे. बॅज स्थगित आहे.',
    hi: '{count} अलग ग्राहकों ने धूम्रपान/तंबाकू की शिकायत की है। बैज निलंबित है।',
  },
  adminClearSmokingBtn: {
    en: 'Clear Smoking Suspension',
    mr: 'धूम्रपान स्थगिती काढा',
    hi: 'धूम्रपान निलंबन हटाएँ',
  },
  reviewSkillEndorseTitle: {
    en: 'Driver Skill Feedback (Optional)',
    mr: 'चालक कौशल्य अभिप्राय (पर्यायी)',
    hi: 'चालक कौशल फीडबैक (वैकल्पिक)',
  },
  revSkillTag_smooth_auto_suv: {
    en: 'Smooth Automatic/SUV Handling',
    mr: 'सहज ऑटोमॅटिक/SUV हाताळणी',
    hi: 'आसान ऑटोमैटिक/SUV ड्राइविंग',
  },
  revSkillTag_skilled_ghat: {
    en: 'Skilled Ghat Driving',
    mr: 'कुशल घाट ड्रायव्हिंग',
    hi: 'कुशल घाट ड्राइविंग',
  },
  revSkillTag_smoke_free_cabin: {
    en: 'Smoke-Free Cabin',
    mr: 'धूम्रपानमुक्त केबिन',
    hi: 'धूम्रपान-मुक्त केबिन',
  },
  revFlagSmokingObserved: {
    en: 'Smoking / Tobacco Observed',
    mr: 'धूम्रपान / तंबाखू आढळले',
    hi: 'धूम्रपान / तंबाकू देखा गया',
  },
  modeSelectorTitle: {
    en: 'Who Is Riding?',
    mr: 'कोण प्रवास करत आहे?',
    hi: 'कौन यात्रा कर रहा है?',
  },
  modeSelfLabel: {
    en: 'I am riding',
    mr: 'मी स्वतः प्रवास करत आहे',
    hi: 'मैं स्वयं यात्रा कर रहा/रही हूँ',
  },
  modeGuardianLabel: {
    en: 'Someone else is riding (Guardian Mode)',
    mr: 'इतर व्यक्ती प्रवास करत आहे (गार्डियन मोड)',
    hi: 'कोई और यात्रा कर रहा है (गार्जियन मोड)',
  },
  modeCarDropLabel: {
    en: 'Unaccompanied Car Drop (No Passenger)',
    mr: 'फक्त कार ड्रॉप (प्रवासी नाही)',
    hi: 'केवल कार ड्रॉप (बिना यात्री)',
  },
  modeGuardianHint: {
    en: 'You keep billing, GPS & SOS control. Passenger phone auto-hides 24h after trip completion.',
    mr: 'बिलिंग, GPS व SOS नियंत्रण तुमच्याकडे राहील. प्रवाश्याचा फोन नंबर प्रवासानंतर 24 तासांनी लपवला जाईल.',
    hi: 'बिलिंग, GPS और SOS नियंत्रण आपके पास रहेगा। यात्री का नंबर 24 घंटे बाद स्वतः छिप जाएगा।',
  },
  modePassengerNameLabel: {
    en: 'Passenger Name *',
    mr: 'प्रवाशाचे नाव *',
    hi: 'यात्री का नाम *',
  },
  modePassengerNamePlaceholder: {
    en: 'e.g. Sunita Deshmukh',
    mr: 'उदा. सुनीता देशमुख',
    hi: 'जैसे सुनीता देशमुख',
  },
  modePassengerPhoneLabel: {
    en: 'Passenger Mobile (10-digit) *',
    mr: 'प्रवाशाचा मोबाईल (10 अंकी) *',
    hi: 'यात्री मोबाइल (10 अंक) *',
  },
  modePhonePlaceholder: {
    en: 'e.g. 9822001122',
    mr: 'उदा. 9822001122',
    hi: 'जैसे 9822001122',
  },
  modePickupNoteLabel: {
    en: 'Pickup Note (Optional)',
    mr: 'पिकअप टीप (पर्यायी)',
    hi: 'पिकअप नोट (वैकल्पिक)',
  },
  modePickupNotePlaceholder: {
    en: 'e.g. Waiting near main gate',
    mr: 'उदा. मुख्य गेटजवळ वाट पाहत आहे',
    hi: 'जैसे मुख्य गेट के पास इंतजार',
  },
  modeCarDropVerifiedBanner: {
    en: 'Car Drop Mode: Showing Admin-Verified Drivers only',
    mr: 'कार ड्रॉप मोड: फक्त अ‍ॅडमिन-सत्यापित चालक दाखवत आहोत',
    hi: 'कार ड्रॉप मोड: केवल एडमिन-सत्यापित चालक दिखाए जा रहे हैं',
  },
  modeSenderLabel: {
    en: 'Car Sender',
    mr: 'कार देणारी व्यक्ती',
    hi: 'कार सौंपने वाला',
  },
  modeSenderSelf: {
    en: 'Self',
    mr: 'मी स्वतः',
    hi: 'स्वयं',
  },
  modeSenderOther: {
    en: 'Other Person',
    mr: 'इतर व्यक्ती',
    hi: 'अन्य व्यक्ति',
  },
  modeSenderNamePlaceholder: {
    en: 'Sender full name',
    mr: 'देणाऱ्याचे पूर्ण नाव',
    hi: 'सौंपने वाले का पूरा नाम',
  },
  modeDropHandoverLabel: {
    en: 'Drop-Off Handover',
    mr: 'ड्रॉप-ऑफ सुपूर्दगी',
    hi: 'ड्रॉप-ऑफ हैंडओवर',
  },
  modeHandoverReceiver: {
    en: 'Hand over to Receiver (OTP)',
    mr: 'स्वीकारणाऱ्याकडे द्या (OTP)',
    hi: 'रिसीवर को सौंपें (OTP)',
  },
  modeHandoverPark: {
    en: 'Park at Drop Address',
    mr: 'ड्रॉप पत्त्यावर पार्क करा',
    hi: 'ड्रॉप पते पर पार्क करें',
  },
  modeReceiverNamePlaceholder: {
    en: 'Receiver full name',
    mr: 'स्वीकारणाऱ्याचे पूर्ण नाव',
    hi: 'रिसीवर का पूरा नाम',
  },
  modeParkingInstPlaceholder: {
    en: 'Parking spot & key handover instructions',
    mr: 'पार्किंग ठिकाण आणि चावी सुपूर्दगी सूचना',
    hi: 'पार्किंग स्थान व चाबी सौंपने के निर्देश',
  },
  modeReturnTravelLabel: {
    en: 'Driver Return Travel Arrangement',
    mr: 'चालकाची परतीची व्यवस्था',
    hi: 'चालक की वापसी यात्रा व्यवस्था',
  },
  modeReturnIncludedQuick: {
    en: 'Return travel included in fare',
    mr: 'परतीचा प्रवास भाड्यात समाविष्ट',
    hi: 'वापसी यात्रा किराए में शामिल',
  },
  modeReturnSeparateQuick: {
    en: 'Return travel settled separately',
    mr: 'परतीचा प्रवास वेगळा सेटल केला जाईल',
    hi: 'वापसी यात्रा अलग से तय होगी',
  },
  modeReturnNotePlaceholder: {
    en: 'Describe driver return travel arrangement',
    mr: 'परतीच्या प्रवासाची व्यवस्था लिहा',
    hi: 'वापसी यात्रा की व्यवस्था लिखें',
  },
  modeReturnAmtPlaceholder: {
    en: 'Optional return allowance ₹ (e.g. 400)',
    mr: 'पर्यायी परतीचा भत्ता ₹ (उदा. 400)',
    hi: 'वैकल्पिक वापसी भत्ता ₹ (जैसे 400)',
  },
  modeCarDropChecklistTitle: {
    en: 'Mandatory Car Drop Safety Checklist',
    mr: 'अनिवार्य कार ड्रॉप सुरक्षा यादी',
    hi: 'अनिवार्य कार ड्रॉप सुरक्षा सूची',
  },
  modeCarDropDocsCheckLabel: {
    en: 'Valid RC, Insurance, and PUC are inside the vehicle, and no cash or valuables are left in the cabin.',
    mr: 'गाडीमध्ये वैध RC, विमा आणि PUC आहेत आणि कोणतीही रोख रक्कम किंवा मौल्यवान वस्तू ठेवलेल्या नाहीत.',
    hi: 'गाड़ी में वैध RC, बीमा और PUC हैं, और कोई नकदी या कीमती सामान नहीं छोड़ा गया है।',
  },
  modeCarDropNonBaileeLabel: {
    en: 'I acknowledge Spare Driver is a neutral digital intermediary (IT Act Sec 79) and is NOT an insurer or bailee of my vehicle.',
    mr: 'स्पेअर ड्रायव्हर हा केवळ तटस्थ डिजिटल मध्यस्थ (IT कायदा कलम 79) आहे आणि माझ्या वाहनाचा विमाकर्ता किंवा बेली नाही हे मी मान्य करतो.',
    hi: 'मैं स्वीकार करता/करती हूँ कि स्पेयर ड्राइवर एक तटस्थ डिजिटल मध्यस्थ (IT अधिनियम धारा 79) है और मेरे वाहन का बीमाकर्ता या बेली नहीं है।',
  },
  modeCarDropVerifiedOnlyErr: {
    en: 'Only Admin-Verified drivers can accept Unaccompanied Car Drop bookings.',
    mr: 'फक्त अ‍ॅडमिन-सत्यापित चालकच कार ड्रॉप बुकिंग स्वीकारू शकतात.',
    hi: 'केवल एडमिन-सत्यापित चालक ही कार ड्रॉप बुकिंग स्वीकार सकते हैं।',
  },
  modeGuardianBadgeTitle: {
    en: 'Guardian Mode — Family Passenger',
    mr: 'गार्डियन मोड — कुटुंब प्रवासी',
    hi: 'गार्जियन मोड — परिवार यात्री',
  },
  modeCarDropBadgeTitle: {
    en: 'Unaccompanied Car Drop (No Passenger)',
    mr: 'फक्त कार ड्रॉप (प्रवासी नाही)',
    hi: 'केवल कार ड्रॉप (बिना यात्री)',
  },
  modeGuardianDriverSummary: {
    en: 'Passenger: {name}',
    mr: 'प्रवासी: {name}',
    hi: 'यात्री: {name}',
  },
  modeCarDropReceiverSummary: {
    en: 'Hand over to receiver: {name} (4-digit Drop-Off OTP)',
    mr: 'स्वीकारणाऱ्याकडे सुपूर्दगी: {name} (4-अंकी ड्रॉप-ऑफ OTP)',
    hi: 'रिसीवर को हैंडओवर: {name} (4-अंकी ड्रॉप-ऑफ OTP)',
  },
  modeCarDropParkSummary: {
    en: 'Park at drop address: {note}',
    mr: 'ड्रॉप पत्त्यावर पार्क करा: {note}',
    hi: 'ड्रॉप पते पर पार्क करें: {note}',
  },
  modeDropoffOtpInputLabel: {
    en: '4-Digit Drop-Off OTP (from Receiver) *',
    mr: '4-अंकी ड्रॉप-ऑफ OTP (स्वीकारणाऱ्याकडून) *',
    hi: '4-अंकी ड्रॉप-ऑफ OTP (रिसीवर से) *',
  },
  modeDropoffOtpBookerLabel: {
    en: 'DROP-OFF OTP (Share with Receiver Only)',
    mr: 'ड्रॉप-ऑफ OTP (फक्त स्वीकारणाऱ्याशी शेअर करा)',
    hi: 'ड्रॉप-ऑफ OTP (केवल रिसीवर से साझा करें)',
  },
  modeDropoffOtpVerifiedBadge: {
    en: 'Drop-Off OTP Verified at Handover',
    mr: 'हँडओव्हरवर ड्रॉप-ऑफ OTP सत्यापित',
    hi: 'हैंडओवर पर ड्रॉप-ऑफ OTP सत्यापित',
  },
  modeParkingProofLabel: {
    en: 'Parked-Location / Key-Handover Photo *',
    mr: 'पार्किंग ठिकाण / चावी सुपूर्दगी फोटो *',
    hi: 'पार्किंग स्थान / चाबी सौंपने का फोटो *',
  },
  modeTapParkingProof: {
    en: 'Tap to add parking / key proof photo',
    mr: 'पार्किंग / चावी फोटो जोडण्यासाठी टॅप करा',
    hi: 'पार्किंग / चाबी प्रमाण फोटो जोड़ें',
  },
  modeParkingProofReadonlyLabel: {
    en: 'Parking / Key-Handover Proof',
    mr: 'पार्किंग / चावी सुपूर्दगी पुरावा',
    hi: 'पार्किंग / चाबी प्रमाण',
  },
  modeShareStartOtpWaBtn: {
    en: 'Share Start-Trip OTP on WhatsApp',
    mr: 'WhatsApp वर स्टार्ट OTP शेअर करा',
    hi: 'WhatsApp पर स्टार्ट OTP साझा करें',
  },
  modeShareDropoffWaBtn: {
    en: 'Share Drop-Off OTP on WhatsApp',
    mr: 'WhatsApp वर ड्रॉप-ऑफ OTP शेअर करा',
    hi: 'WhatsApp पर ड्रॉप-ऑफ OTP साझा करें',
  },
  modeAutoGpsShareBtn: {
    en: 'Start / Share Live GPS Link',
    mr: 'लाइव्ह GPS लिंक सुरू / शेअर करा',
    hi: 'लाइव GPS लिंक शुरू / साझा करें',
  },
  modeErrPassengerNameReq: {
    en: 'Please enter the passenger name.',
    mr: 'कृपया प्रवाशाचे नाव टाका.',
    hi: 'कृपया यात्री का नाम दर्ज करें।',
  },
  modeErrPassengerPhoneInvalid: {
    en: 'Please enter a valid 10-digit passenger mobile number.',
    mr: 'कृपया वैध 10 अंकी प्रवासी मोबाईल नंबर टाका.',
    hi: 'कृपया मान्य 10 अंकी यात्री मोबाइल नंबर दर्ज करें।',
  },
  modeErrNoteTooLong: {
    en: 'Note must be 120 characters or fewer.',
    mr: 'टीप 120 अक्षरांपेक्षा जास्त नसावी.',
    hi: 'नोट 120 अक्षरों से कम होना चाहिए।',
  },
  modeErrSenderNameReq: {
    en: 'Please enter the sender name.',
    mr: 'कृपया देणाऱ्याचे नाव टाका.',
    hi: 'कृपया सौंपने वाले का नाम दर्ज करें।',
  },
  modeErrSenderPhoneInvalid: {
    en: 'Please enter a valid 10-digit sender mobile number.',
    mr: 'कृपया वैध 10 अंकी मोबाईल नंबर टाका.',
    hi: 'कृपया मान्य 10 अंकी मोबाइल नंबर दर्ज करें।',
  },
  modeErrDropReceiverReq: {
    en: 'Please enter the receiver name.',
    mr: 'कृपया स्वीकारणाऱ्याचे नाव टाका.',
    hi: 'कृपया रिसीवर का नाम दर्ज करें।',
  },
  modeErrDropReceiverPhoneInvalid: {
    en: 'Please enter a valid 10-digit receiver mobile number.',
    mr: 'कृपया वैध 10 अंकी स्वीकारणाऱ्याचा मोबाईल नंबर टाका.',
    hi: 'कृपया मान्य 10 अंकी रिसीवर मोबाइल नंबर दर्ज करें।',
  },
  modeErrParkingInstReq: {
    en: 'Please enter clear parking & key handover instructions.',
    mr: 'कृपया स्पष्ट पार्किंग आणि चावी सुपूर्दगी सूचना लिहा.',
    hi: 'कृपया स्पष्ट पार्किंग व चाबी सौंपने के निर्देश दर्ज करें।',
  },
  modeErrReturnNoteReq: {
    en: 'Please specify the driver return travel arrangement.',
    mr: 'कृपया चालकाच्या परतीच्या प्रवासाची व्यवस्था नमूद करा.',
    hi: 'कृपया चालक की वापसी यात्रा व्यवस्था स्पष्ट करें।',
  },
  modeErrReturnAmtInvalid: {
    en: 'Return travel allowance must be between ₹0 and ₹5,000.',
    mr: 'परतीचा भत्ता ₹0 ते ₹5,000 दरम्यान असावा.',
    hi: 'वापसी भत्ता ₹0 से ₹5,000 के बीच होना चाहिए।',
  },
  modeErrDocsChecklistReq: {
    en: 'Please confirm RC, Insurance, PUC are inside and no valuables are left.',
    mr: 'कृपया RC, विमा, PUC आणि मौल्यवान वस्तू नसल्याची खात्री करा.',
    hi: 'कृपया RC, बीमा, PUC और कीमती सामान न होने की पुष्टि करें।',
  },
  modeErrNonBaileeReq: {
    en: 'Please acknowledge the neutral intermediary (non-bailee) clause.',
    mr: 'कृपया तटस्थ मध्यस्थ (नॉन-बेली) अटी मान्य करा.',
    hi: 'कृपया तटस्थ मध्यस्थ (नॉन-बेली) शर्त स्वीकार करें।',
  },
  modeErrDropoffOtpInvalid: {
    en: 'Invalid 4-digit Drop-Off OTP. Please confirm the code with the receiver.',
    mr: 'चुकीचा 4-अंकी ड्रॉप-ऑफ OTP. कृपया स्वीकारणाऱ्याकडून कोड तपासा.',
    hi: 'गलत 4-अंकी ड्रॉप-ऑफ OTP। कृपया रिसीवर से कोड जाँचें।',
  },
  modeErrCarDropReceiverPhotosReq: {
    en: 'Receiver handover requires at least 2 arrival exterior photos plus odometer photo.',
    mr: 'स्वीकारणाऱ्याकडे सुपूर्दगीसाठी ओडोमीटर फोटोसह किमान 2 बाहेरील फोटो आवश्यक आहेत.',
    hi: 'रिसीवर हैंडओवर हेतु ओडोमीटर फोटो के साथ कम से कम 2 बाहरी फोटो आवश्यक हैं।',
  },
  modeErrCarDropParkPhotosReq: {
    en: 'Park-at-drop requires at least 1 arrival exterior photo plus parking/key proof.',
    mr: 'पार्किंग ड्रॉपसाठी पार्किंग/चावी पुराव्यासह किमान 1 बाहेरील फोटो आवश्यक आहे.',
    hi: 'पार्क-एट-ड्रॉप हेतु पार्किंग/चाबी प्रमाण के साथ कम से कम 1 बाहरी फोटो आवश्यक है।',
  },
  modeErrParkingProofReq: {
    en: 'Please attach a parked-location / key-handover proof photo.',
    mr: 'कृपया पार्किंग ठिकाण / चावी सुपूर्दगीचा फोटो जोडा.',
    hi: 'कृपया पार्किंग स्थान / चाबी सौंपने का प्रमाण फोटो संलग्न करें।',
  },
  extBlockConfirmCompletionCust: {
    en: 'Withdraw your pending trip extension request before confirming completion.',
    mr: 'प्रवास पूर्ण झाल्याची खात्री करण्यापूर्वी तुमची प्रलंबित वाढ विनंती मागे घ्या.',
    hi: 'समाप्ति की पुष्टि करने से पहले अपना लंबित विस्तार अनुरोध वापस लें।',
  },
  cancelRefundPreviewFeeRetained: {
    en: 'Cancelling now refunds ₹{amount} (Test Mode). The ₹{fee} platform convenience fee is non-refundable. Proceed with cancellation?',
    mr: 'आता रद्द केल्यास ₹{amount} परत मिळतील (टेस्ट मोड). ₹{fee} प्लॅटफॉर्म सुविधा शुल्क परत मिळणार नाही. रद्द करायचे का?',
    hi: 'अभी रद्द करने पर ₹{amount} वापस मिलेंगे (टेस्ट मोड)। ₹{fee} प्लेटफ़ॉर्म सुविधा शुल्क वापस नहीं होगा। क्या रद्द करना चाहते हैं?',
  },
  cancelTripRefundNotice: {
    en: 'The customer will be refunded the full ₹{amount}, including the platform fee.',
    mr: 'ग्राहकाला प्लॅटफॉर्म शुल्कासह संपूर्ण ₹{amount} परत केले जातील.',
    hi: 'ग्राहक को प्लेटफ़ॉर्म शुल्क सहित पूरे ₹{amount} वापस किए जाएंगे।',
  },
  upfrontPaymentTitle: {
    en: 'Upfront Payment Breakdown',
    mr: 'आगाऊ पेमेंटचा तपशील',
    hi: 'अग्रिम भुगतान का विवरण',
  },
  tripFareLabel: {
    en: 'Trip Fare',
    mr: 'प्रवास भाडे',
    hi: 'यात्रा किराया',
  },
  driverSettlementAdvanceLabel: {
    en: 'Driver Settlement Advance',
    mr: 'चालक सेटलमेंट आगाऊ',
    hi: 'ड्राइवर सेटलमेंट अग्रिम',
  },
  driverSettlementAdvanceHint: {
    en: '100% goes to the driver, deducted from trip fare',
    mr: '100% चालकाला मिळते, प्रवास भाड्यातून वजा होते',
    hi: '100% ड्राइवर को मिलता है, यात्रा किराए से घटाया जाता है',
  },
  platformConvenienceFeeLabel: {
    en: 'Platform Convenience Fee',
    mr: 'प्लॅटफॉर्म सुविधा शुल्क',
    hi: 'प्लेटफ़ॉर्म सुविधा शुल्क',
  },
  platformConvenienceFeeHint: {
    en: 'Non-refundable on customer cancellation',
    mr: 'ग्राहकाने रद्द केल्यास परत मिळत नाही',
    hi: 'ग्राहक के रद्द करने पर वापस नहीं होता',
  },
  totalDueNowLabel: {
    en: 'Total Due Now',
    mr: 'आता भरायची एकूण रक्कम',
    hi: 'अभी देय कुल राशि',
  },
  totalPaidUpfrontLabel: {
    en: 'Total Upfront Payment',
    mr: 'एकूण आगाऊ पेमेंट',
    hi: 'कुल अग्रिम भुगतान',
  },
  remainingBalanceAfterTripLabel: {
    en: 'Remaining Balance to Driver After Trip',
    mr: 'प्रवासानंतर चालकाला द्यायची उर्वरित रक्कम',
    hi: 'यात्रा के बाद ड्राइवर को देय शेष राशि',
  },
  customerTotalOutlayLabel: {
    en: 'Your Total Cost (Trip Fare + Fee)',
    mr: 'तुमचा एकूण खर्च (प्रवास भाडे + शुल्क)',
    hi: 'आपका कुल खर्च (यात्रा किराया + शुल्क)',
  },
  zeroCommissionTitle: {
    en: '0% Driver Commission',
    mr: '0% चालक कमिशन',
    hi: '0% ड्राइवर कमीशन',
  },
  zeroCommissionNote: {
    en: 'Driver receives {advance} advance + {balance} direct = {total}.',
    mr: 'चालकाला {advance} आगाऊ + {balance} थेट = {total} मिळतात.',
    hi: 'ड्राइवर को {advance} अग्रिम + {balance} सीधे = {total} मिलते हैं।',
  },
  driverEarningsSplitTitle: {
    en: 'Your Payout (100% of Trip Fare)',
    mr: 'तुमची कमाई (प्रवास भाड्याच्या 100%)',
    hi: 'आपकी कमाई (यात्रा किराए का 100%)',
  },
  driverAdvanceSecuredLabel: {
    en: 'Advance Secured on Confirmation',
    mr: 'बुकिंग निश्चित झाल्यावर सुरक्षित आगाऊ रक्कम',
    hi: 'बुकिंग पक्की होने पर सुरक्षित अग्रिम',
  },
  driverDirectBalanceLabel: {
    en: 'Direct Balance from Customer',
    mr: 'ग्राहकाकडून थेट उर्वरित रक्कम',
    hi: 'ग्राहक से सीधे शेष राशि',
  },
  driverCommissionLabel: {
    en: 'Platform Commission',
    mr: 'प्लॅटफॉर्म कमिशन',
    hi: 'प्लेटफ़ॉर्म कमीशन',
  },
  driverTotalReceivedLabel: {
    en: 'Total You Receive',
    mr: 'तुम्हाला मिळणारी एकूण रक्कम',
    hi: 'आपको मिलने वाली कुल राशि',
  },
  reportFeePaidByCustomerNote: {
    en: 'On bookings with the {total} deposit, the {fee} platform fee is paid by the customer and is not cut from your fare.',
    mr: '{total} ठेवीच्या बुकिंगमध्ये {fee} प्लॅटफॉर्म शुल्क ग्राहक भरतो; ते तुमच्या भाड्यातून कापले जात नाही.',
    hi: '{total} जमा वाली बुकिंग में {fee} प्लेटफ़ॉर्म शुल्क ग्राहक देता है; यह आपके किराए से नहीं काटा जाता।',
  },
  meterPlatformFeeLabel: {
    en: 'Platform Convenience Fee ({fee}, paid upfront)',
    mr: 'प्लॅटफॉर्म सुविधा शुल्क ({fee}, आधीच भरले)',
    hi: 'प्लेटफ़ॉर्म सुविधा शुल्क ({fee}, पहले ही चुकाया)',
  },
  meterNotDeducted: {
    en: 'Not deducted',
    mr: 'वजा नाही',
    hi: 'घटाया नहीं गया',
  },
  adminDepositFixedNote: {
    en: 'The confirmation deposit is fixed at {total}: {advance} driver advance + {fee} platform fee.',
    mr: 'निश्चिती ठेव {total} निश्चित आहे: {advance} चालक आगाऊ + {fee} प्लॅटफॉर्म शुल्क.',
    hi: 'पुष्टिकरण जमा {total} तय है: {advance} ड्राइवर अग्रिम + {fee} प्लेटफ़ॉर्म शुल्क।',
  },
  // V2.5 Task 3: two-phase chat & confirmed terms lock
  chatTripChat: {
    en: 'Trip Chat',
    mr: 'ट्रिप चॅट',
    hi: 'ट्रिप चैट',
  },
  chatViewHistory: {
    en: 'View Chat History',
    mr: 'जुने चॅट पाहा',
    hi: 'पुरानी चैट देखें',
  },
  chatHistoryTitle: {
    en: 'Chat History',
    mr: 'चॅट इतिहास',
    hi: 'चैट इतिहास',
  },
  chatCoordinationIntro: {
    en: 'Terms are locked. Use this chat to arrange pickup, gate and arrival details.',
    mr: 'अटी लॉक झाल्या आहेत. पिकअप, गेट आणि पोहोचण्याची वेळ ठरवण्यासाठी हे चॅट वापरा.',
    hi: 'शर्तें लॉक हो चुकी हैं। पिकअप, गेट और पहुंचने का समय तय करने के लिए इस चैट का उपयोग करें।',
  },
  chatTermsTitle: {
    en: 'Confirmed Terms (Locked)',
    mr: 'निश्चित अटी (लॉक)',
    hi: 'तय शर्तें (लॉक)',
  },
  chatTermsFare: {
    en: 'Confirmed Fare',
    mr: 'निश्चित भाडे',
    hi: 'तय किराया',
  },
  chatTermsFareExtended: {
    en: 'Confirmed Fare (with extension)',
    mr: 'निश्चित भाडे (वाढीव ट्रिपसह)',
    hi: 'तय किराया (बढ़ी हुई ट्रिप सहित)',
  },
  chatTermsAdvancePaid: {
    en: 'Advance Paid',
    mr: 'दिलेली आगाऊ रक्कम',
    hi: 'दिया गया अग्रिम',
  },
  chatTermsAdvanceDue: {
    en: 'Advance (payment pending)',
    mr: 'आगाऊ रक्कम (पेमेंट बाकी)',
    hi: 'अग्रिम (भुगतान बाकी)',
  },
  chatTermsBalance: {
    en: 'Balance Due to Driver After Trip',
    mr: 'ट्रिपनंतर चालकाला देय रक्कम',
    hi: 'ट्रिप के बाद ड्राइवर को देय राशि',
  },
  chatTermsExtendLink: {
    en: 'Need extra days/hours? Open Trip Extension & Meter',
    mr: 'जास्त दिवस/तास हवे आहेत? ट्रिप एक्स्टेंशन व मीटर उघडा',
    hi: 'अतिरिक्त दिन/घंटे चाहिए? ट्रिप एक्सटेंशन व मीटर खोलें',
  },
  chatTermsLockedNotice: {
    en: 'Terms locked. This chat is now for trip coordination only.',
    mr: 'अटी लॉक झाल्या. हे चॅट आता फक्त ट्रिपच्या समन्वयासाठी आहे.',
    hi: 'शर्तें लॉक हो गईं। यह चैट अब केवल ट्रिप समन्वय के लिए है।',
  },
  chatOfferSuperseded: {
    en: 'Superseded — terms locked',
    mr: 'रद्द — अटी लॉक झाल्या',
    hi: 'अमान्य — शर्तें लॉक',
  },
  chatOfferClosed: {
    en: 'Offer closed',
    mr: 'ऑफर बंद झाली',
    hi: 'ऑफ़र बंद',
  },
  chatClosedNotice: {
    en: 'This trip is closed. The chat is kept as a read-only record.',
    mr: 'ही ट्रिप बंद झाली आहे. चॅट फक्त वाचण्यासाठी जतन केले आहे.',
    hi: 'यह ट्रिप बंद हो चुकी है। चैट केवल पढ़ने के लिए सुरक्षित है।',
  },
  chatNegotiationLockedError: {
    en: 'Fare offers are closed for this booking. The agreed terms can no longer be changed in chat.',
    mr: 'या बुकिंगसाठी भाड्याच्या ऑफर बंद झाल्या आहेत. ठरलेल्या अटी आता चॅटमध्ये बदलता येणार नाहीत.',
    hi: 'इस बुकिंग के लिए किराये के ऑफ़र बंद हो चुके हैं। तय शर्तें अब चैट में नहीं बदली जा सकतीं।',
  },
  chatQuickRepliesLabel: {
    en: 'Quick replies',
    mr: 'झटपट उत्तरे',
    hi: 'त्वरित उत्तर',
  },
  chatQr_customerParkedGate: {
    en: 'Car is parked at the main gate',
    mr: 'गाडी मुख्य गेटजवळ उभी आहे',
    hi: 'गाड़ी मुख्य गेट पर खड़ी है',
  },
  chatQr_customerCarColour: {
    en: 'White/silver car — please call on arrival',
    mr: 'पांढरी/सिल्व्हर गाडी — पोहोचल्यावर कृपया कॉल करा',
    hi: 'सफेद/सिल्वर गाड़ी — पहुंचने पर कृपया कॉल करें',
  },
  chatQr_customerAskEta: {
    en: 'What is your current ETA?',
    mr: 'तुम्ही किती वेळात पोहोचाल?',
    hi: 'आप कितनी देर में पहुंचेंगे?',
  },
  chatQr_customerBringLicence: {
    en: 'Please bring Driving Licence for pickup check',
    mr: 'पिकअप तपासणीसाठी कृपया ड्रायव्हिंग लायसन्स आणा',
    hi: 'पिकअप जांच के लिए कृपया ड्राइविंग लाइसेंस लाएं',
  },
  chatQr_driverOnMyWay: {
    en: 'On my way — arriving in ~15 mins',
    mr: 'वाटेत आहे — सुमारे 15 मिनिटांत पोहोचेन',
    hi: 'रास्ते में हूं — लगभग 15 मिनट में पहुंचना होगा',
  },
  chatQr_driverReached: {
    en: 'Reached pickup point',
    mr: 'मी पिकअप ठिकाणी आहे',
    hi: 'मैं पिकअप पॉइंट पर हूं',
  },
  chatQr_driverAskGate: {
    en: 'Please share exact gate/landmark',
    mr: 'कृपया नेमके गेट/खूण सांगा',
    hi: 'कृपया सही गेट/लैंडमार्क बताएं',
  },
  chatQr_driverReadyOtp: {
    en: 'Ready for Start-Trip OTP & handover check',
    mr: 'स्टार्ट-ट्रिप OTP आणि हँडओव्हर तपासणीसाठी तयार',
    hi: 'स्टार्ट-ट्रिप OTP और हैंडओवर जांच के लिए तैयार',
  },

  // V2.5 Task 4: Safety Suite & two-sided pre-trip handover
  photoPrepareFailedTitle: {
    en: 'Photo not saved',
    mr: 'फोटो जतन झाला नाही',
    hi: 'फोटो सेव नहीं हुई',
  },
  photoPrepareFailedBody: {
    en: 'We could not make this photo small enough to save. Please take it again.',
    mr: 'हा फोटो जतन करण्याइतका लहान करता आला नाही. कृपया पुन्हा काढा.',
    hi: 'यह फोटो सेव करने लायक छोटी नहीं हो पाई। कृपया दोबारा लें।',
  },
  ptModalTitle: {
    en: 'Pre-Trip Handover',
    mr: 'ट्रिपपूर्व हँडओव्हर',
    hi: 'ट्रिप से पहले हैंडओवर',
  },
  ptModalSubtitle: {
    en: 'Complete each step. The customer checks these details before the trip starts.',
    mr: 'प्रत्येक पायरी पूर्ण करा. सहल सुरू होण्यापूर्वी ग्राहक हे तपशील तपासतो.',
    hi: 'हर चरण पूरा करें। यात्रा शुरू होने से पहले ग्राहक ये विवरण जांचता है।',
  },
  ptSelfieTitle: {
    en: 'Live driver selfie',
    mr: 'ड्रायव्हरचा लाइव्ह सेल्फी',
    hi: 'ड्राइवर की लाइव सेल्फी',
  },
  ptSelfieHint: {
    en: 'Use the front camera with your face clearly visible. Gallery photos are not accepted.',
    mr: 'चेहरा स्पष्ट दिसेल असा फ्रंट कॅमेऱ्याने फोटो काढा. गॅलरीतील फोटो स्वीकारले जात नाहीत.',
    hi: 'फ्रंट कैमरे से चेहरा साफ दिखाते हुए फोटो लें। गैलरी की फोटो स्वीकार नहीं होतीं।',
  },
  ptSelfieBtn: {
    en: 'Take live selfie',
    mr: 'लाइव्ह सेल्फी काढा',
    hi: 'लाइव सेल्फी लें',
  },
  ptDashboardTitle: {
    en: 'Dashboard & fuel photo',
    mr: 'डॅशबोर्ड आणि इंधनाचा फोटो',
    hi: 'डैशबोर्ड और ईंधन की फोटो',
  },
  ptDashboardHint: {
    en: 'Turn the ignition on and take a close-up showing the odometer, fuel level and any warning lights.',
    mr: 'इग्निशन चालू करून ओडोमीटर, इंधन पातळी आणि वॉर्निंग लाइट्स दिसतील असा जवळून फोटो काढा.',
    hi: 'इग्निशन चालू करके ओडोमीटर, ईंधन स्तर और वार्निंग लाइट दिखाती हुई पास से फोटो लें।',
  },
  ptDashboardBtn: {
    en: 'Add dashboard photo',
    mr: 'डॅशबोर्ड फोटो जोडा',
    hi: 'डैशबोर्ड फोटो जोड़ें',
  },
  ptExteriorTitle: {
    en: 'Exterior photos (optional)',
    mr: 'बाहेरील फोटो (ऐच्छिक)',
    hi: 'बाहरी फोटो (वैकल्पिक)',
  },
  ptExteriorHint: {
    en: 'Kept on this phone as your own record.',
    mr: 'तुमच्या नोंदीसाठी या फोनवरच जतन केले जातात.',
    hi: 'आपके रिकॉर्ड के लिए इसी फोन पर रखी जाती हैं।',
  },
  ptConditionTitle: {
    en: 'Car condition',
    mr: 'कारची स्थिती',
    hi: 'कार की स्थिति',
  },
  ptConditionNone: {
    en: 'No visible exterior scratches/dents',
    mr: 'बाहेरून ओरखडे/डेंट दिसत नाहीत',
    hi: 'बाहर कोई खरोंच/डेंट नहीं दिख रहा',
  },
  ptConditionMarks: {
    en: 'Pre-existing marks noted',
    mr: 'आधीपासूनच्या खुणा नोंदवल्या',
    hi: 'पहले से मौजूद निशान दर्ज किए',
  },
  ptMarksNotePlaceholder: {
    en: 'Where are the marks? E.g. scratch on rear left door',
    mr: 'खुणा कुठे आहेत? उदा. मागील डाव्या दरवाजावर ओरखडा',
    hi: 'निशान कहां हैं? जैसे पीछे बाएं दरवाजे पर खरोंच',
  },
  ptMarksPhotoBtn: {
    en: 'Add close-up photo (optional)',
    mr: 'जवळून फोटो जोडा (ऐच्छिक)',
    hi: 'पास से फोटो जोड़ें (वैकल्पिक)',
  },
  ptEssentialsTitle: {
    en: 'Vehicle essentials',
    mr: 'वाहनातील आवश्यक गोष्टी',
    hi: 'वाहन की जरूरी चीजें',
  },
  ptEssentialsHint: {
    en: 'Tap each item you have checked. Documents are required to start.',
    mr: 'तपासलेल्या प्रत्येक गोष्टीवर टॅप करा. सुरू करण्यासाठी कागदपत्रे आवश्यक आहेत.',
    hi: 'जांची हुई हर चीज पर टैप करें। शुरू करने के लिए दस्तावेज जरूरी हैं।',
  },
  ptEssentialDocs: {
    en: 'Valid RC / Insurance / PUC in car',
    mr: 'वैध RC / विमा / PUC कारमध्ये आहे',
    hi: 'वैध RC / बीमा / PUC कार में है',
  },
  ptEssentialFastag: {
    en: 'FASTag active',
    mr: 'FASTag सक्रिय आहे',
    hi: 'FASTag चालू है',
  },
  ptEssentialSpare: {
    en: 'Spare wheel & jack present',
    mr: 'स्पेअर व्हील आणि जॅक आहे',
    hi: 'स्पेयर व्हील और जैक मौजूद है',
  },
  ptFastagHighway: {
    en: 'Highway trip',
    mr: 'हायवे ट्रिप',
    hi: 'हाईवे ट्रिप',
  },
  ptStatusConfirmed: {
    en: 'Confirmed',
    mr: 'तपासले',
    hi: 'पुष्टि हुई',
  },
  ptStatusNotConfirmed: {
    en: 'Not confirmed',
    mr: 'तपासले नाही',
    hi: 'पुष्टि नहीं हुई',
  },
  ptSubmitBtn: {
    en: 'Submit & Request Start',
    mr: 'सबमिट करा आणि सुरू करण्याची विनंती करा',
    hi: 'सबमिट करें और शुरू करने का अनुरोध करें',
  },
  ptErrSelfie: {
    en: 'Take a live selfie to continue.',
    mr: 'पुढे जाण्यासाठी लाइव्ह सेल्फी काढा.',
    hi: 'आगे बढ़ने के लिए लाइव सेल्फी लें।',
  },
  ptErrDashboard: {
    en: 'Add a photo of the dashboard and fuel gauge.',
    mr: 'डॅशबोर्ड आणि इंधन गेजचा फोटो जोडा.',
    hi: 'डैशबोर्ड और फ्यूल गेज की फोटो जोड़ें।',
  },
  ptErrOdometer: {
    en: 'Enter the starting odometer in whole kilometres.',
    mr: 'सुरुवातीचे ओडोमीटर पूर्ण किलोमीटरमध्ये टाका.',
    hi: 'शुरुआती ओडोमीटर पूरे किलोमीटर में दर्ज करें।',
  },
  ptErrCondition: {
    en: 'Choose the car\'s exterior condition.',
    mr: 'कारची बाहेरील स्थिती निवडा.',
    hi: 'कार की बाहरी स्थिति चुनें।',
  },
  ptErrMarksNote: {
    en: 'Describe the pre-existing marks.',
    mr: 'आधीपासूनच्या खुणांचे वर्णन करा.',
    hi: 'पहले से मौजूद निशानों का विवरण दें।',
  },
  ptErrEssentials: {
    en: 'Complete the vehicle essentials check.',
    mr: 'वाहनातील आवश्यक गोष्टींची तपासणी पूर्ण करा.',
    hi: 'वाहन की जरूरी चीजों की जांच पूरी करें।',
  },
  ptErrDocuments: {
    en: 'Confirm that valid RC, Insurance and PUC are in the car.',
    mr: 'वैध RC, विमा आणि PUC कारमध्ये असल्याची खात्री करा.',
    hi: 'पुष्टि करें कि वैध RC, बीमा और PUC कार में हैं।',
  },
  ptErrPhotoSize: {
    en: 'A photo is too large to save. Please take it again.',
    mr: 'एक फोटो जतन करण्यासाठी खूप मोठा आहे. कृपया पुन्हा काढा.',
    hi: 'एक फोटो सेव करने के लिए बहुत बड़ी है। कृपया दोबारा लें।',
  },
  ptGateTitle: {
    en: 'Pre-trip handover details',
    mr: 'ट्रिपपूर्व हँडओव्हर तपशील',
    hi: 'ट्रिप से पहले के हैंडओवर विवरण',
  },
  ptGateBody: {
    en: 'Submitted by your driver. Check them against your car.',
    mr: 'तुमच्या ड्रायव्हरने सबमिट केले. तुमच्या कारशी पडताळून पहा.',
    hi: 'आपके ड्राइवर ने सबमिट किए। अपनी कार से मिलाकर जांचें।',
  },
  ptGateConfirmBtn: {
    en: 'Confirm Handover Details',
    mr: 'हँडओव्हर तपशीलांची पुष्टी करा',
    hi: 'हैंडओवर विवरण की पुष्टि करें',
  },
  ptGateCheckHint: {
    en: 'I have checked the driver, photos, odometer and car condition.',
    mr: 'मी ड्रायव्हर, फोटो, ओडोमीटर आणि कारची स्थिती तपासली आहे.',
    hi: 'मैंने ड्राइवर, फोटो, ओडोमीटर और कार की स्थिति जांच ली है।',
  },
  ptGateStartHint: {
    en: 'Confirm the handover details above to start the trip.',
    mr: 'ट्रिप सुरू करण्यासाठी वरील हँडओव्हर तपशीलांची पुष्टी करा.',
    hi: 'ट्रिप शुरू करने के लिए ऊपर दिए हैंडओवर विवरण की पुष्टि करें।',
  },
  ptGateLockedAt: {
    en: 'Confirmed by both sides at {time}',
    mr: 'दोन्ही बाजूंनी {time} वाजता पुष्टी केली',
    hi: 'दोनों पक्षों ने {time} बजे पुष्टि की',
  },
  ptGateConfirmFailed: {
    en: 'Could not confirm the handover details. Please try again.',
    mr: 'हँडओव्हर तपशीलांची पुष्टी करता आली नाही. कृपया पुन्हा प्रयत्न करा.',
    hi: 'हैंडओवर विवरण की पुष्टि नहीं हो सकी। कृपया दोबारा कोशिश करें।',
  },
  idVerifyTitle: {
    en: 'Is this {name}?',
    mr: 'हे {name} आहेत का?',
    hi: 'क्या यह {name} हैं?',
  },
  idVerifyBody: {
    en: 'Compare both photos with the person at the wheel.',
    mr: 'दोन्ही फोटो गाडी चालवणाऱ्या व्यक्तीशी पडताळून पहा.',
    hi: 'दोनों फोटो को गाड़ी चलाने वाले व्यक्ति से मिलाएं।',
  },
  idProfilePhoto: {
    en: 'Profile photo',
    mr: 'प्रोफाइल फोटो',
    hi: 'प्रोफाइल फोटो',
  },
  idVerifiedProfilePhoto: {
    en: 'Verified profile photo',
    mr: 'सत्यापित प्रोफाइल फोटो',
    hi: 'सत्यापित प्रोफाइल फोटो',
  },
  idNoProfilePhoto: {
    en: 'No profile photo',
    mr: 'प्रोफाइल फोटो नाही',
    hi: 'प्रोफाइल फोटो नहीं है',
  },
  idLiveSelfie: {
    en: 'Live start-trip selfie',
    mr: 'ट्रिप सुरू करतानाचा लाइव्ह सेल्फी',
    hi: 'ट्रिप शुरू करते समय की लाइव सेल्फी',
  },
  safeArrivalTitle: {
    en: 'Reached safely?',
    mr: 'सुरक्षित पोहोचलात?',
    hi: 'सुरक्षित पहुंच गए?',
  },
  safeArrivalBody: {
    en: 'Optional. Lets the customer know you have arrived.',
    mr: 'ऐच्छिक. तुम्ही पोहोचल्याचे ग्राहकाला कळते.',
    hi: 'वैकल्पिक। ग्राहक को पता चलता है कि आप पहुंच गए हैं।',
  },
  safeArrivalBodyHighlight: {
    en: 'Late-night or long-distance trip. Check in once you have arrived.',
    mr: 'रात्री उशिराची किंवा लांबची ट्रिप. पोहोचल्यावर चेक-इन करा.',
    hi: 'देर रात या लंबी दूरी की ट्रिप। पहुंचने पर चेक-इन करें।',
  },
  safeArrivalBtn: {
    en: 'Reached Safely — Check In',
    mr: 'सुरक्षित पोहोचलो — चेक-इन करा',
    hi: 'सुरक्षित पहुंचे — चेक-इन करें',
  },
  safeArrivalDoneAt: {
    en: 'Safe arrival checked in at {time}',
    mr: '{time} वाजता सुरक्षित पोहोचल्याचे चेक-इन',
    hi: '{time} बजे सुरक्षित पहुंचने का चेक-इन',
  },
  safeArrivalFailed: {
    en: 'Could not save the check-in. Please try again.',
    mr: 'चेक-इन जतन करता आले नाही. कृपया पुन्हा प्रयत्न करा.',
    hi: 'चेक-इन सेव नहीं हो सका। कृपया दोबारा कोशिश करें।',
  },
  notif_safe_arrival_title: {
    en: 'Driver Reached Safely',
    mr: 'ड्रायव्हर सुरक्षित पोहोचले',
    hi: 'ड्राइवर सुरक्षित पहुंचे',
  },
  notif_safe_arrival_body: {
    en: 'Your driver checked in as safely arrived.',
    mr: 'तुमच्या ड्रायव्हरने सुरक्षित पोहोचल्याचे चेक-इन केले.',
    hi: 'आपके ड्राइवर ने सुरक्षित पहुंचने का चेक-इन किया।',
  },
  cmpTitle: {
    en: 'Dashboard & fuel: start vs end',
    mr: 'डॅशबोर्ड आणि इंधन: सुरुवात विरुद्ध शेवट',
    hi: 'डैशबोर्ड और ईंधन: शुरुआत बनाम अंत',
  },
  cmpStart: {
    en: 'Start',
    mr: 'सुरुवात',
    hi: 'शुरुआत',
  },
  cmpEnd: {
    en: 'End',
    mr: 'शेवट',
    hi: 'अंत',
  },
  cmpKmLine: {
    en: '{start} km → {end} km · Driven {driven} km',
    mr: '{start} किमी → {end} किमी · चालवले {driven} किमी',
    hi: '{start} किमी → {end} किमी · चली {driven} किमी',
  },
  cmpMarksNote: {
    en: 'Marks noted before the trip: {note}',
    mr: 'ट्रिपपूर्वी नोंदवलेल्या खुणा: {note}',
    hi: 'ट्रिप से पहले दर्ज निशान: {note}',
  },
  ecSectionLabel: {
    en: 'Safety',
    mr: 'सुरक्षितता',
    hi: 'सुरक्षा',
  },
  ecTitle: {
    en: 'Default Emergency Contact',
    mr: 'डीफॉल्ट आपत्कालीन संपर्क',
    hi: 'डिफ़ॉल्ट आपातकालीन संपर्क',
  },
  ecSubtitle: {
    en: 'Share your trip with this person in one tap when it starts.',
    mr: 'ट्रिप सुरू झाल्यावर एका टॅपमध्ये या व्यक्तीसोबत शेअर करा.',
    hi: 'ट्रिप शुरू होने पर एक टैप में इस व्यक्ति के साथ शेयर करें।',
  },
  ecAddBtn: {
    en: 'Add contact',
    mr: 'संपर्क जोडा',
    hi: 'संपर्क जोड़ें',
  },
  ecEditBtn: {
    en: 'Edit',
    mr: 'बदला',
    hi: 'बदलें',
  },
  ecRemoveBtn: {
    en: 'Remove',
    mr: 'काढून टाका',
    hi: 'हटाएं',
  },
  ecRemoveTitle: {
    en: 'Remove emergency contact?',
    mr: 'आपत्कालीन संपर्क काढायचा?',
    hi: 'आपातकालीन संपर्क हटाएं?',
  },
  ecRemoveBody: {
    en: 'You will not see the one-tap share on your next trips.',
    mr: 'पुढील ट्रिपमध्ये एका टॅपचे शेअर दिसणार नाही.',
    hi: 'अगली ट्रिप में एक टैप वाला शेयर नहीं दिखेगा।',
  },
  ecNameLabel: {
    en: 'Name',
    mr: 'नाव',
    hi: 'नाम',
  },
  ecPhoneLabel: {
    en: 'Mobile / WhatsApp number',
    mr: 'मोबाइल / WhatsApp नंबर',
    hi: 'मोबाइल / WhatsApp नंबर',
  },
  ecSaveBtn: {
    en: 'Save contact',
    mr: 'संपर्क जतन करा',
    hi: 'संपर्क सेव करें',
  },
  ecSaveFailed: {
    en: 'Could not update the emergency contact. Please try again.',
    mr: 'आपत्कालीन संपर्क अपडेट करता आला नाही. कृपया पुन्हा प्रयत्न करा.',
    hi: 'आपातकालीन संपर्क अपडेट नहीं हो सका। कृपया दोबारा कोशिश करें।',
  },
  ecErrName: {
    en: 'Enter a name.',
    mr: 'नाव टाका.',
    hi: 'नाम दर्ज करें।',
  },
  ecErrPhone: {
    en: 'Enter a valid 10-digit Indian mobile number.',
    mr: 'वैध 10-अंकी भारतीय मोबाइल नंबर टाका.',
    hi: 'मान्य 10 अंकों का भारतीय मोबाइल नंबर दर्ज करें।',
  },
  ecShareTitle: {
    en: 'Let someone know you are on the way',
    mr: 'तुम्ही प्रवासात आहात हे कोणालातरी कळवा',
    hi: 'किसी को बताएं कि आप सफर में हैं',
  },
  ecShareBody: {
    en: 'Sends driver, car, start time and your live location link.',
    mr: 'ड्रायव्हर, कार, सुरू झालेली वेळ आणि तुमची लाइव्ह लोकेशन लिंक पाठवते.',
    hi: 'ड्राइवर, कार, शुरू होने का समय और आपकी लाइव लोकेशन लिंक भेजता है।',
  },
  ecShareBtn: {
    en: 'Share Trip with {name} on WhatsApp',
    mr: 'WhatsApp वर {name} सोबत ट्रिप शेअर करा',
    hi: 'WhatsApp पर {name} के साथ ट्रिप शेयर करें',
  },
  ecShareAddShortcut: {
    en: 'Add Default Emergency Contact in Profile',
    mr: 'प्रोफाइलमध्ये डीफॉल्ट आपत्कालीन संपर्क जोडा',
    hi: 'प्रोफाइल में डिफ़ॉल्ट आपातकालीन संपर्क जोड़ें',
  },
  ecShareOpenFailed: {
    en: 'Could not open WhatsApp.',
    mr: 'WhatsApp उघडता आले नाही.',
    hi: 'WhatsApp नहीं खुल सका।',
  },
  ecShareNoGpsTitle: {
    en: 'Live location unavailable',
    mr: 'लाइव्ह लोकेशन उपलब्ध नाही',
    hi: 'लाइव लोकेशन उपलब्ध नहीं है',
  },
  ecShareNoGpsBody: {
    en: 'The live tracking link could not be created. Check location permission and internet, or share without it.',
    mr: 'लाइव्ह ट्रॅकिंग लिंक तयार करता आली नाही. लोकेशन परवानगी आणि इंटरनेट तपासा किंवा त्याशिवाय शेअर करा.',
    hi: 'लाइव ट्रैकिंग लिंक नहीं बन सकी। लोकेशन अनुमति और इंटरनेट जांचें या इसके बिना शेयर करें।',
  },
  ecShareWithoutGpsBtn: {
    en: 'Share without it',
    mr: 'त्याशिवाय शेअर करा',
    hi: 'इसके बिना शेयर करें',
  },
  ecMsgIntro: {
    en: 'Hi {value}, my Spare Driver trip has started.',
    mr: 'नमस्कार {value}, माझी Spare Driver ट्रिप सुरू झाली आहे.',
    hi: 'नमस्ते {value}, मेरी Spare Driver ट्रिप शुरू हो गई है।',
  },
  ecMsgDriver: {
    en: 'Driver: {value}',
    mr: 'ड्रायव्हर: {value}',
    hi: 'ड्राइवर: {value}',
  },
  ecMsgCar: {
    en: 'Car: {value}',
    mr: 'कार: {value}',
    hi: 'कार: {value}',
  },
  ecMsgStarted: {
    en: 'Started: {value}',
    mr: 'सुरू झाली: {value}',
    hi: 'शुरू हुई: {value}',
  },
  ecMsgTrack: {
    en: 'Track live: {value}',
    mr: 'लाइव्ह ट्रॅक करा: {value}',
    hi: 'लाइव ट्रैक करें: {value}',
  },
  ogCardTitle: {
    en: 'Unlock Outstation trips',
    mr: 'बाह्यगाव ट्रिप अनलॉक करा',
    hi: 'आउटस्टेशन ट्रिप अनलॉक करें',
  },
  ogProgressTrips: {
    en: '{count}/{required} local trips',
    mr: '{count}/{required} लोकल ट्रिप',
    hi: '{count}/{required} लोकल ट्रिप',
  },
  ogProgressReviews: {
    en: '{count}/{required} reviews',
    mr: '{count}/{required} रिव्ह्यू',
    hi: '{count}/{required} रिव्यू',
  },
  ogNoRating: {
    en: 'No rating yet',
    mr: 'अजून रेटिंग नाही',
    hi: 'अभी कोई रेटिंग नहीं',
  },
  ogStillNeeded: {
    en: 'To unlock {rate}+/day Outstation trips, you still need: {needs}.',
    mr: '{rate}+/दिवस बाह्यगाव ट्रिप अनलॉक करण्यासाठी अजून हवे: {needs}.',
    hi: '{rate}+/दिन आउटस्टेशन ट्रिप अनलॉक करने के लिए अभी चाहिए: {needs}।',
  },
  ogNeedTrip: {
    en: '1 more local trip',
    mr: 'आणखी 1 लोकल ट्रिप',
    hi: '1 और लोकल ट्रिप',
  },
  ogNeedTrips: {
    en: '{count} more local trips',
    mr: 'आणखी {count} लोकल ट्रिप',
    hi: '{count} और लोकल ट्रिप',
  },
  ogNeedReview: {
    en: '1 more customer review',
    mr: 'आणखी 1 ग्राहक रिव्ह्यू',
    hi: '1 और ग्राहक रिव्यू',
  },
  ogNeedReviews: {
    en: '{count} more customer reviews',
    mr: 'आणखी {count} ग्राहक रिव्ह्यू',
    hi: '{count} और ग्राहक रिव्यू',
  },
  ogNeedRating: {
    en: 'an average rating of {rating} or higher',
    mr: 'किमान {rating} सरासरी रेटिंग',
    hi: 'कम से कम {rating} औसत रेटिंग',
  },
  ogShortTripNote: {
    en: 'Trips under 4 hours do not count.',
    mr: '4 तासांपेक्षा कमी वेळेच्या ट्रिप मोजल्या जात नाहीत.',
    hi: '4 घंटे से कम की ट्रिप नहीं गिनी जातीं।',
  },
  ogClearedBadge: {
    en: 'Outstation Cleared',
    mr: 'बाह्यगावसाठी मंजूर',
    hi: 'आउटस्टेशन के लिए मंज़ूर',
  },
  ogClearedBody: {
    en: 'You can take Outstation trips from {rate}+/day.',
    mr: 'तुम्ही {rate}+/दिवस दराच्या बाह्यगाव ट्रिप घेऊ शकता.',
    hi: 'आप {rate}+/दिन की आउटस्टेशन ट्रिप ले सकते हैं।',
  },
  ogClearedFastTrack: {
    en: 'Approved by Admin as an experienced highway driver.',
    mr: 'अनुभवी हायवे चालक म्हणून अ‍ॅडमिनने मंजूर केले.',
    hi: 'अनुभवी हाईवे ड्राइवर के रूप में एडमिन ने मंज़ूर किया।',
  },
  ogFilterPill: {
    en: 'Showing Outstation-Cleared drivers only',
    mr: 'फक्त बाह्यगावसाठी मंजूर चालक दाखवत आहे',
    hi: 'केवल आउटस्टेशन के लिए मंज़ूर ड्राइवर दिखाए जा रहे हैं',
  },
  ogNoDriversTitle: {
    en: 'No Outstation-Cleared drivers found',
    mr: 'बाह्यगावसाठी मंजूर चालक सापडले नाहीत',
    hi: 'आउटस्टेशन के लिए मंज़ूर ड्राइवर नहीं मिले',
  },
  ogNoDriversBody: {
    en: 'Try another date, time or pickup area.',
    mr: 'दुसरी तारीख, वेळ किंवा पिकअप भाग वापरून पहा.',
    hi: 'दूसरी तारीख, समय या पिकअप क्षेत्र आज़माएँ।',
  },
  ogAcceptLocked: {
    en: 'Outstation trips are still locked for you. See what is left on your home screen.',
    mr: 'बाह्यगाव ट्रिप तुमच्यासाठी अजून लॉक आहेत. काय बाकी आहे ते होम स्क्रीनवर पहा.',
    hi: 'आउटस्टेशन ट्रिप अभी आपके लिए लॉक हैं। क्या बाकी है, यह होम स्क्रीन पर देखें।',
  },
  ogDriverLocked: {
    en: 'This driver is not cleared for Outstation trips yet. Please choose an Outstation-Cleared driver.',
    mr: 'हा चालक अजून बाह्यगाव ट्रिपसाठी मंजूर नाही. कृपया बाह्यगावसाठी मंजूर चालक निवडा.',
    hi: 'यह ड्राइवर अभी आउटस्टेशन ट्रिप के लिए मंज़ूर नहीं है। कृपया आउटस्टेशन के लिए मंज़ूर ड्राइवर चुनें।',
  },
  ogAdminTitle: {
    en: 'Veteran Outstation Fast-Track',
    mr: 'अनुभवी चालक बाह्यगाव फास्ट-ट्रॅक',
    hi: 'अनुभवी ड्राइवर आउटस्टेशन फास्ट-ट्रैक',
  },
  ogAdminBody: {
    en: 'For experienced highway drivers, e.g. 3+ years on a commercial licence. Unlocks Outstation without the trip, rating and review requirements.',
    mr: 'अनुभवी हायवे चालकांसाठी, उदा. 3+ वर्षे व्यावसायिक परवाना. ट्रिप, रेटिंग आणि रिव्ह्यूच्या अटींशिवाय बाह्यगाव अनलॉक होते.',
    hi: 'अनुभवी हाईवे ड्राइवरों के लिए, जैसे 3+ साल का कमर्शियल लाइसेंस। ट्रिप, रेटिंग और रिव्यू की शर्तों के बिना आउटस्टेशन अनलॉक होता है।',
  },
  ogAdminOnTitle: {
    en: 'Turn on fast-track?',
    mr: 'फास्ट-ट्रॅक सुरू करायचे?',
    hi: 'फास्ट-ट्रैक चालू करें?',
  },
  ogAdminOnBody: {
    en: '{name} will be able to take Outstation trips right away.',
    mr: '{name} लगेच बाह्यगाव ट्रिप घेऊ शकतील.',
    hi: '{name} तुरंत आउटस्टेशन ट्रिप ले सकेंगे।',
  },
  ogAdminOffTitle: {
    en: 'Turn off fast-track?',
    mr: 'फास्ट-ट्रॅक बंद करायचे?',
    hi: 'फास्ट-ट्रैक बंद करें?',
  },
  ogAdminOffBody: {
    en: '{name} will need to meet the trip, rating and review requirements.',
    mr: '{name} यांना ट्रिप, रेटिंग आणि रिव्ह्यूच्या अटी पूर्ण कराव्या लागतील.',
    hi: '{name} को ट्रिप, रेटिंग और रिव्यू की शर्तें पूरी करनी होंगी।',
  },
  ogAdminLocked: {
    en: 'Outstation locked',
    mr: 'बाह्यगाव लॉक आहे',
    hi: 'आउटस्टेशन लॉक है',
  },
  ogAdminSaveFailed: {
    en: 'Could not update fast-track. Please try again.',
    mr: 'फास्ट-ट्रॅक अपडेट झाले नाही. कृपया पुन्हा प्रयत्न करा.',
    hi: 'फास्ट-ट्रैक अपडेट नहीं हुआ। कृपया फिर कोशिश करें।',
  },
  ctSectionTitle: {
    en: 'Account Verification & Trust Badges',
    mr: 'खाते पडताळणी आणि विश्वास बॅज',
    hi: 'खाता सत्यापन और भरोसा बैज',
  },
  ctPhone: {
    en: 'Phone Verified',
    mr: 'फोन सत्यापित',
    hi: 'फ़ोन सत्यापित',
  },
  ctOwner: {
    en: 'Verified Owner',
    mr: 'सत्यापित मालक',
    hi: 'सत्यापित मालिक',
  },
  ctRegular: {
    en: 'Trusted Regular',
    mr: 'विश्वासू नियमित ग्राहक',
    hi: 'भरोसेमंद नियमित ग्राहक',
  },
  ctLevel: {
    en: 'Level {level}',
    mr: 'स्तर {level}',
    hi: 'स्तर {level}',
  },
  ctPhoneBody: {
    en: 'Your mobile number was verified at sign-up.',
    mr: 'नोंदणी करताना तुमचा मोबाइल नंबर सत्यापित झाला.',
    hi: 'पंजीकरण के समय आपका मोबाइल नंबर सत्यापित हुआ।',
  },
  ctPhoneMissing: {
    en: 'No verified mobile number on this account.',
    mr: 'या खात्यावर सत्यापित मोबाइल नंबर नाही.',
    hi: 'इस खाते पर सत्यापित मोबाइल नंबर नहीं है।',
  },
  ctOwnerBody: {
    en: 'Optional. Upload one clear photo of your Vehicle RC or Driving Licence.',
    mr: 'ऐच्छिक. तुमच्या वाहन RC किंवा ड्रायव्हिंग लायसन्सचा एक स्पष्ट फोटो अपलोड करा.',
    hi: 'वैकल्पिक। अपने वाहन RC या ड्राइविंग लाइसेंस की एक साफ़ फ़ोटो अपलोड करें।',
  },
  ctOwnerPending: {
    en: 'Admin is reviewing your document.',
    mr: 'अ‍ॅडमिन तुमचे कागदपत्र तपासत आहे.',
    hi: 'एडमिन आपके दस्तावेज़ की जाँच कर रहा है।',
  },
  ctOwnerApproved: {
    en: 'Drivers see this badge on all your requests.',
    mr: 'तुमच्या सर्व विनंत्यांवर चालकांना हा बॅज दिसतो.',
    hi: 'आपके सभी अनुरोधों पर ड्राइवरों को यह बैज दिखता है।',
  },
  ctOwnerRejected: {
    en: 'Not approved: {reason}',
    mr: 'मंजूर झाले नाही: {reason}',
    hi: 'मंज़ूर नहीं हुआ: {reason}',
  },
  ctNoAadhaar: {
    en: 'No Aadhaar required. Please do not upload it.',
    mr: 'आधारची गरज नाही. कृपया ते अपलोड करू नका.',
    hi: 'आधार की ज़रूरत नहीं। कृपया इसे अपलोड न करें।',
  },
  ctPrivacyNote: {
    en: 'Only you and Admin can see this photo.',
    mr: 'हा फोटो फक्त तुम्ही आणि अ‍ॅडमिन पाहू शकता.',
    hi: 'यह फ़ोटो केवल आप और एडमिन देख सकते हैं।',
  },
  ctUploadBtn: {
    en: 'Upload RC or Licence',
    mr: 'RC किंवा लायसन्स अपलोड करा',
    hi: 'RC या लाइसेंस अपलोड करें',
  },
  ctReuploadBtn: {
    en: 'Upload again',
    mr: 'पुन्हा अपलोड करा',
    hi: 'फिर से अपलोड करें',
  },
  ctDocTypeLabel: {
    en: 'Document',
    mr: 'कागदपत्र',
    hi: 'दस्तावेज़',
  },
  ctDoc_vehicle_rc: {
    en: 'Vehicle RC',
    mr: 'वाहन RC',
    hi: 'वाहन RC',
  },
  ctDoc_driving_licence: {
    en: 'Driving Licence',
    mr: 'ड्रायव्हिंग लायसन्स',
    hi: 'ड्राइविंग लाइसेंस',
  },
  ctAddPhoto: {
    en: 'Add photo',
    mr: 'फोटो जोडा',
    hi: 'फ़ोटो जोड़ें',
  },
  ctChangePhoto: {
    en: 'Change photo',
    mr: 'फोटो बदला',
    hi: 'फ़ोटो बदलें',
  },
  ctSubmitBtn: {
    en: 'Submit for review',
    mr: 'तपासणीसाठी पाठवा',
    hi: 'जाँच के लिए भेजें',
  },
  ctSubmitFailed: {
    en: 'Could not submit the document. Please try again.',
    mr: 'कागदपत्र पाठवता आले नाही. कृपया पुन्हा प्रयत्न करा.',
    hi: 'दस्तावेज़ नहीं भेजा जा सका। कृपया फिर कोशिश करें।',
  },
  ctPlateOptional: {
    en: 'Car number (optional)',
    mr: 'कार नंबर (ऐच्छिक)',
    hi: 'कार नंबर (वैकल्पिक)',
  },
  ctRegularBody: {
    en: '{trips}/{minTrips} completed trips · Driver rating {rating} (needs {minRating})',
    mr: '{trips}/{minTrips} पूर्ण ट्रिप · चालकांचे रेटिंग {rating} ({minRating} हवे)',
    hi: '{trips}/{minTrips} पूरी ट्रिप · ड्राइवर रेटिंग {rating} ({minRating} चाहिए)',
  },
  ctRegularEarned: {
    en: 'Earned through your completed trips and driver ratings.',
    mr: 'तुमच्या पूर्ण ट्रिप आणि चालकांच्या रेटिंगमुळे मिळाला.',
    hi: 'आपकी पूरी ट्रिप और ड्राइवर रेटिंग से मिला।',
  },
  ctPillEarned: {
    en: 'Active',
    mr: 'सक्रिय',
    hi: 'सक्रिय',
  },
  ctPillPending: {
    en: 'In review',
    mr: 'तपासणीत',
    hi: 'जाँच में',
  },
  ctPillRejected: {
    en: 'Rejected',
    mr: 'नाकारले',
    hi: 'अस्वीकृत',
  },
  ctPillNotYet: {
    en: 'Not yet',
    mr: 'अजून नाही',
    hi: 'अभी नहीं',
  },
  garageTitle: {
    en: 'My Garage',
    mr: 'माझे गॅरेज',
    hi: 'मेरा गैराज',
  },
  garageSub: {
    en: 'Save your cars and fill in booking details with one tap.',
    mr: 'तुमच्या कार जतन करा आणि एका टॅपमध्ये बुकिंग तपशील भरा.',
    hi: 'अपनी कारें सहेजें और एक टैप में बुकिंग विवरण भरें।',
  },
  garageAddBtn: {
    en: 'Add car',
    mr: 'कार जोडा',
    hi: 'कार जोड़ें',
  },
  garageEditTitle: {
    en: 'Edit car',
    mr: 'कार संपादित करा',
    hi: 'कार संपादित करें',
  },
  garageModelLabel: {
    en: 'Car model',
    mr: 'कार मॉडेल',
    hi: 'कार मॉडल',
  },
  garageFuelLabel: {
    en: 'Fuel type',
    mr: 'इंधन प्रकार',
    hi: 'ईंधन का प्रकार',
  },
  garagePickupLabel: {
    en: 'Default pickup area (optional)',
    mr: 'डीफॉल्ट पिकअप भाग (ऐच्छिक)',
    hi: 'डिफ़ॉल्ट पिकअप क्षेत्र (वैकल्पिक)',
  },
  garageDefaultPill: {
    en: 'Default',
    mr: 'डीफॉल्ट',
    hi: 'डिफ़ॉल्ट',
  },
  garageSetDefaultBtn: {
    en: 'Set as default',
    mr: 'डीफॉल्ट करा',
    hi: 'डिफ़ॉल्ट बनाएँ',
  },
  garageEditBtn: {
    en: 'Edit',
    mr: 'संपादित करा',
    hi: 'संपादित करें',
  },
  garageDeleteBtn: {
    en: 'Delete',
    mr: 'हटवा',
    hi: 'हटाएँ',
  },
  garageDeleteTitle: {
    en: 'Delete this car?',
    mr: 'ही कार हटवायची?',
    hi: 'यह कार हटाएँ?',
  },
  garageDeleteBody: {
    en: '{car} will be removed from My Garage.',
    mr: '{car} माझ्या गॅरेजमधून हटवली जाईल.',
    hi: '{car} मेरे गैराज से हटा दी जाएगी।',
  },
  garageSaveFailed: {
    en: 'Could not save My Garage. Please try again.',
    mr: 'गॅरेज जतन झाले नाही. कृपया पुन्हा प्रयत्न करा.',
    hi: 'गैराज सहेजा नहीं गया। कृपया फिर कोशिश करें।',
  },
  garageFromTitle: {
    en: 'From My Garage',
    mr: 'माझ्या गॅरेजमधून',
    hi: 'मेरे गैराज से',
  },
  garageErrModel: {
    en: 'Enter the car model (up to 60 characters).',
    mr: 'कार मॉडेल टाका (जास्तीत जास्त 60 अक्षरे).',
    hi: 'कार मॉडल दर्ज करें (अधिकतम 60 अक्षर)।',
  },
  garageErrPlate: {
    en: 'Enter a valid car number, e.g. MH 09 AB 1234.',
    mr: 'योग्य कार नंबर टाका, उदा. MH 09 AB 1234.',
    hi: 'सही कार नंबर दर्ज करें, जैसे MH 09 AB 1234।',
  },
  garageErrOptions: {
    en: 'Choose the fuel, transmission and vehicle type.',
    mr: 'इंधन, ट्रान्समिशन आणि वाहन प्रकार निवडा.',
    hi: 'ईंधन, ट्रांसमिशन और वाहन का प्रकार चुनें।',
  },
  garageErrPickup: {
    en: 'Keep the pickup area under 120 characters.',
    mr: 'पिकअप भाग 120 अक्षरांपेक्षा कमी ठेवा.',
    hi: 'पिकअप क्षेत्र 120 अक्षरों से कम रखें।',
  },
  garageErrFull: {
    en: 'You can save up to 10 cars.',
    mr: 'तुम्ही जास्तीत जास्त 10 कार जतन करू शकता.',
    hi: 'आप अधिकतम 10 कारें सहेज सकते हैं।',
  },
  garageErrDuplicate: {
    en: 'This car number is already in My Garage.',
    mr: 'हा कार नंबर गॅरेजमध्ये आधीच आहे.',
    hi: 'यह कार नंबर गैराज में पहले से है।',
  },
  garageFuel_petrol: {
    en: 'Petrol',
    mr: 'पेट्रोल',
    hi: 'पेट्रोल',
  },
  garageFuel_diesel: {
    en: 'Diesel',
    mr: 'डिझेल',
    hi: 'डीज़ल',
  },
  garageFuel_cng: {
    en: 'CNG',
    mr: 'सीएनजी',
    hi: 'सीएनजी',
  },
  garageFuel_ev: {
    en: 'Electric',
    mr: 'इलेक्ट्रिक',
    hi: 'इलेक्ट्रिक',
  },
  garageFuel_hybrid: {
    en: 'Hybrid',
    mr: 'हायब्रिड',
    hi: 'हाइब्रिड',
  },
  garageType_hatchback: {
    en: 'Hatchback',
    mr: 'हॅचबॅक',
    hi: 'हैचबैक',
  },
  garageType_sedan: {
    en: 'Sedan',
    mr: 'सेडान',
    hi: 'सेडान',
  },
  garageType_suv: {
    en: 'SUV',
    mr: 'एसयूव्ही',
    hi: 'एसयूवी',
  },
  garageType_muv: {
    en: 'MUV',
    mr: 'एमयूव्ही',
    hi: 'एमयूवी',
  },
  garageType_luxury: {
    en: 'Luxury',
    mr: 'लक्झरी',
    hi: 'लग्ज़री',
  },
  carNumberLabel: {
    en: 'Car number',
    mr: 'कार नंबर',
    hi: 'कार नंबर',
  },
  dpSectionTitle: {
    en: 'Booking Defaults',
    mr: 'बुकिंग डीफॉल्ट',
    hi: 'बुकिंग डिफ़ॉल्ट',
  },
  dpLabel: {
    en: 'Default pickup area',
    mr: 'डीफॉल्ट पिकअप भाग',
    hi: 'डिफ़ॉल्ट पिकअप क्षेत्र',
  },
  dpPlaceholder: {
    en: 'e.g. Rajarampuri, Kolhapur',
    mr: 'उदा. राजारामपुरी, कोल्हापूर',
    hi: 'जैसे राजारामपुरी, कोल्हापुर',
  },
  dpSaved: {
    en: 'Default pickup area saved.',
    mr: 'डीफॉल्ट पिकअप भाग जतन झाला.',
    hi: 'डिफ़ॉल्ट पिकअप क्षेत्र सहेजा गया।',
  },
  dpSaveFailed: {
    en: 'Could not save the pickup area. Please try again.',
    mr: 'पिकअप भाग जतन झाला नाही. कृपया पुन्हा प्रयत्न करा.',
    hi: 'पिकअप क्षेत्र सहेजा नहीं गया। कृपया फिर कोशिश करें।',
  },
  dpUseChip: {
    en: 'Use default: {area}',
    mr: 'डीफॉल्ट वापरा: {area}',
    hi: 'डिफ़ॉल्ट इस्तेमाल करें: {area}',
  },
  covTitle: {
    en: 'Customer Owner Verifications',
    mr: 'ग्राहक मालक पडताळणी',
    hi: 'ग्राहक मालिक सत्यापन',
  },
  covPendingCount: {
    en: '{count} waiting',
    mr: '{count} प्रतीक्षेत',
    hi: '{count} प्रतीक्षा में',
  },
  covEmpty: {
    en: 'No documents are waiting for review.',
    mr: 'तपासणीसाठी कोणतेही कागदपत्र नाही.',
    hi: 'जाँच के लिए कोई दस्तावेज़ नहीं है।',
  },
  covLoadFailed: {
    en: 'Could not load the documents. Pull down to retry.',
    mr: 'कागदपत्रे लोड झाली नाहीत. पुन्हा प्रयत्नासाठी खाली ओढा.',
    hi: 'दस्तावेज़ लोड नहीं हुए। फिर कोशिश के लिए नीचे खींचें।',
  },
  covSubmitted: {
    en: 'Submitted {date}',
    mr: '{date} रोजी पाठवले',
    hi: '{date} को भेजा गया',
  },
  covPolicy: {
    en: 'Accept only a Vehicle RC or Driving Licence. Reject any Aadhaar upload.',
    mr: 'फक्त वाहन RC किंवा ड्रायव्हिंग लायसन्स स्वीकारा. आधार अपलोड नाकारा.',
    hi: 'केवल वाहन RC या ड्राइविंग लाइसेंस स्वीकारें। आधार अपलोड अस्वीकार करें।',
  },
  covApproveBtn: {
    en: 'Approve',
    mr: 'मंजूर करा',
    hi: 'मंज़ूर करें',
  },
  covRejectBtn: {
    en: 'Reject',
    mr: 'नाकारा',
    hi: 'अस्वीकार करें',
  },
  covApproveTitle: {
    en: 'Approve this document?',
    mr: 'हे कागदपत्र मंजूर करायचे?',
    hi: 'यह दस्तावेज़ मंज़ूर करें?',
  },
  covApproveBody: {
    en: '{name} will get the Verified Owner badge.',
    mr: '{name} यांना सत्यापित मालक बॅज मिळेल.',
    hi: '{name} को सत्यापित मालिक बैज मिलेगा।',
  },
  covRejectTitle: {
    en: 'Why is it rejected?',
    mr: 'नाकारण्याचे कारण काय?',
    hi: 'अस्वीकार करने का कारण क्या है?',
  },
  covRejectSub: {
    en: 'The customer sees this reason and can upload again.',
    mr: 'ग्राहकाला हे कारण दिसते आणि ते पुन्हा अपलोड करू शकतात.',
    hi: 'ग्राहक को यह कारण दिखता है और वे फिर अपलोड कर सकते हैं।',
  },
  covReasonLabel: {
    en: 'Reason',
    mr: 'कारण',
    hi: 'कारण',
  },
  covReasonBlurry: {
    en: 'Photo is blurry or unreadable',
    mr: 'फोटो अस्पष्ट आहे किंवा वाचता येत नाही',
    hi: 'फ़ोटो धुंधली है या पढ़ी नहीं जा सकती',
  },
  covReasonWrongDoc: {
    en: 'Not a Vehicle RC or Driving Licence',
    mr: 'वाहन RC किंवा ड्रायव्हिंग लायसन्स नाही',
    hi: 'वाहन RC या ड्राइविंग लाइसेंस नहीं है',
  },
  covReasonExpired: {
    en: 'Document has expired',
    mr: 'कागदपत्राची मुदत संपली आहे',
    hi: 'दस्तावेज़ की वैधता समाप्त हो गई है',
  },
  covReasonShort: {
    en: 'Enter a reason of at least 5 characters.',
    mr: 'किमान 5 अक्षरांचे कारण टाका.',
    hi: 'कम से कम 5 अक्षरों का कारण दर्ज करें।',
  },
  covActionFailed: {
    en: 'Could not save the decision. Please try again.',
    mr: 'निर्णय जतन झाला नाही. कृपया पुन्हा प्रयत्न करा.',
    hi: 'निर्णय सहेजा नहीं गया। कृपया फिर कोशिश करें।',
  },
  notif_owner_verif_title: {
    en: 'Car Owner Verification',
    mr: 'कार मालक पडताळणी',
    hi: 'कार मालिक सत्यापन',
  },
  notif_owner_verif_approved_body: {
    en: 'Your Verified Owner badge is now active.',
    mr: 'तुमचा सत्यापित मालक बॅज आता सक्रिय आहे.',
    hi: 'आपका सत्यापित मालिक बैज अब सक्रिय है।',
  },
  notif_owner_verif_rejected_body: {
    en: 'Your document was not approved. Reason: {reason}',
    mr: 'तुमचे कागदपत्र मंजूर झाले नाही. कारण: {reason}',
    hi: 'आपका दस्तावेज़ मंज़ूर नहीं हुआ। कारण: {reason}',
  },
  qfTitle: {
    en: 'Quick feedback',
    mr: 'झटपट अभिप्राय',
    hi: 'झटपट प्रतिक्रिया',
  },
  qf_on_time: {
    en: 'On time',
    mr: 'वेळेवर',
    hi: 'समय पर',
  },
  qf_safe_driving: {
    en: 'Safe driving',
    mr: 'सुरक्षित ड्रायव्हिंग',
    hi: 'सुरक्षित ड्राइविंग',
  },
  qf_polite: {
    en: 'Polite',
    mr: 'नम्र',
    hi: 'विनम्र',
  },
  qf_knows_roads: {
    en: 'Knows the roads',
    mr: 'रस्त्यांची माहिती',
    hi: 'रास्तों की जानकारी',
  },
  qfOneLine: {
    en: 'Add one line (optional)',
    mr: 'एक ओळ लिहा (ऐच्छिक)',
    hi: 'एक लाइन लिखें (वैकल्पिक)',
  },
  loyaltyProgress: {
    en: '{count} more trips to unlock {zero} Platform Fee on your {trip}th trip',
    mr: 'तुमच्या {trip} व्या ट्रिपवर {zero} प्लॅटफॉर्म शुल्कासाठी अजून {count} ट्रिप पूर्ण करा',
    hi: 'आपकी {trip}वीं ट्रिप पर {zero} प्लेटफ़ॉर्म शुल्क के लिए {count} और ट्रिप पूरी करें',
  },
  loyaltyProgressOne: {
    en: '1 more trip to unlock {zero} Platform Fee on your {trip}th trip',
    mr: 'तुमच्या {trip} व्या ट्रिपवर {zero} प्लॅटफॉर्म शुल्कासाठी अजून 1 ट्रिप पूर्ण करा',
    hi: 'आपकी {trip}वीं ट्रिप पर {zero} प्लेटफ़ॉर्म शुल्क के लिए 1 और ट्रिप पूरी करें',
  },
  loyaltyUnlocked: {
    en: '{trip}th Trip Reward Unlocked: {fee} Platform Fee Waived!',
    mr: '{trip} व्या ट्रिपचे बक्षीस मिळाले: {fee} प्लॅटफॉर्म शुल्क माफ!',
    hi: '{trip}वीं ट्रिप का इनाम मिला: {fee} प्लेटफ़ॉर्म शुल्क माफ़!',
  },
  loyaltyRewardRow: {
    en: '5th-Trip Loyalty Reward: {fee} Platform Fee Waived (You pay {advance} Driver Advance only)',
    mr: '5 व्या ट्रिपचे लॉयल्टी बक्षीस: {fee} प्लॅटफॉर्म शुल्क माफ (तुम्ही फक्त {advance} चालक आगाऊ रक्कम भरता)',
    hi: '5वीं ट्रिप का लॉयल्टी इनाम: {fee} प्लेटफ़ॉर्म शुल्क माफ़ (आप केवल {advance} ड्राइवर एडवांस देते हैं)',
  },
  loyaltyPolicyBody: {
    en: 'Cancel 8 or more hours before the trip, or within 15 minutes of paying for a same-day booking, and your full {advance} is refunded. If the driver cancels, you also get the full {total} back.',
    mr: 'प्रवासाच्या 8 किंवा अधिक तास आधी, किंवा त्याच दिवशीच्या बुकिंगचे पेमेंट केल्यापासून 15 मिनिटांत रद्द केल्यास संपूर्ण {advance} परत मिळतात. चालकाने रद्द केल्यासही संपूर्ण {total} परत मिळतात.',
    hi: 'यात्रा से 8 या अधिक घंटे पहले, या उसी दिन की बुकिंग के भुगतान के 15 मिनट के भीतर रद्द करने पर पूरे {advance} वापस मिलते हैं। ड्राइवर के रद्द करने पर भी पूरे {total} वापस मिलते हैं।',
  },
  loyaltyChangedMessage: {
    en: 'Your trip count has changed, so the platform fee applies to this booking. The amount shown has been updated; please review it and send again.',
    mr: 'तुमची ट्रिप संख्या बदलली आहे, त्यामुळे या बुकिंगला प्लॅटफॉर्म शुल्क लागू आहे. दाखवलेली रक्कम अद्ययावत केली आहे; कृपया तपासून पुन्हा पाठवा.',
    hi: 'आपकी ट्रिप संख्या बदल गई है, इसलिए इस बुकिंग पर प्लेटफ़ॉर्म शुल्क लागू है। दिखाई गई राशि अपडेट कर दी गई है; कृपया जाँचकर फिर भेजें।',
  },
  ctLoyalRider: {
    en: 'Loyal Rider',
    mr: 'निष्ठावान ग्राहक',
    hi: 'वफ़ादार ग्राहक',
  },
  rebookTitle: {
    en: 'Rebook My Driver',
    mr: 'माझा चालक पुन्हा बुक करा',
    hi: 'मेरा ड्राइवर फिर बुक करें',
  },
  rebookTrips: {
    en: '{count} trips together',
    mr: 'एकत्र {count} ट्रिप',
    hi: 'साथ में {count} ट्रिप',
  },
  rebookTripsOne: {
    en: '1 trip together',
    mr: 'एकत्र 1 ट्रिप',
    hi: 'साथ में 1 ट्रिप',
  },
  rebookTomorrow: {
    en: 'Tomorrow, {date}',
    mr: 'उद्या, {date}',
    hi: 'कल, {date}',
  },
  rebookSaturday: {
    en: 'Saturday, {date}',
    mr: 'शनिवार, {date}',
    hi: 'शनिवार, {date}',
  },
  rebookCta: {
    en: 'Rebook in 2 Taps',
    mr: '2 टॅपमध्ये पुन्हा बुक करा',
    hi: '2 टैप में फिर बुक करें',
  },
  backupTitle: {
    en: 'Priority Backup Driver',
    mr: 'प्राधान्य पर्यायी चालक',
    hi: 'प्राथमिकता बैकअप ड्राइवर',
  },
  backupAssurance: {
    en: 'If your confirmed driver cancels unexpectedly, we help you send the same request to other available drivers right away.',
    mr: 'निश्चित झालेल्या चालकाने अचानक रद्द केल्यास, तीच विनंती लगेच इतर उपलब्ध चालकांना पाठवण्यास आम्ही मदत करतो.',
    hi: 'यदि पक्का किया गया ड्राइवर अचानक रद्द करे, तो हम वही अनुरोध तुरंत अन्य उपलब्ध ड्राइवरों को भेजने में मदद करते हैं।',
  },
  backupCancelledBody: {
    en: 'Your driver cancelled. Your trip details are saved, so just pick another available driver.',
    mr: 'तुमच्या चालकाने रद्द केले. तुमचे ट्रिप तपशील जतन आहेत, फक्त दुसरा उपलब्ध चालक निवडा.',
    hi: 'आपके ड्राइवर ने रद्द कर दिया। आपकी ट्रिप की जानकारी सुरक्षित है, बस दूसरा उपलब्ध ड्राइवर चुनें।',
  },
  backupCta: {
    en: 'Find Priority Backup Driver',
    mr: 'प्राधान्य पर्यायी चालक शोधा',
    hi: 'प्राथमिकता बैकअप ड्राइवर खोजें',
  },
  protectReminderTitle: {
    en: 'Protected because you booked in the app',
    mr: 'अ‍ॅपमध्ये बुक केल्यामुळे संरक्षित',
    hi: 'ऐप में बुक करने से सुरक्षित',
  },
  protectReminderBody: {
    en: 'Live Family GPS, the Locked Overtime Meter, Pre/Post Car Handover Proof and SOS logs only work for in-app bookings.',
    mr: 'लाइव्ह फॅमिली GPS, लॉक केलेले ओव्हरटाइम मीटर, ट्रिपपूर्व/नंतर कार हँडओव्हर पुरावा आणि SOS नोंदी फक्त अ‍ॅपमधील बुकिंगसाठी चालतात.',
    hi: 'लाइव फ़ैमिली GPS, लॉक किया ओवरटाइम मीटर, ट्रिप से पहले/बाद कार हैंडओवर प्रमाण और SOS रिकॉर्ड केवल ऐप की बुकिंग पर काम करते हैं।',
  },
  protectReminderShort: {
    en: 'Family GPS, overtime meter, handover proof and SOS logs apply to in-app bookings only.',
    mr: 'फॅमिली GPS, ओव्हरटाइम मीटर, हँडओव्हर पुरावा आणि SOS नोंदी फक्त अ‍ॅपमधील बुकिंगला लागू.',
    hi: 'फ़ैमिली GPS, ओवरटाइम मीटर, हैंडओवर प्रमाण और SOS रिकॉर्ड केवल ऐप की बुकिंग पर लागू।',
  },
  protectStripTitle: {
    en: 'Every in-app booking is protected',
    mr: 'अ‍ॅपमधील प्रत्येक बुकिंग संरक्षित आहे',
    hi: 'ऐप की हर बुकिंग सुरक्षित है',
  },
  protectPointSelfie: {
    en: 'Verified Driver + Live Start Selfie',
    mr: 'सत्यापित चालक + सुरुवातीची लाइव्ह सेल्फी',
    hi: 'सत्यापित ड्राइवर + शुरुआत की लाइव सेल्फ़ी',
  },
  protectPointMeter: {
    en: '{zero} Night Charges & Locked Overtime Meter',
    mr: '{zero} रात्र शुल्क आणि लॉक केलेले ओव्हरटाइम मीटर',
    hi: '{zero} रात्रि शुल्क और लॉक किया ओवरटाइम मीटर',
  },
  protectPointHandover: {
    en: 'Pre & Post Car Handover Proof',
    mr: 'ट्रिपपूर्व आणि ट्रिपनंतर कार हँडओव्हर पुरावा',
    hi: 'ट्रिप से पहले और बाद कार हैंडओवर प्रमाण',
  },
  protectPointGps: {
    en: 'Live Family GPS Tracking',
    mr: 'कुटुंबासाठी लाइव्ह GPS ट्रॅकिंग',
    hi: 'परिवार के लिए लाइव GPS ट्रैकिंग',
  },
  protectPointFare: {
    en: '100% Fare Goes to Driver (Flat {fee} Platform Fee)',
    mr: '100% भाडे चालकाला मिळते (फक्त {fee} प्लॅटफॉर्म शुल्क)',
    hi: '100% किराया ड्राइवर को मिलता है (केवल {fee} प्लेटफ़ॉर्म शुल्क)',
  },
  passportChip: {
    en: 'Trust Passport',
    mr: 'ट्रस्ट पासपोर्ट',
    hi: 'ट्रस्ट पासपोर्ट',
  },
  passportTitle: {
    en: 'Driver Trust Passport',
    mr: 'चालक ट्रस्ट पासपोर्ट',
    hi: 'ड्राइवर ट्रस्ट पासपोर्ट',
  },
  passportDl: {
    en: 'Commercial DL Verification',
    mr: 'व्यावसायिक वाहन परवाना सत्यापन',
    hi: 'कमर्शियल ड्राइविंग लाइसेंस सत्यापन',
  },
  passportPending: {
    en: 'Pending',
    mr: 'प्रलंबित',
    hi: 'लंबित',
  },
  passportTrips: {
    en: 'Completed In-App Trips',
    mr: 'अ‍ॅपमध्ये पूर्ण झालेल्या ट्रिप',
    hi: 'ऐप में पूरी हुई ट्रिप',
  },
  passportOutstation: {
    en: 'Outstation Status',
    mr: 'बाह्यगाव स्थिती',
    hi: 'आउटस्टेशन स्थिति',
  },
  passportLocal: {
    en: 'Local Specialist',
    mr: 'स्थानिक तज्ज्ञ',
    hi: 'लोकल विशेषज्ञ',
  },
  passportDirectPay: {
    en: '0% Commission Direct-Pay Partner',
    mr: '0% कमिशन थेट-पेमेंट भागीदार',
    hi: '0% कमीशन डायरेक्ट-पे पार्टनर',
  },
  passportDirectPayBody: {
    en: '100% of your fare goes directly to the driver',
    mr: 'तुमचे 100% भाडे थेट चालकाला मिळते',
    hi: 'आपका 100% किराया सीधे ड्राइवर को मिलता है',
  },
  passportSkills: {
    en: 'Skills & Cabin Etiquette',
    mr: 'कौशल्ये आणि केबिन शिष्टाचार',
    hi: 'कौशल और केबिन शिष्टाचार',
  },
  passportSkillsNote: {
    en: 'Skills are declared by the driver. A tick means customers confirmed them after a trip.',
    mr: 'कौशल्ये चालकाने स्वतः नोंदवली आहेत. टिक म्हणजे ग्राहकांनी ट्रिपनंतर ती पुष्टी केली आहे.',
    hi: 'कौशल ड्राइवर ने स्वयं बताए हैं। टिक का अर्थ है कि ग्राहकों ने ट्रिप के बाद उनकी पुष्टि की है।',
  },
  passportLoadFailed: {
    en: 'Trust details could not be loaded. Check your connection and try again.',
    mr: 'विश्वास तपशील लोड झाले नाहीत. इंटरनेट तपासून पुन्हा प्रयत्न करा.',
    hi: 'भरोसे की जानकारी लोड नहीं हुई। इंटरनेट जाँचकर फिर कोशिश करें।',
  },
  bdTitle: {
    en: '0% Commission + Boost Your Earnings',
    mr: '0% कमिशन + तुमची कमाई वाढवा',
    hi: '0% कमीशन + अपनी कमाई बढ़ाएँ',
  },
  bdBody: {
    en: 'Keep 100% of every fare ({zero} commission). Every in-app trip increases your AI Recommendation rank and unlocks higher-paying Outstation & Travel Agency bookings.',
    mr: 'प्रत्येक भाड्याचे 100% तुमचे ({zero} कमिशन). अ‍ॅपमधील प्रत्येक ट्रिप तुमची AI शिफारस रँक वाढवते आणि जास्त कमाईच्या बाह्यगाव व ट्रॅव्हल एजन्सी बुकिंग अनलॉक करते.',
    hi: 'हर किराए का 100% आपका ({zero} कमीशन)। ऐप की हर ट्रिप आपकी AI सिफ़ारिश रैंक बढ़ाती है और ज़्यादा कमाई वाली आउटस्टेशन व ट्रैवल एजेंसी बुकिंग अनलॉक करती है।',
  },
  bdRecentTrips: {
    en: 'Trips completed in the last 30 days: {count} (repeat customers count too)',
    mr: 'मागील 30 दिवसांत पूर्ण ट्रिप: {count} (पुन्हा येणारे ग्राहकही मोजले जातात)',
    hi: 'पिछले 30 दिनों में पूरी ट्रिप: {count} (दोबारा आने वाले ग्राहक भी गिने जाते हैं)',
  },
  bdSpotlightTitle: {
    en: 'AI Recommended Top-2 Spotlight',
    mr: 'AI शिफारस टॉप-2 स्पॉटलाइट',
    hi: 'AI सिफ़ारिश टॉप-2 स्पॉटलाइट',
  },
  bdSpotlightReady: {
    en: 'Eligible for Top-2 Spotlight',
    mr: 'टॉप-2 स्पॉटलाइटसाठी पात्र',
    hi: 'टॉप-2 स्पॉटलाइट के लिए योग्य',
  },
  bdPoolTitle: {
    en: 'Travel Agency Bulk Pool',
    mr: 'ट्रॅव्हल एजन्सी बल्क पूल',
    hi: 'ट्रैवल एजेंसी बल्क पूल',
  },
  bdPoolReady: {
    en: 'Ready for agency bookings. Completion rate: {rate}%',
    mr: 'एजन्सी बुकिंगसाठी तयार. पूर्णता दर: {rate}%',
    hi: 'एजेंसी बुकिंग के लिए तैयार। पूर्णता दर: {rate}%',
  },
  bdStillNeeded: {
    en: 'Still needed: {needs}',
    mr: 'अजून हवे: {needs}',
    hi: 'अभी चाहिए: {needs}',
  },
  bdGapVerification: {
    en: 'Admin verification',
    mr: 'अ‍ॅडमिन सत्यापन',
    hi: 'एडमिन सत्यापन',
  },
  bdGapRating: {
    en: 'customer rating of {rating} or higher',
    mr: '{rating} किंवा अधिक ग्राहक रेटिंग',
    hi: '{rating} या अधिक ग्राहक रेटिंग',
  },
  bdGapCustomers: {
    en: 'a completed trip with your first customer',
    mr: 'पहिल्या ग्राहकासोबत पूर्ण ट्रिप',
    hi: 'पहले ग्राहक के साथ पूरी ट्रिप',
  },
  bdGapAvailability: {
    en: 'availability turned on',
    mr: 'उपलब्धता चालू करा',
    hi: 'उपलब्धता चालू करें',
  },
  bdGapScore: {
    en: 'more completed trips to raise your AI rank',
    mr: 'AI रँक वाढवण्यासाठी आणखी पूर्ण ट्रिप',
    hi: 'AI रैंक बढ़ाने के लिए और पूरी ट्रिप',
  },
  bdGapReliability: {
    en: 'completion rate {rate}% → {required}%',
    mr: 'पूर्णता दर {rate}% → {required}%',
    hi: 'पूर्णता दर {rate}% → {required}%',
  },
  travelCompanyLabel: {
    en: 'Travel Company',
    mr: 'ट्रॅव्हल कंपनी',
    hi: 'ट्रैवल कंपनी',
  },
  iAmTravelCompany: {
    en: 'I run a Travel Company',
    mr: 'माझी ट्रॅव्हल कंपनी आहे',
    hi: 'मेरी ट्रैवल कंपनी है',
  },
  tcCreateAccount: {
    en: 'Create Travel Company Account',
    mr: 'ट्रॅव्हल कंपनी खाते तयार करा',
    hi: 'ट्रैवल कंपनी खाता बनाएँ',
  },
  tcBenefit1: {
    en: 'Dispatch several cars on the same day',
    mr: 'एकाच दिवशी अनेक गाड्या पाठवा',
    hi: 'एक ही दिन कई गाड़ियाँ भेजें',
  },
  tcBenefit2: {
    en: 'Save your whole fleet and see it on one live board',
    mr: 'तुमचा संपूर्ण ताफा जतन करा आणि एका लाईव्ह बोर्डवर पहा',
    hi: 'अपनी सभी गाड़ियाँ सेव करें और एक लाइव बोर्ड पर देखें',
  },
  tcBenefit3: {
    en: 'No platform fee after 10 completed trips in a month',
    mr: 'महिन्यात 10 पूर्ण ट्रिपनंतर प्लॅटफॉर्म शुल्क नाही',
    hi: 'महीने में 10 पूरी ट्रिप के बाद प्लेटफ़ॉर्म शुल्क नहीं',
  },
  tcCompanyName: {
    en: 'Company Name',
    mr: 'कंपनीचे नाव',
    hi: 'कंपनी का नाम',
  },
  tcCompanyPlaceholder: {
    en: 'e.g. Panchganga Travels',
    mr: 'उदा. पंचगंगा ट्रॅव्हल्स',
    hi: 'जैसे पंचगंगा ट्रैवल्स',
  },
  tcContactName: {
    en: 'Contact Person Name',
    mr: 'संपर्क व्यक्तीचे नाव',
    hi: 'संपर्क व्यक्ति का नाम',
  },
  tcCity: {
    en: 'City / Operating Area',
    mr: 'शहर / कामाचे क्षेत्र',
    hi: 'शहर / कार्य क्षेत्र',
  },
  tcCityPlaceholder: {
    en: 'e.g. Kolhapur',
    mr: 'उदा. कोल्हापूर',
    hi: 'जैसे कोल्हापुर',
  },
  tcFleetSize: {
    en: 'Fleet Size (number of cars)',
    mr: 'ताफ्याचा आकार (गाड्यांची संख्या)',
    hi: 'गाड़ियों की संख्या',
  },
  tcDocLabel: {
    en: 'Business verification document (any one)',
    mr: 'व्यवसाय पडताळणी कागदपत्र (कोणतेही एक)',
    hi: 'व्यवसाय सत्यापन दस्तावेज़ (कोई एक)',
  },
  tcDoc_visiting_card: {
    en: 'Visiting Card',
    mr: 'व्हिजिटिंग कार्ड',
    hi: 'विज़िटिंग कार्ड',
  },
  tcDoc_shop_act_gumasta: {
    en: 'Shop Act / Gumasta',
    mr: 'शॉप अ‍ॅक्ट / गुमास्ता',
    hi: 'शॉप एक्ट / गुमास्ता',
  },
  tcDoc_gst_certificate: {
    en: 'GST Certificate',
    mr: 'GST प्रमाणपत्र',
    hi: 'GST प्रमाणपत्र',
  },
  tcNoAadhaar: {
    en: 'No Aadhaar required.',
    mr: 'आधारची गरज नाही.',
    hi: 'आधार की ज़रूरत नहीं।',
  },
  tcErrCompanyName: {
    en: 'Enter your company name.',
    mr: 'तुमच्या कंपनीचे नाव टाका.',
    hi: 'अपनी कंपनी का नाम दर्ज करें।',
  },
  tcErrContactName: {
    en: 'Enter the contact person\'s name.',
    mr: 'संपर्क व्यक्तीचे नाव टाका.',
    hi: 'संपर्क व्यक्ति का नाम दर्ज करें।',
  },
  tcErrCity: {
    en: 'Enter your city or operating area.',
    mr: 'तुमचे शहर किंवा कामाचे क्षेत्र टाका.',
    hi: 'अपना शहर या कार्य क्षेत्र दर्ज करें।',
  },
  tcErrFleetSize: {
    en: 'Enter how many cars you run (1 or more).',
    mr: 'तुमच्याकडे किती गाड्या आहेत ते टाका (1 किंवा अधिक).',
    hi: 'आपके पास कितनी गाड़ियाँ हैं दर्ज करें (1 या अधिक)।',
  },
  tcErrDocType: {
    en: 'Choose which business document you are uploading.',
    mr: 'तुम्ही कोणते व्यवसाय कागदपत्र अपलोड करत आहात ते निवडा.',
    hi: 'आप कौन सा व्यवसाय दस्तावेज़ अपलोड कर रहे हैं, चुनें।',
  },
  tcErrDocPhoto: {
    en: 'Add a clear photo of your business document.',
    mr: 'तुमच्या व्यवसाय कागदपत्राचा स्पष्ट फोटो जोडा.',
    hi: 'अपने व्यवसाय दस्तावेज़ की साफ़ फ़ोटो जोड़ें।',
  },
  tcPendingTitle: {
    en: 'Verification pending',
    mr: 'पडताळणी प्रलंबित',
    hi: 'सत्यापन लंबित',
  },
  tcPendingBody: {
    en: 'Our admin is reviewing your business document. You can add cars to Fleet Garage now. Dispatch and broadcasts unlock after approval.',
    mr: 'आमचे अ‍ॅडमिन तुमचे व्यवसाय कागदपत्र तपासत आहेत. तुम्ही आताच फ्लीट गॅरेजमध्ये गाड्या जोडू शकता. मंजुरीनंतर डिस्पॅच आणि ब्रॉडकास्ट सुरू होतील.',
    hi: 'हमारे एडमिन आपका व्यवसाय दस्तावेज़ जाँच रहे हैं। आप अभी फ़्लीट गैरेज में गाड़ियाँ जोड़ सकते हैं। मंज़ूरी के बाद डिस्पैच और ब्रॉडकास्ट चालू होंगे।',
  },
  tcRejectedTitle: {
    en: 'Verification not approved',
    mr: 'पडताळणी मंजूर झाली नाही',
    hi: 'सत्यापन मंज़ूर नहीं हुआ',
  },
  tcRejectedBody: {
    en: 'Check the reason in Profile and upload a new document.',
    mr: 'प्रोफाइलमध्ये कारण पहा आणि नवीन कागदपत्र अपलोड करा.',
    hi: 'प्रोफ़ाइल में कारण देखें और नया दस्तावेज़ अपलोड करें।',
  },
  tcRejectedReason: {
    en: 'Reason: {reason}',
    mr: 'कारण: {reason}',
    hi: 'कारण: {reason}',
  },
  tcResubmitBtn: {
    en: 'Upload New Document',
    mr: 'नवीन कागदपत्र अपलोड करा',
    hi: 'नया दस्तावेज़ अपलोड करें',
  },
  tcVerifiedTitle: {
    en: 'Verified Travel Company',
    mr: 'सत्यापित ट्रॅव्हल कंपनी',
    hi: 'सत्यापित ट्रैवल कंपनी',
  },
  tcVerifiedBody: {
    en: 'You can dispatch cars and broadcast multi-car needs.',
    mr: 'तुम्ही गाड्या पाठवू शकता आणि अनेक गाड्यांची गरज ब्रॉडकास्ट करू शकता.',
    hi: 'आप गाड़ियाँ भेज सकते हैं और कई गाड़ियों की ज़रूरत ब्रॉडकास्ट कर सकते हैं।',
  },
  tcDetailsTitle: {
    en: 'Company details',
    mr: 'कंपनीचे तपशील',
    hi: 'कंपनी का विवरण',
  },
  tcTrustedDrivers: {
    en: 'Saved trusted drivers ({count})',
    mr: 'जतन केलेले विश्वासू चालक ({count})',
    hi: 'सेव किए गए भरोसेमंद ड्राइवर ({count})',
  },
  tcTrustedEmpty: {
    en: 'No saved drivers yet. Save a driver from their profile to find them here.',
    mr: 'अजून जतन केलेले चालक नाहीत. चालकाच्या प्रोफाइलमधून त्यांना जतन करा.',
    hi: 'अभी कोई सेव किया ड्राइवर नहीं। ड्राइवर की प्रोफ़ाइल से उन्हें सेव करें।',
  },
  tcCommercialClause: {
    en: 'Travel company clause: Our company alone is responsible for commercial vehicle permits, vehicle and passenger insurance, and passenger compliance for this trip.',
    mr: 'ट्रॅव्हल कंपनी कलम: या ट्रिपसाठी व्यावसायिक वाहन परवाने, वाहन व प्रवासी विमा आणि प्रवाशांसंबंधी नियमांचे पालन याची संपूर्ण जबाबदारी फक्त आमच्या कंपनीची आहे.',
    hi: 'ट्रैवल कंपनी शर्त: इस ट्रिप के लिए कमर्शियल वाहन परमिट, वाहन व यात्री बीमा और यात्रियों से जुड़े नियमों के पालन की पूरी ज़िम्मेदारी केवल हमारी कंपनी की है।',
  },
  tcaTitle: {
    en: 'Travel Company Verifications',
    mr: 'ट्रॅव्हल कंपनी पडताळणी',
    hi: 'ट्रैवल कंपनी सत्यापन',
  },
  tcaPolicy: {
    en: 'Accept only a Visiting Card, Shop Act / Gumasta or GST Certificate that matches the company name. Reject any Aadhaar upload.',
    mr: 'कंपनीच्या नावाशी जुळणारे व्हिजिटिंग कार्ड, शॉप अ‍ॅक्ट / गुमास्ता किंवा GST प्रमाणपत्रच स्वीकारा. आधार अपलोड नाकारा.',
    hi: 'कंपनी के नाम से मेल खाता विज़िटिंग कार्ड, शॉप एक्ट / गुमास्ता या GST प्रमाणपत्र ही स्वीकारें। आधार अपलोड अस्वीकार करें।',
  },
  tcaApproveBody: {
    en: '{name} will be able to dispatch cars and broadcast to drivers.',
    mr: '{name} गाड्या पाठवू शकतील आणि चालकांना ब्रॉडकास्ट करू शकतील.',
    hi: '{name} गाड़ियाँ भेज सकेंगे और ड्राइवरों को ब्रॉडकास्ट कर सकेंगे।',
  },
  tcaRejectSub: {
    en: 'The company sees this reason and can upload again.',
    mr: 'कंपनीला हे कारण दिसते आणि ते पुन्हा अपलोड करू शकतात.',
    hi: 'कंपनी को यह कारण दिखता है और वे फिर अपलोड कर सकते हैं।',
  },
  tcaReasonWrongDoc: {
    en: 'Not an accepted business document',
    mr: 'स्वीकार्य व्यवसाय कागदपत्र नाही',
    hi: 'स्वीकार्य व्यवसाय दस्तावेज़ नहीं है',
  },
  notif_tc_verif_title: {
    en: 'Travel company verification',
    mr: 'ट्रॅव्हल कंपनी पडताळणी',
    hi: 'ट्रैवल कंपनी सत्यापन',
  },
  notif_tc_verif_approved_body: {
    en: 'Your company is verified. You can dispatch cars now.',
    mr: 'तुमची कंपनी सत्यापित झाली. तुम्ही आता गाड्या पाठवू शकता.',
    hi: 'आपकी कंपनी सत्यापित हो गई। अब आप गाड़ियाँ भेज सकते हैं।',
  },
  notif_tc_verif_rejected_body: {
    en: 'Your business document was not approved: {reason}. Upload a new one from Profile.',
    mr: 'तुमचे व्यवसाय कागदपत्र मंजूर झाले नाही: {reason}. प्रोफाइलमधून नवीन अपलोड करा.',
    hi: 'आपका व्यवसाय दस्तावेज़ मंज़ूर नहीं हुआ: {reason}। प्रोफ़ाइल से नया अपलोड करें।',
  },
  navDispatch: {
    en: 'Dispatch',
    mr: 'डिस्पॅच',
    hi: 'डिस्पैच',
  },
  navLedger: {
    en: 'Ledger',
    mr: 'हिशोब',
    hi: 'हिसाब',
  },
  fdDispatchBtn: {
    en: 'Dispatch a Car',
    mr: 'गाडी पाठवा',
    hi: 'गाड़ी भेजें',
  },
  fdBroadcastBtn: {
    en: 'Broadcast Multi-Car Need',
    mr: 'अनेक गाड्यांची गरज ब्रॉडकास्ट करा',
    hi: 'कई गाड़ियों की ज़रूरत ब्रॉडकास्ट करें',
  },
  fdLiveTitle: {
    en: 'Live fleet ({count})',
    mr: 'लाईव्ह ताफा ({count})',
    hi: 'लाइव फ़्लीट ({count})',
  },
  fdEmpty: {
    en: 'No cars are out or awaiting a driver right now.',
    mr: 'सध्या कोणतीही गाडी ट्रिपवर किंवा चालकाच्या प्रतीक्षेत नाही.',
    hi: 'अभी कोई गाड़ी ट्रिप पर या ड्राइवर के इंतज़ार में नहीं है।',
  },
  fdDriver: {
    en: 'Driver',
    mr: 'चालक',
    hi: 'ड्राइवर',
  },
  fdEndClient: {
    en: 'End client',
    mr: 'अंतिम ग्राहक',
    hi: 'अंतिम ग्राहक',
  },
  fdEndClientHint: {
    en: 'End-client details',
    mr: 'अंतिम ग्राहकाचे तपशील',
    hi: 'अंतिम ग्राहक का विवरण',
  },
  fdDates: {
    en: 'Dates',
    mr: 'तारखा',
    hi: 'तारीखें',
  },
  fdGpsOpen: {
    en: 'Open Live GPS',
    mr: 'लाईव्ह GPS उघडा',
    hi: 'लाइव GPS खोलें',
  },
  fdGpsShare: {
    en: 'Share',
    mr: 'शेअर करा',
    hi: 'शेयर करें',
  },
  fdGpsWaiting: {
    en: 'Live GPS not started',
    mr: 'लाईव्ह GPS सुरू नाही',
    hi: 'लाइव GPS शुरू नहीं हुआ',
  },
  fdGpsOffTitle: {
    en: 'Driver is not sharing yet',
    mr: 'चालक अजून लोकेशन शेअर करत नाही',
    hi: 'ड्राइवर अभी लोकेशन शेयर नहीं कर रहा',
  },
  fdGpsOffBody: {
    en: 'The live map opens here once the driver starts live location sharing for this trip.',
    mr: 'चालकाने या ट्रिपसाठी लाईव्ह लोकेशन सुरू केल्यावर नकाशा येथे उघडेल.',
    hi: 'ड्राइवर इस ट्रिप के लिए लाइव लोकेशन शुरू करेगा तो नक्शा यहाँ खुलेगा।',
  },
  fdGpsOpenFailed: {
    en: 'Could not open the live map. Please try again.',
    mr: 'लाईव्ह नकाशा उघडता आला नाही. पुन्हा प्रयत्न करा.',
    hi: 'लाइव नक्शा नहीं खुला। फिर कोशिश करें।',
  },
  fdGpsShareMsg: {
    en: 'Live location of {car}: {url}',
    mr: '{car} चे लाईव्ह लोकेशन: {url}',
    hi: '{car} की लाइव लोकेशन: {url}',
  },
  fdLockedTitle: {
    en: 'Dispatch is locked',
    mr: 'डिस्पॅच लॉक आहे',
    hi: 'डिस्पैच लॉक है',
  },
  fdLockedBody: {
    en: 'You can dispatch cars after our admin approves your business document.',
    mr: 'आमच्या अ‍ॅडमिनने तुमचे व्यवसाय कागदपत्र मंजूर केल्यावर तुम्ही गाड्या पाठवू शकता.',
    hi: 'हमारे एडमिन आपका व्यवसाय दस्तावेज़ मंज़ूर करेंगे, उसके बाद आप गाड़ियाँ भेज सकते हैं।',
  },
  fdSelectCarTitle: {
    en: 'Select Fleet Vehicle',
    mr: 'ताफ्यातील गाडी निवडा',
    hi: 'फ़्लीट की गाड़ी चुनें',
  },
  fdSelectCarBody: {
    en: 'Choose which of your cars this driver will drive.',
    mr: 'हा चालक तुमची कोणती गाडी चालवेल ते निवडा.',
    hi: 'यह ड्राइवर आपकी कौन सी गाड़ी चलाएगा, चुनें।',
  },
  fdBusyTag: {
    en: 'On another trip',
    mr: 'दुसऱ्या ट्रिपवर',
    hi: 'दूसरी ट्रिप पर',
  },
  fdCarBusy: {
    en: 'This car is busy',
    mr: 'ही गाडी व्यस्त आहे',
    hi: 'यह गाड़ी व्यस्त है',
  },
  fdCarBusyMessage: {
    en: 'This car already has an active booking on these dates. Choose another car or other dates.',
    mr: 'या तारखांना या गाडीचे आधीच सक्रिय बुकिंग आहे. दुसरी गाडी किंवा इतर तारखा निवडा.',
    hi: 'इन तारीखों पर इस गाड़ी की पहले से सक्रिय बुकिंग है। दूसरी गाड़ी या अन्य तारीखें चुनें।',
  },
  fdPoolToggle: {
    en: 'Outstation & Bulk Pool',
    mr: 'आउटस्टेशन आणि बल्क पूल',
    hi: 'आउटस्टेशन और बल्क पूल',
  },
  fgTitle: {
    en: 'Fleet Garage',
    mr: 'फ्लीट गॅरेज',
    hi: 'फ़्लीट गैरेज',
  },
  fgSub: {
    en: 'Cars saved: {count}. Add as many as you run.',
    mr: 'जतन केलेल्या गाड्या: {count}. तुमच्या सर्व गाड्या जोडा.',
    hi: 'सेव की गई गाड़ियाँ: {count}। अपनी सभी गाड़ियाँ जोड़ें।',
  },
  fgAddBtn: {
    en: 'Add Car',
    mr: 'गाडी जोडा',
    hi: 'गाड़ी जोड़ें',
  },
  fgEmpty: {
    en: 'No cars saved yet. Add your first car to dispatch it.',
    mr: 'अजून गाडी जतन केलेली नाही. पाठवण्यासाठी पहिली गाडी जोडा.',
    hi: 'अभी कोई गाड़ी सेव नहीं है। भेजने के लिए पहली गाड़ी जोड़ें।',
  },
  fgLoadFailed: {
    en: 'Could not load your cars. Check your internet and open this tab again.',
    mr: 'गाड्या लोड झाल्या नाहीत. इंटरनेट तपासा आणि हा टॅब पुन्हा उघडा.',
    hi: 'गाड़ियाँ लोड नहीं हुईं। इंटरनेट जाँचें और यह टैब फिर खोलें।',
  },
  fgDeleteBusy: {
    en: 'This car has an active booking. You can remove it after the trip ends.',
    mr: 'या गाडीचे सक्रिय बुकिंग आहे. ट्रिप संपल्यानंतर ती काढू शकता.',
    hi: 'इस गाड़ी की सक्रिय बुकिंग है। ट्रिप खत्म होने के बाद इसे हटा सकते हैं।',
  },
  fgNicknameLabel: {
    en: 'Nickname (optional)',
    mr: 'टोपणनाव (ऐच्छिक)',
    hi: 'उपनाम (वैकल्पिक)',
  },
  fgNicknamePlaceholder: {
    en: 'e.g. Airport Innova',
    mr: 'उदा. एअरपोर्ट इनोव्हा',
    hi: 'जैसे एयरपोर्ट इनोवा',
  },
  fbModalTitle: {
    en: 'Broadcast Multi-Car Need',
    mr: 'अनेक गाड्यांची गरज ब्रॉडकास्ट करा',
    hi: 'कई गाड़ियों की ज़रूरत ब्रॉडकास्ट करें',
  },
  fbModalSub: {
    en: 'Interested drivers appear on your Dispatch board.',
    mr: 'इच्छुक चालक तुमच्या डिस्पॅच बोर्डवर दिसतील.',
    hi: 'इच्छुक ड्राइवर आपके डिस्पैच बोर्ड पर दिखेंगे।',
  },
  fbTitleLabel: {
    en: 'Title',
    mr: 'शीर्षक',
    hi: 'शीर्षक',
  },
  fbTitlePlaceholder: {
    en: 'e.g. Wedding convoy to Pune',
    mr: 'उदा. पुण्यासाठी लग्नाचा ताफा',
    hi: 'जैसे पुणे के लिए शादी का काफ़िला',
  },
  fbDriversLabel: {
    en: 'Drivers needed',
    mr: 'हवे असलेले चालक',
    hi: 'ज़रूरी ड्राइवर',
  },
  fbCarsLabel: {
    en: 'Cars',
    mr: 'गाड्या',
    hi: 'गाड़ियाँ',
  },
  fbPickupLabel: {
    en: 'Pickup area',
    mr: 'पिकअप क्षेत्र',
    hi: 'पिकअप क्षेत्र',
  },
  fbDropLabel: {
    en: 'Drop area',
    mr: 'ड्रॉप क्षेत्र',
    hi: 'ड्रॉप क्षेत्र',
  },
  fbNotesLabel: {
    en: 'Notes (optional)',
    mr: 'नोंदी (ऐच्छिक)',
    hi: 'नोट्स (वैकल्पिक)',
  },
  fbAudienceLabel: {
    en: 'Send to',
    mr: 'कोणाला पाठवायचे',
    hi: 'किसे भेजें',
  },
  fbAudience_preferred: {
    en: 'My trusted drivers ({count})',
    mr: 'माझे विश्वासू चालक ({count})',
    hi: 'मेरे भरोसेमंद ड्राइवर ({count})',
  },
  fbAudience_outstation_pool: {
    en: 'Outstation-Cleared drivers',
    mr: 'आउटस्टेशन-मंजूर चालक',
    hi: 'आउटस्टेशन-मंज़ूर ड्राइवर',
  },
  fbPostBtn: {
    en: 'Post Broadcast',
    mr: 'ब्रॉडकास्ट पोस्ट करा',
    hi: 'ब्रॉडकास्ट पोस्ट करें',
  },
  fbPostFailed: {
    en: 'Could not post the broadcast. Please try again.',
    mr: 'ब्रॉडकास्ट पोस्ट झाले नाही. पुन्हा प्रयत्न करा.',
    hi: 'ब्रॉडकास्ट पोस्ट नहीं हुआ। फिर कोशिश करें।',
  },
  fbErrTitle: {
    en: 'Enter a short title.',
    mr: 'एक लहान शीर्षक टाका.',
    hi: 'एक छोटा शीर्षक दर्ज करें।',
  },
  fbErrDrivers: {
    en: 'Enter 1 to 20 drivers and 1 to 20 cars.',
    mr: '1 ते 20 चालक आणि 1 ते 20 गाड्या टाका.',
    hi: '1 से 20 ड्राइवर और 1 से 20 गाड़ियाँ दर्ज करें।',
  },
  fbErrDates: {
    en: 'Choose valid start and end dates.',
    mr: 'योग्य सुरुवात आणि शेवटच्या तारखा निवडा.',
    hi: 'सही शुरू और समाप्ति तारीखें चुनें।',
  },
  fbErrAreas: {
    en: 'Enter the pickup and drop areas.',
    mr: 'पिकअप आणि ड्रॉप क्षेत्र टाका.',
    hi: 'पिकअप और ड्रॉप क्षेत्र दर्ज करें।',
  },
  fbErrTripType: {
    en: 'Choose Local or Outstation.',
    mr: 'लोकल किंवा आउटस्टेशन निवडा.',
    hi: 'लोकल या आउटस्टेशन चुनें।',
  },
  fbErrNoPreferred: {
    en: 'You have no saved drivers yet. Send to Outstation-Cleared drivers instead.',
    mr: 'तुमचे जतन केलेले चालक नाहीत. आउटस्टेशन-मंजूर चालकांना पाठवा.',
    hi: 'आपके सेव किए ड्राइवर नहीं हैं। आउटस्टेशन-मंज़ूर ड्राइवरों को भेजें।',
  },
  fbOpenTitle: {
    en: 'Open broadcasts',
    mr: 'सुरू असलेले ब्रॉडकास्ट',
    hi: 'चालू ब्रॉडकास्ट',
  },
  fbCounts: {
    en: 'Cars: {cars} · Drivers needed: {drivers}',
    mr: 'गाड्या: {cars} · हवे असलेले चालक: {drivers}',
    hi: 'गाड़ियाँ: {cars} · ज़रूरी ड्राइवर: {drivers}',
  },
  fbInterestedCount: {
    en: 'Interested drivers: {count}',
    mr: 'इच्छुक चालक: {count}',
    hi: 'इच्छुक ड्राइवर: {count}',
  },
  fbDispatchToDriver: {
    en: 'Dispatch to Driver',
    mr: 'या चालकाला गाडी द्या',
    hi: 'इस ड्राइवर को गाड़ी दें',
  },
  fbDispatched: {
    en: 'Car assigned for these dates',
    mr: 'या तारखांसाठी गाडी दिली आहे',
    hi: 'इन तारीखों के लिए गाड़ी दी गई है',
  },
  fbCloseTitle: {
    en: 'Close broadcast?',
    mr: 'ब्रॉडकास्ट बंद करायचे?',
    hi: 'ब्रॉडकास्ट बंद करें?',
  },
  fbCloseBody: {
    en: 'Drivers will no longer see it. Bookings already made are not affected.',
    mr: 'चालकांना ते दिसणार नाही. आधी केलेल्या बुकिंगवर परिणाम होणार नाही.',
    hi: 'ड्राइवरों को यह नहीं दिखेगा। पहले की गई बुकिंग पर असर नहीं होगा।',
  },
  fbCloseBtn: {
    en: 'Close Broadcast',
    mr: 'ब्रॉडकास्ट बंद करा',
    hi: 'ब्रॉडकास्ट बंद करें',
  },
  fbCloseFailed: {
    en: 'Could not close the broadcast. Please try again.',
    mr: 'ब्रॉडकास्ट बंद झाले नाही. पुन्हा प्रयत्न करा.',
    hi: 'ब्रॉडकास्ट बंद नहीं हुआ। फिर कोशिश करें।',
  },
  fbDriverTitle: {
    en: 'Fleet partner requirements',
    mr: 'फ्लीट पार्टनरच्या गरजा',
    hi: 'फ़्लीट पार्टनर की ज़रूरतें',
  },
  fbDriverSub: {
    en: 'Travel companies looking for several drivers',
    mr: 'अनेक चालक शोधणाऱ्या ट्रॅव्हल कंपन्या',
    hi: 'कई ड्राइवर ढूँढ रही ट्रैवल कंपनियाँ',
  },
  fbExpressInterest: {
    en: 'Express Interest',
    mr: 'इच्छुक आहे असे कळवा',
    hi: 'रुचि बताएँ',
  },
  fbInterestSent: {
    en: 'Interest sent. The company can now book you.',
    mr: 'तुमची इच्छा कळवली. कंपनी आता तुम्हाला बुक करू शकते.',
    hi: 'आपकी रुचि भेज दी गई। कंपनी अब आपको बुक कर सकती है।',
  },
  fbWithdraw: {
    en: 'Withdraw interest',
    mr: 'इच्छा मागे घ्या',
    hi: 'रुचि वापस लें',
  },
  fbInterestFailed: {
    en: 'Could not update your interest. Please try again.',
    mr: 'तुमची इच्छा अपडेट झाली नाही. पुन्हा प्रयत्न करा.',
    hi: 'आपकी रुचि अपडेट नहीं हुई। फिर कोशिश करें।',
  },
  fpBadge: {
    en: 'Fleet Partner',
    mr: 'फ्लीट पार्टनर',
    hi: 'फ़्लीट पार्टनर',
  },
  fpGpsDisclosure: {
    en: 'When you share live location for this trip, {company} can also see it and forward it to the passenger.',
    mr: 'या ट्रिपसाठी तुम्ही लाईव्ह लोकेशन शेअर केल्यावर {company} ते पाहू शकते आणि प्रवाशाला पाठवू शकते.',
    hi: 'इस ट्रिप के लिए लाइव लोकेशन शेयर करने पर {company} भी उसे देख सकती है और यात्री को भेज सकती है।',
  },
  flPrevMonth: {
    en: 'Previous month',
    mr: 'मागील महिना',
    hi: 'पिछला महीना',
  },
  flNextMonth: {
    en: 'Next month',
    mr: 'पुढील महिना',
    hi: 'अगला महीना',
  },
  flTotalsTitle: {
    en: 'Monthly totals',
    mr: 'महिन्याची एकूण रक्कम',
    hi: 'महीने का कुल',
  },
  flCompletedTrips: {
    en: 'Completed trips',
    mr: 'पूर्ण ट्रिप',
    hi: 'पूरी ट्रिप',
  },
  flTotalAdvances: {
    en: 'Total advances paid',
    mr: 'एकूण दिलेली आगाऊ रक्कम',
    hi: 'कुल दिया गया एडवांस',
  },
  flTotalFees: {
    en: 'Total platform fees',
    mr: 'एकूण प्लॅटफॉर्म शुल्क',
    hi: 'कुल प्लेटफ़ॉर्म शुल्क',
  },
  flFeeSavings: {
    en: 'Fee waiver savings',
    mr: 'शुल्क माफीची बचत',
    hi: 'शुल्क माफ़ी की बचत',
  },
  flTotalBalances: {
    en: 'Total direct driver balances',
    mr: 'चालकांना थेट दिलेली एकूण शिल्लक',
    hi: 'ड्राइवरों को सीधे दिया कुल बैलेंस',
  },
  flTotalSpend: {
    en: 'Total monthly spend',
    mr: 'महिन्याचा एकूण खर्च',
    hi: 'महीने का कुल खर्च',
  },
  flTripFare: {
    en: 'Trip fare',
    mr: 'ट्रिप भाडे',
    hi: 'ट्रिप किराया',
  },
  flAdvancePaid: {
    en: 'Advance paid',
    mr: 'दिलेली आगाऊ रक्कम',
    hi: 'दिया गया एडवांस',
  },
  flPlatformFee: {
    en: 'Platform fee',
    mr: 'प्लॅटफॉर्म शुल्क',
    hi: 'प्लेटफ़ॉर्म शुल्क',
  },
  flFeeWaived: {
    en: '{zero} (Waived)',
    mr: '{zero} (माफ)',
    hi: '{zero} (माफ़)',
  },
  flDriverBalance: {
    en: 'Direct driver balance',
    mr: 'चालकाला थेट शिल्लक',
    hi: 'ड्राइवर को सीधा बैलेंस',
  },
  flEmpty: {
    en: 'No completed trips in this month.',
    mr: 'या महिन्यात पूर्ण ट्रिप नाहीत.',
    hi: 'इस महीने कोई पूरी ट्रिप नहीं।',
  },
  tvProgress: {
    en: '{count}/{target} trips this month. {remaining} more for {zero} Platform Fee.',
    mr: 'या महिन्यात {count}/{target} ट्रिप. {zero} प्लॅटफॉर्म शुल्कासाठी आणखी {remaining}.',
    hi: 'इस महीने {count}/{target} ट्रिप। {zero} प्लेटफ़ॉर्म शुल्क के लिए {remaining} और।',
  },
  tvPerkActive: {
    en: 'Partner Perk Active: {zero} Platform Fee this month!',
    mr: 'पार्टनर लाभ सुरू: या महिन्यात {zero} प्लॅटफॉर्म शुल्क!',
    hi: 'पार्टनर लाभ चालू: इस महीने {zero} प्लेटफ़ॉर्म शुल्क!',
  },
  tvRewardRow: {
    en: 'Fleet Partner Perk: {fee} Platform Fee Waived (You pay {advance} Driver Advance only)',
    mr: 'फ्लीट पार्टनर लाभ: {fee} प्लॅटफॉर्म शुल्क माफ (तुम्ही फक्त {advance} चालक आगाऊ रक्कम भरता)',
    hi: 'फ़्लीट पार्टनर लाभ: {fee} प्लेटफ़ॉर्म शुल्क माफ़ (आप केवल {advance} ड्राइवर एडवांस देते हैं)',
  },
  schedToday: {
    en: 'Today',
    mr: 'आज',
    hi: 'आज',
  },
  schedTomorrow: {
    en: 'Tomorrow',
    mr: 'उद्या',
    hi: 'कल',
  },
  schedWeekend: {
    en: 'Weekend',
    mr: 'वीकेंड',
    hi: 'वीकेंड',
  },
  schedPickDate: {
    en: 'Pick a date',
    mr: 'तारीख निवडा',
    hi: 'तारीख चुनें',
  },
  schedSameDay: {
    en: 'Same-Day',
    mr: 'त्याच दिवशी',
    hi: 'उसी दिन',
  },
  schedCustomTime: {
    en: 'Custom...',
    mr: 'इतर वेळ...',
    hi: 'अन्य समय...',
  },
  schedCurrentEnd: {
    en: 'Current end date',
    mr: 'सध्याची शेवटची तारीख',
    hi: 'मौजूदा अंतिम तारीख',
  },
  fontStyleLabel: {
    en: 'Font style',
    mr: 'फॉन्ट शैली',
    hi: 'फ़ॉन्ट शैली',
  },
  fontModern: {
    en: 'Modern Sans',
    mr: 'मॉडर्न सॅन्स',
    hi: 'मॉडर्न सैन्स',
  },
  fontEditorial: {
    en: 'Classic Serif',
    mr: 'क्लासिक सेरिफ',
    hi: 'क्लासिक सेरिफ़',
  },
  fontTechnical: {
    en: 'Crisp Technical',
    mr: 'क्रिस्प टेक्निकल',
    hi: 'क्रिस्प टेक्निकल',
  },
  textSizeLabel: {
    en: 'Text size',
    mr: 'अक्षरांचा आकार',
    hi: 'टेक्स्ट का आकार',
  },
  textSizeCompact: {
    en: 'Compact',
    mr: 'लहान',
    hi: 'छोटा',
  },
  textSizeStandard: {
    en: 'Standard',
    mr: 'सामान्य',
    hi: 'सामान्य',
  },
  textSizeComfortable: {
    en: 'Comfortable',
    mr: 'मोठा',
    hi: 'बड़ा',
  },
  appearancePreview: {
    en: 'Changes apply across the whole app right away.',
    mr: 'बदल संपूर्ण अ‍ॅपमध्ये लगेच लागू होतात.',
    hi: 'बदलाव पूरे ऐप में तुरंत लागू होते हैं।',
  },
  authTagline: {
    en: 'Verified Freelance Drivers · 0% Commission',
    mr: 'सत्यापित फ्रीलान्स ड्रायव्हर · 0% कमिशन',
    hi: 'सत्यापित फ़्रीलांस ड्राइवर · 0% कमीशन',
  },
  authTrustDl: {
    en: 'Commercial DL Verified',
    mr: 'कमर्शियल DL सत्यापित',
    hi: 'कमर्शियल DL सत्यापित',
  },
  authTrustGps: {
    en: 'Live GPS',
    mr: 'लाइव्ह GPS',
    hi: 'लाइव GPS',
  },
  authTrustFee: {
    en: 'Flat {fee} Fee',
    mr: 'फक्त {fee} शुल्क',
    hi: 'सिर्फ़ {fee} शुल्क',
  },
  profEarningsPricing: {
    en: 'Earnings & Pricing',
    mr: 'कमाई आणि दर',
    hi: 'कमाई और दरें',
  },
  profReputationSkills: {
    en: 'Reputation & Skills',
    mr: 'प्रतिष्ठा आणि कौशल्ये',
    hi: 'प्रतिष्ठा और कौशल',
  },
  profPreferences: {
    en: 'App Preferences',
    mr: 'अ‍ॅप प्राधान्ये',
    hi: 'ऐप प्राथमिकताएं',
  },
  fdOpenBroadcasts: {
    en: 'Open broadcasts',
    mr: 'खुले ब्रॉडकास्ट',
    hi: 'खुले ब्रॉडकास्ट',
  },
  fdActiveCars: {
    en: 'Active cars',
    mr: 'सक्रिय कार',
    hi: 'सक्रिय कारें',
  },
  // UX pass 1: simplified auth and customer flows
  navTrips: {
    en: 'Trips',
    mr: 'सहली',
    hi: 'यात्राएं',
  },
  navDriversTab: {
    en: 'Drivers',
    mr: 'चालक',
    hi: 'चालक',
  },
  uxContinue: {
    en: 'Continue',
    mr: 'पुढे जा',
    hi: 'आगे बढ़ें',
  },
  uxChange: {
    en: 'Change',
    mr: 'बदला',
    hi: 'बदलें',
  },
  uxSeeAll: {
    en: 'See all',
    mr: 'सर्व पहा',
    hi: 'सभी देखें',
  },
  regStepOf: {
    en: 'Step {current} of {total}',
    mr: 'पायरी {current} / {total}',
    hi: 'चरण {current} / {total}',
  },
  regStepContact: {
    en: 'Your name and mobile',
    mr: 'तुमचे नाव आणि मोबाइल',
    hi: 'आपका नाम और मोबाइल',
  },
  regStepDriver: {
    en: 'Your driving experience',
    mr: 'तुमचा वाहन चालवण्याचा अनुभव',
    hi: 'आपका ड्राइविंग अनुभव',
  },
  regStepCompany: {
    en: 'Your company',
    mr: 'तुमची कंपनी',
    hi: 'आपकी कंपनी',
  },
  regStepLogin: {
    en: 'Email and password',
    mr: 'ईमेल आणि पासवर्ड',
    hi: 'ईमेल और पासवर्ड',
  },
  trStepCar: {
    en: 'Your car',
    mr: 'तुमची कार',
    hi: 'आपकी कार',
  },
  trStepRoute: {
    en: 'Pickup and drop',
    mr: 'पिकअप आणि ड्रॉप',
    hi: 'पिकअप और ड्रॉप',
  },
  trStepWhen: {
    en: 'Date and time',
    mr: 'तारीख आणि वेळ',
    hi: 'तारीख और समय',
  },
  trMoreOptions: {
    en: 'More options',
    mr: 'अधिक पर्याय',
    hi: 'और विकल्प',
  },
  trOtherCarBtn: {
    en: 'Use a different car',
    mr: 'दुसरी कार वापरा',
    hi: 'दूसरी कार चुनें',
  },
  trMissing: {
    en: 'Please complete the fields marked in red above.',
    mr: 'कृपया वर लाल रंगात दाखवलेली माहिती पूर्ण करा.',
    hi: 'कृपया ऊपर लाल रंग में दिखाई गई जानकारी पूरी करें।',
  },
  trFoodShort: {
    en: 'Food {amount}/day',
    mr: 'जेवण {amount}/दिवस',
    hi: 'भोजन {amount}/दिन',
  },
  trFoodProvidedShort: {
    en: 'You provide meals',
    mr: 'जेवण तुमच्याकडून',
    hi: 'भोजन आपकी ओर से',
  },
  trGuardianShort: {
    en: 'Someone else is riding',
    mr: 'दुसरी व्यक्ती प्रवास करणार',
    hi: 'कोई और यात्रा करेगा',
  },
  trCarDropShort: {
    en: 'Car drop only',
    mr: 'फक्त कार पोहोचवणे',
    hi: 'सिर्फ़ कार पहुंचाना',
  },
  dcDetails: {
    en: 'Fare and skills',
    mr: 'भाडे आणि कौशल्ये',
    hi: 'किराया और कौशल',
  },
  dpAboutSkills: {
    en: 'About and skills',
    mr: 'माहिती आणि कौशल्ये',
    hi: 'परिचय और कौशल',
  },
  dpShowAllReviews: {
    en: 'Show all {count} reviews',
    mr: 'सर्व {count} पुनरावलोकने पहा',
    hi: 'सभी {count} समीक्षाएं देखें',
  },
  brPassenger: {
    en: 'Passenger',
    mr: 'प्रवासी',
    hi: 'यात्री',
  },
  bdTripDetails: {
    en: 'Trip details',
    mr: 'सहलीचा तपशील',
    hi: 'यात्रा विवरण',
  },
  bdFarePayment: {
    en: 'Fare and payment',
    mr: 'भाडे आणि पेमेंट',
    hi: 'किराया और भुगतान',
  },
  bdHandoverProof: {
    en: 'Driver and handover proof',
    mr: 'चालक आणि कार हस्तांतरण पुरावा',
    hi: 'चालक और कार हैंडओवर प्रमाण',
  },
  bdHelp: {
    en: 'Cancel or get help',
    mr: 'रद्द करा किंवा मदत घ्या',
    hi: 'रद्द करें या मदद लें',
  },
  bdHelpOnly: {
    en: 'Get help',
    mr: 'मदत घ्या',
    hi: 'मदद लें',
  },
  wrMore: {
    en: 'Add more feedback (optional)',
    mr: 'अधिक अभिप्राय द्या (पर्यायी)',
    hi: 'और फ़ीडबैक दें (वैकल्पिक)',
  },
  mdPastTitle: {
    en: 'Booked before',
    mr: 'यापूर्वी बुक केलेले',
    hi: 'पहले बुक किए गए',
  },
  mdEmptyTitle: {
    en: 'No drivers here yet',
    mr: 'अजून कोणतेही चालक नाहीत',
    hi: 'अभी कोई चालक नहीं',
  },
  mdEmptyBody: {
    en: 'Drivers you book or save with the heart appear here, ready to book again.',
    mr: 'तुम्ही बुक केलेले किंवा हार्टने सेव्ह केलेले चालक येथे दिसतील, पुन्हा बुक करण्यासाठी तयार.',
    hi: 'आपके बुक किए या हार्ट से सेव किए गए चालक यहां दिखेंगे, दोबारा बुक करने के लिए तैयार।',
  },
  mdTrustedHint: {
    en: 'Tap the heart on a driver to save them here.',
    mr: 'चालकाला येथे सेव्ह करण्यासाठी हार्टवर टॅप करा.',
    hi: 'चालक को यहां सेव करने के लिए हार्ट पर टैप करें।',
  },
  phBookingGroup: {
    en: 'For booking',
    mr: 'बुकिंगसाठी',
    hi: 'बुकिंग के लिए',
  },
  phSafetyGroup: {
    en: 'Trust and safety',
    mr: 'विश्वास आणि सुरक्षा',
    hi: 'भरोसा और सुरक्षा',
  },
  phAppGroup: {
    en: 'App',
    mr: 'अ‍ॅप',
    hi: 'ऐप',
  },
  phGarageOne: {
    en: '1 car',
    mr: '1 कार',
    hi: '1 कार',
  },
  phGarageCount: {
    en: '{count} cars',
    mr: '{count} कार',
    hi: '{count} कारें',
  },
  phAdd: {
    en: 'Add',
    mr: 'जोडा',
    hi: 'जोड़ें',
  },
  phSaved: {
    en: 'Saved',
    mr: 'सेव्ह केले',
    hi: 'सेव है',
  },
  phSavedCount: {
    en: '{count} saved',
    mr: '{count} सेव्ह',
    hi: '{count} सेव',
  },
  phVerification: {
    en: 'Verification and badges',
    mr: 'पडताळणी आणि बॅज',
    hi: 'सत्यापन और बैज',
  },
  phSafetyRow: {
    en: 'Emergency contacts',
    mr: 'आपत्कालीन संपर्क',
    hi: 'आपातकालीन संपर्क',
  },
  phAppearance: {
    en: 'App appearance',
    mr: 'अ‍ॅपचे स्वरूप',
    hi: 'ऐप का रूप',
  },
  phLoadFailed: {
    en: 'Could not load this. Check your connection and try again.',
    mr: 'माहिती लोड झाली नाही. कनेक्शन तपासून पुन्हा प्रयत्न करा.',
    hi: 'जानकारी लोड नहीं हुई। कनेक्शन जांचकर फिर कोशिश करें।',
  },
  uxRetry: {
    en: 'Try again',
    mr: 'पुन्हा प्रयत्न करा',
    hi: 'फिर कोशिश करें',
  },
  navGarage: {
    en: 'Garage',
    mr: 'गॅरेज',
    hi: 'गैरेज',
  },
  dhAvailableToday: {
    en: 'Available today',
    mr: 'आज उपलब्ध',
    hi: 'आज उपलब्ध',
  },
  dhAvailableOnSub: {
    en: 'Customers can book you for today.',
    mr: 'ग्राहक तुम्हाला आजसाठी बुक करू शकतात.',
    hi: 'ग्राहक आपको आज के लिए बुक कर सकते हैं।',
  },
  dhAvailableOffSub: {
    en: 'You are off for today. Other days are not affected.',
    mr: 'आज तुम्ही सुट्टीवर आहात. इतर दिवसांवर परिणाम नाही.',
    hi: 'आज आप छुट्टी पर हैं। बाकी दिनों पर असर नहीं पड़ेगा।',
  },
  dhOpenCalendar: {
    en: 'My calendar',
    mr: 'माझे कॅलेंडर',
    hi: 'मेरा कैलेंडर',
  },
  dhAvailabilityFailed: {
    en: 'Could not update your availability. Try again.',
    mr: 'उपलब्धता बदलता आली नाही. पुन्हा प्रयत्न करा.',
    hi: 'उपलब्धता बदली नहीं जा सकी। फिर कोशिश करें।',
  },
  dhRequestsWaiting: {
    en: 'Waiting for your reply: {count}',
    mr: 'तुमच्या उत्तराची वाट पाहत आहेत: {count}',
    hi: 'आपके जवाब का इंतज़ार: {count}',
  },
  dhNoRequests: {
    en: 'No requests right now',
    mr: 'सध्या विनंत्या नाहीत',
    hi: 'अभी कोई अनुरोध नहीं',
  },
  dhConvoyOpen: {
    en: 'Convoy broadcasts: {count}',
    mr: 'कॉन्व्हॉय ब्रॉडकास्ट: {count}',
    hi: 'कॉन्वॉय ब्रॉडकास्ट: {count}',
  },
  dhMyRates: {
    en: 'My Rates',
    mr: 'माझे दर',
    hi: 'मेरी दरें',
  },
  dhEarnings: {
    en: 'Earnings',
    mr: 'कमाई',
    hi: 'कमाई',
  },
  bdMoreGoals: {
    en: 'How to earn more',
    mr: 'जास्त कमाई कशी करावी',
    hi: 'ज़्यादा कमाई कैसे करें',
  },
  bdGoalsDone: {
    en: '{done} of {total} goals reached',
    mr: '{total} पैकी {done} उद्दिष्टे पूर्ण',
    hi: '{total} में से {done} लक्ष्य पूरे',
  },
  brTabBookings: {
    en: 'Booking requests',
    mr: 'बुकिंग विनंत्या',
    hi: 'बुकिंग अनुरोध',
  },
  brTabConvoy: {
    en: 'Convoy broadcasts',
    mr: 'कॉन्व्हॉय ब्रॉडकास्ट',
    hi: 'कॉन्वॉय ब्रॉडकास्ट',
  },
  brNoConvoys: {
    en: 'No convoy broadcasts for you right now.',
    mr: 'सध्या तुमच्यासाठी कॉन्व्हॉय ब्रॉडकास्ट नाहीत.',
    hi: 'अभी आपके लिए कोई कॉन्वॉय ब्रॉडकास्ट नहीं है।',
  },
  brConvoyUnverified: {
    en: 'Convoy broadcasts appear here once your verification is approved.',
    mr: 'पडताळणी मंजूर झाल्यावर कॉन्व्हॉय ब्रॉडकास्ट येथे दिसतील.',
    hi: 'सत्यापन मंज़ूर होने पर कॉन्वॉय ब्रॉडकास्ट यहाँ दिखेंगे।',
  },
  rdYouReceive: {
    en: 'You receive',
    mr: 'तुम्हाला मिळणार',
    hi: 'आपको मिलेंगे',
  },
  rdPayoutSplit: {
    en: '{advance} advance + {balance} direct balance · 0% commission',
    mr: '{advance} अ‍ॅडव्हान्स + {balance} थेट शिल्लक · 0% कमिशन',
    hi: '{advance} एडवांस + {balance} सीधे बाकी · 0% कमीशन',
  },
  rdMoreDetails: {
    en: 'More trip details',
    mr: 'सहलीचा अधिक तपशील',
    hi: 'यात्रा की और जानकारी',
  },
  rdFareBreakdown: {
    en: 'Fare breakdown',
    mr: 'भाड्याचा तपशील',
    hi: 'किराये का विवरण',
  },
  rdHaltTitle: {
    en: 'Outstation and halt terms',
    mr: 'आउटस्टेशन आणि मुक्काम अटी',
    hi: 'आउटस्टेशन और ठहराव की शर्तें',
  },
  rdHaltSummary: {
    en: 'Read these before you accept.',
    mr: 'स्वीकारण्यापूर्वी हे वाचा.',
    hi: 'स्वीकार करने से पहले इन्हें पढ़ें।',
  },
  rdAcceptRequest: {
    en: 'Accept Request',
    mr: 'विनंती स्वीकारा',
    hi: 'अनुरोध स्वीकारें',
  },
  baStartTrip: {
    en: 'Start Trip',
    mr: 'सहल सुरू करा',
    hi: 'यात्रा शुरू करें',
  },
  baStartHint: {
    en: 'Ask the customer for the start OTP, then record the car handover.',
    mr: 'ग्राहकाकडून सुरुवातीचा OTP घ्या, नंतर कार हस्तांतरणाची नोंद करा.',
    hi: 'ग्राहक से शुरुआती OTP लें, फिर कार हैंडओवर दर्ज करें।',
  },
  baEndTrip: {
    en: 'End Trip & Handover',
    mr: 'सहल संपवा आणि कार द्या',
    hi: 'यात्रा समाप्त और हैंडओवर',
  },
  baReached: {
    en: 'Reached Safely',
    mr: 'सुरक्षित पोहोचलो',
    hi: 'सुरक्षित पहुंचे',
  },
  baReachedDone: {
    en: 'Arrival sent',
    mr: 'पोहोचल्याचे कळवले',
    hi: 'पहुंचने की सूचना भेजी',
  },
  baShareGps: {
    en: 'Share Live GPS',
    mr: 'लाईव्ह GPS शेअर करा',
    hi: 'लाइव GPS शेयर करें',
  },
  baSettlement: {
    en: 'Your payment',
    mr: 'तुमचे पैसे',
    hi: 'आपका भुगतान',
  },
  baDirectBalance: {
    en: 'Direct from customer (cash or UPI)',
    mr: 'थेट ग्राहकाकडून (रोख किंवा UPI)',
    hi: 'सीधे ग्राहक से (नकद या UPI)',
  },
  baHelp: {
    en: 'Cancel trip',
    mr: 'सहल रद्द करा',
    hi: 'यात्रा रद्द करें',
  },
  baHelpSub: {
    en: 'Only if you cannot do this trip',
    mr: 'ही सहल करणे शक्य नसेल तरच',
    hi: 'सिर्फ़ तब जब आप यह यात्रा न कर सकें',
  },
  baHandoverProof: {
    en: 'Car handover photos',
    mr: 'कार हस्तांतरणाचे फोटो',
    hi: 'कार हैंडओवर की फोटो',
  },
  hoStepOtp: {
    en: 'OTP',
    mr: 'OTP',
    hi: 'OTP',
  },
  hoStepSelfie: {
    en: 'Live Selfie',
    mr: 'लाइव्ह सेल्फी',
    hi: 'लाइव सेल्फी',
  },
  hoStepDashboard: {
    en: 'Dashboard & Odo',
    mr: 'डॅशबोर्ड आणि ओडो',
    hi: 'डैशबोर्ड और ओडो',
  },
  hoStepCondition: {
    en: 'Condition & Essentials',
    mr: 'स्थिती आणि आवश्यक गोष्टी',
    hi: 'स्थिति और ज़रूरी चीज़ें',
  },
  hoStepDone: {
    en: '{step}: done',
    mr: '{step}: पूर्ण',
    hi: '{step}: पूरा',
  },
  hoStepPending: {
    en: '{step}: not done',
    mr: '{step}: बाकी',
    hi: '{step}: बाकी',
  },
  hoStillNeeded: {
    en: 'Still needed: {items}',
    mr: 'अजून बाकी: {items}',
    hi: 'अभी बाकी: {items}',
  },
  hoMissSelfie: {
    en: 'live selfie',
    mr: 'लाइव्ह सेल्फी',
    hi: 'लाइव सेल्फी',
  },
  hoMissDashboard: {
    en: 'dashboard photo',
    mr: 'डॅशबोर्डचा फोटो',
    hi: 'डैशबोर्ड की फोटो',
  },
  hoMissOdometer: {
    en: 'starting odometer',
    mr: 'सुरुवातीचे ओडोमीटर',
    hi: 'शुरुआती ओडोमीटर',
  },
  hoMissCondition: {
    en: 'car condition',
    mr: 'कारची स्थिती',
    hi: 'कार की स्थिति',
  },
  hoMissMarksNote: {
    en: 'note about the marks',
    mr: 'खुणांची नोंद',
    hi: 'निशानों का विवरण',
  },
  hoMissDocuments: {
    en: 'RC, Insurance and PUC check',
    mr: 'RC, विमा आणि PUC तपासणी',
    hi: 'RC, बीमा और PUC की जांच',
  },
  hoMissEndOdo: {
    en: 'ending odometer',
    mr: 'शेवटचे ओडोमीटर',
    hi: 'अंतिम ओडोमीटर',
  },
  hoMissEndPhoto: {
    en: 'ending dashboard photo',
    mr: 'शेवटचा डॅशबोर्ड फोटो',
    hi: 'अंतिम डैशबोर्ड फोटो',
  },
  hoMissDropOtp: {
    en: '4-digit drop-off OTP',
    mr: '4 अंकी ड्रॉप-ऑफ OTP',
    hi: '4 अंकों का ड्रॉप-ऑफ OTP',
  },
  hoMissParking: {
    en: 'parking proof photo',
    mr: 'पार्किंग पुराव्याचा फोटो',
    hi: 'पार्किंग प्रमाण की फोटो',
  },
  hoMissArrivalPhotos: {
    en: 'arrival photos ({count} more)',
    mr: 'पोहोचल्याचे फोटो (आणखी {count})',
    hi: 'पहुंचने की फोटो ({count} और)',
  },
  dpWork: {
    en: 'Work and pricing',
    mr: 'काम आणि दर',
    hi: 'काम और दरें',
  },
  dpReputation: {
    en: 'Reputation',
    mr: 'प्रतिष्ठा',
    hi: 'प्रतिष्ठा',
  },
  dpAccount: {
    en: 'Account and settings',
    mr: 'खाते आणि सेटिंग्ज',
    hi: 'खाता और सेटिंग्स',
  },
  dpRatesSub: {
    en: 'Local {local} · Outstation {outstation}',
    mr: 'लोकल {local} · आउटस्टेशन {outstation}',
    hi: 'लोकल {local} · आउटस्टेशन {outstation}',
  },
  dpSkills: {
    en: 'Driving skills and badges',
    mr: 'ड्रायव्हिंग कौशल्ये आणि बॅज',
    hi: 'ड्राइविंग कौशल और बैज',
  },
  dpActiveCount: {
    en: '{count} active',
    mr: '{count} सक्रिय',
    hi: '{count} सक्रिय',
  },
  dpReviewsBadge: {
    en: '{rating} · {count} reviews',
    mr: '{rating} · {count} पुनरावलोकने',
    hi: '{rating} · {count} समीक्षाएं',
  },
  dpVerification: {
    en: 'Verification',
    mr: 'पडताळणी',
    hi: 'सत्यापन',
  },
  dpUpi: {
    en: 'Payout UPI',
    mr: 'पैसे मिळण्यासाठी UPI',
    hi: 'भुगतान के लिए UPI',
  },
  dpUpiReady: {
    en: 'Ready',
    mr: 'तयार',
    hi: 'तैयार',
  },
  dpUpiLocked: {
    en: 'After verification',
    mr: 'पडताळणीनंतर',
    hi: 'सत्यापन के बाद',
  },
  vuMissPortrait: {
    en: 'portrait photo',
    mr: 'तुमचा फोटो',
    hi: 'आपकी फोटो',
  },
  vuMissDl: {
    en: 'licence number',
    mr: 'परवाना क्रमांक',
    hi: 'लाइसेंस नंबर',
  },
  vuMissExpiry: {
    en: 'licence expiry date',
    mr: 'परवान्याची मुदत',
    hi: 'लाइसेंस की समाप्ति तिथि',
  },
  vuMissClasses: {
    en: 'vehicle classes',
    mr: 'वाहन वर्ग',
    hi: 'वाहन श्रेणी',
  },
  vuMissDlPhoto: {
    en: 'licence photo',
    mr: 'परवान्याचा फोटो',
    hi: 'लाइसेंस की फोटो',
  },
  vuMissGovId: {
    en: 'ID number',
    mr: 'ओळखपत्र क्रमांक',
    hi: 'पहचान पत्र नंबर',
  },
  vuMissGovPhoto: {
    en: 'ID photo',
    mr: 'ओळखपत्राचा फोटो',
    hi: 'पहचान पत्र की फोटो',
  },
  mePaidHow: {
    en: 'How you were paid',
    mr: 'पैसे कसे मिळाले',
    hi: 'भुगतान कैसे मिला',
  },
  fdConvoyBtn: {
    en: 'Convoy Broadcast',
    mr: 'कॉन्व्हॉय ब्रॉडकास्ट',
    hi: 'कॉन्वॉय ब्रॉडकास्ट',
  },
  fdWaiverPill: {
    en: '{count}/{target} trips · {zero} fee at {target}',
    mr: '{count}/{target} सहली · {target} ला {zero} शुल्क',
    hi: '{count}/{target} यात्राएं · {target} पर {zero} शुल्क',
  },
  fdWaiverActive: {
    en: '{zero} Platform Fee active this month',
    mr: 'या महिन्यात {zero} प्लॅटफॉर्म शुल्क सुरू',
    hi: 'इस महीने {zero} प्लेटफ़ॉर्म शुल्क लागू',
  },
  fdLiveGps: {
    en: 'Live GPS',
    mr: 'लाईव्ह GPS',
    hi: 'लाइव GPS',
  },
  fdOpenTrip: {
    en: 'Open Trip',
    mr: 'सहल उघडा',
    hi: 'यात्रा खोलें',
  },
  fdPastTitle: {
    en: 'Past dispatches',
    mr: 'मागील डिस्पॅच',
    hi: 'पिछले डिस्पैच',
  },
  fdPastSummary: {
    en: 'Latest {count}. The Ledger has every completed trip.',
    mr: 'अलीकडील {count}. पूर्ण झालेल्या सर्व सहली हिशोबात आहेत.',
    hi: 'हाल के {count}। पूरी हुई सभी यात्राएं हिसाब में हैं।',
  },
  tcVerificationRow: {
    en: 'Company verification',
    mr: 'कंपनी पडताळणी',
    hi: 'कंपनी सत्यापन',
  },
  tcRejectedShort: {
    en: 'Rejected',
    mr: 'नाकारले',
    hi: 'अस्वीकृत',
  },
  tcTrustedRow: {
    en: 'Saved trusted drivers',
    mr: 'जतन केलेले विश्वासू चालक',
    hi: 'सेव किए भरोसेमंद ड्राइवर',
  },
  ahNeedsReview: {
    en: 'Needs your review',
    mr: 'तुमच्या तपासणीची गरज',
    hi: 'आपकी समीक्षा ज़रूरी',
  },
  ahAllClear: {
    en: 'Nothing is waiting for you.',
    mr: 'तुमच्यासाठी काहीही प्रलंबित नाही.',
    hi: 'आपके लिए कुछ भी लंबित नहीं है।',
  },
  ahDriverQueue: {
    en: 'Driver verifications',
    mr: 'चालक पडताळणी',
    hi: 'ड्राइवर सत्यापन',
  },
  ahCountFailed: {
    en: 'Not loaded',
    mr: 'लोड झाले नाही',
    hi: 'लोड नहीं हुआ',
  },
  ahManage: {
    en: 'Manage',
    mr: 'व्यवस्थापन',
    hi: 'प्रबंधन',
  },
  ahAllBookings: {
    en: 'All bookings',
    mr: 'सर्व बुकिंग',
    hi: 'सभी बुकिंग',
  },
  ahMinRates: {
    en: 'Minimum rate floors',
    mr: 'किमान दर मर्यादा',
    hi: 'न्यूनतम दर सीमा',
  },
  ahSettings: {
    en: 'Settings',
    mr: 'सेटिंग्ज',
    hi: 'सेटिंग्स',
  },
  ahLiveCount: {
    en: 'Live ({count})',
    mr: 'सुरू ({count})',
    hi: 'चालू ({count})',
  },
  ahAllCount: {
    en: 'All ({count})',
    mr: 'सर्व ({count})',
    hi: 'सभी ({count})',
  },
  ahBookingsEmpty: {
    en: 'No bookings here yet.',
    mr: 'येथे अजून बुकिंग नाहीत.',
    hi: 'यहाँ अभी कोई बुकिंग नहीं है।',
  },
  s1LoadFailedTitle: {
    en: 'Could not load this',
    mr: 'माहिती लोड झाली नाही',
    hi: 'जानकारी लोड नहीं हुई',
  },
  s1TripsEmptyTitle: {
    en: 'No trips yet',
    mr: 'अजून ट्रिप नाहीत',
    hi: 'अभी कोई यात्रा नहीं',
  },
  s1TripsEmptyBody: {
    en: 'Tell us your car, route and date. A verified driver comes to you and drives your own car.',
    mr: 'तुमची कार, मार्ग आणि तारीख सांगा. सत्यापित ड्रायव्हर तुमच्याकडे येऊन तुमचीच कार चालवेल.',
    hi: 'अपनी कार, रास्ता और तारीख बताएं। सत्यापित ड्राइवर आपके पास आकर आपकी ही कार चलाएगा।',
  },
  s1TripsEmptyCta: {
    en: 'Book your first driver',
    mr: 'तुमचा पहिला ड्रायव्हर बुक करा',
    hi: 'अपना पहला ड्राइवर बुक करें',
  },
  s1HistoryEmptyBody: {
    en: 'Finished, cancelled and expired trips are kept here with their bills.',
    mr: 'पूर्ण, रद्द आणि मुदत संपलेल्या ट्रिप्स बिलासह येथे राहतात.',
    hi: 'पूरी, रद्द और समय निकल चुकी यात्राएं बिल के साथ यहां रहती हैं।',
  },
  s1GarageHeroTitle: {
    en: 'Your cars, ready to book',
    mr: 'तुमच्या कार, बुकिंगसाठी तयार',
    hi: 'आपकी कारें, बुकिंग के लिए तैयार',
  },
  s1GarageHeroSub: {
    en: 'Saved privately in your account. We fill in the details each time you book.',
    mr: 'तुमच्या खात्यात खाजगीरित्या जतन. प्रत्येक बुकिंगला तपशील आपोआप भरले जातात.',
    hi: 'आपके खाते में निजी रूप से सहेजी गई। हर बुकिंग में विवरण अपने आप भर जाते हैं।',
  },
  s1GarageEmptyTitle: {
    en: 'No cars saved yet',
    mr: 'अजून कार जतन केलेली नाही',
    hi: 'अभी कोई कार सहेजी नहीं गई',
  },
  s1GarageEmptyBody: {
    en: 'Save your car once and skip typing its details next time.',
    mr: 'कार एकदाच जतन करा आणि पुढच्या वेळी तपशील टाइप करणे टाळा.',
    hi: 'कार एक बार सहेजें और अगली बार विवरण टाइप करने से बचें।',
  },
  s1GarageEmptyCta: {
    en: 'Add your car for 1-tap booking',
    mr: '1-टॅप बुकिंगसाठी कार जोडा',
    hi: '1-टैप बुकिंग के लिए कार जोड़ें',
  },
  s1VerifyHeroTitle: {
    en: 'Build trust with drivers',
    mr: 'ड्रायव्हरचा विश्वास मिळवा',
    hi: 'ड्राइवरों का भरोसा पाएं',
  },
  s1VerifyHeroSub: {
    en: 'Each level adds a badge that drivers see on your request.',
    mr: 'प्रत्येक स्तरावर एक बॅज मिळतो, जो ड्रायव्हरला तुमच्या विनंतीवर दिसतो.',
    hi: 'हर स्तर पर एक बैज मिलता है, जो ड्राइवर को आपके अनुरोध पर दिखता है।',
  },
  s1SafetyHeroTitle: {
    en: 'Keep your family informed',
    mr: 'कुटुंबाला माहिती देत रहा',
    hi: 'परिवार को जानकारी देते रहें',
  },
  s1SafetyHeroSub: {
    en: 'Choose who can follow your trip and who to alert in an emergency.',
    mr: 'तुमची ट्रिप कोण पाहू शकेल आणि आणीबाणीत कोणाला कळवायचे ते निवडा.',
    hi: 'चुनें कि आपकी यात्रा कौन देख सके और आपात स्थिति में किसे बताना है।',
  },
  s1NotifUnread: {
    en: '{count} new',
    mr: '{count} नवीन',
    hi: '{count} नई',
  },
  s1NotifCaughtUp: {
    en: 'You are all caught up',
    mr: 'तुम्ही सर्व सूचना वाचल्या आहेत',
    hi: 'आपने सभी सूचनाएं पढ़ ली हैं',
  },
  s1ReviewHeroTitle: {
    en: 'How was your trip with {name}?',
    mr: '{name} सोबतची ट्रिप कशी होती?',
    hi: '{name} के साथ यात्रा कैसी रही?',
  },
  s1ReviewHeroSub: {
    en: 'Your review stays hidden until your driver reviews too, or for 48 hours.',
    mr: 'ड्रायव्हरनेही अभिप्राय देईपर्यंत किंवा 48 तासांपर्यंत तुमचा अभिप्राय लपलेला राहतो.',
    hi: 'ड्राइवर की समीक्षा आने तक या 48 घंटे तक आपकी समीक्षा छिपी रहती है।',
  },
  s1ReviewErrDuplicate: {
    en: 'You have already reviewed this trip.',
    mr: 'तुम्ही या ट्रिपचा अभिप्राय आधीच दिला आहे.',
    hi: 'आप इस यात्रा की समीक्षा पहले ही कर चुके हैं।',
  },
  s1ReviewErrShort: {
    en: 'Only trips of 4 hours or more can be reviewed.',
    mr: 'फक्त 4 तास किंवा त्याहून जास्त वेळेच्या ट्रिपचा अभिप्राय देता येतो.',
    hi: 'केवल 4 घंटे या उससे लंबी यात्राओं की समीक्षा की जा सकती है।',
  },
  s1EditHeroTitle: {
    en: 'Keep your details up to date',
    mr: 'तुमचे तपशील अद्ययावत ठेवा',
    hi: 'अपनी जानकारी अपडेट रखें',
  },
  s1EditHeroSub: {
    en: 'Your driver uses this name and number to reach you on trip day.',
    mr: 'ट्रिपच्या दिवशी संपर्कासाठी ड्रायव्हर हेच नाव आणि नंबर वापरतो.',
    hi: 'यात्रा के दिन संपर्क के लिए ड्राइवर यही नाम और नंबर इस्तेमाल करता है।',
  },
  s1PhoneChanged: {
    en: 'This is a new number. Verify it with an OTP, then save.',
    mr: 'हा नवीन नंबर आहे. OTP ने पडताळा आणि मग जतन करा.',
    hi: 'यह नया नंबर है। OTP से सत्यापित करें, फिर सहेजें।',
  },
  s1ForgotStep1: {
    en: 'Enter the email you signed up with',
    mr: 'नोंदणीसाठी वापरलेला ईमेल टाका',
    hi: 'जिस ईमेल से साइन अप किया था वह डालें',
  },
  s1ForgotStep2: {
    en: 'Open the link we send to your inbox',
    mr: 'इनबॉक्समध्ये आलेली लिंक उघडा',
    hi: 'इनबॉक्स में आया लिंक खोलें',
  },
  s1ForgotStep3: {
    en: 'Set a new password and log in',
    mr: 'नवीन पासवर्ड ठेवा आणि लॉग इन करा',
    hi: 'नया पासवर्ड बनाएं और लॉग इन करें',
  },
  s1ErrExperience: {
    en: 'Enter your driving experience in years, from 0 to 60.',
    mr: 'ड्रायव्हिंगचा अनुभव वर्षांमध्ये टाका, 0 ते 60.',
    hi: 'ड्राइविंग का अनुभव वर्षों में डालें, 0 से 60 तक।',
  },
  s1HowTitle: {
    en: 'How it works',
    mr: 'हे कसे चालते',
    hi: 'यह कैसे काम करता है',
  },
  s1HowStep1: {
    en: 'Tell us your car, route and date',
    mr: 'तुमची कार, मार्ग आणि तारीख सांगा',
    hi: 'अपनी कार, रास्ता और तारीख बताएं',
  },
  s1HowStep2: {
    en: 'Pick a verified driver and send a request',
    mr: 'सत्यापित ड्रायव्हर निवडा आणि विनंती पाठवा',
    hi: 'सत्यापित ड्राइवर चुनें और अनुरोध भेजें',
  },
  s1HowStep3: {
    en: 'Pay the {deposit} deposit only after the driver accepts',
    mr: 'ड्रायव्हरने स्वीकारल्यावरच {deposit} डिपॉझिट भरा',
    hi: 'ड्राइवर के स्वीकार करने के बाद ही {deposit} डिपॉज़िट दें',
  },
  s1StartTimePast: {
    en: 'This start time has already passed. Choose a later time.',
    mr: 'ही सुरुवातीची वेळ होऊन गेली आहे. नंतरची वेळ निवडा.',
    hi: 'यह शुरू होने का समय निकल चुका है। बाद का समय चुनें।',
  },
  s1ChangeTrip: {
    en: 'Change trip details',
    mr: 'ट्रिपचे तपशील बदला',
    hi: 'यात्रा का विवरण बदलें',
  },
  s1FindingDrivers: {
    en: 'Finding drivers for your trip...',
    mr: 'तुमच्या ट्रिपसाठी ड्रायव्हर शोधत आहे...',
    hi: 'आपकी यात्रा के लिए ड्राइवर खोजे जा रहे हैं...',
  },
  s1Escrow_not_required: {
    en: 'Not required',
    mr: 'आवश्यक नाही',
    hi: 'ज़रूरी नहीं',
  },
  s1Escrow_pending_payment: {
    en: 'Payment due',
    mr: 'पेमेंट बाकी',
    hi: 'भुगतान बाकी',
  },
  s1Escrow_held: {
    en: 'Held safely',
    mr: 'सुरक्षित ठेवले आहे',
    hi: 'सुरक्षित रखा गया',
  },
  s1Escrow_released_to_driver: {
    en: 'Paid to driver',
    mr: 'ड्रायव्हरला दिले',
    hi: 'ड्राइवर को दिया गया',
  },
  s1Escrow_refunded_to_customer: {
    en: 'Refunded to you',
    mr: 'तुम्हाला परत केले',
    hi: 'आपको लौटाया गया',
  },
  s1Escrow_forfeited_to_driver: {
    en: 'Paid to driver (late cancellation)',
    mr: 'ड्रायव्हरला दिले (उशिरा रद्द)',
    hi: 'ड्राइवर को दिया गया (देर से रद्द)',
  },
  s1Escrow_held_under_dispute: {
    en: 'On hold during review',
    mr: 'तपासणीदरम्यान रोखलेले',
    hi: 'जांच के दौरान रोका गया',
  },
  s3PayWindowClosed: {
    en: 'The time to pay has run out, so this booking is not confirmed. Cancel it and send a new request.',
    mr: 'पैसे भरण्याची वेळ संपली आहे, त्यामुळे हे बुकिंग पक्के झालेले नाही. ते रद्द करून नवीन विनंती पाठवा.',
    hi: 'भुगतान का समय खत्म हो गया है, इसलिए यह बुकिंग पक्की नहीं हुई। इसे रद्द करके नया अनुरोध भेजें।',
  },
  s2ErrChanged: {
    en: 'This booking has just changed. Check its latest status and try again.',
    mr: 'हे बुकिंग नुकतेच बदलले आहे. नवीन स्थिती पाहून पुन्हा प्रयत्न करा.',
    hi: 'यह बुकिंग अभी बदल गई है। नई स्थिति देखकर फिर प्रयास करें।',
  },
  s2ErrSchedule: {
    en: 'You already have another booking at this time.',
    mr: 'या वेळेत तुमचे दुसरे बुकिंग आधीच आहे.',
    hi: 'इस समय आपकी दूसरी बुकिंग पहले से है।',
  },
  s2ErrTripRunning: {
    en: 'Another trip is still running. Finish it before starting this one.',
    mr: 'दुसरी ट्रिप अजून सुरू आहे. ही सुरू करण्यापूर्वी ती पूर्ण करा.',
    hi: 'दूसरी ट्रिप अभी चल रही है। इसे शुरू करने से पहले वह पूरी करें।',
  },
  s2ErrStartDate: {
    en: 'This trip can start only on its booked date.',
    mr: 'ही ट्रिप फक्त बुक केलेल्या तारखेलाच सुरू होऊ शकते.',
    hi: 'यह ट्रिप केवल बुक की गई तारीख को ही शुरू हो सकती है।',
  },
  s2ErrEndDate: {
    en: 'This trip cannot end before its booked end date.',
    mr: 'ही ट्रिप बुक केलेल्या शेवटच्या तारखेआधी संपवता येत नाही.',
    hi: 'यह ट्रिप बुक की गई अंतिम तारीख से पहले समाप्त नहीं हो सकती।',
  },
  s2ErrOwnOffer: {
    en: 'This is your own offer. Wait for the other side to reply.',
    mr: 'ही तुमचीच ऑफर आहे. समोरच्या उत्तराची वाट पाहा.',
    hi: 'यह आपका ही ऑफ़र है। सामने वाले के जवाब का इंतज़ार करें।',
  },
  s2ErrAmount: {
    en: 'Enter a valid amount in rupees.',
    mr: 'रुपयांत योग्य रक्कम टाका.',
    hi: 'रुपये में सही राशि डालें।',
  },
  s2ErrNoPrice: {
    en: 'This booking has no saved price. Agree on a price in the chat first.',
    mr: 'या बुकिंगमध्ये किंमत नाही. आधी चॅटमध्ये किंमत ठरवा.',
    hi: 'इस बुकिंग में कीमत नहीं है। पहले चैट में कीमत तय करें।',
  },
  s2ErrSuspended: {
    en: 'Your account is suspended, so you cannot accept bookings.',
    mr: 'तुमचे खाते निलंबित आहे, त्यामुळे बुकिंग स्वीकारता येत नाही.',
    hi: 'आपका खाता निलंबित है, इसलिए आप बुकिंग स्वीकार नहीं कर सकते।',
  },
  s2ErrCarDrop: {
    en: 'Only verified drivers can accept Car Drop trips.',
    mr: 'कार ड्रॉप ट्रिप फक्त पडताळणी झालेले ड्रायव्हर स्वीकारू शकतात.',
    hi: 'कार ड्रॉप ट्रिप केवल सत्यापित ड्राइवर स्वीकार सकते हैं।',
  },
  s2ErrCarDropProof: {
    en: 'Check the drop-off OTP and add the arrival photos.',
    mr: 'ड्रॉप-ऑफ OTP तपासा आणि पोहोचल्याचे फोटो जोडा.',
    hi: 'ड्रॉप-ऑफ OTP जाँचें और पहुँचने की फ़ोटो जोड़ें।',
  },
  s2ErrHandoverIncomplete: {
    en: 'Complete every handover step first.',
    mr: 'आधी हँडओव्हरची प्रत्येक पायरी पूर्ण करा.',
    hi: 'पहले हैंडओवर का हर चरण पूरा करें।',
  },
  s2ErrHandoverLocked: {
    en: 'The handover is already submitted and cannot be changed.',
    mr: 'हँडओव्हर आधीच सादर झाले आहे आणि बदलता येत नाही.',
    hi: 'हैंडओवर पहले ही जमा हो चुका है और बदला नहीं जा सकता।',
  },
  s2ErrOdometer: {
    en: 'Check the odometer reading. It cannot be lower than the start reading.',
    mr: 'ओडोमीटर रीडिंग तपासा. ते सुरुवातीच्या रीडिंगपेक्षा कमी असू शकत नाही.',
    hi: 'ओडोमीटर रीडिंग जाँचें। यह शुरुआती रीडिंग से कम नहीं हो सकती।',
  },
  s2ErrPhotosLarge: {
    en: 'These photos are too large together. Remove one or take it again.',
    mr: 'हे फोटो एकत्र खूप मोठे आहेत. एक काढा किंवा पुन्हा घ्या.',
    hi: 'ये फ़ोटो मिलाकर बहुत बड़ी हैं। एक हटाएँ या दोबारा लें।',
  },
  s2ErrNetwork: {
    en: 'No connection right now. Check your internet and try again.',
    mr: 'सध्या कनेक्शन नाही. इंटरनेट तपासून पुन्हा प्रयत्न करा.',
    hi: 'अभी कनेक्शन नहीं है। इंटरनेट जाँचकर फिर प्रयास करें।',
  },
  s2Escrow_released_to_driver: {
    en: 'Paid to you',
    mr: 'तुम्हाला दिले',
    hi: 'आपको दिया गया',
  },
  s2Escrow_refunded_to_customer: {
    en: 'Refunded to the customer',
    mr: 'ग्राहकाला परत केले',
    hi: 'ग्राहक को लौटाया गया',
  },
  s2Escrow_forfeited_to_driver: {
    en: 'Paid to you (late cancellation)',
    mr: 'तुम्हाला दिले (उशिरा रद्द)',
    hi: 'आपको दिया गया (देर से रद्द)',
  },
  s2OvertimeSettled: {
    en: 'Overtime ({hours} hr)',
    mr: 'ओव्हरटाइम ({hours} तास)',
    hi: 'ओवरटाइम ({hours} घंटे)',
  },
  s2AdvanceExplain: {
    en: 'The advance is held safely by Spare Driver and paid to you after the trip. The customer pays you the rest directly, in cash or UPI.',
    mr: 'आगाऊ रक्कम Spare Driver कडे सुरक्षित असते आणि ट्रिपनंतर तुम्हाला मिळते. उरलेली रक्कम ग्राहक तुम्हाला थेट रोख किंवा UPI ने देतो.',
    hi: 'अग्रिम Spare Driver के पास सुरक्षित रहता है और ट्रिप के बाद आपको मिलता है। बाकी राशि ग्राहक आपको सीधे नकद या UPI से देता है।',
  },
  s2TollsHint: {
    en: 'Add only what you paid for the customer. They see this amount before confirming.',
    mr: 'ग्राहकासाठी तुम्ही भरलेलीच रक्कम टाका. पुष्टी करण्यापूर्वी त्यांना ही रक्कम दिसते.',
    hi: 'केवल वही राशि डालें जो आपने ग्राहक के लिए चुकाई। पुष्टि से पहले उन्हें यह राशि दिखती है।',
  },
  s2AvailUnknown: {
    en: 'Could not check today. Pull down to try again.',
    mr: 'आजची स्थिती तपासता आली नाही. खाली ओढून पुन्हा प्रयत्न करा.',
    hi: 'आज की स्थिति नहीं देख सके। नीचे खींचकर फिर प्रयास करें।',
  },
  s2NoRequestsHint: {
    en: 'New requests appear here. Keep your calendar open to get more.',
    mr: 'नवीन विनंत्या येथे दिसतील. जास्त मिळवण्यासाठी कॅलेंडर खुले ठेवा.',
    hi: 'नए अनुरोध यहाँ दिखेंगे। ज़्यादा पाने के लिए कैलेंडर खुला रखें।',
  },
  s2ConvoyHint: {
    en: 'Travel companies post here when they need several drivers at once.',
    mr: 'एकाच वेळी अनेक ड्रायव्हर हवे असतील तेव्हा ट्रॅव्हल कंपन्या येथे कळवतात.',
    hi: 'जब ट्रैवल कंपनियों को एक साथ कई ड्राइवर चाहिए, तो वे यहाँ बताती हैं।',
  },
  s2SeeRequests: {
    en: 'See booking requests',
    mr: 'बुकिंग विनंत्या पाहा',
    hi: 'बुकिंग अनुरोध देखें',
  },
  s2ReviewsHow: {
    en: 'Each customer counts once. A review shows after both sides have rated, or after the review window ends.',
    mr: 'प्रत्येक ग्राहक एकदाच मोजला जातो. दोघांनी रेटिंग दिल्यावर किंवा मुदत संपल्यावर रिव्ह्यू दिसतो.',
    hi: 'हर ग्राहक एक बार गिना जाता है। दोनों के रेटिंग देने पर या समय पूरा होने पर रिव्यू दिखता है।',
  },
  s2TripsEmptyHint: {
    en: 'Accept a request and the trip shows here with every step.',
    mr: 'विनंती स्वीकारा, ट्रिप प्रत्येक पायरीसह येथे दिसेल.',
    hi: 'अनुरोध स्वीकार करें, ट्रिप हर चरण के साथ यहाँ दिखेगी।',
  },
  s2HistoryEmptyHint: {
    en: 'Finished and cancelled trips are kept here with what you earned.',
    mr: 'पूर्ण आणि रद्द ट्रिप तुमच्या कमाईसह येथे राहतात.',
    hi: 'पूरी और रद्द ट्रिप आपकी कमाई के साथ यहाँ रहती हैं।',
  },
  s2ReputationSub: {
    en: 'Built from your trips, ratings and reliability. A higher level puts you higher in search.',
    mr: 'तुमच्या ट्रिप, रेटिंग आणि विश्वासार्हतेवरून ठरते. वरचा स्तर असेल तर शोधात वर दिसता.',
    hi: 'आपकी ट्रिप, रेटिंग और भरोसे से बनता है। ऊँचा स्तर आपको खोज में ऊपर दिखाता है।',
  },
  s2CalHeroSub: {
    en: 'You are open every day unless you block it. Accepted trips block their own days.',
    mr: 'तुम्ही बंद करेपर्यंत प्रत्येक दिवस खुला असतो. स्वीकारलेल्या ट्रिप त्यांचे दिवस आपोआप बंद करतात.',
    hi: 'जब तक आप बंद न करें, हर दिन खुला रहता है। स्वीकार की गई ट्रिप अपने दिन खुद बंद कर देती हैं।',
  },
  s2CalTodayOpen: {
    en: 'Open for bookings today',
    mr: 'आज बुकिंगसाठी खुले',
    hi: 'आज बुकिंग के लिए खुला',
  },
  s2CalTodayOff: {
    en: 'Off today',
    mr: 'आज सुट्टी',
    hi: 'आज छुट्टी',
  },
  s2CalFrom: {
    en: 'First day off',
    mr: 'सुट्टीचा पहिला दिवस',
    hi: 'छुट्टी का पहला दिन',
  },
  s2CalTo: {
    en: 'Last day off',
    mr: 'सुट्टीचा शेवटचा दिवस',
    hi: 'छुट्टी का आखिरी दिन',
  },
  s2CalAllDay: {
    en: 'Whole day',
    mr: 'पूर्ण दिवस',
    hi: 'पूरा दिन',
  },
  s2CalDays: {
    en: '{count} days off',
    mr: '{count} दिवस सुट्टी',
    hi: '{count} दिन छुट्टी',
  },
  s2CalEndFirst: {
    en: 'The end must be after the start.',
    mr: 'शेवट सुरुवातीनंतरच असावा.',
    hi: 'समाप्ति शुरुआत के बाद होनी चाहिए।',
  },
  s2CalPast: {
    en: 'This time has already passed. Choose a later time.',
    mr: 'ही वेळ निघून गेली आहे. पुढची वेळ निवडा.',
    hi: 'यह समय बीत चुका है। आगे का समय चुनें।',
  },
  s2CalDeleteTitle: {
    en: 'Open these days again?',
    mr: 'हे दिवस पुन्हा खुले करायचे?',
    hi: 'ये दिन फिर से खोलें?',
  },
  s2CalDeleteBody: {
    en: 'Customers will be able to book you for {date}.',
    mr: 'ग्राहक तुम्हाला {date} साठी बुक करू शकतील.',
    hi: 'ग्राहक आपको {date} के लिए बुक कर सकेंगे।',
  },
  s2CalOpenAgain: {
    en: 'Open again',
    mr: 'पुन्हा खुले करा',
    hi: 'फिर से खोलें',
  },
  s2CalTripNote: {
    en: 'You already have a trip on these days. Blocking them does not cancel that trip.',
    mr: 'या दिवसांत तुमची ट्रिप आहे. दिवस बंद केल्याने ती ट्रिप रद्द होत नाही.',
    hi: 'इन दिनों आपकी ट्रिप है। दिन बंद करने से वह ट्रिप रद्द नहीं होती।',
  },
  s2EditHeroTitle: {
    en: 'Your driver profile',
    mr: 'तुमची ड्रायव्हर प्रोफाइल',
    hi: 'आपकी ड्राइवर प्रोफ़ाइल',
  },
  s2EditHeroSub: {
    en: 'Customers see your photo, name, experience and area before they book.',
    mr: 'बुक करण्यापूर्वी ग्राहकांना तुमचा फोटो, नाव, अनुभव आणि परिसर दिसतो.',
    hi: 'बुक करने से पहले ग्राहक आपकी फ़ोटो, नाम, अनुभव और इलाका देखते हैं।',
  },
  s2EditPhoneHint: {
    en: 'Used for trip calls. A new number needs an OTP.',
    mr: 'ट्रिपच्या कॉलसाठी वापरला जातो. नवीन नंबरसाठी OTP लागतो.',
    hi: 'ट्रिप की कॉल के लिए। नए नंबर के लिए OTP ज़रूरी है।',
  },
  s2MyRatesNote: {
    en: 'These are the rates customers see. Outstation applies to any trip outside the city, whatever its length.',
    mr: 'ग्राहकांना हेच दर दिसतात. शहराबाहेरील प्रत्येक ट्रिपला, कितीही दिवसांची असो, आउटस्टेशन दर लागतो.',
    hi: 'ग्राहकों को यही दरें दिखती हैं। शहर से बाहर की हर ट्रिप पर, कितने भी दिन की हो, आउटस्टेशन दर लगती है।',
  },
  s2ChangeRates: {
    en: 'Change my rates',
    mr: 'माझे दर बदला',
    hi: 'मेरी दरें बदलें',
  },
  s2MonthEmptyTitle: {
    en: 'No earnings in {month} {year}',
    mr: '{month} {year} मध्ये कमाई नाही',
    hi: '{month} {year} में कोई कमाई नहीं',
  },
  s2VerifyHeroSub: {
    en: 'Your photo, licence and one ID. Free, and only our admin sees your documents.',
    mr: 'तुमचा फोटो, लायसन्स आणि एक ओळखपत्र. मोफत, आणि कागदपत्रे फक्त आमचा अ‍ॅडमिन पाहतो.',
    hi: 'आपकी फ़ोटो, लाइसेंस और एक पहचान पत्र। मुफ़्त, और दस्तावेज़ सिर्फ़ हमारा एडमिन देखता है।',
  },
  s2Digi_initiated: {
    en: 'Started',
    mr: 'सुरू झाले',
    hi: 'शुरू हुआ',
  },
  s2Digi_awaiting_credentials: {
    en: 'Not live yet',
    mr: 'अजून सुरू नाही',
    hi: 'अभी चालू नहीं',
  },
  s2Digi_consent_pending: {
    en: 'Waiting for consent',
    mr: 'संमतीची प्रतीक्षा',
    hi: 'सहमति की प्रतीक्षा',
  },
  s2Digi_documents_fetched: {
    en: 'Documents received',
    mr: 'कागदपत्रे मिळाली',
    hi: 'दस्तावेज़ मिल गए',
  },
  s2Digi_completed: {
    en: 'Completed',
    mr: 'पूर्ण',
    hi: 'पूरा',
  },
  s2Digi_expired: {
    en: 'Expired',
    mr: 'मुदत संपली',
    hi: 'समय समाप्त',
  },
  s2Digi_cancelled: {
    en: 'Cancelled',
    mr: 'रद्द',
    hi: 'रद्द',
  },
  s2Digi_failed: {
    en: 'Failed',
    mr: 'अयशस्वी',
    hi: 'असफल',
  },
  s2Digi_verified_pending_admin: {
    en: 'Waiting for admin',
    mr: 'अ‍ॅडमिनची प्रतीक्षा',
    hi: 'एडमिन की प्रतीक्षा',
  },
  s2DeclineTitle: {
    en: 'Decline this request?',
    mr: 'ही विनंती नाकारायची?',
    hi: 'यह अनुरोध अस्वीकार करें?',
  },
  s2DeclineBody: {
    en: 'The customer is told and can choose another driver. You cannot undo this.',
    mr: 'ग्राहकाला कळवले जाईल आणि ते दुसरा ड्रायव्हर निवडू शकतात. हे परत घेता येत नाही.',
    hi: 'ग्राहक को बताया जाएगा और वे दूसरा ड्राइवर चुन सकते हैं। इसे वापस नहीं लिया जा सकता।',
  },
  s2Declined: {
    en: 'Request declined.',
    mr: 'विनंती नाकारली.',
    hi: 'अनुरोध अस्वीकार किया गया।',
  },
  s2StarsA11y: {
    en: '{count} of 5 stars',
    mr: '5 पैकी {count} तारे',
    hi: '5 में से {count} तारे',
  },
  s2LedgerHeroTitle: {
    en: 'Monthly settlement',
    mr: 'मासिक हिशोब',
    hi: 'मासिक हिसाब',
  },
  s2LedgerHeroSub: {
    en: 'Every finished trip in the month: the advance you paid here and the balance you paid the driver.',
    mr: 'महिन्यातील प्रत्येक पूर्ण ट्रिप: येथे भरलेली आगाऊ रक्कम आणि ड्रायव्हरला दिलेली उरलेली रक्कम.',
    hi: 'महीने की हर पूरी ट्रिप: यहाँ दिया अग्रिम और ड्राइवर को दी गई बाकी राशि।',
  },
  s2LedgerEmptyTitle: {
    en: 'No finished trips in {month}',
    mr: '{month} मध्ये पूर्ण ट्रिप नाहीत',
    hi: '{month} में कोई पूरी ट्रिप नहीं',
  },
  s2LedgerEmptyBody: {
    en: 'A trip is added here when it is completed. Each month from the 1st is counted separately, in Indian time.',
    mr: 'ट्रिप पूर्ण झाली की येथे जोडली जाते. प्रत्येक महिना 1 तारखेपासून भारतीय वेळेनुसार वेगळा मोजला जातो.',
    hi: 'ट्रिप पूरी होते ही यहाँ जुड़ती है। हर महीना 1 तारीख से भारतीय समय के अनुसार अलग गिना जाता है।',
  },
  s2LedgerOvertime: {
    en: 'Fares include approved extensions and overtime, each counted once.',
    mr: 'भाड्यात मंजूर वाढीव दिवस आणि ओव्हरटाइम एकदाच धरले आहेत.',
    hi: 'किराए में मंज़ूर बढ़े दिन और ओवरटाइम एक-एक बार जुड़े हैं।',
  },
  s2WaiverHint: {
    en: 'The {advance} driver advance always applies. Only the platform fee is waived.',
    mr: 'ड्रायव्हरची {advance} आगाऊ रक्कम नेहमी लागते. फक्त प्लॅटफॉर्म शुल्क माफ होते.',
    hi: 'ड्राइवर का {advance} अग्रिम हमेशा लगता है। सिर्फ़ प्लेटफ़ॉर्म शुल्क माफ़ होता है।',
  },
  s2GarageHeroTitle: {
    en: 'Your fleet',
    mr: 'तुमचा ताफा',
    hi: 'आपका बेड़ा',
  },
  s2GarageEmptyTitle: {
    en: 'Add your first fleet car',
    mr: 'तुमची पहिली गाडी जोडा',
    hi: 'अपनी पहली गाड़ी जोड़ें',
  },
  s2GarageEmptyBody: {
    en: 'Save a car once and pick it in one tap for every dispatch. There is no limit.',
    mr: 'गाडी एकदा जतन करा आणि प्रत्येक डिस्पॅचला एका टॅपमध्ये निवडा. मर्यादा नाही.',
    hi: 'गाड़ी एक बार सहेजें और हर डिस्पैच में एक टैप से चुनें। कोई सीमा नहीं है।',
  },
  s2DispatchHeroSub: {
    en: 'Send a car with a driver, then follow every trip from here.',
    mr: 'ड्रायव्हरसह गाडी पाठवा आणि प्रत्येक ट्रिप येथून पाहा.',
    hi: 'ड्राइवर के साथ गाड़ी भेजें और हर ट्रिप यहीं से देखें।',
  },
  s2DispatchEmptyTitle: {
    en: 'Dispatch a car or post a convoy need',
    mr: 'गाडी पाठवा किंवा ताफ्याची गरज कळवा',
    hi: 'गाड़ी भेजें या काफ़िले की ज़रूरत बताएँ',
  },
  s2DispatchEmptyBody: {
    en: 'Need one driver? Dispatch a car. Need several at once? Post a convoy need and drivers will reply.',
    mr: 'एक ड्रायव्हर हवा? गाडी पाठवा. एकाच वेळी अनेक हवेत? ताफ्याची गरज कळवा, ड्रायव्हर उत्तर देतील.',
    hi: 'एक ड्राइवर चाहिए? गाड़ी भेजें। एक साथ कई चाहिए? काफ़िले की ज़रूरत बताएँ, ड्राइवर जवाब देंगे।',
  },
  s2DispatchEmptyLocked: {
    en: 'You can add cars to your garage while we check your documents.',
    mr: 'आम्ही कागदपत्रे तपासत असताना तुम्ही गॅरेजमध्ये गाड्या जोडू शकता.',
    hi: 'जब तक हम दस्तावेज़ जाँचते हैं, आप गैराज में गाड़ियाँ जोड़ सकते हैं।',
  },
  s2StatusUnknownTitle: {
    en: 'Verification status not loaded',
    mr: 'पडताळणीची स्थिती लोड झाली नाही',
    hi: 'सत्यापन की स्थिति लोड नहीं हुई',
  },
  s2StatusUnknownBody: {
    en: 'Check your internet and try again. Dispatch stays locked until we can confirm approval.',
    mr: 'इंटरनेट तपासून पुन्हा प्रयत्न करा. मंजुरीची खात्री होईपर्यंत डिस्पॅच बंद राहील.',
    hi: 'इंटरनेट जाँचकर फिर प्रयास करें। मंज़ूरी की पुष्टि होने तक डिस्पैच बंद रहेगा।',
  },
  s2DriverNotLoaded: {
    en: 'This driver could not be loaded. Tap to try again.',
    mr: 'हा ड्रायव्हर लोड झाला नाही. पुन्हा प्रयत्नासाठी टॅप करा.',
    hi: 'यह ड्राइवर लोड नहीं हुआ। फिर प्रयास के लिए टैप करें।',
  },
  s2CompanyLockApproved: {
    en: 'These details were checked by our admin, so they are locked. To correct them, contact Spare Driver support.',
    mr: 'हे तपशील आमच्या अ‍ॅडमिनने तपासले आहेत, म्हणून ते लॉक आहेत. दुरुस्तीसाठी Spare Driver सपोर्टशी संपर्क करा.',
    hi: 'ये विवरण हमारे एडमिन ने जाँचे हैं, इसलिए लॉक हैं। सुधार के लिए Spare Driver सपोर्ट से संपर्क करें।',
  },
  s2CompanyLockPending: {
    en: 'Our admin is checking these details. You can correct them only if the document is returned to you.',
    mr: 'आमचा अ‍ॅडमिन हे तपशील तपासत आहे. कागदपत्र परत आले तरच ते बदलता येतील.',
    hi: 'हमारा एडमिन ये विवरण जाँच रहा है। दस्तावेज़ लौटाए जाने पर ही आप इन्हें बदल सकेंगे।',
  },
  s2LedgerEmptyCta: {
    en: 'Go to dispatch',
    mr: 'डिस्पॅचवर जा',
    hi: 'डिस्पैच पर जाएँ',
  },
  s2AdminHeroTitle: {
    en: 'Admin control room',
    mr: 'अ‍ॅडमिन नियंत्रण कक्ष',
    hi: 'एडमिन कंट्रोल रूम',
  },
  s2AdminHeroWaiting: {
    en: '{count} waiting for your decision',
    mr: '{count} तुमच्या निर्णयाच्या प्रतीक्षेत',
    hi: '{count} आपके फ़ैसले के इंतज़ार में',
  },
  s2AdminHeroUnknown: {
    en: 'Some counts could not be loaded. Try again before you assume a queue is empty.',
    mr: 'काही आकडे लोड झाले नाहीत. रांग रिकामी आहे असे समजण्यापूर्वी पुन्हा प्रयत्न करा.',
    hi: 'कुछ गिनती लोड नहीं हुई। कतार खाली मानने से पहले फिर प्रयास करें।',
  },
  s2PastCount: {
    en: 'Past ({count})',
    mr: 'मागील ({count})',
    hi: 'पिछली ({count})',
  },
  s2SearchBookings: {
    en: 'Search name, area or booking ID',
    mr: 'नाव, भाग किंवा बुकिंग ID शोधा',
    hi: 'नाम, इलाका या बुकिंग ID खोजें',
  },
  s2SearchUsers: {
    en: 'Search by name',
    mr: 'नावाने शोधा',
    hi: 'नाम से खोजें',
  },
  s2NoMatch: {
    en: 'Nothing matches "{query}"',
    mr: '"{query}" शी जुळणारे काही नाही',
    hi: '"{query}" से कुछ मेल नहीं खाता',
  },
  s2NoMatchBody: {
    en: 'Check the spelling or clear the search.',
    mr: 'स्पेलिंग तपासा किंवा शोध पुसा.',
    hi: 'स्पेलिंग जाँचें या खोज हटाएँ।',
  },
  s2ClearSearch: {
    en: 'Clear search',
    mr: 'शोध पुसा',
    hi: 'खोज हटाएँ',
  },
  s2AdminBookingsSub: {
    en: 'Read-only. Live means open or running now. Requests whose date has gone by are under Past.',
    mr: 'फक्त पाहण्यासाठी. "सुरू" म्हणजे आत्ता खुल्या किंवा चालू. तारीख उलटलेल्या विनंत्या "मागील" मध्ये आहेत.',
    hi: 'केवल देखने के लिए। "चालू" यानी अभी खुली या चल रही। जिनकी तारीख निकल गई वे "पिछली" में हैं।',
  },
  s2BookingsEmptyLive: {
    en: 'No live trips right now',
    mr: 'सध्या चालू ट्रिप नाहीत',
    hi: 'अभी कोई चालू ट्रिप नहीं',
  },
  s2BookingsEmptyBody: {
    en: 'Bookings appear here as soon as a customer or company sends a request.',
    mr: 'ग्राहक किंवा कंपनीने विनंती पाठवताच बुकिंग येथे दिसते.',
    hi: 'ग्राहक या कंपनी के अनुरोध भेजते ही बुकिंग यहाँ दिखती है।',
  },
  s2QueueSub: {
    en: 'Check each driver\'s photo, licence and ID. Oldest requests should go first.',
    mr: 'प्रत्येक ड्रायव्हरचा फोटो, लायसन्स आणि ओळखपत्र तपासा. जुन्या विनंत्या आधी तपासा.',
    hi: 'हर ड्राइवर की फ़ोटो, लाइसेंस और पहचान पत्र जाँचें। पुराने अनुरोध पहले देखें।',
  },
  s2CaughtUp: {
    en: 'All caught up: 0 pending verifications',
    mr: 'सर्व पूर्ण: 0 पडताळणी प्रलंबित',
    hi: 'सब पूरा: 0 सत्यापन लंबित',
  },
  s2CaughtUpBody: {
    en: 'New documents appear here as soon as someone submits them.',
    mr: 'कोणी कागदपत्रे पाठवताच ती येथे दिसतील.',
    hi: 'कोई दस्तावेज़ भेजते ही वे यहाँ दिखेंगे।',
  },
  s2FilterEmpty: {
    en: 'No drivers match this filter',
    mr: 'या फिल्टरमध्ये ड्रायव्हर नाहीत',
    hi: 'इस फ़िल्टर में कोई ड्राइवर नहीं',
  },
  s2FilterShowAll: {
    en: 'Show all pending',
    mr: 'सर्व प्रलंबित दाखवा',
    hi: 'सभी लंबित दिखाएँ',
  },
  s2OwnersSub: {
    en: 'Vehicle owners asking for the Verified Owner badge.',
    mr: '"पडताळलेला मालक" बॅज मागणारे वाहन मालक.',
    hi: '"सत्यापित मालिक" बैज माँगने वाले वाहन मालिक।',
  },
  s2CompaniesSub: {
    en: 'Approving a company unlocks dispatch and convoy requests.',
    mr: 'कंपनी मंजूर केल्यावर डिस्पॅच आणि ताफा विनंत्या सुरू होतात.',
    hi: 'कंपनी मंज़ूर करने पर डिस्पैच और काफ़िला अनुरोध खुलते हैं।',
  },
  s2UsersTitle: {
    en: 'Everyone on Spare Driver',
    mr: 'Spare Driver वरील सर्वजण',
    hi: 'Spare Driver पर सभी लोग',
  },
  s2UsersSub: {
    en: 'Open an account to see live rating and trips, or to suspend it.',
    mr: 'थेट रेटिंग आणि ट्रिप पाहण्यासाठी किंवा खाते निलंबित करण्यासाठी ते उघडा.',
    hi: 'लाइव रेटिंग और ट्रिप देखने या खाता निलंबित करने के लिए उसे खोलें।',
  },
  s2UsersEmpty: {
    en: 'No accounts yet',
    mr: 'अजून खाती नाहीत',
    hi: 'अभी कोई खाता नहीं',
  },
  s2UsersEmptyBody: {
    en: 'Accounts appear here as soon as people register.',
    mr: 'लोकांनी नोंदणी करताच खाती येथे दिसतात.',
    hi: 'लोगों के पंजीकरण करते ही खाते यहाँ दिखते हैं।',
  },
  s2RoleAdmin: {
    en: 'Admin',
    mr: 'अ‍ॅडमिन',
    hi: 'एडमिन',
  },
  s2ReportsSub: {
    en: 'SOS alerts and complaints from customers and drivers.',
    mr: 'ग्राहक आणि ड्रायव्हरकडून आलेले SOS इशारे आणि तक्रारी.',
    hi: 'ग्राहकों और ड्राइवरों से आए SOS अलर्ट और शिकायतें।',
  },
  s2ReportsTitle: {
    en: 'Safety and complaints',
    mr: 'सुरक्षा आणि तक्रारी',
    hi: 'सुरक्षा और शिकायतें',
  },
  s2Cat_misconduct: {
    en: 'Misconduct',
    mr: 'गैरवर्तन',
    hi: 'दुर्व्यवहार',
  },
  s2Cat_incorrect_info: {
    en: 'Incorrect information',
    mr: 'चुकीची माहिती',
    hi: 'गलत जानकारी',
  },
  s2Cat_unprofessional: {
    en: 'Unprofessional behaviour',
    mr: 'अव्यावसायिक वागणूक',
    hi: 'अव्यावसायिक व्यवहार',
  },
  s2Cat_dangerous_behaviour: {
    en: 'Dangerous behaviour',
    mr: 'धोकादायक वागणूक',
    hi: 'खतरनाक व्यवहार',
  },
  s2Cat_harassment: {
    en: 'Harassment',
    mr: 'छळ',
    hi: 'उत्पीड़न',
  },
  s2Cat_sos_emergency: {
    en: 'SOS emergency',
    mr: 'SOS आणीबाणी',
    hi: 'SOS आपातकाल',
  },
  s2Cat_other: {
    en: 'Other',
    mr: 'इतर',
    hi: 'अन्य',
  },
  s2ReportConfirmResolved: {
    en: 'Mark this report as resolved? It will be closed and cannot be reopened.',
    mr: 'ही तक्रार निकाली काढायची? ती बंद होईल आणि पुन्हा उघडता येणार नाही.',
    hi: 'इस रिपोर्ट को हल मानें? यह बंद हो जाएगी और दोबारा नहीं खुलेगी।',
  },
  s2ReportConfirmDismissed: {
    en: 'Dismiss this report without action? It will be closed and cannot be reopened.',
    mr: 'कारवाई न करता ही तक्रार फेटाळायची? ती बंद होईल आणि पुन्हा उघडता येणार नाही.',
    hi: 'बिना कार्रवाई इस रिपोर्ट को खारिज करें? यह बंद हो जाएगी और दोबारा नहीं खुलेगी।',
  },
  s2ReportEscrowPending: {
    en: 'The trip deposit is still on hold. Decide who receives it as well.',
    mr: 'ट्रिपची डिपॉझिट रक्कम अजून रोखलेली आहे. ती कोणाला द्यायची तेही ठरवा.',
    hi: 'ट्रिप की जमा राशि अभी रुकी है। वह किसे मिलेगी, यह भी तय करें।',
  },
  s2LinkedTripFailed: {
    en: 'The trip linked to this report did not load, so a held deposit may not be shown.',
    mr: 'या तक्रारीशी जोडलेली ट्रिप लोड झाली नाही, त्यामुळे रोखलेली रक्कम दिसत नसू शकते.',
    hi: 'इस रिपोर्ट से जुड़ी ट्रिप लोड नहीं हुई, इसलिए रुकी राशि शायद न दिखे।',
  },
  s2RateHeroTitle: {
    en: 'Minimum rates',
    mr: 'किमान दर',
    hi: 'न्यूनतम दरें',
  },
  s2RateHeroSub: {
    en: 'Drivers may charge these amounts or more. New bookings use the version you publish here.',
    mr: 'ड्रायव्हर ही रक्कम किंवा जास्त घेऊ शकतात. नवीन बुकिंगला येथे प्रकाशित केलेली आवृत्ती लागू होते.',
    hi: 'ड्राइवर यह राशि या इससे ज़्यादा ले सकते हैं। नई बुकिंग पर यहाँ प्रकाशित संस्करण लागू होता है।',
  },
  s2TierLocal: {
    en: 'Used for a trip inside the city that lasts one day.',
    mr: 'शहरातील एका दिवसाच्या ट्रिपसाठी.',
    hi: 'शहर के अंदर एक दिन की ट्रिप के लिए।',
  },
  s2TierMultiDay: {
    en: 'Used for a trip inside the city that lasts 2 or more days.',
    mr: 'शहरातील 2 किंवा अधिक दिवसांच्या ट्रिपसाठी.',
    hi: 'शहर के अंदर 2 या उससे ज़्यादा दिन की ट्रिप के लिए।',
  },
  s2TierOutstation: {
    en: 'Used for every trip outside the city, whether 1 day or many.',
    mr: 'शहराबाहेरील प्रत्येक ट्रिपसाठी, 1 दिवस असो वा अनेक.',
    hi: 'शहर के बाहर की हर ट्रिप के लिए, 1 दिन हो या कई।',
  },
  s2OthersLegend: {
    en: 'Companies and admins ({count})',
    mr: 'कंपन्या आणि अ‍ॅडमिन ({count})',
    hi: 'कंपनियाँ और एडमिन ({count})',
  },
  s2StatsSub: {
    en: 'Counted live from the database each time you open this screen.',
    mr: 'ही स्क्रीन उघडताना प्रत्येक वेळी डेटाबेसमधून थेट मोजले जाते.',
    hi: 'यह स्क्रीन खोलने पर हर बार डेटाबेस से सीधे गिना जाता है।',
  },
  s2RefreshFailed: {
    en: 'Could not refresh. These are the figures from the last successful load.',
    mr: 'रिफ्रेश झाले नाही. हे शेवटच्या यशस्वी वेळेचे आकडे आहेत.',
    hi: 'रीफ़्रेश नहीं हुआ। ये पिछली सफल बार के आँकड़े हैं।',
  },
  s2ApproveNoDocs: {
    en: 'Warning: a licence or ID photo is missing. Check the documents another way before you approve.',
    mr: 'सूचना: लायसन्स किंवा ओळखपत्राचा फोटो नाही. मंजूर करण्यापूर्वी कागदपत्रे दुसऱ्या मार्गाने तपासा.',
    hi: 'चेतावनी: लाइसेंस या पहचान पत्र की फ़ोटो नहीं है। मंज़ूरी से पहले दस्तावेज़ किसी और तरीके से जाँचें।',
  },
  s2FastTrackFailed: {
    en: 'Outstation status did not load.',
    mr: 'आउटस्टेशन स्थिती लोड झाली नाही.',
    hi: 'आउटस्टेशन स्थिति लोड नहीं हुई।',
  },
};

export type TranslationKey = keyof typeof translations & string;
