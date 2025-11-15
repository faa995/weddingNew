import {
  type Rsvp, type InsertRsvp,
  type User, type InsertUser,
  type SiteConfig, type InsertSiteConfig,
  type WeddingDetails, type InsertWeddingDetails, type UpdateWeddingDetails,
  type GuestList, type InsertGuestList,
  type Event, type InsertEvent,
  type Gallery, type InsertGallery,
  type StorySection, type InsertStorySection, type UpdateStorySection,
  type TravelInfo, type InsertTravelInfo, type UpdateTravelInfo,
  type TravelAccommodation, type InsertTravelAccommodation,
  type GiftRegistrySettings, type InsertGiftRegistrySettings, type UpdateGiftRegistrySettings,
  type BankDetails, type InsertBankDetails, type UpdateBankDetails,
  type ContactInfo, type InsertContactInfo, type UpdateContactInfo,
  rsvps,
  users,
  siteConfig,
  weddingDetails,
  guestList,
  events,
  gallery,
  storySections,
  travelInfo,
  travelAccommodations,
  giftRegistrySettings,
  bankDetails,
  contactInfo
} from "@shared/schema";
import bcrypt from "bcrypt";
import { db } from "./db";
import { eq, and, sql } from "drizzle-orm";

export interface IStorage {
  // RSVP methods
  getAllRsvps(): Promise<Rsvp[]>;
  getRsvp(id: number): Promise<Rsvp | undefined>;
  getRsvpByEmail(email: string): Promise<Rsvp | undefined>;
  createRsvp(rsvp: InsertRsvp, guestId?: number): Promise<Rsvp>;
  
  // User methods
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Site config methods
  getAllConfig(): Promise<SiteConfig[]>;
  getConfigByKey(key: string): Promise<SiteConfig | undefined>;
  setConfig(key: string, value: string): Promise<SiteConfig>;
  
  // Guest list methods
  getAllGuests(): Promise<GuestList[]>;
  getGuest(id: number): Promise<GuestList | undefined>;
  getGuestByName(firstName: string, lastName: string): Promise<GuestList | undefined>;
  createGuest(guest: InsertGuestList, selfAdded?: boolean): Promise<GuestList>;
  updateGuest(id: number, guest: Partial<InsertGuestList>): Promise<GuestList | undefined>;
  deleteGuest(id: number): Promise<boolean>;
  markGuestConfirmed(id: number, confirmed: boolean, willAttend?: boolean | null): Promise<GuestList | undefined>;
  
  // Event methods
  getAllEvents(): Promise<Event[]>;
  getEvent(id: number): Promise<Event | undefined>;
  createEvent(event: InsertEvent): Promise<Event>;
  updateEvent(id: number, event: Partial<InsertEvent>): Promise<Event | undefined>;
  deleteEvent(id: number): Promise<boolean>;
  
  // Gallery methods
  getAllGalleryItems(): Promise<Gallery[]>;
  getGalleryItem(id: number): Promise<Gallery | undefined>;
  createGalleryItem(item: InsertGallery): Promise<Gallery>;
  updateGalleryItem(id: number, item: Partial<InsertGallery>): Promise<Gallery | undefined>;
  deleteGalleryItem(id: number): Promise<boolean>;
  
  // Story sections methods
  getAllStorySections(): Promise<StorySection[]>;
  getStorySectionBySlug(slug: string): Promise<StorySection | undefined>;
  updateStorySection(slug: string, section: UpdateStorySection): Promise<StorySection | undefined>;
  createStorySection(section: InsertStorySection): Promise<StorySection>;
  
  // Travel info methods
  getTravelInfo(): Promise<TravelInfo | undefined>;
  getTravelInfoWithAccommodations(): Promise<{ info: TravelInfo; accommodations: TravelAccommodation[] } | undefined>;
  updateTravelInfo(data: UpdateTravelInfo): Promise<TravelInfo | undefined>;
  
  // Travel accommodations methods
  getAccommodationsByTravelInfo(travelInfoId: number): Promise<TravelAccommodation[]>;
  createAccommodation(accommodation: InsertTravelAccommodation): Promise<TravelAccommodation>;
  updateAccommodation(id: number, data: Partial<InsertTravelAccommodation>): Promise<TravelAccommodation | undefined>;
  deleteAccommodation(id: number): Promise<boolean>;
  
  // Gift registry methods
  getGiftRegistrySettings(): Promise<GiftRegistrySettings | undefined>;
  updateGiftRegistrySettings(data: UpdateGiftRegistrySettings): Promise<GiftRegistrySettings | undefined>;
  
  // Bank details methods
  getBankDetails(): Promise<BankDetails | undefined>;
  updateBankDetails(data: UpdateBankDetails): Promise<BankDetails | undefined>;
  
  // Contact info methods
  getContactInfo(): Promise<ContactInfo | undefined>;
  updateContactInfo(data: UpdateContactInfo): Promise<ContactInfo | undefined>;
  
  // Wedding details methods
  getWeddingDetails(): Promise<WeddingDetails | undefined>;
  updateWeddingDetails(data: UpdateWeddingDetails): Promise<WeddingDetails | undefined>;
  
  // Enhanced event methods
  getMainEvents(): Promise<Event[]>;
  countMainEvents(): Promise<number>;
}

