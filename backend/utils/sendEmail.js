const nodemailer = require('nodemailer');

const sendEmail = async (to, subject, text) => {

  const transporter = nodemailer.createTransport({
    host: 'smtp-relay.brevo.com',
    port: 587,
    secure: false,
    auth: {
      user: process.env.BREVO_SMTP_USER,
      pass: process.env.BREVO_SMTP_PASS
    }
  });

  try {
    await transporter.verify();
    console.log('✅ Brevo SMTP connection successful');

    await transporter.sendMail({
      from: `"Civic Tech" <patilrishi316@gmail.com>`,
      to,
      subject,
      text
    });

    console.log('✅ Email sent successfully');

  } catch (error) {
    console.log('❌ SMTP ERROR:', error);
    throw error;
  }
};

module.exports = sendEmail;