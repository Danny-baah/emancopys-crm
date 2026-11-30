export type Language = "de" | "en";

export interface Translations {
  // Navigation / Sidebar
  nav: {
    dashboard: string;
    customers: string;
    leads: string;
    sales: string;
    quotations: string;
    orders: string;
    projects: string;
    payments: string;
    services: string;
    employees: string;
    auditLogs: string;
    settings: string;
    advancedReports: string;
    coreWorkspace: string;
    managementSecurity: string;
    upcomingModules: string;
    soon: string;
    brandSubtitle: string;
  };
  // Top Nav
  topNav: {
    workspace: string;
    searchPlaceholder: string;
    notifications: string;
    adminRole: string;
    employeeRole: string;
    accountRole: string;
    signOut: string;
    language: string;
    switchLanguage: string;
  };
  // Settings Page
  settings: {
    title: string;
    subtitle: string;
    tabs: {
      profile: string;
      language: string;
      company: string;
      security: string;
    };
    profile: {
      title: string;
      description: string;
      fullName: string;
      email: string;
      emailReadOnlyNotice: string;
      phone: string;
      phonePlaceholder: string;
      jobTitle: string;
      jobTitlePlaceholder: string;
      role: string;
      lastLogin: string;
      never: string;
      saveButton: string;
      savingButton: string;
      successMessage: string;
      errorMessage: string;
    };
    languageTab: {
      title: string;
      description: string;
      selectLanguage: string;
      germanOption: string;
      germanSub: string;
      englishOption: string;
      englishSub: string;
      regionalSettings: string;
      currencyLabel: string;
      currencyValue: string;
      localeLabel: string;
      localeValue: string;
      timezoneLabel: string;
      timezoneValue: string;
      dateFormatLabel: string;
      dateFormatValue: string;
      clientNotice: string;
    };
    company: {
      title: string;
      description: string;
      nameLabel: string;
      countryLabel: string;
      countryValue: string;
      vatIdLabel: string;
      vatIdPlaceholder: string;
      emailLabel: string;
      phoneLabel: string;
      industryLabel: string;
      industryValue: string;
      saveButton: string;
      savingButton: string;
      successMessage: string;
      adminOnlyNotice: string;
    };
    security: {
      title: string;
      description: string;
      currentPassword: string;
      newPassword: string;
      confirmPassword: string;
      requirementsTitle: string;
      reqLength: string;
      changeButton: string;
      changingButton: string;
      successMessage: string;
      errorMismatch: string;
      errorTooShort: string;
      errorIncorrectCurrent: string;
    };
  };
  // Common / Actions
  common: {
    save: string;
    saving: string;
    cancel: string;
    edit: string;
    delete: string;
    active: string;
    inactive: string;
    actions: string;
    loading: string;
    close: string;
    success: string;
    error: string;
    required: string;
    optional: string;
  };
}

