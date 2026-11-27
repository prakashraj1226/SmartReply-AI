# WhatsApp Cloud API — Free Test Setup Guide (SmartReply AI)

Goal: get **real WhatsApp messages on your phone** using Meta's free test number.
Time: ~10 minutes. Cost: ₹0.

---

## STEP 1 — Create a Meta App (only you can do this — ~3 min)

1. Open https://developers.facebook.com
2. Log in with your Facebook account (or create one).
3. Click **"Get Started"** (top right) → it asks for your **mobile number** → enter it → verify the OTP.
4. Click **"Create App"**:
   - **Use case**: "Other" → **Business** (or "Integrate with WhatsApp")
   - **App name**: `SmartReply Test` (anything)
   - **Email**: your email
5. Inside the app, in the left sidebar, click **WhatsApp** → **"Get Started"**.

You will now see on the dashboard:
- **Access Token** (temporary) — copy it
- **Phone Number ID** — copy it
- **Test phone number** (e.g. `+1555 000 0000`) — this is Meta's shared free number

## STEP 2 — Verify your own number (required to receive messages)

1. In the WhatsApp dashboard section, find **"To"** → **"Manage phone number list"**
2. Add your personal WhatsApp number (with country code, e.g. `919xxxxxxxxx`)
3. Enter the OTP WhatsApp sends you → your number is verified.
4. **Important:** send a `hello` message to the test number from your WhatsApp first — this starts the conversation.

## STEP 3 — Connect SmartReply to Meta (2 min)

1. Start your app (backend + frontend).
2. Log in as **admin** → go to **Integrations → WhatsApp API** (`/whatsapp` page).
3. Turn **Sandbox OFF** and enter:
   - **Access Token**: the token from Step 1 (starts with `EAA...`)
   - **Phone Number ID**: from Step 1
   - **Webhook Verify Token**: `smartreply_verify_token_secure_2026`
4. Click **Test Send** to your own verified number → you should receive a real WhatsApp message. 🎉

## STEP 4 — Webhook (incoming messages → AI auto-reply)

Webhooks require a **public HTTPS URL**. Your Render deployment already has one:
- Backend URL (from your config): `https://smartreply-backend-lyda.onrender.com`

In Meta dashboard:
1. Go to **WhatsApp → Configuration → Webhook** → click **Edit**.
2. **Callback URL**: `https://smartreply-backend-lyda.onrender.com/api/whatsapp/webhook`
3. **Verify Token**: `smartreply_verify_token_secure_2026`
4. Click **Verify and Save** → Meta will call your backend and it must return the challenge. ✅
5. Under **Webhook fields**, click **Subscribe** and select `messages`.

For local testing instead, run a tunnel:
```bash
npx localtunnel --port 8080
# then use https://<random>.loca.lt/api/whatsapp/webhook
# and set APP_BACKEND_BASE_URL=https://<random>.loca.lt
```

## STEP 5 — Get a permanent token (optional but recommended)

The dashboard token expires in ~24 hours. For a lasting one:
1. Go to **System User** (in your Meta Business Settings): https://business.facebook.com/settings/system-users
2. Click **Add** → name it `SmartReply` → role **Admin**.
3. Click **Generate Token** → select your app → permissions: **whatsapp_business_messaging** + **whatsapp_business_management** → 60 days or never-expire.
4. Replace the token in your SmartReply WhatsApp settings.

## Free-tier limits (Meta test number)

| Limit | Value |
|---|---|
| Verified recipients | 5 numbers |
| Free conversations/month | ~1,000 service conversations |
| Access token | Expires in 24h (unless permanent) |
| Cost | ₹0 for these test limits |

---

## Checklist

- [ ] Meta account created (developers.facebook.com)
- [ ] App created, WhatsApp product added
- [ ] Copied **Access Token**
- [ ] Copied **Phone Number ID**
- [ ] Your own number added as a verified recipient
- [ ] Sent `hello` to the test number from your phone
- [ ] SmartReply → WhatsApp integration → sandbox OFF, credentials entered
- [ ] Test Send succeeded
- [ ] Webhook URL + verify token configured in Meta
- [ ] Subscribed to `messages` field
