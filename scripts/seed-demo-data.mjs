import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config();
import postgres from "postgres";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL belum diatur.");
}

const sql = postgres(process.env.DATABASE_URL, {
  ssl: "require",
  prepare: false,
  max: 1,
});

const DEALER_ID = "nNxtPi96QrwblRW4KbOCmSPQEU6OydWp"; // Abdul (ammar123@gmail.com)
const CREATOR_ID = "60eJ3D4Ddz5wRznHoCr2uvZe33sz2jTn"; // BangJun (abdul@gmail.com)

function daysAgo(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

function daysFromNow(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

try {
  await sql.begin(async (tx) => {
    const [dealerUser] = await tx`SELECT id FROM "user" WHERE id = ${DEALER_ID}`;
    const [creatorUser] = await tx`SELECT id FROM "user" WHERE id = ${CREATOR_ID}`;

    if (!dealerUser || !creatorUser) {
      throw new Error(
        `Akun target tidak ditemukan. Dealer: ${Boolean(dealerUser)}, Creator: ${Boolean(creatorUser)}`
      );
    }

    // 1. Update Dealer Profile (Abdul)
    await tx`
      INSERT INTO dealer_profiles (id, user_id, dealer_name, pic_name, phone, business_email, address)
      VALUES (
        'demo-dealer-profile-abdul',
        ${DEALER_ID},
        'Showroom Abdul Motor Bandung',
        'Abdul',
        '6281234567890',
        'ammar123@gmail.com',
        'Jl. Soekarno Hatta No. 412, Bandung Raya'
      )
      ON CONFLICT (user_id) DO UPDATE SET
        dealer_name = EXCLUDED.dealer_name,
        pic_name = EXCLUDED.pic_name,
        phone = EXCLUDED.phone,
        address = EXCLUDED.address
    `;

    // 2. Update Creator Profile (BangJun)
    await tx`
      INSERT INTO creator_profiles (
        id, user_id, full_name, username, phone, city, bio,
        bank_name, account_number, account_holder_name,
        tiktok_username, instagram_username, youtube_username, referral_code
      )
      VALUES (
        'demo-creator-profile-bangjun',
        ${CREATOR_ID},
        'BangJun',
        'bangjun',
        '6281298765432',
        'Bandung, Indonesia',
        'Kreator otomotif berfokus pada ulasan mobil keluarga, kendaraan listrik (EV), dan sinematografi showroom.',
        'BCA',
        '7771234567',
        'BangJun',
        '@bangjun.oto',
        '@bangjun.oto',
        '@BangJunOtomotif',
        'bangjun'
      )
      ON CONFLICT (user_id) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        username = EXCLUDED.username,
        city = EXCLUDED.city,
        bio = EXCLUDED.bio,
        bank_name = EXCLUDED.bank_name,
        account_number = EXCLUDED.account_number,
        account_holder_name = EXCLUDED.account_holder_name,
        tiktok_username = EXCLUDED.tiktok_username,
        instagram_username = EXCLUDED.instagram_username,
        youtube_username = EXCLUDED.youtube_username,
        referral_code = EXCLUDED.referral_code
    `;

    // 3. Seed Vehicles (4 units for Abdul)
    const vehicleSeeds = [
      {
        id: "demo-veh-hrv-rs",
        name: "Honda HR-V RS Turbo 2024",
        year: 2024,
        color: "Platinum White Pearl",
        location: "Bandung Raya",
        image:
          "https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&q=80&w=1200",
      },
      {
        id: "demo-veh-zenix-q",
        name: "Toyota Innova Zenix Hybrid Q 2024",
        year: 2024,
        color: "Attitude Black",
        location: "Bandung Raya",
        image:
          "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&q=80&w=1200",
      },
      {
        id: "demo-veh-ioniq5",
        name: "Hyundai Ioniq 5 Signature Long Range 2024",
        year: 2024,
        color: "Gravity Gold Matte",
        location: "Bandung Raya",
        image:
          "https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&q=80&w=1200",
      },
      {
        id: "demo-veh-pajero-dakar",
        name: "Mitsubishi Pajero Sport Dakar 4x2 2023",
        year: 2023,
        color: "Quartz White Pearl",
        location: "Bandung Raya",
        image:
          "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&q=80&w=1200",
      },
    ];

    for (const v of vehicleSeeds) {
      await tx`
        INSERT INTO vehicles (id, dealer_id, name, year, color, location, status, image, campaigns_count)
        VALUES (${v.id}, ${DEALER_ID}, ${v.name}, ${v.year}, ${v.color}, ${v.location}, 'in_use', ${v.image}, 1)
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          year = EXCLUDED.year,
          color = EXCLUDED.color,
          location = EXCLUDED.location,
          image = EXCLUDED.image,
          status = 'in_use'
      `;
    }

    // 4. Seed 4 Active Campaigns for Abdul
    const campaignSeeds = [
      {
        id: "demo-camp-hrv-rs",
        vehicleId: "demo-veh-hrv-rs",
        title: "Promo DP Ringan Honda HR-V RS Turbo",
        type: "Clipping",
        budget: 1500000,
        views: "29770",
        applicantsCount: 8,
        thumbnail: vehicleSeeds[0].image,
        createdAt: daysAgo(20),
        deadline: daysFromNow(25),
        details: {
          vehicleName: "Honda HR-V RS Turbo 2024",
          promoHighlight: "DP Mulai 15% + Free Servis 4 Tahun",
          ratePer1k: 5000,
          description:
            "SUV kompak bertenaga 1.5L VTEC Turbo dengan Honda Sensing lengkap, panoramic glass roof, dan cicilan ringan khusus pengajuan bulan ini.",
          brief:
            "Potong footage showroom menjadi video vertikal 20-35 detik dengan hook promo DP 15% di 3 detik pertama dan ajakan klik link bio.",
          specs: [
            { label: "Mesin", value: "1.5L VTEC Turbo 177 PS" },
            { label: "Transmisi", value: "CVT with Paddle Shift" },
            { label: "Fitur Keselamatan", value: "Honda Sensing Lengkap" },
            { label: "Garansi", value: "Free Servis & Jasa 4 Tahun" },
          ],
          requirements: [
            "Format vertikal 9:16 resolusi minimal 1080p",
            "Sertakan ajakan cek link bio untuk simulasi kredit WA",
            "Cantumkan tagar resmi #AbdulMotorBandung #HRVRSTurbo",
          ],
        },
      },
      {
        id: "demo-camp-zenix-q",
        vehicleId: "demo-veh-zenix-q",
        title: "Test Drive & Review Innova Zenix Hybrid",
        type: "UGC/Review",
        budget: 2500000,
        views: "20000",
        applicantsCount: 5,
        thumbnail: vehicleSeeds[1].image,
        createdAt: daysAgo(16),
        deadline: daysFromNow(30),
        details: {
          vehicleName: "Toyota Innova Zenix Hybrid Q 2024",
          promoHighlight: "Bunga 0% Tenor 1 Tahun + Bonus Asuransi",
          ratePer1k: 8000,
          description:
            "MPV keluarga generasi terbaru dengan teknologi Hybrid EV super irit, captain seat ottoman, dan dual rear seat entertainment.",
          brief:
            "Buat review jujur kenyamanan baris kedua, konsumsi BBM hybrid di dalam kota Bandung, serta highlight promo bunga 0%.",
          specs: [
            { label: "Mesin", value: "2.0L Hybrid TNGA 186 PS" },
            { label: "Konsumsi BBM", value: "21 km/liter (Kombinasi)" },
            { label: "Interior", value: "Captain Seat + Panoramic Sunroof" },
            { label: "Promo", value: "Bunga 0% & Free Asuransi 1 Thn" },
          ],
          requirements: [
            "Durasi video 45-75 detik dengan voiceover jelas",
            "Tampilkan ruang kabin baris ke-2 & fitur hybrid",
          ],
        },
      },
      {
        id: "demo-camp-ioniq5",
        vehicleId: "demo-veh-ioniq5",
        title: "Cinematic Shoot Hyundai Ioniq 5 EV",
        type: "Videographer/Edit",
        budget: 3000000,
        views: "22600",
        applicantsCount: 4,
        thumbnail: vehicleSeeds[2].image,
        createdAt: daysAgo(12),
        deadline: daysFromNow(28),
        details: {
          vehicleName: "Hyundai Ioniq 5 Signature Long Range 2024",
          promoHighlight: "Garansi Baterai 8 Tahun + Free Wall Charger",
          ratePer1k: 10000,
          description:
            "Mobil listrik ikonik dengan jarak tempuh hingga 451 km, pengisian daya ultra-cepat 18 menit (10-80%), dan fitur V2L.",
          brief:
            "Produksi video sinematik eksterior Parametric Pixel LED, interior futuristik, dan demo pengisian daya cepat.",
          specs: [
            { label: "Baterai", value: "72.6 kWh (451 km WLTP)" },
            { label: "Fast Charging", value: "10–80% dalam 18 Menit (350kW)" },
            { label: "Tenaga", value: "217 PS / Torsi 350 Nm" },
            { label: "Bonus", value: "Free Home Wall Charger + Instalasi" },
          ],
          requirements: [
            "Color grading sinematik & transisi mulus",
            "Sertakan B-roll eksterior & interior 4K",
          ],
        },
      },
      {
        id: "demo-camp-pajero",
        vehicleId: "demo-veh-pajero",
        title: "Clipping Komparasi Pajero Sport Dakar",
        type: "Clipping",
        budget: 1200000,
        views: "9400",
        applicantsCount: 6,
        thumbnail: vehicleSeeds[3].image,
        createdAt: daysAgo(7),
        deadline: daysFromNow(20),
        details: {
          vehicleName: "Mitsubishi Pajero Sport Dakar 4x2 2023",
          promoHighlight: "Cashback Tukar Tambah s.d Rp 20 Juta",
          ratePer1k: 5000,
          description:
            "SUV ladder-frame tangguh bermesin 2.4L MIVEC Turbo Diesel dengan transmisi 8-percepatan, siap touring maupun harian.",
          brief:
            "Edit kompilasi fitur unggulan Pajero Sport Dakar dan jelaskan program trade-in cashback Rp 20 juta.",
          specs: [
            { label: "Mesin", value: "2.4L MIVEC Turbo Diesel 181 PS" },
            { label: "Transmisi", value: "8-Speed Automatic" },
            { label: "Ground Clearance", value: "218 mm" },
            { label: "Promo", value: "Cashback Trade-In Rp 20 Juta" },
          ],
          requirements: [
            "Hook kuat di 3 detik awal",
            "Arahkan penonton klik bio untuk taksasi tukar tambah",
          ],
        },
      },
    ];

    for (const c of campaignSeeds) {
      await tx`
        INSERT INTO campaigns (
          id, dealer_id, title, promotional_focus, vehicles, type,
          thumbnail, details, budget, start_date, deadline, status,
          applicants_count, views, created_at
        )
        VALUES (
          ${c.id}, ${DEALER_ID}, ${c.title}, 'unit', ${JSON.stringify([c.vehicleId])}::jsonb, ${c.type},
          ${c.thumbnail}, ${JSON.stringify(c.details)}::jsonb, ${c.budget}, ${c.createdAt}, ${c.deadline}, 'active',
          ${c.applicantsCount}, ${c.views}, ${c.createdAt}
        )
        ON CONFLICT (id) DO UPDATE SET
          title = EXCLUDED.title,
          type = EXCLUDED.type,
          thumbnail = EXCLUDED.thumbnail,
          details = EXCLUDED.details,
          budget = EXCLUDED.budget,
          status = 'active',
          views = EXCLUDED.views,
          applicants_count = EXCLUDED.applicants_count
      `;
    }

    // 5. Seed Dealer Demo Escrow Account & Reserves (Rp 4.8M available + Rp 8.2M reserved = Rp 13M total)
    await tx`
      INSERT INTO demo_escrow_accounts (dealer_id, available, reserved)
      VALUES (${DEALER_ID}, 4800000, 8200000)
      ON CONFLICT (dealer_id) DO UPDATE SET
        available = 4800000,
        reserved = 8200000
    `;

    for (const c of campaignSeeds) {
      await tx`
        INSERT INTO demo_campaign_reserves (campaign_id, dealer_id, amount, status, created_at)
        VALUES (${c.id}, ${DEALER_ID}, ${c.budget}, 'reserved', ${c.createdAt})
        ON CONFLICT (campaign_id) DO UPDATE SET
          amount = EXCLUDED.amount,
          status = 'reserved'
      `;
    }

    await tx`
      INSERT INTO demo_escrow_entries (id, dealer_id, campaign_id, kind, amount, available_after, reserved_after, created_at)
      VALUES
        ('demo-escrow-topup-1', ${DEALER_ID}, NULL, 'credit', 13000000, 13000000, 0, ${daysAgo(21)}),
        ('demo-escrow-res-1', ${DEALER_ID}, 'demo-camp-hrv-rs', 'reserve', 1500000, 11500000, 1500000, ${daysAgo(20)}),
        ('demo-escrow-res-2', ${DEALER_ID}, 'demo-camp-zenix-q', 'reserve', 2500000, 9000000, 4000000, ${daysAgo(16)}),
        ('demo-escrow-res-3', ${DEALER_ID}, 'demo-camp-ioniq5', 'reserve', 3000000, 6000000, 7000000, ${daysAgo(12)}),
        ('demo-escrow-res-4', ${DEALER_ID}, 'demo-camp-pajero', 'reserve', 1200000, 4800000, 8200000, ${daysAgo(7)})
      ON CONFLICT (id) DO NOTHING
    `;

    // 6. Seed 6 Creator Submissions by BangJun (4 approved, 1 pending, 1 revision)
    const submissionSeeds = [
      {
        id: "demo-sub-1",
        campaignId: "demo-camp-hrv-rs",
        platform: "TikTok",
        videoUrl: "https://www.tiktok.com/@bangjun.oto/video/7410001001",
        caption: "Honda HR-V RS Turbo DP 15% & Free Servis 4 Tahun!",
        reportedViews: 18420,
        compensation: 92100,
        status: "approved",
        feedback: "Hook mantap dan info promo jelas.",
        createdAt: daysAgo(18),
      },
      {
        id: "demo-sub-2",
        campaignId: "demo-camp-zenix-q",
        platform: "Instagram Reels",
        videoUrl: "https://www.instagram.com/reel/C9xDemoZenix02/",
        caption: "Review Kenyamanan Captain Seat Innova Zenix Hybrid",
        reportedViews: 14800,
        compensation: 118400,
        status: "approved",
        feedback: "Visual kabin rapi dan suara jernih.",
        createdAt: daysAgo(14),
      },
      {
        id: "demo-sub-3",
        campaignId: "demo-camp-ioniq5",
        platform: "YouTube Shorts",
        videoUrl: "https://youtube.com/shorts/demoIoniq5EV03",
        caption: "Cinematic Ioniq 5 — Charge 18 Menit Langsung Ngacir!",
        reportedViews: 22600,
        compensation: 226000,
        status: "approved",
        feedback: "Color grading dan B-roll sangat memukau.",
        createdAt: daysAgo(10),
      },
      {
        id: "demo-sub-4",
        campaignId: "demo-camp-hrv-rs",
        platform: "Instagram Reels",
        videoUrl: "https://www.instagram.com/reel/C9xDemoHRV04/",
        caption: "Simulasi Cicilan HR-V RS Turbo Bandung Raya",
        reportedViews: 11350,
        compensation: 56750,
        status: "approved",
        feedback: "CTA ke bio berjalan baik.",
        createdAt: daysAgo(6),
      },
      {
        id: "demo-sub-5",
        campaignId: "demo-camp-pajero",
        platform: "TikTok",
        videoUrl: "https://www.tiktok.com/@bangjun.oto/video/7410005005",
        caption: "Tukar Tambah Pajero Sport Dakar Cashback 20 Juta",
        reportedViews: 9400,
        compensation: 47000,
        status: "pending",
        feedback: null,
        createdAt: daysAgo(3),
      },
      {
        id: "demo-sub-6",
        campaignId: "demo-camp-zenix-q",
        platform: "TikTok",
        videoUrl: "https://www.tiktok.com/@bangjun.oto/video/7410006006",
        caption: "Test Drive Zenix Hybrid di Jalanan Bandung",
        reportedViews: 5200,
        compensation: 41600,
        status: "revision",
        feedback: "Mohon tambahkan teks promo bunga 0% di 3 detik pertama & arahkan ke link bio.",
        createdAt: daysAgo(1),
      },
    ];

    for (const s of submissionSeeds) {
      const autoApproveAt = new Date(s.createdAt.getTime() + 3 * 24 * 60 * 60 * 1000);
      const reviewedAt = s.status === "pending" ? null : new Date(s.createdAt.getTime() + 12 * 60 * 60 * 1000);
      await tx`
        INSERT INTO campaign_submissions (
          id, campaign_id, dealer_id, creator_id, platform, video_url,
          caption, notes, reported_views, compensation, status,
          dealer_feedback, auto_approve_at, reviewed_at, created_at
        )
        VALUES (
          ${s.id}, ${s.campaignId}, ${DEALER_ID}, ${CREATOR_ID}, ${s.platform}, ${s.videoUrl},
          ${s.caption}, 'Submisi kampanye terverifikasi', ${s.reportedViews}, ${s.compensation}, ${s.status},
          ${s.feedback}, ${autoApproveAt}, ${reviewedAt}, ${s.createdAt}
        )
        ON CONFLICT (id) DO UPDATE SET
          reported_views = EXCLUDED.reported_views,
          compensation = EXCLUDED.compensation,
          status = EXCLUDED.status,
          dealer_feedback = EXCLUDED.dealer_feedback
      `;
    }

    // 7. Seed Creator Wallet & Transactions (Synced: 493,250 total earned - 150,000 withdrawn = 343,250 available)
    await tx`
      INSERT INTO creator_wallets (creator_id, available, total_earned)
      VALUES (${CREATOR_ID}, 343250, 493250)
      ON CONFLICT (creator_id) DO UPDATE SET
        available = 343250,
        total_earned = 493250
    `;

    await tx`
      INSERT INTO creator_transactions (
        id, creator_id, submission_id, campaign_id, kind, title, subtitle,
        amount, fee, net_amount, bank_name, account_number, account_holder_name, status, created_at
      )
      VALUES
        ('demo-tx-earn-1', ${CREATOR_ID}, 'demo-sub-1', 'demo-camp-hrv-rs', 'earning', 'Reward Submisi: Promo DP Ringan Honda HR-V RS Turbo', 'TikTok · 18.420 Views', 92100, 0, 92100, NULL, NULL, NULL, 'completed', ${daysAgo(17)}),
        ('demo-tx-earn-2', ${CREATOR_ID}, 'demo-sub-2', 'demo-camp-zenix-q', 'earning', 'Reward Submisi: Test Drive & Review Innova Zenix Hybrid', 'Instagram Reels · 14.800 Views', 118400, 0, 118400, NULL, NULL, NULL, 'completed', ${daysAgo(13)}),
        ('demo-tx-earn-3', ${CREATOR_ID}, 'demo-sub-3', 'demo-camp-ioniq5', 'earning', 'Reward Submisi: Cinematic Shoot Hyundai Ioniq 5 EV', 'YouTube Shorts · 22.600 Views', 226000, 0, 226000, NULL, NULL, NULL, 'completed', ${daysAgo(9)}),
        ('demo-tx-earn-4', ${CREATOR_ID}, 'demo-sub-4', 'demo-camp-hrv-rs', 'earning', 'Reward Submisi: Promo DP Ringan Honda HR-V RS Turbo', 'Instagram Reels · 11.350 Views', 56750, 0, 56750, NULL, NULL, NULL, 'completed', ${daysAgo(5)}),
        ('demo-tx-wd-1', ${CREATOR_ID}, NULL, NULL, 'withdrawal', 'Penarikan Dana ke BCA', '7771234567 a.n. BangJun', 150000, 3000, 147000, 'BCA', '7771234567', 'BangJun', 'completed', ${daysAgo(4)})
      ON CONFLICT (id) DO NOTHING
    `;

    // 8. Seed 19 Lead Clicks attributed to BangJun across Abdul's campaigns
    const leadSeeds = [
      { id: "demo-lead-01", camp: "demo-camp-hrv-rs", status: "terjual", days: 17 },
      { id: "demo-lead-02", camp: "demo-camp-hrv-rs", status: "terjual", days: 15 },
      { id: "demo-lead-03", camp: "demo-camp-hrv-rs", status: "test_drive", days: 14 },
      { id: "demo-lead-04", camp: "demo-camp-hrv-rs", status: "test_drive", days: 11 },
      { id: "demo-lead-05", camp: "demo-camp-hrv-rs", status: "dihubungi", days: 8 },
      { id: "demo-lead-06", camp: "demo-camp-hrv-rs", status: "dihubungi", days: 5 },
      { id: "demo-lead-07", camp: "demo-camp-hrv-rs", status: "baru", days: 1 },

      { id: "demo-lead-08", camp: "demo-camp-zenix-q", status: "terjual", days: 13 },
      { id: "demo-lead-09", camp: "demo-camp-zenix-q", status: "test_drive", days: 12 },
      { id: "demo-lead-10", camp: "demo-camp-zenix-q", status: "test_drive", days: 9 },
      { id: "demo-lead-11", camp: "demo-camp-zenix-q", status: "dihubungi", days: 6 },
      { id: "demo-lead-12", camp: "demo-camp-zenix-q", status: "dihubungi", days: 3 },
      { id: "demo-lead-13", camp: "demo-camp-zenix-q", status: "baru", days: 1 },

      { id: "demo-lead-14", camp: "demo-camp-ioniq5", status: "test_drive", days: 9 },
      { id: "demo-lead-15", camp: "demo-camp-ioniq5", status: "dihubungi", days: 7 },
      { id: "demo-lead-16", camp: "demo-camp-ioniq5", status: "dihubungi", days: 4 },
      { id: "demo-lead-17", camp: "demo-camp-ioniq5", status: "baru", days: 2 },

      { id: "demo-lead-18", camp: "demo-camp-pajero", status: "dihubungi", days: 2 },
      { id: "demo-lead-19", camp: "demo-camp-pajero", status: "baru", days: 0 },
    ];

    for (const l of leadSeeds) {
      const ts = daysAgo(l.days);
      await tx`
        INSERT INTO lead_clicks (id, campaign_id, dealer_id, creator_id, status, created_at, updated_at)
        VALUES (${l.id}, ${l.camp}, ${DEALER_ID}, ${CREATOR_ID}, ${l.status}, ${ts}, ${ts})
        ON CONFLICT (id) DO UPDATE SET
          status = EXCLUDED.status
      `;
    }
  });

  console.log("Seed data demo Abdul (Dealer) & BangJun (Creator) berhasil disimpan ke PostgreSQL.");
} finally {
  await sql.end();
}