export class MemStorage implements IStorage {
  private rsvps: Map<number, Rsvp>;
  private users: Map<number, User>;
  private config: Map<string, SiteConfig>;
  private weddingDetailsData: WeddingDetails | null;
  private guests: Map<number, GuestList>;
  private events: Map<number, Event>;
  private gallery: Map<number, Gallery>;
  private storySections: Map<string, StorySection>;
  private travelInfoMap: Map<string, TravelInfo>;
  private accommodations: Map<number, TravelAccommodation>;
  private giftRegistry: GiftRegistrySettings | null;
  private bankDetailsData: BankDetails | null;
  private contactInfoData: ContactInfo | null;
  
  private rsvpId: number;
  private userId: number;
  private configId: number;
  private guestId: number;
  private eventId: number;
  private galleryId: number;
  private storySectionId: number;
  private travelInfoId: number;
  private accommodationId: number;

  constructor() {
    this.rsvps = new Map();
    this.users = new Map();
    this.config = new Map();
    this.guests = new Map();
    this.events = new Map();
    this.gallery = new Map();
    this.storySections = new Map();
    this.travelInfoMap = new Map();
    this.accommodations = new Map();
    this.giftRegistry = null;
    this.bankDetailsData = null;
    this.contactInfoData = null;
    this.weddingDetailsData = null;
    
    this.rsvpId = 1;
    this.userId = 1;
    this.configId = 1;
    this.guestId = 1;
    this.eventId = 1;
    this.galleryId = 1;
    this.storySectionId = 1;
    this.travelInfoId = 1;
    this.accommodationId = 1;
    
    // Initialize with default admin user
    this.createDefaultAdmin();
    
    // Initialize with default site configuration
    this.initDefaultConfig();
    
    // Initialize with default story sections
    this.initDefaultStorySections();
    
    // Initialize new tables
    this.initDefaultTravelInfo();
    this.initDefaultGiftRegistry();
    this.initDefaultBankDetails();
    this.initDefaultContactInfo();
    this.initDefaultWeddingDetails();
  }
  
  private async createDefaultAdmin() {
    const adminUsername = "admin";
    const adminPassword = "admin"; // Default password (should be changed)
    
    // Check if admin user already exists
    const existingAdmin = await this.getUserByUsername(adminUsername);
    if (!existingAdmin) {
      const saltRounds = 10;
      const passwordHash = await bcrypt.hash(adminPassword, saltRounds);
      
      const id = this.userId++;
      const now = new Date();
      
      const user: User = {
        id,
        username: adminUsername,
        passwordHash,
        createdAt: now
      };
      
      this.users.set(id, user);
    }
  }
  
  private initDefaultConfig() {
    const defaultConfig = [
      { key: "coupleNames", value: "Fabio & Denise" },
      { key: "weddingDate", value: "2025-12-21T16:00:00" },
      { key: "venueName", value: "Tenuta Donna Fausta" },
      { key: "venueAddress", value: "Via Castello, 81051 Roccaromana CE" },
      { key: "logoText", value: "F&D" },
      { key: "coupleInitials", value: "F & D" },
      { key: "primaryColor", value: "#c9a57c" },
      { key: "secondaryColor", value: "#85714D" },
      { key: "contactEmail", value: "fabiorosella95@gmail.com" },
      { key: "rsvpEmail", value: "fabiorosella95@gmail.com" },
      { key: "rsvpDeadlineDate", value: "2025-11-15" },
      { key: "smtpHost", value: "smtp.gmail.com" },
      { key: "smtpPort", value: "587" },
      { key: "smtpUser", value: "" },
      { key: "smtpPassword", value: "" }
    ];
    
    defaultConfig.forEach(cfg => {
      if (!this.config.has(cfg.key)) {
        const id = this.configId++;
        const now = new Date();
        
        const configItem: SiteConfig = {
          id,
          key: cfg.key,
          value: cfg.value,
          updatedAt: now
        };
        
        this.config.set(cfg.key, configItem);
      }
    });
  }
  
  private initDefaultStorySections() {
    const defaultSections = [
      {
        slug: "meet",
        title: "Come Ci Siamo Conosciuti",
        content: "Il nostro primo incontro è avvenuto in una caffetteria nel centro di Napoli. Fabio era seduto al tavolo accanto leggendo il suo libro preferito, lo stesso che Denise aveva appena terminato. Una conversazione su quel libro è stato l'inizio di tutto.\n\nDa quel giorno di settembre 2020, ogni momento insieme è stato speciale, e non vediamo l'ora di iniziare il nostro viaggio come marito e moglie.",
        imageUrl: "https://images.unsplash.com/photo-1529333166437-7750a6dd5a70?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
        imageAlt: "Primo incontro"
      },
      {
        slug: "proposal",
        title: "La Proposta",
        content: "Dopo tre anni insieme, durante una vacanza sulla costa amalfitana, Fabio ha organizzato una cena a lume di candela con vista sul mare. Mentre il sole tramontava, si è inginocchiato e ha chiesto a Denise di sposarlo.\n\nCon le lacrime agli occhi e il cuore pieno di gioia, Denise ha detto sì, dando inizio ai preparativi per il nostro giorno speciale.",
        imageUrl: "https://images.unsplash.com/photo-1518156677180-95a2893f3e9f?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
        imageAlt: "La proposta"
      }
    ];
    
    defaultSections.forEach(section => {
      if (!this.storySections.has(section.slug)) {
        const id = this.storySectionId++;
        const now = new Date();
        
        const storySection: StorySection = {
          id,
          slug: section.slug,
          title: section.title,
          content: section.content,
          imageUrl: section.imageUrl,
          imageAlt: section.imageAlt,
          updatedAt: now
        };
        
        this.storySections.set(section.slug, storySection);
      }
    });
  }
  
