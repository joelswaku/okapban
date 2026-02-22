// utils/emails.js
import transporter from "./mailer.js";
import {
  WELCOME_EMAIL_TEMPLATE,
  PASSWORD_RESET_CODE_TEMPLATE,
  PASSWORD_RESET_CONFIRMATION_TEMPLATE,
  VERIFICATION_EMAIL_TEMPLATE,
  NEW_DEVICE_LOGIN_TEMPLATE,
  SUSPICIOUS_ACTIVITY_TEMPLATE,
} from "./emailTemplates.js";

const FROM_EMAIL = process.env.SENDER_EMAIL;
const BRAND_NAME = "lakenah";

// Simple mapping country -> language
const getLangFromCountry = (countryCode) => {
  if (!countryCode) return "en";

  const cc = countryCode.toUpperCase();
  // tu peux élargir la liste si tu veux
  if (["CD", "FR", "BE", "CH", "CA", "CF", "CG"].includes(cc)) {
    return "fr";
  }
  return "en";
};

// ✅ Welcome email (after email verified)
export const sendWelcomeEmail = async (to, nameOrEmail, countryCode) => {
  const lang = getLangFromCountry(countryCode);
  const html = WELCOME_EMAIL_TEMPLATE(nameOrEmail || to, lang);

  const subject =
    lang === "fr"
      ? "Bienvenue chez Okapi Bank"
      : "Welcome to Okapi Bank";

  const mailOptions = {
    from: `"${BRAND_NAME}" <${FROM_EMAIL}>`,
    to,
    subject,
    html,
  };

  return transporter.sendMail(mailOptions);
};

// ✅ OTP / verification email
export const sendVerificationEmail = async (
  to,
  code,
  nameOrEmail,
  countryCode
) => {
  const lang = getLangFromCountry(countryCode);
  const html = VERIFICATION_EMAIL_TEMPLATE(code, nameOrEmail || to, lang);

  const subject =
    lang === "fr"
      ? "Code de vérification Okapi Bank"
      : "Verify your Okapi account";

  const mailOptions = {
    from: `"${BRAND_NAME}" <${FROM_EMAIL}>`,
    to,
    subject,
    html,
  };

  return transporter.sendMail(mailOptions);
};

// ✅ Password reset email with link
export const sendPasswordResetEmail = async (to, resetUrl, countryCode) => {
  const lang = getLangFromCountry(countryCode);
  const html = PASSWORD_RESET_CODE_TEMPLATE(resetUrl, lang);

  const subject =
    lang === "fr"
      ? "Réinitialisation de votre mot de passe Okapi"
      : "Reset your Okapi password";

  const mailOptions = {
    from: `"${BRAND_NAME}" <${FROM_EMAIL}>`,
    to,
    subject,
    html,
  };

  return transporter.sendMail(mailOptions);
};
export async function sendPasswordResetEmailAdmin(email, resetUrl, country = "CD") {
  const isFrenchCountry =
    !country ||
    ["CD", "FR", "BE", "LU", "CH"].includes(String(country).toUpperCase());

  const subject = isFrenchCountry
    ? "Okapi – Créez ou réinitialisez votre mot de passe"
    : "Okapi – Set or reset your password";

  const greeting = isFrenchCountry ? "Bonjour," : "Hi,";

  const intro = isFrenchCountry
    ? `
      Vous recevez cet email parce que :
      <ul>
        <li>vous avez demandé à définir ou réinitialiser le mot de passe de votre compte Okapi,</li>
        <li>ou bien un conseiller Okapi vient de créer un compte pour vous.</li>
      </ul>
    `
    : `
      You’re receiving this email because:
      <ul>
        <li>you requested to set or reset your Okapi account password,</li>
        <li>or a bank staff member has just opened an Okapi account on your behalf.</li>
      </ul>
    `;

  const buttonLabel = isFrenchCountry
    ? "Choisir mon mot de passe"
    : "Set my password";

  const expiryText = isFrenchCountry
    ? "Ce lien est valable pendant 48 heures. Passé ce délai, vous pourrez demander un nouveau lien depuis l’écran « Mot de passe oublié »."
    : "This link is valid for 48 hours. After that, you can request a new link from the “Forgot password” screen.";

  const ignoreText = isFrenchCountry
    ? "Si vous n’êtes pas à l’origine de cette demande, vous pouvez ignorer cet email."
    : "If you didn’t request this, you can safely ignore this email.";

  const html = `
    <div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 540px; margin: 0 auto; padding: 24px; background: #f5f7fb;">
      <h1 style="color:#1f2937; font-size: 20px; margin-bottom: 16px;">Okapi Bank</h1>
      <p style="font-size: 15px; color:#111827; margin-bottom: 8px;">${greeting}</p>

      <div style="font-size: 14px; color:#374151; line-height:1.6; margin-bottom: 16px;">
        ${intro}
      </div>

      <div style="text-align:center; margin: 24px 0;">
        <a href="${resetUrl}"
           style="display:inline-block; padding: 12px 24px; background:#10b981; color:#ffffff; text-decoration:none; border-radius:999px; font-weight:600;">
          ${buttonLabel}
        </a>
      </div>

      <p style="font-size: 13px; color:#4b5563; line-height:1.6; margin-bottom: 12px;">
        ${expiryText}
      </p>

      <p style="font-size: 13px; color:#6b7280; line-height:1.6;">
        ${ignoreText}
      </p>

      <p style="font-size: 12px; color:#9ca3af; margin-top: 24px;">
        © ${new Date().getFullYear()} Okapi Bank – Tous droits réservés.
      </p>
    </div>
  `;

  const text = isFrenchCountry
    ? `Okapi – Créez ou réinitialisez votre mot de passe.\n\nLien : ${resetUrl}\n\nCe lien est valable 48 heures.`
    : `Okapi – Set or reset your password.\n\nLink: ${resetUrl}\n\nThis link is valid for 48 hours.`;

  // 👇 keep your existing transporter + from address
  await transporter.sendMail({
    to: email,
    from: process.env.SENDER_EMAIL,
    subject,
    text,
    html,
  });
}


