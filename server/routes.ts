import express, { type Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { storage } from "./storage";
import { 
  insertRsvpSchema, 
  insertUserSchema, 
  insertGuestListSchema,
  insertEventSchema,
  insertGallerySchema,
  insertSiteConfigSchema,
  updateStorySectionSchema,
  updateTravelInfoSchema,
  insertTravelAccommodationSchema,
  updateGiftRegistrySettingsSchema,
  updateBankDetailsSchema,
  updateContactInfoSchema,
  updateWeddingDetailsSchema
} from "@shared/schema";
import { z } from "zod";
import session from "express-session";
import cookieParser from "cookie-parser";
import { sendRsvpNotification, testEmailConnection } from "./services/emailService";
import { authenticateUser } from "./services/authService";
import { GalleryUploadService } from "./galleryUpload";
import connectPgSimple from "connect-pg-simple";

// Middleware per verificare se l'utente è autenticato
const isAuthenticated = (req: Request, res: Response, next: NextFunction) => {
  if (req.session && req.session.userId) {
    next();
  } else {
    res.status(401).json({ message: "Non autorizzato" });
  }
};

export async function registerRoutes(app: Express): Promise<Server> {
  // Trust proxy - necessario per secure cookies dietro reverse proxy di Replit
  app.set('trust proxy', 1);
  
  // Setup middleware
  app.use(cookieParser());
  
  // Configurazione sessione con store persistente in produzione
  const PgSession = connectPgSimple(session);
  const isProduction = process.env.NODE_ENV === 'production';
  
  const sessionConfig: session.SessionOptions = {
    secret: process.env.SESSION_SECRET || 'matrimonio-segreto',
    resave: false,
    saveUninitialized: false,
    cookie: { 
      secure: isProduction,
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000 // 24 ore
    }
  };
  
  // Usa PostgreSQL session store sempre (in development e production)
  if (process.env.DATABASE_URL) {
    sessionConfig.store = new PgSession({
      conString: process.env.DATABASE_URL,
      createTableIfMissing: true,
      tableName: 'session'
    });
  }
  
  app.use(session(sessionConfig));

  // API routes prefix with /api
  const apiRouter = express.Router();
  const adminRouter = express.Router();

  // =================================================================
  // Public API Routes
  // =================================================================

  // Get site configuration (PUBLIC - filters sensitive data)
  apiRouter.get("/config", async (req, res) => {
    try {
      const config = await storage.getAllConfig();
      // Lista di chiavi sensibili che non devono essere esposte pubblicamente
      const sensitiveKeys = ['smtpPassword', 'smtpUser', 'smtpHost', 'smtpPort'];
      
      // Converte l'array di configurazioni in un oggetto filtrando i dati sensibili
      const configObject = config.reduce((acc, item) => {
        // Escludi chiavi sensibili dall'endpoint pubblico
        if (!sensitiveKeys.includes(item.key)) {
          acc[item.key] = item.value;
        }
        return acc;
      }, {} as Record<string, string>);
      
      res.json(configObject);
    } catch (error) {
      console.error("Error fetching configuration:", error);
      res.status(500).json({ message: "Failed to fetch configuration" });
    }
  });

  // Get all events
  apiRouter.get("/events", async (req, res) => {
    try {
      const events = await storage.getAllEvents();
      res.json(events);
    } catch (error) {
      console.error("Error fetching events:", error);
      res.status(500).json({ message: "Failed to fetch events" });
    }
  });

  // Get all gallery items
  apiRouter.get("/gallery", async (req, res) => {
    try {
      const gallery = await storage.getAllGalleryItems();
      res.json(gallery);
    } catch (error) {
      console.error("Error fetching gallery:", error);
      res.status(500).json({ message: "Failed to fetch gallery" });
    }
  });

  // Get all story sections
  apiRouter.get("/story", async (req, res) => {
    try {
      const sections = await storage.getAllStorySections();
      res.json(sections);
    } catch (error) {
      console.error("Error fetching story sections:", error);
      res.status(500).json({ message: "Failed to fetch story sections" });
    }
  });

  // Create a new RSVP
  apiRouter.post("/rsvp", async (req, res) => {
    try {
      // Validate the request body
      const validatedData = insertRsvpSchema.parse(req.body);

      // Determine if guest is confirmed based on number of guests
      const guestCount = validatedData.guests ?? 1;
      const isConfirmed = guestCount >= 1;
      const willAttend = guestCount === 0 ? false : true;

      // Find or create guest
      let guest = await storage.getGuestByName(validatedData.firstName, validatedData.lastName);
      
      if (!guest) {
        // Create new guest with selfAdded flag
        guest = await storage.createGuest({
          firstName: validatedData.firstName,
          lastName: validatedData.lastName,
          email: validatedData.email || null,
          phone: validatedData.phone || null,
          category: null,
          notes: null,
        }, true); // selfAdded = true
      }
      
      // Update guest confirmation status and willAttend based on number of guests
      await storage.markGuestConfirmed(guest.id, isConfirmed, willAttend);

      // Create the RSVP with guest ID
      const rsvp = await storage.createRsvp(validatedData, guest.id);
      
      // Get SMTP and notification email config
      const [emailConfig, smtpHostConfig, smtpPortConfig, smtpUserConfig, smtpPasswordConfig] = await Promise.all([
        storage.getConfigByKey("rsvpEmail"),
        storage.getConfigByKey("smtpHost"),
        storage.getConfigByKey("smtpPort"),
        storage.getConfigByKey("smtpUser"),
        storage.getConfigByKey("smtpPassword"),
      ]);
      
      const notificationEmail = emailConfig?.value || "fabiorosella95@gmail.com";
      const smtpConfig = {
        host: smtpHostConfig?.value || "smtp.gmail.com",
        port: parseInt(smtpPortConfig?.value || "587", 10),
        user: smtpUserConfig?.value || "",
        password: smtpPasswordConfig?.value || "",
      };
      
      // Send email notification in background (don't wait for it)
      sendRsvpNotification(rsvp, notificationEmail, smtpConfig).catch(err => {
        console.error("Background email sending failed:", err);
      });
      
      res.status(201).json(rsvp);
    } catch (error) {
      console.error("Error creating RSVP:", error);

      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }

      res.status(500).json({ message: "Failed to create RSVP" });
    }
  });

  // Guest name suggestions (for autocomplete in RSVP form)
  apiRouter.get("/guests/suggestions", async (req, res) => {
    try {
      const { query } = req.query;
      if (!query || typeof query !== 'string') {
        return res.json([]);
      }
      
      const guests = await storage.getAllGuests();
      const suggestions = guests
        .filter(guest => {
          const fullName = `${guest.firstName} ${guest.lastName}`;
          return fullName.toLowerCase().includes(query.toLowerCase());
        })
        .map(guest => ({
          id: guest.id,
          name: `${guest.firstName} ${guest.lastName}`
        }));
      
      res.json(suggestions);
    } catch (error) {
      console.error("Error fetching guest suggestions:", error);
      res.status(500).json({ message: "Failed to fetch guest suggestions" });
    }
  });

  // Get main events (highlighted events)
  apiRouter.get("/events/highlights", async (req, res) => {
    try {
      const mainEvents = await storage.getMainEvents();
      res.json(mainEvents);
    } catch (error) {
      console.error("Error fetching main events:", error);
      res.status(500).json({ message: "Failed to fetch main events" });
    }
  });

  // Get travel information with accommodations
  apiRouter.get("/travel", async (req, res) => {
    try {
      const travelData = await storage.getTravelInfoWithAccommodations();
      if (!travelData) {
        return res.status(404).json({ message: "Travel information not found" });
      }
      res.json(travelData);
    } catch (error) {
      console.error("Error fetching travel information:", error);
      res.status(500).json({ message: "Failed to fetch travel information" });
    }
  });

  // Get gift registry settings
  apiRouter.get("/gift-registry", async (req, res) => {
    try {
      const settings = await storage.getGiftRegistrySettings();
      if (!settings) {
        return res.status(404).json({ message: "Gift registry settings not found" });
      }
      res.json(settings);
    } catch (error) {
      console.error("Error fetching gift registry settings:", error);
      res.status(500).json({ message: "Failed to fetch gift registry settings" });
    }
  });

  // Get contact information
  apiRouter.get("/contact", async (req, res) => {
    try {
      const contact = await storage.getContactInfo();
      if (!contact) {
        return res.status(404).json({ message: "Contact information not found" });
      }
      res.json(contact);
    } catch (error) {
      console.error("Error fetching contact information:", error);
      res.status(500).json({ message: "Failed to fetch contact information" });
    }
  });
  
  // Get wedding details
  apiRouter.get("/wedding-details", async (req, res) => {
    try {
      const details = await storage.getWeddingDetails();
      if (!details) {
        return res.status(404).json({ message: "Wedding details not found" });
      }
      res.json(details);
    } catch (error) {
      console.error("Error fetching wedding details:", error);
      res.status(500).json({ message: "Failed to fetch wedding details" });
    }
  });

  // Get bank details
  apiRouter.get("/bank-details", async (req, res) => {
    try {
      const bankDetails = await storage.getBankDetails();
      if (!bankDetails) {
        return res.status(404).json({ message: "Bank details not found" });
      }
      res.json(bankDetails);
    } catch (error) {
      console.error("Error fetching bank details:", error);
      res.status(500).json({ message: "Failed to fetch bank details" });
    }
  });

  // =================================================================
  // Auth routes
  // =================================================================

  // Login
  apiRouter.post("/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ message: "Username e password richiesti" });
      }
      
      const user = await authenticateUser(username, password);
      
      if (!user) {
        return res.status(401).json({ message: "Credenziali non valide" });
      }
      
      // Imposta l'utente nella sessione
      req.session.userId = user.id;
      req.session.username = user.username;
      
      res.json({ 
        id: user.id, 
        username: user.username
      });
    } catch (error) {
      console.error("Error during login:", error);
      res.status(500).json({ message: "Errore durante il login" });
    }
  });

  // Logout
  apiRouter.post("/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Errore durante il logout" });
      }
      res.json({ message: "Logout effettuato con successo" });
    });
  });

  // Check auth status
  apiRouter.get("/auth/status", (req, res) => {
    if (req.session && req.session.userId) {
      res.json({ 
        authenticated: true, 
        user: { 
          id: req.session.userId, 
          username: req.session.username 
        }
      });
    } else {
      res.json({ authenticated: false });
    }
  });

  // =================================================================
  // Admin routes (protected)
  // =================================================================

  // Get all RSVPs
  adminRouter.get("/rsvps", async (req, res) => {
    try {
      const rsvps = await storage.getAllRsvps();
      res.json(rsvps);
    } catch (error) {
      console.error("Error fetching RSVPs:", error);
      res.status(500).json({ message: "Failed to fetch RSVPs" });
    }
  });

  // Get a specific RSVP by id
  adminRouter.get("/rsvps/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID format" });
      }

      const rsvp = await storage.getRsvp(id);
      if (!rsvp) {
        return res.status(404).json({ message: "RSVP not found" });
      }

      res.json(rsvp);
    } catch (error) {
      console.error("Error fetching RSVP:", error);
      res.status(500).json({ message: "Failed to fetch RSVP" });
    }
  });

  // Guest List Management
  adminRouter.get("/guests", async (req, res) => {
    try {
      const guests = await storage.getAllGuests();
      res.json(guests);
    } catch (error) {
      console.error("Error fetching guests:", error);
      res.status(500).json({ message: "Failed to fetch guests" });
    }
  });

  adminRouter.post("/guests", async (req, res) => {
    try {
      const validatedData = insertGuestListSchema.parse(req.body);
      const guest = await storage.createGuest(validatedData);
      res.status(201).json(guest);
    } catch (error) {
      console.error("Error creating guest:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      res.status(500).json({ message: "Failed to create guest" });
    }
  });

  adminRouter.put("/guests/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID format" });
      }

      const updateData = req.body;
      const guest = await storage.updateGuest(id, updateData);
      
      if (!guest) {
        return res.status(404).json({ message: "Guest not found" });
      }

      res.json(guest);
    } catch (error) {
      console.error("Error updating guest:", error);
      res.status(500).json({ message: "Failed to update guest" });
    }
  });

  adminRouter.patch("/guests/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID format" });
      }

      const updateData = req.body;
      const guest = await storage.updateGuest(id, updateData);
      
      if (!guest) {
        return res.status(404).json({ message: "Guest not found" });
      }

      res.json(guest);
    } catch (error) {
      console.error("Error updating guest:", error);
      res.status(500).json({ message: "Failed to update guest" });
    }
  });

  adminRouter.patch("/guests/:id/confirm", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID format" });
      }

      const { isConfirmed } = req.body;
      const guest = await storage.markGuestConfirmed(id, isConfirmed);
      
      if (!guest) {
        return res.status(404).json({ message: "Guest not found" });
      }

      res.json(guest);
    } catch (error) {
      console.error("Error updating guest confirmation:", error);
      res.status(500).json({ message: "Failed to update guest confirmation" });
    }
  });

  adminRouter.delete("/guests/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID format" });
      }

      const success = await storage.deleteGuest(id);
      
      if (!success) {
        return res.status(404).json({ message: "Guest not found" });
      }

      res.json({ message: "Guest deleted successfully" });
    } catch (error) {
      console.error("Error deleting guest:", error);
      res.status(500).json({ message: "Failed to delete guest" });
    }
  });

  // Event Management
  adminRouter.get("/events", async (req, res) => {
    try {
      const events = await storage.getAllEvents();
      res.json(events);
    } catch (error) {
      console.error("Error fetching events:", error);
      res.status(500).json({ message: "Failed to fetch events" });
    }
  });

  adminRouter.post("/events", async (req, res) => {
    try {
      const validatedData = insertEventSchema.parse(req.body);
      const event = await storage.createEvent(validatedData);
      res.status(201).json(event);
    } catch (error) {
      console.error("Error creating event:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      res.status(500).json({ message: "Failed to create event" });
    }
  });

  adminRouter.put("/events/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID format" });
      }

      const updateData = req.body;
      const event = await storage.updateEvent(id, updateData);
      
      if (!event) {
        return res.status(404).json({ message: "Event not found" });
      }

      res.json(event);
    } catch (error) {
      console.error("Error updating event:", error);
      res.status(500).json({ message: "Failed to update event" });
    }
  });

  adminRouter.patch("/events/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID format" });
      }

      const updateData = req.body;
      const event = await storage.updateEvent(id, updateData);
      
      if (!event) {
        return res.status(404).json({ message: "Event not found" });
      }

      res.json(event);
    } catch (error) {
      console.error("Error updating event:", error);
      res.status(500).json({ message: "Failed to update event" });
    }
  });

  adminRouter.delete("/events/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID format" });
      }

      const success = await storage.deleteEvent(id);
      
      if (!success) {
        return res.status(404).json({ message: "Event not found" });
      }

      res.json({ message: "Event deleted successfully" });
    } catch (error) {
      console.error("Error deleting event:", error);
      res.status(500).json({ message: "Failed to delete event" });
    }
  });

  // Event Photo Upload
  const upload = multer({ 
    storage: multer.memoryStorage(),
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB
    },
    fileFilter: (req, file, cb) => {
      const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      if (allowedMimes.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error('Formato immagine non supportato. Usa JPG, PNG o WEBP.'));
      }
    }
  });

  const galleryUploadService = new GalleryUploadService();

  // Upload event photo
  adminRouter.post("/events/:id/photo", upload.single('image'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID format" });
      }

      if (!req.file) {
        return res.status(400).json({ message: "Nessuna immagine caricata" });
      }

      const photoUrl = await galleryUploadService.uploadImage(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype,
        'events'
      );

      const event = await storage.updateEvent(id, { photoUrl });
      
      if (!event) {
        return res.status(404).json({ message: "Event not found" });
      }

      res.json(event);
    } catch (error) {
      console.error("Error uploading event photo:", error);
      res.status(500).json({ message: "Errore durante il caricamento della foto" });
    }
  });

  // Delete event photo
  adminRouter.delete("/events/:id/photo", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID format" });
      }

      const event = await storage.getEvent(id);
      if (!event) {
        return res.status(404).json({ message: "Event not found" });
      }

      if (event.photoUrl) {
        await galleryUploadService.deleteImage(event.photoUrl);
      }

      const updatedEvent = await storage.updateEvent(id, { photoUrl: null });
      res.json(updatedEvent);
    } catch (error) {
      console.error("Error deleting event photo:", error);
      res.status(500).json({ message: "Errore durante l'eliminazione della foto" });
    }
  });

  // Gallery Management
  adminRouter.post("/gallery", upload.single('image'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "Nessuna immagine caricata" });
      }

      const imageUrl = await galleryUploadService.uploadGalleryImage(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype
      );

      const galleryData = {
        title: req.body.title || null,
        description: req.body.description || null,
        imageUrl,
        order: parseInt(req.body.order) || 0,
      };

      const galleryItem = await storage.createGalleryItem(galleryData);
      res.status(201).json(galleryItem);
    } catch (error) {
      console.error("Error creating gallery item:", error);
      res.status(500).json({ message: "Errore durante il caricamento dell'immagine" });
    }
  });

  adminRouter.patch("/gallery/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID format" });
      }

      const updateData = req.body;
      const galleryItem = await storage.updateGalleryItem(id, updateData);
      
      if (!galleryItem) {
        return res.status(404).json({ message: "Gallery item not found" });
      }

      res.json(galleryItem);
    } catch (error) {
      console.error("Error updating gallery item:", error);
      res.status(500).json({ message: "Failed to update gallery item" });
    }
  });

  adminRouter.delete("/gallery/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID format" });
      }

      const galleryItem = await storage.getGalleryItem(id);
      if (!galleryItem) {
        return res.status(404).json({ message: "Gallery item not found" });
      }

      await galleryUploadService.deleteGalleryImage(galleryItem.imageUrl);
      const success = await storage.deleteGalleryItem(id);
      
      if (!success) {
        return res.status(404).json({ message: "Gallery item not found" });
      }

      res.json({ message: "Gallery item deleted successfully" });
    } catch (error) {
      console.error("Error deleting gallery item:", error);
      res.status(500).json({ message: "Failed to delete gallery item" });
    }
  });

  // Story Sections Management
  adminRouter.get("/story", async (req, res) => {
    try {
      const sections = await storage.getAllStorySections();
      res.json(sections);
    } catch (error) {
      console.error("Error fetching story sections:", error);
      res.status(500).json({ message: "Failed to fetch story sections" });
    }
  });

  adminRouter.post("/story/:slug/image", upload.single('image'), async (req, res) => {
    try {
      const { slug } = req.params;
      
      if (slug !== 'meet' && slug !== 'proposal') {
        return res.status(400).json({ message: "Slug non valido. Usa 'meet' o 'proposal'" });
      }

      if (!req.file) {
        return res.status(400).json({ message: "Nessuna immagine caricata" });
      }

      const section = await storage.getStorySectionBySlug(slug);
      if (!section) {
        return res.status(404).json({ message: "Sezione non trovata" });
      }

      if (section.imageUrl) {
        await galleryUploadService.deleteImage(section.imageUrl);
      }

      const imageUrl = await galleryUploadService.uploadStoryImage(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype
      );

      const updatedSection = await storage.updateStorySection(slug, { imageUrl });
      res.json(updatedSection);
    } catch (error) {
      console.error("Error uploading story image:", error);
      res.status(500).json({ message: "Errore durante il caricamento dell'immagine" });
    }
  });

  adminRouter.put("/story/:slug", async (req, res) => {
    try {
      const { slug } = req.params;
      
      if (slug !== 'meet' && slug !== 'proposal') {
        return res.status(400).json({ message: "Slug non valido. Usa 'meet' o 'proposal'" });
      }

      const validatedData = updateStorySectionSchema.parse(req.body);
      const updatedSection = await storage.updateStorySection(slug, validatedData);
      
      if (!updatedSection) {
        return res.status(404).json({ message: "Sezione non trovata" });
      }

      res.json(updatedSection);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Dati non validi", errors: error.errors });
      }
      console.error("Error updating story section:", error);
      res.status(500).json({ message: "Failed to update story section" });
    }
  });

  // Site Configuration Management
  // Batch update config
  apiRouter.put("/config", isAuthenticated, async (req, res) => {
    try {
      const configData: Record<string, string> = req.body;
      
      if (!configData || typeof configData !== 'object') {
        return res.status(400).json({ message: "Configuration data must be an object" });
      }
      
      // Save each config key-value pair
      const results = await Promise.all(
        Object.entries(configData).map(async ([key, value]) => {
          return storage.setConfig(key, String(value));
        })
      );
      
      res.json({ message: "Configuration updated successfully", count: results.length });
    } catch (error) {
      console.error("Error updating batch config:", error);
      res.status(500).json({ message: "Failed to update configuration" });
    }
  });

  adminRouter.put("/config/:key", async (req, res) => {
    try {
      const { key } = req.params;
      const { value } = req.body;
      
      if (!key || value === undefined) {
        return res.status(400).json({ message: "Key and value are required" });
      }
      
      const config = await storage.setConfig(key, value);
      res.json(config);
    } catch (error) {
      console.error("Error updating config:", error);
      res.status(500).json({ message: "Failed to update config" });
    }
  });

  // Test SMTP configuration
  adminRouter.post("/test-smtp", async (req, res) => {
    try {
      const [smtpHostConfig, smtpPortConfig, smtpUserConfig, smtpPasswordConfig] = await Promise.all([
        storage.getConfigByKey("smtpHost"),
        storage.getConfigByKey("smtpPort"),
        storage.getConfigByKey("smtpUser"),
        storage.getConfigByKey("smtpPassword"),
      ]);
      
      const smtpConfig = {
        host: smtpHostConfig?.value || "smtp.gmail.com",
        port: parseInt(smtpPortConfig?.value || "587", 10),
        user: smtpUserConfig?.value || "",
        password: smtpPasswordConfig?.value || "",
      };

      if (!smtpConfig.user || !smtpConfig.password) {
        return res.status(400).json({ 
          success: false, 
          message: "Configurazione SMTP incompleta. Inserisci username e password." 
        });
      }

      const success = await testEmailConnection(smtpConfig);
      
      if (success) {
        res.json({ 
          success: true, 
          message: "Connessione SMTP riuscita! Le impostazioni sono corrette." 
        });
      } else {
        res.status(400).json({ 
          success: false, 
          message: "Connessione SMTP fallita. Verifica host, porta e credenziali." 
        });
      }
    } catch (error) {
      console.error("Error testing SMTP:", error);
      res.status(500).json({ 
        success: false, 
        message: "Errore durante il test della connessione SMTP" 
      });
    }
  });

  // Site Configuration Management (ADMIN ONLY)
  adminRouter.get("/site-config", async (req, res) => {
    try {
      const [coupleInitials, siteTitle, welcomeMessage, footerMessage] = await Promise.all([
        storage.getConfigByKey("coupleInitials"),
        storage.getConfigByKey("siteTitle"),
        storage.getConfigByKey("welcomeMessage"),
        storage.getConfigByKey("footerMessage"),
      ]);
      
      res.json({
        coupleInitials: coupleInitials?.value || '',
        siteTitle: siteTitle?.value || '',
        welcomeMessage: welcomeMessage?.value || '',
        footerMessage: footerMessage?.value || '',
      });
    } catch (error) {
      console.error("Error fetching site config:", error);
      res.status(500).json({ message: "Failed to fetch site configuration" });
    }
  });

  adminRouter.put("/site-config", async (req, res) => {
    try {
      // Validate request body
      const siteConfigSchema = z.object({
        coupleInitials: z.string().optional(),
        siteTitle: z.string().optional(),
        welcomeMessage: z.string().optional(),
        footerMessage: z.string().optional(),
      });
      
      const validatedData = siteConfigSchema.parse(req.body);
      const { coupleInitials, siteTitle, welcomeMessage, footerMessage } = validatedData;
      
      const updates: Array<{ key: string; value: string }> = [];
      
      if (coupleInitials !== undefined) updates.push({ key: 'coupleInitials', value: coupleInitials });
      if (siteTitle !== undefined) updates.push({ key: 'siteTitle', value: siteTitle });
      if (welcomeMessage !== undefined) updates.push({ key: 'welcomeMessage', value: welcomeMessage });
      if (footerMessage !== undefined) updates.push({ key: 'footerMessage', value: footerMessage });
      
      await Promise.all(updates.map(({ key, value }) => storage.setConfig(key, value)));
      
      res.json({ message: "Site configuration updated successfully", count: updates.length });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      console.error("Error updating site config:", error);
      res.status(500).json({ message: "Failed to update site configuration" });
    }
  });

  // RSVP Configuration Management (ADMIN ONLY - includes sensitive SMTP data)
  adminRouter.get("/rsvp-config", async (req, res) => {
    try {
      const [rsvpEmail, rsvpDeadline, smtpHost, smtpPort, smtpUser, smtpPassword] = await Promise.all([
        storage.getConfigByKey("rsvpEmail"),
        storage.getConfigByKey("rsvpDeadlineDate"),
        storage.getConfigByKey("smtpHost"),
        storage.getConfigByKey("smtpPort"),
        storage.getConfigByKey("smtpUser"),
        storage.getConfigByKey("smtpPassword"),
      ]);
      
      res.json({
        rsvpEmail: rsvpEmail?.value || '',
        rsvpDeadlineDate: rsvpDeadline?.value || '',
        smtpHost: smtpHost?.value || '',
        smtpPort: smtpPort?.value || '',
        smtpUser: smtpUser?.value || '',
        // NON restituire la password - il frontend la richiederà solo quando viene modificata
        smtpPassword: '', // Always empty for security
      });
    } catch (error) {
      console.error("Error fetching RSVP config:", error);
      res.status(500).json({ message: "Failed to fetch RSVP configuration" });
    }
  });

  adminRouter.put("/rsvp-config", async (req, res) => {
    try {
      // Validate request body
      const rsvpConfigSchema = z.object({
        rsvpEmail: z.string().email().optional(),
        rsvpDeadlineDate: z.string().optional(),
        smtpHost: z.string().optional(),
        smtpPort: z.string().optional(),
        smtpUser: z.string().optional(),
        smtpPassword: z.string().optional(),
      });
      
      const validatedData = rsvpConfigSchema.parse(req.body);
      const { rsvpEmail, rsvpDeadlineDate, smtpHost, smtpPort, smtpUser, smtpPassword } = validatedData;
      
      const updates: Array<{ key: string; value: string }> = [];
      
      if (rsvpEmail !== undefined) updates.push({ key: 'rsvpEmail', value: rsvpEmail });
      if (rsvpDeadlineDate !== undefined) updates.push({ key: 'rsvpDeadlineDate', value: rsvpDeadlineDate });
      if (smtpHost !== undefined) updates.push({ key: 'smtpHost', value: smtpHost });
      if (smtpPort !== undefined) updates.push({ key: 'smtpPort', value: smtpPort });
      if (smtpUser !== undefined) updates.push({ key: 'smtpUser', value: smtpUser });
      // Solo aggiorna la password se fornita e non vuota
      if (smtpPassword && smtpPassword.trim()) {
        updates.push({ key: 'smtpPassword', value: smtpPassword });
      }
      
      await Promise.all(updates.map(({ key, value }) => storage.setConfig(key, value)));
      
      res.json({ message: "RSVP configuration updated successfully", count: updates.length });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      console.error("Error updating RSVP config:", error);
      res.status(500).json({ message: "Failed to update RSVP configuration" });
    }
  });

  // Travel Info Management
  adminRouter.put("/travel", async (req, res) => {
    try {
      const validatedData = updateTravelInfoSchema.parse(req.body);
      const updatedInfo = await storage.updateTravelInfo(validatedData);
      
      if (!updatedInfo) {
        return res.status(404).json({ message: "Travel information not found" });
      }

      res.json(updatedInfo);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      console.error("Error updating travel information:", error);
      res.status(500).json({ message: "Failed to update travel information" });
    }
  });

  // Travel Accommodations Management
  adminRouter.post("/travel/accommodations", async (req, res) => {
    try {
      const validatedData = insertTravelAccommodationSchema.parse(req.body);
      const accommodation = await storage.createAccommodation(validatedData);
      res.status(201).json(accommodation);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      console.error("Error creating accommodation:", error);
      res.status(500).json({ message: "Failed to create accommodation" });
    }
  });

  adminRouter.put("/travel/accommodations/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID format" });
      }

      const updateData = req.body;
      const accommodation = await storage.updateAccommodation(id, updateData);
      
      if (!accommodation) {
        return res.status(404).json({ message: "Accommodation not found" });
      }

      res.json(accommodation);
    } catch (error) {
      console.error("Error updating accommodation:", error);
      res.status(500).json({ message: "Failed to update accommodation" });
    }
  });

  adminRouter.delete("/travel/accommodations/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID format" });
      }

      const success = await storage.deleteAccommodation(id);
      
      if (!success) {
        return res.status(404).json({ message: "Accommodation not found" });
      }

      res.json({ message: "Accommodation deleted successfully" });
    } catch (error) {
      console.error("Error deleting accommodation:", error);
      res.status(500).json({ message: "Failed to delete accommodation" });
    }
  });

  // Gift Registry Settings Management
  adminRouter.put("/gift-registry", async (req, res) => {
    try {
      const validatedData = updateGiftRegistrySettingsSchema.parse(req.body);
      const settings = await storage.updateGiftRegistrySettings(validatedData);
      
      if (!settings) {
        return res.status(404).json({ message: "Gift registry settings not found" });
      }

      res.json(settings);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      console.error("Error updating gift registry settings:", error);
      res.status(500).json({ message: "Failed to update gift registry settings" });
    }
  });

  // Bank Details Management
  adminRouter.put("/bank-details", async (req, res) => {
    try {
      const validatedData = updateBankDetailsSchema.parse(req.body);
      const bankDetails = await storage.updateBankDetails(validatedData);
      
      if (!bankDetails) {
        return res.status(404).json({ message: "Bank details not found" });
      }

      res.json(bankDetails);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      console.error("Error updating bank details:", error);
      res.status(500).json({ message: "Failed to update bank details" });
    }
  });

  // Contact Info Management
  adminRouter.put("/contact-info", async (req, res) => {
    try {
      const validatedData = updateContactInfoSchema.parse(req.body);
      const contactInfo = await storage.updateContactInfo(validatedData);
      
      if (!contactInfo) {
        return res.status(404).json({ message: "Contact information not found" });
      }

      res.json(contactInfo);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      console.error("Error updating contact information:", error);
      res.status(500).json({ message: "Failed to update contact information" });
    }
  });
  
  // Wedding Details Management
  adminRouter.get("/wedding-details", async (req, res) => {
    try {
      const details = await storage.getWeddingDetails();
      if (!details) {
        return res.status(404).json({ message: "Wedding details not found" });
      }
      res.json(details);
    } catch (error) {
      console.error("Error fetching wedding details:", error);
      res.status(500).json({ message: "Failed to fetch wedding details" });
    }
  });

  adminRouter.put("/wedding-details", async (req, res) => {
    try {
      const validatedData = updateWeddingDetailsSchema.parse(req.body);
      const details = await storage.updateWeddingDetails(validatedData);
      
      if (!details) {
        return res.status(404).json({ message: "Wedding details not found" });
      }

      res.json(details);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      console.error("Error updating wedding details:", error);
      res.status(500).json({ message: "Failed to update wedding details" });
    }
  });

  // Main Event Toggle
  adminRouter.put("/events/:id/main-event", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID format" });
      }

      const { isMainEvent } = req.body;
      if (typeof isMainEvent !== 'boolean') {
        return res.status(400).json({ message: "isMainEvent must be a boolean" });
      }

      const event = await storage.getEvent(id);
      if (!event) {
        return res.status(404).json({ message: "Event not found" });
      }

      if (isMainEvent && !event.isMainEvent) {
        const mainEventCount = await storage.countMainEvents();
        if (mainEventCount >= 3) {
          return res.status(409).json({ message: "Massimo 3 eventi principali consentiti" });
        }
      }

      const updatedEvent = await storage.updateEvent(id, { isMainEvent });
      
      if (!updatedEvent) {
        return res.status(404).json({ message: "Event not found" });
      }

      res.json(updatedEvent);
    } catch (error) {
      console.error("Error updating main event flag:", error);
      res.status(500).json({ message: "Failed to update main event flag" });
    }
  });

  // Serve public images from object storage
  app.get("/public-objects/:filePath(*)", async (req, res) => {
    try {
      const filePath = req.params.filePath;
      await galleryUploadService.servePublicImage(filePath, res);
    } catch (error) {
      console.error("Error serving public object:", error);
      res.status(500).json({ error: "Error serving file" });
    }
  });

  // Register all routes
  app.use("/api", apiRouter);
  app.use("/api/admin", isAuthenticated, adminRouter); // Applica il middleware di autenticazione

  const httpServer = createServer(app);

  return httpServer;
}