  private initDefaultTravelInfo() {
    if (!this.travelInfoMap.has('default')) {
      const id = this.travelInfoId++;
      const now = new Date();
      
      const travelInfoData: TravelInfo = {
        id,
        slug: 'default',
        venueName: 'Tenuta Donna Fausta',
        venueAddress: 'Via Castello, 81051 Roccaromana CE',
        mapsUrl: null,
        latitude: null,
        longitude: null,
        directionsText: null,
        enableChurch: false,
        churchName: null,
        churchAddress: null,
        churchMapsUrl: null,
        updatedAt: now
      };
      
      this.travelInfoMap.set('default', travelInfoData);
    }
  }
  
  private initDefaultGiftRegistry() {
    if (!this.giftRegistry) {
      const now = new Date();
      
      this.giftRegistry = {
        id: 1,
        giftListDescription: 'Visita la nostra lista nozze online per scegliere tra vari oggetti per la nostra nuova casa.',
        honeymoonDescription: 'Contribuisci al nostro viaggio di nozze, regalandoci un\'esperienza indimenticabile.',
        enableGiftList: true,
        enableHoneymoon: true,
        giftListUrl: null,
        honeymoonUrl: null,
        updatedAt: now
      };
    }
  }
  
  private initDefaultBankDetails() {
    if (!this.bankDetailsData) {
      const now = new Date();
      
      this.bankDetailsData = {
        id: 1,
        enabled: false,
        bankName: null,
        accountName: null,
        iban: null,
        bic: null,
        notes: null,
        updatedAt: now
      };
    }
  }
  
  private initDefaultContactInfo() {
    if (!this.contactInfoData) {
      const now = new Date();
      
      this.contactInfoData = {
        id: 1,
        email: 'fabioedenise@example.com',
        phonePrimaryLabel: null,
        phonePrimaryNumber: null,
        phoneSecondaryLabel: null,
        phoneSecondaryNumber: null,
        updatedAt: now
      };
    }
  }
  
  private initDefaultWeddingDetails() {
    if (!this.weddingDetailsData) {
      const now = new Date();
      
      this.weddingDetailsData = {
        id: 1,
        brideName: 'Denise',
        groomName: 'Fabio',
        weddingDate: '2025-12-21',
        heroText: 'CI SPOSIAMO',
        heroSubtitle: null,
        updatedAt: now
      };
    }
  }

  // RSVP Methods
  async getAllRsvps(): Promise<Rsvp[]> {
    return Array.from(this.rsvps.values());
  }

  async getRsvp(id: number): Promise<Rsvp | undefined> {
    return this.rsvps.get(id);
  }

  async getRsvpByEmail(email: string): Promise<Rsvp | undefined> {
    return Array.from(this.rsvps.values()).find(
      (rsvp) => rsvp.email === email,
    );
  }

  async createRsvp(insertRsvp: InsertRsvp, guestId?: number): Promise<Rsvp> {
    const id = this.rsvpId++;
    const now = new Date();
    const rsvp: Rsvp = { 
      firstName: insertRsvp.firstName,
      lastName: insertRsvp.lastName,
      email: insertRsvp.email || null,
      phone: insertRsvp.phone || null,
      guests: insertRsvp.guests ?? 1,
      guestNames: insertRsvp.guestNames ? [...insertRsvp.guestNames] : [],
      attending: Array.isArray(insertRsvp.attending) ? [...insertRsvp.attending] : [],
      dietary: insertRsvp.dietary || null,
      message: insertRsvp.message || null,
      guestId: guestId || null,
      id, 
      createdAt: now
    };
    this.rsvps.set(id, rsvp);
    return rsvp;
  }
  
