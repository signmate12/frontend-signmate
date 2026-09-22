export type Language = "en" | "kh";

export interface Translations {
  nav: {
    dashboard: string;
    translate: string;
    features: string;
    howItWorks: string;
    aboutUs: string;
    admin: string;
    signIn: string;
    signOut: string;
    apiStatus: string;
    online: string;
    offline: string;
    checking: string;
    lightMode: string;
    darkMode: string;
    language: string;
    khmer: string;
    english: string;
  };
  dashboard: {
    welcome: string;
    welcomeSub: string;
    badge: string;
    quickActionsTitle: string;
    quickActionsSubtitle: string;
    liveCameraTitle: string;
    liveCameraDesc: string;
    imageTranslateTitle: string;
    imageTranslateDesc: string;
    videoTranslateTitle: string;
    videoTranslateDesc: string;
    dictionaryTitle: string;
    dictionaryDesc: string;
    startNow: string;
    statsTitle: string;
    totalTranslations: string;
    avgConfidence: string;
    savedSigns: string;
    streakDays: string;
    recentHistoryTitle: string;
    recentHistorySub: string;
    noHistory: string;
    colSign: string;
    colMeaning: string;
    colConfidence: string;
    colMode: string;
    colTime: string;
    colAction: string;
    quickReferenceTitle: string;
    quickReferenceSub: string;
    practiceSign: string;
    systemStatusTitle: string;
    systemStatusSub: string;
    modelEngine: string;
    backendApi: string;
    mediaPipeStatus: string;
    adminJumpTitle: string;
    adminJumpDesc: string;
    goToAdmin: string;
    profileTitle: string;
    profileSubtitle: string;
    viewProfile: string;
    closeProfile: string;
    userId: string;
    username: string;
    fullName: string;
    email: string;
    roles: string;
    verified: string;
    unverified: string;
    accountActive: string;
    sessionStatus: string;
    signInPrompt: string;
    signInDesc: string;
  };
  hero: {
    badge: string;
    titlePart1: string;
    titleHighlight: string;
    subtitle: string;
    startTranslating: string;
    learnMore: string;
    scrollPrompt: string;
  };
  features: {
    sectionTitle: string;
    sectionSubtitle: string;
    cameraTitle: string;
    cameraDesc: string;
    imageTitle: string;
    imageDesc: string;
    videoTitle: string;
    videoDesc: string;
  };
  howItWorks: {
    sectionBadge: string;
    sectionTitle: string;
    sectionSubtitle: string;
    step1Title: string;
    step1Desc: string;
    step2Title: string;
    step2Desc: string;
    step3Title: string;
    step3Desc: string;
  };
  about: {
    sectionBadge: string;
    sectionTitle: string;
    sectionSubtitle: string;
    missionTitle: string;
    missionDesc: string;
    privacyTitle: string;
    privacyDesc: string;
    communityTitle: string;
    communityDesc: string;
  };
  translate: {
    title: string;
    subtitle: string;
    tabCamera: string;
    tabImage: string;
    tabVideo: string;
    startCamera: string;
    stopCamera: string;
    loadingCamera: string;
    recording: string;
    cameraPrompt: string;
    imageUploadTitle: string;
    imageUploadDesc: string;
    imageDragText: string;
    imageFormats: string;
    selectImage: string;
    videoUploadTitle: string;
    videoUploadDesc: string;
    videoDragText: string;
    videoFormats: string;
    selectVideo: string;
    uploading: string;
    analyzing: string;
    complete: string;
    outputTitle: string;
    active: string;
    idle: string;
    predictedText: string;
    waitingInput: string;
    confidence: string;
    model: string;
    recentHistory: string;
    noHistory: string;
    status: string;
    ready: string;
    copied: string;
    copyTooltip: string;
    authRequiredTitle: string;
    authRequiredDesc: string;
    speak: string;
    sentenceBuilder: string;
    clearSentence: string;
    speakSentence: string;
    emptySentence: string;
  };
  admin: {
    title: string;
    subtitle: string;
    refresh: string;
    totalUsers: string;
    activeUsers: string;
    disabledUsers: string;
    searchPlaceholder: string;
    filterAll: string;
    filterUser: string;
    filterResearcher: string;
    filterAdmin: string;
    colUser: string;
    colRoles: string;
    colStatus: string;
    colEmail: string;
    colActions: string;
    noUsers: string;
    role: string;
    account: string;
    email: string;
    grantResearcher: string;
    revokeResearcher: string;
    enableAccount: string;
    disableAccount: string;
    sendVerification: string;
    sendPasswordReset: string;
    prev: string;
    next: string;
    pageOf: string;
    accessDeniedTitle: string;
    accessDeniedDesc: string;
    authRequiredTitle: string;
    authRequiredDesc: string;
    tabUsers: string;
    tabModels: string;
    viewProfile: string;
    profileTitle: string;
    profileSubtitle: string;
    userId: string;
    copied: string;
    copyId: string;
    createdAt: string;
    verified: string;
    unverified: string;
    statusActive: string;
    statusDisabled: string;
    close: string;
    activeModel: string;
    modelLive: string;
    accuracy: string;
    confidenceRange: string;
    vocabulary: string;
    classes: string;
    architecture: string;
    reload: string;
    reloading: string;
    samplesMatrix: string;
    train: string;
    val: string;
    test: string;
    researchers: string;
  };
  footer: {
    rights: string;
    tagline: string;
  };
}

