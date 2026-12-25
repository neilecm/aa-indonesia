export type AppLocale = "en" | "id";

export const LOCALE_COOKIE = "NEXT_LOCALE";

export interface CommunityDict {
  nav: {
    home: string;
    members: string;
    communities: string;
    bookshelf: string;
    photosVideos: string;
    myListings: string;
    birthdays: string;
    sponsors: string;
    editProfile: string;
    settings: string;
    manageMeetings: string;
    adminPanel: string;
    moderation: string;
    apiKeys: string;
    publicSite: string;
    signOut: string;
    communitySection: string;
    trustedServantSection: string;
  };
  home: {
    visibleToMembers: string;
    ghostMode: string;
    homeGroup: string;
    areaLabel: string;
    stepCalls: string;
    off: string;
    available: string;
    customizeProfile: string;
    myCommunities: string;
    browseAll: string;
    noCommunities: string;
    myBookshelf: string;
    addBook: string;
    noBooks: string;
    nextZoomMeeting: string;
    fullSchedule: string;
    closestMeetings: string;
    closestMeetingsTitle: string;
    nearAreaPrefix: string;
    basedOnPinnedLocation: string;
    setLocationLink: string;
    areaPromptPrefix: string;
    areaPromptSuffix: string;
    myScrapbookWall: string;
    scrapbookSubtitle: string;
    selfWallPlaceholder: string;
    otherWallPlaceholder: string;
    addMedia: string;
    postScrap: string;
    posting: string;
    report: string;
    gratitudeNotes: string;
    noGratitude: string;
    pendingGratitude: string;
    approve: string;
    hide: string;
  };
  birthdays: {
    title: string;
    subtitle: string;
    upcomingThisMonth: string;
    listTitle: string;
    searchPlaceholder: string;
    sortClosest: string;
    sortAnniversary: string;
    sortLongest: string;
    sortNewest: string;
    sortName: string;
    allMonths: string;
    thisMonth: string;
    colName: string;
    colDate: string;
    colDuration: string;
    colDays: string;
    colNextMonthly: string;
    colNextYearly: string;
    sponsorBadge: string;
    loading: string;
    empty: string;
  };
  sponsors: {
    title: string;
    subtitle: string;
    availableBadge: string;
    sobrietyLabel: string;
    daysLabel: string;
    homeGroupLabel: string;
    languagesLabel: string;
    viewProfile: string;
    searchPlaceholder: string;
    noMatch: string;
    emptyTitle: string;
    emptyBody: string;
    emptyBodyPrefix: string;
    emptyBodyLink: string;
    emptyBodySuffix: string;
    loading: string;
  };
  settings: {
    available12StepLabel: string;
    availableToSponsorLabel: string;
    availableToSponsorHelper: string;
    registerSponsorLabel: string;
    registerSponsorNote: string;
    locationTitle: string;
    locationAreaLabel: string;
    locationAreaPlaceholder: string;
    showLocationAreaLabel: string;
    locationPrivacyNote: string;
    clearLocationBtn: string;
    privateAddressLabel: string;
  };
  admin: {
    title: string;
    subtitle: string;
    pending: string;
    reports: string;
    inquiries: string;
    integrations: string;
    membersTitle: string;
    searchMembers: string;
  };
  meetingsDash: {
    title: string;
    subtitle: string;
    tabMeetings: string;
    tabContacts: string;
    tabHometowns: string;
    tabVenuePhotos: string;
    addMeeting: string;
    allActiveMeetings: string;
  };
  venuePhotos: {
    title: string;
    subtitle: string;
    uploadPhotos: string;
    uploading: string;
    coverBadge: string;
    setAsCover: string;
    captionPlaceholder: string;
    saveCaption: string;
    saved: string;
    deletePhoto: string;
    moveUp: string;
    moveDown: string;
    noPhotos: string;
    viewAllPhotos: string;
    close: string;
    meetingMediaTitle: string;
    meetingMediaSubtitle: string;
    filterAll: string;
    filterKoi: string;
    noMeetingMedia: string;
  };
  members: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allLanguages: string;
    available12Step: string;
    clearFilters: string;
    memberSingular: string;
    memberPlural: string;
    emptyTitle: string;
    emptyBody: string;
  };
  books: {
    title: string;
    subtitle: string;
    titlePlaceholder: string;
    authorPlaceholder: string;
    addNewType: string;
    newTypePlaceholder: string;
    reflectionPlaceholder: string;
    uploadLabel: string;
    urlPlaceholder: string;
    submit: string;
    submitting: string;
    catalogTitle: string;
    searchPlaceholder: string;
    allFilter: string;
    emptyCatalog: string;
    byAuthor: string;
    sharedBy: string;
    deleteBook: string;
    backToBookshelf: string;
    readingDiscussion: string;
    postPlaceholder: string;
    postButton: string;
    posting: string;
    noPosts: string;
    bookPolls: string;
    pollQuestionPlaceholder: string;
    pollOptionsPlaceholder: string;
    createPoll: string;
    creatingPoll: string;
    noPolls: string;
    voteLabel: string;
    votesLabel: string;
    deletePollConfirm: string;
    deletePollError: string;
  };
  media: {
    uploadLabel: string;
    urlPlaceholder: string;
    uploadingFile: string;
    uploadingMedia: string;
    uploaded: string;
    invalidUrl: string;
    clear: string;
  };
  albums: {
    edit: string;
    removeItem: string;
    titleOptional: string;
    titlePlaceholder: string;
    captionOptional: string;
    captionPlaceholder: string;
    locationOnMap: string;
    locationNamePlaceholder: string;
    clearLocation: string;
    saveChanges: string;
    savingChanges: string;
    cancel: string;
    editModalTitle: string;
    saveError: string;
    editAlbum: string;
    editAlbumModalTitle: string;
    albumTitleLabel: string;
    albumTitlePlaceholder: string;
    albumDescriptionOptional: string;
    albumDescriptionPlaceholder: string;
    visibilityLabel: string;
    privateBadge: string;
    fellowshipBadge: string;
    privateOption: string;
    fellowshipOption: string;
    itemPrivate: string;
    itemSharedFellowship: string;
    saveAlbumError: string;
  };
  myListings: {
    zoomRequiredHelper: string;
    zoomOptionalNote: string;
    zoomLinkRequiredHybrid: string;
    zoomLinkRequiredZoom: string;
    zoomLinkInvalid: string;
    zoomIdInvalid: string;
    meetingTitleRequired: string;
    meetingTitleTooLong: string;
    meetingCityRequired: string;
    meetingFormatInvalid: string;
    meetingAccessInvalid: string;
    meetingDayInvalid: string;
    meetingTimeInvalid: string;
    inPersonLocationRequired: string;
    coordinatesInvalid: string;
    mediaUrlInvalid: string;
    hometownMinLength: string;
    contactNameRequired: string;
    contactRegionRequired: string;
    contactPhoneOrEmailRequired: string;
    contactPhoneInvalid: string;
    contactEmailInvalid: string;
    unexpectedServerError: string;
    meetingPublished: string;
    meetingUpdated: string;
    contactPublished: string;
    contactUpdated: string;
  };
  postActions: {
    edit: string;
    delete: string;
    saveChanges: string;
    saving: string;
    cancel: string;
    deleteConfirm: string;
    deleteError: string;
    editError: string;
    contentOrMediaRequired: string;
    topicTitleRequired: string;
    removeMedia: string;
    currentMediaAttached: string;
    privateLabel: string;
    fellowshipLabel: string;
    visibilityError: string;
  };
}

