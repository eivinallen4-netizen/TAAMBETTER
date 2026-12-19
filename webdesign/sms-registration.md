# SMS (A2P 10DLC) registration copy

Paste these into the brand and campaign forms. Everything here matches what the live site says once it is
deployed. Deploy first: reviewers check the live pages, not this file.

The campaign type is **CUSTOMER CARE**. The site, the sample messages and the keyword replies must never mention
marketing or promotions. If you ever change the campaign type, change `SMS_MESSAGE_TYPES` in `app/lib/legal.ts`
to match first.

## Brand

| Field | Value |
| --- | --- |
| Legal business name | TAAM Marketing LLC (must match the EIN paperwork exactly) |
| Brand / DBA name | TAAM Marketing |
| Website | https://taammarketing.com |
| Support email | info@taammarketing.com |
| Support phone | 702-997-6813 |

## Campaign

**Use case:** Customer Care

**Campaign description:**
TAAM Marketing (TAAM Marketing LLC) is a Las Vegas marketing agency that builds websites, video content and ads for
local businesses. We send customer care text messages to people who opt in on our website forms: replies to their
inquiry, consultation call scheduling and appointment reminders, and updates about their project or account. We do
not send marketing or promotional texts. Up to 4 messages per week.

**How people opt in (call-to-action / message flow):**
People opt in by submitting an online form on our website, taammarketing.com:
1. The contact form (open it from any "Talk" or contact button on taammarketing.com). The SMS checkbox is on
   the contact-details step, under the phone number field.
2. The free video offer form at https://taammarketing.com/free-video-offer. The SMS checkbox is on step 2, under
   the phone number field.

The checkbox is optional and never pre-selected. A form can be sent without it. The checkbox reads: "Yes, text me
customer care messages. I agree to receive customer care text messages from TAAM Marketing (TAAM Marketing LLC) at
the phone number I provided about my inquiry, appointments and account. Consent is not a condition of purchase."
Right under it the form lists: message types (customer care only, no marketing), "Message frequency varies. You may
receive up to 4 messages per week", "Message and data rates may apply", "Reply STOP to opt out", "Reply HELP for
help", and clickable links to our Terms and Conditions (https://taammarketing.com/terms#text-messages) and Privacy
Policy (https://taammarketing.com/privacy#text-messages). We store the date, page and wording version of every opt-in.

**Privacy Policy URL:** https://taammarketing.com/privacy
**Terms URL:** https://taammarketing.com/terms

**Proof of consent:** retake `webdesign/sms-optin-proof.jpg` after deploying (step 2 of the free video offer form,
showing the phone field and the SMS checkbox with the new customer care wording). The old screenshot shows the old
wording that mentioned marketing.

## Sample messages

1. TAAM Marketing: Hi Jane, thanks for reaching out about your website. Does Tuesday at 2:00 PM PT work for a
   15-minute call? Reply STOP to opt out.
2. Hi Jane, reminder from TAAM Marketing: your consultation call is tomorrow at 2:00 PM. Reply here if you need to
   reschedule. Reply STOP to opt out.
3. TAAM Marketing: Your new homepage draft is ready to review at https://taammarketing.com. Reply with any
   changes. Reply STOP to opt out.

**Message content flags:** embedded links: yes. Phone numbers: yes. Age-gated content: no. Direct lending: no.

## Keyword replies

| Keyword | Reply |
| --- | --- |
| Opt-in confirmation (first text after the checkbox) | TAAM Marketing: Thanks for opting in to customer care texts about your inquiry, appointments and account. Up to 4 msgs/week. Msg & data rates may apply. Reply HELP for help, STOP to opt out. |
| HELP, INFO | TAAM Marketing: For help, email info@taammarketing.com or call 702-997-6813. Msg & data rates may apply. Reply STOP to opt out. |
| STOP, CANCEL, END, QUIT, UNSUBSCRIBE | TAAM Marketing: You're unsubscribed and won't get more texts from us. Reply START to opt back in. |
| START | TAAM Marketing: You're opted back in to customer care texts. Up to 4 msgs/week. Msg & data rates may apply. Reply HELP for help, STOP to opt out. |
