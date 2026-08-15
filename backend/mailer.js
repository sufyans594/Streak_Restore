const nodemailer = require('nodemailer');

let transporter = null;

// Initialize mail transporter
async function initTransporter() {
  if (transporter) return transporter;

  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT || 587;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (host && user && pass) {
    console.log(`Configuring custom SMTP mail server: ${host}:${port}`);
    transporter = nodemailer.createTransport({
      host,
      port: parseInt(port),
      secure: parseInt(port) === 465, // True for 465, false for others
      auth: { user, pass }
    });
  } else {
    console.log('No SMTP config found in environment. Bootstrapping Ethereal test mailer...');
    try {
      // Create Ethereal Test Account on the fly
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass
        }
      });
      console.log(`Ethereal Test account registered! Inbox email address: ${testAccount.user}`);
    } catch (error) {
      console.warn('Failed to bootstrap Ethereal mailer:', error.message);
      console.log('Falling back to console-only email dispatcher.');
      transporter = 'CONSOLE_FALLBACK';
    }
  }

  return transporter;
}

/**
 * Sends a security alert notification to the user's email address upon login.
 * 
 * @param {string} toEmail User's email
 */
async function sendLoginAlert(toEmail) {
  const mailTransporter = await initTransporter();
  
  const subject = 'STREAK RESTORE — Login Alert 🔑';
  const textContent = `Hello,\n\nYou have successfully logged into your STREAK RESTORE account at ${new Date().toLocaleString()}.\n\nIf this was not you, please secure your credentials immediately.\n\nBest,\nSTREAK RESTORE Team`;
  const htmlContent = `
    <div style="font-family: 'Space Grotesk', sans-serif; max-width: 500px; margin: 0 auto; padding: 40px; border: 4px solid #111; background-color: #FAF9F6; box-shadow: 10px 10px 0 #111;">
      <h2 style="font-family: 'Syne', sans-serif; text-transform: uppercase; font-size: 24px; border-bottom: 4px solid #111; padding-bottom: 15px; margin-top: 0;">
        STREAK RESTORE
      </h2>
      <p style="font-size: 16px; line-height: 1.5; color: #111;">
        Hello,
      </p>
      <div style="background-color: #FFFC00; border: 3px solid #111; padding: 20px; box-shadow: 4px 4px 0 #111; margin: 25px 0; font-weight: bold;">
        🔑 SECURITY NOTICE: You have successfully logged into your account.
      </div>
      <p style="font-size: 14px; color: #666; line-height: 1.5;">
        Time: ${new Date().toLocaleString('en-US', { timeZoneName: 'short' })}
      </p>
      <p style="font-size: 14px; color: #111; line-height: 1.5; margin-top: 30px; border-top: 2px dashed rgba(17,17,17,0.2); padding-top: 20px;">
        If this was not you, please verify your session logs.
      </p>
    </div>
  `;

  if (mailTransporter === 'CONSOLE_FALLBACK') {
    console.log('\n==================================================');
    console.log(`[MAIL BOX ALERT SENT TO ${toEmail}]`);
    console.log(`Subject: ${subject}`);
    console.log(textContent);
    console.log('==================================================\n');
    return true;
  }

  try {
    const info = await mailTransporter.sendMail({
      from: '"Streak Restore" <no-reply@streakrestore.com>',
      to: toEmail,
      subject,
      text: textContent,
      html: htmlContent
    });

    console.log(`Login alert dispatched successfully to: ${toEmail}`);
    
    // If Ethereal test inbox is being used, log the message preview URL
    const testUrl = nodemailer.getTestMessageUrl(info);
    if (testUrl) {
      console.log('\n==================================================');
      console.log(`📧 VIEW SENT ALERT EMAIL ONLINE:`);
      console.log(`👉 ${testUrl}`);
      console.log('==================================================\n');
    }
    return true;
  } catch (error) {
    console.error('Nodemailer dispatch failure:', error.message);
    // Print fallback logs anyway
    console.log('\n==================================================');
    console.log(`[MAIL BOX ALERT PRINT FALLBACK TO ${toEmail}]`);
    console.log(textContent);
    console.log('==================================================\n');
    return false;
  }
}

async function sendWelcomeEmail(toEmail, firstName, lastName) {
  const mailTransporter = await initTransporter();
  
  const nameLabel = `${firstName} ${lastName}`.trim() || 'User';
  const subject = 'Welcome to STREAK RESTORE! 🎉';
  const textContent = `Hello ${nameLabel},\n\nWelcome to STREAK RESTORE! Your account has been successfully created under email: ${toEmail}.\n\nYou can now save your Snapchat details once and restore streaks with any friend in one click.\n\nBest,\nSTREAK RESTORE Team`;
  const htmlContent = `
    <div style="font-family: 'Space Grotesk', sans-serif; max-width: 500px; margin: 0 auto; padding: 40px; border: 4px solid #111; background-color: #FAF9F6; box-shadow: 10px 10px 0 #111;">
      <h2 style="font-family: 'Syne', sans-serif; text-transform: uppercase; font-size: 24px; border-bottom: 4px solid #111; padding-bottom: 15px; margin-top: 0;">
        STREAK RESTORE
      </h2>
      <p style="font-size: 16px; line-height: 1.5; color: #111;">
        Hello <strong>${nameLabel}</strong>,
      </p>
      <div style="background-color: #FFFC00; border: 3px solid #111; padding: 20px; box-shadow: 4px 4px 0 #111; margin: 25px 0; font-weight: bold; font-size: 16px;">
        🎉 WELCOME: Your account has been successfully created!
      </div>
      <p style="font-size: 14px; color: #111; line-height: 1.5;">
        Registered Email: <strong>${toEmail}</strong>
      </p>
      <p style="font-size: 14px; color: #666; line-height: 1.5; margin-top: 30px; border-top: 2px dashed rgba(17,17,17,0.2); padding-top: 20px;">
        Start saving your snapchat details and friends list inside the dashboard.
      </p>
    </div>
  `;

  if (mailTransporter === 'CONSOLE_FALLBACK') {
    console.log('\n==================================================');
    console.log(`[WELCOME EMAIL SENT TO ${toEmail}]`);
    console.log(`Subject: ${subject}`);
    console.log(textContent);
    console.log('==================================================\n');
    return true;
  }

  try {
    const info = await mailTransporter.sendMail({
      from: '"Streak Restore" <no-reply@streakrestore.com>',
      to: toEmail,
      subject,
      text: textContent,
      html: htmlContent
    });

    console.log(`Welcome email dispatched successfully to: ${toEmail}`);
    
    const testUrl = nodemailer.getTestMessageUrl(info);
    if (testUrl) {
      console.log('\n==================================================');
      console.log(`📧 VIEW WELCOME EMAIL ONLINE:`);
      console.log(`👉 ${testUrl}`);
      console.log('==================================================\n');
    }
    return true;
  } catch (error) {
    console.error('Welcome email dispatch failure:', error.message);
    console.log('\n==================================================');
    console.log(`[WELCOME EMAIL PRINT FALLBACK TO ${toEmail}]`);
    console.log(textContent);
    console.log('==================================================\n');
    return false;
  }
}

module.exports = {
  sendLoginAlert,
  sendWelcomeEmail
};
