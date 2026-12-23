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
    emptyTitle: string;
    emptyBody: string;
    loading: string;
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
    addMeeting: string;
    allActiveMeetings: string;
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
    areaPromptPrefix: "Add your area in",
    areaPromptSuffix: "to see the closest in-person meetings to you.",
    myScrapbookWall: "My Scrapbook Wall",
    scrapbookSubtitle: "Private to your profile unless you tag a member and they approve.",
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
    emptyTitle: "No members are marked as available to sponsor yet.",
    emptyBody: "Members can opt in under Settings, or an Admin can toggle availability in the Admin panel.",
    loading: "Loading sponsors...",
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
    addMeeting: "+ Add New Meeting",
    allActiveMeetings: "All Active Meetings",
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
    areaPromptPrefix: "Tambahkan wilayah Anda di",
    areaPromptSuffix: "untuk melihat pertemuan tatap muka terdekat.",
    myScrapbookWall: "Dinding Scrapbook Saya",
    scrapbookSubtitle: "Privat di profil Anda kecuali Anda menandai anggota lain dan disetujui.",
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
    emptyTitle: "Belum ada anggota yang ditandai tersedia sebagai sponsor.",
    emptyBody: "Anggota dapat mengaktifkannya di Pengaturan, atau Admin dapat mengaturnya di Panel Admin.",
    loading: "Memuat sponsor...",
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
    addMeeting: "+ Tambah Pertemuan Baru",
    allActiveMeetings: "Semua Pertemuan Aktif",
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
};

export function getCommunityDict(locale: AppLocale): CommunityDict {
  return locale === "id" ? ID : EN;
}
