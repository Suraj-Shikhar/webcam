# WebCam

Use a spare phone (iPhone or Android) as a webcam for your PC. Free, no watermark, no app install. It runs in the browser.

- Video goes **directly phone → PC over your Wi-Fi** (WebRTC). It never passes through a server.
- **No pairing codes or QR codes.** The phone and PC find each other automatically on the same network, and remember each other.
- The phone's camera **only turns on while the PC is watching**.
- OBS turns the stream into a normal webcam (Virtual Camera) for Zoom, Meet, Discord, etc.

## One-time setup

**Phone**
1. Open the site and tap **"This is the camera"**.
2. iPhone: Settings → Safari → Camera → **Allow** (so it never asks again). Settings → Display & Brightness → Auto-Lock → **Never**.
   Android: Chrome remembers the camera permission. Turn off battery optimization for Chrome (Settings → Apps → Chrome → Battery → Unrestricted).
3. Plug it into a charger, mount it, and leave the page open.

**PC**
1. Open the site in your normal browser and click **"This is the computer"**. The phone's picture shows up in a few seconds.
2. Copy the **OBS link**. In OBS, add a **Browser Source** with that link at 1920×1080, then close the browser tab.
3. Make a desktop shortcut to start OBS with the camera on:
   `"C:\Program Files\obs-studio\bin\64bit\obs64.exe" --startvirtualcam --minimize-to-tray`
   (set "Start in" to `C:\Program Files\obs-studio\bin\64bit`).

**Every day after:** double-click the shortcut. That's it.

## Notes

- The first computer that connects to the phone becomes its only trusted computer. **Reset** on the phone to pair a different one.
- Auto-discovery matches devices by public IPv4. If you use a VPN or carrier-grade NAT, open "Phone not found automatically?" on the PC and type the code shown on the phone.
- Networks that block devices from talking to each other (guest Wi-Fi, some office Wi-Fi) won't work.
- After the phone restarts, open the page again once. Optional: iPhone **Guided Access** (Settings → Accessibility) locks the phone to Safari.
- Signaling uses the free public [PeerJS](https://peerjs.com) server, and auto-discovery uses [ipify](https://www.ipify.org) to read your public IP (it is hashed before use).

## Develop

Static site with no build step: `index.html` + `app.js`. Serve the folder over HTTPS (or `localhost`) because browsers only allow camera access on secure pages.

```
npm install
npm test   # end-to-end test with a fake camera; needs Chrome and internet
```

## License

MIT
