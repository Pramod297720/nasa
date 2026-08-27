// services/mailService.js

import nodemailer from "nodemailer";
import dotenv from "dotenv";
dotenv.config();

const EMAIL_USER = String(process.env.EMAIL_USER || "").trim();
const EMAIL_PASS = String(process.env.EMAIL_PASS || "").replace(/\s+/g, "");
const SMTP_HOST = String(process.env.SMTP_HOST || "smtp.gmail.com").trim();
const SMTP_PORT = Number.parseInt(process.env.SMTP_PORT || "587", 10);

const assertMailConfiguration = () => {
  if (!EMAIL_USER || !EMAIL_PASS) {
    throw new Error(
      "Email is not configured. Set EMAIL_USER and EMAIL_PASS in the backend environment.",
    );
  }
};

const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: SMTP_PORT,
  secure: SMTP_PORT === 465,
  auth: {
    user: EMAIL_USER,
    pass: EMAIL_PASS,
  },
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 15000,
});

export const verifyMailConfiguration = async () => {
  assertMailConfiguration();
  await transporter.verify();
};

const sendMail = async (mailOptions) => {
  assertMailConfiguration();
  return transporter.sendMail(mailOptions);
};
export const sendVerificationEmailService = async (email, verificationLink) => {
  console.log('Preparing to send verification email to:', email);
  const mailOptions = {
    from: EMAIL_USER,
    to: email,
    subject: "Email Verification",
    html: `
  <!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Email Verification</title>
  </head>
  <body style="margin:0; padding:0; font-family: Arial, sans-serif; background-color:#f4f6f8; color:#333;">
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
      <tr>
        <td align="center" style="padding:40px 0;">
          <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="600" style="background:#ffffff; border-radius:8px; box-shadow:0 2px 6px rgba(0,0,0,0.1); overflow:hidden;">
            
            <!-- Header -->
            <tr>
              <td align="center" style="background:#4f46e5; padding:20px;">
                <h1 style="margin:0; font-size:24px; color:#ffffff; font-weight:600;">Verify Your Email</h1>
              </td>
            </tr>
            
            <!-- Body -->
            <tr>
              <td style="padding:30px; text-align:left;">
                <p style="font-size:16px; margin:0 0 15px;">Hi there,</p>
                <p style="font-size:16px; margin:0 0 25px;">
                  Thanks for signing up! Please confirm your email address by clicking the button below.
                </p>
                <table role="presentation" border="0" cellspacing="0" cellpadding="0" align="center" style="margin:20px auto;">
                  <tr>
                    <td align="center" bgcolor="#4f46e5" style="border-radius:6px;">
                      <a href="${verificationLink}" target="_blank" 
                        style="display:inline-block; padding:12px 24px; font-size:16px; color:#ffffff; text-decoration:none; border-radius:6px; font-weight:600;">
                        Verify Email
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="font-size:14px; color:#666; margin-top:20px;">
                  If the button doesn’t work, copy and paste this link into your browser:
                </p>
                <p style="word-break:break-all; font-size:14px; color:#4f46e5; margin-top:5px;">
                  ${verificationLink}
                </p>
              </td>
            </tr>
            
            <!-- Footer -->
            <tr>
              <td align="center" style="background:#f4f6f8; padding:15px; font-size:12px; color:#999;">
                <p style="margin:0;">If you didn’t create an account, you can safely ignore this email.</p>
              </td>
            </tr>
            
          </table>
        </td>
      </tr>
    </table>
  </body>
  </html>
  `
  };


  try {
    await sendMail(mailOptions);
    console.log('Verification email sent successfully');
  } catch (error) {
    console.error('Error sending verification email:', error);
    throw error;
  }
}

export const sendPasswordResetEmailService = async (email, resetLink) => {

  const mailOptions = {
    from: EMAIL_USER,
    to: email,
    subject: "Password Reset Request",
    html: `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Password Reset</title>
    </head>
    <body style="margin:0; padding:0; font-family: Arial, sans-serif; background-color:#f4f6f8; color:#333;">
      <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
        <tr>
          <td align="center" style="padding:40px 0;">
            <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="600" style="background:#ffffff; border-radius:8px; box-shadow:0 2px 6px rgba(0,0,0,0.1); overflow:hidden;">
              
              <!-- Header -->
              <tr>
                <td align="center" style="background:#e11d48; padding:20px;">
                  <h1 style="margin:0; font-size:24px; color:#ffffff; font-weight:600;">Password Reset</h1>
                </td>
              </tr>
              
              <!-- Body -->
              <tr>
                <td style="padding:30px; text-align:left;">
                  <p style="font-size:16px; margin:0 0 15px;">Hi there,</p>
                  <p style="font-size:16px; margin:0 0 25px;">
                    We received a request to reset your password. Click the button below to choose a new one. 
                  </p>
                  <table role="presentation" border="0" cellspacing="0" cellpadding="0" align="center" style="margin:20px auto;">
                    <tr>
                      <td align="center" bgcolor="#e11d48" style="border-radius:6px;">
                        <a href="${resetLink}" target="_blank" 
                          style="display:inline-block; padding:12px 24px; font-size:16px; color:#ffffff; text-decoration:none; border-radius:6px; font-weight:600;">
                          Reset Password
                        </a>
                      </td>
                    </tr>
                  </table>
                  <p style="font-size:14px; color:#666; margin-top:20px;">
                    If the button doesn’t work, copy and paste this link into your browser:
                  </p>
                  <p style="word-break:break-all; font-size:14px; color:#e11d48; margin-top:5px;">
                    ${resetLink}
                  </p>
                  <p style="font-size:14px; color:#666; margin-top:25px;">
                    If you did not request a password reset, you can safely ignore this email.
                  </p>
                </td>
              </tr>
              
              <!-- Footer -->
              <tr>
                <td align="center" style="background:#f4f6f8; padding:15px; font-size:12px; color:#999;">
                  <p style="margin:0;">© ${new Date().getFullYear()} YourApp. All rights reserved.</p>
                </td>
              </tr>
              
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
    `
  };

  try {
    await sendMail(mailOptions);
    console.log('Password reset email sent successfully');
  } catch (error) {
    console.error('Error sending password reset email:', error);
    throw error;
  }
}
export const sendWelcomeEmailService = async (email, name) => {
  const mailOptions = {
    from: EMAIL_USER,
    to: email,
    subject: 'Welcome to Nasa E-Commerse',
    html: `<p>Dear ${name},</p>
               <p>Welcome to Nasa E-Commerse! We are excited to have you on board.</p>
               <p>Best regards,<br/>Nasa E-Commerse Team</p>`,
  };

  try {
    await sendMail(mailOptions);
    console.log('Welcome email sent successfully');
  } catch (error) {
    console.error('Error sending welcome email:', error);
  }
}