const EN: CommunityDict = {
  nav: {
    home: "Home",
    members: "Members",
    communities: "Communities",
    bookshelf: "Bookshelf",
    photosVideos: "Photos & Videos",
    myListings: "My Listings",
    birthdays: "Birthdays",
    sponsors: "Sponsors",
    editProfile: "Edit Profile",
    settings: "Settings",
    manageMeetings: "Manage Meetings",
    adminPanel: "Admin Panel",
    moderation: "Moderation",
    apiKeys: "API Keys",
    publicSite: "Public Site",
    signOut: "Sign Out",
    communitySection: "Community",
    trustedServantSection: "Trusted Servant",
  },
  home: {
    visibleToMembers: "Visible to Members",
    ghostMode: "Ghost Mode",
    homeGroup: "Home Group:",
    areaLabel: "Area:",
    stepCalls: "12th-Step Calls:",
    off: "Off",
    available: "Available",
    customizeProfile: "Customize Profile & Anonymity",
    myCommunities: "My Communities",
    browseAll: "Browse all",
    noCommunities: "You haven't joined any communities yet.",
    myBookshelf: "My Bookshelf",
    addBook: "Add book",
    noBooks: "No books shared yet.",
    nextZoomMeeting: "NEXT ONLINE ZOOM MEETING",
    fullSchedule: "Full Schedule",
    closestMeetings: "Closest In-Person Meetings",
    closestMeetingsTitle: "Closest Meetings to You",
    nearAreaPrefix: "Near ",
    basedOnPinnedLocation: "Based on your pinned location",
    setLocationLink: "Set your location in Settings →",
    areaPromptPrefix: "Add your area in",
    areaPromptSuffix: "to see the closest in-person meetings to you.",
    myScrapbookWall: "My Scrapbook Wall",
    scrapbookSubtitle:
      "Choose Private or Shared with Fellowship for each post (tagged posts still await member approval).",
    selfWallPlaceholder: "Post an update or reflection on your wall...",
    otherWallPlaceholder: "Leave an encouraging scrap on this wall...",
    addMedia: "+ Add photo / video",
    postScrap: "Post Scrap",
    posting: "Posting...",
    report: "Report",
    gratitudeNotes: "Gratitude Notes",
    noGratitude: "No gratitude notes yet.",
    pendingGratitude: "Pending Approval",
    approve: "Approve",
    hide: "Hide",
  },
  birthdays: {
    title: "AA Birthdays & Sobriety Milestones",
    subtitle: "Celebrating recovery milestones across the fellowship (WIB / Asia-Jakarta time).",
    upcomingThisMonth: "Upcoming Milestones This Month",
    listTitle: "Fellowship Sobriety List",
    searchPlaceholder: "Search by name or date...",
    sortClosest: "Sort: Closest Upcoming",
    sortAnniversary: "Sort: Next Anniversary",
    sortLongest: "Sort: Longest Sobriety",
    sortNewest: "Sort: Newest First",
    sortName: "Sort: Name (A–Z)",
    allMonths: "All Months",
    thisMonth: "This Month",
    colName: "Name",
    colDate: "Sobriety Date",
    colDuration: "Duration",
    colDays: "Days Sober",
    colNextMonthly: "Next Monthly",
    colNextYearly: "Next Yearly",
    sponsorBadge: "Sponsor",
    loading: "Loading milestones...",
    empty: "No matching records found.",
  },
  sponsors: {
    title: "Available Sponsors",
    subtitle: "Members who have volunteered to sponsor newcomers or other members in recovery.",
    availableBadge: "Available",
    sobrietyLabel: "Sobriety:",
    daysLabel: "days",
    homeGroupLabel: "Home Group:",
    languagesLabel: "Languages:",
    viewProfile: "View profile →",
    searchPlaceholder: "Search sponsors by name, language, or home group...",
    noMatch: "No sponsors match your search.",
    emptyTitle: "No members are marked as available to sponsor yet.",
    emptyBody: "Members can opt in under Settings, or an Admin can toggle availability in the Admin panel.",
    emptyBodyPrefix: "Members can opt in under ",
    emptyBodyLink: "Settings",
    emptyBodySuffix: ", or an Admin can toggle availability in the Admin panel.",
    loading: "Loading sponsors...",
  },
  settings: {
    available12StepLabel: "Available for 12th-Step peer support calls / messages",
    availableToSponsorLabel: "Available for sponsorship (open to sponsoring newcomers/members)",
    availableToSponsorHelper:
      "When checked, you will appear on the Available Sponsors page for approved members.",
    registerSponsorLabel: "Available for sponsorship (open to sponsoring newcomers/members)",
    registerSponsorNote: "You can change this anytime in Settings.",
    locationTitle: "Location & Nearby Meetings",
    locationAreaLabel: "Public Area / Neighborhood Label",
    locationAreaPlaceholder: 'e.g. "Bintaro", "Tangerang Selatan", "Kemang"',
    showLocationAreaLabel:
      "Show my general area / neighborhood (e.g., Bintaro) on my profile",
    locationPrivacyNote:
      "Your exact street address and map pin are strictly private and only used to calculate distances to nearby meetings. Other members will only ever see your general area label.",
    clearLocationBtn: "Clear Location",
    privateAddressLabel: "Private address (only visible to you):",
  },
  admin: {
    title: "Admin & Moderation",
    subtitle: "Approve members, manage roles, and review moderation queues.",
    pending: "Pending",
    reports: "Reports",
    inquiries: "Inquiries",
    integrations: "Integrations",
    membersTitle: "Members & Trusted Servant Roles",
    searchMembers: "Search name or email...",
  },
  meetingsDash: {
    title: "Manage Meetings",
    subtitle: "Manage meeting schedules, contacts, and member hometowns.",
    tabMeetings: "Meetings",
    tabContacts: "Contacts",
    tabHometowns: "Hometowns & Log",
    tabVenuePhotos: "Media",
    addMeeting: "+ Add New Meeting",
    allActiveMeetings: "All Active Meetings",
  },
  venuePhotos: {
    title: "KOI Kemang Venue Photo Album",
    subtitle:
      "Upload multiple venue photos, pick the main cover photo shown on the Meetings page, edit captions, and reorder.",
    uploadPhotos: "Upload Photos",
    uploading: "Uploading...",
    coverBadge: "Cover",
    setAsCover: "Set as cover",
    captionPlaceholder: "Optional caption (e.g. 2nd floor meeting room)",
    saveCaption: "Save",
    saved: "Saved",
    deletePhoto: "Delete",
    moveUp: "Move up",
    moveDown: "Move down",
    noPhotos: "No venue photos yet. Upload photos to display the KOI Kemang album.",
    viewAllPhotos: "View all photos",
    close: "Close",
    meetingMediaTitle: "All Meeting Photos & Videos",
    meetingMediaSubtitle:
      "View and remove flyers or videos attached to any in-person, hybrid, or Zoom meeting.",
    filterAll: "All Media",
    filterKoi: "KOI Kemang Album",
    noMeetingMedia: "No photos or videos attached to individual meetings yet.",
  },
  members: {
    title: "Fellowship Directory",
    subtitle:
      "Members with Ghost Mode enabled are hidden here. Only fields a member explicitly chose to share are visible.",
    searchPlaceholder: "Search name, home group, bio, or language...",
    allLanguages: "All Languages",
    available12Step: "12th-Step Available",
    clearFilters: "Clear",
    memberSingular: "member",
    memberPlural: "members",
    emptyTitle: "No matching members found",
    emptyBody: "Try adjusting your search or clearing the active filters.",
  },
  books: {
    title: "Share Literature & Books",
    subtitle:
      "Pick an existing category or add any new type of literature — it saves to our shared catalog for everyone.",
    titlePlaceholder: "Book title",
    authorPlaceholder: "Author",
    addNewType: "+ Add New Literature Type...",
    newTypePlaceholder: "New type (e.g. Psychology, Podcast, Stoicism)",
    reflectionPlaceholder: "How has this book helped your recovery?",
    uploadLabel: "Book Cover / Video Review",
    urlPlaceholder: "Or paste Cover Image / YouTube URL",
    submit: "Add to Shared Bookshelf",
    submitting: "Compressing & Sharing...",
    catalogTitle: "Literature Catalog",
    searchPlaceholder: "Search books, authors, genres...",
    allFilter: "All",
    emptyCatalog:
      "No literature matches this category yet. Be the first to add one on the left!",
    byAuthor: "by",
    sharedBy: "Shared by",
    deleteBook: "Delete",
    backToBookshelf: "← Back to Bookshelf",
    readingDiscussion: "Reading Discussion",
    postPlaceholder: "Share a passage, reflection, or question about this book...",
    postButton: "Post Note",
    posting: "Posting...",
    noPosts: "No reading notes yet. Start the discussion above!",
    bookPolls: "Book Polls",
    pollQuestionPlaceholder: "Ask a question about this book...",
    pollOptionsPlaceholder: "Options (2–4, one per line)",
    createPoll: "Create Poll",
    creatingPoll: "Creating...",
    noPolls: "No polls yet.",
    voteLabel: "vote",
    votesLabel: "votes",
    deletePollConfirm: "Delete this poll and all its votes?",
    deletePollError: "Failed to delete poll.",
  },
  media: {
    uploadLabel: "Upload Image or Video",
    urlPlaceholder: "Or paste image/video URL (https://...)",
    uploadingFile: "Uploading file… please wait",
    uploadingMedia: "Uploading media...",
    uploaded: "Uploaded",
    invalidUrl: "Please enter a valid https:// URL or upload an image/video file.",
    clear: "Clear",
  },
  albums: {
    edit: "Edit",
    removeItem: "Remove item",
    titleOptional: "Title (Optional)",
    titlePlaceholder: "Short title for this photo or video",
    captionOptional: "Caption (Optional)",
    captionPlaceholder: "Add a story or caption...",
    locationOnMap: "Location on Map (Optional)",
    locationNamePlaceholder:
      "Location name (e.g. Afonso Pena International Airport, Curitiba)",
    clearLocation: "Clear location",
    saveChanges: "Save Changes",
    savingChanges: "Saving...",
    cancel: "Cancel",
    editModalTitle: "Edit Photo / Video Details",
    saveError: "Failed to save changes.",
    editAlbum: "Edit Album",
    editAlbumModalTitle: "Edit Album Details",
    albumTitleLabel: "Album Title",
    albumTitlePlaceholder: "e.g. United States Memories",
    albumDescriptionOptional: "Description (Optional)",
    albumDescriptionPlaceholder: "Optional description for this album",
    visibilityLabel: "Visibility",
    privateBadge: "Private",
    fellowshipBadge: "Fellowship",
    privateOption: "Private (Only visible to me)",
    fellowshipOption: "Fellowship (Visible to all approved members)",
    itemPrivate: "Private — visible only to you",
    itemSharedFellowship: "Shared with fellowship",
    saveAlbumError: "Failed to save album changes.",
  },
  myListings: {
    zoomRequiredHelper:
      "Required for Zoom & Hybrid meetings — enter either a Zoom link or a Zoom meeting ID.",
    zoomOptionalNote: "Zoom details are not needed for In person meetings.",
    zoomLinkRequiredHybrid:
      "To publish a Hybrid meeting, please enter either a Zoom link or a Zoom meeting ID (or change Format to In person).",
    zoomLinkRequiredZoom:
      "To publish a Zoom meeting, please enter either a Zoom link or a Zoom meeting ID (or change Format to In person).",
    zoomLinkInvalid:
      "Please enter a valid Zoom link starting with https:// (for example, https://us02web.zoom.us/j/5849156641), or clear it and enter a Zoom meeting ID instead.",
    zoomIdInvalid:
      "Zoom meeting ID should contain 9 to 13 digits (for example, 584 915 6641).",
    meetingTitleRequired:
      "Please enter a meeting name (for example, \"Kemang Evening\").",
    meetingTitleTooLong:
      "Meeting name must be 120 characters or fewer. Please shorten it slightly.",
    meetingCityRequired:
      "Please select a City / area from the dropdown (or add your hometown above first).",
    meetingFormatInvalid:
      "Please choose a valid Format: Zoom, In person, or Hybrid.",
    meetingAccessInvalid:
      "Please choose Open or Closed for Access type.",
    meetingDayInvalid:
      "Please choose a valid day of the week (Sunday through Saturday).",
    meetingTimeInvalid:
      "Please enter a valid meeting start time in 24-hour HH:MM format (for example, 20:00).",
    inPersonLocationRequired:
      "For an In person or Hybrid meeting, please enter a Venue, an Address, or drop a Google Maps pin so attendees know where to meet.",
    coordinatesInvalid:
      "Please provide both valid Latitude (-90 to 90) and Longitude (-180 to 180) coordinates, or clear both.",
    mediaUrlInvalid:
      "Please enter a valid http:// or https:// media URL, or upload an image/video file.",
    hometownMinLength:
      "Please enter a hometown name with at least 2 letters (for example, \"Bandung\" or \"Canggu, Bali\").",
    contactNameRequired:
      "Please enter a first name or alias (for example, \"Alex\").",
    contactRegionRequired:
      "Please choose a listing type or area from the dropdown.",
    contactPhoneOrEmailRequired:
      "Please enter at least a WhatsApp phone number or an email address so visitors can reach this contact.",
    contactPhoneInvalid:
      "Please enter a valid phone number with 7 to 20 digits (for example, +62 812 3456 7890).",
    contactEmailInvalid:
      "Please enter a valid email address (for example, name@example.com).",
    unexpectedServerError:
      "We could not reach the server or received an unexpected response. Please check your internet connection and try again.",
    meetingPublished: "Meeting published.",
    meetingUpdated: "Meeting updated.",
    contactPublished: "Contact published.",
    contactUpdated: "Contact updated.",
  },
  postActions: {
    edit: "Edit",
    delete: "Delete",
    saveChanges: "Save Changes",
    saving: "Saving...",
    cancel: "Cancel",
    deleteConfirm: "Delete this post permanently?",
    deleteError: "Could not delete post. Please try again.",
    editError: "Could not save changes. Please try again.",
    contentOrMediaRequired: "Please enter a message or attach an image/video.",
    topicTitleRequired: "Please enter a topic title.",
    removeMedia: "Remove current attachment",
    currentMediaAttached: "Current attachment kept unless replaced or removed.",
    privateLabel: "Private",
    fellowshipLabel: "Shared with Fellowship",
    visibilityError: "Could not update visibility. Please try again.",
  },
};

