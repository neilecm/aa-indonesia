import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding A.A. Indonesia database...");

  const passwordHash = await bcrypt.hash("OneDayAtATime2026!", 10);

  // 1. Seed core accounts (Admin trustee, Jakarta Secretary, Sample Member)
  const admin = await prisma.user.upsert({
    where: { email: "trustee@aa-indonesia.local" },
    update: {},
    create: {
      email: "trustee@aa-indonesia.local",
      passwordHash,
      role: "ADMIN",
      status: "APPROVED",
      displayName: "Jakarta Trustee",
      bio: "Rotating web & service trustee for A.A. Jakarta.",
      languages: "English, Bahasa Indonesia",
      homeGroup: "Jakarta Kemang Saturday",
      ghostMode: false,
      showLanguages: true,
      showHomeGroup: true,
      available12Step: true,
    },
  });

  const secretary = await prisma.user.upsert({
    where: { email: "secretary@aa-indonesia.local" },
    update: {},
    create: {
      email: "secretary@aa-indonesia.local",
      passwordHash,
      role: "SECRETARY",
      status: "APPROVED",
      assignedCity: "jakarta",
      displayName: "Kemang Secretary",
      bio: "Trusted servant helping keep Jakarta meeting schedules up to date.",
      languages: "English, Bahasa Indonesia",
      homeGroup: "Jakarta Kemang Saturday",
      ghostMode: false,
      showHomeGroup: true,
      showLanguages: true,
    },
  });

  const member = await prisma.user.upsert({
    where: { email: "member@aa-indonesia.local" },
    update: {},
    create: {
      email: "member@aa-indonesia.local",
      passwordHash,
      role: "MEMBER",
      status: "APPROVED",
      displayName: "Budi S.",
      bio: "Grateful to be here one day at a time.",
      whatsapp: "+62 812-0000-0000",
      homeGroup: "Jakarta Online",
      sobrietyDate: "2023-06-15",
      languages: "Bahasa Indonesia, English",
      // 100% anonymous contact details by default unless toggled on
      ghostMode: false,
      showWhatsapp: false,
      showEmail: false,
      showHomeGroup: true,
      showSobrietyDate: false,
      showLanguages: true,
      available12Step: false,
    },
  });

  // 2. Invite Codes
  await prisma.inviteCode.upsert({
    where: { code: "JAKARTA-ONEDAY" },
    update: {},
    create: {
      code: "JAKARTA-ONEDAY",
      label: "Jakarta Fellowship Invite",
      maxUses: 200,
      createdById: admin.id,
    },
  });

  await prisma.inviteCode.upsert({
    where: { code: "INDONESIA-AA" },
    update: {},
    create: {
      code: "INDONESIA-AA",
      label: "All-Indonesia Fellowship Invite",
      maxUses: 200,
      createdById: admin.id,
    },
  });

  // 3. Migrate Existing Meetings from aa-indonesia.org (if empty)
  const existingMeetings = await prisma.meeting.count();
  if (existingMeetings === 0) {
    const meetingsData = [
      // Jakarta Zoom (Mon, Tue, Wed, Fri, Sun at 8:00pm WIB; Sat 7:30am WIB)
      {
        title: "Jakarta Evening Zoom Meeting (Monday)",
        titleId: "Pertemuan Zoom Malam Jakarta (Senin)",
        city: "jakarta",
        dayOfWeek: 1,
        time24: "20:00",
        timezone: "Asia/Jakarta",
        format: "ZOOM" as const,
        accessType: "OPEN" as const,
        zoomUrl: "https://us02web.zoom.us/j/5849156641",
        zoomMeetingId: "584 915 6641",
        entryNotes: "Online meeting open to residents and visitors.",
        entryNotesId: "Pertemuan online terbuka untuk warga dan pengunjung.",
      },
      {
        title: "Jakarta Evening Zoom Meeting (Tuesday)",
        titleId: "Pertemuan Zoom Malam Jakarta (Selasa)",
        city: "jakarta",
        dayOfWeek: 2,
        time24: "20:00",
        timezone: "Asia/Jakarta",
        format: "ZOOM" as const,
        accessType: "OPEN" as const,
        zoomUrl: "https://us02web.zoom.us/j/5849156641",
        zoomMeetingId: "584 915 6641",
        entryNotes: "Online meeting open to residents and visitors.",
        entryNotesId: "Pertemuan online terbuka untuk warga dan pengunjung.",
      },
      {
        title: "Jakarta Evening Zoom Meeting (Wednesday)",
        titleId: "Pertemuan Zoom Malam Jakarta (Rabu)",
        city: "jakarta",
        dayOfWeek: 3,
        time24: "20:00",
        timezone: "Asia/Jakarta",
        format: "ZOOM" as const,
        accessType: "OPEN" as const,
        zoomUrl: "https://us02web.zoom.us/j/5849156641",
        zoomMeetingId: "584 915 6641",
        entryNotes: "Online meeting open to residents and visitors.",
        entryNotesId: "Pertemuan online terbuka untuk warga dan pengunjung.",
      },
      {
        title: "BSD – Tangerang In-Person Meeting",
        titleId: "Pertemuan Tatap Muka BSD – Tangerang",
        city: "tangerang",
        dayOfWeek: 4,
        time24: "18:00",
        timezone: "Asia/Jakarta",
        format: "IN_PERSON" as const,
        accessType: "OPEN" as const,
        venueName: "Taman Provence 25",
        address: "Taman Provence 25, BSD – Tangerang 15321",
        lat: -6.3016,
        lng: 106.6634,
        entryNotes: "Open meeting in BSD City, Tangerang.",
        entryNotesId: "Pertemuan terbuka di BSD City, Tangerang.",
      },
      {
        title: "Jakarta Evening Zoom Meeting (Friday)",
        titleId: "Pertemuan Zoom Malam Jakarta (Jumat)",
        city: "jakarta",
        dayOfWeek: 5,
        time24: "20:00",
        timezone: "Asia/Jakarta",
        format: "ZOOM" as const,
        accessType: "OPEN" as const,
        zoomUrl: "https://us02web.zoom.us/j/5849156641",
        zoomMeetingId: "584 915 6641",
        entryNotes: "Online meeting open to residents and visitors.",
        entryNotesId: "Pertemuan online terbuka untuk warga dan pengunjung.",
      },
      {
        title: "Jakarta Morning Zoom Meeting (Saturday)",
        titleId: "Pertemuan Zoom Pagi Jakarta (Sabtu)",
        city: "jakarta",
        dayOfWeek: 6,
        time24: "07:30",
        timezone: "Asia/Jakarta",
        format: "ZOOM" as const,
        accessType: "OPEN" as const,
        zoomUrl: "https://us02web.zoom.us/j/5849156641",
        zoomMeetingId: "584 915 6641",
        entryNotes: "Early morning online meeting.",
        entryNotesId: "Pertemuan online pagi hari.",
      },
      {
        title: "Kemang Saturday In-Person Meeting",
        titleId: "Pertemuan Tatap Muka Kemang (Sabtu)",
        city: "jakarta",
        dayOfWeek: 6,
        time24: "10:00",
        timezone: "Asia/Jakarta",
        format: "IN_PERSON" as const,
        accessType: "OPEN" as const,
        venueName: "KOI Kemang",
        address: "Jl. Kemang Raya No.72b, Jakarta 12730",
        lat: -6.2654,
        lng: 106.8147,
        imageUrl: "/venues/koi-kemang-1.webp",
        entryNotes: "2nd floor — Enter through back stairwell by restrooms.",
        entryNotesId: "Lantai 2 — Masuk melalui tangga belakang dekat kamar kecil.",
      },
      {
        title: "Jakarta Evening Zoom Meeting (Sunday)",
        titleId: "Pertemuan Zoom Malam Jakarta (Minggu)",
        city: "jakarta",
        dayOfWeek: 0,
        time24: "20:00",
        timezone: "Asia/Jakarta",
        format: "ZOOM" as const,
        accessType: "OPEN" as const,
        zoomUrl: "https://us02web.zoom.us/j/5849156641",
        zoomMeetingId: "584 915 6641",
        entryNotes: "Online meeting open to residents and visitors.",
        entryNotesId: "Pertemuan online terbuka untuk warga dan pengunjung.",
      },
      // Surabaya
      {
        title: "Surabaya Midweek Zoom Meeting",
        titleId: "Pertemuan Zoom Surabaya (Rabu)",
        city: "surabaya",
        dayOfWeek: 3,
        time24: "19:30",
        timezone: "Asia/Jakarta",
        format: "ZOOM" as const,
        accessType: "OPEN" as const,
        contactNote: "Contact Ferdy (+62 812 2269 9929) or Ronald (+62 812 3172 6813) for link.",
        entryNotes: "Open meeting — call local contact for current Zoom link.",
        entryNotesId: "Pertemuan terbuka — hubungi kontak lokal untuk tautan Zoom terbaru.",
      },
      {
        title: "Surabaya Sunday Face-to-Face Meeting",
        titleId: "Pertemuan Tatap Muka Surabaya (Minggu)",
        city: "surabaya",
        dayOfWeek: 0,
        time24: "17:00",
        timezone: "Asia/Jakarta",
        format: "IN_PERSON" as const,
        accessType: "OPEN" as const,
        contactNote: "Contact Ferdy (+62 812 2269 9929) or Ronald (+62 812 3172 6813) for location and time.",
        entryNotes: "Open meeting — please call ahead to confirm venue.",
        entryNotesId: "Pertemuan terbuka — silakan hubungi terlebih dahulu untuk konfirmasi lokasi.",
      },
      // Al-Anon Jakarta & Bali
      {
        title: "Just For Today Jakarta AFG (Al-Anon Online)",
        titleId: "Just For Today Jakarta AFG (Al-Anon Online)",
        city: "jakarta-alanon",
        dayOfWeek: 4,
        time24: "19:00",
        timezone: "Asia/Jakarta",
        format: "ZOOM" as const,
        accessType: "OPEN" as const,
        zoomUrl: "https://us06web.zoom.us/j/84076615507",
        zoomMeetingId: "840 7661 5507",
        contactNote: "Contact Person Jakarta: Dira (+62 877-7752-9975)",
        entryNotes: "Al-Anon Family Groups Jakarta online meeting (GMT+7 / WIB).",
        entryNotesId: "Pertemuan online Al-Anon Family Groups Jakarta (WIB / GMT+7).",
      },
      {
        title: "Al-Anon Bali Online (Tuesday)",
        titleId: "Al-Anon Bali Online (Selasa)",
        city: "bali-alanon",
        dayOfWeek: 2,
        time24: "13:00",
        timezone: "Asia/Makassar",
        format: "ZOOM" as const,
        accessType: "OPEN" as const,
        zoomUrl: "https://us02web.zoom.us/j/83426513716",
        zoomMeetingId: "834-265-13716",
        zoomPasscode: "324871",
        entryNotes: "Al-Anon Family Groups meeting (GMT+8 / WITA).",
        entryNotesId: "Pertemuan Kelompok Keluarga Al-Anon (WITA / GMT+8).",
      },
      {
        title: "Al-Anon Seminyak Face-to-Face",
        titleId: "Al-Anon Seminyak Tatap Muka",
        city: "bali-alanon",
        dayOfWeek: 3,
        time24: "17:00",
        timezone: "Asia/Makassar",
        format: "IN_PERSON" as const,
        accessType: "OPEN" as const,
        venueName: "Just for Today Building",
        address: "Jl. Drupadi No.10-80, Seminyak, Kec. Kuta, Bali",
        lat: -8.6905,
        lng: 115.1645,
        isPaused: true,
        pauseReason: "Temporarily Paused (per existing aa-indonesia.org schedule)",
      },
      {
        title: "Al-Anon Perenenan Face-to-Face",
        titleId: "Al-Anon Perenenan Tatap Muka",
        city: "bali-alanon",
        dayOfWeek: 6,
        time24: "09:00",
        timezone: "Asia/Makassar",
        format: "IN_PERSON" as const,
        accessType: "OPEN" as const,
        venueName: "Cafe The Flow",
        address: "Jl. Munduk Kedungu 42, Perenenan, Bali",
        lat: -8.6458,
        lng: 115.1282,
        entryNotes: "Al-Anon Family Groups meeting (Bali time / WITA).",
        entryNotesId: "Pertemuan Kelompok Keluarga Al-Anon (waktu Bali / WITA).",
      },
      {
        title: "Al-Anon Bali Online (Sunday)",
        titleId: "Al-Anon Bali Online (Minggu)",
        city: "bali-alanon",
        dayOfWeek: 0,
        time24: "20:00",
        timezone: "Asia/Makassar",
        format: "ZOOM" as const,
        accessType: "OPEN" as const,
        zoomUrl: "https://us02web.zoom.us/j/83426513716",
        zoomMeetingId: "834-265-13716",
        zoomPasscode: "324871",
        entryNotes: "Al-Anon Family Groups meeting (GMT+8 / WITA).",
        entryNotesId: "Pertemuan Kelompok Keluarga Al-Anon (WITA / GMT+8).",
      },
    ];

    for (const m of meetingsData) {
      await prisma.meeting.create({ data: m });
    }
  }

  // 4. Helpline Contacts (migrated from aa-indonesia.org)
  const existingContacts = await prisma.helplineContact.count();
  if (existingContacts === 0) {
    await prisma.helplineContact.createMany({
      data: [
        {
          region: "jakarta",
          audience: "MEN",
          firstName: "Paul",
          phone: "+62 811-8889-954",
          languages: "English, Bahasa Indonesia",
          sortOrder: 1,
        },
        {
          region: "jakarta",
          audience: "MEN",
          firstName: "Andreas",
          phone: "+62 812-192-6929",
          languages: "German, English, Bahasa Indonesia",
          sortOrder: 2,
        },
        {
          region: "jakarta",
          audience: "WOMEN",
          firstName: "Ilsa",
          phone: "+62 852-1583-3179",
          languages: "Bahasa Indonesia, English",
          sortOrder: 3,
        },
        {
          region: "surabaya",
          audience: "GENERAL",
          firstName: "Ferdy",
          phone: "+62 812-2269-9929",
          languages: "English, Bahasa Indonesia",
          sortOrder: 4,
        },
        {
          region: "al-anon",
          audience: "GENERAL",
          firstName: "Dira (Al-Anon Jakarta)",
          phone: "+62 877-7752-9975",
          languages: "Bahasa Indonesia, English",
          notes: "Al-Anon Jakarta contact person (Just For Today Jakarta AFG).",
          notesId: "Kontak Al-Anon Jakarta (Just For Today Jakarta AFG).",
          sortOrder: 6,
        },
        {
          region: "al-anon",
          audience: "GENERAL",
          firstName: "Melinda (Al-Anon Bali)",
          phone: "0813-5366-5032",
          email: "mirindymarinday@gmail.com",
          languages: "English, Bahasa Indonesia",
          notes: "Al-Anon Family Groups contact (separate fellowship for families & friends).",
          notesId: "Kontak Kelompok Keluarga Al-Anon untuk keluarga dan kerabat.",
          sortOrder: 7,
        },
      ],
    });
  }

  // 5. Orkut-Style Communities, Polls, Forum Topics, Books, Gratitude Notes & Album
  const existingCommunities = await prisma.community.count();
  if (existingCommunities === 0) {
    const commSeeds = [
      {
        slug: "jakarta-fellowship",
        name: "Jakarta & BSD Fellowship",
        nameId: "Persaudaraan Jakarta & BSD",
        description: "Connect with Jakarta & Tangerang members, rideshares to Kemang/BSD, and coffee meetups.",
        descriptionId: "Terhubung dengan anggota Jakarta & Tangerang, info pertemuan Kemang/BSD, dan kumpul santai.",
        iconEmoji: "jakarta",
        category: "Local Chapters",
      },
      {
        slug: "big-book-study",
        name: "Big Book Study Circle",
        nameId: "Lingkar Studi Big Book",
        description: "Chapter-by-chapter reflections on Alcoholics Anonymous and the Twelve Steps.",
        descriptionId: "Refleksi bab demi bab buku Alcoholics Anonymous dan Dua Belas Langkah.",
        iconEmoji: "book",
        category: "Literature",
      },
      {
        slug: "newcomers-corner",
        name: "Newcomers Corner",
        nameId: "Pojok Pendatang Baru",
        description: "First 90 days? Ask anything safely without judgment. One day at a time.",
        descriptionId: "Baru mengenal A.A.? Tanyakan apa saja dengan aman tanpa penghakiman.",
        iconEmoji: "sprout",
        category: "Support",
      },
      {
        slug: "book-club",
        name: "Recovery Bookshelf & Reading Club",
        nameId: "Klub Buku Pemulihan",
        description: "Share recovery books, reflections, and daily reading habits with fellow members.",
        descriptionId: "Bagikan buku bacaan pemulihan, ulasan singkat, dan kebiasaan membaca harian.",
        iconEmoji: "library",
        category: "Literature",
      },
      {
        slug: "indonesia-loners",
        name: "Indonesia Loners & Travelers",
        nameId: "Anggota Perorangan & Pelancong",
        description: "For members across islands outside Jakarta/Bali/Surabaya or visiting Indonesia.",
        descriptionId: "Untuk anggota di luar Jakarta/Bali/Surabaya atau yang sedang berkunjung ke Indonesia.",
        iconEmoji: "compass",
        category: "Travel & Outreach",
      },
    ];

    for (const c of commSeeds) {
      const comm = await prisma.community.create({
        data: { ...c, createdById: admin.id },
      });

      await prisma.communityMember.createMany({
        data: [
          { communityId: comm.id, userId: admin.id, role: "MODERATOR" },
          { communityId: comm.id, userId: secretary.id, role: "MEMBER" },
          { communityId: comm.id, userId: member.id, role: "MEMBER" },
        ],
      });

      if (c.slug === "jakarta-fellowship") {
        const topic = await prisma.forumTopic.create({
          data: {
            communityId: comm.id,
            authorId: secretary.id,
            title: "Welcome to our private Jakarta & Indonesia A.A. Community!",
            body: "This members-only space is inspired by classic Orkut communities—calm, searchable, and strictly anonymous by default. Feel free to keep Ghost Mode on or customize what you share on your profile.",
            pinned: true,
          },
        });
        await prisma.forumReply.create({
          data: {
            topicId: topic.id,
            authorId: member.id,
            body: "Thank you for building this! Great to connect with folks outside the Saturday Kemang meeting too.",
          },
        });

        await prisma.communityPoll.create({
          data: {
            communityId: comm.id,
            question: "What extra monthly fellowship event would you enjoy in Jakarta?",
            options: {
              create: [
                { label: "Saturday post-meeting coffee & lunch in Kemang" },
                { label: "Big Book Step Study workshop (online)" },
                { label: "Speaker meeting with visiting overseas members" },
              ],
            },
          },
        });
      }
    }

    // Sample Scrap + Approved Gratitude Note + Books + Album
    await prisma.scrap.create({
      data: {
        recipientId: member.id,
        authorId: secretary.id,
        body: "Great seeing you at the Wednesday night Zoom! Keep coming back — one day at a time.",
      },
    });

    await prisma.gratitudeNote.create({
      data: {
        recipientId: secretary.id,
        authorId: member.id,
        body: "Grateful for your steady service keeping the Kemang room open every Saturday morning.",
        approved: true,
      },
    });

    await prisma.bookShare.createMany({
      data: [
        {
          userId: admin.id,
          title: "Alcoholics Anonymous (The Big Book)",
          authorName: "Bill W. / A.A. World Services",
          category: "A.A. Core Literature",
          reflection: "Chapter 5 (How It Works) still grounds my mornings after many years.",
          rating: 5,
        },
        {
          userId: member.id,
          title: "Living Sober",
          authorName: "A.A. World Services",
          category: "Practical Recovery",
          reflection: "Super practical day-to-day tips for avoiding the first drink—especially helpful in the first 90 days.",
          rating: 5,
        },
      ],
    });
  }

  console.log("Seed completed successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
