import { pgTable, text, serial, integer, boolean, timestamp, json, varchar, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// RSVP schema
export const rsvps = pgTable("rsvps", {
  id: serial("id").primaryKey(),
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }).notNull(),
  email: text("email"),
  phone: text("phone"),
  guests: integer("guests").notNull().default(1),
  guestNames: json("guest_names").$type<string[]>().default([]),
  attending: json("attending").notNull().$type<string[]>(),
  dietary: text("dietary"),
  message: text("message"),
  guestId: integer("guest_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertRsvpSchema = createInsertSchema(rsvps).omit({
  id: true,
  guestId: true,
  createdAt: true,
}).refine((data) => {
  // If guests > 0, attending must have at least 1 item
  const guestCount = data.guests ?? 1;
  if (guestCount > 0 && (!data.attending || data.attending.length === 0)) {
    return false;
  }
  return true;
}, {
  message: "Seleziona almeno un evento a cui parteciperai se il numero di ospiti è maggiore di 0",
  path: ["attending"]
});

export type InsertRsvp = z.infer<typeof insertRsvpSchema>;
export type Rsvp = typeof rsvps.$inferSelect;

// Admin user schema
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: varchar("username", { length: 100 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  passwordHash: true,
  createdAt: true,
}).extend({
  password: z.string().min(8)
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Site configuration schema
export const siteConfig = pgTable("site_config", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 100 }).notNull().unique(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertSiteConfigSchema = createInsertSchema(siteConfig).omit({
  id: true,
  updatedAt: true,
});

export type InsertSiteConfig = z.infer<typeof insertSiteConfigSchema>;
export type SiteConfig = typeof siteConfig.$inferSelect;

// Wedding details schema
export const weddingDetails = pgTable("wedding_details", {
  id: serial("id").primaryKey(),
  brideName: varchar("bride_name", { length: 100 }).notNull(),
  groomName: varchar("groom_name", { length: 100 }).notNull(),
  weddingDate: date("wedding_date").notNull(),
  coupleInitials: varchar("couple_initials", { length: 10 }),
  siteTitle: varchar("site_title", { length: 100 }),
  welcomeMessage: text("welcome_message"),
  footerMessage: text("footer_message"),
  backgroundMusicUrl: text("background_music_url"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertWeddingDetailsSchema = createInsertSchema(weddingDetails).omit({
  id: true,
  updatedAt: true,
});

export const updateWeddingDetailsSchema = createInsertSchema(weddingDetails).omit({
  id: true,
  updatedAt: true,
}).partial();

export type InsertWeddingDetails = z.infer<typeof insertWeddingDetailsSchema>;
export type UpdateWeddingDetails = z.infer<typeof updateWeddingDetailsSchema>;
export type WeddingDetails = typeof weddingDetails.$inferSelect;

// Guest list schema
export const guestList = pgTable("guest_list", {
  id: serial("id").primaryKey(),
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }).notNull(),
  email: varchar("email", { length: 255 }),
  phone: varchar("phone", { length: 50 }),
  category: varchar("category", { length: 50 }),
  notes: text("notes"),
  isConfirmed: boolean("is_confirmed").default(false),
  willAttend: boolean("will_attend"),
  selfAdded: boolean("self_added").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertGuestListSchema = createInsertSchema(guestList).omit({
  id: true,
  isConfirmed: true,
  willAttend: true,
  selfAdded: true,
  createdAt: true,
});

export type InsertGuestList = z.infer<typeof insertGuestListSchema>;
export type GuestList = typeof guestList.$inferSelect;

// Event schema
export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  date: date("event_date").notNull(),
  startTime: varchar("start_time", { length: 50 }).notNull(),
  endTime: varchar("end_time", { length: 50 }),
  location: varchar("location", { length: 255 }),
  isMainEvent: boolean("is_main_event").default(false),
  excludeFromList: boolean("exclude_from_list").default(false),
  isSurprise: boolean("is_surprise").default(false),
  revealDate: date("reveal_date"),
  mainIcon: varchar("main_icon", { length: 50 }),
  photoUrl: varchar("photo_url", { length: 1000 }),
  mapLink: varchar("map_link", { length: 500 }),
  order: integer("order").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertEventSchema = createInsertSchema(events).omit({
  id: true,
  createdAt: true,
});

export type InsertEvent = z.infer<typeof insertEventSchema>;
export type Event = typeof events.$inferSelect;

// Event icon enum
export const eventIconOptions = ['ceremony', 'reception', 'party'] as const;
export type EventIcon = typeof eventIconOptions[number];

// Gallery schema
export const gallery = pgTable("gallery", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 255 }),
  description: text("description"),
  imageUrl: varchar("image_url", { length: 1000 }).notNull(),
  order: integer("order").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertGallerySchema = createInsertSchema(gallery).omit({
  id: true,
  createdAt: true,
});

export type InsertGallery = z.infer<typeof insertGallerySchema>;
export type Gallery = typeof gallery.$inferSelect;

// Story sections schema
export const storySections = pgTable("story_sections", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 50 }).notNull().unique(),
  title: varchar("title", { length: 255 }).notNull(),
  content: text("content").notNull(),
  imageUrl: varchar("image_url", { length: 1000 }),
  imageAlt: varchar("image_alt", { length: 255 }),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertStorySectionSchema = createInsertSchema(storySections).omit({
  id: true,
  updatedAt: true,
}).extend({
  slug: z.enum(['meet', 'proposal'])
});

export const updateStorySectionSchema = createInsertSchema(storySections).omit({
  id: true,
  slug: true,
  updatedAt: true,
}).partial();

export type InsertStorySection = z.infer<typeof insertStorySectionSchema>;
export type UpdateStorySection = z.infer<typeof updateStorySectionSchema>;
export type StorySection = typeof storySections.$inferSelect;

// Travel info schema
export const travelInfo = pgTable("travel_info", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 50 }).notNull().unique().default('default'),
  venueName: varchar("venue_name", { length: 255 }).notNull(),
  venueAddress: text("venue_address").notNull(),
  mapsUrl: varchar("maps_url", { length: 1000 }),
  latitude: varchar("latitude", { length: 50 }),
  longitude: varchar("longitude", { length: 50 }),
  directionsText: text("directions_text"),
  enableChurch: boolean("enable_church").default(false),
  churchName: varchar("church_name", { length: 255 }),
  churchAddress: text("church_address"),
  churchMapsUrl: varchar("church_maps_url", { length: 1000 }),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertTravelInfoSchema = createInsertSchema(travelInfo).omit({
  id: true,
  updatedAt: true,
});

export const updateTravelInfoSchema = createInsertSchema(travelInfo).omit({
  id: true,
  slug: true,
  updatedAt: true,
}).partial();

export type InsertTravelInfo = z.infer<typeof insertTravelInfoSchema>;
export type UpdateTravelInfo = z.infer<typeof updateTravelInfoSchema>;
export type TravelInfo = typeof travelInfo.$inferSelect;

// Travel accommodations schema
export const travelAccommodations = pgTable("travel_accommodations", {
  id: serial("id").primaryKey(),
  travelInfoId: integer("travel_info_id").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  distanceFromVenue: varchar("distance_from_venue", { length: 100 }),
  rating: integer("rating"),
  rateText: varchar("rate_text", { length: 255 }),
  bookingUrl: varchar("booking_url", { length: 1000 }),
  order: integer("order").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertTravelAccommodationSchema = createInsertSchema(travelAccommodations).omit({
  id: true,
  createdAt: true,
}).extend({
  rating: z.number().int().min(1).max(5).optional(),
});

export type InsertTravelAccommodation = z.infer<typeof insertTravelAccommodationSchema>;
export type TravelAccommodation = typeof travelAccommodations.$inferSelect;

// Gift registry settings schema
export const giftRegistrySettings = pgTable("gift_registry_settings", {
  id: serial("id").primaryKey(),
  giftListDescription: text("gift_list_description"),
  honeymoonDescription: text("honeymoon_description"),
  enableGiftList: boolean("enable_gift_list").default(true),
  enableHoneymoon: boolean("enable_honeymoon").default(true),
  giftListUrl: varchar("gift_list_url", { length: 1000 }),
  honeymoonUrl: varchar("honeymoon_url", { length: 1000 }),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertGiftRegistrySettingsSchema = createInsertSchema(giftRegistrySettings).omit({
  id: true,
  updatedAt: true,
});

export const updateGiftRegistrySettingsSchema = createInsertSchema(giftRegistrySettings).omit({
  id: true,
  updatedAt: true,
}).partial();

export type InsertGiftRegistrySettings = z.infer<typeof insertGiftRegistrySettingsSchema>;
export type UpdateGiftRegistrySettings = z.infer<typeof updateGiftRegistrySettingsSchema>;
export type GiftRegistrySettings = typeof giftRegistrySettings.$inferSelect;

// Bank details schema
export const bankDetails = pgTable("bank_details", {
  id: serial("id").primaryKey(),
  enabled: boolean("enabled").default(false),
  bankName: varchar("bank_name", { length: 255 }),
  accountName: varchar("account_name", { length: 255 }),
  iban: varchar("iban", { length: 100 }),
  bic: varchar("bic", { length: 50 }),
  notes: text("notes"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertBankDetailsSchema = createInsertSchema(bankDetails).omit({
  id: true,
  updatedAt: true,
});

export const updateBankDetailsSchema = createInsertSchema(bankDetails).omit({
  id: true,
  updatedAt: true,
}).partial();

export type InsertBankDetails = z.infer<typeof insertBankDetailsSchema>;
export type UpdateBankDetails = z.infer<typeof updateBankDetailsSchema>;
export type BankDetails = typeof bankDetails.$inferSelect;

// Contact info schema
export const contactInfo = pgTable("contact_info", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).notNull(),
  phonePrimaryLabel: varchar("phone_primary_label", { length: 100 }),
  phonePrimaryNumber: varchar("phone_primary_number", { length: 50 }),
  phoneSecondaryLabel: varchar("phone_secondary_label", { length: 100 }),
  phoneSecondaryNumber: varchar("phone_secondary_number", { length: 50 }),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertContactInfoSchema = createInsertSchema(contactInfo).omit({
  id: true,
  updatedAt: true,
});

export const updateContactInfoSchema = createInsertSchema(contactInfo).omit({
  id: true,
  updatedAt: true,
}).partial();

export type InsertContactInfo = z.infer<typeof insertContactInfoSchema>;
export type UpdateContactInfo = z.infer<typeof updateContactInfoSchema>;
export type ContactInfo = typeof contactInfo.$inferSelect;
