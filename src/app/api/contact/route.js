// app/api/contact/route.js (Server Component)
import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

const MAX_LENGTHS = { name: 100, email: 254, subject: 200, message: 5000 };

// A single plain address: no spaces, lists, groups or display names
const EMAIL_PATTERN = /^[^\s@<>()\[\]\\,;:"]+@[^\s@<>()\[\]\\,;:"]+\.[^\s@<>()\[\]\\,;:"]+$/;

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

function isValidField(value, maxLength) {
  return typeof value === 'string' && value.trim() !== '' && value.length <= maxLength;
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    const { name, email, subject, message, referralCode, turnstileToken } = body ?? {};

    // Honeypot: only bots fill the hidden field, so report success and send nothing
    if (referralCode) {
      return NextResponse.json(
        { message: 'Email sent successfully!' },
        { status: 200 }
      );
    }

    // Validation
    const fields = { name, email, subject, message };
    const isValid = Object.entries(MAX_LENGTHS).every(
      ([key, maxLength]) => isValidField(fields[key], maxLength)
    ) && EMAIL_PATTERN.test(email);

    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid or missing fields' },
        { status: 400 }
      );
    }

    // Cloudflare Turnstile verification
    if (typeof turnstileToken !== 'string' || !turnstileToken) {
      return NextResponse.json(
        { error: 'Please complete the verification check' },
        { status: 400 }
      );
    }

    const secretKey = process.env.TURNSTILE_SECRET_KEY;
    if (!secretKey) {
      console.error('Missing TURNSTILE_SECRET_KEY environment variable');
      return NextResponse.json(
        { error: 'Server verification is not configured' },
        { status: 500 }
      );
    }

    const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim();
    const verifyBody = new URLSearchParams({
      secret: secretKey,
      response: turnstileToken,
      ...(ip ? { remoteip: ip } : {}),
    });

    const verifyRes = await fetch(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        body: verifyBody,
      }
    );
    const verifyData = await verifyRes.json().catch(() => null);

    if (!verifyRes.ok || !verifyData?.success) {
      return NextResponse.json(
        { error: 'Verification failed. Please try again.' },
        { status: 400 }
      );
    }

    // Create transporter - CORRECT Outlook settings
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT) || 587,
      secure: false, // ← MUST BE FALSE for port 587
      requireTLS: true, // ← IMPORTANT for Outlook
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    // Email options
    const mailOptions = {
      from: `"Tracie Web Contact Form" <${process.env.SMTP_USER}>`,
      to: process.env.TO_EMAIL, // Your email address
      replyTo: email,
      subject: `New Contact Form: ${subject}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">New Contact Form Submission</h2>
          <div style="background: #f9fafb; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Name:</strong> ${escapeHtml(name)}</p>
            <p><strong>Email:</strong> ${escapeHtml(email)}</p>
            <p><strong>Subject:</strong> ${escapeHtml(subject)}</p>
            <p><strong>Message:</strong></p>
            <p style="white-space: pre-wrap; background: white; padding: 15px; border-radius: 4px;">${escapeHtml(message)}</p>
          </div>
          <p style="color: #6b7280; font-size: 12px;">
            This email was sent from your website contact form.
          </p>
        </div>
      `,
      text: `
        New Contact Form Submission
        
        Name: ${name}
        Email: ${email}
        Subject: ${subject}
        
        Message:
        ${message}
      `,
    };

    // Send email
    await transporter.sendMail(mailOptions);

    return NextResponse.json(
      { message: 'Email sent successfully!' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Email send error:', error);
    return NextResponse.json(
      { error: 'Failed to send email' },
      { status: 500 }
    );
  }
}