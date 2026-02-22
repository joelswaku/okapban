// utils/emailTemplates.js

const getGreetingName = (nameOrEmail) =>
  nameOrEmail || "there";

/**
 * lang = 'fr' or 'en'
 */
export const WELCOME_EMAIL_TEMPLATE = (nameOrEmail, lang = "en") => {
  const name = getGreetingName(nameOrEmail);

  if (lang === "fr") {
    return `
      <div style="font-family:Arial, sans-serif;max-width:480px;margin:0 auto;">
        <h2 style="color:#0b8f5d;">Bienvenue chez Okapi Bank 🐆</h2>
        <p>Bonjour ${name},</p>
        <p>Merci d'avoir créé un compte chez Okapi Bank. Votre compte est maintenant actif et votre e-mail est vérifié.</p>
        <p>Vous pouvez maintenant vous connecter, consulter vos comptes, effectuer des transferts et compléter votre KYC.</p>
        <p style="margin-top:24px;">Cordialement,<br/>L'équipe Okapi Bank</p>
      </div>
    `;
  }

  // English (default)
  return `
    <div style="font-family:Arial, sans-serif;max-width:480px;margin:0 auto;">
      <h2 style="color:#0b8f5d;">Welcome to Okapi Bank 🐆</h2>
      <p>Hi ${name},</p>
      <p>Thanks for joining Okapi Bank. Your account has been created and your email is now verified.</p>
      <p>You can now sign in, explore your accounts, send transfers and complete your KYC.</p>
      <p style="margin-top:24px;">Best regards,<br/>The Okapi Bank team</p>
    </div>
  `;
};

export const VERIFICATION_EMAIL_TEMPLATE = (
  verificationCode,
  nameOrEmail,
  lang = "en"
) => {
  const name = getGreetingName(nameOrEmail);

  if (lang === "fr") {
    return `
      <div style="font-family:Arial, sans-serif;max-width:480px;margin:0 auto;">
        <h2 style="color:#0b8f5d;">Vérifiez votre compte Okapi</h2>
        <p>Bonjour ${name},</p>
        <p>Votre code de vérification est&nbsp;:</p>
        <p style="font-size:26px;font-weight:bold;letter-spacing:4px;margin:16px 0;">
          ${verificationCode}
        </p>
        <p>Ce code expire dans 15 minutes.</p>
        <p style="margin-top:24px;">Si vous n'êtes pas à l'origine de cette demande, ignorez simplement cet e-mail.</p>
      </div>
    `;
  }

  return `
    <div style="font-family:Arial, sans-serif;max-width:480px;margin:0 auto;">
      <h2 style="color:#0b8f5d;">Verify your Okapi account</h2>
      <p>Hi ${name},</p>
      <p>Your verification code is:</p>
      <p style="font-size:26px;font-weight:bold;letter-spacing:4px;margin:16px 0;">
        ${verificationCode}
      </p>
      <p>This code expires in 15 minutes.</p>
      <p style="margin-top:24px;">If you did not sign up, you can ignore this email.</p>
    </div>
  `;
};

export const PASSWORD_RESET_CODE_TEMPLATE = (resetUrl, lang = "en") => {
  if (lang === "fr") {
    return `
      <div style="font-family:Arial, sans-serif;max-width:480px;margin:0 auto;">
        <h2 style="color:#0b8f5d;">Réinitialiser votre mot de passe Okapi</h2>
        <p>Nous avons reçu une demande de réinitialisation de votre mot de passe.</p>
        <p>Cliquez sur le bouton ci-dessous pour choisir un nouveau mot de passe :</p>
        <p style="margin:20px 0;">
          <a href="${resetUrl}"
             style="display:inline-block;padding:10px 20px;background:#0b8f5d;
                    color:#fff;text-decoration:none;border-radius:6px;">
            Réinitialiser le mot de passe
          </a>
        </p>
        <p>Ce lien expire dans 1 heure.</p>
        <p>Si vous n'êtes pas à l'origine de cette demande, vous pouvez ignorer cet e-mail.</p>
      </div>
    `;
  }

  return `
    <div style="font-family:Arial, sans-serif;max-width:480px;margin:0 auto;">
      <h2 style="color:#0b8f5d;">Reset your Okapi password</h2>
      <p>We received a request to reset your password.</p>
      <p>Click the button below to choose a new password:</p>
      <p style="margin:20px 0;">
        <a href="${resetUrl}"
           style="display:inline-block;padding:10px 20px;background:#0b8f5d;
                  color:#fff;text-decoration:none;border-radius:6px;">
          Reset password
        </a>
      </p>
      <p>This link expires in 1 hour.</p>
      <p>If you did not request this, you can safely ignore this email.</p>
    </div>
  `;
};

