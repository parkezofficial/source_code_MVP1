import { API_ERROR_CODES } from '@/constants/ConstantsDomain';
import type { ApiError } from '@/types/TypesApi';

export const CONST_WELCOME_MSG = 'Welcome to PullOver' as const;

/**
 * Centralized user-facing & error messages dictionary.
 * All screens and services must import strings/formatters from here rather than hardcoding duplicates.
 */
export const MESSAGES = {
  onboarding: {
    WELCOME_TITLE: CONST_WELCOME_MSG,
    BRAND_NAME: 'PullOver',
    BRAND_MARK: 'P',
    BADGE_VERIFIED: 'Verified',
    BADGE_CASH_ONLY: 'Cash only',
    HERO_HEADLINE_BEST: 'Best ',
    HERO_HEADLINE_FOR: 'for ',
    HERO_HEADLINE_YOUR: 'your',
    HERO_HEADLINE_TAIL: 'daily parking',
    HERO_SUBTITLE:
      'Find verified neighborhood driveways and lots with transparent cash pricing.',
    GOOGLE_A11Y: 'Continue with Google',
    APPLE_A11Y: 'Continue with Apple',
    SIGN_IN_CTA: 'Sign in',
    COMMERCIAL_PORTAL_PROMPT: 'Operate a commercial parking lot?',
    COMMERCIAL_PORTAL_CTA: 'Commercial Partner Login',
    COMMERCIAL_BADGE: 'Commercial Partner Portal',
    COMMERCIAL_STEP_1_OF_3: 'COMMERCIAL STEP 1 OF 3',
    COMMERCIAL_STEP_2_OF_3: 'COMMERCIAL STEP 2 OF 3',
    COMMERCIAL_STEP_3_OF_3: 'COMMERCIAL STEP 3 OF 3',
    COMMERCIAL_LOGIN_TITLE: 'Commercial Partner Sign In',
    COMMERCIAL_LOGIN_SUBTITLE:
      'Manage dedicated PullOver bays, Instant Bookings, Gate QR verification, and daily cash logs.',
    COMMERCIAL_LOGIN_PHONE_LABEL: 'BUSINESS / GATE PHONE NUMBER',
    COMMERCIAL_LOGIN_CTA: 'Send Verification Code',
    COMMERCIAL_LOGIN_PRIVACY_NOTE:
      'This number is verified via OTP and used to secure your commercial operator account.',
    COMMERCIAL_LOGIN_SWITCH_PERSONAL: 'Looking to park or host a private space? Use Personal Login',
    COMMERCIAL_TERMS_TITLE: 'Commercial Partner Terms',
    COMMERCIAL_TERMS_SUBTITLE:
      'Review our detailed operator SLA, cash settlement, and mandatory subscription policy before continuing.',
    COMMERCIAL_TERMS_AGREE_CHECKBOX:
      'I have read and agree to the Commercial Partner Terms, Quota SLA & Mandatory Subscription Policy',
    COMMERCIAL_TERMS_ACCEPT_CTA: 'Accept Commercial Terms & Continue',
    COMMERCIAL_TERMS_LEGAL_NOTE:
      'Violation of locked cash rates or dedicated bay quotas may result in listing suspension.',
    SUBSCRIPTION_GATE_BADGE: 'Subscription Required',
    SUBSCRIPTION_QUESTION_TITLE: 'Do you have an active commercial subscription?',
    SUBSCRIPTION_QUESTION_SUBTITLE:
      'Commercial Lot Owners must hold an active subscription to unlock Lot Dashboard, Quota Setup, Parking Log, and Settings.',
    SUBSCRIPTION_DEV_NOTE:
      'Development & Testing Gate: Select Yes or No below. Full billing authentication and authorization will replace this check in production.',
    SUBSCRIPTION_YES_CTA: 'Yes, I have a subscription',
    SUBSCRIPTION_NO_CTA: 'No, I do not have a subscription',
    SUBSCRIPTION_LOCKED_TITLE: 'Commercial Workspace Locked',
    SUBSCRIPTION_LOCKED_BODY:
      'An active Commercial Lot subscription is mandatory to access any commercial tabs. There is no free trial or bypass workaround — activate a subscription or sign out to use a different account.',
    SUBSCRIPTION_SIGN_OUT_CTA: 'Sign Out & Return to Welcome',
    HOME_PLACEHOLDER: 'Your Home screen will be built here.',
    BACK_CTA: '← Back',
    STEP_1_OF_4: 'STEP 1 OF 4',
    STEP_2_OF_4: 'STEP 2 OF 4',
    STEP_3_OF_4: 'STEP 3 OF 4',
    STEP_4_OF_4: 'STEP 4 OF 4',
    COUNTRY_CODE_LABEL: '🇮🇳 +91',
    PHONE_TITLE: "What's your phone number?",
    PHONE_DESCRIPTION: "We'll use your number to verify your account and help keep PullOver secure.",
    PHONE_LABEL: 'PHONE NUMBER',
    PHONE_PLACEHOLDER: 'Enter 10-digit number',
    PHONE_CONTINUE_CTA: 'Continue',
    PHONE_PRIVACY_NOTE: 'Your phone number will only be used for account verification.',
    OTP_TITLE: 'Verify your number',
    OTP_DESCRIPTION: 'Enter the 6-digit verification code sent to',
    OTP_LABEL: 'VERIFICATION CODE',
    OTP_RESEND_COUNTDOWN: (seconds: number): string =>
      `Resend code in 00:${String(seconds).padStart(2, '0')}`,
    OTP_RESEND_CTA: 'Resend OTP',
    OTP_VERIFY_CTA: 'Verify & Continue',
    OTP_PRIVACY_NOTE: 'Your number helps us keep the PullOver community secure.',
    INVALID_OTP_TITLE: 'Invalid OTP',
    INVALID_OTP_BODY: 'Please enter the correct OTP.',
    OTP_RESENT_TITLE: 'OTP Resent',
    OTP_RESENT_LIVE_BODY: 'A new verification code has been sent to your mobile number.',
    OTP_RESENT_DEMO_BODY: 'Verification code re-sent (use 123456 in local preview).',
    ROLE_SCREEN_TITLE: 'How will you use PullOver?',
    ROLE_SCREEN_SUBTITLE: 'You can switch or add roles anytime from Profile.',
    ROLE_DRIVER_DESC:
      'Find & reserve empty driveways, parking spaces, and commercial garage bays across the city.',
    ROLE_DRIVER_NOTE: 'Free to Join · Pay Cash at Spot',
    ROLE_HOMEOWNER_DESC:
      'Turn your empty private driveway or carport into extra income when you are away. 100% direct cash.',
    ROLE_HOMEOWNER_NOTE: '100% Free Listing · Zero Commission',
    ROLE_COMMERCIAL_DESC:
      'List commercial multi-bay facilities, monitor quotas, and accept instant parkers via QR.',
    ROLE_COMMERCIAL_NOTE: 'Subscription Tier Required',
    ROLE_CONTINUE_CTA: (roleLabel: string): string => `Continue as ${roleLabel}`,
    PROFILE_SETUP_PILL: 'Optional',
    PROFILE_SETUP_TITLE: 'Personalize your profile',
    PROFILE_SETUP_SUBTITLE: 'Add a photo and short bio so hosts and drivers recognize you.',
    PROFILE_SETUP_ADD_PHOTO: 'Add Photo',
    PROFILE_SETUP_CHANGE_PHOTO: 'Change Photo',
    PROFILE_SETUP_REMOVE_PHOTO: 'Remove Photo',
    PROFILE_SETUP_BIO_LABEL: 'SHORT BIO',
    PROFILE_SETUP_BIO_PLACEHOLDER: 'e.g. Daily commuter in Koramangala or responsive driveway host.',
    PROFILE_SETUP_SAVE_CTA: 'Save & Continue',
    PROFILE_SETUP_SKIP_CTA: 'Skip for now',
    TERMS_SCREEN_TITLE: 'Community Terms',
    TERMS_SCREEN_SUBTITLE: 'Please review our core rules before using PullOver.',
    TERMS_AGREE_CHECKBOX: 'I agree to the Cash Terms & Community Rules',
    TERMS_ACCEPT_CTA: 'Accept & Continue',
    SUBSCRIPTION_TITLE: 'Commercial Lot Plans',
    SUBSCRIPTION_SUBTITLE: 'Choose a tier based on the total number of parking bays you operate.',
    SUBSCRIPTION_SELECTED_BADGE: 'Selected',
    SUBSCRIPTION_CONTINUE_CTA: (planName: string): string => `Continue with ${planName}`,
    SUBSCRIPTION_PREVIEW_NOTICE:
      'Your plan choice is saved for this local preview. No payment method or online checkout is collected here.',
  },
  vehicleFit: {
    FITS_BIKE_BAY: 'Fits this bike bay',
    LENGTH_EXCEEDED: (maxLengthM: number): string =>
      `Vehicle length exceeds ${maxLengthM.toFixed(1)}m bay`,
    WIDTH_EXCEEDED: (maxWidthM: number): string =>
      `Vehicle width exceeds ${maxWidthM.toFixed(1)}m bay`,
    HEIGHT_EXCEEDED: (maxHeightM: number): string =>
      `Vehicle height exceeds ${maxHeightM.toFixed(1)}m clearance`,
    FITS_VEHICLE: (vehicleName: string): string => `Fits ${vehicleName}`,
  },
  vehicles: {
    LIST_TITLE: 'My Vehicles',
    LIST_SUBTITLE: 'Select your active vehicle for Smart Fit checks',
    FORM_TITLE: 'Add Vehicle',
    FORM_EDIT_TITLE: 'Edit Vehicle',
    FORM_SUBTITLE: 'Dimensions power Smart Vehicle Fit checks',
    MISSING_DETAILS_TITLE: 'Missing details',
    MISSING_DETAILS_BODY: 'Please enter vehicle name and plate number.',
    FILTER_ALL: 'All',
    FILTER_CARS: 'Cars',
    FILTER_BIKES: 'Bikes',
    TYPE_CAR_LABEL: 'Car',
    TYPE_BIKE_LABEL: 'Bike',
    TYPE_BIKE_OPTION: 'Bike / Scooter',
    DEFAULT_CATEGORY_CAR: 'Sedan',
    DEFAULT_CATEGORY_BIKE: 'Standard',
    DEFAULT_COLOR: 'Silver',
    ACTIVE_BADGE: 'Active',
    ADD_VEHICLE_CTA: 'Add New Vehicle',
    SAVE_VEHICLE_CTA: 'Save Vehicle',
    UPDATE_VEHICLE_CTA: 'Update Vehicle',
    DELETE_VEHICLE_CTA: 'Delete Vehicle',
    DELETE_CONFIRM_TITLE: 'Delete this vehicle?',
    DELETE_CONFIRM_BODY: 'This vehicle will be removed from your PullOver account.',
    DELETE_CANCEL: 'Cancel',
    EDIT_A11Y: (name: string): string => `Edit ${name}`,
    FIELD_TYPE: 'TYPE',
    FIELD_NAME: 'MODEL NAME',
    FIELD_PLATE: 'PLATE NUMBER',
    FIELD_CATEGORY: 'CATEGORY',
    FIELD_COLOR: 'COLOR',
    FIELD_DIMENSIONS: 'DIMENSIONS (METERS)',
    PLACEHOLDER_NAME: 'e.g. Hyundai i20',
    PLACEHOLDER_PLATE: 'e.g. MH-01-AB-1234',
    PLACEHOLDER_CATEGORY: 'Sedan',
    PLACEHOLDER_COLOR: 'White',
    PLACEHOLDER_LENGTH: 'L',
    PLACEHOLDER_WIDTH: 'W',
    PLACEHOLDER_HEIGHT: 'H',
    EMPTY_TITLE: 'No vehicles added yet',
    EMPTY_BODY: 'Add your car or bike to unlock Smart Vehicle Fit checks when exploring spots.',
    EMPTY_FILTER_TITLE: 'No matching vehicles',
    EMPTY_FILTER_BODY: 'Try switching the filter above or add a new vehicle.',
    LOAD_ERROR_TITLE: 'Could not load vehicles',
    RETRY_CTA: 'Retry',
    SAVED_NOTICE: 'Vehicle added to your garage.',
    UPDATED_NOTICE: 'Vehicle details updated.',
    DELETED_NOTICE: 'Vehicle removed.',
  },
  explore: {
    DRIVER_MODE_LABEL: 'Driver mode',
    WORKSPACE_EYEBROW: 'Driver workspace',
    HEADING: 'Explore parking',
    SUBHEADING: 'Find a space for an hour or a few days.',
    LOCATION_LABEL: 'Location',
    LOCATION_PLACEHOLDER: 'Koramangala, HSR, Indiranagar...',
    DATE_LABEL: 'Date',
    DATE_TODAY: 'Today',
    START_TIME_LABEL: 'Start time',
    START_TIME_NOW: 'Now',
    DURATION_LABEL: 'Duration (tap to change)',
    HOUR_UNIT: (hours: number): string => (hours === 1 ? 'hour' : 'hours'),
    VEHICLE_LABEL: 'Vehicle (tap to switch)',
    SEARCH_CTA: 'Search parking',
    ALL_SPACES_LABEL: 'All spaces',
    COVERED_FILTER_LABEL: 'Covered',
    EV_FILTER_LABEL: 'EV charging',
    AVAILABLE_ONLY_LABEL: 'Available only',
    RESULTS_TITLE: 'Parking results',
    RESULTS_META: (spotsCount: number, baysCount: number): string =>
      `${spotsCount} locations · ${baysCount} spaces available`,
    SORT_RECOMMENDED: 'Recommended',
    SORT_NEAREST: 'Nearest first',
    SORT_PRICE: 'Lowest price',
    SORT_RATING: 'Highest rated',
    VIEW_LIST: 'List',
    VIEW_MAP: 'Map',
    EMPTY_TITLE: 'No spots match your filters',
    EMPTY_SUBTITLE: 'Try clearing your search or switching vehicle type.',
    MAP_PINS_TITLE: 'Nearby Parking Pins',
    MAP_PINS_SUBTITLE: 'Tap a pin to view spot details & cash pricing',
    DETAILS_TITLE: 'Spot Details',
    SAVE_SPOT_A11Y: 'Toggle favourite spot',
    OPEN_PROFILE_A11Y: 'Open Profile',
    LOCKED_CASH_RATE_LABEL: 'Locked Cash Rate',
    CASH_BOOKING_PREVIEW_TITLE: 'Cash Booking Preview',
    CASH_BOOKING_PREVIEW_BODY: (rateText: string, spotName: string): string =>
      `Locked rate: ${rateText}/hr at ${spotName}. Booking Summary & Live Session screens will be wired in the next step.`,
    FIT_CLEARED: 'Smart Fit: Cleared',
    FIT_TOO_TIGHT: 'Smart Fit: Too Tight',
    HOME_DRIVEWAY_LABEL: 'Home Driveway',
    COMMERCIAL_LOT_LABEL: 'Commercial Lot',
    COVERED_BADGE: 'Covered',
    DRIVEWAY_BADGE: 'Driveway',
    LOT_BADGE: 'Lot',
  },
  bookings: {
    MY_BOOKINGS_TITLE: 'My Bookings',
    DETAILS_TITLE: 'Booking Details',
    ACTIVE_OR_UPCOMING: (count: number): string =>
      count === 1 ? '1 active booking' : `${count} active bookings`,
    TAB_ACTIVE: 'Active',
    TAB_COMPLETED: 'Completed',
    TAB_CANCELLED: 'Cancelled',
    STATUS_LIVE_SESSION: 'Live Session',
    STATUS_OVERSTAY: 'Overstay',
    STATUS_CONFIRMED: 'Confirmed',
    STATUS_PENDING: 'Pending Request',
    STATUS_COMPLETED: 'Completed',
    STATUS_CANCELLED: 'Cancelled',
    STATUS_DECLINED: 'Declined',
    STATUS_EXPIRED: 'Expired',
    STATUS_NO_SHOW: 'No-Show',
    TIMER_TIME_LEFT: 'TIME REMAINING',
    TIMER_OVERSTAY: 'OVERSTAY DURATION',
    TIMER_ARRIVAL_GRACE: 'ARRIVAL GRACE WINDOW',
    TIMER_REQUEST_WINDOW: 'HOST RESPONSE WINDOW',
    TIMER_ELAPSED: 'Elapsed',
    TIMER_SCHEDULED: 'Scheduled',
    TIMER_LEFT_SUFFIX: 'left',
    TIMER_OVERSTAY_SUFFIX: 'overstay',
    PRE_EXPIRY_WARNING: 'Less than 15 min remaining',
    EXTENSION_APPLIED: (minutes: number): string => `+${minutes} min extension added`,
    CASH_ESTIMATE_TITLE: 'Cash Settlement Preview',
    CASH_BASE_RATE: 'Base parking rate',
    CASH_OVERSTAY_FEE: 'Overstay fee',
    CASH_GRACE_ZERO: 'Grace active · ₹0',
    CASH_TOTAL_LABEL: 'Estimated cash at spot',
    CASH_PAID_LABEL: (amountText: string): string => `${amountText} cash paid`,
    CASH_ZERO_CANCELLED: '₹0 · Cancelled with no penalty',
    SPOT_VEHICLE_TITLE: 'Spot & Vehicle',
    BOOKING_ID_PREFIX: 'Booking ID',
    VIEW_DETAILS_CTA: 'View Timer & Details',
    EXPLORE_SPOTS_CTA: 'Explore Parking Spots',
    ACTION_CHECK_IN: 'Start Session (Check In)',
    ACTION_EXTEND: (minutes: number): string => `Extend +${minutes}m`,
    ACTION_END_SESSION: 'End Session & Pay Cash',
    ACTION_CANCEL_BOOKING: 'Cancel Booking',
    ACTION_CALL_OWNER: 'Call Owner',
    ACTION_CALL_LOT: 'Call Lot',
    ACTION_CHAT_HOST: 'Chat with Host',
    COMMERCIAL_NO_CHAT_NOTE: 'Commercial lot · Gate QR & phone only',
    CHAT_COMING_SOON_TITLE: 'Home Parking Chat',
    CHAT_COMING_SOON_BODY: 'In-app host chat will be wired in the next step.',
    EMPTY_ACTIVE_TITLE: 'No active bookings',
    EMPTY_ACTIVE_BODY:
      'Your live parking sessions and upcoming reservations will show up here with a live countdown.',
    EMPTY_COMPLETED_TITLE: 'No completed bookings yet',
    EMPTY_COMPLETED_BODY: 'Finished parking sessions and cash receipts will appear here.',
    EMPTY_CANCELLED_TITLE: 'No cancelled bookings',
    EMPTY_CANCELLED_BODY: 'Any cancelled, declined, or expired bookings will be listed here.',
    END_SESSION_CONFIRM_TITLE: 'Complete parking session?',
    END_SESSION_CONFIRM_BODY: (amountText: string): string =>
      `Confirm you have settled ${amountText} in cash at the spot. This booking will move to Completed.`,
    CANCEL_CONFIRM_TITLE: 'Cancel this booking?',
    CANCEL_CONFIRM_BODY: 'You will not be charged any cancellation fee. This booking will move to Cancelled.',
    CONFIRM_ACTION: 'Confirm',
    KEEP_BOOKING: 'Keep Booking',
    DEFAULT_CANCELLATION_REASON: 'Cancelled within free grace window',
    PLACEHOLDER: 'Bookings list and active parking session shortcuts will live here.',
  },
  notFound: {
    SPOT_NOT_FOUND: 'This parking spot could not be found or is no longer listed.',
    BOOKING_NOT_FOUND: 'We could not find that booking.',
    CHAT_THREAD_NOT_FOUND: 'This chat conversation is unavailable.',
    ROUTE_NOT_FOUND: 'The requested screen could not be found.',
  },
  notExist: {
    VEHICLE_NOT_EXIST: 'Selected vehicle no longer exists. Please choose another vehicle.',
    USER_NOT_EXIST: 'User profile does not exist or has been removed.',
  },
  validation: {
    REQUIRED_FIELD: 'This field is required.',
    INVALID_PHONE: 'Enter a valid 10-digit Indian mobile number.',
    INVALID_OTP: 'Enter the 6-digit verification code.',
    INVALID_PLATE: 'Enter a valid vehicle registration plate.',
    INVALID_DIMENSIONS: 'Vehicle dimensions must be greater than zero.',
    INVALID_RATE: 'Enter a valid hourly cash rate.',
    TERMS_REQUIRED: 'You must accept the cash-only and liability terms to continue.',
    DISPUTE_DETAILS_REQUIRED: 'Please describe the issue before submitting.',
  },
  auth: {
    OTP_SENT: 'Verification code sent to your mobile number.',
    OTP_EXPIRED: 'Verification code expired. Request a new code to continue.',
    OTP_RESEND_WAIT: (seconds: number): string =>
      `You can request a new verification code in ${Math.max(1, Math.ceil(seconds))}s.`,
    SESSION_EXPIRED: 'Your session has expired. Please sign in again.',
    GOV_ID_REQUIRED: 'Government ID verification is required for this action.',
  },
  booking: {
    CASH_ONLY_NOTICE: 'Cash at spot only — no online payments or hidden platform fees.',
    FREE_CANCEL_NOTICE: 'Free cancellation while the homeowner request is pending.',
    QUOTA_EXHAUSTED: 'This commercial lot just reached full capacity for your vehicle type.',
    SPOT_OCCUPIED: 'This spot was just marked occupied. Choose another nearby spot.',
    BOOKING_ALREADY_ACCEPTED: 'This booking request has already been handled.',
    PIN_LOCKED_OUT: (retryAfterSeconds?: number): string =>
      typeof retryAfterSeconds === 'number' && retryAfterSeconds > 0
        ? `Too many incorrect check-in PIN attempts. Try again in ${Math.ceil(retryAfterSeconds)}s.`
        : 'Too many incorrect check-in PIN attempts. Please wait before trying again.',
    DISPUTE_WINDOW_CLOSED: 'The 24-hour post-session dispute window has closed.',
    COMMERCIAL_CHAT_DISABLED: 'In-app chat is only available for Home Parking bookings.',
  },
  network: {
    OFFLINE: 'You appear to be offline. Showing cached data where available.',
    TIMEOUT: 'The request timed out. Please check your connection and try again.',
    GENERIC_ERROR: 'Something went wrong. Please try again.',
    BOUNDARY_TITLE: 'Something went wrong',
    BOUNDARY_BODY: 'An unexpected display error occurred. Tap below to reload this screen.',
    BOUNDARY_RETRY: 'Try Again',
  },
  uiKit: {
    GO_BACK: 'Go back',
    DISMISS_NOTICE: 'Dismiss notification',
    QR_UNAVAILABLE: 'QR ticket unavailable right now.',
    QR_SCAN_HINT: 'Show this QR code at the gate or to your host to check in.',
  },
  navigation: {
    ROLE_SWITCHER_TITLE: 'Switch Workspace',
    ROLE_SWITCHER_SUBTITLE: 'Choose which PullOver role you want to use right now.',
    SWITCH_ROLE_BUTTON: 'Switch Role Workspace',
    COMMERCIAL_NO_CHAT_NOTE: 'Commercial Lot workspace uses Instant Book, QR/PIN, and direct phone calls only (no in-app chat).',
    COMMERCIAL_DASHBOARD_SUBTITLE: 'Live Car & Bike bay quotas, Gate QR check-in, and Instant Booking feed.',
    COMMERCIAL_SETUP_SUBTITLE: 'Dedicated PullOver bay quotas, height clearances, and hourly/daily cash rates.',
    COMMERCIAL_LOG_SUBTITLE: 'Daily & monthly cash-at-spot ledger, active parked vehicles, and CSV export.',
    PERSONAL_SCOPE_NOTE:
      'Signed in with a Personal account. You can switch between Driver and Private Space Owner here; Commercial Lot access requires signing in with Commercial Partner credentials.',
    COMMERCIAL_SCOPE_NOTE:
      'Signed in with Commercial Partner credentials. Switching to Driver or Private Space Owner requires signing out and using Personal Login.',
    SWITCH_TO_COMMERCIAL_LOGIN_CTA: 'Sign in as Commercial Partner',
    SWITCH_TO_PERSONAL_LOGIN_CTA: 'Sign in as Driver / Private Space Owner',
    REQUIRES_COMMERCIAL_LOGIN_BADGE: 'Commercial Login Required',
    REQUIRES_PERSONAL_LOGIN_BADGE: 'Personal Login Required',
    WORKSPACE_PLACEHOLDER_BODY: 'This workspace screen will be built in Module 4.',
  },
  profile: {
    TITLE: 'Profile',
    MY_RATING_LABEL: 'My Rating',
    VERIFIED_BADGE: 'Verified',
    MENU_BOOKINGS: 'My Bookings',
    MENU_FAVOURITES: 'My Favourites',
    MENU_PAYMENTS: 'My Payments',
    MENU_PAYMENTS_SUBTITLE: 'Cards, UPI & Cash at Spot',
    MENU_REFERRALS: 'Refer and Earn',
    MENU_REFERRALS_SUBTITLE: (amountText: string): string => `Get ${amountText}`,
    MENU_HELP: 'Help',
    MENU_SETTINGS: 'Settings',
    SAVED_SPOTS_COUNT: (count: number): string =>
      count === 1 ? '1 saved spot' : `${count} saved spots`,
    ROLE_SWITCH_TITLE: 'Switch Role Workspace',
    ROLE_SWITCH_NOTE: 'Temporary quick switcher — moving to its own page soon.',
    EDIT_TITLE: 'Personal Info',
    EDIT_SUBTITLE: 'Keep your profile details up to date',
    EDIT_CHANGE_PHOTO: 'Change Photo',
    EDIT_REMOVE_PHOTO: 'Remove Photo',
    EDIT_OAUTH_NOTE: 'Verified badge active · Google OAuth linking will be added soon.',
    EDIT_NAME_LABEL: 'Full Name',
    EDIT_PHONE_LABEL: 'Phone Number',
    EDIT_EMAIL_LABEL: 'Email Address',
    EDIT_CITY_LABEL: 'City',
    EDIT_SAVE_CTA: 'Save Changes',
    EDIT_SAVED_TITLE: 'Profile Updated',
    EDIT_SAVED_BODY: 'Your personal information has been saved.',
    EDIT_INVALID_NAME: 'Please enter your full name.',
    EDIT_INVALID_PHONE: 'Enter a valid 10-digit mobile number.',
    EDIT_PHOTO_PERMISSION_TITLE: 'Photo Access Needed',
    EDIT_PHOTO_PERMISSION_BODY: 'Allow photo library access to update your profile picture.',
    RATING_TITLE: 'My Rating',
    RATING_SUBTITLE: 'Based on completed parking sessions',
    RATING_TOTAL_REVIEWS: (count: number): string =>
      count === 1 ? '1 rating received' : `${count} ratings received`,
    RATING_RELIABLE_PILL: 'Trusted Member',
    RATING_BREAKDOWN_TITLE: 'Rating Breakdown',
    RATING_FEEDBACK_TITLE: 'Recent Feedback',
    RATING_SORT_RECENT: 'Recent',
    RATING_SORT_HIGHEST: 'Highest',
    RATING_SORT_LOWEST: 'Lowest',
    RATING_EMPTY: 'No ratings received yet. Complete a parking session to build your score.',
    FAVOURITES_TITLE: 'My Favourites',
    FAVOURITES_SUBTITLE: 'Quick access to your saved parking spots',
    FAVOURITES_EMPTY_TITLE: 'No favourite spots yet',
    FAVOURITES_EMPTY_BODY: 'Tap the heart icon on any driveway or lot to save it here for faster booking.',
    FAVOURITES_EXPLORE_CTA: 'Explore Spots',
    FAVOURITES_REMOVED: 'Removed from favourites',
    PAYMENTS_TITLE: 'My Payments',
    PAYMENTS_SUBTITLE: 'Manage saved cards, UPI IDs & cash preference',
    PAYMENTS_CASH_BANNER_TITLE: 'Cash at Spot is Active',
    PAYMENTS_CASH_BANNER_BODY:
      'PullOver parking sessions settle in cash at the spot. Save cards or UPI IDs here for commercial plans and upcoming instant settlements.',
    PAYMENTS_SAVED_TITLE: 'Saved Payment Methods',
    PAYMENTS_ADD_NEW_TITLE: 'Add Payment Method',
    PAYMENTS_TAB_CARD: 'Credit / Debit Card',
    PAYMENTS_TAB_UPI: 'UPI ID',
    PAYMENTS_DEFAULT_BADGE: 'Default',
    PAYMENTS_SET_DEFAULT: 'Set Default',
    PAYMENTS_REMOVE: 'Remove',
    PAYMENTS_CARD_NUMBER_LABEL: 'Card Number',
    PAYMENTS_CARD_HOLDER_LABEL: 'Name on Card',
    PAYMENTS_CARD_EXPIRY_LABEL: 'Expiry (MM/YY)',
    PAYMENTS_ADD_CARD_CTA: 'Save Card',
    PAYMENTS_UPI_LABEL: 'UPI ID',
    PAYMENTS_UPI_HINT: 'Example: name@okhdfcbank or phone@ybl',
    PAYMENTS_ADD_UPI_CTA: 'Verify & Save UPI',
    PAYMENTS_INVALID_CARD: 'Enter a valid 16-digit card number, cardholder name, and MM/YY expiry.',
    PAYMENTS_INVALID_UPI: 'Enter a valid UPI ID (e.g. name@upi).',
    PAYMENTS_EMPTY: 'No cards or UPI IDs saved yet.',
    REFERRALS_TITLE: 'Refer and Earn',
    REFERRALS_SUBTITLE: 'Invite friends and earn parking rewards',
    REFERRALS_HERO_TITLE: (amountText: string): string => `Give ${amountText}, Get ${amountText}`,
    REFERRALS_HERO_BODY:
      'Share your code with friends. When they complete their first PullOver parking session, you both earn rewards.',
    REFERRALS_CODE_LABEL: 'Your Referral Code',
    REFERRALS_COPY_CTA: 'Copy Code',
    REFERRALS_COPIED_CTA: 'Code Copied!',
    REFERRALS_SHARE_CTA: 'Share Invite',
    REFERRALS_SHARE_MESSAGE: (code: string, amountText: string): string =>
      `Park smarter with PullOver! Use my referral code ${code} to get ${amountText} on your first booking.`,
    REFERRALS_TOTAL_EARNED: 'Total Earned',
    REFERRALS_FRIENDS_JOINED: 'Friends Invited',
    REFERRALS_HOW_TITLE: 'How it works',
    REFERRALS_STEP_1: 'Share your unique referral code with friends or family.',
    REFERRALS_STEP_2: 'They sign up on PullOver and book any Home Driveway or Commercial Lot.',
    REFERRALS_STEP_3: (amountText: string): string =>
      `Once their first session finishes, ${amountText} is credited to both accounts.`,
    REFERRALS_HISTORY_TITLE: 'Referral Activity',
    REFERRALS_STATUS_COMPLETED: 'Earned',
    REFERRALS_STATUS_PENDING: 'Pending first park',
    HELP_TITLE: 'Help & Support',
    HELP_SUBTITLE: 'FAQs, safety & 24/7 support',
    HELP_CONTACT_TITLE: 'Need Quick Help?',
    HELP_CALL_CTA: 'Call Support',
    HELP_EMAIL_CTA: 'Email Us',
    HELP_DISPUTE_TITLE: '24-Hour Dispute Window',
    HELP_DISPUTE_BODY:
      'Have an issue with a completed session? Report it within 24 hours from your booking receipt with photo evidence.',
    HELP_FAQ_TITLE: 'Frequently Asked Questions',
    HELP_SEARCH_PLACEHOLDER: 'Search help topics...',
    HELP_NO_RESULTS: 'No matching help articles found. Try calling or emailing our team.',
    SETTINGS_TITLE: 'Settings',
    SETTINGS_SUBTITLE: 'Theme, notifications & account controls',
    SETTINGS_APPEARANCE_TITLE: 'Appearance',
    SETTINGS_APPEARANCE_SUBTITLE: 'Choose how PullOver looks on your device',
    SETTINGS_THEME_SYSTEM: 'System',
    SETTINGS_THEME_LIGHT: 'Light',
    SETTINGS_THEME_DARK: 'Dark',
    SETTINGS_NOTIFICATIONS_TITLE: 'Notification Preferences',
    SETTINGS_NOTIF_BOOKINGS: 'Booking Updates',
    SETTINGS_NOTIF_BOOKINGS_DESC: 'Request approvals, confirmations, and cancellations',
    SETTINGS_NOTIF_TIMERS: 'Session & Overstay Alerts',
    SETTINGS_NOTIF_TIMERS_DESC: '15-minute pre-expiry warnings and grace reminders',
    SETTINGS_NOTIF_CHAT: 'Host Messages',
    SETTINGS_NOTIF_CHAT_DESC: 'In-app chat alerts for Home Parking bookings',
    SETTINGS_NOTIF_REFERRALS: 'Referral Rewards',
    SETTINGS_NOTIF_REFERRALS_DESC: 'Updates when invited friends complete their first park',
    SETTINGS_NOTIF_PROMOS: 'Tips & Feature Updates',
    SETTINGS_NOTIF_PROMOS_DESC: 'Occasional product updates and new area launches',
    SETTINGS_ACCOUNT_TITLE: 'Account & Legal',
    SETTINGS_GOV_ID_LABEL: 'Government ID Verification',
    SETTINGS_GOV_ID_STATUS_VERIFIED: 'Verified',
    SETTINGS_TERMS_LABEL: 'Community Terms & Cash Rules',
    SETTINGS_TERMS_REF_SUBTITLE: 'Your accepted PullOver rules for reference',
    SETTINGS_TERMS_ACCEPTED_BADGE: 'Accepted',
    SETTINGS_VERSION_LABEL: 'App Version',
    SETTINGS_DANGER_TITLE: 'Session & Account Actions',
    SETTINGS_LOGOUT_CTA: 'Log Out',
    SETTINGS_LOGOUT_CONFIRM_TITLE: 'Log out of PullOver?',
    SETTINGS_LOGOUT_CONFIRM_BODY: 'You can sign back in anytime with your phone number.',
    SETTINGS_DELETE_CTA: 'Delete Account',
    SETTINGS_DELETE_CONFIRM_TITLE: 'Delete your account?',
    SETTINGS_DELETE_CONFIRM_BODY:
      'This will remove your local profile, saved payment methods, and sign you out. This action cannot be undone.',
    SETTINGS_CANCEL: 'Cancel',
  },
} as const;