  // User Methods
  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username
    );
  }
  
  async createUser(insertUser: InsertUser): Promise<User> {
    const { username, password } = insertUser;
    
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);
    
    const id = this.userId++;
    const now = new Date();
    
    const user: User = {
      id,
      username,
      passwordHash,
      createdAt: now
    };
    
    this.users.set(id, user);
    return user;
  }
  
  // Config Methods
  async getAllConfig(): Promise<SiteConfig[]> {
    return Array.from(this.config.values());
  }
  
  async getConfigByKey(key: string): Promise<SiteConfig | undefined> {
    return this.config.get(key);
  }
  
  async setConfig(key: string, value: string): Promise<SiteConfig> {
    const now = new Date();
    
    // Update if exists
    if (this.config.has(key)) {
      const existingConfig = this.config.get(key)!;
      const updatedConfig: SiteConfig = {
        ...existingConfig,
        value,
        updatedAt: now
      };
      
      this.config.set(key, updatedConfig);
      return updatedConfig;
    }
    
    // Create new if doesn't exist
    const id = this.configId++;
    const newConfig: SiteConfig = {
      id,
      key,
      value,
      updatedAt: now
    };
    
    this.config.set(key, newConfig);
    return newConfig;
  }
  
  // Guest Methods
  async getAllGuests(): Promise<GuestList[]> {
    return Array.from(this.guests.values());
  }
  
  async getGuest(id: number): Promise<GuestList | undefined> {
    return this.guests.get(id);
  }
  
  async getGuestByName(firstName: string, lastName: string): Promise<GuestList | undefined> {
    const guests = Array.from(this.guests.values());
    return guests.find(g => 
      g.firstName.toLowerCase() === firstName.toLowerCase() && 
      g.lastName.toLowerCase() === lastName.toLowerCase()
    );
  }
  
  async createGuest(insertGuest: InsertGuestList, selfAdded: boolean = false): Promise<GuestList> {
    const id = this.guestId++;
    const now = new Date();
    
    const guest: GuestList = {
      ...insertGuest,
      id,
      email: insertGuest.email || null,
      phone: insertGuest.phone || null,
      category: insertGuest.category || null,
      notes: insertGuest.notes || null,
      isConfirmed: false,
      willAttend: null,
      selfAdded,
      createdAt: now
    };
    
    this.guests.set(id, guest);
    return guest;
  }
  
  async updateGuest(id: number, updateData: Partial<InsertGuestList>): Promise<GuestList | undefined> {
    const existing = this.guests.get(id);
    if (!existing) return undefined;
    
    const updated: GuestList = {
      ...existing,
      ...updateData
    };
    
    this.guests.set(id, updated);
    return updated;
  }
  
  async deleteGuest(id: number): Promise<boolean> {
    return this.guests.delete(id);
  }
  
  async markGuestConfirmed(id: number, confirmed: boolean, willAttend?: boolean | null): Promise<GuestList | undefined> {
    const existing = this.guests.get(id);
    if (!existing) return undefined;
    
    const updated: GuestList = {
      ...existing,
      isConfirmed: confirmed,
      willAttend: willAttend !== undefined ? willAttend : existing.willAttend
    };
    
    this.guests.set(id, updated);
    return updated;
  }
  
  // Event Methods
  async getAllEvents(): Promise<Event[]> {
    return Array.from(this.events.values())
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  }
  
  async getEvent(id: number): Promise<Event | undefined> {
    return this.events.get(id);
  }
  
  async createEvent(insertEvent: InsertEvent): Promise<Event> {
    const id = this.eventId++;
    const now = new Date();
    
    const event: Event = {
      ...insertEvent,
      id,
      description: insertEvent.description || null,
      endTime: insertEvent.endTime || null,
      location: insertEvent.location || null,
      isMainEvent: insertEvent.isMainEvent ?? false,
      excludeFromList: insertEvent.excludeFromList ?? false,
      isSurprise: insertEvent.isSurprise ?? false,
      revealDate: insertEvent.revealDate ?? null,
      order: insertEvent.order || 0,
      createdAt: now
    };
    
    this.events.set(id, event);
    return event;
  }
  
  async updateEvent(id: number, updateData: Partial<InsertEvent>): Promise<Event | undefined> {
    const existing = this.events.get(id);
    if (!existing) return undefined;
    
    const updated: Event = {
      ...existing,
      ...updateData
    };
    
    this.events.set(id, updated);
    return updated;
  }
  
  async deleteEvent(id: number): Promise<boolean> {
    return this.events.delete(id);
  }
  
  // Gallery Methods
  async getAllGalleryItems(): Promise<Gallery[]> {
    return Array.from(this.gallery.values())
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  }
  
  async getGalleryItem(id: number): Promise<Gallery | undefined> {
    return this.gallery.get(id);
  }
  
  async createGalleryItem(insertItem: InsertGallery): Promise<Gallery> {
    const id = this.galleryId++;
    const now = new Date();
    
    const item: Gallery = {
      ...insertItem,
      id,
      title: insertItem.title || null,
      description: insertItem.description || null,
      order: insertItem.order || 0,
      createdAt: now
    };
    
    this.gallery.set(id, item);
    return item;
  }
  
  async updateGalleryItem(id: number, updateData: Partial<InsertGallery>): Promise<Gallery | undefined> {
    const existing = this.gallery.get(id);
    if (!existing) return undefined;
    
    const updated: Gallery = {
      ...existing,
      ...updateData
    };
    
    this.gallery.set(id, updated);
    return updated;
  }
  
  async deleteGalleryItem(id: number): Promise<boolean> {
    return this.gallery.delete(id);
  }
  
  // Story Sections Methods
  async getAllStorySections(): Promise<StorySection[]> {
    return Array.from(this.storySections.values());
  }
  
  async getStorySectionBySlug(slug: string): Promise<StorySection | undefined> {
    return this.storySections.get(slug);
  }
  
  async updateStorySection(slug: string, updateData: UpdateStorySection): Promise<StorySection | undefined> {
    const existing = this.storySections.get(slug);
    if (!existing) return undefined;
    
    const now = new Date();
    const updated: StorySection = {
      ...existing,
      ...updateData,
      updatedAt: now
    };
    
    this.storySections.set(slug, updated);
    return updated;
  }
  
  async createStorySection(insertSection: InsertStorySection): Promise<StorySection> {
    const id = this.storySectionId++;
    const now = new Date();
    
    const section: StorySection = {
      ...insertSection,
      id,
      imageUrl: insertSection.imageUrl || null,
      imageAlt: insertSection.imageAlt || null,
      updatedAt: now
    };
    
    this.storySections.set(insertSection.slug, section);
    return section;
  }
  
  // Travel Info Methods
  async getTravelInfo(): Promise<TravelInfo | undefined> {
    return this.travelInfoMap.get('default');
  }
  
  async getTravelInfoWithAccommodations(): Promise<{ info: TravelInfo; accommodations: TravelAccommodation[] } | undefined> {
    const info = this.travelInfoMap.get('default');
    if (!info) return undefined;
    
    const accommodations = Array.from(this.accommodations.values())
      .filter(acc => acc.travelInfoId === info.id)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    
    return { info, accommodations };
  }
  
  async updateTravelInfo(updateData: UpdateTravelInfo): Promise<TravelInfo | undefined> {
    const existing = this.travelInfoMap.get('default');
    if (!existing) return undefined;
    
    const now = new Date();
    const updated: TravelInfo = {
      ...existing,
      ...updateData,
      updatedAt: now
    };
    
    this.travelInfoMap.set('default', updated);
    return updated;
  }
  
  // Travel Accommodations Methods
  async getAccommodationsByTravelInfo(travelInfoId: number): Promise<TravelAccommodation[]> {
    return Array.from(this.accommodations.values())
      .filter(acc => acc.travelInfoId === travelInfoId)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  }
  
  async createAccommodation(insertAccommodation: InsertTravelAccommodation): Promise<TravelAccommodation> {
    const id = this.accommodationId++;
    const now = new Date();
    
    const accommodation: TravelAccommodation = {
      ...insertAccommodation,
      id,
      description: insertAccommodation.description ?? null,
      distanceFromVenue: insertAccommodation.distanceFromVenue ?? null,
      rating: insertAccommodation.rating ?? null,
      rateText: insertAccommodation.rateText || null,
      bookingUrl: insertAccommodation.bookingUrl || null,
      order: insertAccommodation.order || 0,
      createdAt: now
    };
    
    this.accommodations.set(id, accommodation);
    return accommodation;
  }
  
  async updateAccommodation(id: number, updateData: Partial<InsertTravelAccommodation>): Promise<TravelAccommodation | undefined> {
    const existing = this.accommodations.get(id);
    if (!existing) return undefined;
    
    const updated: TravelAccommodation = {
      ...existing,
      ...updateData
    };
    
    this.accommodations.set(id, updated);
    return updated;
  }
  
  async deleteAccommodation(id: number): Promise<boolean> {
    return this.accommodations.delete(id);
  }
  
  // Gift Registry Methods
  async getGiftRegistrySettings(): Promise<GiftRegistrySettings | undefined> {
    return this.giftRegistry || undefined;
  }
  
  async updateGiftRegistrySettings(updateData: UpdateGiftRegistrySettings): Promise<GiftRegistrySettings | undefined> {
    if (!this.giftRegistry) return undefined;
    
    const now = new Date();
    this.giftRegistry = {
      ...this.giftRegistry,
      ...updateData,
      updatedAt: now
    };
    
    return this.giftRegistry;
  }
  
  // Bank Details Methods
  async getBankDetails(): Promise<BankDetails | undefined> {
    return this.bankDetailsData || undefined;
  }
  
  async updateBankDetails(updateData: UpdateBankDetails): Promise<BankDetails | undefined> {
    if (!this.bankDetailsData) return undefined;
    
    const now = new Date();
    this.bankDetailsData = {
      ...this.bankDetailsData,
      ...updateData,
      updatedAt: now
    };
    
    return this.bankDetailsData;
  }
  
  // Contact Info Methods
  async getContactInfo(): Promise<ContactInfo | undefined> {
    return this.contactInfoData || undefined;
  }
  
  async updateContactInfo(updateData: UpdateContactInfo): Promise<ContactInfo | undefined> {
    if (!this.contactInfoData) return undefined;
    
    const now = new Date();
    this.contactInfoData = {
      ...this.contactInfoData,
      ...updateData,
      updatedAt: now
    };
    
    return this.contactInfoData;
  }
  
  // Wedding Details Methods
  async getWeddingDetails(): Promise<WeddingDetails | undefined> {
    return this.weddingDetailsData || undefined;
  }
  
  async updateWeddingDetails(updateData: UpdateWeddingDetails): Promise<WeddingDetails | undefined> {
    if (!this.weddingDetailsData) return undefined;
    
    const now = new Date();
    this.weddingDetailsData = {
      ...this.weddingDetailsData,
      ...updateData,
      updatedAt: now
    };
    
    return this.weddingDetailsData;
  }
  
  // Enhanced Event Methods
  async getMainEvents(): Promise<Event[]> {
    return Array.from(this.events.values())
      .filter(event => event.isMainEvent)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  }
  
  async countMainEvents(): Promise<number> {
    return Array.from(this.events.values()).filter(event => event.isMainEvent).length;
  }
}