export const translations: Record<Language, Translations> = {
  en: {
    nav: {
      dashboard: "Dashboard",
      translate: "Translate",
      features: "Features",
      howItWorks: "How It Works",
      aboutUs: "About Us",
      admin: "Admin",
      signIn: "Sign In",
      signOut: "Sign Out",
      apiStatus: "API Status",
      online: "Online",
      offline: "Offline",
      checking: "Checking…",
      lightMode: "Light Mode",
      darkMode: "Dark Mode",
      language: "Language",
      khmer: "ភាសាខ្មែរ (KH)",
      english: "English (EN)",
    },
    dashboard: {
      welcome: "Welcome back",
      welcomeSub: "Manage your sign translation sessions, practice vocabulary, and view real-time AI statistics.",
      badge: "User Workspace",
      quickActionsTitle: "Quick Translation Hub",
      quickActionsSubtitle: "Select your input mode to start recognizing Khmer Sign Language.",
      liveCameraTitle: "Live Camera",
      liveCameraDesc: "Real-time webcam translation with MediaPipe 21-hand landmark detection.",
      imageTranslateTitle: "Image Analysis",
      imageTranslateDesc: "Upload photos containing sign gestures for instant classification.",
      videoTranslateTitle: "Video Upload",
      videoTranslateDesc: "Process recorded sign videos for continuous temporal sign recognition.",
      dictionaryTitle: "Sign Library",
      dictionaryDesc: "Explore vocabulary, hand configurations, and common Khmer sign phrases.",
      startNow: "Launch Now",
      statsTitle: "Translation Metrics",
      totalTranslations: "Total Translations",
      avgConfidence: "Avg. Confidence",
      savedSigns: "Vocabulary Signs",
      streakDays: "Day Streak",
      recentHistoryTitle: "Recent Translations",
      recentHistorySub: "Logs of your latest sign language prediction sessions.",
      noHistory: "No recent translations recorded yet. Start a session to see history!",
      colSign: "Detected Sign (Khmer)",
      colMeaning: "English Meaning",
      colConfidence: "Confidence",
      colMode: "Mode",
      colTime: "Time",
      colAction: "Action",
      quickReferenceTitle: "Everyday Khmer Signs",
      quickReferenceSub: "Quick access to essential greetings, courtesies, and frequent phrases.",
      practiceSign: "Practice Sign",
      systemStatusTitle: "System & AI Engine Health",
      systemStatusSub: "Real-time diagnostics of backend services and inference engines.",
      modelEngine: "MediaPipe Vision Engine",
      backendApi: "FastAPI Backend Service",
      mediaPipeStatus: "21-Keypoint Tracking Ready",
      adminJumpTitle: "Administration Console",
      adminJumpDesc: "Manage users, access permissions, Keycloak credentials, and AI models.",
      goToAdmin: "Open Admin Panel",
      profileTitle: "User Profile & Account",
      profileSubtitle: "Your verified account credentials, roles, and authentication details.",
      viewProfile: "View Profile",
      closeProfile: "Close Profile",
      userId: "User ID (UUID)",
      username: "Username",
      fullName: "Full Name",
      email: "Email Address",
      roles: "Assigned Roles",
      verified: "Verified",
      unverified: "Unverified",
      accountActive: "Account Active",
      sessionStatus: "Authenticated Session",
      signInPrompt: "Sign In to Access Your Profile",
      signInDesc: "Log in with Keycloak to view personalized metrics and identity details.",
    },
    hero: {
      badge: "Khmer Sign Language · New foundation",
      titlePart1: "Communication should feel",
      titleHighlight: "natural.",
      subtitle:
        "SignMate is a fresh, privacy-minded workspace for translating Khmer Sign Language with a camera, images, or video.",
      startTranslating: "Start Translating",
      learnMore: "Learn More",
      scrollPrompt: "Scroll to explore",
    },
    features: {
      sectionTitle: "Modern Translation Workspace",
      sectionSubtitle:
        "Powered by real-time computer vision and machine learning designed specifically for Khmer Sign Language.",
      cameraTitle: "Live Camera",
      cameraDesc:
        "Real-time sign language detection using your webcam with MediaPipe hand tracking.",
      imageTitle: "Image Upload",
      imageDesc: "Upload a photo of a sign gesture and receive instant translation.",
      videoTitle: "Video Upload",
      videoDesc:
        "Upload a video recording for frame-by-frame gesture analysis and translation.",
    },
    howItWorks: {
      sectionBadge: "Simple 3-Step Process",
      sectionTitle: "How SignMate Works",
      sectionSubtitle: "Translating sign language has never been this straightforward and secure.",
      step1Title: "1. Capture Gesture",
      step1Desc: "Enable your live webcam or upload any sign language photo or video clip.",
      step2Title: "2. Real-time Detection",
      step2Desc: "MediaPipe vision tracks 21 hand landmarks per hand with high-speed GPU acceleration.",
      step3Title: "3. Instant Khmer Translation",
      step3Desc: "Our deep learning classifier translates hand gestures into natural Khmer text in milliseconds.",
    },
    about: {
      sectionBadge: "About SignMate",
      sectionTitle: "Bridging Communities Through Technology",
      sectionSubtitle: "Created to empower Deaf and Hard-of-Hearing individuals across Cambodia through accessible AI.",
      missionTitle: "Inclusion & Accessibility",
      missionDesc: "SignMate is dedicated to removing communication barriers in schools, workplaces, and daily life across Cambodia.",
      privacyTitle: "Privacy-First Architecture",
      privacyDesc: "Your camera feed is analyzed in real time. We prioritize user privacy and do not record or retain personal video without consent.",
      communityTitle: "Built for Khmer Sign Language",
      communityDesc: "Tailored specifically around the distinctive vocabulary and grammatical structure of Cambodian Sign Language.",
    },
    translate: {
      title: "Translation Workspace",
      subtitle: "Real-time Khmer Sign Language translation.",
      tabCamera: "Camera",
      tabImage: "Image",
      tabVideo: "Video",
      startCamera: "Start Camera",
      stopCamera: "Stop Camera",
      loadingCamera: "Loading camera…",
      recording: "Live Tracking",
      cameraPrompt: "Start the camera to detect signs",
      imageUploadTitle: "Image Upload",
      imageUploadDesc: "Upload a photo of a sign gesture for translation.",
      imageDragText: "Click or drag image to upload",
      imageFormats: "Supported formats: JPEG, PNG, WEBP.",
      selectImage: "Select Image",
      videoUploadTitle: "Video Upload",
      videoUploadDesc: "Upload a short video of sign language for translation.",
      videoDragText: "Click or drag video to upload",
      videoFormats: "Supported formats: MP4, WebM, MOV. Keep videos under 30 seconds.",
      selectVideo: "Select Video",
      uploading: "Uploading and analyzing...",
      analyzing: "Analyzing gesture...",
      complete: "Analysis complete.",
      outputTitle: "Output",
      active: "Active",
      idle: "Idle",
      predictedText: "Predicted Text",
      waitingInput: "Waiting for input...",
      confidence: "Confidence",
      model: "Model",
      recentHistory: "Recent History",
      noHistory: "No predictions yet in this session.",
      status: "Status",
      ready: "Ready",
      copied: "Copied to clipboard",
      copyTooltip: "Copy to clipboard",
      authRequiredTitle: "Sign in to start translating",
      authRequiredDesc:
        "Please log in to your account to access the translation workspace.",
      speak: "Speak translation",
      sentenceBuilder: "Sentence Builder",
      clearSentence: "Clear sentence",
      speakSentence: "Speak full sentence",
      emptySentence: "Gesture signs will be added here to compose sentences.",
    },
    admin: {
      title: "User Management",
      subtitle: "Manage users, roles, and account status",
      refresh: "Refresh",
      totalUsers: "Total Users",
      activeUsers: "Active (on page)",
      disabledUsers: "Disabled (on page)",
      searchPlaceholder: "Search users…",
      filterAll: "All",
      filterUser: "User",
      filterResearcher: "Researcher",
      filterAdmin: "Admin",
      colUser: "User",
      colRoles: "Roles",
      colStatus: "Status",
      colEmail: "Email",
      colActions: "Actions",
      noUsers: "No users found",
      role: "Role",
      account: "Account",
      email: "Email",
      grantResearcher: "Grant Researcher",
      revokeResearcher: "Revoke Researcher",
      enableAccount: "Enable Account",
      disableAccount: "Disable Account",
      sendVerification: "Send Verification",
      sendPasswordReset: "Send Password Reset",
      prev: "Previous",
      next: "Next",
      pageOf: "Page {page} of {totalPages} · {total} total users",
      accessDeniedTitle: "Access Denied",
      accessDeniedDesc: "You don't have admin privileges to view this page.",
      authRequiredTitle: "Admin Access Required",
      authRequiredDesc: "Sign in with an admin account to access user management.",
      tabUsers: "Users Directory",
      tabModels: "AI Models & Confidence",
      viewProfile: "View Profile",
      profileTitle: "User Profile Details",
      profileSubtitle: "Complete account identity and access privileges",
      userId: "User ID (UUID)",
      copied: "Copied!",
      copyId: "Copy ID",
      createdAt: "Registered On",
      verified: "Verified",
      unverified: "Unverified",
      statusActive: "Active",
      statusDisabled: "Disabled",
      close: "Close",
      activeModel: "Active Model",
      modelLive: "Live in Production",
      accuracy: "Test Accuracy",
      confidenceRange: "Calibrated Range",
      vocabulary: "Sign Vocabulary",
      classes: "Classes",
      architecture: "Model Specifications",
      reload: "Hot Reload Model",
      reloading: "Reloading…",
      samplesMatrix: "Dataset Class Distribution",
      train: "Train",
      val: "Validation",
      test: "Test",
      researchers: "Researchers",
    },
    footer: {
      rights: "© 2026 SignMate · Khmer Sign Language Translation",
      tagline: "Privacy focused · Real-time AI",
    },
  },
  kh: {
    nav: {
      dashboard: "ផ្ទាំងគ្រប់គ្រង",
      translate: "បកប្រែ",
      features: "លក្ខណៈពិសេស",
      howItWorks: "របៀបដំណើរការ",
      aboutUs: "អំពីយើង",
      admin: "គ្រប់គ្រង",
      signIn: "ចូលគណនី",
      signOut: "ចាកចេញ",
      apiStatus: "ស្ថានភាព API",
      online: "ដំណើរការ",
      offline: "ដាច់ការតភ្ជាប់",
      checking: "កំពុងត្រួតពិនិត្យ…",
      lightMode: "ពន្លឺ",
      darkMode: "ងងឹត",
      language: "ភាសា",
      khmer: "ភាសាខ្មែរ (KH)",
      english: "English (EN)",
    },
    dashboard: {
      welcome: "សូមស្វាគមន៍ការវិលត្រឡប់មកវិញ",
      welcomeSub: "គ្រប់គ្រងការបកប្រែភាសាសញ្ញារបស់អ្នក អនុវត្តវាក្យសព្ទ និងតាមដានស្ថិតិ AI ក្នុងពេលជាក់ស្តែង។",
      badge: "ផ្ទាំងការងារអ្នកប្រើប្រាស់",
      quickActionsTitle: "មជ្ឈមណ្ឌលបកប្រែរហ័ស",
      quickActionsSubtitle: "ជ្រើសរើសរបៀបបញ្ចូលរបស់អ្នកដើម្បីចាប់ផ្តើមកំណត់សម្គាល់ភាសាសញ្ញាខ្មែរ។",
      liveCameraTitle: "កាមេរ៉ាផ្ទាល់",
      liveCameraDesc: "បកប្រែតាមកាមេរ៉ាផ្ទាល់ ជាមួយបច្ចេកវិទ្យា MediaPipe ចាប់ចំណុចដៃ ២១ កន្លែង។",
      imageTranslateTitle: "វិភាគរូបភាព",
      imageTranslateDesc: "បញ្ចូលរូបថតកាយវិការសញ្ញា ដើម្បីទទួលបានការបកប្រែភ្លាមៗ។",
      videoTranslateTitle: "បញ្ចូលវីដេអូ",
      videoTranslateDesc: "ដំណើរការវីដេអូសញ្ញាដែលបានថតទុក សម្រាប់ការបកប្រែចលនាបន្តបន្ទាប់។",
      dictionaryTitle: "បណ្ណាល័យសញ្ញា",
      dictionaryDesc: "ស្វែងយល់ពីវាក្យសព្ទ រូបរាងដៃ និងឃ្លាសញ្ញាខ្មែរដែលប្រើញឹកញាប់។",
      startNow: "ចាប់ផ្តើមឥឡូវនេះ",
      statsTitle: "ស្ថិតិនៃការបកប្រែ",
      totalTranslations: "ការបកប្រែសរុប",
      avgConfidence: "កម្រិតទំនុកចិត្តមធ្យម",
      savedSigns: "វាក្យសព្ទសញ្ញា",
      streakDays: "ថ្ងៃបន្តបន្ទាប់",
      recentHistoryTitle: "ប្រវត្តិនៃការបកប្រែថ្មីៗ",
      recentHistorySub: "កំណត់ត្រានៃវគ្គបកប្រែភាសាសញ្ញាចុងក្រោយរបស់អ្នក។",
      noHistory: "មិនទាន់មានកំណត់ត្រាបកប្រែនៅឡើយទេ។ ចាប់ផ្តើមវគ្គបកប្រែដើម្បីមើលប្រវត្តិ!",
      colSign: "សញ្ញាដែលបានរកឃើញ (ខ្មែរ)",
      colMeaning: "អត្ថន័យអង់គ្លេស",
      colConfidence: "ទំនុកចិត្ត",
      colMode: "របៀប",
      colTime: "ពេលវេលា",
      colAction: "សកម្មភាព",
      quickReferenceTitle: "សញ្ញាខ្មែរប្រើប្រាស់ប្រចាំថ្ងៃ",
      quickReferenceSub: "ចូលមើលសញ្ញាសំខាន់ៗដូចជាការសួរសុខទុក្ខ ការថ្លែងអំណរគុណ និងឃ្លាទូទៅ។",
      practiceSign: "អនុវត្តសញ្ញានេះ",
      systemStatusTitle: "ស្ថានភាពប្រព័ន្ធ និងម៉ាស៊ីន AI",
      systemStatusSub: "ការវិភាគស្ថានភាពជាក់ស្តែងនៃសេវាកម្ម backend និងម៉ាស៊ីនបកប្រែ។",
      modelEngine: "ម៉ាស៊ីន MediaPipe Vision",
      backendApi: "សេវា FastAPI Backend",
      mediaPipeStatus: "ប្រព័ន្ធតាមដាន ២១ ចំណុចដៃ រួចរាល់",
      adminJumpTitle: "ផ្ទាំងគ្រប់គ្រងរដ្ឋបាល",
      adminJumpDesc: "គ្រប់គ្រងអ្នកប្រើប្រាស់ សិទ្ធិចូលដំណើរការ គណនី Keycloak និងម៉ូដែល AI។",
      goToAdmin: "បើកផ្ទាំងគ្រប់គ្រង",
      profileTitle: "ព័ត៌មានគណនី និងប្រវត្តិរូប",
      profileSubtitle: "ព័ត៌មានអត្តសញ្ញាណគណនី តួនាទី និងស្ថានភាពផ្ទៀងផ្ទាត់របស់អ្នក។",
      viewProfile: "មើលព័ត៌មានគណនី",
      closeProfile: "បិទព័ត៌មានគណនី",
      userId: "លេខសម្គាល់គណនី (UUID)",
      username: "ឈ្មោះគណនី",
      fullName: "ឈ្មោះពេញ",
      email: "អាសយដ្ឋានអ៊ីមែល",
      roles: "តួនាទីដែលបានកំណត់",
      verified: "បានផ្ទៀងផ្ទាត់",
      unverified: "មិនទាន់ផ្ទៀងផ្ទាត់",
      accountActive: "គណនីសកម្ម",
      sessionStatus: "សម័យប្រជុំមានសុពលភាព",
      signInPrompt: "ចូលគណនីដើម្បីមើលប្រវត្តិរូប",
      signInDesc: "ចូលប្រើជាមួយ Keycloak ដើម្បីមើលព័ត៌មានផ្ទាល់ខ្លួន និងស្ថិតិបកប្រែ។",
    },
    hero: {
      badge: "ភាសាសញ្ញាខ្មែរ · មូលដ្ឋានគ្រឹះថ្មី",
      titlePart1: "ការប្រាស្រ័យទាក់ទង គួរតែមានភាព",
      titleHighlight: "ធម្មជាតិ។",
      subtitle:
        "SignMate គឺជាទីកន្លែងបកប្រែភាសាសញ្ញាខ្មែរដ៏ទំនើប និងយកចិត្តទុកដាក់ខ្ពស់លើឯកជនភាព តាមរយៈកាមេរ៉ា រូបភាព ឬវីដេអូ។",
      startTranslating: "ចាប់ផ្តើមបកប្រែ",
      learnMore: "ស្វែងយល់បន្ថែម",
      scrollPrompt: "រំកិលចុះក្រោមដើម្បីស្វែងយល់",
    },
    features: {
      sectionTitle: "កន្លែងបកប្រែភាសាសញ្ញាទំនើប",
      sectionSubtitle:
        "ដំណើរការដោយបច្ចេកវិទ្យា Computer Vision និង Machine Learning ដែលបង្កើតឡើងជាពិសេសសម្រាប់ភាសាសញ្ញាខ្មែរ។",
      cameraTitle: "កាមេរ៉ាផ្ទាល់",
      cameraDesc:
        "ការស្វែងរក និងបកប្រែភាសាសញ្ញាផ្ទាល់តាមរយៈ webcam ជាមួយបច្ចេកវិទ្យាតាមដានចលនាដៃ MediaPipe។",
      imageTitle: "ផ្ទុករូបភាព",
      imageDesc: "ផ្ទុករូបថតនៃកាយវិការសញ្ញា ដើម្បីទទួលបានការបកប្រែភាសាភ្លាមៗ។",
      videoTitle: "ផ្ទុកវីដេអូ",
      videoDesc:
        "ផ្ទុកវីដេអូកត់ត្រាទុក សម្រាប់ការវិភាគម្តងមួយប្លង់ៗ និងបកប្រែកាយវិការ។",
    },
    howItWorks: {
      sectionBadge: "ដំណើរការងាយៗ ៣ ជំហាន",
      sectionTitle: "របៀបដែល SignMate ដំណើរការ",
      sectionSubtitle: "ការបកប្រែភាសាសញ្ញាមានភាពងាយស្រួល រហ័ស និងមានសុវត្ថិភាពខ្ពស់។",
      step1Title: "១. ចាប់យកកាយវិការ",
      step1Desc: "បើកកាមេរ៉ា webcam ផ្ទាល់របស់អ្នក ឬផ្ទុករូបថត/វីដេអូភាសាសញ្ញាចូលក្នុងប្រព័ន្ធ។",
      step2Title: "២. ការស្វែងរកក្នុងពេលជាក់ស្តែង",
      step2Desc: "បច្ចេកវិទ្យា MediaPipe តាមដានចំណុចសន្លាក់ដៃទាំង ២១ ចំណុច ដោយមានជំនួយពី GPU ល្បឿនលឿន។",
      step3Title: "៣. បកប្រែជាអក្សរខ្មែរភ្លាមៗ",
      step3Desc: "ម៉ូដែល AI ឆ្លាតវៃធ្វើការបំប្លែងកាយវិការសញ្ញាទៅជាអត្ថបទភាសាខ្មែរយ៉ាងត្រឹមត្រូវ និងឆាប់រហ័ស។",
    },
    about: {
      sectionBadge: "អំពី SignMate",
      sectionTitle: "ផ្សារភ្ជាប់ទំនាក់ទំនងសង្គម តាមរយៈបច្ចេកវិទ្យា",
      sectionSubtitle: "បង្កើតឡើងក្នុងគោលបំណងគាំទ្រ និងលើកកម្ពស់ជនថ្លង់ និងពិការការស្តាប់នៅកម្ពុជា តាមរយៈបច្ចេកវិទ្យា AI។",
      missionTitle: "បរិយាបន្ន និងភាពងាយស្រួល",
      missionDesc: "SignMate ប្តេជ្ញាលុបបំបាត់ឧបសគ្គនៃការប្រាស្រ័យទាក់ទងក្នុងសាលារៀន កន្លែងធ្វើការ និងជីវិតប្រចាំថ្ងៃនៅកម្ពុជា។",
      privacyTitle: "ស្ថាបត្យកម្មយកចិត្តទុកដាក់លើឯកជនភាព",
      privacyDesc: "ទិន្នន័យកាមេរ៉ារបស់អ្នកត្រូវបានវិភាគក្នុងពេលជាក់ស្តែង។ យើងមិនថតទុក ឬរក្សាទុកវីដេអូឯកជនដោយគ្មានការអនុញ្ញាតឡើយ។",
      communityTitle: "បង្កើតឡើងជាពិសេសសម្រាប់ភាសាសញ្ញាខ្មែរ",
      communityDesc: "ត្រូវបានរៀបចំឡើងយ៉ាងផ្ចិតផ្ចង់ស្របតាមវេយ្យាករណ៍ និងកាយវិការនៃភាសាសញ្ញាកម្ពុជា។",
    },
    translate: {
      title: "កន្លែងបកប្រែភាសាសញ្ញា",
      subtitle: "ការបកប្រែភាសាសញ្ញាខ្មែរក្នុងពេលជាក់ស្តែង។",
      tabCamera: "កាមេរ៉ា",
      tabImage: "រូបភាព",
      tabVideo: "វីដេអូ",
      startCamera: "ចាប់ផ្តើមកាមេរ៉ា",
      stopCamera: "បញ្ឈប់កាមេរ៉ា",
      loadingCamera: "កំពុងដំណើរការកាមេរ៉ា…",
      recording: "កំពុងចាប់កាយវិការ",
      cameraPrompt: "សូមបើកកាមេរ៉ាដើម្បីចាប់ផ្តើមស្គាល់សញ្ញា",
      imageUploadTitle: "ផ្ទុករូបភាព",
      imageUploadDesc: "ផ្ទុករូបថតនៃកាយវិការសញ្ញា ដើម្បីទទួលបានការបកប្រែ។",
      imageDragText: "ចុច ឬអូសរូបភាពមកទីនេះដើម្បីផ្ទុកឡើង",
      imageFormats: "ទម្រង់រូបភាពដែលគាំទ្រ៖ JPEG, PNG, WEBP។",
      selectImage: "ជ្រើសរើសរូបភាព",
      videoUploadTitle: "ផ្ទុកវីដេអូ",
      videoUploadDesc: "ផ្ទុកវីដេអូខ្លីនៃភាសាសញ្ញា ដើម្បីធ្វើការបកប្រែ។",
      videoDragText: "ចុច ឬអូសវីដេអូមកទីនេះដើម្បីផ្ទុកឡើង",
      videoFormats: "ទម្រង់វីដេអូដែលគាំទ្រ៖ MP4, WebM, MOV។ (ក្រោម ៣០ វិនាទី)",
      selectVideo: "ជ្រើសរើសវីដេអូ",
      uploading: "កំពុងផ្ទុកឡើង និងវិភាគ...",
      analyzing: "កំពុងវិភាគកាយវិការ...",
      complete: "ការវិភាគបានបញ្ចប់។",
      outputTitle: "លទ្ធផល",
      active: "សកម្ម",
      idle: "រង់ចាំ",
      predictedText: "អត្ថបទដែលបានទស្សន៍ទាយ",
      waitingInput: "កំពុងរង់ចាំទិន្នន័យបញ្ចូល...",
      confidence: "កម្រិតទំនុកចិត្ត",
      model: "ម៉ូដែល",
      recentHistory: "ប្រវត្តិថ្មីៗ",
      noHistory: "មិនទាន់មានលទ្ធផលទស្សន៍ទាយក្នុងវគ្គនេះនៅឡើយទេ។",
      status: "ស្ថានភាព",
      ready: "រួចរាល់",
      copied: "បានចម្លងទៅក្ដារតម្បៀតខ្ទាស់",
      copyTooltip: "ចម្លងទៅក្ដារតម្បៀតខ្ទាស់",
      authRequiredTitle: "សូមចូលគណនីដើម្បីចាប់ផ្តើមបកប្រែ",
      authRequiredDesc: "សូមចូលគណនីរបស់អ្នក ដើម្បីចូលប្រើប្រាស់កន្លែងបកប្រែភាសាសញ្ញា។",
      speak: "ចាក់សម្លេងអាន",
      sentenceBuilder: "ប្រព័ន្ធកសាងប្រយោគ",
      clearSentence: "លុបប្រយោគ",
      speakSentence: "ចាក់សម្លេងប្រយោគពេញលេញ",
      emptySentence: "កាយវិការដែលស្គាល់នឹងត្រូវប្រមូលផ្តុំនៅទីនេះដើម្បីបង្កើតជាប្រយោគ។",
    },
    admin: {
      title: "ការគ្រប់គ្រងអ្នកប្រើប្រាស់",
      subtitle: "គ្រប់គ្រងគណនី តួនាទី និងស្ថានភាពអ្នកប្រើប្រាស់",
      refresh: "ផ្ទុកឡើងវិញ",
      totalUsers: "អ្នកប្រើប្រាស់សរុប",
      activeUsers: "សកម្ម (ក្នុងទំព័រនេះ)",
      disabledUsers: "បានបិទ (ក្នុងទំព័រនេះ)",
      searchPlaceholder: "ស្វែងរកអ្នកប្រើប្រាស់…",
      filterAll: "ទាំងអស់",
      filterUser: "អ្នកប្រើ",
      filterResearcher: "អ្នកស្រាវជ្រាវ",
      filterAdmin: "អ្នកគ្រប់គ្រង",
      colUser: "អ្នកប្រើប្រាស់",
      colRoles: "តួនាទី",
      colStatus: "ស្ថានភាព",
      colEmail: "អ៊ីមែល",
      colActions: "សកម្មភាព",
      noUsers: "រកមិនឃើញអ្នកប្រើប្រាស់ទេ",
      role: "តួនាទី",
      account: "គណនី",
      email: "អ៊ីមែល",
      grantResearcher: "ផ្តល់សិទ្ធិអ្នកស្រាវជ្រាវ",
      revokeResearcher: "ដកហូតសិទ្ធិអ្នកស្រាវជ្រាវ",
      enableAccount: "បើកដំណើរការគណនី",
      disableAccount: "បិទដំណើរការគណនី",
      sendVerification: "ផ្ញើអ៊ីមែលផ្ទៀងផ្ទាត់",
      sendPasswordReset: "ផ្ញើអ៊ីមែលកំណត់ពាក្យសម្ងាត់",
      prev: "ថយក្រោយ",
      next: "បន្ទាប់",
      pageOf: "ទំព័រ {page} នៃ {totalPages} · អ្នកប្រើប្រាស់សរុប {total} នាក់",
      accessDeniedTitle: "មិនមានសិទ្ធិចូលដំណើរការ",
      accessDeniedDesc: "អ្នកមិនមានសិទ្ធិជាអ្នកគ្រប់គ្រង ដើម្បីមើលទំព័រនេះទេ។",
      authRequiredTitle: "តម្រូវឱ្យចូលគណនីអ្នកគ្រប់គ្រង",
      authRequiredDesc: "សូមចូលគណនីអ្នកគ្រប់គ្រង ដើម្បីចូលដំណើរការទំព័រនេះ។",
      tabUsers: "បញ្ជីអ្នកប្រើប្រាស់",
      tabModels: "ម៉ូដែល AI & ទំនុកចិត្ត",
      viewProfile: "មើលព័ត៌មានលម្អិត",
      profileTitle: "ព័ត៌មានលម្អិតអ្នកប្រើប្រាស់",
      profileSubtitle: "ព័ត៌មានអត្តសញ្ញាណគណនី និងសិទ្ធិចូលដំណើរការ",
      userId: "លេខសម្គាល់អ្នកប្រើ (UUID)",
      copied: "បានចម្លង!",
      copyId: "ចម្លងលេខសម្គាល់",
      createdAt: "បានចុះឈ្មោះនៅ",
      verified: "បានផ្ទៀងផ្ទាត់",
      unverified: "មិនទាន់ផ្ទៀងផ្ទាត់",
      statusActive: "សកម្ម",
      statusDisabled: "បានបិទ",
      close: "បិទ",
      activeModel: "ម៉ូដែលកំពុងប្រើប្រាស់",
      modelLive: "ដំណើរការលើប្រព័ន្ធផ្ទាល់",
      accuracy: "ភាពត្រឹមត្រូវនៃការធ្វើតេស្ត",
      confidenceRange: "កម្រិតទំនុកចិត្តវាស់វែង",
      vocabulary: "វាក្យសព្ទកាយវិការ",
      classes: "ថ្នាក់សញ្ញា",
      architecture: "លក្ខណៈបច្ចេកទេសម៉ូដែល",
      reload: "ផ្ទុកម៉ូដែលឡើងវិញ",
      reloading: "កំពុងផ្ទុកឡើងវិញ…",
      samplesMatrix: "ការបែងចែកទិន្នន័យតាមថ្នាក់",
      train: "បង្វឹក (Train)",
      val: "ផ្ទៀងផ្ទាត់ (Val)",
      test: "តេស្ត (Test)",
      researchers: "អ្នកស្រាវជ្រាវ",
    },
    footer: {
      rights: "© ២០២៦ SignMate · ការបកប្រែភាសាសញ្ញាខ្មែរ",
      tagline: "ផ្តោតលើឯកជនភាព · បច្ចេកវិទ្យា AI ក្នុងពេលជាក់ស្តែង",
    },
  },
};