// ✅ Password reset: confirmation email
export const sendPasswordResetConfirmationEmail = async (
  to,
  nameOrEmail,
  countryCode
) => {
  const lang = getLangFromCountry(countryCode);
  const html = PASSWORD_RESET_CONFIRMATION_TEMPLATE(nameOrEmail || to, lang);

  const subject =
    lang === "fr"
      ? "Votre mot de passe Okapi a été réinitialisé"
      : "Your Okapi password has been reset";

  const mailOptions = {
    from: `"${BRAND_NAME}" <${FROM_EMAIL}>`,
    to,
    subject,
    html,
  };

  return transporter.sendMail(mailOptions);
};
// ✅ New device login
export const sendNewDeviceLoginEmail = async (
  to,
  nameOrEmail,
  countryCode,
  deviceInfo
) => {
  const lang = getLangFromCountry(countryCode);
  const html = NEW_DEVICE_LOGIN_TEMPLATE(nameOrEmail || to, deviceInfo, lang);

  const subject =
    lang === "fr"
      ? "Nouvelle connexion à votre compte Okapi"
      : "New login to your Okapi account";

  const mailOptions = {
    from: `"${BRAND_NAME}" <${FROM_EMAIL}>`,
    to,
    subject,
    html,
  };

  return transporter.sendMail(mailOptions);
};

// ✅ Suspicious activity (e.g. account locked)
export const sendSuspiciousActivityEmail = async (
  to,
  nameOrEmail,
  countryCode,
  reason
) => {
  const lang = getLangFromCountry(countryCode);
  const html = SUSPICIOUS_ACTIVITY_TEMPLATE(nameOrEmail || to, reason, lang);

  const subject =
    lang === "fr"
      ? "Activité suspecte sur votre compte Okapi"
      : "Suspicious activity on your Okapi account";

  const mailOptions = {
    from: `"${BRAND_NAME}" <${FROM_EMAIL}>`,
    to,
    subject,
    html,
  };

  return transporter.sendMail(mailOptions);
};


/**
 * Notify customer that their profile was updated by staff.
 * They also get a link to the "forgot password" page to change password.
 */
export async function sendProfileUpdatedEmail({ to, firstName, securityUrl }) {
  if (!to) return;

  const safeName = firstName || "Customer";
  const url =
    securityUrl || `${CLIENT_ORIGIN}/forgot-password`; // your existing route

  const html = `
    <p>Hi ${safeName},</p>
    <p>Your profile information on <strong>Okapi Bank</strong> was recently updated by our staff.</p>
    <p>If you requested this change, no further action is needed.</p>
    <p>If you <strong>did not</strong> request this change, please secure your account immediately by updating your password:</p>
    <p><a href="${url}" style="display:inline-block;padding:10px 16px;background:#057A55;color:#ffffff;text-decoration:none;border-radius:6px;">Change my password</a></p>
    <p>If the button doesn’t work, copy and paste this link into your browser:</p>
    <p>${url}</p>
    <p>Best regards,<br/>Okapi Bank Security Team</p>
  `;

  await transporter.sendMail({
    from: process.env.SENDER_EMAIL,
    to,
    subject: "Your Okapi Bank profile was updated",
    html,
  });
}