export class DbStorage implements IStorage {
  private initialized: boolean = false;
  
  async init() {
    if (this.initialized) return;
    
    // Initialize default admin user and config
    await this.createDefaultAdmin();
    await this.initDefaultConfig();
    await this.initDefaultStorySections();
    await this.initDefaultTravelInfo();
    await this.initDefaultGiftRegistry();
    await this.initDefaultBankDetails();
    await this.initDefaultContactInfo();
    await this.initDefaultWeddingDetails();
    
    this.initialized = true;
  }
  
  private async createDefaultAdmin() {
    const adminUsername = "admin";
    const adminPassword = "admin";
    
    try {
      const existingAdmin = await this.getUserByUsername(adminUsername);
      if (!existingAdmin) {
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(adminPassword, saltRounds);
        
        await db.insert(users).values({
          username: adminUsername,
          passwordHash
        });
      }
    } catch (error) {
      console.error("Error creating default admin:", error);
    }
  }
  
  private async initDefaultConfig() {
    const defaultConfig = [
      { key: "coupleNames", value: "Fabio & Denise" },
      { key: "weddingDate", value: "2025-12-21T16:00:00" },
      { key: "venueName", value: "Tenuta Donna Fausta" },
      { key: "venueAddress", value: "Via Castello, 81051 Roccaromana CE" },
      { key: "logoText", value: "F&D" },
      { key: "coupleInitials", value: "F & D" },
      { key: "primaryColor", value: "#c9a57c" },
      { key: "secondaryColor", value: "#85714D" },
      { key: "contactEmail", value: "fabiorosella95@gmail.com" },
      { key: "rsvpEmail", value: "fabiorosella95@gmail.com" },
      { key: "rsvpDeadlineDate", value: "2025-11-15" },
      { key: "smtpHost", value: "smtp.gmail.com" },
      { key: "smtpPort", value: "587" },
      { key: "smtpUser", value: "" },
      { key: "smtpPassword", value: "" }
    ];
    
    try {
      for (const cfg of defaultConfig) {
        const existing = await this.getConfigByKey(cfg.key);
        if (!existing) {
          await db.insert(siteConfig).values(cfg);
        }
      }
    } catch (error) {
      console.error("Error initializing default config:", error);
    }
  }
  