/** 
* @param {Object} vendor - Vendor object containing vendor details.
* @param {String} status - 'approved' or 'rejected'.
* @param {String} documentType - Type of document (e.g., 'Registration Certificate', 'Tax Document').
* @param {String} rejectionReason - Optional reason if status is 'rejected'.
*/
export const sendVendorDocumentApprovalEmailService = async ({ vendor, status, documentType, rejectionReason = null }) => {
  const isApproved = status === 'approved';
  const statusColor = isApproved ? '#10b981' : '#ef4444';
  const statusText = isApproved ? 'Approved' : 'Rejected';

  const mailOptions = {
    from: EMAIL_USER,
    to: vendor.vendorEmail,
    subject: `Document ${statusText} - ${documentType}`,
    html: `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Document ${statusText}</title>
    </head>
    <body style="margin:0; padding:0; font-family: Arial, sans-serif; background-color:#f4f6f8; color:#333;">
      <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
        <tr>
          <td align="center" style="padding:40px 0;">
            <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="600" style="background:#ffffff; border-radius:8px; box-shadow:0 2px 6px rgba(0,0,0,0.1); overflow:hidden;">
              
              <!-- Header -->
              <tr>
                <td align="center" style="background:${statusColor}; padding:20px;">
                  <h1 style="margin:0; font-size:24px; color:#ffffff; font-weight:600;">Document ${statusText}</h1>
                </td>
              </tr>
              
              <!-- Body -->
              <tr>
                <td style="padding:30px; text-align:left;">
                  <p style="font-size:16px; margin:0 0 15px;">Dear ${vendor.vendorName},</p>
                  <p style="font-size:16px; margin:0 0 25px;">
                    Your document "<strong>${documentType}</strong>" has been <strong>${statusText.toLowerCase()}</strong>.
                  </p>
                  
                  ${isApproved ? `
                    <div style="background:#ecfdf5; border-left:4px solid #10b981; padding:15px; margin:20px 0; border-radius:4px;">
                      <p style="margin:0; font-size:14px; color:#065f46;">
                        ✓ Your document has been successfully verified and approved.
                      </p>
                    </div>
                    <p style="font-size:16px; margin:20px 0;">
                      You can now proceed with your vendor operations. Thank you for providing the required documentation.
                    </p>
                  ` : `
                    <div style="background:#fef2f2; border-left:4px solid #ef4444; padding:15px; margin:20px 0; border-radius:4px;">
                      <p style="margin:0 0 10px; font-size:14px; color:#991b1b; font-weight:600;">
                        ✗ Your document was rejected for the following reason:
                      </p>
                      <p style="margin:0; font-size:14px; color:#991b1b;">
                        ${rejectionReason || 'Document does not meet the requirements.'}
                      </p>
                    </div>
                    <p style="font-size:16px; margin:20px 0;">
                      Please review the feedback and upload a corrected document through your vendor dashboard.
                    </p>
                  `}
                  
                  <table role="presentation" border="0" cellspacing="0" cellpadding="0" align="center" style="margin:30px auto;">
                    <tr>
                      <td align="center" bgcolor="${statusColor}" style="border-radius:6px;">
                        <a href="${process.env.FRONTEND_URL || 'https://Nasa nepal.com'}/vendor/documents" target="_blank" 
                          style="display:inline-block; padding:12px 24px; font-size:16px; color:#ffffff; text-decoration:none; border-radius:6px; font-weight:600;">
                          View Dashboard
                        </a>
                      </td>
                    </tr>
                  </table>
                  
                  <p style="font-size:14px; color:#666; margin-top:25px;">
                    If you have any questions, please contact our support team.
                  </p>
                </td>
              </tr>
              
              <!-- Footer -->
              <tr>
                <td align="center" style="background:#f4f6f8; padding:15px; font-size:12px; color:#999;">
                  <p style="margin:0;">© ${new Date().getFullYear()} Nasa E-Commerse. All rights reserved.</p>
                </td>
              </tr>
              
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
    `
  };

  try {
    await sendMail(mailOptions);
    console.log(`Vendor document ${status} email sent successfully to ${vendor.vendorEmail}`);
  } catch (error) {
    console.error('Error sending vendor document approval email:', error);
    throw error;
  }
};