const ID: CommunityDict = {
  nav: {
    home: "Beranda",
    members: "Anggota",
    communities: "Komunitas",
    bookshelf: "Rak Buku",
    photosVideos: "Foto & Video",
    myListings: "Daftar Saya",
    birthdays: "Ulang Tahun",
    sponsors: "Sponsor",
    editProfile: "Edit Profil",
    settings: "Pengaturan",
    manageMeetings: "Kelola Pertemuan",
    adminPanel: "Panel Admin",
    moderation: "Moderasi",
    apiKeys: "Kunci API",
    publicSite: "Situs Publik",
    signOut: "Keluar",
    communitySection: "Komunitas",
    trustedServantSection: "Pelayan Terpercaya",
  },
  home: {
    visibleToMembers: "Terlihat oleh Anggota",
    ghostMode: "Mode Hantu",
    homeGroup: "Grup Utama:",
    areaLabel: "Area:",
    stepCalls: "Panggilan Langkah ke-12:",
    off: "Nonaktif",
    available: "Tersedia",
    customizeProfile: "Atur Profil & Anonimitas",
    myCommunities: "Komunitas Saya",
    browseAll: "Lihat semua",
    noCommunities: "Anda belum bergabung dengan komunitas apa pun.",
    myBookshelf: "Rak Buku Saya",
    addBook: "Tambah buku",
    noBooks: "Belum ada buku yang dibagikan.",
    nextZoomMeeting: "PERTEMUAN ZOOM ONLINE BERIKUTNYA",
    fullSchedule: "Jadwal Lengkap",
    closestMeetings: "Pertemuan Tatap Muka Terdekat",
    closestMeetingsTitle: "Pertemuan Terdekat dengan Anda",
    nearAreaPrefix: "Dekat ",
    basedOnPinnedLocation: "Berdasarkan lokasi pin Anda",
    setLocationLink: "Atur lokasi Anda di Pengaturan →",
    areaPromptPrefix: "Tambahkan wilayah Anda di",
    areaPromptSuffix: "untuk melihat pertemuan tatap muka terdekat.",
    myScrapbookWall: "Dinding Scrapbook Saya",
    scrapbookSubtitle:
      "Pilih Privat atau Dibagikan ke Persekutuan untuk setiap kiriman (kiriman bertag tetap menunggu persetujuan anggota).",
    selfWallPlaceholder: "Tulis pembaruan atau refleksi di dinding Anda...",
    otherWallPlaceholder: "Tinggalkan catatan penyemangat di dinding ini...",
    addMedia: "+ Tambah foto / video",
    postScrap: "Kirim",
    posting: "Mengirim...",
    report: "Laporkan",
    gratitudeNotes: "Catatan Syukur",
    noGratitude: "Belum ada catatan syukur.",
    pendingGratitude: "Menunggu Persetujuan",
    approve: "Setujui",
    hide: "Sembunyikan",
  },
  birthdays: {
    title: "Ulang Tahun AA & Tonggak Kesadaran",
    subtitle: "Merayakan perjalanan pemulihan bersama di seluruh persekutuan (WIB / Asia-Jakarta).",
    upcomingThisMonth: "Tonggak Mendatang Bulan Ini",
    listTitle: "Daftar Kesadaran Persekutuan",
    searchPlaceholder: "Cari nama atau tanggal...",
    sortClosest: "Urutkan: Terdekat",
    sortAnniversary: "Urutkan: Ulang Tahun Berikutnya",
    sortLongest: "Urutkan: Terlama",
    sortNewest: "Urutkan: Terbaru",
    sortName: "Urutkan: Nama (A–Z)",
    allMonths: "Semua Bulan",
    thisMonth: "Bulan Ini",
    colName: "Nama",
    colDate: "Tanggal Sadar",
    colDuration: "Durasi",
    colDays: "Hari Sadar",
    colNextMonthly: "Bulanan Berikutnya",
    colNextYearly: "Tahunan Berikutnya",
    sponsorBadge: "Sponsor",
    loading: "Memuat data...",
    empty: "Tidak ada data yang cocok.",
  },
  sponsors: {
    title: "Sponsor yang Tersedia",
    subtitle: "Anggota yang bersedia menjadi sponsor bagi pendatang baru atau anggota lain dalam pemulihan.",
    availableBadge: "Tersedia",
    sobrietyLabel: "Kesadaran:",
    daysLabel: "hari",
    homeGroupLabel: "Grup Utama:",
    languagesLabel: "Bahasa:",
    viewProfile: "Lihat profil →",
    searchPlaceholder: "Cari sponsor berdasarkan nama, bahasa, atau home group...",
    noMatch: "Tidak ada sponsor yang cocok dengan pencarian Anda.",
    emptyTitle: "Belum ada anggota yang ditandai tersedia sebagai sponsor.",
    emptyBody: "Anggota dapat mengaktifkannya di Pengaturan, atau Admin dapat mengaturnya di Panel Admin.",
    emptyBodyPrefix: "Anggota dapat mengaktifkannya di ",
    emptyBodyLink: "Pengaturan",
    emptyBodySuffix: ", atau Admin dapat mengaturnya di Panel Admin.",
    loading: "Memuat sponsor...",
  },
  settings: {
    available12StepLabel: "Tersedia untuk panggilan / pesan dukungan Langkah ke-12",
    availableToSponsorLabel:
      "Tersedia menjadi sponsor (terbuka membimbing pendatang baru/anggota)",
    availableToSponsorHelper:
      "Jika dicentang, Anda akan tampil di halaman Sponsor yang Tersedia bagi anggota terdaftar.",
    registerSponsorLabel:
      "Tersedia menjadi sponsor (terbuka membimbing pendatang baru/anggota)",
    registerSponsorNote: "Anda dapat mengubahnya kapan saja di Pengaturan.",
    locationTitle: "Lokasi & Pertemuan Terdekat",
    locationAreaLabel: "Label Area / Lingkungan Publik",
    locationAreaPlaceholder: 'mis. "Bintaro", "Tangerang Selatan", "Kemang"',
    showLocationAreaLabel:
      "Tampilkan area / lingkungan umum saya (mis. Bintaro) di profil saya",
    locationPrivacyNote:
      "Alamat jalan lengkap dan pin peta Anda bersifat sangat pribadi dan hanya digunakan untuk menghitung jarak ke pertemuan terdekat. Anggota lain hanya akan melihat label area umum Anda.",
    clearLocationBtn: "Hapus Lokasi",
    privateAddressLabel: "Alamat pribadi (hanya terlihat oleh Anda):",
  },
  admin: {
    title: "Admin & Moderasi",
    subtitle: "Setujui anggota, kelola peran, dan tinjau antrean moderasi.",
    pending: "Menunggu",
    reports: "Laporan",
    inquiries: "Pertanyaan",
    integrations: "Integrasi",
    membersTitle: "Anggota & Peran Pelayan Terpercaya",
    searchMembers: "Cari nama atau email...",
  },
  meetingsDash: {
    title: "Kelola Pertemuan",
    subtitle: "Kelola jadwal pertemuan, kontak, dan kota asal anggota.",
    tabMeetings: "Pertemuan",
    tabContacts: "Kontak",
    tabHometowns: "Kota Asal & Log",
    tabVenuePhotos: "Media",
    addMeeting: "+ Tambah Pertemuan Baru",
    allActiveMeetings: "Semua Pertemuan Aktif",
  },
  venuePhotos: {
    title: "Album Foto Lokasi KOI Kemang",
    subtitle:
      "Unggah beberapa foto lokasi, pilih foto sampul utama di halaman Pertemuan, ubah keterangan, dan atur urutan.",
    uploadPhotos: "Unggah Foto",
    uploading: "Mengunggah...",
    coverBadge: "Sampul",
    setAsCover: "Jadikan sampul",
    captionPlaceholder: "Keterangan opsional (mis. Ruang pertemuan lantai 2)",
    saveCaption: "Simpan",
    saved: "Tersimpan",
    deletePhoto: "Hapus",
    moveUp: "Naik",
    moveDown: "Turun",
    noPhotos: "Belum ada foto lokasi. Unggah foto untuk menampilkan album KOI Kemang.",
    viewAllPhotos: "Lihat semua foto",
    close: "Tutup",
    meetingMediaTitle: "Semua Foto & Video Pertemuan",
    meetingMediaSubtitle:
      "Lihat dan hapus poster atau video yang terlampir pada pertemuan tatap muka, hibrida, maupun Zoom.",
    filterAll: "Semua Media",
    filterKoi: "Album KOI Kemang",
    noMeetingMedia: "Belum ada foto atau video yang terlampir pada pertemuan mana pun.",
  },
  members: {
    title: "Direktori Persekutuan",
    subtitle:
      "Anggota yang mengaktifkan Mode Hantu disembunyikan di sini. Hanya data yang dipilih untuk dibagikan oleh anggota yang terlihat.",
    searchPlaceholder: "Cari nama, grup utama, bio, atau bahasa...",
    allLanguages: "Semua Bahasa",
    available12Step: "Tersedia Langkah ke-12",
    clearFilters: "Hapus",
    memberSingular: "anggota",
    memberPlural: "anggota",
    emptyTitle: "Tidak ada anggota yang cocok",
    emptyBody: "Coba ubah pencarian Anda atau hapus filter yang aktif.",
  },
  books: {
    title: "Bagikan Literatur & Buku",
    subtitle:
      "Pilih kategori yang ada atau tambahkan jenis literatur baru — tersimpan di katalog bersama untuk semua.",
    titlePlaceholder: "Judul buku",
    authorPlaceholder: "Penulis",
    addNewType: "+ Tambah Jenis Literatur Baru...",
    newTypePlaceholder: "Jenis baru (mis. Psikologi, Podcast, Stoikisme)",
    reflectionPlaceholder: "Bagaimana buku ini membantu pemulihan Anda?",
    uploadLabel: "Sampul Buku / Video Ulasan",
    urlPlaceholder: "Atau tempel URL Sampul / YouTube",
    submit: "Tambah ke Rak Buku Bersama",
    submitting: "Mengompres & Membagikan...",
    catalogTitle: "Katalog Literatur",
    searchPlaceholder: "Cari buku, penulis, genre...",
    allFilter: "Semua",
    emptyCatalog:
      "Belum ada literatur di kategori ini. Jadilah yang pertama menambahkan di sebelah kiri!",
    byAuthor: "oleh",
    sharedBy: "Dibagikan oleh",
    deleteBook: "Hapus",
    backToBookshelf: "← Kembali ke Rak Buku",
    readingDiscussion: "Diskusi Bacaan",
    postPlaceholder: "Bagikan kutipan, refleksi, atau pertanyaan tentang buku ini...",
    postButton: "Kirim Catatan",
    posting: "Mengirim...",
    noPosts: "Belum ada catatan bacaan. Mulai diskusi di atas!",
    bookPolls: "Jajak Pendapat Buku",
    pollQuestionPlaceholder: "Ajukan pertanyaan tentang buku ini...",
    pollOptionsPlaceholder: "Pilihan (2–4, satu per baris)",
    createPoll: "Buat Jajak Pendapat",
    creatingPoll: "Membuat...",
    noPolls: "Belum ada jajak pendapat.",
    voteLabel: "suara",
    votesLabel: "suara",
    deletePollConfirm: "Hapus jajak pendapat ini beserta semua suaranya?",
    deletePollError: "Gagal menghapus jajak pendapat.",
  },
  media: {
    uploadLabel: "Unggah Gambar atau Video",
    urlPlaceholder: "Atau tempel URL gambar/video (https://...)",
    uploadingFile: "Mengunggah file… mohon tunggu",
    uploadingMedia: "Mengunggah media...",
    uploaded: "Terunggah",
    invalidUrl: "Masukkan URL https:// yang valid atau unggah file gambar/video.",
    clear: "Hapus",
  },
  albums: {
    edit: "Edit",
    removeItem: "Hapus item",
    titleOptional: "Judul (Opsional)",
    titlePlaceholder: "Judul singkat untuk foto atau video ini",
    captionOptional: "Keterangan (Opsional)",
    captionPlaceholder: "Tambahkan cerita atau keterangan...",
    locationOnMap: "Lokasi di Peta (Opsional)",
    locationNamePlaceholder:
      "Nama lokasi (mis. Bandara Internasional Soekarno-Hatta)",
    clearLocation: "Hapus lokasi",
    saveChanges: "Simpan Perubahan",
    savingChanges: "Menyimpan...",
    cancel: "Batal",
    editModalTitle: "Edit Detail Foto / Video",
    saveError: "Gagal menyimpan perubahan.",
    editAlbum: "Edit Album",
    editAlbumModalTitle: "Edit Detail Album",
    albumTitleLabel: "Judul Album",
    albumTitlePlaceholder: "mis. Kenangan Pertemuan Jakarta",
    albumDescriptionOptional: "Deskripsi (Opsional)",
    albumDescriptionPlaceholder: "Deskripsi opsional untuk album ini",
    visibilityLabel: "Visibilitas",
    privateBadge: "Privat",
    fellowshipBadge: "Persekutuan",
    privateOption: "Privat (Hanya terlihat oleh saya)",
    fellowshipOption: "Persekutuan (Terlihat oleh semua anggota yang disetujui)",
    itemPrivate: "Privat — hanya terlihat oleh Anda",
    itemSharedFellowship: "Dibagikan ke persekutuan",
    saveAlbumError: "Gagal menyimpan perubahan album.",
  },
  myListings: {
    zoomRequiredHelper:
      "Wajib untuk pertemuan Zoom & Hybrid — masukkan tautan Zoom atau ID rapat Zoom.",
    zoomOptionalNote: "Detail Zoom tidak diperlukan untuk pertemuan Tatap muka.",
    zoomLinkRequiredHybrid:
      "Untuk menerbitkan pertemuan Hybrid, masukkan tautan Zoom atau ID rapat Zoom (atau ubah Format ke Tatap muka).",
    zoomLinkRequiredZoom:
      "Untuk menerbitkan pertemuan Zoom, masukkan tautan Zoom atau ID rapat Zoom (atau ubah Format ke Tatap muka).",
    zoomLinkInvalid:
      "Masukkan tautan Zoom yang valid dimulai dengan https:// (misalnya https://us02web.zoom.us/j/5849156641), atau kosongkan dan masukkan ID rapat Zoom.",
    zoomIdInvalid:
      "ID rapat Zoom harus berisi 9 hingga 13 digit angka (misalnya 584 915 6641).",
    meetingTitleRequired:
      "Masukkan nama pertemuan (misalnya \"Kemang Evening\").",
    meetingTitleTooLong:
      "Nama pertemuan maksimal 120 karakter. Mohon persingkat sedikit.",
    meetingCityRequired:
      "Pilih Kota / wilayah dari daftar (atau tambahkan kota asal Anda di atas terlebih dahulu).",
    meetingFormatInvalid:
      "Pilih Format yang valid: Zoom, Tatap muka, atau Hybrid.",
    meetingAccessInvalid:
      "Pilih Terbuka (Open) atau Tertutup (Closed) untuk tipe akses.",
    meetingDayInvalid:
      "Pilih hari pertemuan yang valid (Minggu hingga Sabtu).",
    meetingTimeInvalid:
      "Masukkan waktu mulai pertemuan yang valid dalam format 24 jam JJ:MM (misalnya 20:00).",
    inPersonLocationRequired:
      "Untuk pertemuan Tatap muka atau Hybrid, masukkan Nama tempat, Alamat, atau pasang pin Google Maps agar peserta tahu lokasinya.",
    coordinatesInvalid:
      "Masukkan koordinat Latitude (-90 s.d. 90) dan Longitude (-180 s.d. 180) yang valid, atau kosongkan keduanya.",
    mediaUrlInvalid:
      "Masukkan URL media http:// atau https:// yang valid, atau unggah file foto/video.",
    hometownMinLength:
      "Masukkan nama kota asal minimal 2 huruf (misalnya \"Bandung\" atau \"Canggu, Bali\").",
    contactNameRequired:
      "Masukkan nama panggilan atau inisial (misalnya \"Alex\").",
    contactRegionRequired:
      "Pilih jenis atau wilayah kontak dari daftar.",
    contactPhoneOrEmailRequired:
      "Masukkan minimal satu nomor WhatsApp atau alamat email agar pengunjung dapat menghubungi kontak ini.",
    contactPhoneInvalid:
      "Masukkan nomor telepon/WhatsApp yang valid berisi 7–20 digit angka (misalnya +62 812 3456 7890).",
    contactEmailInvalid:
      "Masukkan alamat email yang valid (misalnya nama@contoh.com).",
    unexpectedServerError:
      "Tidak dapat terhubung ke server atau respons tidak terduga. Periksa koneksi internet Anda lalu coba lagi.",
    meetingPublished: "Pertemuan diterbitkan.",
    meetingUpdated: "Pertemuan diperbarui.",
    contactPublished: "Kontak diterbitkan.",
    contactUpdated: "Kontak diperbarui.",
  },
  postActions: {
    edit: "Edit",
    delete: "Hapus",
    saveChanges: "Simpan Perubahan",
    saving: "Menyimpan...",
    cancel: "Batal",
    deleteConfirm: "Hapus kiriman ini secara permanen?",
    deleteError: "Gagal menghapus kiriman. Silakan coba lagi.",
    editError: "Gagal menyimpan perubahan. Silakan coba lagi.",
    contentOrMediaRequired: "Masukkan pesan atau lampirkan foto/video.",
    topicTitleRequired: "Masukkan judul topik.",
    removeMedia: "Hapus lampiran saat ini",
    currentMediaAttached: "Lampiran saat ini dipertahankan kecuali diganti atau dihapus.",
    privateLabel: "Privat",
    fellowshipLabel: "Dibagikan ke Persekutuan",
    visibilityError: "Gagal mengubah visibilitas. Silakan coba lagi.",
  },
};

export function getCommunityDict(locale: AppLocale): CommunityDict {
  return locale === "id" ? ID : EN;
}
