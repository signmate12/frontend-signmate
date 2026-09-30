export type Language = "en" | "kh";

export interface Translations {
  nav: {
    dashboard: string;
    translate: string;
    features: string;
    howItWorks: string;
    aboutUs: string;
    contact: string;
    admin: string;
    signIn: string;
    signUp: string;
    getStarted: string;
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
    authRequiredTitle: string;
    authRequiredDesc: string;
    returnHome: string;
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
  contact: {
    sectionBadge: string;
    sectionTitle: string;
    sectionSubtitle: string;
    emailCardTitle: string;
    emailCardDesc: string;
    partnershipCardTitle: string;
    partnershipCardDesc: string;
    communityCardTitle: string;
    communityCardDesc: string;
    getInTouchBtn: string;
    needHelp: string;
    formTitle: string;
    formSubtitle: string;
    nameLabel: string;
    namePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    subjectLabel: string;
    subjectPlaceholder: string;
    messageLabel: string;
    messagePlaceholder: string;
    sendBtn: string;
    sendingBtn: string;
    successTitle: string;
    successDesc: string;
  };
  demo: {
    sectionBadge: string;
    sectionTitle: string;
    sectionSubtitle: string;
    signerRole: string;
    signerAction: string;
    bridgeTitle: string;
    bridgeDesc: string;
    partnerRole: string;
    partnerAction: string;
    trySample: string;
  };
  audience: {
    sectionBadge: string;
    sectionTitle: string;
    sectionSubtitle: string;
    deafTitle: string;
    deafDesc: string;
    familyTitle: string;
    familyDesc: string;
    publicTitle: string;
    publicDesc: string;
    studentsTitle: string;
    studentsDesc: string;
  };
  showcase: {
    sectionBadge: string;
    sectionTitle: string;
    sectionSubtitle: string;
    tabLive: string;
    tabLearn: string;
    tabDialogue: string;
    liveSubtitle: string;
    livePartnerResponse: string;
    accuracyBadge: string;
    naturalVoiceBadge: string;
  };
  faq: {
    sectionBadge: string;
    sectionTitle: string;
    sectionSubtitle: string;
    q1: string;
    a1: string;
    q2: string;
    a2: string;
    q3: string;
    a3: string;
    q4: string;
    a4: string;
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
      contact: "Get In Touch",
      admin: "Admin",
      signIn: "Sign In",
      signUp: "Register",
      getStarted: "Get Started",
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
      welcomeSub: "Your personal workspace for connecting with people through natural Khmer Sign Language.",
      badge: "Human Connection Hub",
      quickActionsTitle: "Ways to Communicate",
      quickActionsSubtitle: "Select how you'd like to express or interpret Khmer Sign Language.",
      liveCameraTitle: "Face-to-Face Conversation",
      liveCameraDesc: "Communicate directly with your conversation partner in real time using your camera.",
      imageTranslateTitle: "Sign Photo Check",
      imageTranslateDesc: "Check and understand sign gestures from photos or captured moments.",
      videoTranslateTitle: "Recorded Sign Video",
      videoTranslateDesc: "Translate recorded sign conversations and messages into readable text.",
      dictionaryTitle: "Sign Vocabulary",
      dictionaryDesc: "Explore everyday Khmer signs, hand configurations, and common courtesies.",
      startNow: "Start Communicating",
      statsTitle: "Conversation Metrics",
      totalTranslations: "Signs Communicated",
      avgConfidence: "Gesture Clarity",
      savedSigns: "Vocabulary Signs",
      streakDays: "Day Streak",
      recentHistoryTitle: "Recent Conversations",
      recentHistorySub: "Records of your latest sign language conversations and practice.",
      noHistory: "No recent conversations recorded yet. Start communicating to see your history!",
      colSign: "Expressed Sign (Khmer)",
      colMeaning: "English Meaning",
      colConfidence: "Clarity",
      colMode: "Mode",
      colTime: "Time",
      colAction: "Action",
      quickReferenceTitle: "Everyday Khmer Signs",
      quickReferenceSub: "Essential greetings, courtesies, and frequent phrases used by people every day.",
      practiceSign: "Practice Sign",
      systemStatusTitle: "Communication Bridge Status",
      systemStatusSub: "Live readiness check for camera, voice audio, and gesture interpretation.",
      modelEngine: "Hand Gesture Interpreter",
      backendApi: "SignMate Communication Service",
      mediaPipeStatus: "21 Hand-Point Tracking Active",
      adminJumpTitle: "Community Administration",
      adminJumpDesc: "Manage user accounts, permissions, and Cambodian sign dictionaries.",
      goToAdmin: "Open Admin Panel",
      profileTitle: "User Profile & Account",
      profileSubtitle: "Your verified account credentials, roles, and identity details.",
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
      sessionStatus: "Active Session",
      signInPrompt: "Sign In to Connect",
      signInDesc: "Log in with Keycloak to view your personal conversation history and profile.",
      authRequiredTitle: "Sign In Required to Access Dashboard",
      authRequiredDesc: "Please sign in with your account to access your personal dashboard, communication history, saved signs, and profile.",
      returnHome: "Return to Home",
    },
    hero: {
      badge: "Person-to-Person Communication · Khmer Sign Language",
      titlePart1: "Direct person-to-person",
      titleHighlight: "connection.",
      subtitle:
        "SignMate bridges the communication gap between Deaf and hearing individuals. Express yourself in natural Khmer Sign Language and converse freely with anyone, anywhere.",
      startTranslating: "Start Conversation",
      learnMore: "How People Connect",
      scrollPrompt: "Scroll to see how people connect",
    },
    features: {
      sectionTitle: "Natural Human Sign Workspace",
      sectionSubtitle:
        "Designed for human expression, helping people understand each other through natural Cambodian sign language.",
      cameraTitle: "Face-to-Face Translation",
      cameraDesc:
        "Translate real sign gestures in real time as you talk with someone in front of your camera.",
      imageTitle: "Sign Photo Translation",
      imageDesc: "Upload or capture a photo of a hand sign to check its meaning and pronunciation.",
      videoTitle: "Recorded Sign Video",
      videoDesc:
        "Translate recorded sign conversations and messages into readable Khmer text and voice.",
    },
    howItWorks: {
      sectionBadge: "Natural Communication Flow",
      sectionTitle: "How People Connect With SignMate",
      sectionSubtitle: "A smooth, respectful bridge that turns real human hand gestures into spoken voice and written words.",
      step1Title: "1. A Person Signs Naturally",
      step1Desc: "The Deaf signer communicates using natural Khmer Sign Language gestures in front of the camera.",
      step2Title: "2. Translated to Words & Voice",
      step2Desc: "Hand configurations are recognized and immediately translated into clear Khmer text and spoken audio.",
      step3Title: "3. Two-Way Human Dialogue",
      step3Desc: "The hearing partner listens and replies with speech or text, enabling an intimate, natural two-way conversation.",
    },
    demo: {
      sectionBadge: "Interactive Communication Flow",
      sectionTitle: "See How Two People Connect",
      sectionSubtitle: "A respectful bridge between Deaf and hearing individuals that feels natural and direct.",
      signerRole: "Deaf Signer (You)",
      signerAction: "Signs 'ជំរាបសួរ' (Hello) with hands",
      bridgeTitle: "SignMate Human Bridge",
      bridgeDesc: "Real hand gestures ➔ Spoken audio & written Khmer",
      partnerRole: "Hearing Partner",
      partnerAction: "Listens to voice & replies naturally",
      trySample: "Try A Common Sign",
    },
    audience: {
      sectionBadge: "Built For People & Communities",
      sectionTitle: "Empowering Everyday People Across Cambodia",
      sectionSubtitle: "Bridging conversations in families, schools, clinics, and daily public life.",
      deafTitle: "Deaf & Hard-of-Hearing",
      deafDesc: "Communicate independently at markets, clinics, and government desks without waiting for a third-person interpreter.",
      familyTitle: "Families & Loved Ones",
      familyDesc: "Share daily stories, jokes, and feelings with your Deaf family members with warmth and ease.",
      publicTitle: "Clinics & Public Desks",
      publicDesc: "Serve Deaf citizens with dignity, accuracy, and equal access to essential healthcare and services.",
      studentsTitle: "Students & Sign Learners",
      studentsDesc: "Practice Cambodian sign vocabulary, check hand shapes, and build conversational fluency.",
    },
    showcase: {
      sectionBadge: "Visual Product Walkthrough",
      sectionTitle: "Designed for Clear, Dignified Conversations",
      sectionSubtitle: "See how the live camera, hand tracking, and instant voice output work harmoniously together.",
      tabLive: "Live Face-to-Face",
      tabLearn: "Sign Vocabulary & Practice",
      tabDialogue: "Two-Way Dialogue Flow",
      liveSubtitle: "Real-time hand configuration detected with instant spoken feedback",
      livePartnerResponse: "Communication partner receives clear voice & text in real time",
      accuracyBadge: "Real-Time Hand Tracking",
      naturalVoiceBadge: "Natural Spoken Voice",
    },
    faq: {
      sectionBadge: "Frequently Asked Questions",
      sectionTitle: "Everything You Need to Know",
      sectionSubtitle: "Simple answers about privacy, usage, and communication flow.",
      q1: "How does SignMate enable two people to communicate?",
      a1: "One person communicates in Khmer Sign Language in front of the camera. SignMate instantly interprets their hand gestures into written Khmer text and natural spoken audio, allowing the hearing partner to listen and reply directly.",
      q2: "Is my camera video recorded or stored?",
      a2: "Never. All camera processing is done in real time on your device or in memory. We never store, share, or record private video streams.",
      q3: "Can students use SignMate to practice Khmer Sign Language?",
      a3: "Yes! The platform includes sign references, meaning cards, and instant accuracy feedback so students and families can practice and build fluency.",
      q4: "Do I need to install any apps or drivers?",
      a4: "No installation is required. SignMate runs directly in any modern browser on laptops, tablets, and smartphones with camera access.",
    },
    about: {
      sectionBadge: "Human-Centered Mission",
      sectionTitle: "Connecting People, Removing Barriers",
      sectionSubtitle: "Created to empower Deaf and hearing individuals across Cambodia to communicate with dignity and independence.",
      missionTitle: "Human Inclusion & Dignity",
      missionDesc: "SignMate is dedicated to breaking down communication barriers in families, schools, clinics, and everyday life across Cambodia.",
      privacyTitle: "Private & Confidential",
      privacyDesc: "Your face-to-face conversations remain between the people communicating. Live camera streams are processed on-device and never recorded without consent.",
      communityTitle: "Rooted in Cambodian Community",
      communityDesc: "Trained on real signs from Cambodian native signers, honoring the cultural richness of Khmer Sign Language.",
    },
    contact: {
      sectionBadge: "Get In Touch",
      sectionTitle: "Let's Build Inclusive Communication Together",
      sectionSubtitle:
        "Have questions, suggestions, or want to collaborate with SignMate? Reach out to our engineering and research team.",
      emailCardTitle: "Direct Support & Inquiries",
      emailCardDesc: "Need help using SignMate, reporting an issue, or sharing thoughts? Send an email directly to our team.",
      partnershipCardTitle: "Research & Healthcare Partnerships",
      partnershipCardDesc: "Collaborate on expanding Cambodian sign datasets, university research, or clinic deployments.",
      communityCardTitle: "Deaf Community Collaboration",
      communityCardDesc: "Join our native Khmer signer review board to shape new gestures, translations, and features.",
      getInTouchBtn: "Send Message / Email",
      needHelp: "Need assistance or organizational access? Get in touch with our team",
      formTitle: "Send Us a Direct Message",
      formSubtitle: "Fill in the details below and we will get back to you promptly.",
      nameLabel: "Your Full Name",
      namePlaceholder: "Alex Doe",
      emailLabel: "Your Email Address",
      emailPlaceholder: "alex@example.com",
      subjectLabel: "Subject",
      subjectPlaceholder: "Question about SignMate",
      messageLabel: "Your Message",
      messagePlaceholder: "I’d like to know more about the project.",
      sendBtn: "Send Message",
      sendingBtn: "Sending Message...",
      successTitle: "Message Delivered!",
      successDesc: "Thank you for reaching out! Our team has received your inquiry.",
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
      tagline: "Privacy focused · Person-to-person communication",
    },
  },
  kh: {
    nav: {
      dashboard: "ផ្ទាំងគ្រប់គ្រង",
      translate: "បកប្រែ",
      features: "លក្ខណៈពិសេស",
      howItWorks: "របៀបដំណើរការ",
      aboutUs: "អំពីយើង",
      contact: "ទំនាក់ទំនង",
      admin: "គ្រប់គ្រង",
      signIn: "ចូលគណនី",
      signUp: "ចុះឈ្មោះ",
      getStarted: "ចាប់ផ្តើម",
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
      welcomeSub: "ភ្ជាប់ការសន្ទនារបស់អ្នក អនុវត្តកាយវិការភាសាសញ្ញាខ្មែរ និងស្វែងយល់ពីរបៀបដែលមនុស្សអាចប្រាស្រ័យទាក់ទងគ្នាកាន់តែងាយស្រួល។",
      badge: "ផ្ទាំងការងារអ្នកប្រើប្រាស់",
      quickActionsTitle: "មជ្ឈមណ្ឌលទំនាក់ទំនងរហ័ស",
      quickActionsSubtitle: "ជ្រើសរើសរបៀបបញ្ចូលរបស់អ្នកដើម្បីចាប់ផ្តើមការសន្ទនាជាភាសាសញ្ញាខ្មែរ។",
      liveCameraTitle: "ការសន្ទនាទល់មុខគ្នា",
      liveCameraDesc: "ជជែកផ្ទាល់តាមកាមេរ៉ា ជាមួយប្រព័ន្ធស្គាល់កាយវិការដៃ ២១ ចំណុចភ្លាមៗ។",
      imageTranslateTitle: "រូបថតកាយវិការ",
      imageTranslateDesc: "បញ្ចូលរូបថតកាយវិការសញ្ញា ដើម្បីពិនិត្យមើលអត្ថន័យ និងការបញ្ចេញសំឡេង។",
      videoTranslateTitle: "វីដេអូកាយវិការ",
      videoTranslateDesc: "បំប្លែងវីដេអូកាយវិការសញ្ញាដែលបានថតទុក ទៅជាសំឡេង និងអត្ថបទច្បាស់លាស់។",
      dictionaryTitle: "បណ្ណាល័យកាយវិការ",
      dictionaryDesc: "ស្វែងយល់ពីវាក្យសព្ទ រូបរាងដៃ និងកាយវិការសញ្ញាខ្មែរដែលប្រើញឹកញាប់។",
      startNow: "ចាប់ផ្តើមឥឡូវនេះ",
      statsTitle: "ស្ថិតិនៃការសន្ទនា",
      totalTranslations: "ការបកប្រែសរុប",
      avgConfidence: "កម្រិតច្បាស់លាស់មធ្យម",
      savedSigns: "វាក្យសព្ទសញ្ញា",
      streakDays: "ថ្ងៃបន្តបន្ទាប់",
      recentHistoryTitle: "ប្រវត្តិនៃការសន្ទនាថ្មីៗ",
      recentHistorySub: "កំណត់ត្រានៃវគ្គបកប្រែភាសាសញ្ញាចុងក្រោយរបស់អ្នក។",
      noHistory: "មិនទាន់មានកំណត់ត្រាសន្ទនានៅឡើយទេ។ ចាប់ផ្តើមវគ្គបកប្រែដើម្បីមើលប្រវត្តិ!",
      colSign: "សញ្ញាដែលបានរកឃើញ (ខ្មែរ)",
      colMeaning: "អត្ថន័យអង់គ្លេស",
      colConfidence: "ទំនុកចិត្ត",
      colMode: "របៀប",
      colTime: "ពេលវេលា",
      colAction: "សកម្មភាព",
      quickReferenceTitle: "កាយវិការខ្មែរប្រើប្រាស់ប្រចាំថ្ងៃ",
      quickReferenceSub: "ចូលមើលសញ្ញាសំខាន់ៗដូចជាការសួរសុខទុក្ខ ការថ្លែងអំណរគុណ និងឃ្លាទូទៅ។",
      practiceSign: "អនុវត្តកាយវិការនេះ",
      systemStatusTitle: "ស្ថានភាពប្រព័ន្ធស្ពានទំនាក់ទំនង",
      systemStatusSub: "ការវិភាគស្ថានភាពជាក់ស្តែងនៃសេវាទំនាក់ទំនង និងប្រព័ន្ធតាមដានកាយវិការដៃ។",
      modelEngine: "ប្រព័ន្ធស្គាល់កាយវិការដៃខ្មែរ",
      backendApi: "សេវា FastAPI Backend",
      mediaPipeStatus: "ប្រព័ន្ធតាមដាន ២១ ចំណុចដៃ រួចរាល់",
      adminJumpTitle: "ផ្ទាំងគ្រប់គ្រងរដ្ឋបាល",
      adminJumpDesc: "គ្រប់គ្រងអ្នកប្រើប្រាស់ សិទ្ធិចូលដំណើរការ និងការកំណត់ប្រព័ន្ធ។",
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
      authRequiredTitle: "តម្រូវឱ្យចូលគណនីដើម្បីប្រើប្រាស់ផ្ទាំងគ្រប់គ្រង",
      authRequiredDesc: "សូមចូលគណនីរបស់អ្នក ដើម្បីចូលមើលផ្ទាំងគ្រប់គ្រងផ្ទាល់ខ្លួន ប្រវត្តិនៃការសន្ទនា វាក្យសព្ទដែលបានរក្សាទុក និងព័ត៌មានគណនី។",
      returnHome: "ត្រឡប់ទៅទំព័រដើម",
    },
    hero: {
      badge: "ភាសាសញ្ញាខ្មែរ · ស្ពានភ្ជាប់ទំនាក់ទំនងមនុស្ស",
      titlePart1: "ការសន្ទនារវាងមនុស្ស គួរតែមានភាព",
      titleHighlight: "ធម្មជាតិ និងស្និទ្ធស្នាល។",
      subtitle:
        "SignMate គឺជាស្ពានភ្ជាប់ការសន្ទនាផ្ទាល់រវាងបងប្អូនថ្លង់ និងអ្នកស្តាប់ឮនៅកម្ពុជា — បំប្លែងកាយវិការដៃពិតប្រាកដទៅជាសំឡេង និងអក្សរខ្មែរភ្លាមៗ។",
      startTranslating: "ចាប់ផ្តើមការសន្ទនា",
      learnMore: "ស្វែងយល់បន្ថែម",
      scrollPrompt: "រំកិលចុះក្រោមដើម្បីស្វែងយល់",
    },
    features: {
      sectionTitle: "ស្ពានទំនាក់ទំនងផ្ទាល់ខ្លួនសម្រាប់អ្នកគ្រប់គ្នា",
      sectionSubtitle:
        "រចនាឡើងដើម្បីជួយមនុស្សពីរនាក់ក្នុងការសន្ទនាគ្នាដោយផ្ទាល់ មិនថាជាការសួរសុខទុក្ខ ការពិគ្រោះយោបល់ ឬកិច្ចការប្រចាំថ្ងៃ។",
      cameraTitle: "ការសន្ទនាទល់មុខគ្នា (កាមេរ៉ាផ្ទាល់)",
      cameraDesc:
        "បកប្រែកាយវិការដៃក្នុងពេលជាក់ស្តែង ពេលកំពុងជជែកជាមួយអ្នកដទៃនៅមុខកាមេរ៉ា។",
      imageTitle: "ស្វែងយល់អត្ថន័យរូបថតសញ្ញា",
      imageDesc: "ផ្ទុករូបថតកាយវិការដៃ ដើម្បីពិនិត្យមើលអត្ថន័យ និងការបញ្ចេញសំឡេង។",
      videoTitle: "បកប្រែវីដេអូសញ្ញា",
      videoDesc:
        "បំប្លែងវីដេអូកាយវិការសញ្ញាទៅជាអត្ថបទ និងសំឡេងខ្មែរដែលអាចស្តាប់និងអានបានយ៉ាងច្បាស់។",
    },
    howItWorks: {
      sectionBadge: "លំហូរទំនាក់ទំនងធម្មជាតិ",
      sectionTitle: "របៀបដែលមនុស្សផ្សារភ្ជាប់ទំនាក់ទំនងជាមួយ SignMate",
      sectionSubtitle: "ស្ពានដ៏កក់ក្តៅ និងផ្តល់តម្លៃខ្ពស់ ដែលបំប្លែងកាយវិការដៃមនុស្សពិតទៅជាសំឡេង និងអក្សរខ្មែរ។",
      step1Title: "១. បង្ហាញកាយវិការដោយធម្មជាតិ",
      step1Desc: "បងប្អូនថ្លង់ប្រើប្រាស់កាយវិការភាសាសញ្ញាខ្មែរយ៉ាងធម្មជាតិនៅមុខកាមេរ៉ា។",
      step2Title: "២. បំប្លែងទៅជាពាក្យ និងសំឡេង",
      step2Desc: "កាយវិការដៃត្រូវបានស្គាល់ និងបំប្លែងភ្លាមៗទៅជាអក្សរខ្មែរច្បាស់លាស់ និងសំឡេងអាន។",
      step3Title: "៣. ការជជែកគ្នាទៅវិញទៅមករវាងមនុស្ស",
      step3Desc: "អ្នកស្តាប់ឮអាចស្តាប់សំឡេង រួចឆ្លើយតបវិញតាមរយៈការនិយាយ ឬសរសេរ បង្កើតបានជាការសន្ទនាដ៏ជិតស្និទ្ធ។",
    },
    demo: {
      sectionBadge: "លំហូរទំនាក់ទំនងជាក់ស្តែង",
      sectionTitle: "មើលរបៀបដែលមនុស្សពីរនាក់ផ្សារភ្ជាប់គ្នា",
      sectionSubtitle: "ស្ពានដ៏កក់ក្តៅរវាងបងប្អូនថ្លង់ និងអ្នកស្តាប់ឮ ដែលផ្តល់អារម្មណ៍ធម្មជាតិ និងផ្ទាល់មាត់។",
      signerRole: "បងប្អូនថ្លង់ (អ្នកបង្ហាញសញ្ញា)",
      signerAction: "ធ្វើកាយវិការដៃពាក្យ «ជំរាបសួរ»",
      bridgeTitle: "ស្ពានទំនាក់ទំនង SignMate",
      bridgeDesc: "កាយវិការដៃមនុស្សពិត ➔ សំឡេងអាន និងអក្សរខ្មែរ",
      partnerRole: "ដៃគូស្តាប់ឮ",
      partnerAction: "ស្តាប់សំឡេងអាន រួចឆ្លើយតបវិញយ៉ាងធម្មជាតិ",
      trySample: "សាកល្បងសញ្ញាទូទៅ",
    },
    audience: {
      sectionBadge: "បង្កើតឡើងសម្រាប់មនុស្ស និងសហគមន៍",
      sectionTitle: "ផ្តល់អំណាចដល់ប្រជាជនកម្ពុជាទូទាំងប្រទេស",
      sectionSubtitle: "ផ្សារភ្ជាប់ការសន្ទនាក្នុងក្រុមគ្រួសារ សាលារៀន មន្ទីរពេទ្យ និងការរស់នៅប្រចាំថ្ងៃ។",
      deafTitle: "បងប្អូនថ្លង់ និងពិបាកស្តាប់",
      deafDesc: "ប្រាស្រ័យទាក់ទងដោយឯករាជ្យនៅផ្សារ មន្ទីរពេទ្យ និងសាលាសង្កាត់ ដោយមិនចាំបាច់រង់ចាំអ្នកបកប្រែម្នាក់ទៀត។",
      familyTitle: "ក្រុមគ្រួសារ និងមនុស្សជាទីស្រឡាញ់",
      familyDesc: "ចែករំលែករឿងរ៉ាវប្រចាំថ្ងៃ សំណើច និងអារម្មណ៍ជាមួយសមាជិកគ្រួសារដែលជាជនថ្លង់ ដោយភាពកក់ក្តៅ។",
      publicTitle: "មន្ទីរពេទ្យ និងសេវាសាធារណៈ",
      publicDesc: "ផ្តល់សេវាជូនពលរដ្ឋថ្លង់ប្រកបដោយសេចក្តីថ្លៃថ្នូរ ភាពត្រឹមត្រូវ និងសមភាពក្នុងការទទួលបានសេវាសុខាភិបាល។",
      studentsTitle: "សិស្ស និស្សិត និងអ្នករៀនភាសាសញ្ញា",
      studentsDesc: "អនុវត្តវាក្យសព្ទសញ្ញាខ្មែរ ពិនិត្យមើលរូបរាងដៃ និងពង្រឹងភាពស្ទាត់ជំនាញក្នុងការសន្ទនា។",
    },
    showcase: {
      sectionBadge: "ទិដ្ឋភាពកម្មវិធីជាក់ស្តែង",
      sectionTitle: "រចនាឡើងសម្រាប់ការសន្ទនាដ៏ថ្លៃថ្នូរ និងច្បាស់លាស់",
      sectionSubtitle: "មើលឃើញពីរបៀបដែលកាមេរ៉ាផ្ទាល់ ការតាមដានកាយវិការដៃ និងសំឡេងអានធ្វើការយ៉ាងស៊ីចង្វាក់គ្នា។",
      tabLive: "ការសន្ទនាផ្ទាល់ទល់មុខគ្នា",
      tabLearn: "វាក្យសព្ទសញ្ញា & ការអនុវត្ត",
      tabDialogue: "លំហូរសន្ទនាទៅវិញទៅមក",
      liveSubtitle: "កាយវិការដៃត្រូវបានស្គាល់ក្នុងពេលជាក់ស្តែង រួមជាមួយសំឡេងអានភ្លាមៗ",
      livePartnerResponse: "ដៃគូសន្ទនាទទួលបានសំឡេង និងអត្ថបទច្បាស់លាស់ក្នុងពេលដំណាលគ្នា",
      accuracyBadge: "ការតាមដានកាយវិការដៃផ្ទាល់",
      naturalVoiceBadge: "សំឡេងអានធម្មជាតិ",
    },
    faq: {
      sectionBadge: "សំណួរដែលសួរញឹកញាប់",
      sectionTitle: "អ្វីគ្រប់យ៉ាងដែលអ្នកចង់ដឹង",
      sectionSubtitle: "ចម្លើយសាមញ្ញ និងច្បាស់លាស់អំពីឯកជនភាព ការប្រើប្រាស់ និងការសន្ទនា។",
      q1: "តើ SignMate ជួយឱ្យមនុស្សពីរនាក់សន្ទនាគ្នាយ៉ាងដូចម្តេច?",
      a1: "មនុស្សម្នាក់ធ្វើកាយវិការភាសាសញ្ញាខ្មែរនៅមុខកាមេរ៉ា។ SignMate បំប្លែងកាយវិការដៃទៅជាអក្សរខ្មែរ និងសំឡេងអានភ្លាមៗ ធ្វើឱ្យដៃគូស្តាប់ឮអាចយល់ និងឆ្លើយតបវិញបានដោយផ្ទាល់។",
      q2: "តើវីដេអូកាមេរ៉ារបស់ខ្ញុំត្រូវបានថតទុក ឬរក្សាទុកដែរឬទេ?",
      a2: "មិនមានការថតទុកឡើយ។ ការដំណើរការទាំងអស់ធ្វើឡើងក្នុងពេលជាក់ស្តែង។ យើងមិនដែលរក្សាទុក ចែករំលែក ឬថតវីដេអូឯកជនរបស់អ្នកឡើយ។",
      q3: "តើសិស្សអាចប្រើប្រាស់ SignMate ដើម្បីអនុវត្តភាសាសញ្ញាខ្មែរបានទេ?",
      a3: "បានយ៉ាងពិតប្រាកដ! កម្មវិធីមានបណ្ណាល័យសញ្ញា អត្ថន័យ និងការវាស់កម្រិតត្រឹមត្រូវ ដើម្បីឱ្យសិស្ស និងក្រុមគ្រួសារអាចអនុវត្តបានរាល់ថ្ងៃ។",
      q4: "តើខ្ញុំចាំបាច់ត្រូវដំឡើងកម្មវិធីបន្ថែមលើទូរស័ព្ទ ឬកុំព្យូទ័រទេ?",
      a4: "មិនចាំបាច់ដំឡើងអ្វីទាំងអស់។ SignMate ដំណើរការផ្ទាល់លើ browser ទំនើបទាំងអស់ ទាំងលើកុំព្យូទ័រ ថេប្លេត និងទូរស័ព្ទដៃ។",
    },
    about: {
      sectionBadge: "បេសកកម្មផ្តោតលើមនុស្ស",
      sectionTitle: "ផ្សារភ្ជាប់មនុស្ស លុបបំបាត់ឧបសគ្គ",
      sectionSubtitle: "បង្កើតឡើងដើម្បីផ្តល់អំណាចដល់បងប្អូនថ្លង់ និងអ្នកស្តាប់ឮនៅកម្ពុជា ក្នុងការប្រាស្រ័យទាក់ទងគ្នាដោយភាពថ្លៃថ្នូរ និងឯករាជ្យ។",
      missionTitle: "បរិយាបន្ន និងសេចក្តីថ្លៃថ្នូររបស់មនុស្ស",
      missionDesc: "SignMate ប្តេជ្ញាលុបបំបាត់ឧបសគ្គនៃការប្រាស្រ័យទាក់ទងក្នុងគ្រួសារ សាលារៀន កន្លែងធ្វើការ និងជីវិតរស់នៅប្រចាំថ្ងៃ។",
      privacyTitle: "ឯកជនភាព និងការសម្ងាត់ខ្ពស់",
      privacyDesc: "ការសន្ទនាទល់មុខគ្នារបស់អ្នកនៅតែជារឿងផ្ទាល់ខ្លួនរវាងមនុស្សដែលកំពុងជជែកគ្នា។ ទិន្នន័យកាមេរ៉ាមិនត្រូវបានថតទុកឡើយ។",
      communityTitle: "ចាក់គ្រឹះយ៉ាងរឹងមាំក្នុងសហគមន៍ខ្មែរ",
      communityDesc: "រៀនសូត្រពីកាយវិការសញ្ញាពិតប្រាកដរបស់បងប្អូនថ្លង់កម្ពុជា ដោយគោរពតម្លៃវប្បធម៌នៃភាសាសញ្ញាខ្មែរ។",
    },
    contact: {
      sectionBadge: "ទំនាក់ទំនងយើង",
      sectionTitle: "រួមគ្នាកសាងការប្រាស្រ័យទាក់ទងប្រកបដោយបរិយាបន្ន",
      sectionSubtitle:
        "មានចម្ងល់ មតិកែលម្អ ឬចង់សហការជាមួយ SignMate? សូមទាក់ទងមកកាន់ក្រុមការងារបច្ចេកទេស និងស្រាវជ្រាវរបស់យើង។",
      emailCardTitle: "ជំនួយបច្ចេកទេស និងមតិកែលម្អ",
      emailCardDesc: "មានសំណួរអំពីការប្រើប្រាស់ SignMate ឬចង់ផ្តល់យោបល់? ផ្ញើអ៊ីមែលមកក្រុមការងារយើងដោយផ្ទាល់។",
      partnershipCardTitle: "ការស្រាវជ្រាវ និងភាពជាដៃគូ",
      partnershipCardDesc: "សហការជាមួយយើងក្នុងការពង្រីកទិន្នន័យកាយវិការខ្មែរ និងការប្រើប្រាស់ជាក់ស្តែងក្នុងមន្ទីរពេទ្យ ឬសាលារៀន។",
      communityCardTitle: "សំឡេងសហគមន៍ជនថ្លង់",
      communityCardDesc: "ចូលរួមផ្តល់មតិយោបល់ដើម្បីរួមចំណែកកែលម្អកាយវិការថ្មីៗ និងការបកប្រែឱ្យកាន់តែត្រឹមត្រូវ។",
      getInTouchBtn: "ផ្ញើសារ / អ៊ីមែល",
      needHelp: "ត្រូវការជំនួយ ឬសិទ្ធិចូលដំណើរការស្ថាប័ន? សូមទាក់ទងមកកាន់ក្រុមការងារយើង",
      formTitle: "ផ្ញើសារមកកាន់យើងដោយផ្ទាល់",
      formSubtitle: "បំពេញព័ត៌មានខាងក្រោម ហើយក្រុមការងារយើងនឹងឆ្លើយតបទៅកាន់លោកអ្នកវិញក្នុងពេលឆាប់ៗ។",
      nameLabel: "ឈ្មោះពេញរបស់អ្នក",
      namePlaceholder: "Alex Doe",
      emailLabel: "អាសយដ្ឋានអ៊ីមែល",
      emailPlaceholder: "alex@example.com",
      subjectLabel: "ប្រធានបទ",
      subjectPlaceholder: "Question about SignMate",
      messageLabel: "ខ្លឹមសារសាររបស់អ្នក",
      messagePlaceholder: "I’d like to know more about the project.",
      sendBtn: "ផ្ញើសារ",
      sendingBtn: "កំពុងផ្ញើសារ...",
      successTitle: "សារត្រូវបានបញ្ជូនដោយជោគជ័យ!",
      successDesc: "សូមអរគុណសម្រាប់ការទាក់ទងមកកាន់យើង។ ក្រុមការងារយើងបានទទួលសាររបស់លោកអ្នកហើយ។",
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
      rights: "© ២០២៦ SignMate · ការបកប្រែភាសាសញ្ញាខ្មែរសម្រាប់មនុស្សគ្រប់គ្នា",
      tagline: "ផ្តោតលើឯកជនភាព · ការប្រាស្រ័យទាក់ទងរវាងមនុស្ស និងមនុស្ស",
    },
  },
};
