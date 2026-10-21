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
    en: 'Welcome, {name} 👋',
    mr: 'स्वागत आहे, {name} 👋',
    hi: 'स्वागत है, {name} 👋',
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
    en: 'Optional note (e.g. Return toll included)',
    mr: 'पर्यायी टीप (उदा. रिटर्न टोल समाविष्ट)',
    hi: 'वैकल्पिक नोट (उदा. रिटर्न टोल शामिल)',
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
    mr: 'डार्क',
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
    en: 'Local Day Rate (8 Hours)',
    mr: 'स्थानिक दैनिक दर (८ तास)',
    hi: 'स्थानीय दैनिक दर (8 घंटे)',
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
    en: 'Multi-Day Daily Rate (₹/day, Optional Discount)',
    mr: 'बहु-दिवसीय दैनिक दर (₹/दिवस, पर्यायी सवलत)',
    hi: 'बहु-दिवसीय दैनिक दर (₹/दिन, वैकल्पिक छूट)',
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
    en: 'Destination City (e.g. Pune, Mumbai, Goa)',
    mr: 'गंतव्य शहर (उदा. पुणे, मुंबई, गोवा)',
    hi: 'गंतव्य शहर (उदा. पुणे, मुंबई, गोवा)',
  },
  localDestinationArea: {
    en: 'Local Destination / Service Area',
    mr: 'स्थानिक ठिकाण / परिसर',
    hi: 'स्थानीय गंतव्य / सेवा क्षेत्र',
  },
  optionalTripDetails: {
    en: 'Optional Trip Details (Click to Expand)',
    mr: 'पर्यायी सहल तपशील (उघडण्यासाठी क्लिक करा)',
    hi: 'वैकल्पिक यात्रा विवरण (विस्तार के लिए क्लिक करें)',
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
  reportUser: {
    en: 'Report',
    mr: 'तक्रार नोंदवा',
    hi: 'शिकायत दर्ज करें',
  },
  findReplacement: {
    en: 'Find Replacement Driver',
    mr: 'पर्यायी ड्रायव्हर शोधा',
    hi: 'वैकल्पिक ड्राइवर खोजें',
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
};