export const PASSWORD_RESET_CONFIRMATION_TEMPLATE = (
  nameOrEmail,
  lang = "en"
) => {
  const name = getGreetingName(nameOrEmail);

  if (lang === "fr") {
    return `
      <div style="font-family:Arial, sans-serif;max-width:480px;margin:0 auto;">
        <h2 style="color:#0b8f5d;">Votre mot de passe a été réinitialisé</h2>
        <p>Bonjour ${name},</p>
        <p>Ceci est une confirmation que votre mot de passe Okapi Bank a bien été modifié.</p>
        <p>Si vous n'êtes pas à l'origine de cette action, contactez immédiatement notre support.</p>
        <p style="margin-top:24px;">Cordialement,<br/>L'équipe Okapi Bank</p>
      </div>
    `;
  }

  return `
    <div style="font-family:Arial, sans-serif;max-width:480px;margin:0 auto;">
      <h2 style="color:#0b8f5d;">Your password has been reset</h2>
      <p>Hi ${name},</p>
      <p>This is a confirmation that your Okapi Bank password was successfully changed.</p>
      <p>If you did not make this change, please contact support immediately.</p>
      <p style="margin-top:24px;">Best regards,<br/>The Okapi Bank team</p>
    </div>
  `;
};
// New device login
export const NEW_DEVICE_LOGIN_TEMPLATE = (
  nameOrEmail,
  deviceInfo,
  lang = "en"
) => {
  const name = nameOrEmail || "there";
  const { ipAddress, userAgent, timeText } = deviceInfo;

  if (lang === "fr") {
    return `
      <div style="font-family:Arial, sans-serif;max-width:480px;margin:0 auto;">
        <h2 style="color:#0b8f5d;">Nouvelle connexion à votre compte Okapi</h2>
        <p>Bonjour ${name},</p>
        <p>Une connexion à votre compte Okapi Bank vient d'avoir lieu depuis un nouvel appareil.</p>
        <ul>
          <li><strong>Adresse IP&nbsp;:</strong> ${ipAddress || "inconnue"}</li>
          <li><strong>Appareil / Navigateur&nbsp;:</strong> ${userAgent || "inconnu"}</li>
          <li><strong>Date / heure&nbsp;:</strong> ${timeText}</li>
        </ul>
        <p>Si c'était bien vous, vous pouvez ignorer cet e-mail.</p>
        <p>Si vous ne reconnaissez pas cette activité, changez immédiatement votre mot de passe et contactez notre support.</p>
        <p style="margin-top:24px;">Cordialement,<br/>L'équipe Okapi Bank</p>
      </div>
    `;
  }

  return `
    <div style="font-family:Arial, sans-serif;max-width:480px;margin:0 auto;">
      <h2 style="color:#0b8f5d;">New login to your Okapi account</h2>
      <p>Hi ${name},</p>
      <p>A login to your Okapi Bank account just happened from a new device.</p>
      <ul>
        <li><strong>IP address:</strong> ${ipAddress || "unknown"}</li>
        <li><strong>Device / Browser:</strong> ${userAgent || "unknown"}</li>
        <li><strong>Date / time:</strong> ${timeText}</li>
      </ul>
      <p>If this was you, you can safely ignore this email.</p>
      <p>If you do not recognize this activity, please change your password immediately and contact our support.</p>
      <p style="margin-top:24px;">Best regards,<br/>The Okapi Bank team</p>
    </div>
  `;
};

// Suspicious activity / account locked
export const SUSPICIOUS_ACTIVITY_TEMPLATE = (
  nameOrEmail,
  reason,
  lang = "en"
) => {
  const name = nameOrEmail || "there";

  if (lang === "fr") {
    return `
      <div style="font-family:Arial, sans-serif;max-width:480px;margin:0 auto;">
        <h2 style="color:#0b8f5d;">Activité suspecte sur votre compte</h2>
        <p>Bonjour ${name},</p>
        <p>Nous avons détecté une activité inhabituelle sur votre compte Okapi Bank.</p>
        ${
          reason === "account_locked"
            ? "<p>Votre compte a été temporairement verrouillé en raison de plusieurs tentatives de connexion échouées.</p>"
            : ""
        }
        <p>Si vous êtes à l'origine de ces tentatives, vous pourrez réessayer plus tard.</p>
        <p>Si vous ne reconnaissez pas cette activité, nous vous recommandons de réinitialiser votre mot de passe dès que possible.</p>
        <p style="margin-top:24px;">Cordialement,<br/>L'équipe Okapi Bank</p>
      </div>
    `;
  }

  return `
    <div style="font-family:Arial, sans-serif;max-width:480px;margin:0 auto;">
      <h2 style="color:#0b8f5d;">Suspicious activity on your account</h2>
      <p>Hi ${name},</p>
      <p>We detected unusual activity on your Okapi Bank account.</p>
      ${
        reason === "account_locked"
          ? "<p>Your account has been temporarily locked due to multiple failed login attempts.</p>"
          : ""
      }
      <p>If these attempts were made by you, you can try again later.</p>
      <p>If you do not recognize this activity, we recommend resetting your password as soon as possible.</p>
      <p style="margin-top:24px;">Best regards,<br/>The Okapi Bank team</p>
    </div>
  `;
};
