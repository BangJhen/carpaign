import { relations } from "drizzle-orm";
import {
  pgTable,
  text,
  timestamp,
  integer,
  jsonb,
  index,
} from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

export type CampaignStatus = "active" | "draft" | "completed" | "cancelled";
export type CampaignType = "Clipping" | "UGC/Review" | "Videographer/Edit";

export const campaigns = pgTable("campaigns", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  dealerId: text("dealer_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  promotionalFocus: text("promotional_focus").default("dealer").notNull(),
  vehicles: jsonb("vehicles"), // array of vehicle IDs
  type: text("type").$type<CampaignType>().notNull(),
  thumbnail: text("thumbnail"),
  details: jsonb("details"), // generic payload for specific campaign type
  budget: integer("budget").notNull(),
  startDate: timestamp("start_date"),
  deadline: timestamp("deadline").notNull(),
  status: text("status").$type<CampaignStatus>().notNull().default("draft"),
  applicantsCount: integer("applicants_count").default(0).notNull(),
  views: text("views").default("0").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export const campaignsRelations = relations(campaigns, ({ one }) => ({
  dealer: one(user, {
    fields: [campaigns.dealerId],
    references: [user.id],
  }),
}));

export const vehicles = pgTable("vehicles", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  dealerId: text("dealer_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  year: integer("year").notNull(),
  color: text("color").notNull(),
  location: text("location").notNull(),
  status: text("status").notNull().default("available"), // available, in_use
  image: text("image"),
  campaignsCount: integer("campaigns_count").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export const vehiclesRelations = relations(vehicles, ({ one }) => ({
  dealer: one(user, {
    fields: [vehicles.dealerId],
    references: [user.id],
  }),
}));

export const dealerProfiles = pgTable("dealer_profiles", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  dealerName: text("dealer_name"),
  picName: text("pic_name"),
  phone: text("phone"),
  businessEmail: text("business_email"),
  address: text("address"),
  coverImage: text("cover_image"),
  avatarImage: text("avatar_image"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export const dealerProfilesRelations = relations(dealerProfiles, ({ one }) => ({
  user: one(user, {
    fields: [dealerProfiles.userId],
    references: [user.id],
  }),
}));

export type CreatorBioLayout = {
  layout: "list" | "bento" | "featured";
  theme: "gold" | "emerald" | "crimson" | "silver";
  headline?: string;
  showLocation?: boolean;
  showSocials?: boolean;
};

export const creatorProfiles = pgTable("creator_profiles", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  fullName: text("full_name"),
  username: text("username"),
  phone: text("phone"),
  city: text("city"),
  bio: text("bio"),
  bankName: text("bank_name"),
  accountNumber: text("account_number"),
  accountHolderName: text("account_holder_name"),
  tiktokUsername: text("tiktok_username"),
  instagramUsername: text("instagram_username"),
  youtubeUsername: text("youtube_username"),
  avatarImage: text("avatar_image"),
  coverImage: text("cover_image"),
  referralCode: text("referral_code").unique(),
  bioLayout: jsonb("bio_layout").$type<CreatorBioLayout>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export const creatorProfilesRelations = relations(creatorProfiles, ({ one }) => ({
  user: one(user, {
    fields: [creatorProfiles.userId],
    references: [user.id],
  }),
}));

// Saldo ini khusus simulasi MVP. Tidak mewakili uang yang diterima atau ditahan PJP.
export const demoEscrowAccounts = pgTable("demo_escrow_accounts", {
  dealerId: text("dealer_id").primaryKey().references(() => user.id, { onDelete: "cascade" }),
  available: integer("available").default(0).notNull(),
  reserved: integer("reserved").default(0).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const demoEscrowEntries = pgTable("demo_escrow_entries", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  dealerId: text("dealer_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  campaignId: text("campaign_id").references(() => campaigns.id, { onDelete: "set null" }),
  kind: text("kind").$type<"credit" | "reserve" | "refund">().notNull(),
  amount: integer("amount").notNull(),
  availableAfter: integer("available_after").notNull(),
  reservedAfter: integer("reserved_after").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [index("demo_escrow_entries_dealer_created_idx").on(table.dealerId, table.createdAt)]);

export const demoCampaignReserves = pgTable("demo_campaign_reserves", {
  campaignId: text("campaign_id").primaryKey().references(() => campaigns.id, { onDelete: "cascade" }),
  dealerId: text("dealer_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  amount: integer("amount").notNull(),
  status: text("status").$type<"reserved" | "refunded">().notNull().default("reserved"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Pembayaran Midtrans dicatat terpisah dari saldo simulasi.
export const campaignPayments = pgTable("campaign_payments", {
  orderId: text("order_id").primaryKey(),
  campaignId: text("campaign_id").notNull().references(() => campaigns.id, { onDelete: "restrict" }),
  dealerId: text("dealer_id").notNull().references(() => user.id, { onDelete: "restrict" }),
  amount: integer("amount").notNull(),
  status: text("status").$type<"initiating" | "pending" | "settlement" | "capture" | "deny" | "cancel" | "expire" | "refund" | "failed">().notNull().default("initiating"),
  redirectUrl: text("redirect_url"),
  paidAt: timestamp("paid_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [index("campaign_payments_campaign_created_idx").on(table.campaignId, table.createdAt)]);

// Klik keluar ke WhatsApp adalah sinyal minat, bukan bukti percakapan atau penjualan.
export const leadClicks = pgTable("lead_clicks", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  campaignId: text("campaign_id").notNull().references(() => campaigns.id, { onDelete: "cascade" }),
  dealerId: text("dealer_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  creatorId: text("creator_id").references(() => user.id, { onDelete: "set null" }),
  status: text("status").$type<"baru" | "dihubungi" | "test_drive" | "terjual">().notNull().default("baru"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [index("lead_clicks_dealer_created_idx").on(table.dealerId, table.createdAt)]);

export type SubmissionStatus = "pending" | "approved" | "revision" | "rejected";
export type SubmissionPlatform = "TikTok" | "Instagram Reels" | "YouTube Shorts";

export const campaignSubmissions = pgTable("campaign_submissions", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  campaignId: text("campaign_id").notNull().references(() => campaigns.id, { onDelete: "cascade" }),
  dealerId: text("dealer_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  creatorId: text("creator_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  platform: text("platform").$type<SubmissionPlatform>().notNull().default("TikTok"),
  videoUrl: text("video_url").notNull(),
  caption: text("caption"),
  notes: text("notes"),
  reportedViews: integer("reported_views").default(0).notNull(),
  compensation: integer("compensation").notNull(),
  status: text("status").$type<SubmissionStatus>().notNull().default("pending"),
  dealerFeedback: text("dealer_feedback"),
  autoApproveAt: timestamp("auto_approve_at").notNull(),
  reviewedAt: timestamp("reviewed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [
  index("campaign_submissions_dealer_status_idx").on(table.dealerId, table.status),
  index("campaign_submissions_creator_created_idx").on(table.creatorId, table.createdAt),
]);

export const creatorWallets = pgTable("creator_wallets", {
  creatorId: text("creator_id").primaryKey().references(() => user.id, { onDelete: "cascade" }),
  available: integer("available").default(0).notNull(),
  totalEarned: integer("total_earned").default(0).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().$onUpdate(() => new Date()).notNull(),
});

export const creatorTransactions = pgTable("creator_transactions", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  creatorId: text("creator_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  submissionId: text("submission_id").references(() => campaignSubmissions.id, { onDelete: "set null" }),
  campaignId: text("campaign_id").references(() => campaigns.id, { onDelete: "set null" }),
  kind: text("kind").$type<"earning" | "withdrawal">().notNull(),
  title: text("title").notNull(),
  subtitle: text("subtitle"),
  amount: integer("amount").notNull(),
  fee: integer("fee").default(0).notNull(),
  netAmount: integer("net_amount").notNull(),
  bankName: text("bank_name"),
  accountNumber: text("account_number"),
  accountHolderName: text("account_holder_name"),
  status: text("status").$type<"completed" | "processing">().notNull().default("completed"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("creator_transactions_creator_created_idx").on(table.creatorId, table.createdAt),
]);

