import nodemailer from 'nodemailer';
import { Rsvp } from '@shared/schema';

interface SmtpConfig {
  host: string;
  port: number;
  user: string;
  password: string;
}

function createTransporter(config: SmtpConfig) {
  // Porta 465 usa SSL/TLS diretto (secure: true)
  // Porta 587 usa STARTTLS (secure: false, requireTLS: true)
  const secure = config.port === 465;
  
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: secure,
    requireTLS: !secure, // Richiedi STARTTLS per porte non SSL
    auth: {
      user: config.user,
      pass: config.password
    },
    tls: {
      rejectUnauthorized: true,
      minVersion: 'TLSv1.2'
    },
    connectionTimeout: 10000, // 10 secondi
    greetingTimeout: 10000,
    socketTimeout: 30000
  });
}

export async function sendRsvpNotification(rsvp: Rsvp, to: string, smtpConfig: SmtpConfig): Promise<boolean> {
  try {
    if (!smtpConfig.user || !smtpConfig.password) {
      console.warn('Email credentials not configured. Skipping email notification.');
      return false;
    }

    const transporter = createTransporter(smtpConfig);

    // Costruisce l'elenco dei partecipanti
    const guestsList = rsvp.guestNames && rsvp.guestNames.length > 0 
      ? `<p><strong>Ospiti aggiuntivi:</strong> ${rsvp.guestNames.join(', ')}</p>` 
      : '';

    // Costruisce l'elenco degli eventi a cui parteciperanno
    const attendingEvents = rsvp.attending.map(event => {
      switch(event) {
        case 'ceremony': return 'Cerimonia';
        case 'reception': return 'Ricevimento';
        case 'afterparty': return 'After Party';
        default: return event;
      }
    }).join(', ');

    // Compone l'email
    await transporter.sendMail({
      from: `"Matrimonio Fabio & Denise" <${smtpConfig.user}>`,
      to,
      subject: `Nuova RSVP da ${rsvp.firstName} ${rsvp.lastName}`,
      html: `
        <h2>Nuova RSVP ricevuta!</h2>
        <p><strong>Nome:</strong> ${rsvp.firstName} ${rsvp.lastName}</p>
        <p><strong>Email:</strong> ${rsvp.email || 'Non specificata'}</p>
        <p><strong>Telefono:</strong> ${rsvp.phone || 'Non specificato'}</p>
        <p><strong>Numero di ospiti:</strong> ${rsvp.guests}</p>
        ${guestsList}
        <p><strong>Partecipa a:</strong> ${attendingEvents}</p>
        <p><strong>Esigenze alimentari:</strong> ${rsvp.dietary || 'Nessuna'}</p>
        <p><strong>Messaggio:</strong> ${rsvp.message || 'Nessun messaggio'}</p>
        <hr>
        <p>Ricevuto il: ${new Date(rsvp.createdAt).toLocaleString('it-IT')}</p>
      `
    });
    
    return true;
  } catch (error) {
    console.error('Errore durante l\'invio dell\'email di notifica RSVP:', error);
    return false;
  }
}

export async function testEmailConnection(smtpConfig: SmtpConfig): Promise<boolean> {
  try {
    if (!smtpConfig.user || !smtpConfig.password) {
      console.warn('Email credentials not configured. Cannot test connection.');
      return false;
    }

    const transporter = createTransporter(smtpConfig);
    await transporter.verify();
    return true;
  } catch (error) {
    console.error('Email connection test failed:', error);
    return false;
  }
}