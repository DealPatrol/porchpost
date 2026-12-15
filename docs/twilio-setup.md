# Connect Twilio

1. In the Twilio Console, buy a number that supports both SMS and MMS in your region. Check country restrictions and messaging fees first.
2. For US application traffic over a local 10-digit number, complete the applicable A2P 10DLC brand and campaign registration and associate the number with the approved messaging service. Document owner consent and honor opt-outs.
3. Store TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_PHONE_NUMBER privately. Set OWNER_PHONES to authorized owner numbers with country codes. Keep signature checks enabled.
4. Under the active number’s messaging configuration, set **A message comes in** to Webhook, HTTP POST, at `https://sms.example.com/twilio/inbound`. Substitute the public SMS host. Match PUBLIC_BASE_URL to its HTTPS origin, especially behind a proxy. Save.
5. With live publishing disabled, send a non-sensitive job photo from the owner phone. Request an edit, then reply Y to test approval. Send another photo and reply N to test discard.

For a 403, check the signature token, exact external URL and owner allowlist. If images fail, check MMS capability and whether the media URL is accessible to downstream providers. Use only authorized photos with no visible addresses, plates or customer details. Configure the [scheduled check](self-host.md#operate-continuously) separately.