  private async initDefaultStorySections() {
    const defaultSections = [
      {
        slug: "meet",
        title: "Come Ci Siamo Conosciuti",
        content: "Il nostro primo incontro è avvenuto in una caffetteria nel centro di Napoli. Fabio era seduto al tavolo accanto leggendo il suo libro preferito, lo stesso che Denise aveva appena terminato. Una conversazione su quel libro è stato l'inizio di tutto.\n\nDa quel giorno di settembre 2020, ogni momento insieme è stato speciale, e non vediamo l'ora di iniziare il nostro viaggio come marito e moglie.",
        imageUrl: "https://images.unsplash.com/photo-1529333166437-7750a6dd5a70?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
        imageAlt: "Primo incontro"
      },
      {
        slug: "proposal",
        title: "La Proposta",
        content: "Dopo tre anni insieme, durante una vacanza sulla costa amalfitana, Fabio ha organizzato una cena a lume di candela con vista sul mare. Mentre il sole tramontava, si è inginocchiato e ha chiesto a Denise di sposarlo.\n\nCon le lacrime agli occhi e il cuore pieno di gioia, Denise ha detto sì, dando inizio ai preparativi per il nostro giorno speciale.",
        imageUrl: "https://images.unsplash.com/photo-1518156677180-95a2893f3e9f?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
        imageAlt: "La proposta"
      }
    ];
    
    try {
      for (const section of defaultSections) {
        const existing = await this.getStorySectionBySlug(section.slug);
        if (!existing) {
          await db.insert(storySections).values(section);
        }
      }
    } catch (error) {
      console.error("Error initializing default story sections:", error);
    }
  }
  
  private async initDefaultTravelInfo() {
    try {
      const existing = await this.getTravelInfo();
      if (!existing) {
        await db.insert(travelInfo).values({
          slug: 'default',
          venueName: 'Tenuta Donna Fausta',
          venueAddress: 'Via Castello, 81051 Roccaromana CE'
        });
      }
    } catch (error) {
      console.error("Error initializing default travel info:", error);
    }
  }
  
  private async initDefaultGiftRegistry() {
    try {
      const existing = await this.getGiftRegistrySettings();
      if (!existing) {
        await db.insert(giftRegistrySettings).values({
          giftListDescription: 'Visita la nostra lista nozze online per scegliere tra vari oggetti per la nostra nuova casa.',
          honeymoonDescription: 'Contribuisci al nostro viaggio di nozze, regalandoci un\'esperienza indimenticabile.',
          enableGiftList: true,
          enableHoneymoon: true,
          giftListUrl: null,
          honeymoonUrl: null
        });
      }
    } catch (error) {
      console.error("Error initializing default gift registry settings:", error);
    }
  }
  
  private async initDefaultBankDetails() {
    try {
      const existing = await this.getBankDetails();
      if (!existing) {
        await db.insert(bankDetails).values({
          enabled: false
        });
      }
    } catch (error) {
      console.error("Error initializing default bank details:", error);
    }
  }
  
  private async initDefaultContactInfo() {
    try {
      const existing = await this.getContactInfo();
      if (!existing) {
        await db.insert(contactInfo).values({
          email: 'fabioedenise@example.com'
        });
      }
    } catch (error) {
      console.error("Error initializing default contact info:", error);
    }
  }
  
  private async initDefaultWeddingDetails() {
    try {
      const existing = await this.getWeddingDetails();
      if (!existing) {
        await db.insert(weddingDetails).values({
          brideName: 'Denise',
          groomName: 'Fabio',
          weddingDate: '2025-12-21',
          heroText: 'CI SPOSIAMO'
        });
      }
    } catch (error) {
      console.error("Error initializing default wedding details:", error);
    }
  }