/**
 * Resolves a structured backend ApiError into a safe, user-facing message.
 * Uses machine-readable `error.code` first (with optional dynamic `details`),
 * then falls back to `error.message` or a generic offline/network message.
 */
export function resolveApiErrorMessage(error: Partial<ApiError> | null | undefined): string {
  if (!error) return MESSAGES.network.GENERIC_ERROR;

  const retryAfterSeconds =
    typeof error.details?.retryAfterSeconds === 'number' ? error.details.retryAfterSeconds : undefined;

  switch (error.code) {
    case API_ERROR_CODES.SPOT_NOT_FOUND:
      return MESSAGES.notFound.SPOT_NOT_FOUND;
    case API_ERROR_CODES.BOOKING_NOT_FOUND:
      return MESSAGES.notFound.BOOKING_NOT_FOUND;
    case API_ERROR_CODES.CHAT_THREAD_NOT_FOUND:
      return MESSAGES.notFound.CHAT_THREAD_NOT_FOUND;
    case API_ERROR_CODES.VEHICLE_NOT_EXIST:
      return MESSAGES.notExist.VEHICLE_NOT_EXIST;
    case API_ERROR_CODES.USER_NOT_EXIST:
      return MESSAGES.notExist.USER_NOT_EXIST;
    case API_ERROR_CODES.OTP_EXPIRED:
      return MESSAGES.auth.OTP_EXPIRED;
    case API_ERROR_CODES.OTP_RATE_LIMITED:
      return retryAfterSeconds !== undefined
        ? MESSAGES.auth.OTP_RESEND_WAIT(retryAfterSeconds)
        : MESSAGES.network.GENERIC_ERROR;
    case API_ERROR_CODES.SESSION_EXPIRED:
    case API_ERROR_CODES.UNAUTHORIZED:
      return MESSAGES.auth.SESSION_EXPIRED;
    case API_ERROR_CODES.GOV_ID_REQUIRED:
      return MESSAGES.auth.GOV_ID_REQUIRED;
    case API_ERROR_CODES.QUOTA_EXHAUSTED:
      return MESSAGES.booking.QUOTA_EXHAUSTED;
    case API_ERROR_CODES.SPOT_OCCUPIED:
      return MESSAGES.booking.SPOT_OCCUPIED;
    case API_ERROR_CODES.BOOKING_ALREADY_ACCEPTED:
      return MESSAGES.booking.BOOKING_ALREADY_ACCEPTED;
    case API_ERROR_CODES.PIN_LOCKED_OUT:
      return MESSAGES.booking.PIN_LOCKED_OUT(retryAfterSeconds);
    case API_ERROR_CODES.DISPUTE_WINDOW_CLOSED:
      return MESSAGES.booking.DISPUTE_WINDOW_CLOSED;
    case API_ERROR_CODES.NETWORK_OFFLINE:
      return MESSAGES.network.OFFLINE;
    case API_ERROR_CODES.REQUEST_TIMEOUT:
      return MESSAGES.network.TIMEOUT;
    default:
      return error.message && error.message.trim().length > 0
        ? error.message
        : MESSAGES.network.GENERIC_ERROR;
  }
}