export const translations: Record<Language, Translations> = {
  de: {
    nav: {
      dashboard: "Dashboard",
      customers: "Kunden",
      leads: "Leads",
      sales: "Verkauf & Pipeline",
      quotations: "Angebote",
      orders: "Bestellungen",
      projects: "Projekte",
      payments: "Zahlungen",
      services: "Zusatzleistungen",
      employees: "Team & Mitarbeiter",
      auditLogs: "Audit-Protokoll",
      settings: "Einstellungen",
      advancedReports: "Erweiterte Berichte",
      coreWorkspace: "Hauptarbeitsbereich",
      managementSecurity: "Verwaltung & Sicherheit",
      upcomingModules: "Kommende Module",
      soon: "Bald",
      brandSubtitle: "Webdesign & Digitale Lösungen",
    },
    topNav: {
      workspace: "Arbeitsbereich",
      searchPlaceholder: "Suchen...",
      notifications: "Benachrichtigungen",
      adminRole: "Administrator",
      employeeRole: "Mitarbeiter",
      accountRole: "Kontorolle",
      signOut: "Abmelden",
      language: "Sprache",
      switchLanguage: "Sprache wechseln",
    },
    settings: {
      title: "Einstellungen",
      subtitle: "Verwalten Sie Ihre Profilinformationen, Spracheinstellungen, Unternehmensdaten und Sicherheit.",
      tabs: {
        profile: "Mein Profil",
        language: "Sprache & Region",
        company: "Unternehmen",
        security: "Sicherheit",
      },
      profile: {
        title: "Persönliche Daten",
        description: "Aktualisieren Sie Ihren Namen, Ihre Kontaktdaten und berufliche Angaben.",
        fullName: "Vollständiger Name",
        email: "E-Mail-Adresse",
        emailReadOnlyNotice: "Die E-Mail-Adresse ist an Ihr Anmeldekonto gebunden und kann nur von einem Super-Administrator geändert werden.",
        phone: "Telefonnummer",
        phonePlaceholder: "+49 30 12345678",
        jobTitle: "Berufsbezeichnung / Position",
        jobTitlePlaceholder: "z.B. Vertriebsleiter, Webdesigner",
        role: "Rolle im System",
        lastLogin: "Letzte Anmeldung",
        never: "Bisher keine Anmeldung",
        saveButton: "Profil speichern",
        savingButton: "Wird gespeichert...",
        successMessage: "Profil erfolgreich aktualisiert.",
        errorMessage: "Fehler beim Aktualisieren des Profils.",
      },
      languageTab: {
        title: "Sprache & Regionale Einstellungen",
        description: "Wählen Sie Ihre bevorzugte Oberflächensprache und regionale Formatierung.",
        selectLanguage: "Benutzeroberflächen-Sprache",
        germanOption: "Deutsch (Deutschland)",
        germanSub: "Standardoberfläche für den deutschen Standort",
        englishOption: "English (International)",
        englishSub: "Englische Benutzeroberfläche",
        regionalSettings: "Regionale Formatierung (Deutschland)",
        currencyLabel: "Standard-Währung",
        currencyValue: "EUR (€) — Euro",
        localeLabel: "Zahlen- & Währungsformat",
        localeValue: "de-DE (z.B. 1.250,00 €)",
        timezoneLabel: "Zeitzone",
        timezoneValue: "Mitteleuropäische Zeit (Berlin / MEZ, UTC+1)",
        dateFormatLabel: "Datumsformat",
        dateFormatValue: "TT.MM.JJJJ (z.B. 30.11.2026)",
        clientNotice: "Die Einstellungen für Währung und Datumsformat sind auf den Geschäftsbetrieb in Deutschland optimiert.",
      },
      company: {
        title: "Unternehmensdaten",
        description: "Stammdaten für EmanCopys und Kundenkorrespondenz in Deutschland.",
        nameLabel: "Firmenname",
        countryLabel: "Land / Standort",
        countryValue: "Deutschland",
        vatIdLabel: "USt-IdNr. / Steuernummer",
        vatIdPlaceholder: "DE123456789",
        emailLabel: "Offizielle E-Mail",
        phoneLabel: "Zentrale Telefonnummer",
        industryLabel: "Branche",
        industryValue: "Webdesign, Digitale Lösungen & IT-Services",
        saveButton: "Unternehmensdaten speichern",
        savingButton: "Wird gespeichert...",
        successMessage: "Unternehmensdaten erfolgreich gespeichert.",
        adminOnlyNotice: "Unternehmensdaten können ausschließlich von Administratoren bearbeitet werden.",
      },
      security: {
        title: "Passwort & Sicherheit",
        description: "Ändern Sie Ihr Passwort für den sicheren Zugriff auf das EmanCopys CRM.",
        currentPassword: "Aktuelles Passwort",
        newPassword: "Neues Passwort",
        confirmPassword: "Neues Passwort bestätigen",
        requirementsTitle: "Passwortanforderungen:",
        reqLength: "Mindestens 8 Zeichen lang",
        changeButton: "Passwort ändern",
        changingButton: "Wird aktualisiert...",
        successMessage: "Passwort wurde erfolgreich geändert.",
        errorMismatch: "Die neuen Passwörter stimmen nicht überein.",
        errorTooShort: "Das neue Passwort muss mindestens 8 Zeichen lang sein.",
        errorIncorrectCurrent: "Das aktuelle Passwort ist nicht korrekt.",
      },
    },
    common: {
      save: "Speichern",
      saving: "Wird gespeichert...",
      cancel: "Abbrechen",
      edit: "Bearbeiten",
      delete: "Löschen",
      active: "Aktiv",
      inactive: "Inaktiv",
      actions: "Aktionen",
      loading: "Laden...",
      close: "Schließen",
      success: "Erfolg",
      error: "Fehler",
      required: "Erforderlich",
      optional: "Optional",
    },
  },
  en: {
    nav: {
      dashboard: "Dashboard",
      customers: "Customers",
      leads: "Leads",
      sales: "Sales & Pipeline",
      quotations: "Quotations",
      orders: "Orders",
      projects: "Projects",
      payments: "Payments",
      services: "Services",
      employees: "Team & Employees",
      auditLogs: "Audit Trail",
      settings: "Settings",
      advancedReports: "Advanced Reports",
      coreWorkspace: "Core Workspace",
      managementSecurity: "Management & Security",
      upcomingModules: "Upcoming Modules",
      soon: "Soon",
      brandSubtitle: "Web Design & Digital Solutions",
    },
    topNav: {
      workspace: "Workspace",
      searchPlaceholder: "Search...",
      notifications: "Notifications",
      adminRole: "Admin",
      employeeRole: "Employee",
      accountRole: "Account Role",
      signOut: "Sign Out",
      language: "Language",
      switchLanguage: "Switch Language",
    },
    settings: {
      title: "Settings",
      subtitle: "Manage your profile information, language preferences, company details, and security.",
      tabs: {
        profile: "My Profile",
        language: "Language & Region",
        company: "Company",
        security: "Security",
      },
      profile: {
        title: "Personal Information",
        description: "Update your name, contact details, and job information.",
        fullName: "Full Name",
        email: "Email Address",
        emailReadOnlyNotice: "Your email address is linked to your login account and can only be changed by a Super Admin.",
        phone: "Phone Number",
        phonePlaceholder: "+49 30 12345678",
        jobTitle: "Job Title / Position",
        jobTitlePlaceholder: "e.g. Sales Manager, Web Designer",
        role: "System Role",
        lastLogin: "Last Login",
        never: "Never logged in yet",
        saveButton: "Save Profile",
        savingButton: "Saving...",
        successMessage: "Profile updated successfully.",
        errorMessage: "Error updating profile.",
      },
      languageTab: {
        title: "Language & Regional Settings",
        description: "Select your preferred user interface language and regional formatting.",
        selectLanguage: "User Interface Language",
        germanOption: "German (Germany)",
        germanSub: "Default interface for the Germany client",
        englishOption: "English (International)",
        englishSub: "English user interface",
        regionalSettings: "Regional Formatting (Germany)",
        currencyLabel: "Default Currency",
        currencyValue: "EUR (€) — Euro",
        localeLabel: "Number & Currency Locale",
        localeValue: "de-DE (e.g. 1.250,00 €)",
        timezoneLabel: "Timezone",
        timezoneValue: "Central European Time (Berlin / CET, UTC+1)",
        dateFormatLabel: "Date Format",
        dateFormatValue: "DD.MM.YYYY (e.g. 30.11.2026)",
        clientNotice: "Currency and date format settings are optimized for operations in Germany.",
      },
      company: {
        title: "Company Information",
        description: "Master records for EmanCopys and business correspondence in Germany.",
        nameLabel: "Company Name",
        countryLabel: "Country / Location",
        countryValue: "Germany",
        vatIdLabel: "VAT ID / Tax Number",
        vatIdPlaceholder: "DE123456789",
        emailLabel: "Official Email",
        phoneLabel: "Head Office Phone",
        industryLabel: "Industry",
        industryValue: "Web Design, Digital Solutions & IT Services",
        saveButton: "Save Company Details",
        savingButton: "Saving...",
        successMessage: "Company details saved successfully.",
        adminOnlyNotice: "Company details can only be edited by administrators.",
      },
      security: {
        title: "Password & Security",
        description: "Update your password for secure access to the EmanCopys CRM.",
        currentPassword: "Current Password",
        newPassword: "New Password",
        confirmPassword: "Confirm New Password",
        requirementsTitle: "Password requirements:",
        reqLength: "At least 8 characters long",
        changeButton: "Update Password",
        changingButton: "Updating...",
        successMessage: "Password updated successfully.",
        errorMismatch: "New passwords do not match.",
        errorTooShort: "New password must be at least 8 characters long.",
        errorIncorrectCurrent: "Current password is incorrect.",
      },
    },
    common: {
      save: "Save",
      saving: "Saving...",
      cancel: "Cancel",
      edit: "Edit",
      delete: "Delete",
      active: "Active",
      inactive: "Inactive",
      actions: "Actions",
      loading: "Loading...",
      close: "Close",
      success: "Success",
      error: "Error",
      required: "Required",
      optional: "Optional",
    },
  },
};