  // RSVP Methods
  async getAllRsvps(): Promise<Rsvp[]> {
    return db.select().from(rsvps);
  }

  async getRsvp(id: number): Promise<Rsvp | undefined> {
    const result = await db.select().from(rsvps).where(eq(rsvps.id, id));
    return result[0];
  }

  async getRsvpByEmail(email: string): Promise<Rsvp | undefined> {
    const result = await db.select().from(rsvps).where(eq(rsvps.email, email));
    return result[0];
  }

  async createRsvp(insertRsvp: InsertRsvp, guestId?: number): Promise<Rsvp> {
    const rsvpData: any = {
      firstName: insertRsvp.firstName,
      lastName: insertRsvp.lastName,
      email: insertRsvp.email || null,
      phone: insertRsvp.phone || null,
      guests: insertRsvp.guests,
      guestNames: insertRsvp.guestNames || [],
      attending: insertRsvp.attending,
      dietary: insertRsvp.dietary || null,
      message: insertRsvp.message || null,
      guestId: guestId || null
    };
    
    const result = await db.insert(rsvps).values(rsvpData).returning();
    return result[0];
  }
  
  // User Methods
  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username));
    return result[0];
  }
  
  async createUser(insertUser: InsertUser): Promise<User> {
    const { username, password } = insertUser;
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);
    
    const result = await db.insert(users).values({
      username,
      passwordHash
    }).returning();
    return result[0];
  }
  
  // Config Methods
  async getAllConfig(): Promise<SiteConfig[]> {
    return db.select().from(siteConfig);
  }
  
  async getConfigByKey(key: string): Promise<SiteConfig | undefined> {
    const result = await db.select().from(siteConfig).where(eq(siteConfig.key, key));
    return result[0];
  }
  
  async setConfig(key: string, value: string): Promise<SiteConfig> {
    const existing = await this.getConfigByKey(key);
    
    if (existing) {
      const result = await db.update(siteConfig)
        .set({ value, updatedAt: new Date() })
        .where(eq(siteConfig.key, key))
        .returning();
      return result[0];
    }
    
    const result = await db.insert(siteConfig).values({ key, value }).returning();
    return result[0];
  }
  
  // Guest Methods
  async getAllGuests(): Promise<GuestList[]> {
    return db.select().from(guestList);
  }
  
  async getGuest(id: number): Promise<GuestList | undefined> {
    const result = await db.select().from(guestList).where(eq(guestList.id, id));
    return result[0];
  }
  
  async getGuestByName(firstName: string, lastName: string): Promise<GuestList | undefined> {
    const result = await db.select().from(guestList).where(
      and(
        sql`LOWER(${guestList.firstName}) = LOWER(${firstName})`,
        sql`LOWER(${guestList.lastName}) = LOWER(${lastName})`
      )
    );
    return result[0];
  }
  
  async createGuest(insertGuest: InsertGuestList, selfAdded: boolean = false): Promise<GuestList> {
    const result = await db.insert(guestList).values({
      ...insertGuest,
      selfAdded
    }).returning();
    return result[0];
  }
  
  async updateGuest(id: number, updateData: Partial<InsertGuestList>): Promise<GuestList | undefined> {
    const result = await db.update(guestList)
      .set(updateData)
      .where(eq(guestList.id, id))
      .returning();
    return result[0];
  }
  
  async deleteGuest(id: number): Promise<boolean> {
    const result = await db.delete(guestList).where(eq(guestList.id, id));
    return (result.rowCount ?? 0) > 0;
  }
  
  async markGuestConfirmed(id: number, confirmed: boolean, willAttend?: boolean | null): Promise<GuestList | undefined> {
    const updateData: any = { isConfirmed: confirmed };
    if (willAttend !== undefined) {
      updateData.willAttend = willAttend;
    }
    
    const result = await db.update(guestList)
      .set(updateData)
      .where(eq(guestList.id, id))
      .returning();
    return result[0];
  }
  
  // Event Methods
  async getAllEvents(): Promise<Event[]> {
    return db.select().from(events).orderBy(events.order);
  }
  
  async getEvent(id: number): Promise<Event | undefined> {
    const result = await db.select().from(events).where(eq(events.id, id));
    return result[0];
  }
  
  async createEvent(insertEvent: InsertEvent): Promise<Event> {
    const result = await db.insert(events).values(insertEvent).returning();
    return result[0];
  }
  
  async updateEvent(id: number, updateData: Partial<InsertEvent>): Promise<Event | undefined> {
    const result = await db.update(events)
      .set(updateData)
      .where(eq(events.id, id))
      .returning();
    return result[0];
  }
  
  async deleteEvent(id: number): Promise<boolean> {
    const result = await db.delete(events).where(eq(events.id, id));
    return (result.rowCount ?? 0) > 0;
  }
  
  // Gallery Methods
  async getAllGalleryItems(): Promise<Gallery[]> {
    return db.select().from(gallery).orderBy(gallery.order);
  }
  
  async getGalleryItem(id: number): Promise<Gallery | undefined> {
    const result = await db.select().from(gallery).where(eq(gallery.id, id));
    return result[0];
  }
  
  async createGalleryItem(insertItem: InsertGallery): Promise<Gallery> {
    const result = await db.insert(gallery).values(insertItem).returning();
    return result[0];
  }
  
  async updateGalleryItem(id: number, updateData: Partial<InsertGallery>): Promise<Gallery | undefined> {
    const result = await db.update(gallery)
      .set(updateData)
      .where(eq(gallery.id, id))
      .returning();
    return result[0];
  }
  
  async deleteGalleryItem(id: number): Promise<boolean> {
    const result = await db.delete(gallery).where(eq(gallery.id, id));
    return (result.rowCount ?? 0) > 0;
  }
  
  // Story Sections Methods
  async getAllStorySections(): Promise<StorySection[]> {
    return db.select().from(storySections);
  }
  
  async getStorySectionBySlug(slug: string): Promise<StorySection | undefined> {
    const result = await db.select().from(storySections).where(eq(storySections.slug, slug));
    return result[0];
  }
  
  async updateStorySection(slug: string, updateData: UpdateStorySection): Promise<StorySection | undefined> {
    const result = await db.update(storySections)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(storySections.slug, slug))
      .returning();
    return result[0];
  }
  
  async createStorySection(insertSection: InsertStorySection): Promise<StorySection> {
    const result = await db.insert(storySections).values(insertSection).returning();
    return result[0];
  }
  
  // Travel Info Methods
  async getTravelInfo(): Promise<TravelInfo | undefined> {
    const result = await db.select().from(travelInfo).where(eq(travelInfo.slug, 'default'));
    return result[0];
  }
  
  async getTravelInfoWithAccommodations(): Promise<{ info: TravelInfo; accommodations: TravelAccommodation[] } | undefined> {
    const info = await this.getTravelInfo();
    if (!info) return undefined;
    
    const accommodations = await db.select()
      .from(travelAccommodations)
      .where(eq(travelAccommodations.travelInfoId, info.id))
      .orderBy(travelAccommodations.order);
    
    return { info, accommodations };
  }
  
  async updateTravelInfo(updateData: UpdateTravelInfo): Promise<TravelInfo | undefined> {
    const result = await db.update(travelInfo)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(travelInfo.slug, 'default'))
      .returning();
    return result[0];
  }
  
  // Travel Accommodations Methods
  async getAccommodationsByTravelInfo(travelInfoId: number): Promise<TravelAccommodation[]> {
    return db.select()
      .from(travelAccommodations)
      .where(eq(travelAccommodations.travelInfoId, travelInfoId))
      .orderBy(travelAccommodations.order);
  }
  
  async createAccommodation(insertAccommodation: InsertTravelAccommodation): Promise<TravelAccommodation> {
    const result = await db.insert(travelAccommodations).values(insertAccommodation).returning();
    return result[0];
  }
  
  async updateAccommodation(id: number, updateData: Partial<InsertTravelAccommodation>): Promise<TravelAccommodation | undefined> {
    const result = await db.update(travelAccommodations)
      .set(updateData)
      .where(eq(travelAccommodations.id, id))
      .returning();
    return result[0];
  }
  
  async deleteAccommodation(id: number): Promise<boolean> {
    const result = await db.delete(travelAccommodations).where(eq(travelAccommodations.id, id));
    return (result.rowCount ?? 0) > 0;
  }
  
  // Gift Registry Methods
  async getGiftRegistrySettings(): Promise<GiftRegistrySettings | undefined> {
    const result = await db.select().from(giftRegistrySettings).where(eq(giftRegistrySettings.id, 1));
    return result[0];
  }
  
  async updateGiftRegistrySettings(updateData: UpdateGiftRegistrySettings): Promise<GiftRegistrySettings | undefined> {
    const result = await db.update(giftRegistrySettings)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(giftRegistrySettings.id, 1))
      .returning();
    return result[0];
  }
  
  // Bank Details Methods
  async getBankDetails(): Promise<BankDetails | undefined> {
    const result = await db.select().from(bankDetails).where(eq(bankDetails.id, 1));
    return result[0];
  }
  
  async updateBankDetails(updateData: UpdateBankDetails): Promise<BankDetails | undefined> {
    const result = await db.update(bankDetails)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(bankDetails.id, 1))
      .returning();
    return result[0];
  }
  
  // Contact Info Methods
  async getContactInfo(): Promise<ContactInfo | undefined> {
    const result = await db.select().from(contactInfo).where(eq(contactInfo.id, 1));
    return result[0];
  }
  
  async updateContactInfo(updateData: UpdateContactInfo): Promise<ContactInfo | undefined> {
    const result = await db.update(contactInfo)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(contactInfo.id, 1))
      .returning();
    return result[0];
  }
  
  // Wedding Details Methods
  async getWeddingDetails(): Promise<WeddingDetails | undefined> {
    const result = await db.select().from(weddingDetails).where(eq(weddingDetails.id, 1));
    return result[0];
  }
  
  async updateWeddingDetails(updateData: UpdateWeddingDetails): Promise<WeddingDetails | undefined> {
    const result = await db.update(weddingDetails)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(weddingDetails.id, 1))
      .returning();
    return result[0];
  }
  
  // Enhanced Event Methods
  async getMainEvents(): Promise<Event[]> {
    return db.select()
      .from(events)
      .where(eq(events.isMainEvent, true))
      .orderBy(events.order);
  }
  
  async countMainEvents(): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)` })
      .from(events)
      .where(eq(events.isMainEvent, true));
    return result[0]?.count ?? 0;
  }
}

const storageInstance = new DbStorage();

export const storage = storageInstance;
export const initStorage = () => storageInstance.init();
